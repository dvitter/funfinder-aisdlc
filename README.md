# FunFinder

FunFinder is a web app that shows nearby events and sights that are happening or open when you are free. Set your location, a search radius and a time window (such as tonight or this weekend), and get a ranked list and map of things to do. Visitors can browse without signing up. Signed-in users add interests and give feedback, and the results get more relevant over time.

## A learning project

This is a learning project. I'm using it to learn the AI software development lifecycle (AI SDLC): working with an AI coding agent through intent, spec, plan, implementation, review and status tracking. It is not a production product, and the way it is built may change as I learn.

## Status

Milestone 1 is built: anonymous discovery. A visitor sees nearby events and sights for a chosen time window, radius (in miles) and categories, as a ranked card list or on a map, and can open an item's detail page. The app starts in Washington, DC. Accounts, personalization, third-party data ingestion, submissions and moderation are not built yet. See [docs/spec.md](docs/spec.md) for what the product does today and [docs/STATUS.md](docs/STATUS.md) for progress.

## Stack

- Backend: C# / ASP.NET Core Web API on .NET 10, EF Core on SQL Server (spatial `geography` queries)
- Frontend: React and TypeScript, built with Vite; Leaflet maps
- Tests: xUnit (backend), Vitest (web), Playwright (end to end)

Details are in [docs/TECH_STACK.md](docs/TECH_STACK.md).

## Project structure

```
funfinder-aisdlc/
├── FunFinder.sln                 .NET solution (Api + Api.Tests)
├── lefthook.yml                  Git pre-commit hook (format, lint, types, gitleaks)
├── AGENTS.md                     Instructions for AI coding agents
├── data/seeding/                 dc-seed-data.csv: Washington, DC test data (244 items)
├── docs/                         Spec, change folders (docs/changes/), status, review policy, brand, mockups
├── .claude/                      Agent hooks and project skills (run-funfinder, stop-funfinder, run-tests, seed-events)
└── src/
    ├── FunFinder.Api/            ASP.NET Core Web API (Endpoints, Domain, Data and migrations, Search, Ranking)
    ├── FunFinder.Api.Tests/      xUnit unit and integration tests
    ├── FunFinder.Web/            React + TypeScript app (Vite); also holds the npm scripts for the whole repo
    └── e2e/                      Playwright end-to-end tests (own API and Vite servers)
```

## Setting up

### Prerequisites

Windows is assumed (the seed script and some tooling use PowerShell).

- [.NET SDK](https://dotnet.microsoft.com/download) able to build `net10.0`
- [Node.js](https://nodejs.org/) and npm
- SQL Server Express with the default instance name `SQLEXPRESS`; the Windows service `MSSQL$SQLEXPRESS` must be running
- [gitleaks](https://github.com/gitleaks/gitleaks): `winget install Gitleaks.Gitleaks` (used by the pre-commit hook and `npm run check`)

### 1. Install dependencies

```powershell
dotnet tool restore                      # EF Core tools (dotnet-ef)
cd src/FunFinder.Web; npm install        # web app; also installs the git pre-commit hook
cd ../e2e; npm install                   # end-to-end tests
npx playwright install chromium          # browser for the end-to-end tests
```

### 2. Point the API at your database

The connection string is a user secret, never committed. From the repo root (use your own server name if it isn't `.\SQLEXPRESS`):

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=.\SQLEXPRESS;Database=FunFinder;Trusted_Connection=True;TrustServerCertificate=True;" --project src/FunFinder.Api
```

### 3. Create the database and load the DC seed data

Do this **before the first time you start the API**. In Development the API seeds a few sample items (Chicago, New York, Austin) when the database is empty, and the DC seed script only loads into an empty database.

```powershell
dotnet ef database update --project src/FunFinder.Api
powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/seed-events/seed.ps1 -DryRun   # validates the CSV, writes nothing
powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/seed-events/seed.ps1           # loads 244 items
```

The script (also available to agents as the `seed-events` skill) loads [data/seeding/dc-seed-data.csv](data/seeding/dc-seed-data.csv): 97 sights and 147 events within 50 miles of Washington, DC. It never updates or deletes existing rows, and skips the load if any item already exists. Venues are real; the event listings are invented test data, and event dates run from December 2026 to March 2027, so regenerate the CSV once they are in the past.

If you already started the API against this database, it contains the sample items and the seed will skip. Either use a new empty database (change the database name in the connection string) or drop the existing one first.

### 4. Run the app

In two terminals (or use the `run-funfinder` and `stop-funfinder` skills with Claude Code):

```powershell
dotnet run --project src/FunFinder.Api --launch-profile http   # API on http://localhost:5031
cd src/FunFinder.Web; npm run dev                              # web app on http://localhost:5173
```

Open http://localhost:5173. It starts in Washington, DC. The Vite dev server proxies `/api` to the API.

## Checks and tests

Run the npm commands from `src/FunFinder.Web`.

| Command | What it does |
|---------|--------------|
| `npm test` | All tests: web unit (Vitest), backend (`dotnet test`) and end-to-end (Playwright). Needs SQL Server running; it uses the databases `FunFinder_Test` and `FunFinder_E2E`, which it recreates. |
| `npm run check` | Everything in [docs/STANDARDS.md](docs/STANDARDS.md): format, lint (with accessibility and complexity rules), types, secret scan, tests with 80% coverage (web and backend), and end-to-end |
| `npm run check:quick` | The same without end-to-end |
| `npm run lint` / `npm run format` | ESLint / Prettier and `dotnet format` (write) |
| `dotnet build -warnaserror` (repo root) | Backend build and analyzers |

## Project documents

## Project documents

| Document | Purpose |
|----------|---------|
| [docs/spec.md](docs/spec.md) | What the product does today |
| [docs/changes/](docs/changes/) | One folder per change, each with its `intent.md` (why) and `plan.md` (how and in what order) |
| [docs/TECH_STACK.md](docs/TECH_STACK.md) | Approved tools and conventions |
| [docs/STATUS.md](docs/STATUS.md) | Current progress and next steps |
| [docs/REVIEW.md](docs/REVIEW.md) | Review checklist and log |
| [docs/BRAND.md](docs/BRAND.md) | Visual style and branding |
| [docs/mockups/](docs/mockups/) | Home page mockups with screenshots |
| [AGENTS.md](AGENTS.md) | Instructions for AI coding agents |
