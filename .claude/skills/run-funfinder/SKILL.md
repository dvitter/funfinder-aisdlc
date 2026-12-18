---
name: run-funfinder
description: Start the FunFinder app locally - the API first, then the Vite web app once the API is up. Use when asked to run, start or launch FunFinder, or to see a change working in the real app.
---

# Run FunFinder

Start the API, wait until it is ready, then start the web app. Run from the repo root (`c:\Source\funfinder-aisdlc`).

## Prerequisites
- SQL Server Express service `MSSQL$SQLEXPRESS` must be running. Check with `Get-Service 'MSSQL$SQLEXPRESS'`. If it is stopped, tell the user to start it (needs admin rights); do not continue.
- The API connection string is in user-secrets (`ConnectionStrings:DefaultConnection`). In Development the API applies migrations and seeds sample data (Chicago, New York, Austin) at startup.
- Run `npm install` in `src/FunFinder.Web` first only if `node_modules` is missing.

## Steps
1. **Start the API** in the background (Bash tool, `run_in_background: true`):
   `dotnet run --project src/FunFinder.Api --launch-profile http`
   It listens on `http://localhost:5031`.
2. **Wait until it is ready.** Poll (a short until-loop, not a long sleep) until this returns HTTP 200:
   `curl -s -o /dev/null -w "%{http_code}" http://localhost:5031/api/health`
   Give up after about 60 seconds and report the API's output instead of starting the web app.
3. **Start the web app** in the background, only after step 2 succeeded:
   `npm run dev` with the working directory `src/FunFinder.Web`
   It serves `http://localhost:5173` and proxies `/api` to the API on port 5031.
4. **Verify through the proxy:** `curl -s http://localhost:5173/api/categories` returns the 8 categories.
5. Tell the user the app is at `http://localhost:5173`. On first visit they need to set a location (or try Chicago, which has the sample data).

## Stopping
Stop only the two processes you started, by their task or process id. Do not kill other `dotnet` or `node` processes.

## Troubleshooting
- Port 5031 or 5173 already in use: report it and ask before changing ports or stopping anything.
- API fails at startup with a SQL error: the SQL Server service is stopped or the secret is missing (`dotnet user-secrets list --project src/FunFinder.Api`).
- Rebuilding is automatic with `dotnet run`; Vite hot-reloads front-end changes.
