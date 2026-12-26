import test from "node:test";
import assert from "node:assert/strict";
import { isAbsolute, resolve } from "node:path";
import { openCommand } from "../src/lib/open.js";

test("share preview uses platform-native open commands without a shell", () => {
  assert.deepEqual(openCommand("/tmp/report.html", "darwin"), { command: "open", args: [resolve("/tmp/report.html")] });
  assert.deepEqual(openCommand("C:\\report.html", "win32"), { command: "explorer.exe", args: [resolve("C:\\report.html")] });
  assert.deepEqual(openCommand("/tmp/report.html", "linux"), { command: "xdg-open", args: [resolve("/tmp/report.html")] });
});

test("openCommand resolves relative and leading-dash paths so they are not parsed as flags", () => {
  const dashed = openCommand("-evil.html", "linux");
  assert.equal(dashed.command, "xdg-open");
  assert.deepEqual(dashed.args, [resolve("-evil.html")]);
  assert.equal(isAbsolute(dashed.args[0]), true);

  const relative = openCommand("report.html", "darwin");
  assert.deepEqual(relative, { command: "open", args: [resolve("report.html")] });
  assert.equal(isAbsolute(relative.args[0]), true);
});

test("openCommand rejects empty paths and null bytes", () => {
  assert.throws(() => openCommand(""), /non-empty file path/);
  assert.throws(() => openCommand("\0report.html"), /null bytes/);
});
