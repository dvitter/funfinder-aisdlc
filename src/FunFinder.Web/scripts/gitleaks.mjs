// Runs gitleaks, finding the binary on PATH or in the winget install folder (a shell started
// before the install does not have it on PATH yet). Usage: node scripts/gitleaks.mjs [--staged]
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function find() {
  if (spawnSync('gitleaks', ['version'], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0) {
    return 'gitleaks';
  }
  const local = process.env.LOCALAPPDATA;
  if (!local) return null;
  const root = path.join(local, 'Microsoft', 'WinGet', 'Packages');
  if (!existsSync(root)) return null;
  const dir = readdirSync(root).find((d) => d.startsWith('Gitleaks.Gitleaks'));
  const exe = dir && path.join(root, dir, 'gitleaks.exe');
  return exe && existsSync(exe) ? exe : null;
}

const bin = find();
if (!bin) {
  console.error('gitleaks is not installed. Install it (winget install Gitleaks.Gitleaks) and retry.');
  process.exit(1);
}
// --staged: only staged changes (pre-commit). Default: all commits plus the working tree (the whole repo).
const staged = process.argv.includes('--staged');
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const common = ['--no-banner', '--redact', '--config', path.join(repoRoot, '.gitleaks.toml')];
const runs = staged
  ? [['git', ...common, '--staged']]
  : [
      ['git', ...common],
      ['dir', ...common, repoRoot],
    ];
let status = 0;
for (const args of runs) {
  const r = spawnSync(bin, args, { stdio: 'inherit', cwd: repoRoot });
  if (r.status !== 0) status = r.status ?? 1;
}
process.exit(status);
