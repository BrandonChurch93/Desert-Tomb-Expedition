// sandprobe.mjs: READ ONLY. One capture page of /dev/shm/q3/dist. What lights the sand heap with fires out and with fires lit?
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const server = await serveDist();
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
const report = (tag) => page.evaluate((tag) => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const lights = [];
  scene.traverse((o) => { if (o.isLight && shown(o) && o.intensity > 0) { const w = o.getWorldPosition(new o.position.constructor()); lights.push([o.name, o.type, +o.intensity.toFixed(3), '#' + o.color.getHexString(), w.toArray().map((v) => +v.toFixed(1)), o.distance ?? null, o.decay ?? null, o.groundColor ? '#' + o.groundColor.getHexString() : null]); } });
  const mat = (name) => { const o = scene.getObjectByName(name); if (!o) return null; const m = Array.isArray(o.material) ? o.material[0] : o.material; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    return { name, type: m.type, color: m.color ? m.color.toArray().map((v) => +v.toFixed(3)) : null, emissive: m.emissive ? m.emissive.toArray().map((v) => +v.toFixed(3)) : null, ei: m.emissiveIntensity, map: m.map ? (m.map.name || m.map.source?.data?.src || 'yes') : null, normalMap: !!m.normalMap, lightMap: !!m.lightMap, lmI: m.lightMapIntensity, envMap: !!m.envMap, envI: m.envMapIntensity, rough: m.roughness, transparent: m.transparent, renderOrder: o.renderOrder, visible: shown(o), tris: (g.index ? g.index.count : g.getAttribute('position').count) / 3, box: [g.boundingBox.min.toArray().map((v) => +v.toFixed(2)), g.boundingBox.max.toArray().map((v) => +v.toFixed(2))], pos: o.getWorldPosition(new o.position.constructor()).toArray().map((v) => +v.toFixed(2)), key: m.customProgramCacheKey ? m.customProgramCacheKey() : null }; };
  const r = window.__renderer;
  return { tag, exposure: r ? r.toneMappingExposure : null, toneMapping: r ? r.toneMapping : null, env: !!scene.environment, envI: scene.environmentIntensity, fog: scene.fog ? [scene.fog.type || scene.fog.constructor.name, '#' + scene.fog.color.getHexString(), scene.fog.density ?? [scene.fog.near, scene.fog.far]] : null, lights, mound: mat('gallery_sand_mound'), sand: mat('arch_sand'), floor: mat('arch_floor'), puff: mat('gallery_sand_mound_dust') };
}, tag);
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -73.0], [0, -1.6, -92.0], 43); return window.__DTE__.draw(); });
console.log(JSON.stringify(await report('fwd fires out')));
await page.evaluate(() => window.__DTE__.still('gallery.test'));
console.log(JSON.stringify(await report('still gallery.test (fires lit)')));
// the small cone inside arch_sand: vertices of arch_sand within 1.2 m of the cone axis
const cone = await page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  const o = scene.getObjectByName('arch_sand'); const g = o.geometry; const p = g.getAttribute('position'); const v = new o.position.constructor(); let k = 0, ymax = -1e9, rmax = 0; const rows = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); const r = Math.hypot(v.x - 0, v.z + 85); if (r < 1.6) { k++; ymax = Math.max(ymax, v.y); rmax = Math.max(rmax, r); if (rows.length < 12) rows.push([+r.toFixed(3), +v.y.toFixed(3)]); } }
  return { k, ymax, rmax, rows, names: scene.getObjectByName('gallery_architecture').children.map((c) => c.name) };
});
console.log('ARCH CONE', JSON.stringify(cone));
await b.browser.close(); await server.close();
