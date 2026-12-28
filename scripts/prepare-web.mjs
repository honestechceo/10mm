// Copies the game's web files into www/ for the iPhone app.
// `node scripts/prepare-web.mjs --app` also adds Capacitor's bridge (capacitor.js) so native
// features like vibration work inside the app. The website itself never needs this.
import { readdir, mkdir, copyFile, rm, readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
const root = process.cwd();
const dest = join(root, 'www');
const forApp = process.argv.includes('--app');
await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
const extensions = new Set(['.html', '.svg', '.webp', '.png', '.jpg', '.jpeg', '.gif', '.css', '.js', '.mp3', '.m4a', '.wav', '.ogg', '.json', '.woff2', '.txt']);
const skip = new Set(['package.json', 'package-lock.json', 'capacitor.config.json', 'privacy.html', 'support.html']);
let count = 0;
for (const entry of await readdir(root, { withFileTypes: true })) {
  if (!entry.isFile()) continue;
  if (!extensions.has(extname(entry.name).toLowerCase())) continue;
  if (skip.has(entry.name)) continue;
  await copyFile(join(root, entry.name), join(dest, entry.name));
  count++;
}
// Recursively bundle game asset folders, preserving sprite paths.
// Source and concept art that the game never loads stays out of the app bundle.
const skipAssets = new Set(['lt/technicians', 'lt/valley-art', 'lt/approved-concept.png', 'lt/hud-concept.png', 'lt/asset-sheet.png']);
async function copyAssets(dir) {
  await mkdir(join(dest, dir), { recursive: true });
  for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
    const rel = join(dir, entry.name);
    if (skipAssets.has(rel)) continue;
    if (entry.isDirectory()) await copyAssets(rel);
    else if (entry.isFile() && extensions.has(extname(entry.name).toLowerCase())) {
      await copyFile(join(root, rel), join(dest, rel)); count++;
    }
  }
}
for (const dir of ['lt', 'redline-art', 'nextgen-sprites']) await copyAssets(dir);
const manifest = JSON.parse(await readFile(join(dest,'nextgen-sprites','manifest.json'),'utf8'));
let sprites = 0;
for (const gender of ['male','female']) for (const paths of Object.values(manifest[gender])) for (const path of paths) {
  const bytes = await readFile(join(dest,'nextgen-sprites',path));
  if (bytes.toString('ascii',0,4)!=='RIFF' || bytes.toString('ascii',8,12)!=='WEBP') throw new Error('Invalid sprite: '+path);
  sprites++;
}
if (sprites !== 100) throw new Error('Expected 100 sprites, got '+sprites);
console.log('Verified',sprites,'NextGen sprites in deployment output');
if (!count) throw new Error('No web assets found');
if (forApp) {
  await copyFile(join(root, 'node_modules/@capacitor/core/dist/capacitor.js'), join(dest, 'capacitor.js'));
  const page = join(dest, 'index.html');
  const html = await readFile(page, 'utf8');
  await writeFile(page, html.replace('<head>', '<head><script src="capacitor.js"></script>'));
  console.log('Added capacitor.js for the iPhone app');
}
console.log('Bundled', count, 'web files in www/');
