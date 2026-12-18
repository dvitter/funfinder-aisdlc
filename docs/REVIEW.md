# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

## Review log

| Date | Scope | Outcome | Findings / follow-ups |
|------|-------|---------|-----------------------|
| 2026-12-18 | M1 and e2e commit `3b48711` | Important findings fixed | Geocode cache bounded and rate limited; typed place kept out of HTTP client logs; geocode timeout returns 502; upstream throttle applies after failures; search reports `truncated`; docs aligned. |
| 2026-12-18 | Re-review of the review fixes | Findings fixed | Spec/plan/STATUS updated for `truncated` and geocode rate limiting; cache re-checked after the throttle gate; geocode limit lowered to 20/min so one client cannot fill the queue; `truncated` exact; `app.css` formatted. |
