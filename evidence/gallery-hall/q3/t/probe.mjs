// probe.mjs: ONE capture page of dist/ as built. READS the scene only: which drawn surfaces lie under the Key Room's far
// doorway (rays straight down at x = 0.25 and x = 0.0, every 2 cm of z from -70.40 to -69.90), and their names.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';   // option C: the site is served from memory
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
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
await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
await page.evaluate(() => window.__DTE__.setTier('rough'));
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -68.0], [0, -2.6, -70.1], 55); return window.__DTE__.draw(); });
const out = await page.evaluate(() => {
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const meshes = [];
  const seen = new Set();
  for (const s of window.__scenes) s.traverse((o) => {
    if (!o.isMesh || seen.has(o) || !o.geometry || !o.geometry.attributes.position) return; seen.add(o);
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    if (bb.max.x < -0.6 || bb.min.x > 0.6 || bb.max.z < -70.45 || bb.min.z > -69.85 || bb.max.y < -3.7 || bb.min.y > -3.2) return;
    if (o.isInstancedMesh) { meshes.push({ o, inst: true, bb }); return; }
    meshes.push({ o, bb });
  });
  const list = meshes.map((m) => ({ name: m.o.name, parent: m.o.parent && m.o.parent.name, shown: shown(m.o), inst: !!m.inst, colorWrite: m.o.material && !Array.isArray(m.o.material) ? m.o.material.colorWrite : null,
    box: [m.bb.min.toArray().map((v) => +v.toFixed(3)), m.bb.max.toArray().map((v) => +v.toFixed(3))] }));
  const rays = [];
  for (const x of [0.25, 0.0]) for (let z = -70.40; z <= -69.899; z += 0.02) {
    const hits = [];
    for (const m of meshes) {
      if (m.inst || !shown(m.o)) continue;
      const pos = m.o.geometry.attributes.position, idx = m.o.geometry.index, e = m.o.matrixWorld.elements;
      const P = (i) => { const a = pos.getX(i), b2 = pos.getY(i), c = pos.getZ(i); return [e[0] * a + e[4] * b2 + e[8] * c + e[12], e[1] * a + e[5] * b2 + e[9] * c + e[13], e[2] * a + e[6] * b2 + e[10] * c + e[14]]; };
      const nt = (idx ? idx.count : pos.count) / 3;
      for (let t = 0; t < nt; t++) {
        const A = P(idx ? idx.getX(t * 3) : t * 3), B = P(idx ? idx.getX(t * 3 + 1) : t * 3 + 1), C = P(idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
        const d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (Math.abs(d) < 1e-12) continue;
        const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d, l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d, l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        const y = l1 * A[1] + l2 * B[1] + l3 * C[1];
        const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);          // the triangle's normal, y part
        if (y < -3.2 && y > -3.9) hits.push({ name: m.o.name, y: +y.toFixed(4), up: ny > 0 });
      }
    }
    hits.sort((p, q) => q.y - p.y);
    rays.push({ x, z: +z.toFixed(2), hits: hits.slice(0, 4) });
  }
  return { list, rays };
});
console.log('MESHES', JSON.stringify(out.list));
for (const r of out.rays) console.log('RAY', r.x, r.z, JSON.stringify(r.hits));
await b.browser.close(); await server.close();
console.log('PROBE_DONE');
