import test from "node:test";
import assert from "node:assert/strict";
import { renderMarkdownReport } from "../src/reports/markdown.js";

function makeAudit(overrides = {}) {
  return {
    org_slug: "local",
    team_slug: "engineering",
    period: "baseline",
    collection_window: {
      start: "2026-06-01T00:00:00.000Z",
      end: "2026-06-30T00:00:00.000Z"
    },
    score: {
      ai_practice_score: 62,
      interpretation: "Healthy baseline.",
      confidence: "low",
      observed_metric_count: 12,
      planned_metric_count: 3,
      dimensions: {
        adoption_durable: 70,
        usage_metier_reel: 58,
        qualite_interaction: 61,
        impact_verifiable: 42,
        usage_juste: 80
      }
    },
    metrics: {
      measurement_quality: { notes: ["Score is directional."] },
      adoption: { total_sessions: 10, active_days: 8 },
      wrapped_summary: {
        conversations: 10,
        messages: 40,
        avg_messages_per_conversation: 4,
        top_tool: "codex",
        top_use_case: "testing",
        free_chat_rate: 0.2,
        workflow_or_agent_rate: 0.7,
        longest_conversation_label: "12 min"
      },
      business_usage: {
        project_bound_session_rate: 0.5,
        file_context_rate: 0.6,
        advanced_workflow_rate: 0.7
      },
      interaction_quality: {
        contextualized_prompt_rate: 0.4,
        vague_prompt_rate: 0.2,
        correction_rate: 0.05,
        abandoned_session_rate: 0.1
      },
      verifiable_impact: {
        tool_action_rate: 0.5,
        test_run_rate: 0.2,
        validation_rate: 0.3
      },
      fair_usage: { long_session_without_action_rate: 0.05 }
    },
    source_coverage: {
      claude_code: { status: "missing", sessions_detected: 0 },
      git: { status: "ready", commits_in_window: 12 }
    },
    recommendations: [{ title: "Keep going", body: "Usage is healthy." }],
    ...overrides
  };
}

test("markdown source coverage uses git commit counts, not a zero session fallback", () => {
  const md = renderMarkdownReport(makeAudit());
  assert.match(md, /\| git \| ready \| 12 \|/);
  assert.doesNotMatch(md, /\| git \| ready \| 0 \|/);
});

test("markdown fallback recommendations ignore unobservable rates", () => {
  const md = renderMarkdownReport(makeAudit({
    recommendations: [],
    metrics: {
      measurement_quality: { notes: ["Score is directional."] },
      adoption: { total_sessions: 10, active_days: 8 },
      wrapped_summary: {
        conversations: 10,
        messages: 40,
        avg_messages_per_conversation: 4,
        top_tool: "codex",
        top_use_case: "testing",
        free_chat_rate: 0.2,
        workflow_or_agent_rate: 0.7,
        longest_conversation_label: "12 min"
      },
      business_usage: {
        project_bound_session_rate: 0.5,
        file_context_rate: 0.6,
        advanced_workflow_rate: 0.7
      },
      interaction_quality: {
        contextualized_prompt_rate: null,
        vague_prompt_rate: null,
        correction_rate: null,
        abandoned_session_rate: 0.1
      },
      verifiable_impact: {
        tool_action_rate: 0.5,
        test_run_rate: null,
        validation_rate: null
      },
      fair_usage: { long_session_without_action_rate: 0.05 }
    }
  }));
  assert.doesNotMatch(md, /Train validation loops/);
  assert.doesNotMatch(md, /Move from chat to workflows/);
  assert.match(md, /Maintain the practice/);
});

test("markdown fallback still flags an observable low validation rate", () => {
  const md = renderMarkdownReport(makeAudit({
    recommendations: [],
    metrics: {
      measurement_quality: { notes: ["Score is directional."] },
      adoption: { total_sessions: 10, active_days: 8 },
      wrapped_summary: { conversations: 10, messages: 40, top_tool: "codex", top_use_case: "testing" },
      business_usage: { file_context_rate: 0.6, advanced_workflow_rate: 0.7 },
      interaction_quality: { vague_prompt_rate: 0.1 },
      verifiable_impact: { validation_rate: 0.1 },
      fair_usage: { long_session_without_action_rate: 0.05 }
    }
  }));
  assert.match(md, /Train validation loops/);
});
