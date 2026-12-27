import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collectGit } from "../src/collectors/git.js";

const window = {
  start: new Date("2026-07-01T00:00:00.000Z"),
  end: new Date("2026-07-02T00:00:00.000Z")
};
const inWindow = "2026-07-01T12:00:00Z";
const authorEmail = "dev+test@example.com";
const authorName = "Dev";

function git(cwd, args, env = {}) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    env: gitEnv(cwd, env)
  });
}

function gitEnv(cwd, extra = {}) {
  const env = {
    ...process.env,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: join(cwd, ".git-global-config"),
    GIT_TERMINAL_PROMPT: "0",
    GIT_AUTHOR_NAME: extra.GIT_AUTHOR_NAME || authorName,
    GIT_AUTHOR_EMAIL: extra.GIT_AUTHOR_EMAIL || authorEmail,
    GIT_COMMITTER_NAME: extra.GIT_COMMITTER_NAME || extra.GIT_AUTHOR_NAME || authorName,
    GIT_COMMITTER_EMAIL: extra.GIT_COMMITTER_EMAIL || extra.GIT_AUTHOR_EMAIL || authorEmail,
    GIT_AUTHOR_DATE: extra.GIT_AUTHOR_DATE || inWindow,
    GIT_COMMITTER_DATE: extra.GIT_COMMITTER_DATE || extra.GIT_AUTHOR_DATE || inWindow,
    ...extra
  };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  return env;
}

function initRepo(email = authorEmail) {
  const cwd = mkdtempSync(join(tmpdir(), "wonka-git-"));
  writeFileSync(join(cwd, ".git-global-config"), "");
  git(cwd, ["-c", "init.defaultBranch=main", "init"]);
  git(cwd, ["config", "user.email", email]);
  git(cwd, ["config", "user.name", authorName]);
  git(cwd, ["config", "commit.gpgsign", "false"]);
  return cwd;
}

function commit(cwd, message, env = {}) {
  git(cwd, ["commit", "--allow-empty", "-m", message], env);
}

test("git collector reports unavailable outside a work tree", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "wonka-not-git-"));
  writeFileSync(join(cwd, ".git-global-config"), "");
  const result = await collectGit({ window, cwd });
  assert.deepEqual(result, { source: "git", status: "unavailable", repos_detected: 0 });
});

test("git collector treats + and . in author emails as fixed strings", async () => {
  const cwd = initRepo(authorEmail);
  commit(cwd, "exact plus-address commit");
  commit(cwd, "regex plus decoy", { GIT_AUTHOR_EMAIL: "devtest@example.com" });
  commit(cwd, "regex dot decoy", { GIT_AUTHOR_EMAIL: "dev+test@exampleXcom" });

  const result = await collectGit({ window, cwd });
  assert.equal(result.status, "ready");
  assert.equal(result.repos_detected, 1);
  assert.equal(result.commits_in_window, 1);
  assert.equal(result.ai_assisted_commits, 0);
});

test("git collector counts a commit with multiple Co-authored-by trailers once", async () => {
  const cwd = initRepo(authorEmail);
  commit(cwd, [
    "multi trailer commit",
    "",
    "Co-authored-by: Claude <noreply@anthropic.com>",
    "Co-authored-by: Cursor <cursorbot@example.com>"
  ].join("\n"));
  commit(cwd, "plain commit");

  const result = await collectGit({ window, cwd });
  assert.equal(result.status, "ready");
  assert.equal(result.commits_in_window, 2);
  assert.equal(result.ai_assisted_commits, 1);
});
