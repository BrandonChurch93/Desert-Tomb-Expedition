// sc4px.mjs <dist_w4>: READ ONLY. Where the clip-on and clip-held-off pictures differ, and which object draws there.
import { execSync } from 'node:child_process';
import * as THREE from 'three';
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
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
  window.__clipOff = false; window.__clips = 0;
  const wrap = (proto) => {
    if (!proto) return; const get = proto.getContext;
    proto.getContext = function (type, ...rest) {
      const gl = get.call(this, type, ...rest);
      if (gl && /webgl/.test(String(type)) && !gl.__sc4) { gl.__sc4 = true; const enable = gl.enable.bind(gl); gl.enable = (cap) => { if (cap === gl.SCISSOR_TEST) { window.__clips++; if (window.__clipOff) return; } enable(cap); }; }
      return gl;
    };
  };
  wrap(window.HTMLCanvasElement && HTMLCanvasElement.prototype); wrap(window.OffscreenCanvas && OffscreenCanvas.prototype);
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};
const shot = async (cam, off) => { await page.evaluate(async ([c, off]) => { window.__clipOff = off; window.__DTE__.setCamera(...c); await window.__DTE__.draw(); window.__clipOff = false; }, [cam, off]); return pixels(); };
const rectOf = (cam) => {
  const c = new THREE.PerspectiveCamera(cam[2], 1280 / 720, 0.05, 500); c.position.set(...cam[0]); c.lookAt(...cam[1]); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const x of [-0.52, 0.52]) for (const y of [-3.52, -1.475]) for (const z of [-70.32, -70.02]) { const v = new THREE.Vector3(x, y, z).project(c); const px = (v.x + 1) * 640, py = (1 - v.y) * 360; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
  return [x0, y0, x1, y1].map((v) => +v.toFixed(1));
};
const VIEWS = [
  ['south_96.00', [[0.6, -1.85, -96.0], [0, -1.6, -88.3], 43]], ['south_103.00', [[0.6, -1.85, -103.0], [0, -1.6, -95.3], 43]],
  ['south_76.00', [[0.6, -1.85, -76.0], [0, -1.6, -68.3], 43]], ['south_75.00', [[0.6, -1.85, -75.0], [0, -1.6, -67.3], 43]],
  ['west-aisle_76', [[-3.6, -1.85, -76.0], [0, -2.2, -70.3], 43]], ['east-aisle_76', [[3.6, -1.85, -76.0], [0, -2.2, -70.3], 43]],
];
for (const [nm, cam] of VIEWS) {
  const a = await shot(cam, false), o = await shot(cam, true);
  const at = [];
  for (let i = 0; i < a.length; i += 4) if (a[i] !== o[i] || a[i + 1] !== o[i + 1] || a[i + 2] !== o[i + 2]) at.push(i);
  console.log('PX', nm, 'doorway rect in the picture (x0,y0,x1,y1; y from the top, no pad)', JSON.stringify(rectOf(cam)), 'differing', at.length);
  for (const i of at.slice(0, 8)) console.log('PX  ', nm, 'x', (i / 4) % 1280, 'row', Math.floor(i / 4 / 1280), '(720-1-row', 719 - Math.floor(i / 4 / 1280) + ')', 'clip on rgb', a[i], a[i + 1], a[i + 2], 'held off rgb', o[i], o[i + 1], o[i + 2]);
  if (!at.length) continue;
  // which hooked object draws there: with the clip held off, hide the hooked objects group by group, then one by one
  const idx = at[0];
  const groups = await page.evaluate(() => {
    window.__hk = []; const g = {};
    for (const s of window.__scenes) s.traverse((o) => { if (!o.isMesh || !/\.state\.scissor\(/.test(String(o.onAfterRender))) return; let shown = true; for (let p = o; p; p = p.parent) shown = shown && p.visible; if (!shown) return; const chain = []; for (let p = o; p; p = p.parent) chain.unshift(p.name || p.type); const key = chain[2] ?? chain[1]; window.__hk.push({ o, key, chain: chain.join('>') }); g[key] = (g[key] || 0) + 1; });
    return g;
  });
  const read = async (hide) => page.evaluate(async ([c, hide, idx]) => {
    const hidden = []; for (let k = 0; k < window.__hk.length; k++) { const h = window.__hk[k]; if (hide.key ? h.key === hide.key : k === hide.k) { h.o.visible = false; hidden.push(h.o); } }
    window.__clipOff = true; window.__DTE__.setCamera(...c); await window.__DTE__.draw(); window.__clipOff = false;
    for (const o of hidden) o.visible = true;
    const r = window.__DTE__.pixels(idx, 4); const bin = atob(r.base64); return [bin.charCodeAt(0), bin.charCodeAt(1), bin.charCodeAt(2)];
  }, [cam, hide, idx]);
  for (const key of Object.keys(groups)) {
    const v = await read({ key });
    if (v[0] === a[idx] && v[1] === a[idx + 1] && v[2] === a[idx + 2]) {
      console.log('PX  ', nm, 'hiding group', key, `(${groups[key]} shown hooked meshes) gives the clip-on value`, v.join(','));
      const list = await page.evaluate((key) => window.__hk.map((h, k) => ({ k, key: h.key, chain: h.chain })).filter((h) => h.key === key), key);
      for (const h of list) { const w = await read({ k: h.k }); if (w[0] === a[idx] && w[1] === a[idx + 1] && w[2] === a[idx + 2]) { const info = await page.evaluate((k) => { const o = window.__hk[k].o; const m = Array.isArray(o.material) ? o.material[0] : o.material; o.geometry.computeBoundingBox?.(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return { type: o.type, mat: m.type, matName: m.name, transparent: m.transparent, blending: m.blending, depthTest: m.depthTest, depthWrite: m.depthWrite, side: m.side, box: [bb.min.toArray().map((v) => +v.toFixed(2)), bb.max.toArray().map((v) => +v.toFixed(2))] }; }, h.k); console.log('PX     the one mesh:', h.chain, JSON.stringify(info)); } }
    }
  }
}
await b.browser.close(); await server.close();
console.log('SC4PX_DONE');
