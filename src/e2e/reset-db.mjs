// Start every run from an empty E2E database; the API then migrates and seeds sample data at startup.
// Runs as part of the API server's start command (Playwright starts web servers before globalSetup).
import { execFileSync } from 'node:child_process';

execFileSync('dotnet', ['ef', 'database', 'drop', '--force', '--project', '../FunFinder.Api'], {
  stdio: 'inherit',
  env: process.env,
});
