# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the spec and plan.md:** the change does what spec.md, the area files in docs/specs/ it touches, and plan.md say, with nothing missing and nothing extra. Flag any code or behavior that those spec files don't describe, so the spec is updated or the code is removed. Also check that the area files the change affects, and spec.md when its summary, index or decisions change, were updated in the same change.
- **Code quality:** the code is simple, has no dead weight and follows the conventions in TECH_STACK.md.
- **Standards:** check the change against docs/STANDARDS.md and report anything that doesn't meet it.

## How to review

- Review the whole change, not just the lines that changed: read the callers, the tests and the docs it touches.
- Run the build, lint and `npm test` yourself rather than trusting the author's report. A test that can't fail proves nothing, so check that new tests would fail without the change.
- Report what you found, why it matters and a concrete case that triggers it (input or state, then wrong result). Say how sure you are, and mark anything you did not verify.
- Review the change as it is, against the spec. Don't ask for a redesign or for work that belongs to a later task. Note that in STATUS.md instead.
- Keep findings specific and checkable: a file and line, not a general impression.

## What to look for

### Bugs and error handling
- Edge cases: empty, null, boundary values, time zones, daylight saving, and cancelled or repeated requests.
- Failures from outside: timeouts, upstream errors and a database that is down. Each one needs a deliberate response (a ProblemDetails status), not a bare 500 or a swallowed exception.
- Concurrency and shared state: static fields, caches, and things that are not released on every path.
- Resources: unbounded lists, queries, caches and queues; missing paging or limits.

### Security: APIs and data
- **Input validation:** every parameter is validated on the server (type, range, length, count). Don't trust the client or the UI to do it.
- **Injection:** no SQL built from strings (use EF Core parameters), no unescaped values in URLs, HTML or logs, and no user input in file paths or commands.
- **Authentication and authorization:** every endpoint is deliberately public or protected. Check that users can only reach their own data (look for missing ownership checks and IDs that can be guessed). Admin and moderator actions need role checks.
- **Abuse resistance:** public and costly endpoints have rate limits, size limits and timeouts. Look for ways one client can use up memory, connections or an upstream quota for everyone.
- **Data exposure:** responses return only the fields the client needs (use DTOs, never entities). Errors don't leak stack traces, SQL or internal details. Unapproved or private items are never returned.
- **Privacy:** no precise location, email address or typed place in logs, URLs that get logged, or error messages (FR-27, NFR-5). Check the logging level of the framework categories too, not just our own log calls.
- **Transport and browser:** HTTPS only, CORS limited to the frontend origin, CSRF protection where cookies are used, and no `dangerouslySetInnerHTML` or unsanitized user content in the web app.
- **Secrets and dependencies:** no secrets, keys or connection strings in code, config, tests or docs; only dependencies listed in TECH_STACK.md.
- **Outbound calls:** calls to other services have a timeout, a size limit, a User-Agent where required, and never take the destination from user input.

### Redundant and unused code
- Unused methods, parameters, fields, usings and imports, and unreachable branches.
- Commented-out code, stale TODOs, and leftover debug output.
- Duplicated logic that should be one function, and wrappers that add nothing.
- Settings, config keys, types or API fields that nothing reads.
- Dependencies, files or test helpers that nothing uses.

### Poor coding practices
- Names that don't say what a thing is or does; long methods or classes that do several jobs; deep nesting.
- Magic numbers and strings. Give them a named constant, or a config value if it needs tuning.
- Catching too broadly (`catch (Exception)`, empty `catch`), or using exceptions for ordinary control flow.
- Blocking calls on async code, missing `CancellationToken` on I/O, and `async void`.
- Mutable global state, and hidden dependencies instead of injected ones.
- Frontend: calling `fetch` outside the single API client, state that is out of sync with the server, missing loading and error states, and effects with wrong dependencies.
- Accessibility: labels, keyboard use, focus and contrast (NFR-4).
- Tests that only check the happy path, depend on test order or timing, or hit the real network.
- Comments that say what the code does instead of why, or that no longer match the code.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.

## Rule of thumb

Rule of thumb: security holes, data loss, wrong results and broken AGENTS.md rules are Important. Dead code, duplication and naming are usually nits, unless they hide a bug or break a rule.

## Review log

| Date | Scope | Outcome | Findings / follow-ups |
|------|-------|---------|-----------------------|
| 2026-12-18 | M1 and e2e commit `3b48711` | Important findings fixed | Geocode cache bounded and rate limited; typed place kept out of HTTP client logs; geocode timeout returns 502; upstream throttle applies after failures; search reports `truncated`; docs aligned. |
| 2026-12-21 | Dark mode change (`darkmode`) | Finding fixed | A Leaflet zoom button at its limit lost its disabled look in dark mode; fixed, two e2e tests added. |
| 2026-12-18 | Re-review of the review fixes | Findings fixed | Spec/plan/STATUS updated for `truncated` and geocode rate limiting; cache re-checked after the throttle gate; geocode limit lowered to 20/min so one client cannot fill the queue; `truncated` exact; `app.css` formatted. |
