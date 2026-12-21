// Runs gitleaks, finding the binary on PATH or in the winget install folder (a shell started
// before the install does not have it on PATH yet). Usage: node scripts/gitleaks.mjs [--staged]
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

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
const staged = process.argv.includes('--staged');
const args = ['git', '--no-banner', '--redact', ...(staged ? ['--staged'] : [])];
process.exit(spawnSync(bin, args, { stdio: 'inherit' }).status ?? 1);
