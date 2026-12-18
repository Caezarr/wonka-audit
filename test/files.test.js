import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { walkFiles } from "../src/lib/files.js";

test("walkFiles skips symlinked files", () => {
  const root = mkdtempSync(join(tmpdir(), "wonka-walk-file-"));
  const realFile = join(root, "real.jsonl");
  writeFileSync(realFile, "keep");
  const outside = join(mkdtempSync(join(tmpdir(), "wonka-outside-file-")), "secret.jsonl");
  writeFileSync(outside, "secret");
  symlinkSync(outside, join(root, "link.jsonl"));
  const files = walkFiles(root, (_full, entry) => entry.endsWith(".jsonl"));
  assert.deepEqual(files.map((file) => file.path), [realFile]);
});

test("walkFiles skips symlinked directories", () => {
  const root = mkdtempSync(join(tmpdir(), "wonka-walk-dir-"));
  mkdirSync(join(root, "keep"));
  const realFile = join(root, "keep", "real.jsonl");
  writeFileSync(realFile, "keep");
  const outsideDir = mkdtempSync(join(tmpdir(), "wonka-outside-dir-"));
  writeFileSync(join(outsideDir, "secret.jsonl"), "secret");
  symlinkSync(outsideDir, join(root, "linked-dir"), "dir");
  const files = walkFiles(root, (_full, entry) => entry.endsWith(".jsonl"));
  assert.deepEqual(files.map((file) => file.path), [realFile]);
});

test("walkFiles skips circular directory symlinks", () => {
  const root = mkdtempSync(join(tmpdir(), "wonka-walk-cycle-"));
  const a = join(root, "a");
  const b = join(root, "b");
  mkdirSync(a);
  mkdirSync(b);
  const realFile = join(a, "real.jsonl");
  writeFileSync(realFile, "keep");
  symlinkSync(b, join(a, "to-b"), "dir");
  symlinkSync(a, join(b, "to-a"), "dir");
  const files = walkFiles(root, (_full, entry) => entry.endsWith(".jsonl"), 8);
  assert.deepEqual(files.map((file) => file.path), [realFile]);
});
