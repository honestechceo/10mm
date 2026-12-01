// Lists every file in www/ with its SHA-256 for small (delta) live updates.
//   files.json  {"game.js": "<sha256>", "lt/hero.webp": "<sha256>", ...}  (published with each live update)
//   stdout      one "<sha256> <path>" line per file, for the workflow to copy new files to the live-files branch
// Usage: node scripts/live-files.mjs files.json      (after prepare-web.mjs --app and live-version.mjs)
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';

async function files(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await files(p))); else out.push(p);
  }
  return out;
}
const list = {};
const lines = [];
for (const f of (await files('www')).sort()) {
  const name = relative('www', f).split(sep).join('/');
  const hash = createHash('sha256').update(await readFile(f)).digest('hex');
  list[name] = hash;
  lines.push(hash + ' ' + f);
}
await writeFile(process.argv[2] || 'files.json', JSON.stringify(list));
console.log(lines.join('\n'));
