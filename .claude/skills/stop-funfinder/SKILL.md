---
name: stop-funfinder
description: Stop the locally running FunFinder app - the web app (Vite, port 5173) and the API (port 5031). Use when asked to stop, shut down or quit FunFinder, or before rebuilding when the API is locking its files.
---

# Stop FunFinder

Shut down the web app first, then the API. Only stop FunFinder's own processes; never kill other `dotnet` or `node` processes.

## Steps
1. **If this session started them** (via /run-funfinder), stop the two background tasks with TaskStop, web app first, then the API. This is the cleanest way.
2. **Otherwise, find what is listening** (PowerShell):
   `Get-NetTCPConnection -LocalPort 5173,5031 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalPort,OwningProcess`
3. **Check each process is FunFinder's** before stopping it:
   `Get-CimInstance Win32_Process -Filter "ProcessId=<pid>" | Select-Object ProcessId,Name,CommandLine`
   - Port 5173: a `node` process whose command line contains `vite` or `FunFinder.Web`.
   - Port 5031: `FunFinder.Api.exe`, or a `dotnet` process whose command line contains `FunFinder.Api`.
   If a listener does not match, leave it alone and tell the user what is on that port.
4. **Stop the matching processes with their children** (the dev servers spawn child processes):
   `taskkill /PID <pid> /T /F`
5. **Confirm** both ports are free by re-running the step 2 command; it should print nothing.
6. Report what was stopped, and anything left running and why.

## Notes
- If neither port is in use, say FunFinder is not running; there is nothing to do.
- Stopping the API releases the locks on `src/FunFinder.Api/bin`, which fixes "file is being used by another process" build errors.
- This does not stop SQL Server. Leave that service alone.
