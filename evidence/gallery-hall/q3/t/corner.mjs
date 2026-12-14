// corner.mjs <dist> <outdir>: READ ONLY. Near-door view (fires lit). What are the pale triangles in the two bottom corners?
// The arch_sand triangle under each given pixel (own-space corners, uv, second uv, normal), and the corner's colour with a few
// page-only switches. Crops are written unmarked.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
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
const CAM = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const draw = async () => { await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); await window.__DTE__.draw(); }, CAM); return pixels(); };
await page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  window.__sc = scene; window.__cam = null; const old = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, c) { if (c.isPerspectiveCamera && Math.abs(c.fov - 43) < 0.01) { const e = c.matrixWorld.elements; if (Math.abs(e[12]) < 0.01 && Math.abs(e[13] + 1.85) < 0.01 && Math.abs(e[14] + 78) < 0.01) window.__camLast = c; } if (old) old.apply(this, arguments); };
});
const base = await draw();
const mean = (d, x0, y0, x1, y1) => { let r = 0, g = 0, bl = 0, k = 0, pale = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * 1280 + x) * 4; r += d[i]; g += d[i + 1]; bl += d[i + 2]; k++; if (d[i] > 150 && d[i + 1] > 120) pale++; } return `${(r / k).toFixed(1)},${(g / k).toFixed(1)},${(bl / k).toFixed(1)} pale ${pale}`; };
const paleAll = (d) => { let k = 0, x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let y = 560; y < 720; y++) for (let x = 0; x < 1280; x++) { const i = (y * 1280 + x) * 4; if (d[i] > 150 && d[i + 1] > 120 && (x < 200 || x > 1080)) { k++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } return `pale px (r>150,g>120) in the lower corners ${k}`; };
const crop = async (d, name) => { writeFileSync(`${out}/${name}.rgba`, d); };
const rep = async (tag, d) => { console.log('CORNER', tag, '| left 0..90 x 650..720:', mean(d, 0, 650, 90, 720), '| right 1190..1280:', mean(d, 1190, 650, 1280, 720), '|', paleAll(d), '| px(12,688)', [...d.subarray((688 * 1280 + 12) * 4, (688 * 1280 + 12) * 4 + 3)].join('.')); await crop(d, tag); };
await rep('as-is', base);
const pale = (d) => { let k = 0; for (let y = 560; y < 720; y++) for (let x = 0; x < 1280; x++) { const i = (y * 1280 + x) * 4; if (d[i] > 150 && d[i + 1] > 120 && (x < 200 || x > 1080)) k++; } return k; };
const p0 = pale(base);
// every child and grandchild of the hall's room, hidden one at a time
const list = await page.evaluate(() => { const room = window.__sc.getObjectByName('area_7_gallery'); window.__objs = []; const out = [];
  const add = (o, depth) => { window.__objs.push(o); let tris = 0, meshes = 0; o.traverse((m) => { if (m.isMesh && m.geometry) { meshes++; const g = m.geometry; tris += (g.index ? g.index.count : (g.getAttribute('position')?.count ?? 0)) / 3 * (m.isInstancedMesh ? m.count : 1); } }); out.push({ depth, name: o.name || o.type, visible: o.visible, kids: o.children.length, meshes, tris }); };
  for (const c of room.children) { add(c, 1); for (const g of c.children) add(g, 2); }
  return out; });
console.log('OBJS', list.length);
for (let i = 0; i < list.length; i++) {
  if (!list[i].visible) continue;
  await page.evaluate((i) => { window.__objs[i].visible = false; }, i);
  const d = await draw(); const k = pale(d);
  await page.evaluate((i) => { window.__objs[i].visible = true; }, i);
  if (k !== p0) { console.log('HIDE', list[i].depth, list[i].name, 'meshes', list[i].meshes, 'tris', list[i].tris, 'pale px', p0, '->', k); if (k < p0 * 0.5) await crop(d, 'hide-' + list[i].name.replace(/[^a-z0-9_]+/gi, '_')); }
}
const again = await draw(); console.log('same as first', base.equals(again));
await b.browser.close(); await server.close(); console.log('CORNER_DONE');
