// `npm run check`: every check in docs/STANDARDS.md. `--quick` (npm run check:quick) skips the
// end-to-end tests. Keeps going after a failure so the
// report is complete, prints only the output of failed steps, and exits non-zero if any step failed.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { realpathSync } from 'node:fs';

// Canonical path casing: a lowercase drive letter (c:\...) makes Vitest load two copies of itself and fail.
const webDir = realpathSync.native(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const repoRoot = path.resolve(webDir, '../..');
const win = process.platform === 'win32';
const npm = win ? 'npm.cmd' : 'npm';

const quick = process.argv.includes('--quick');
// `--no-sql` (used by CI, which has no SQL Server) skips the backend tests and end-to-end tests, which need one.
const noSql = process.argv.includes('--no-sql');
const e2e = path.join(repoRoot, 'src/e2e');

const steps = [
  { name: 'Prettier (format check)', cmd: 'npx', args: ['prettier', '--check', 'src'], cwd: webDir },
  { name: 'ESLint (TypeScript, React Hooks, a11y, complexity <= 15)', cmd: npm, args: ['run', 'lint'], cwd: webDir },
  { name: 'TypeScript (tsc)', cmd: 'npx', args: ['tsc', '-b'], cwd: webDir },
  { name: 'C# format (dotnet format)', cmd: 'dotnet', args: ['format', 'FunFinder.sln', '--verify-no-changes'], cwd: repoRoot },
  { name: 'C# build, analyzers and complexity <= 15 (warnings as errors)', cmd: 'dotnet', args: ['build', '-warnaserror', '--nologo', '-v', 'q'], cwd: repoRoot },
  { name: 'gitleaks (all commits and the working tree)', cmd: 'node', args: ['scripts/gitleaks.mjs'], cwd: webDir },
  { name: 'Web unit tests with coverage >= 80% (Vitest)', cmd: npm, args: ['run', 'test:coverage'], cwd: webDir },
  ...(noSql ? [] : [{ name: 'Backend tests with coverage >= 80% (xUnit)', cmd: npm, args: ['run', 'test:backend'], cwd: webDir }]),
  ...(quick || noSql ? [] : [{ name: 'End-to-end tests (Playwright)', cmd: npm, args: ['test'], cwd: e2e }]),
];

const results = [];
for (const s of steps) {
  const r = spawnSync(s.cmd, s.args, { cwd: s.cwd, encoding: 'utf8', shell: win });
  const ok = r.status === 0;
  results.push({ name: s.name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${s.name}`);
  if (!ok) console.log(`${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n') + '\n');
}
process.exit(results.every((r) => r.ok) ? 0 : 1);
