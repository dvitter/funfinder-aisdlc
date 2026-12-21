# Plan

> How we will build the MVP change. Traces to requirement IDs in [spec.md](../../spec.md). Progress is tracked in [STATUS.md](../../STATUS.md).
>
> The FR/NFR IDs below refer to the original MVP requirements list. [spec.md](../../spec.md) now describes only what is built and uses its own numbering; the original list is in git history (commit `2d606db`).

## Approach
Build a thin end-to-end slice first, then add capability in layers. Each milestone leaves the app working and deployable.

**Architecture** (see [TECH_STACK.md](../../TECH_STACK.md)): a React/TypeScript SPA (`src/FunFinder.Web/`) calls an ASP.NET Core Web API (`src/FunFinder.Api/`) over REST/JSON. The API uses EF Core on SQL Server 2022 with `geography` columns for location. Background ingestion jobs run inside the API host (hosted services) on a schedule.

**Key design decisions**
- **Single `Item` table for events and sights**, discriminated by type, so search, ranking and moderation share one path.
- **Search is a database query first, a ranker second.** SQL does the radius (spatial index) and time-window filtering and returns a bounded candidate set. A pure, deterministic C# ranker scores the candidates (spec "Ranking"). This keeps ranking unit-testable and the query indexed.
- **Source adapters behind one interface** (`IItemSource`): each declares its rate limit and attribution, returns normalized items, and fails in isolation. Dedup and upsert are shared.
- **Learning is a transparent per-user affinity table** (category/tag weights with recency decay) updated from signals. No ML in the MVP.
- **Privacy by construction:** the server never stores precise anonymous location. Behavior data is keyed by user ID and deletable in one operation.
- **One typed API client** in the frontend; API contract is the OpenAPI document.

**Order of work:** skeleton and discovery → real data → accounts → personalization → contributions and moderation → privacy and hardening.

## Project Structure
Planned repository layout (created in T1). Names follow [TECH_STACK.md](../../TECH_STACK.md) conventions.

```
funfinder-aisdlc/
├── AGENTS.md
├── README.md
├── FunFinder.sln                      # .NET solution: Api + Api.Tests
├── .editorconfig
├── .gitignore
├── data/seeding/                      # dc-seed-data.csv: initial test data (loaded by the seed-events skill)
├── .claude/skills/                    # project skills: run-funfinder, stop-funfinder, run-tests, seed-events
├── docs/                              # project documents (intent, spec, plan, BRAND, ...)
│   └── mockups/                       # HTML mockups and screenshots
└── src/
    ├── FunFinder.Api/                 # ASP.NET Core Web API (single backend project)
    │   ├── Program.cs                 # composition root, middleware, CORS, OpenAPI
    │   ├── Endpoints/                 # HTTP layer: one file per route group (items, categories, auth, me, moderation)
    │   ├── Domain/                    # entities and enums: Item, Source, Category, User signals, ...
    │   ├── Ranking/                   # pure, deterministic ranker and affinity updater (no I/O)
    │   ├── Search/                    # radius and time-window query logic
    │   ├── Ingestion/                 # IItemSource, source adapters, dedup, scheduler (hosted services)
    │   ├── Data/                      # EF Core DbContext, configurations, migrations, seed data
    │   └── appsettings.json           # non-secret config only
    ├── FunFinder.Api.Tests/           # xUnit test project for the Web API and backend logic
    │   ├── Integration/               # API tests via WebApplicationFactory against local SQL Server
    │   ├── Unit/                      # ranker, affinity, time-window and opening-hours, dedup, validators
    │   ├── Ingestion/                 # source adapter tests against recorded fixtures
    │   └── Fixtures/                  # recorded third-party API responses and test data builders
    ├── e2e/                           # Playwright end-to-end tests (own package.json)
    └── FunFinder.Web/                 # React + TypeScript SPA (Vite)
        ├── src/
        │   ├── api/                   # the single typed API client
        │   ├── components/            # one component per file, PascalCase
        │   ├── pages/                 # Discover, ItemDetail, Profile, Submit, Moderation, auth
        │   ├── hooks/
        │   ├── styles/                # BRAND.md tokens as CSS custom properties
        │   └── **/*.test.tsx          # Vitest and React Testing Library tests sit beside the code
        ├── index.html
        └── package.json
```

