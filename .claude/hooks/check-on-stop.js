// Stop hook: runs `npm run check:quick` when Claude finishes a turn. On failure it blocks the stop once
// and sends the failure output back so Claude fixes it. When Claude stops again (stop_hook_active is
// true) it lets the stop through, so it cannot loop forever.
const { spawnSync } = require("node:child_process");
const path = require("node:path");

let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  let data = {};
  try { data = JSON.parse(input); } catch (e) {}
  if (data.stop_hook_active) process.exit(0);

  // Canonical path casing: a lowercase drive letter (c:\...) makes Vitest load two copies of itself and fail.
  const root = require("node:fs").realpathSync.native(process.env.CLAUDE_PROJECT_DIR || data.cwd || process.cwd());
  // Nothing changed since the last commit: nothing to check.
  const status = spawnSync("git", ["status", "--porcelain"], { cwd: root, encoding: "utf8" });
  if (status.status === 0 && !status.stdout.trim()) process.exit(0);

  const web = path.join(root, "src", "FunFinder.Web");
  const r = spawnSync("npm run check:quick", { cwd: web, encoding: "utf8", shell: true });
  if (r.status === 0) process.exit(0);

  const out = `${r.stdout || ""}${r.stderr || ""}`.replace(/\x1b\[[0-9;]*m/g, "").trim().split("\n").slice(-80).join("\n");
  process.stdout.write(JSON.stringify({
    decision: "block",
    reason: `npm run check:quick failed. Fix these failures (without weakening any rule), then finish:\n\n${out}`,
  }));
});
