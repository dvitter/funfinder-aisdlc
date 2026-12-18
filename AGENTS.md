# AGENTS.md

Instructions for AI coding agents working in this repository.

## Project Documents
Read these before starting work, in this order:
1. [docs/intent.md](docs/intent.md) — why the project exists (human-owned)
2. [docs/spec.md](docs/spec.md) — what to build
3. [docs/plan.md](docs/plan.md) — how and in what order
4. [docs/TECH_STACK.md](docs/TECH_STACK.md) — approved tools and conventions
5. [docs/STATUS.md](docs/STATUS.md) — current progress and next steps
6. [docs/REVIEW.md](docs/REVIEW.md) — review policy (passes, Important findings, nits) and review log
7. [docs/BRAND.md](docs/BRAND.md) — visual style and branding (read before any UI work)

## Workflow
1. Read `STATUS.md` to find the current task.
2. Confirm the task traces to a requirement in `spec.md` and a task in `plan.md`.
3. Implement in small, verifiable steps; add or update tests.
4. Run build, lint, and tests (commands below and in `TECH_STACK.md`) before declaring done. `npm test` must pass: every behavior change needs unit tests, and user-visible flows need an end-to-end test in `src/e2e/tests`.
5. Self-review against `REVIEW.md`.
6. Update `STATUS.md` (and `plan.md` / `spec.md` if they changed) at the end of the session.

## Rules
- Do not edit `intent.md` without explicit human approval.
- Do not add dependencies or tools not listed in `TECH_STACK.md`; if one is needed, propose it and record it there.
- If the spec is ambiguous or conflicts with the plan, add it to "Open Questions" in `spec.md` and ask rather than guess.
- Keep changes scoped to the current task; note unrelated issues in `STATUS.md` instead of fixing them.
- Never commit secrets or credentials.

## Build / Test Commands
<!-- Fill in once the stack is chosen; keep in sync with TECH_STACK.md. -->
- Build: `dotnet build -warnaserror` (repo root); `npm run build` (in `src/FunFinder.Web`)
- Test (everything): `npm test` (in `src/FunFinder.Web`). Runs web unit tests (Vitest), backend unit and integration tests (`dotnet test`) and end-to-end tests (Playwright in `src/e2e`). It runs all three suites and exits non-zero if any fails. Run it before declaring any task done.
- Test (single suite): `npm run test:unit` (web), `dotnet test` (repo root), `npm run test:e2e` (in `src/FunFinder.Web`) or `npm test` (in `src/e2e`).
- Test prerequisites: the `MSSQL$SQLEXPRESS` service must be running (integration and e2e tests use real SQL Server databases `FunFinder_Test` and `FunFinder_E2E`, recreated on each run). First time only: `npm install` in `src/FunFinder.Web` and `src/e2e`, then `npx playwright install chromium` in `src/e2e`.
- Lint: `dotnet build -warnaserror` (repo root); `npm run lint` (in `src/FunFinder.Web`)
