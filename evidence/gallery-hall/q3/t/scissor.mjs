// scissor.mjs <dist>: READ ONLY exploration, nothing written to the site, no picture kept.
// Question: with the camera inside the Gallery hall, everything that lies wholly beyond the south end wall can only be
// seen through the Key Room doorway (1.0 x 2.005 m at z -70.32). If those objects are drawn with the scissor set to
// the doorway's rectangle on screen, do the pictures stay the same, and what does a draw cost?
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const N = Number(process.env.DRAWS || 12);
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); });
const install = () => page.evaluate(() => {
  const WALL_BACK_Z = -70.02, MARGIN = 0.005, FRONT_Z = -70.32;
  const DOOR = [[-0.5, -3.5], [0.5, -3.5], [0.5, -1.495], [-0.5, -1.495]];
  window.__scissorOn = false; window.__scissorStats = { set: 0, whole: 0 };
  const groups = {}; let count = 0;
  const top = (o) => { let p = o; while (p.parent && !p.parent.isScene) p = p.parent; return p.name || '(unnamed)'; };
  for (const s of window.__scenes) s.updateMatrixWorld(true);
  for (const s of window.__scenes) s.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    let box = null;
    if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); box = o.boundingBox; }
    else if (o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box = o.geometry.boundingBox; }
    if (!box || !isFinite(box.min.x)) return;
    const e = o.matrixWorld.elements; let minZ = Infinity;
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) minZ = Math.min(minZ, e[2] * x + e[6] * y + e[10] * z + e[14]);
    if (!(minZ > WALL_BACK_Z + MARGIN)) return;
    count++; const g = top(o); groups[g] = (groups[g] || 0) + 1;
    const before = o.onBeforeRender, after = o.onAfterRender;
    o.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      before.call(this, renderer, scene, camera, geometry, material, group);
      this.__sc = false;
      if (!window.__scissorOn) return;
      const cw = camera.matrixWorld.elements; const cx = cw[12], cy = cw[13], cz = cw[14];
      if (!(cz < FRONT_Z - 0.08 && cz > -96.0 && Math.abs(cx) < 4.3 && cy > -3.5 && cy < 2.0)) { window.__scissorStats.whole++; return; }
      const v = camera.matrixWorldInverse.elements, p = camera.projectionMatrix.elements;
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [dx, dy] of DOOR) {
        const ex = v[0] * dx + v[4] * dy + v[8] * FRONT_Z + v[12], ey = v[1] * dx + v[5] * dy + v[9] * FRONT_Z + v[13], ez = v[2] * dx + v[6] * dy + v[10] * FRONT_Z + v[14];
        const w = p[3] * ex + p[7] * ey + p[11] * ez + p[15];
        if (!(w > 0.05)) { window.__scissorStats.whole++; return; }
        const nx = (p[0] * ex + p[4] * ey + p[8] * ez + p[12]) / w, ny = (p[1] * ex + p[5] * ey + p[9] * ez + p[13]) / w;
        x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny);
      }
      const rt = renderer.getRenderTarget(); const gl = renderer.getContext();
      const W = rt ? rt.width : gl.drawingBufferWidth, H = rt ? rt.height : gl.drawingBufferHeight;
      const px0 = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * W) - 2), px1 = Math.min(W, Math.ceil((x1 * 0.5 + 0.5) * W) + 2);
      const py0 = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * H) - 2), py1 = Math.min(H, Math.ceil((y1 * 0.5 + 0.5) * H) + 2);
      window.__scissorRect = [px0, py0, Math.max(0, px1 - px0), Math.max(0, py1 - py0), W, H];
      renderer.state.scissor({ x: px0, y: py0, z: Math.max(0, px1 - px0), w: Math.max(0, py1 - py0) });
      renderer.state.setScissorTest(true);
      this.__sc = true; this.__scW = W; this.__scH = H; this.__scRt = rt; window.__scissorStats.set++;
    };
    o.onAfterRender = function (renderer, scene, camera, geometry, material, group) {
      if (this.__sc) {
        const rt = this.__scRt;
        renderer.state.scissor(rt ? rt.scissor : { x: 0, y: 0, z: this.__scW, w: this.__scH });
        renderer.state.setScissorTest(rt ? rt.scissorTest : renderer.getScissorTest());
        this.__sc = false;
      }
      after.call(this, renderer, scene, camera, geometry, material, group);
    };
  });
  return { count, groups };
});
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return Buffer.concat(parts);
};
const time = (n) => page.evaluate(async (n) => { let r = await window.__DTE__.draw(); const o = []; for (let i = 0; i < n; i++) { const a = performance.now(); r = await window.__DTE__.draw(); o.push(performance.now() - a); } o.sort((x, y) => x - y); return { median: +o[Math.floor(o.length / 2)].toFixed(1), least: +o[0].toFixed(1), drawCalls: r.drawCalls }; }, n);
const on = (v) => page.evaluate((v) => { window.__scissorOn = v; window.__scissorStats = { set: 0, whole: 0 }; }, v);
const diff = (a, c) => { let px = 0, mx = 0, over1 = 0; const ch = a.length / (1280 * 720); for (let i = 0; i < a.length; i += ch) { let m = 0; for (let k = 0; k < 3; k++) { const v = Math.abs(a[i + k] - c[i + k]); if (v > m) m = v; } if (m > 0) px++; if (m > 1) over1++; if (m > mx) mx = m; } return { px, mx, over1 }; };
const cam = (c) => page.evaluate(async (c) => { window.__DTE__.setCamera(...c); await window.__DTE__.draw(); }, c);
console.log('SCISSOR code', String(server.code).slice(0, 12), 'hooked', JSON.stringify(await install()));
const CAMS = {
  near: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43],
  back: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43],
  fwd: [[0, -1.85, -73.0], [0, -1.6, -92.0], 43],
  in_74: [[0, -1.85, -74.0], [0, -1.6, -66.3], 43],
  in_72: [[0, -1.85, -72.0], [0, -1.6, -64.3], 43],
  in_71: [[0, -1.85, -71.0], [0, -1.6, -63.3], 43],
  in_70_5: [[0, -1.85, -70.5], [0, -1.6, -62.8], 43],
  obl_left: [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43],
  obl_right: [[3.0, -1.85, -73.0], [-0.5, -2.5, -70.2], 43],
  graze_wall: [[-4.3, -1.85, -70.9], [4.0, -1.5, -70.4], 43],
  jamb_close: [[-0.3, -1.85, -71.0], [0.5, -2.2, -70.2], 43],
  up_left: [[-2.0, -1.85, -75.0], [3.0, 1.5, -70.3], 43],
  low_right: [[2.5, -3.0, -74.0], [-3.0, -3.4, -70.3], 43],
};
for (const [name, c] of Object.entries(CAMS)) {
  await on(false); await cam(c); const a = await pixels(); const a2 = await pixels();
  await on(true); await cam(c); const s = await pixels();
  const st = await page.evaluate(() => ({ stats: window.__scissorStats, rect: window.__scissorRect }));
  console.log('SCISSOR pic', name.padEnd(11), 'noise', JSON.stringify(diff(a, a2)), 'scissored vs shown', JSON.stringify(diff(a, s)), JSON.stringify(st));
}
for (const view of ['near', 'back']) {
  await cam(CAMS[view]);
  for (const leg of [false, true, false, true, false]) { await on(leg); await page.evaluate(() => window.__DTE__.draw()); const t = await time(N); console.log('SCISSOR time', view, leg ? 'scissored' : 'shown    ', JSON.stringify(t)); }
}
await b.browser.close(); await server.close();
console.log('SCISSOR_DONE');
