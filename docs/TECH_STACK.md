# Tech Stack

> Approved languages, frameworks, and tools. Agents must not introduce dependencies outside this list without recording the change here.

## Architecture Overview
FunFinder is a two-tier web application:

- **Backend API** — a C# ASP.NET Core Web API on .NET 10, exposing a JSON/HTTP REST interface.
- **Frontend** — a React single-page application (SPA) that consumes the API over HTTPS.

The two are built, tested, and deployed independently and communicate only through the API contract.

## Languages & Runtimes
| Name | Version | Purpose |
|------|---------|---------|
| C# | 14 (ships with .NET 10) | Backend API |
| .NET | 10 (LTS) | Backend runtime and SDK |
| TypeScript | 5.x | Frontend language (strict mode) |
| Node.js | 22 LTS or later | Frontend tooling and build |

## Frameworks & Libraries
### Backend
| Name | Version | Purpose |
|------|---------|---------|
| ASP.NET Core Web API | 10 | HTTP API (controllers or minimal APIs) |
| Entity Framework Core | 10 | Data access / ORM |
| Microsoft.EntityFrameworkCore.SqlServer | 10 | EF Core provider for SQL Server |
| Microsoft.EntityFrameworkCore.Design / `dotnet-ef` tool | 10 | Migrations |
| Microsoft.AspNetCore.OpenApi | 10 | OpenAPI document generation |
| ASP.NET Core Identity (Microsoft.AspNetCore.Identity.EntityFrameworkCore) | 10 | Authentication, users and roles |
| Microsoft.EntityFrameworkCore.SqlServer.NetTopologySuite | 10 | Spatial (`geography`) types and radius queries |
| xUnit | latest 2.x/3.x | Unit and integration tests |
| Microsoft.AspNetCore.Mvc.Testing | 10 | In-process API integration tests |

### Frontend
| Name | Version | Purpose |
|------|---------|---------|
| React | 19.x | UI library |
| Vite | latest stable | Dev server and bundler |
| React Router | latest stable | Client-side routing |
| TanStack Query | latest stable | Server-state fetching and caching |
| Vitest | latest stable | Unit/component tests |
| React Testing Library | latest stable | Component testing |
| ESLint + Prettier | latest stable | Lint and format |
| Leaflet + react-leaflet | latest stable | Map display (OpenStreetMap tiles, with attribution) |
| Playwright Test (`@playwright/test`, in `src/e2e`) | 1.66 | End-to-end tests (Chromium) against a real API and database. Approved 2026-12-18. |

