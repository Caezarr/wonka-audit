import test from "node:test";
import assert from "node:assert/strict";
import { parseArgs } from "../src/lib/args.js";
import { deriveWindow } from "../src/lib/time.js";

test("parseArgs supports privacy explanation", () => {
  const args = parseArgs(["--explain-privacy"]);
  assert.equal(args.explainPrivacy, true);
});

test("parseArgs reads compare paths", () => {
  const args = parseArgs(["--compare", "m0.json", "m3.json", "--out", "out/compare"]);
  assert.deepEqual(args.compare, ["m0.json", "m3.json"]);
  assert.equal(args.out, "out/compare");
});

test("parseArgs supports run labels", () => {
  const args = parseArgs(["--period", "weekly", "--run-label", "week-2026-27"]);
  assert.equal(args.period, "weekly");
  assert.equal(args.runLabel, "week-2026-27");
});

test("parseArgs supports public share and signature workflows", () => {
  const args = parseArgs([
    "--share", "audit.json",
    "--share-url", "https://example.com/report/",
    "--sign-private-key", "private.pem"
  ]);
  assert.equal(args.share, "audit.json");
  assert.equal(args.shareUrl, "https://example.com/report/");
  assert.equal(args.signPrivateKey, "private.pem");
});

test("parseArgs supports one-flag share generation", () => {
  const args = parseArgs(["--share", "--out", "report"]);
  assert.equal(args.share, true);
  assert.equal(args.out, "report");
});

test("parseArgs rejects a value flag followed by another flag", () => {
  assert.throws(() => parseArgs(["--out", "--local"]), /Missing value for --out/);
  assert.throws(() => parseArgs(["--org"]), /Missing value for --org/);
});

test("parseArgs requires two compare paths", () => {
  assert.throws(() => parseArgs(["--compare", "m0.json"]), /Missing value for --compare/);
  assert.throws(() => parseArgs(["--compare", "m0.json", "--local"]), /Missing value for --compare/);
});

test("parseArgs rejects a non-numeric cohort size", () => {
  assert.throws(() => parseArgs(["--min-cohort-size", "five"]), /must be an integer/);
  assert.equal(parseArgs(["--min-cohort-size", "7"]).minCohortSize, 7);
});

test("parseArgs rejects empty or whitespace-only flag values", () => {
  assert.throws(() => parseArgs(["--out", ""]), /Empty value for --out/);
  assert.throws(() => parseArgs(["--out", "   "]), /Empty value for --out/);
  assert.throws(() => parseArgs(["--org", ""]), /Empty value for --org/);
});

test("parseArgs rejects --min-cohort-size below 3 and empty values", () => {
  assert.throws(() => parseArgs(["--min-cohort-size", ""]), /Empty value for --min-cohort-size/);
  assert.throws(() => parseArgs(["--min-cohort-size", "0"]), /at least 3/);
  assert.throws(() => parseArgs(["--min-cohort-size", "2"]), /at least 3/);
  assert.equal(parseArgs(["--min-cohort-size", "3"]).minCohortSize, 3);
});

test("deriveWindow rejects --since after --until", () => {
  assert.throws(
    () => deriveWindow({ since: "2026-07-01", until: "2026-06-01" }),
    /--since must be on or before --until/
  );
  const window = deriveWindow({ since: "2026-06-01", until: "2026-06-01" });
  assert.ok(window.start.getTime() < window.end.getTime());
});
