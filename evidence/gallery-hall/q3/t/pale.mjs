// pale.mjs <outdir>: ONE capture page of /dev/shm/q3/dist (Trial 3 build). Which mesh is the pale notched block behind and above
// the leaning king in gallery-back-rough? Read only: boxes of drawn meshes projected to the picture, then each candidate is hidden
// for one drawing to see whether the pixels at the block change. Nothing in the picture is marked.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const server = await serveDist();
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
const CAM = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
const BOX = [831, 231, 849, 248];   // the pale block in the 1280x720 picture (left, top, right, bottom)
await page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  const orig = scene.onBeforeRender; window.__pale = { scene };
  scene.onBeforeRender = function (...a) { window.__pale.camera = a[2]; orig.apply(this, a); };
});
const draw = () => page.evaluate((c) => { window.__DTE__.setCamera(...c); return window.__DTE__.draw(); }, CAM);
await draw(); const p0 = await pixels(); writePng(`${dir}/back-asis.png`, p0);
const ch = p0.data.length / (p0.width * p0.height);
const boxStats = (p) => { let s = [0, 0, 0], k = 0; for (let y = BOX[1]; y <= BOX[3]; y++) for (let x = BOX[0]; x <= BOX[2]; x++) { const i = (y * p.width + x) * ch; s[0] += p.data[i]; s[1] += p.data[i + 1]; s[2] += p.data[i + 2]; k++; } return s.map((v) => +(v / k).toFixed(1)); };
const boxDiff = (p, q) => { let k = 0; for (let y = BOX[1]; y <= BOX[3]; y++) for (let x = BOX[0]; x <= BOX[2]; x++) { const i = (y * p.width + x) * ch; if (p.data[i] !== q.data[i] || p.data[i + 1] !== q.data[i + 1] || p.data[i + 2] !== q.data[i + 2]) k++; } return k; };
console.log('BOX mean rgb as is', JSON.stringify(boxStats(p0)));
const cands = await page.evaluate(([BOX]) => {
  const { scene, camera } = window.__pale; const W = 1280, H = 720;
  const vi = camera.matrixWorldInverse.elements, pr = camera.projectionMatrix.elements;
  const mul = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3], m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3]];
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const path = (o) => { const out = []; for (let p = o; p && p !== scene; p = p.parent) out.push(p.name || p.type); return out.reverse().join(' / '); };
  const out = []; window.__pale.list = [];
  scene.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine) || !shown(o) || o.layers.mask === 0 || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; if (!bb) return;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zmin = 1e9, behind = 0; const me = o.matrixWorld.elements;
    const many = o.isInstancedMesh ? null : 1;
    for (const cx of [bb.min.x, bb.max.x]) for (const cy of [bb.min.y, bb.max.y]) for (const cz of [bb.min.z, bb.max.z]) {
      const w = mul(me, [cx, cy, cz, 1]); const e = mul(vi, w); const c = mul(pr, e);
      if (c[3] <= 0.01) { behind++; continue; }
      const sx = (c[0] / c[3] * 0.5 + 0.5) * W, sy = (1 - (c[1] / c[3] * 0.5 + 0.5)) * H;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); zmin = Math.min(zmin, -e[2]);
    }
    if (behind === 8) return;
    const hit = o.isInstancedMesh || behind > 0 || (x0 <= BOX[2] && x1 >= BOX[0] && y0 <= BOX[3] && y1 >= BOX[1]);
    if (!hit) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const wb = [mul(me, [bb.min.x, bb.min.y, bb.min.z, 1]), mul(me, [bb.max.x, bb.max.y, bb.max.z, 1])].map((v) => v.slice(0, 3).map((q) => +q.toFixed(2)));
    window.__pale.list.push(o);
    out.push({ idx: window.__pale.list.length - 1, name: o.name, type: o.type, path: path(o), area: behind > 0 || o.isInstancedMesh ? 1e9 : Math.round((x1 - x0) * (y1 - y0)), box: [x0, y0, x1, y1].map(Math.round), depth: +zmin.toFixed(2), worldBox: wb, mat: m ? { type: m.type, name: m.name, color: m.color ? '#' + m.color.getHexString() : null, emissive: m.emissive ? '#' + m.emissive.getHexString() : null, map: !!m.map, transparent: m.transparent, opacity: m.opacity, lights: m.lights, toneMapped: m.toneMapped } : null, userData: JSON.stringify(o.userData).slice(0, 200) });
  });
  return out;
}, [BOX]);
cands.sort((a, c) => a.area - c.area);
console.log('candidates whose box covers the block:', cands.length);
const found = [];
for (const c of cands.slice(0, 40)) {
  await page.evaluate((i) => { const o = window.__pale.list[i]; o.userData.__wasVisible = o.visible; o.visible = false; }, c.idx);
  await draw(); const p = await pixels(); const k = boxDiff(p0, p); const st = boxStats(p);
  await page.evaluate((i) => { const o = window.__pale.list[i]; o.visible = o.userData.__wasVisible; delete o.userData.__wasVisible; }, c.idx);
  const row = { ...c, changedInBlock: k, blockMeanWithout: st };
  appendFileSync(`${dir}/pale.jsonl`, JSON.stringify(row) + '\n');
  console.log('CAND', k, 'px of', (BOX[2] - BOX[0] + 1) * (BOX[3] - BOX[1] + 1), '|', c.name, '|', c.path, '| area', c.area, 'depth', c.depth, JSON.stringify(c.mat), JSON.stringify(c.worldBox));
  if (k > 60) { found.push(row); writePng(`${dir}/back-without-${found.length}.png`, p); if (found.length >= 2) break; }
}
await draw(); const p1 = await pixels(); console.log('put back: block px differing from the first drawing', boxDiff(p0, p1));
console.log('FOUND', JSON.stringify(found, null, 1));
await b.browser.close(); await server.close();
console.log('PALE_DONE', dir);
