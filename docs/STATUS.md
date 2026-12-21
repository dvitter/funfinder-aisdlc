# Status

> Living snapshot of progress. Update at the end of every work session.

**Last updated:** 2026-12-21
**Current milestone:** M1 complete (T1â€“T12 implemented, plus owner-requested follow-ups T45â€“T47; all tests pass); approved by the owner

## Done
- Split `docs/spec.md` by product area: `spec.md` is now the summary and index (with open questions and decisions), and the detail moved unchanged into `docs/specs/` (`discovery.md`, `content.md`, `dark-mode.md`, `platform.md`). Updated `AGENTS.md`, `docs/REVIEW.md` and the `reviewer` and `ui-check` agents to read and check the area files. No code changed.
- Created initial `docs/intent.md` (human-authored).
- Interviewed the project owner to refine and improve `intent.md`.
- Drafted `docs/spec.md` for the MVP from `intent.md`: functional requirements (FR-1 to FR-29), non-functional requirements (NFR-1 to NFR-12), success metrics, user flows, draft API, ranking approach, data model, and out-of-scope list.
- Interviewed the owner to resolve most spec open questions (US launch; Ticketmaster, OSM/Overpass, Eventbrite; ASP.NET Core Identity; Leaflet + Nominatim; SQL Server `geography`; 8 categories; trust after 3 approvals). Recorded in `spec.md` (Resolved Decisions) and `TECH_STACK.md`.
- Filled in `docs/plan.md`: approach, milestones M1â€“M6 (plus post-MVP), tasks T1â€“T44 traced to FR/NFR IDs, testing strategy, risks, open items, decisions log.

- Created four Home page mockups in `docs/mockups/` with Playwright screenshots. Mockup 4 (professional, Facebook/Amazon-inspired, responsive at 390/820/1440 px) is the chosen visual reference; mockups 1â€“3 are exploratory.
- Added `docs/BRAND.md` (color tokens, type, shape, layout, components, voice, accessibility notes). Documented the style decisions in `spec.md` (Visual design, Resolved Decisions) and `plan.md` (T7, T9, T12, T42, Open Items, Decisions Log). Added `BRAND.md` to the document list in `AGENTS.md`.
- Added `.gitignore` and `.mcp.json` (Playwright MCP, project scope).

- Documented the planned folder structure in `plan.md` (Project Structure), including a single backend test project `src/FunFinder.Api.Tests` with `Integration/`, `Unit/`, `Ingestion/` and `Fixtures/` folders. Updated T1 and the layout in `TECH_STACK.md` to match. API, tests and web app all live under `src/` (`src/FunFinder.Api`, `src/FunFinder.Api.Tests`, `src/FunFinder.Web`).

## Done: M1 (walking skeleton and anonymous discovery, T1-T12)
- Approved by the owner on 2026-12-21. Started on the owner's instruction; `spec.md` and `plan.md` are drafts unless the owner says otherwise.
- **T1** Solution, API, backend test project and Vite web app scaffolded; analyzers with warnings as errors, `.editorconfig`, ESLint, Prettier.
- **T2** `/api/health`, `ProblemDetails`, OpenAPI (dev), CORS, JSON logs with `X-Request-Id`, connection string in user-secrets.
- **T3** EF Core + NetTopologySuite; `Item`, `Category`, `Source`; `InitialCreate` migration with a `SPATIAL INDEX` on `Items.Location` (raw SQL, as EF has no SQL Server spatial-index API); 8 categories seeded; Development startup migrates and seeds sample items (Chicago, New York, Austin).
- **T4** `GET /api/categories`, `GET /api/items/{id}` (approved items only).
- **T5** `GET /api/items`: radius via `STDistance`, event window overlap (inclusive at both ends), sight opening hours in the item's time zone, category filter, paging, validation as `ValidationProblem`. Sights with unknown or unparseable hours show with `openStatus: "unknown"`.
- **T6** Pure `Ranker` (time fit, proximity, popularity) with configurable `RankingWeights` (`Ranking` config section).
- **T7, T9-T12** Frontend shell (React Router, TanStack Query, single API client, BRAND tokens, header/sub-nav/footer; plain CSS, no component library), Discover page (time presets and custom range, radius, categories, paging, settings in localStorage), item detail, Leaflet map with List/Map toggle, responsive layout, contrast fixes (`--blue-d` fill, `--blue-t` text), 44 px tap targets. Checked in a real browser at 360, 390, 820 and 1440 px: no horizontal scroll, no console errors.
- **T8** `GET /api/geocode` (Nominatim proxy: cached 1 day, 1 call/s, query never logged) and `LocationControl` (geolocation, typed place, denial message).
- **Testing:** `npm test` (in `src/FunFinder.Web`) runs web unit (24 Vitest), backend (57 xUnit against SQL Server `FunFinder_Test`) and 12 Playwright end-to-end tests (`src/e2e`, own API and Vite on ports 5131/5273, database `FunFinder_E2E`). It runs all three and exits non-zero if any fails. Last run: all pass. Playwright Test recorded in `TECH_STACK.md`; commands and setup in `AGENTS.md`.
- **Project skills** in `.claude/skills/`: `run-funfinder`, `stop-funfinder`, `run-tests`, `seed-events`.
- First-time setup done on this machine (`npm install` in `src/FunFinder.Web` and `src/e2e`, Playwright Chromium installed).

