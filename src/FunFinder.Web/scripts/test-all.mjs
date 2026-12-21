// `npm test`: runs every test suite (web unit, backend unit and integration, end-to-end),
// keeps going after a failure so the report is complete, and exits non-zero if any suite failed.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const webDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const repoRoot = path.resolve(webDir, '../..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const suites = [
  { name: 'Web unit tests with coverage (Vitest)', cmd: npm, args: ['run', 'test:coverage'], cwd: webDir },
  { name: 'Backend unit + integration tests with coverage (xUnit)', cmd: npm, args: ['run', 'test:backend'], cwd: webDir },
  { name: 'End-to-end tests (Playwright)', cmd: npm, args: ['test'], cwd: path.join(repoRoot, 'src/e2e') },
];

const results = [];
for (const s of suites) {
  console.log(`\n=== ${s.name} ===`);
  const r = spawnSync(s.cmd, s.args, { cwd: s.cwd, stdio: 'inherit', shell: process.platform === 'win32' });
  results.push({ name: s.name, ok: r.status === 0 });
}

console.log('\n=== Summary ===');
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
