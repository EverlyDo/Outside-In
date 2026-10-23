// Electron's own installer (extract-zip) stops partway under Node 26 and leaves no path.txt.
// If that happened, unpack the cached zip with macOS ditto instead. No-op when Electron is fine.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';

const dir = join(import.meta.dirname, '..', 'node_modules', 'electron');
if (existsSync(join(dir, 'path.txt')) || process.platform !== 'darwin') process.exit(0);

const { version } = createRequire(import.meta.url)(join(dir, 'package.json'));
const name = `electron-v${version}-darwin-${process.arch}.zip`;
const cache = process.env.ELECTRON_CACHE || join(homedir(), 'Library', 'Caches', 'electron');
const zip = existsSync(cache)
  ? readdirSync(cache).map((d) => join(cache, d, name)).find((p) => existsSync(p))
  : undefined;
if (!zip) {
  console.error(`[ensure-electron] ${name} not in ${cache}; run: node node_modules/electron/install.js`);
  process.exit(0);
}
execFileSync('rm', ['-rf', join(dir, 'dist')]);
execFileSync('ditto', ['-x', '-k', zip, join(dir, 'dist')]);
writeFileSync(join(dir, 'path.txt'), 'Electron.app/Contents/MacOS/Electron');
console.log(`[ensure-electron] unpacked ${name}`);
