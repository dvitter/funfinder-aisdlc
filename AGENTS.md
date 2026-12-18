# AGENTS.md

Instructions for AI coding agents working in this repository.

## Project Documents
Read these before starting work, in this order:
1. [docs/intent.md](docs/intent.md) — why the project exists (human-owned)
2. [docs/spec.md](docs/spec.md) — what to build
3. [docs/plan.md](docs/plan.md) — how and in what order
4. [docs/TECH_STACK.md](docs/TECH_STACK.md) — approved tools and conventions
5. [docs/STATUS.md](docs/STATUS.md) — current progress and next steps
6. [docs/REVIEW.md](docs/REVIEW.md) — review checklist and log
7. [docs/BRAND.md](docs/BRAND.md) — visual style and branding (read before any UI work)

## Workflow
1. Read `STATUS.md` to find the current task.
2. Confirm the task traces to a requirement in `spec.md` and a task in `plan.md`.
3. Implement in small, verifiable steps; add or update tests.
4. Run build, lint, and tests (commands in `TECH_STACK.md`) before declaring done.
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
- Test: `dotnet test` (repo root); `npm test` (in `src/FunFinder.Web`)
- Lint: `dotnet build -warnaserror` (repo root); `npm run lint` (in `src/FunFinder.Web`)
