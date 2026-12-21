# Improve the harness

Run this at Deploy, after the review fixes and before the merge. Leave commits to the person.

1. Look at what went wrong on this change: the review's findings (the review log in docs/REVIEW.md), what the person corrected, what the checks caught and what the session had to retry. Count a mistake as repeated if it also appears in an earlier log row, in `git log`, or in docs/STATUS.md.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. Note a mistake that has happened once in the review log, so the next change can spot a repeat.
3. Remove anything out of date. Check the "Known Issues" and "Open Items" in docs/STATUS.md, and that docs/STANDARDS.md names the tools the project actually runs (see `scripts/check.mjs`).
4. Say what you changed, and what you only suggested, in the reply.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.