**Notes**
- **Everything buildable lives under `src/`**: the API, its tests and the web app. Repo-level files (solution, `docs/`, config) stay at the root.
- **One backend test project**, `src/FunFinder.Api.Tests`, covers both the Web API (integration tests through HTTP) and the backend logic (unit tests). Folders keep the two kinds apart. Run all with `dotnet test`. If it grows large, split into `FunFinder.Api.IntegrationTests` and `FunFinder.Api.UnitTests` and record the change here.
- **One backend project for the MVP.** Folders mark the boundaries (Endpoints → Search/Ranking/Domain → Data). The `Ranking/` folder stays free of EF Core and HTTP types so it can be unit-tested and moved into its own project later if needed.
- Integration tests use a dedicated local SQL Server test database with migrations applied (spatial behavior must match production). No test calls a live third-party API.
- Frontend tests live beside the components they test, not in a separate project. End-to-end tests live in `src/e2e/` (Playwright Test, approved 2026-12-18; brought forward from post-M3).

## Milestones
| # | Milestone | Covers | Done When |
|---|-----------|--------|-----------|
| M1 | Walking skeleton and anonymous discovery (seeded data) | FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, NFR-3, NFR-12 | Anonymous user starts in the default city (Washington, DC) and can change location (geolocation or typed place), radius and time window, and sees a filtered, sorted list and map from seeded data. Both tiers build, lint and pass tests. |
| M2 | Real data ingestion | FR-18, FR-19, FR-20, FR-29, NFR-8, NFR-10 | Scheduled ingestion from Ticketmaster and OSM/Overpass fills US data. Items are de-duplicated, attributed and expired correctly. A source failure does not affect serving. Run status is visible. |
| M3 | Accounts, interests, saves, ratings | FR-9, FR-10, FR-11, FR-12, FR-13, FR-28 | A user can register, sign in, set interests, save items and rate them. Roles exist and are enforced. |
| M4 | Personalization and learning | FR-14, FR-15, FR-16, FR-17, NFR-11 | Signed-in results are ranked using interests, ratings and signals. Affinity updates from signals. The evaluation harness shows the metric in the spec's Success Metrics. |
| M5 | Contributions and moderation | FR-21, FR-22, FR-23, FR-28, NFR-7 | A user can submit an item. Moderators approve, reject and edit. Contributors with 3 approvals become trusted. Reports reach the queue. |
| M6 | Privacy, hardening and launch readiness | FR-25, FR-26, FR-27, NFR-1, NFR-2, NFR-4, NFR-5, NFR-6, NFR-9 | Users can view, export and delete their data. Performance, accessibility and security targets are met. Deployment and monitoring are in place. Launch-blocking open items are closed. |
| Post-MVP | Eventbrite adapter (if access is confirmed), scraping (FR-24), social, itinerary/routing | FR-24 | Not scheduled. |

## Tasks
Small, independently verifiable tasks. Each is done only when build, lint and tests pass (commands in [TECH_STACK.md](../../TECH_STACK.md)).

