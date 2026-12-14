// list.mjs <dist>: READ ONLY. Lists every shown renderable under gallery_fire_and_air and gallery_architecture in the near-door view.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); if (e.detail && e.detail.isWebGLRenderer) window.__renderer = e.detail; });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); });
const CAM = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43];
const out = await page.evaluate(async (c) => {
  window.__DTE__.setCamera(...c); await window.__DTE__.draw();
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const rows = [];
  for (const s of window.__scenes) s.traverse((g) => { if (g.name === 'gallery_fire_and_air' || g.name === 'gallery_architecture') g.traverse((x) => {
    if (!(x.isMesh || x.isPoints || x.isSprite || x.isLine)) return;
    const geo = x.geometry; const m = Array.isArray(x.material) ? x.material[0] : x.material;
    let path = []; for (let p = x; p && p !== g; p = p.parent) path.unshift(p.name || p.type);
    if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox.clone().applyMatrix4(x.matrixWorld);
    rows.push({ g: g.name.replace('gallery_', ''), path: path.join('/'), shown: shown(x), type: x.type, inst: x.isInstancedMesh ? x.count : 0, tris: Math.round((geo.index ? geo.index.count : geo.attributes.position.count) / 3), mat: m.type, tr: m.transparent, bl: m.blending, dw: m.depthWrite, dt: m.depthTest, side: m.side, ro: x.renderOrder, fc: x.frustumCulled, op: m.opacity, bb: [bb.min.toArray().map((v) => +v.toFixed(1)), bb.max.toArray().map((v) => +v.toFixed(1))] });
  }); });
  return rows;
}, CAM);
for (const r of out) console.log(`${r.shown ? ' ' : 'H'} ${r.g.slice(0, 5)} ${r.path.padEnd(58)} ${r.type.slice(0, 9).padEnd(9)} i${String(r.inst).padStart(3)} t${String(r.tris).padStart(6)} ${r.mat.replace('Material', '').padEnd(14)} tr${r.tr ? 1 : 0} bl${r.bl} dw${r.dw ? 1 : 0} dt${r.dt ? 1 : 0} s${r.side} ro${r.ro} fc${r.fc ? 1 : 0} op${r.op} ${JSON.stringify(r.bb)}`);
await b.browser.close(); await server.close();
console.log('LIST_DONE');
