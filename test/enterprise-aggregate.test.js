import test from "node:test";
import assert from "node:assert/strict";
import { aggregateAudits } from "../src/enterprise/aggregate.js";

function makeAudit({ score = 70, ...overrides } = {}) {
  return {
    team_slug: "team",
    methodology: { comparability_key: "compatible" },
    metrics: {
      business_usage: { file_context_rate: 0.5, advanced_workflow_rate: 0.5 },
      interaction_quality: { contextualized_prompt_rate: 0.5, vague_prompt_rate: 0.2 },
      verifiable_impact: { validation_rate: 0.3 },
      fair_usage: { long_session_without_action_rate: 0.1 }
    },
    ...overrides,
    score: { ai_practice_score: score }
  };
}

test("enterprise aggregation trims whitespace team slugs into the all cohort", () => {
  const aggregate = aggregateAudits([
    makeAudit({ team_slug: "   ", participant_hash: "p1" }),
    makeAudit({ team_slug: "\t", participant_hash: "p2" }),
    makeAudit({ team_slug: "", participant_hash: "p3" }),
    makeAudit({ team_slug: undefined, participant_hash: "p4" }),
    makeAudit({ team_slug: "  all  ", participant_hash: "p5" })
  ], { minCohortSize: 5 });

  assert.equal(aggregate.cohorts.length, 1);
  assert.equal(aggregate.cohorts[0].cohort, "all");
  assert.equal(aggregate.cohorts[0].participant_count, 5);
  assert.equal(aggregate.suppressed_cohorts.length, 0);
});

test("enterprise aggregation trims surrounding whitespace from real team slugs", () => {
  const members = ["a", "b", "c"].map((hash) => makeAudit({
    team_slug: "  engineering  ",
    participant_hash: hash
  }));
  const aggregate = aggregateAudits(members, { minCohortSize: 3 });
  assert.equal(aggregate.cohorts.length, 1);
  assert.equal(aggregate.cohorts[0].cohort, "engineering");
});

test("enterprise aggregation keeps the newest generated_at export per participant", () => {
  const older = makeAudit({
    participant_hash: "same-person",
    generated_at: "2026-01-01T00:00:00.000Z",
    score: 10
  });
  const newer = makeAudit({
    participant_hash: "same-person",
    generated_at: "2026-06-01T00:00:00.000Z",
    score: 100
  });
  const peers = [
    makeAudit({ participant_hash: "p2", generated_at: "2026-06-01T00:00:00.000Z", score: 100 }),
    makeAudit({ participant_hash: "p3", generated_at: "2026-06-01T00:00:00.000Z", score: 100 })
  ];

  const olderFirst = aggregateAudits([older, newer, ...peers], { minCohortSize: 3 });
  const newerFirst = aggregateAudits([newer, older, ...peers], { minCohortSize: 3 });

  assert.equal(olderFirst.unique_participant_count, 3);
  assert.equal(olderFirst.duplicate_participant_exports_skipped, 1);
  assert.equal(olderFirst.cohorts[0].metrics["score.ai_practice_score"].mean, 100);
  assert.deepEqual(olderFirst.cohorts[0].metrics["score.ai_practice_score"], newerFirst.cohorts[0].metrics["score.ai_practice_score"]);
  assert.match(olderFirst.limitations.join("\n"), /1 duplicate participant export\(s\) were skipped/);
});

test("enterprise aggregation records skipped duplicate participant exports", () => {
  const first = makeAudit({
    participant_hash: "same-person",
    generated_at: "2026-01-01T00:00:00.000Z"
  });
  const second = makeAudit({
    participant_hash: "same-person",
    generated_at: "2026-02-01T00:00:00.000Z"
  });
  const third = makeAudit({
    participant_hash: "same-person",
    generated_at: "2026-03-01T00:00:00.000Z"
  });
  const aggregate = aggregateAudits([first, second, third], { minCohortSize: 3 });
  assert.equal(aggregate.input_export_count, 3);
  assert.equal(aggregate.unique_participant_count, 1);
  assert.equal(aggregate.duplicate_participant_exports_skipped, 2);
  assert.equal(aggregate.cohorts.length, 0);
});

test("enterprise aggregation omits duplicate skip notes when every export is unique", () => {
  const aggregate = aggregateAudits([
    makeAudit({ participant_hash: "p1" }),
    makeAudit({ participant_hash: "p2" }),
    makeAudit({ participant_hash: "p3" })
  ], { minCohortSize: 3 });
  assert.equal(aggregate.duplicate_participant_exports_skipped, 0);
  assert.equal(aggregate.limitations.some((line) => line.includes("duplicate participant")), false);
});
