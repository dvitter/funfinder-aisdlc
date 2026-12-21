// Backend tests (xUnit) with code coverage. Fails if line or branch coverage of FunFinder.Api is
// below the threshold. Settings (generated migrations excluded) are in /coverage.runsettings.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const THRESHOLD = 80;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const results = path.join(repoRoot, 'src/FunFinder.Api.Tests/TestResults');
rmSync(results, { recursive: true, force: true });

const test = spawnSync(
  'dotnet',
  ['test', '--nologo', '-v', 'q', '--settings', 'coverage.runsettings', '--collect:XPlat Code Coverage', '--results-directory', results],
  { cwd: repoRoot, stdio: 'inherit' },
);
if (test.status !== 0) process.exit(test.status ?? 1);

function findReport(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const found = findReport(full);
      if (found) return found;
    } else if (entry.name === 'coverage.cobertura.xml') return full;
  }
  return null;
}

const report = existsSync(results) ? findReport(results) : null;
if (!report) {
  console.error('No coverage report was produced.');
  process.exit(1);
}
const root = readFileSync(report, 'utf8').match(/<coverage [^>]*>/)?.[0] ?? '';
const rate = (name) => Number(root.match(new RegExp(`${name}-rate="([\\d.]+)"`))?.[1] ?? 0) * 100;
const lines = rate('line');
const branches = rate('branch');
console.log(`Backend coverage: lines ${lines.toFixed(1)}%, branches ${branches.toFixed(1)}% (threshold ${THRESHOLD}%)`);
if (lines < THRESHOLD || branches < THRESHOLD) {
  console.error(`ERROR: backend coverage is below the ${THRESHOLD}% threshold.`);
  process.exit(1);
}
