// PostToolUse hook: when a file under docs/ (except STATUS.md) is edited,
// tell Claude to update docs/STATUS.md.
let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  try {
    const data = JSON.parse(input);
    const file = (data.tool_input && data.tool_input.file_path) || "";
    const root = (data.cwd || process.cwd()).replace(/\\/g, "/").replace(/\/$/, "");
    let p = file.replace(/\\/g, "/");
    if (p.toLowerCase().startsWith(root.toLowerCase() + "/")) p = p.slice(root.length + 1);
    if (/^docs\//i.test(p) && !/^docs\/STATUS\.md$/i.test(p)) {
      process.stdout.write(JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PostToolUse",
          additionalContext:
            `You just modified ${p}. Per project rules, update docs/STATUS.md now to reflect this change (progress, decisions, next steps).`,
        },
      }));
    }
  } catch (e) {}
});
