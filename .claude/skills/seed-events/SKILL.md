---
name: seed-events
description: Load the DC-area seed data (data/seeding/dc-seed-data.csv, about 244 sights and events) into the FunFinder database, but only if the database has no items. Never overwrites or modifies existing data. Use when asked to seed the database, load the DC test data, or populate an empty database.
---

# Seed events

Loads `data/seeding/dc-seed-data.csv` into the FunFinder SQL Server database **only when the `Items` table is empty**. If any item exists, nothing is written.

## Prerequisites
- SQL Server Express service `MSSQL$SQLEXPRESS` is running (`Get-Service 'MSSQL$SQLEXPRESS'`). If stopped, tell the user to start it (needs admin rights) and stop.
- The schema exists (migrations applied). The API applies them at startup; alternatively `dotnet ef database update`.
- The connection string is read from user-secrets (`ConnectionStrings:DefaultConnection` of `src/FunFinder.Api`).

## Steps
1. Run a dry run first from the repo root (PowerShell tool):
   `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/seed-events/seed.ps1 -DryRun`
   It reports the target server and database, the item count and whether a load would happen. It validates the whole CSV and writes nothing.
2. If the dry run says the database is empty, run it for real:
   `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/skills/seed-events/seed.ps1`
3. Report the output to the user: rows inserted, or that the load was skipped because items already exist.

## Guarantees (do not weaken these)
- The empty check and all inserts run in one serializable transaction. The check takes a table lock on `Items`, so concurrent writers cannot slip in. Any error rolls back everything.
- Existing rows are never updated or deleted. Categories and the source (`Seed data - DC region`) are looked up by name and only inserted if missing.
- Do not delete items, truncate tables or drop the database to make the load run. If the user wants a reset, ask first and do it as a separate, confirmed step.

## Notes
- In Development the API seeds Chicago/New York/Austin sample items at startup when `Items` is empty. If the API has ever run against this database, it is already non-empty and this skill will skip. To seed DC data into a fresh database, run this skill after the schema exists and before first starting the API, or point `-ConnectionString` at a new empty database.
- Event times in the CSV are fixed dates (Dec 2026 to Mar 2027). Regenerate the CSV if they are in the past.
- Optional: `-ConnectionString "<conn>"` overrides the user-secrets value (for example for a scratch database).
