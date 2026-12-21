// PreToolUse hook: blocks Edit/Write/NotebookEdit on .env files (.env, .env.local, ...).
// .env.example is allowed because it holds no secrets and is committed.
let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  try {
    const data = JSON.parse(input);
    const ti = data.tool_input || {};
    const file = String(ti.file_path || ti.notebook_path || "");
    const name = file.replace(/\\/g, "/").split("/").pop().toLowerCase();
    if (/^\.env(\..+)?$/.test(name) && name !== ".env.example") {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: `Editing ${name} is blocked by a project hook. Ask the user to change it themselves.`,
        },
      }));
    }
  } catch (e) {}
});
