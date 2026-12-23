import { execFileSync } from "node:child_process";

/**
 * Count commits by the configured Git author in the window, and how many carry an AI co-author trailer.
 * @param {{ window: { start: Date, end: Date }, cwd?: string }} ctx
 */
export async function collectGit({ window, cwd }) {
  const inside = execGit(["rev-parse", "--is-inside-work-tree"], cwd);
  if (inside !== "true") return { source: "git", status: "unavailable", repos_detected: 0 };

  const email = execGit(["config", "user.email"], cwd);
  if (!email) return { source: "git", status: "unavailable", repos_detected: 0 };

  const since = window.start.toISOString();
  const until = window.end.toISOString();
  const commitsRaw = execGit([
    "log",
    "--fixed-strings",
    `--author=${email}`,
    `--since=${since}`,
    `--until=${until}`,
    "--pretty=format:%H%x1f%s%x1f%(trailers:key=Co-authored-by,valueonly,separator=%x20)%x1e"
  ], cwd);
  const commits = commitsRaw
    ? commitsRaw.split("\x1e").map((entry) => entry.trim()).filter(Boolean)
    : [];
  let aiAssisted = 0;
  for (const line of commits) {
    if (/claude|anthropic|copilot|cursor|codex|openai|aider|codeium|windsurf/i.test(line)) aiAssisted += 1;
  }

  return {
    source: "git",
    status: "ready",
    repos_detected: 1,
    commits_in_window: commits.length,
    ai_assisted_commits: aiAssisted,
    capabilities: {
      content_classification: false,
      validation_detection: false,
      token_usage: false,
      project_context: true
    }
  };
}

function execGit(args, cwd) {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      timeout: 5000,
      maxBuffer: 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
      ...(cwd ? { cwd } : {})
    }).trim();
  } catch {
    return "";
  }
}
