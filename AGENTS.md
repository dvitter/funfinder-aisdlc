# AGENTS.md

Instructions for AI coding agents working in this repository.

## Project Documents
Read these before starting work, in this order:
1. [docs/spec.md](docs/spec.md) — summary and index of what the product does today (the source of truth for current behavior). Read it first, then only the area files in [docs/specs/](docs/specs/) that the current change touches (currently `discovery.md`, `content.md`, `dark-mode.md` and `platform.md`); the index in `spec.md` says what each covers.
2. [docs/changes/<branch name>/intent.md](docs/changes/) — why the current change exists (human-owned)
3. [docs/changes/<branch name>/plan.md](docs/changes/) — how and in what order the current change is built
4. [docs/TECH_STACK.md](docs/TECH_STACK.md) — approved tools and conventions
5. [docs/STATUS.md](docs/STATUS.md) — current progress and next steps
6. [docs/REVIEW.md](docs/REVIEW.md) — review policy (passes, Important findings, nits) and review log
7. [docs/BRAND.md](docs/BRAND.md) — visual style and branding (read before any UI work)
8. [docs/STANDARDS.md](docs/STANDARDS.md) — code quality standards and checks

### Changes
Each change has its own folder, `docs/changes/<branch name>/`, named after the git branch, with that change's `intent.md` and `plan.md`. Read only the current change's folder (the one matching the current branch, or the one `STATUS.md` names). Don't read other changes' folders; they are history. The first change is [docs/changes/mvp/](docs/changes/mvp/).

Keep the files a change affects up to date in the same change: the area files in `docs/specs/` it touches, and `spec.md` itself when the summary, the index or a decision changes (including adding a new area file to the index). When a change is done, they must describe the product as it now stands.

## Workflow
1. Read `STATUS.md` to find the current task.
2. Confirm the task traces to the current change's `intent.md` and a task in its `plan.md`, and that `spec.md` and the relevant area files in `docs/specs/` cover the behavior it touches.
3. Implement in small, verifiable steps; add or update tests.
4. Run build, lint, and tests (commands below and in `TECH_STACK.md`) before declaring done. `npm test` must pass: every behavior change needs unit tests, and user-visible flows need an end-to-end test in `src/e2e/tests`.
5. Self-review against `REVIEW.md`.
6. Update `STATUS.md`, `spec.md` and the area files in `docs/specs/` the change affects, and the change's `plan.md` at the end of the session.

## Rules
- Do not edit any `intent.md` without explicit human approval.
- Do not add dependencies or tools not listed in `TECH_STACK.md`; if one is needed, propose it and record it there.
- If the spec is ambiguous or conflicts with the change's plan, add it to "Open questions" in `spec.md` (the index) and ask rather than guess.
- Keep changes scoped to the current task; note unrelated issues in `STATUS.md` instead of fixing them.
- Never commit secrets or credentials.

## Build / Test Commands
<!-- Fill in once the stack is chosen; keep in sync with TECH_STACK.md. -->
- Build: `dotnet build -warnaserror` (repo root); `npm run build` (in `src/FunFinder.Web`)
- Test (everything): `npm test` (in `src/FunFinder.Web`). Runs web unit tests (Vitest), backend unit and integration tests (`dotnet test`) and end-to-end tests (Playwright in `src/e2e`). It runs all three suites and exits non-zero if any fails. Run it before declaring any task done.
- Test (single suite): `npm run test:unit` (web), `dotnet test` (repo root), `npm run test:e2e` (in `src/FunFinder.Web`) or `npm test` (in `src/e2e`).
- Test prerequisites: the `MSSQL$SQLEXPRESS` service must be running (integration and e2e tests use real SQL Server databases `FunFinder_Test` and `FunFinder_E2E`, recreated on each run). First time only: `npm install` in `src/FunFinder.Web` and `src/e2e`, then `npx playwright install chromium` in `src/e2e`.
- Full check (the standards in `docs/STANDARDS.md`): `npm run check` (in `src/FunFinder.Web`). Run it before declaring any task done. Fix what it finds without weakening a rule; if a rule doesn't suit the project, ask first. `npm run format` fixes formatting.
- Quick check (everything except end-to-end): `npm run check:quick` (in `src/FunFinder.Web`). The agent's Stop hook runs it; git pre-commit (Lefthook) formats staged files and runs lint, types and gitleaks. Setup: `npm install` in `src/FunFinder.Web` installs the git hook; install gitleaks with `winget install Gitleaks.Gitleaks`.
- Lint: `dotnet build -warnaserror` (repo root); `npm run lint` (in `src/FunFinder.Web`)
