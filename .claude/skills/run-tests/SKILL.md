---
name: run-tests
description: Run all FunFinder checks - backend build with warnings as errors, backend tests, web lint, web tests and web build - and report the results. Use when asked to run the tests, check the build, or verify a change before declaring a task done.
---

# Run tests

Runs the project's definition-of-done gate (see `docs/changes/mvp/plan.md` Testing Strategy) and reports pass/fail per step. Do not fix failures unless asked; report them.

## Prerequisites
- SQL Server Express service `MSSQL$SQLEXPRESS` must be running (backend integration tests use the real database `FunFinder_Test`, which the tests drop and recreate). Check with `Get-Service 'MSSQL$SQLEXPRESS'`. If stopped, tell the user (starting it needs admin rights) and still run the web steps.
- If the API is running (port 5031) it can lock build output. If a build fails with a file-in-use error, run /stop-funfinder first, or ask the user.
- Run the web steps with PowerShell or Bash from `src/FunFinder.Web`. If `node_modules` is missing, run `npm install` first.

## Steps
Run each step even if an earlier one fails, so the report is complete. Step 1 runs from the repo root, steps 2-4 from `src/FunFinder.Web`. Run them one after another, not in parallel (step 2 starts its own servers and uses the databases).

1. **Backend build and analyzers:** `dotnet build -warnaserror`
2. **All tests (web unit, backend, end-to-end):** `npm test` from `src/FunFinder.Web`. It runs web unit (Vitest), backend (`dotnet test`) and end-to-end (Playwright) suites, continues after a failure, and prints a PASS/FAIL summary per suite. Report each suite's counts from its output. (Needs `npm install` in `src/e2e` and `npx playwright install chromium` the first time; the e2e run starts its own API and web servers on ports 5131 and 5273 and database `FunFinder_E2E`.)
3. **Web lint:** `npm run lint`
4. **Web build (includes type check):** `npm run build`

Tip: in Bash, vitest can fail to find its runner; use PowerShell for the npm steps if that happens.

## Report
Reply with a short table, one row per step: step, result (pass/fail/skipped), and counts.
- For tests give passed/failed/skipped totals (`Passed!  - Failed: 0, Passed: 49 ...` for dotnet, `Tests  23 passed` for vitest).
- For each failure, name the test or file and line, and quote the key error message in one or two lines. Do not paste full logs.
- Note anything skipped and why (for example SQL Server stopped).
- Finish with one line: all green, or which steps need attention.