> **UI:** no component library. Plain CSS with the [BRAND.md](BRAND.md) tokens as custom properties (`src/FunFinder.Web/src/styles/tokens.css`). Decided in T7.
> **Icons:** emoji placeholders remain (with `aria-hidden` and text labels). An icon set is still to be chosen (T12/T42).
> **API types:** hand-written in `src/api/client.ts` and kept in step with the API; generating them from OpenAPI is not done yet.
> **Dev:** the Vite dev server proxies `/api` to `http://localhost:5031` (the API's `http` launch profile). Set `VITE_API_URL` for other setups.

### External services
| Name | Purpose | Notes |
|------|---------|-------|
| Ticketmaster Discovery API | Event ingestion | Respect rate limits and attribution |
| OpenStreetMap / Overpass API | Sights and venues ingestion | ODbL attribution required |
| Eventbrite API | Event ingestion | Access is restricted; confirm before building |
| Nominatim (OSM) | Geocoding | Public instance has strict usage limits; plan a hosted option before launch. Proxied by `GET /api/geocode` (cached 1 day, 1 call/s, generic User-Agent, query text never logged). Config: `Geocoding:BaseUrl`, `Geocoding:UserAgent`. |

## Database
- **SQL Server 2022**, hosted locally in the development environment.
- Accessed only through EF Core (`Microsoft.EntityFrameworkCore.SqlServer`); schema changes via EF Core migrations checked into the repo.
- The connection string lives in user-secrets or environment variables (key `ConnectionStrings:DefaultConnection`), never in committed files.
- Production database hosting is TBD.

## Infrastructure & Hosting
- Backend API runs as a containerized or app-service-hosted ASP.NET Core app (host TBD).
- Frontend is built to static assets and served from static hosting or a CDN (host TBD).
- The API enables CORS for the frontend origin only.
- Configuration via `appsettings.json` and environment variables; secrets via user-secrets locally and a secret store in deployed environments. Never commit secrets.

## Tooling
<!-- Build, lint, format, test, CI/CD. -->
| Concern | Tool | Command |
|---------|------|---------|
| Build (API) | .NET SDK | `dotnet build` |
| Build (Web) | Vite | `npm run build` |
| Test (API) | xUnit via `dotnet test` | `dotnet test` |
| Test (Web unit) | Vitest | `npm run test:unit` |
| Test (E2E) | Playwright Test | `npm run test:e2e` (from `src/FunFinder.Web`) or `npm test` in `src/e2e` |
| Test (all) | Node runner `src/FunFinder.Web/scripts/test-all.mjs` | `npm test` (from `src/FunFinder.Web`): runs web unit and backend tests (both with 80% coverage thresholds) and E2E; fails if any fails |
| Lint (API) | .NET analyzers (warnings as errors) | `dotnet build -warnaserror` |
| Lint (Web) | ESLint | `npm run lint` |
| Format (API) | `dotnet format` | `dotnet format` |
| Format (Web) | Prettier | `npm run format` (also runs `dotnet format`) |
| Check (all) | Node runner `src/FunFinder.Web/scripts/check.mjs`; rules in [STANDARDS.md](STANDARDS.md) | `npm run check` (from `src/FunFinder.Web`): Prettier check, ESLint (recommended TypeScript, React Hooks and `jsx-a11y` rules; complexity <= 15), `tsc`, `dotnet format --verify-no-changes`, `dotnet build -warnaserror` (analyzers; CA1502 complexity <= 15 via `CodeMetricsConfig.txt`), gitleaks (all commits and the working tree; `.gitleaks.toml` allows the git-ignored `.env`), web unit tests with >= 80% coverage, backend tests with >= 80% line and branch coverage, end-to-end tests |
| CI | GitHub Actions (`.github/workflows/ci.yml`, job `check`) | On every push: installs gitleaks and scans the repo, then installs Node and uv and runs `npm run check:quick -- --no-sql` (no end-to-end tests, and no backend tests because the runner has no SQL Server). Uses no secrets. |
| Check (quick) | Same runner with `--quick` | `npm run check:quick`: everything in `npm run check` except the end-to-end tests |
| Git hooks | Lefthook (`lefthook.yml`, dev dependency of `src/FunFinder.Web`; `npm install` installs the hook) | pre-commit: format staged files, then lint, types and gitleaks; no tests |
| Secret scan | gitleaks (installed separately: `winget install Gitleaks.Gitleaks`) | `node scripts/gitleaks.mjs [--staged]` |
| Accessibility lint | `eslint-plugin-jsx-a11y` (dev dependency; an `overrides` entry in `package.json` lets it run on ESLint 10, which its peer range does not list yet) | part of `npm run lint` |
| Coverage (web) | `@vitest/coverage-v8` (dev dependency) | `npm run test:coverage`; thresholds of 80% in `vite.config.ts` |
| Coverage (backend) | `coverlet.collector` (already in the test project); `coverage.runsettings` excludes generated migrations | `npm run test:backend` (`scripts/backend-tests.mjs`): runs `dotnet test` with coverage and fails below 80% line or branch coverage of `FunFinder.Api` |
| Migrations | EF Core tools | `dotnet ef migrations add <Name>` / `dotnet ef database update` |
| Run (API) | .NET SDK | `dotnet run --project src/FunFinder.Api` |
| Run (Web) | Vite | `npm run dev` |

Web commands run from `src/FunFinder.Web/`; API commands run from the repo root.

## Conventions
<!-- Code style, naming, folder layout. -->
- Proposed repository layout:
  - `FunFinder.sln` — .NET solution (Api and Api.Tests)
  - `src/FunFinder.Api/` — ASP.NET Core Web API project
  - `src/FunFinder.Api.Tests/` — xUnit backend test project: `Integration/` (Web API tests), `Unit/` (ranking and other logic), `Ingestion/` (adapter fixture tests), `Fixtures/`
  - `src/FunFinder.Web/` — React + TypeScript app (Vite); frontend tests sit beside the code
  - `src/e2e/` — Playwright end-to-end tests. Starts its own API (port 5131) and Vite server (port 5273) against database `FunFinder_E2E`, recreated each run; never touches dev data or a running dev server
  - `docs/` — project documents
  - Full tree and rationale: [plan.md](plan.md#project-structure)
- C#: nullable reference types enabled; PascalCase for types and members, `I` prefix for interfaces, `Async` suffix for async methods; follow `.editorconfig`.
- API: RESTful, JSON, camelCase property names; plural-noun routes (e.g. `/api/events`); standard HTTP status codes; `ProblemDetails` for errors; documented via OpenAPI.
- React: function components and hooks only; one component per file, PascalCase filenames; TypeScript `strict` on; no `any` without justification.
- Frontend API access goes through a single typed API client module, not ad hoc `fetch` calls in components.
- Every behavior change ships with tests.

## Rationale
- **.NET 10 / C#**: long-term-support runtime with strong performance, tooling, and a mature web API framework.
- **React + TypeScript**: large ecosystem, component model suited to an interactive discovery UI, and type safety shared in spirit with the C# backend.
- **Separate SPA and API**: lets each tier be developed, tested, scaled, and deployed independently, and keeps the API reusable by future clients.
- **Vite over Create React App**: CRA is deprecated; Vite is the current standard for fast builds and dev server.
- **SQL Server 2022 + EF Core**: relational store with first-class .NET support; running it locally keeps development simple and offline-capable.
- Alternatives not chosen: Blazor (team wants React), Next.js (SSR not required by the spec at this time).