## Dark mode change (branch `darkmode`, 2026-12-21)
- All five phases of [changes/dark-mode/plan.md](changes/dark-mode/plan.md) are implemented; `npm run check` passes in full, including end-to-end tests. Committed and pushed to `origin/darkmode` (`5caef0e`); no pull request yet.
- A header toggle sets `data-theme` on `<html>`, saved under `funfinder.theme.v1`, with an inline script in `index.html` that applies it before first paint. `tokens.css` has a light and a dark set; the hard-coded colors in `app.css`, the category tints and the map markers moved to tokens.
- Light mode was compared pixel for pixel with the old build (Discover list, Discover map with popup, Item detail at 1440 px): identical apart from the new toggle.
- Tests: `tokens.test.ts` (WCAG AA contrast of both modes, dark set complete), `useTheme.test.tsx`, `ThemeToggle.test.tsx`, toggle-on-every-route tests in `App.test.tsx`, and `src/e2e/tests/dark-mode.spec.ts` (7 tests).
- Screenshots (Discover list, Discover map with popup, Item detail; light and dark) are in `docs/changes/dark-mode/`. Map tiles are blocked in them, as in the e2e tests, so the map area is plain gray.
- Notes: contrast is checked on the tokens, not on rendered pages (no axe, by decision). Dialogs and charts do not exist in the app today; the location panel, error messages and map popup follow the mode. `spec.md` already described this behavior and is unchanged. Do not merge to `main` until the owner has reviewed the dark palette in the screenshots. After the merge, `spec.md` needs no update (it already describes dark mode), and the change's folder stays as history.

## In Progress
- Nothing for M1: the owner approved it. M2 has not started.
- Owner review of the dark palette (screenshots in `docs/changes/dark-mode/`), then a pull request for `darkmode`.

## Next
- M2, starting with T13 (`IItemSource`, upsert, expiry, `IngestionRun`), then T14 (ToS review records) before any adapter.
- Small fixes to schedule (see Known Issues): HTTPS redirect warning, EF SQL log noise.

## Blockers
- None.

## Owner-requested changes after M1 (2026-12-21)
- **T45 Seed data and `seed-events` skill.** `data/seeding/dc-seed-data.csv`: 244 items (97 sights, 147 events running Dec 2026 to Mar 2027) within 50 miles of Washington, DC, with every `Item` field (type, title, description, category, lat/lng, address, venue, UTC start/end, opening hours, time zone, popularity, source, status). Venues are real; event listings are invented test data and `SourceUrl` is a placeholder (`example.com`). The skill (`.claude/skills/seed-events/`, `seed.ps1`) inserts the CSV only if `Items` is empty, in one serializable transaction with a table lock; it never updates or deletes rows, and reuses categories and the source by name. Verified on an empty scratch database (244 inserted, rerun skipped) and on the dev database (skipped, 16 items untouched).
- **T46 Miles.** `GET /api/items` takes `radiusMiles` (1-100, default 25) and returns `distanceMiles`; search and ranker use miles; the UI shows `mi`. Old saved `radiusKm` settings in localStorage are ignored (falls back to 25). New tests: default radius and miles in results.
- **T47 Default city.** First-time visitors start in Washington, DC (38.9072, -77.0369) with no location prompt; saved settings with no place also fall back to it. The location form is behind the header button. Unit and e2e tests updated.
- `intent.md` was edited with the owner's explicit approval (radius in miles; launch region resolved to the US starting at Washington, DC). `spec.md` (FR-1, FR-2, Resolved Decisions) and `plan.md` (T45-T47, Project Structure, Decisions Log) updated to match.

## Review fixes (2026-12-18)
- `/api/geocode`: cache bounded (`SizeLimit` 5000), per-IP rate limit (30/min, built-in ASP.NET Core rate limiter, no new dependency), max 10 queued upstream waits (then 429), 1 s spacing applies after failures too, upstream timeout returns 502.
- `System.Net.Http.HttpClient` logging set to Warning so typed places are not logged (FR-27); test added. The rate limiter keys on the connection IP: behind a proxy, configure forwarded headers (T44).
- `GET /api/items` returns `truncated` when more than 2000 candidates matched (`total` is then a lower bound; the UI shows "N+"). Real fix is T20.