### M1 — Walking skeleton and anonymous discovery
- [x] **T1** — Scaffold the repo layout in [Project Structure](#project-structure): `FunFinder.sln`, `src/FunFinder.Api` (with the folders listed), `src/FunFinder.Api.Tests` (xUnit, `Microsoft.AspNetCore.Mvc.Testing`, with `Integration/`, `Unit/`, `Ingestion/`, `Fixtures/` and one passing smoke test for each of unit and integration), `src/FunFinder.Web/` (Vite + React + TS strict), `.editorconfig`, analyzers with warnings as errors, ESLint/Prettier. Fill in the Build/Test/Lint commands in `AGENTS.md`. _(NFR-11, NFR-12)_
- [x] **T2** — API foundations: health endpoint, `ProblemDetails`, OpenAPI document, CORS for frontend origin, structured logging with request IDs, connection string via user-secrets. _(NFR-9, NFR-12)_
- [x] **T3** — EF Core + NetTopologySuite setup. Entities `Item`, `Category`, `Source` with spatial index and time indexes. First migration. Seed categories (the 8) and a development dataset of items. _(FR-4, FR-5)_
- [x] **T4** — `GET /api/categories` and `GET /api/items/{id}`. _(FR-5, FR-6)_
- [x] **T5** — `GET /api/items` search: radius filter via spatial query, time-window overlap for events and opening hours for sights, category filter, paging, distance in result. Integration tests including boundary cases (just inside and outside radius and window). _(FR-2, FR-3, FR-4, FR-5)_ Response carries `truncated` when the 2000-candidate cap is hit (lifted properly in T20).
- [x] **T6** — Baseline ranker (time fit, proximity, popularity), pure and unit-tested; used for anonymous results. _(FR-8)_
- [x] **T7** — Frontend shell: React Router, TanStack Query, the single typed API client generated from or checked against OpenAPI. Implement the [BRAND.md](../../BRAND.md) color, type, radius and spacing tokens as CSS custom properties, and the shared header, sub-nav and footer. Decide the UI component library (or plain CSS) here and record it in `TECH_STACK.md`. _(NFR-12, NFR-3)_
- [x] **T8** — Location control: browser geolocation, typed-place geocoding via Nominatim (proxied through the API with caching and a User-Agent, to respect the usage policy), graceful denial. Location kept client-side only. _(FR-1, FR-27)_ Also in M1: per-IP rate limit (20/min), bounded cache, capped wait queue, and no query text in logs.
- [x] **T9** — Discover page: radius control, time-window presets and custom range, category chips, result cards, paging; persisted settings in local storage. Follow the layout of [mockup 4](../../mockups/mockup-4-professional-cards.html) (filter sidebar, result bar, equal-height card grid, sideways-scrolling filter rows on phones). _(FR-2, FR-3, FR-4, FR-5, FR-8)_
- [x] **T10** — Item detail page with source attribution and outbound link. _(FR-6)_
- [x] **T11** — Map view (Leaflet, OSM tiles with attribution) and list/map toggle. _(FR-7)_
- [x] **T12** — Responsive layout checks from 360 px up (also at 390, 820 and 1440 px, with no horizontal page scroll); baseline accessibility pass (keyboard, labels, focus rings, 44 px tap targets, contrast). Apply the contrast fixes listed in [BRAND.md](../../BRAND.md) (darker blue for white-on-blue and blue-on-pale-blue). _(NFR-3, NFR-4)_

### M1 follow-ups (owner-requested changes, 2026-12-21)
- [x] **T45** — Initial test dataset and loader: `data/seeding/dc-seed-data.csv` (244 events and sights within 50 miles of Washington, DC, all `Item` fields) and the `seed-events` project skill (`.claude/skills/seed-events/`), which loads the CSV in one serializable transaction only when `Items` is empty and never updates or deletes existing rows. Tested against an empty scratch database and the non-empty dev database. _(FR-4, FR-8)_
- [x] **T46** — Miles instead of kilometers end to end: API `radiusMiles` (1-100, default 25) and `distanceMiles`, search and ranker in miles, UI labels in `mi`. Unit, integration (default radius, miles in results) and e2e tests updated. _(FR-2, FR-4)_
- [x] **T47** — Default starting city Washington, DC: first-time visitors, and saved settings with no place, start there instead of seeing a location prompt; the location control stays in the header. Unit and e2e tests updated. _(FR-1, FR-8)_

### M2 — Real data ingestion
- [ ] **T13** — `IItemSource` interface, normalized item model, shared upsert, expiry of past events, and `IngestionRun` recording. _(FR-18, NFR-10)_
- [ ] **T14** — Record the ToS and rate-limit review for each source in `docs/` and in each adapter. No adapter ships without it. _(FR-19)_
- [ ] **T15** — Ticketmaster Discovery adapter with paging across the US, rate limiting, attribution, and tests against recorded fixtures. _(FR-18, FR-19)_
- [ ] **T16** — OSM/Overpass adapter for sights and venues, including opening-hours parsing, ODbL attribution, and fixture tests. _(FR-18, FR-19)_
- [ ] **T17** — Scheduler (hosted service) with per-source isolation, retries and back-off; a failed run leaves existing data intact. _(NFR-8)_
- [ ] **T18** — De-duplication across sources (normalized title, venue, start time tolerance) keeping all source links. _(FR-20)_
- [ ] **T19** — Ingestion status endpoint or admin view: last run, counts, errors. _(FR-29)_
- [ ] **T20** — Volume check: load a realistic US-scale dataset and confirm search performance with indexes; tune. _(NFR-1, NFR-2)_ Remove the 2000-candidate cap or make `truncated` unnecessary.

### M3 — Accounts, interests, saves, ratings
- [ ] **T21** — ASP.NET Core Identity with EF Core stores, roles (`User`, `Moderator`, `Admin`), registration, sign in/out, session expiry; secure cookie settings, CSRF protection, auth rate limiting. Record the session mechanism in `TECH_STACK.md`. _(FR-9, FR-28, NFR-6)_
- [ ] **T22** — Auth screens and route guards; anonymous browsing unaffected. _(FR-9)_
- [ ] **T23** — Interests: model, endpoints and profile UI (categories plus free text with length and count limits). _(FR-10)_
- [ ] **T24** — Saved items: endpoints, save control, saved list. _(FR-11)_
- [ ] **T25** — Ratings (thumbs up/down/clear) and attended/interested flags: endpoints and UI. _(FR-12, FR-13)_
- [ ] **T26** — Persist radius and optional coarse home area for signed-in users (opt-in). _(FR-2, FR-27)_

### M4 — Personalization and learning
- [ ] **T27** — Signal recording endpoint and client hooks for view, click, save, attended, interested (signed-in only). _(FR-15)_
- [ ] **T28** — Affinity model and updater (category/tag weights with recency decay) from signals and ratings. _(FR-16)_
- [ ] **T29** — Personalized ranker: interest match, affinity and penalties added to the baseline; deterministic unit tests including thumbs-down demotion. _(FR-14)_
- [ ] **T30** — Wire personalized ranking into `GET /api/items` for authenticated users; anonymous path unchanged. _(FR-8, FR-14)_
- [ ] **T31** — Offline evaluation harness: simulate users with growing histories and report click/save rate on top-10 by history size. _(FR-16, Success Metrics)_
- [ ] **T32** — (Could) "Why recommended" reason on cards. _(FR-17)_

### M5 — Contributions and moderation
- [ ] **T33** — Submission endpoint and form with server-side validation, HTML sanitization, per-user rate limit; status `Pending`. _(FR-21, NFR-7)_
- [ ] **T34** — "My submissions" with status. _(FR-21, FR-22)_
- [ ] **T35** — Moderation queue API and UI (moderator role only): approve, reject with reason, edit; `ModerationAction` log. _(FR-22, FR-28)_
- [ ] **T36** — Trusted-contributor rule: auto-trust at 3 approvals, auto-publish for trusted users, moderator revocation. _(FR-22)_
- [ ] **T37** — Reporting: report endpoint and button, queue integration, auto-hide threshold. _(FR-23)_

### M6 — Privacy, hardening and launch readiness
- [ ] **T38** — Data view and export (`GET /api/me/data`) and profile "My data" UI. _(FR-25)_
- [ ] **T39** — Delete behavior data and delete account, with choice to remove or anonymize submitted content; cascade tests. _(FR-26)_
- [ ] **T40** — Privacy review: confirm no precise location in storage or server logs; privacy notice and consent handling. _(FR-27, NFR-5)_
- [ ] **T41** — Security pass: headers, rate limiting on public endpoints, dependency audit, injection/XSS checks. _(NFR-6)_ The public geocode endpoint is already rate limited (T8); extend to the other public endpoints.
- [ ] **T42** — Accessibility audit and fixes against WCAG 2.2 AA on the main flows, including a contrast re-check of every [BRAND.md](../../BRAND.md) token pair in use. _(NFR-4)_
- [ ] **T43** — Performance testing against the targets (p95 ≤ 500 ms search, first list ≤ 3 s); tune queries, add caching if needed. _(NFR-1, NFR-2)_
- [ ] **T44** — Deployment: choose hosting, CI pipeline (build, lint, test), secret store, production DB, metrics and health checks. Record in `TECH_STACK.md`. _(NFR-8, NFR-9)_

## Testing Strategy
- **Unit tests (xUnit, Vitest):** ranker, affinity updater, time-window and opening-hours logic, dedup, validators. Ranking must be deterministic for fixed inputs.
- **API integration tests** (`Microsoft.AspNetCore.Mvc.Testing`) against SQL Server (a local test database with migrations applied, since spatial behavior must match production). Cover every endpoint's success, validation failure and authorization failure.
- **Source adapter tests** run against recorded fixtures only; no tests call live third-party APIs.
- **Frontend tests (Vitest + React Testing Library)** for components and hooks, with the API client mocked.
- **End-to-end tests (Playwright, `src/e2e`)** run against a real API and database. The Discover flows (location, radius, categories, detail, map, responsive no-scroll) exist from M1; the sign-in-and-feedback flow is added in M3.
- **Evaluation harness (T31)** tracks the personalization success metric and runs on demand.
- **Definition of done for any task:** `dotnet build -warnaserror`, `npm run lint`, `npm test` (which runs web unit, `dotnet test` and end-to-end) and `npm run build` pass; new behavior has tests; self-review against [REVIEW.md](../../REVIEW.md); `STATUS.md` updated.

## Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Eventbrite public search access is restricted | Fewer event sources at launch | Eventbrite is deferred to post-MVP unless access is confirmed. Ticketmaster and user submissions cover events meanwhile. |
| Public Nominatim and OSM tile usage policies forbid heavy use | Geocoding or tiles blocked at public launch | Proxy and cache geocoding server-side from the start (T8); decide on a hosted geocoder and tile provider before M6 (T44). |
| Source ToS or rate limits change or are violated | Loss of data or account bans | Recorded ToS review per source (T14); per-source rate limiting and attribution; adapters isolated. |
| US-wide data volume strains search performance | Slow results (NFR-1) | Spatial and time indexes, bounded candidate set, early volume test (T20), caching if needed. |
| Cold start: little personal history, so personalization looks weak | Success metric hard to show | Interests give an initial signal; the evaluation harness (T31) uses simulated histories; weights are configuration. |
| Opening-hours data is incomplete or messy (OSM) | Wrong "open now" results | Treat missing hours as unknown and show the item with a note; parse conservatively; test with real fixtures. |
| Spam and abusive user submissions | Trust and safety harm | Pre-moderation for new contributors, trust after 3 approvals with revocation, reporting, rate limits, sanitization. |
| Privacy compliance (GDPR-style obligations) | Legal and trust risk | Minimal data, client-side location, export and delete (M6), privacy review (T40). |
| Auto-trust after 3 approvals can be gamed | Spam from trusted accounts | Trusted items stay reportable; reports can auto-hide; moderators can revoke trust. |
| Production hosting and database not yet decided | Late surprises in deployment | Decide in M6 at the latest (T44); keep config environment-driven from day one. |

## Open Items
Carried from [spec.md](../../spec.md) Open Questions and from planning. None blocks M1.

| Item | Needed by | Notes |
|------|-----------|-------|
| Eventbrite API access and ToS | Before any Eventbrite work (post-MVP unless confirmed) | Public event search is restricted. |
| Hosted geocoding and tile provider | Before M6 launch (T44) | Public Nominatim and OSM tiles are not suitable for production load. |
| Anonymous local personalization (remember category choices on the device) | M1, T9 | Default: allowed, in local storage only. |
| Production hosting, production database and CI service | M6 (T44) | Currently TBD in `TECH_STACK.md`. |
| ~~UI component library~~ | Decided in T7 | Plain CSS with the BRAND.md tokens (`src/FunFinder.Web/src/styles/`). |
| Icon set (replacing placeholder emoji), logo mark and favicon | M1, T7 / T12 | Mockups use emoji. Record the icon choice in `TECH_STACK.md`. |
| ~~End-to-end test tool~~ | Decided 2026-12-18 | Playwright Test, recorded in `TECH_STACK.md`. |
| ToS review records for Ticketmaster and OSM | M2, T14 | |
| Social features and itinerary/routing | After MVP | Deferred by decision. |

## Decisions Log
<!-- Date — decision — rationale. -->
- 2026-12-18 — End-to-end tests with Playwright Test in `src/e2e`, run as part of `npm test` alongside web unit and backend tests (one command, fails if any suite fails) — owner asked for a single test command covering unit and end-to-end; brought forward from post-M3.
- 2026-12-18 — No UI component library; plain CSS with BRAND.md tokens as custom properties — the UI is small, the mockup is custom, and it adds no dependency.
- 2026-12-18 — Anonymous settings (place, radius, window, categories) live in browser `localStorage` only — satisfies FR-2 persistence and keeps location off the server (FR-27).
- 2026-12-18 — Single `Item` table for events and sights — shared search, ranking and moderation path.
- 2026-12-18 — SQL does filtering, a pure C# ranker does scoring — indexed queries and unit-testable ranking.
- 2026-12-18 — Eventbrite deferred to post-MVP unless API access is confirmed — restricted public search; avoids blocking M2.
- 2026-12-18 — Geocoding proxied and cached via the API — respects Nominatim's usage policy and keeps user location off the client's direct third-party calls.
- 2026-12-18 — Ingestion runs as hosted services inside the API — simplest for MVP; can be split out later if needed.
- 2026-12-18 — Visual style: professional card grid (Facebook-like light canvas and blue, Amazon-like navy header, orange accent and yellow primary button), after mockup 3 was judged too bright. Mockup 4 is the reference; tokens and rules in [BRAND.md](../../BRAND.md) — gives the build one agreed look and avoids restyling later.
- 2026-12-18 — Mockup 4 is responsive (phone, tablet, desktop) and is the layout reference for T9/T12 — mobile was a defect in the first version and should not regress.
- 2026-12-18 — Known mockup color contrast shortfalls are fixed at build time (T12, T42) via BRAND.md, not by editing the mockup — keeps the mockup as the approved visual reference.
- 2026-12-18 — Repository layout documented in Project Structure: an API project, one `src/FunFinder.Api.Tests` project (integration and unit folders) and a `src/FunFinder.Web/` SPA — one backend test project keeps the MVP simple while separating HTTP-level tests from pure logic tests; split later if it grows.
- 2026-12-18 — Single backend project with folder boundaries (no separate Core/Infrastructure projects yet) — less ceremony for an MVP; the pure `Ranking/` folder can be extracted later.
- 2026-12-18 — Spec decisions (US launch, Identity, Leaflet + Nominatim, `geography` type, 8 categories, trust after 3 approvals) are in the Resolved Decisions table in [spec.md](../../spec.md).
- 2026-12-21 — Distances and the radius are in miles (default 25) end to end, API included — US launch audience; a single unit avoids conversions in the UI. Old saved `radiusKm` settings are ignored rather than migrated.
- 2026-12-21 — Default starting city is Washington, DC, replacing the "ask for location first" screen — a new visitor sees results immediately (intent: useful within seconds); the location can still be changed from the header.
- 2026-12-21 — Initial test data lives in `data/seeding/dc-seed-data.csv` and is loaded by the `seed-events` skill only into an empty database, in one transaction — protects existing data; the Development startup sample data (Chicago, New York, Austin) is unchanged and, if present, makes the skill skip.
