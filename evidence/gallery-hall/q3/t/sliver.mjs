// sliver.mjs <dist> <outdir>: READ ONLY, page-only switches. Who owns the pale slivers behind the upper capitals?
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
const BOXES = { 'gallery.look': [[340, 80, 410, 170], [445, 200, 490, 260], [810, 200, 860, 250], [890, 80, 950, 160], [960, 0, 1040, 40]] };
const diff = (a, o, boxes) => { let px = 0, mx = 0, darker = 0, inBox = 0; let sum = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd > 2) { px++; sum += dd; if (dd > mx) mx = dd; if (o[i] < a[i]) darker++; if (boxes) { const p = i / 4, x = p % 1280, y = (p - x) / 1280; if (boxes.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1)) inBox++; } } } return `px>2: ${px} max ${mx} mean ${px ? (sum / px).toFixed(1) : 0} darker ${darker} inBoxes ${inBox}`; };
// mean brightness and count of pale pixels (min channel > 150) inside the boxes
const pale = (a, boxes) => { let k = 0; for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 1280 + x) * 4; if (Math.min(a[i], a[i + 1], a[i + 2]) > 120) k++; } return k; };
const take = async (tag) => { const r = {};
  for (const v of ['gallery.look', 'gallery.test']) { r[v] = await still(v); writePng(`${out}/${v}@${tag}.png`, { width: 1280, height: 720, data: r[v] }); }
  r['gallery-back'] = await draw([[0, -1.85, -96.0], [0, -1.6, -72.0], 43]); writePng(`${out}/gallery-back@${tag}.png`, { width: 1280, height: 720, data: r['gallery-back'] });
  await still('gallery.test'); return r; };
const sw = (what, on) => page.evaluate(([what, on]) => { let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  window.__keep = window.__keep || {};
  if (what === 'high_strands') { const w = scene.getObjectByName('gallery_cobweb_drapes'); const p = w.geometry.getAttribute('position'); if (!window.__keep.p) window.__keep.p = p.array.slice();
    if (on) { p.array.set(window.__keep.p); p.needsUpdate = true; return 'restored'; }
    let k = 0; for (let t = 0; t < p.count / 3; t++) { const ys = [0, 1, 2].map((j) => p.getY(t * 3 + j)); if (Math.min(...ys) > 0.5) { const x = p.getX(t * 3), y = p.getY(t * 3), z = p.getZ(t * 3); for (let j = 1; j < 3; j++) p.setXYZ(t * 3 + j, x, y, z); k++; } } p.needsUpdate = true; return `collapsed ${k} of ${p.count / 3}`; }
  const o = scene.getObjectByName(what); if (!o) return 'MISSING'; o.visible = on; return `${what} visible ${on}`; }, [what, on]);
const a = await take('as-is');
console.log('SLIVER as-is pale px in boxes (look):', pale(a['gallery.look'], BOXES['gallery.look']));
for (const what of ['high_strands', 'arch_cobweb', 'gallery_cobweb_drapes']) {
  console.log('SLIVER switch', what, await sw(what, false));
  const o = await take(what);
  for (const k of Object.keys(a)) console.log('SLIVER', what, k, diff(a[k], o[k], BOXES[k]), k === 'gallery.look' ? `pale-in-boxes ${pale(o[k], BOXES[k])}` : '');
  await sw(what, true);
}
const z = await take('as-is2');
for (const k of Object.keys(a)) console.log('SLIVER as-is against as-is2', k, diff(a[k], z[k], BOXES[k]));
await b.browser.close(); await server.close(); console.log('SLIVER_DONE');
