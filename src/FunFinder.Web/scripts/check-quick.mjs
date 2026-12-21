// `npm run check:quick`: every check except the end-to-end tests. Keeps going after a failure so the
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

const steps = [
  { name: 'Prettier (format check)', cmd: 'npx', args: ['prettier', '--check', 'src'], cwd: webDir },
  { name: 'ESLint', cmd: npm, args: ['run', 'lint'], cwd: webDir },
  { name: 'TypeScript', cmd: 'npx', args: ['tsc', '-b'], cwd: webDir },
  { name: 'Backend build (warnings as errors)', cmd: 'dotnet', args: ['build', '-warnaserror', '--nologo', '-v', 'q'], cwd: repoRoot },
  { name: 'Web unit tests (Vitest)', cmd: npm, args: ['run', 'test:unit'], cwd: webDir },
  { name: 'Backend tests (xUnit)', cmd: 'dotnet', args: ['test', '--nologo', '-v', 'q'], cwd: repoRoot },
  { name: 'gitleaks', cmd: 'node', args: ['scripts/gitleaks.mjs'], cwd: webDir },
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
