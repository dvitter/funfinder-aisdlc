# Status

> Living snapshot of progress. Update at the end of every work session.

**Last updated:** 2026-12-18
**Current milestone:** M1 (all M1 tasks T1–T12 implemented; awaiting owner review)

## Done
- Created initial `docs/intent.md` (human-authored).
- Interviewed the project owner to refine and improve `intent.md`.
- Drafted `docs/spec.md` for the MVP from `intent.md`: functional requirements (FR-1 to FR-29), non-functional requirements (NFR-1 to NFR-12), success metrics, user flows, draft API, ranking approach, data model, and out-of-scope list.
- Interviewed the owner to resolve most spec open questions (US launch; Ticketmaster, OSM/Overpass, Eventbrite; ASP.NET Core Identity; Leaflet + Nominatim; SQL Server `geography`; 8 categories; trust after 3 approvals). Recorded in `spec.md` (Resolved Decisions) and `TECH_STACK.md`.
- Filled in `docs/plan.md`: approach, milestones M1–M6 (plus post-MVP), tasks T1–T44 traced to FR/NFR IDs, testing strategy, risks, open items, decisions log.

- Created four Home page mockups in `docs/mockups/` with Playwright screenshots. Mockup 4 (professional, Facebook/Amazon-inspired, responsive at 390/820/1440 px) is the chosen visual reference; mockups 1–3 are exploratory.
- Added `docs/BRAND.md` (color tokens, type, shape, layout, components, voice, accessibility notes). Documented the style decisions in `spec.md` (Visual design, Resolved Decisions) and `plan.md` (T7, T9, T12, T42, Open Items, Decisions Log). Added `BRAND.md` to the document list in `AGENTS.md`.
- Added `.gitignore` and `.mcp.json` (Playwright MCP, project scope).

- Documented the planned folder structure in `plan.md` (Project Structure), including a single backend test project `src/FunFinder.Api.Tests` with `Integration/`, `Unit/`, `Ingestion/` and `Fixtures/` folders. Updated T1 and the layout in `TECH_STACK.md` to match. API, tests and web app all live under `src/` (`src/FunFinder.Api`, `src/FunFinder.Api.Tests`, `src/FunFinder.Web`).

