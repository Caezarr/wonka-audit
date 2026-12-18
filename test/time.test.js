import test from "node:test";
import assert from "node:assert/strict";
import { deriveWindow, inWindow } from "../src/lib/time.js";

test("date-only --since/--until cover whole local days", () => {
  const { start, end } = deriveWindow({ since: "2026-11-01", until: "2026-11-30" });
  assert.equal(start.getTime(), new Date(2026, 10, 1).getTime());
  assert.equal(end.getTime(), new Date(2026, 10, 30, 23, 59, 59, 999).getTime());
});

test("whitespace-padded date-only --since/--until match trimmed date-only values", () => {
  const trimmed = deriveWindow({ since: "2026-06-30", until: "2026-06-30" });
  const padded = deriveWindow({ since: " 2026-06-30 ", until: " 2026-06-30 " });
  assert.equal(padded.start.getTime(), trimmed.start.getTime());
  assert.equal(padded.end.getTime(), trimmed.end.getTime());
  assert.equal(padded.start.getTime(), new Date(2026, 5, 30).getTime());
  assert.equal(padded.end.getTime(), new Date(2026, 5, 30, 23, 59, 59, 999).getTime());
});

test("impossible calendar dates are rejected instead of rolling over", () => {
  assert.throws(() => deriveWindow({ since: "2026-02-31" }), /Invalid date for --since/);
  assert.throws(() => deriveWindow({ until: "2026-13-01" }), /Invalid date for --until/);
  assert.throws(() => deriveWindow({ trainingDate: "2026-04-31" }), /Invalid date for --training-date/);
});

test("leap day is accepted only in leap years", () => {
  assert.doesNotThrow(() => deriveWindow({ since: "2028-02-29", until: "2028-03-01" }));
  assert.throws(() => deriveWindow({ since: "2026-02-29" }), /Invalid date for --since/);
});

test("an explicit --until timestamp is honored, not stretched to end of day", () => {
  const until = "2026-11-30T12:00:00";
  const { end } = deriveWindow({ since: "2026-11-01", until });
  assert.equal(end.getTime(), new Date(until).getTime());
});

test("--since after --until is rejected", () => {
  assert.throws(() => deriveWindow({ since: "2026-12-01", until: "2026-11-30" }), /--since must be on or before --until/);
});

test("training periods are consecutive 30-day windows", () => {
  const trainingDate = "2026-09-01";
  const m0 = deriveWindow({ trainingDate, period: "m0" });
  const m1 = deriveWindow({ trainingDate, period: "M1" });
  const m2 = deriveWindow({ trainingDate, period: "m2" });
  assert.equal(m0.end.getTime() + 1, m1.start.getTime());
  assert.equal(m1.end.getTime() + 1, m2.start.getTime());
  assert.throws(() => deriveWindow({ trainingDate, period: "m4" }), /--period must be one of/);
});

test("inWindow is inclusive on both ends", () => {
  const window = { start: new Date(1000), end: new Date(2000) };
  assert.ok(inWindow(1000, window));
  assert.ok(inWindow(2000, window));
  assert.ok(!inWindow(2001, window));
});
