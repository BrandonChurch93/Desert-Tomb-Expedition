// wallshare.mjs <dist> <outdir>: READ ONLY, page-only switches. How much of the south end wall's light at near-door is baked torch light?
// Candidates switched one at a time in the page; pictures written unmarked; differences counted by code inside the sliver boxes.
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const server = await serveDist({ dir: process.argv[2] });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};
const draw = async (cam) => { await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); await window.__DTE__.draw(); }, cam); return pixels(); };
const still = async (v) => { await page.evaluate((v) => window.__DTE__.still(v), v); return pixels(); };

const NEAR = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const REG = { 'mural-left': [140, 80, 520, 370], 'mural-right': [760, 80, 1140, 370], 'dado-left': [140, 430, 520, 560], 'dado-right': [760, 430, 1140, 560], 'jamb-left': [540, 360, 578, 570], 'jamb-right': [702, 360, 740, 570], 'hood': [540, 130, 740, 320] };
const means = (a) => Object.fromEntries(Object.entries(REG).map(([k, [x0, y0, x1, y1]]) => { let r = 0, g = 0, b = 0, n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 1280 + x) * 4; r += a[i]; g += a[i + 1]; b += a[i + 2]; n++; } return [k, [r / n, g / n, b / n].map((v) => +v.toFixed(1)).join('/')]; }));
const lights = (pats, on) => page.evaluate(([pats, on]) => { let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s; let k = 0; const names = [];
  scene.traverse((o) => { if (!o.isLight) return; const nm = o.name || o.type; if (!pats.some((p) => nm.startsWith(p))) return; if (!on && o.visible) { o.userData.__wasOn = true; o.visible = false; k++; names.push(nm); } else if (on && o.userData.__wasOn) { o.visible = true; delete o.userData.__wasOn; k++; } }); return k + ' ' + names.join(','); }, [pats, on]);
const shot = async (tag) => { const a = await draw(NEAR); writePng(`${out}/near-door@${tag}.png`, { width: 1280, height: 720, data: a }); console.log('WALL', tag, JSON.stringify(means(a))); return a; };
await still('gallery.look');
await shot('lit-as-is');
console.log('WALL off', await lights(['gallery_foreground_bounce_fill', 'gallery_side_bounce_fill', 'gallery_foot_amber_glow'], false)); await shot('fills-off');
console.log('WALL off', await lights(['gallery_torch_light'], false)); await shot('fills-and-torch-lamps-off');
console.log('WALL off', await lights(['camp_', 'Hemisphere', 'Ambient', 'Directional'], false)); await shot('only-baked-left');
await lights(['gallery_', 'camp_', 'Hemisphere', 'Ambient', 'Directional'], true); await shot('lit-as-is2');
const all = await page.evaluate(() => { let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s; const r = []; scene.traverse((o) => { if (o.isLight) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (v) r.push(`${o.name || o.type}:${o.type}:${(+o.intensity).toFixed(2)}`); } }); return r; });
console.log('WALL lights shown', all.join(' | '));
await b.browser.close(); await server.close(); console.log('WALL_DONE');