## Review policy update (2026-12-18)
- `docs/REVIEW.md` expanded: a "How to review" section and "What to look for" checklists (bugs and error handling; API and data security; redundant and unused code; poor coding practices), plus a rule of thumb for Important findings versus nits.
- Re-ran the review on the REVIEW.md and `what-i-did.md` edits: build, lint and `npm test` all pass, no Important findings; the two nits (rule-of-thumb heading, trailing newline) are fixed.
- Added a global `/run-pr` skill (`~/.claude/skills/run-pr`, outside this repo): reviews the current branch using `REVIEW.md` if present, otherwise a default checklist. Reports only.

## Known Issues
Found during M1; none block M2.
1. `UseHttpsRedirection` logs "Failed to determine the https port" when the API runs on the http profile. Only redirect when an HTTPS port is configured.
2. Development logging prints every EF SQL command at Information level. Raise `Microsoft.EntityFrameworkCore.Database.Command` to Warning.
3. E2E runs Chromium only (NFR-3 also lists Safari, Firefox, Edge). The typed-place lookup is mocked in E2E, so the real Nominatim path is untested.
4. CI is GitHub Actions (`.github/workflows/ci.yml`) and runs `npm run check:quick -- --no-sql`: no end-to-end tests, and no backend tests (no SQL Server), so those run only locally.
5. E2E depends on the Development sample data the API seeds (Chicago, New York, Austin), so the e2e place is Chicago while the app's default city is Washington, DC. The dev database also keeps that sample data, so `seed-events` skips it; load the DC data into a fresh database. Event dates in the CSV are fixed (Dec 2026 to Mar 2027) and need regenerating once past.
6. Not yet done (T12/T42): automated accessibility audit (axe) and a screen reader pass. Map tiles showed grey in a headless screenshot (pins and attribution rendered); confirm in a normal browser.
7. Placeholders and gaps by design: emoji icons; no header search box or Saved/Submit/Account links (M3/M5); no card save, thumbs or "why recommended" (M3/M4).

## Open Items
Still unresolved (full list with timing in `plan.md` â†’ Open Items):
- **Eventbrite API access and ToS:** public search is restricted. Eventbrite is deferred to post-MVP unless access is confirmed.
- **Hosted geocoder and tile provider:** the public Nominatim and OSM tile servers are not suitable for production load. Needed before launch (T44).
- **Anonymous local personalization:** whether to remember category choices on the device. Default is local storage only (T9).
- **Production hosting and production database:** TBD (T44). CI runs on GitHub Actions without SQL Server.
- **Icon set, logo mark and favicon:** mockups use emoji placeholders (T7/T12).
- **Mockup contrast shortfalls:** white on `#1877f2` and blue on pale blue are under 4.5:1; fix at build time per `BRAND.md` (T12, T42).
- **ToS review records for Ticketmaster and OSM:** needed in M2 (T14).
- **Social features and itinerary/routing:** deferred until after the MVP.

## Notes for Next Session
<!-- Context a fresh agent needs to pick up where this left off. -->
- `intent.md` is human-owned: do not edit without explicit approval.
- `spec.md` and `plan.md` are drafts awaiting owner approval. Assumptions made to fill gaps: "open" means events by start/end time and sights by opening hours, both overlapping the user's free window; web scraping is post-MVP (FR-24, Could); Eventbrite deferred unless access is confirmed; geocoding is proxied and cached through the API.
- Everything is committed; the `darkmode` branch is pushed to `origin`.
- Run the app with `/run-funfinder` (API on 5031, web on 5173), stop it with `/stop-funfinder`, run all checks with `/run-tests`, load the DC test data into an empty database with `/seed-events`. Distances are in miles and the default city is Washington, DC. SQL Server Express (`MSSQL$SQLEXPRESS`) must be running. Stop the API (`/stop-funfinder`) before `npm run check`: a running API locks `src/FunFinder.Api/bin` and the C# build and backend tests fail.
- UI work: read `docs/BRAND.md` first and use `docs/mockups/mockup-4-professional-cards.html` as the visual reference.
- Environment: .NET SDK 11 is installed (no SDK 10); it builds `net10.0` and the 10.0 runtime is present. The Vite template defaulted to oxlint and TypeScript 7; both were replaced (ESLint, TypeScript 5.x) to match `TECH_STACK.md`.
- Use PowerShell for the npm steps: vitest failed to find its runner under Git Bash.
- Design notes: search pulls at most 2000 nearest candidates from SQL, then ranks and pages in memory (revisit in T20). An event with no end time counts as an instant at its start. OSM `24:00` and other unsupported opening-hours syntax is treated as unknown (T16 should extend the parser). `ApiFactory` uses the `Testing` environment so Development seeding does not touch the test DB.
- Playwright starts web servers before `globalSetup`, so the E2E database reset runs in the API's start command (`src/e2e/reset-db.mjs`).
