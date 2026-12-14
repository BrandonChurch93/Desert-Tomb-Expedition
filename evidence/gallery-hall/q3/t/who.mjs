// who.mjs <dist>: READ ONLY. After still('gallery.test'): which object lies at each given pixel, and its material facts.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const pts = JSON.parse(readFileSync('/dev/shm/q3/couple/pts.json', 'utf8'));
const server = await serveDist({ dir: process.argv[2] });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); if (e.detail && e.detail.isWebGLRenderer) window.__renderer = e.detail; });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
await page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  window.__sc = scene; window.__cams = []; window.__rts = new Set();
  const old = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, c, rt) { window.__cams.push(c); const t = r.getRenderTarget(); window.__rts.add(t ? `${t.width}x${t.height}:${t.texture.type}:${t.isWebGLCubeRenderTarget ? 'cube' : '2d'}` : 'canvas'); if (old) old.apply(this, arguments); };
});
await page.evaluate(() => window.__DTE__.still('gallery.test'));
const out = await page.evaluate((pts) => {
  const scene = window.__sc; const cam = window.__cams[window.__cams.length - 1];
  const V3 = cam.position.constructor;
  // find Raycaster class: not exported; do it by hand with a ray and Mesh.raycast needs a Raycaster. Build a minimal one.
  const res = { renders: window.__cams.length, cams: [...new Set(window.__cams.map((c) => c.uuid))].length, rts: [...window.__rts], env: !!scene.environment, special: [], hits: [] };
  const seen = new Set();
  scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { if (seen.has(m.uuid)) continue; seen.add(m.uuid);
    if ((m.transmission ?? 0) > 0 || m.envMap || (m.isShaderMaterial && m.uniforms && Object.values(m.uniforms).some((u) => u && u.value && (u.value.isWebGLRenderTarget || (u.value.isTexture && u.value.isRenderTargetTexture))))) res.special.push([o.name, m.name, m.type, m.transmission ?? 0, !!m.envMap]); } });
  const ray = { origin: new V3(), direction: new V3() };
  const rc = { ray: null, near: 0.01, far: 300, camera: cam, layers: cam.layers, params: { Mesh: {}, Line: { threshold: 0 }, Points: { threshold: 0 }, Sprite: {} }, firstHitOnly: false };
  // need a real Ray: take it from a Box3? Not reachable. Use the engine camera's own math: build Ray via constructor of a known Ray if a mesh has one cached
  return { res, camPos: cam.getWorldPosition(new V3()).toArray(), camDir: cam.getWorldDirection(new V3()).toArray(), fov: cam.fov, proj: cam.projectionMatrix.elements.slice(0, 16), world: cam.matrixWorld.elements.slice(0, 16) };
}, pts);
console.log('WHO', JSON.stringify(out));
// triangle test by hand in the page: for each pixel, nearest triangle over all visible meshes (bounding-sphere prefilter)
const hits = await page.evaluate((pts) => {
  const scene = window.__sc; const cam = window.__cams[window.__cams.length - 1]; const V3 = cam.position.constructor;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const o0 = cam.getWorldPosition(new V3());
  const rays = pts.map(([x, y]) => { const v = new V3((x + 0.5) / 1280 * 2 - 1, 1 - (y + 0.5) / 720 * 2, 0.5).unproject(cam).sub(o0).normalize(); return v; });
  const best = pts.map(() => ({ t: 1e9, name: null }));
  const a = new V3(), b = new V3(), c = new V3(), e1 = new V3(), e2 = new V3(), p = new V3(), q = new V3(), s = new V3(), m4 = cam.matrixWorld.clone();
  scene.traverse((o) => {
    if (!o.isMesh || !shown(o) || !o.geometry || !o.geometry.getAttribute('position')) return;
    const g = o.geometry; const pos = g.getAttribute('position'); const idx = g.index; if (!g.boundingSphere) g.computeBoundingSphere();
    const insts = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < insts; k++) {
      m4.copy(o.matrixWorld); if (o.isInstancedMesh) { const im = m4.clone(); o.getMatrixAt(k, im); m4.multiply(im); }
      const cen = g.boundingSphere.center.clone().applyMatrix4(m4); const rad = g.boundingSphere.radius * m4.getMaxScaleOnAxis();
      const live = rays.map((d) => { s.copy(cen).sub(o0); const tca = s.dot(d); const d2 = s.lengthSq() - tca * tca; return d2 <= rad * rad; });
      if (!live.some(Boolean)) continue;
      const nT = (idx ? idx.count : pos.count) / 3; if (nT > 400000) continue;
      for (let t = 0; t < nT; t++) {
        const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(m4); b.fromBufferAttribute(pos, i1).applyMatrix4(m4); c.fromBufferAttribute(pos, i2).applyMatrix4(m4);
        e1.subVectors(b, a); e2.subVectors(c, a);
        for (let r = 0; r < rays.length; r++) { if (!live[r]) continue; const d = rays[r];
          p.crossVectors(d, e2); const det = e1.dot(p); if (Math.abs(det) < 1e-12) continue; const inv = 1 / det; s.subVectors(o0, a); const u = s.dot(p) * inv; if (u < 0 || u > 1) continue;
          q.crossVectors(s, e1); const v = d.dot(q) * inv; if (v < 0 || u + v > 1) continue; const tt = e2.dot(q) * inv; if (tt > 0.02 && tt < best[r].t) { const m = Array.isArray(o.material) ? o.material[0] : o.material;
            best[r] = { t: +tt.toFixed(2), name: o.name, parent: o.parent ? o.parent.name : null, gp: o.parent && o.parent.parent ? o.parent.parent.name : null, mat: m.name, type: m.type, rough: m.roughness, metal: m.metalness, tr: m.transparent, tm: m.transmission ?? 0, env: !!m.envMap, at: [a.x + 0, a.y + 0, a.z + 0].map((x) => +x.toFixed(2)) }; } }
      }
    }
  });
  return best;
}, pts);
pts.forEach((p, i) => console.log('HIT', JSON.stringify(p), JSON.stringify(hits[i])));
await b.browser.close(); await server.close(); console.log('WHO_DONE');