## In Progress
- M1 started on the owner's instruction (`spec.md`/`plan.md` not formally approved yet).
- T1 done: solution, API, test project and Vite web app scaffolded; lint/test/build gates pass.
- T2 done: `/api/health`, `ProblemDetails`, OpenAPI (dev), CORS, JSON logs with `X-Request-Id` request IDs, connection string in user-secrets.
- T3 done: EF Core + NetTopologySuite; `Item`, `Category`, `Source`; `InitialCreate` migration (with a `SPATIAL INDEX` on `Items.Location`, added by raw SQL because EF has no SQL Server spatial-index API); 8 categories seeded; Development startup migrates and seeds sample items (Chicago, New York, Austin).
- T4 done: `GET /api/categories`, `GET /api/items/{id}` (approved items only).
- T5 done: `GET /api/items` (radius via `STDistance`, event window overlap inclusive at both ends, sight opening hours in the item's time zone, category filter, paging, validation as `ValidationProblem`). Sights with unknown or unparseable hours are shown with `openStatus: "unknown"`.
- T6 done: pure `Ranker` (time fit, proximity, popularity) with configurable `RankingWeights` (`Ranking` config section).
- T8 done: `GET /api/geocode` (Nominatim proxy) plus `LocationControl` (geolocation, typed place, denial message).
- T7, T9–T12 done: frontend shell (React Router, TanStack Query, single API client, BRAND tokens, header/sub-nav/footer), Discover page (time presets and custom range, radius, categories, paging, settings in localStorage), item detail, Leaflet map with List/Map toggle, responsive layout and contrast fixes (`--blue-d` fill, `--blue-t` text). Verified in a real browser against the real API at 360, 390, 820 and 1440 px: no horizontal scroll, no console errors, all tap targets at least 44 px.
- 49 backend tests and 23 frontend tests pass; build and lint clean.
- `npm test` (in `src/FunFinder.Web`) now runs web unit, backend (`dotnet test`) and 12 Playwright end-to-end tests (`src/e2e`), and exits non-zero if any suite fails. Playwright Test added to `TECH_STACK.md`; documented in `AGENTS.md`. Verified: all three suites pass (exit 0), and a failing e2e suite makes it exit 1.
- (earlier) 43 backend tests pass against a dedicated SQL Server database `FunFinder_Test` (recreated on each run; override with `FUNFINDER_TEST_CONNECTION`).

## Next
- Owner review of M1, then M2 (T13 onward: ingestion). Commit the work (nothing is committed yet).

## Blockers
- None.

## Open Items
Still unresolved (full list with timing in `plan.md` → Open Items):
- **Eventbrite API access and ToS:** public search is restricted. Eventbrite is deferred to post-MVP unless access is confirmed.
- **Hosted geocoder and tile provider:** the public Nominatim and OSM tile servers are not suitable for production load. Needed before launch (T44).
- **Anonymous local personalization:** whether to remember category choices on the device. Default is local storage only (T9).
- **Production hosting, production database and CI service:** TBD (T44).
- **Icon set, logo mark and favicon:** mockups use emoji placeholders (T7/T12).
- **Mockup contrast shortfalls:** white on `#1877f2` and blue on pale blue are under 4.5:1; fix at build time per `BRAND.md` (T12, T42).
- **End-to-end test tool:** to be proposed after M3.
- **ToS review records for Ticketmaster and OSM:** needed in M2 (T14).
- **Social features and itinerary/routing:** deferred until after the MVP.

## Notes for Next Session
<!-- Context a fresh agent needs to pick up where this left off. -->
- `intent.md` is human-owned: do not edit without explicit approval.
- `spec.md` and `plan.md` are drafts awaiting owner approval. Assumptions made to fill gaps: "open" means events by start/end time and sights by opening hours, both overlapping the user's free window; web scraping is post-MVP (FR-24, Could); Eventbrite deferred unless access is confirmed; geocoding is proxied and cached through the API.
- UI work: read `docs/BRAND.md` first and use `docs/mockups/mockup-4-professional-cards.html` as the visual reference. Playwright Chromium is installed locally (outside the repo) for screenshots; `npx playwright screenshot` works, and the Playwright MCP server only loads after a session restart.
- Nothing from this session is committed yet (`.gitignore`, `.mcp.json`, mockups, BRAND.md and doc edits).
- Environment: .NET SDK 11 is installed (no SDK 10); it builds `net10.0` and the 10.0 runtime is present.
- The Vite template defaulted to oxlint and TypeScript 7; both were replaced (ESLint, TypeScript 5.x) to match `TECH_STACK.md`.

- Design notes for later tasks: search pulls at most 2000 nearest candidates from SQL, then ranks and pages in memory (revisit in T20). Event with no end time counts as an instant at its start. OpenStreetMap `24:00` and other unsupported opening-hours syntax is treated as unknown (T16 should extend the parser). `ApiFactory` uses the `Testing` environment so Development seeding does not touch the test DB.

- M1 caveats: not yet done as part of T12/T42 — an automated accessibility audit (axe) and a screen reader pass; map tiles showed grey in a headless screenshot (pins and attribution rendered; not confirmed with a normal browser). Emoji icons remain placeholders. The header has no search box or Saved/Submit/Account links yet (those arrive with M3/M5); the hero text is simple. Card save/thumbs/"why" are not shown until M3/M4.

- Issues found while adding E2E (not fixed, out of scope): (1) `UseHttpsRedirection` logs "Failed to determine the https port" when the API runs on the http profile; only redirect when an HTTPS port is configured. (2) Development logging prints every EF SQL command at Information level, which is very noisy; raise `Microsoft.EntityFrameworkCore.Database.Command` to Warning. (3) E2E is Chromium only (NFR-3 also lists Safari, Firefox, Edge) and the typed-place lookup is mocked, so the real Nominatim path is untested. (4) No CI yet (T44), so `npm test` only runs locally. (5) E2E depends on the Development sample data seeded by the API.
