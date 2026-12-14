// net.mjs <dist> <outdir>: READ ONLY, page-only switch. The small web net at the foot of the Bay 1 column (gallery_cobweb_drapes), as it is and taken away in the page.
// was: corner.mjs
// The arch_sand triangle under each given pixel (own-space corners, uv, second uv, normal), and the corner's colour with a few
// page-only switches. Crops are written unmarked.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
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

const VIEWS = [['near-door', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]], ['net-left-whole', [[1.0, -1.85, -76.2], [3.3, -3.2, -73.4], 43]], ['net-right-whole', [[-1.0, -1.85, -76.2], [-3.3, -3.2, -73.4], 43]], ['net-left-from-door', [[0.2, -1.85, -71.2], [3.3, -3.2, -73.4], 43]],
  ['gallery-back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]], ['gallery-fwd', [[0, -1.85, -73.0], [0, -1.6, -92.0], 43]], ['walk-mid-back', [[0.6, -1.85, -84.0], [-0.3, -1.7, -72.0], 43]]];
const diff = (a, o) => { let px = 0, mx = 0, brighter = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; if (o[i] > a[i]) brighter++; } } return `px ${px} max ${mx} brighter ${brighter}`; };
const take = async (tag) => { const r = {}; for (const [nm, cam] of VIEWS) { r[nm] = await draw(cam); writePng(`${out}/${nm}@${tag}.png`, { width: 1280, height: 720, data: r[nm] }); }
  for (const v of ['gallery.test', 'gallery.look']) { r[v] = await still(v); writePng(`${out}/${v}@${tag}.png`, { width: 1280, height: 720, data: r[v] }); } await still('gallery.test'); return r; };
const a = await take('as-is');
const gone = await page.evaluate(() => { let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s; const w = scene.getObjectByName('gallery_cobweb_drapes'); const p = w.geometry.getAttribute('position'); let k = 0; const tris = [];
  for (let t = 0; t < p.count / 3; t++) { const x = p.getX(t * 3), y = p.getY(t * 3), z = p.getZ(t * 3); tris.push([x, y, z].map((v) => +v.toFixed(2)).join(',')); if (Math.abs(Math.abs(x) - 3.05) < 0.01 && Math.abs(y + 3.47) < 0.01 && Math.abs(z + 73.23) < 0.01) { for (let j = 1; j < 3; j++) p.setXYZ(t * 3 + j, x, y, z); k++; } }
  p.needsUpdate = true; return { k, count: p.count / 3, tris }; });
console.log('NET triangles taken away', gone.k, 'of', gone.count, '| first corners', gone.tris.join(' | '));
const o = await take('net-gone');
for (const k of Object.keys(a)) console.log('NET', k, 'as-is against net gone:', diff(a[k], o[k]));
await b.browser.close(); await server.close(); console.log('NET_DONE');
