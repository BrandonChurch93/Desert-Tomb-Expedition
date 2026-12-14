// exp.mjs <outdir>: ONE capture page of dist/ as built. Frame-time trials of the near end wall IN THE PAGE (no file changed):
// wall hidden / shown as built / shown drawn first (renderOrder -1) / cheaper materials, 15 draws each, at walking views.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';   // option C: the site is served from memory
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
await page.evaluate(() => window.__DTE__.setFormat(1280, 720));
await page.evaluate(() => window.__DTE__.setTier('rough'));
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); return window.__DTE__.draw(); });
// the lights of the wall's own scene as they stand after a draw at the near view
const lights = await page.evaluate(() => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  let root = w; while (root.parent) root = root.parent;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const all = [], on = [];
  root.traverse((o) => { if (o.isLight) { all.push(o.type); if (shown(o)) { const p = o.getWorldPosition(o.position.clone()); on.push([o.type, o.name, +o.intensity.toFixed(3), +(o.distance ?? 0).toFixed(2), o.castShadow, p.toArray().map((x) => +x.toFixed(1))]); } } });
  return { rootType: root.type, rootName: root.name, lightsInScene: all.length, shownLights: on };
});
console.log('WALL SCENE LIGHTS', JSON.stringify(lights));
async function pixels() {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, width = 0, height = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; width = r.width; height = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width, height, data: Buffer.concat(parts) };
}
// t3time.mjs: Trial 3 AS BUILT (hall stone without the room mirror) against the baseline put back IN THE SAME PAGE: a clone of
// each hall stone material that takes the room mirror of the kings' gold (the zone capture) just in time, as 32012cf5 did.
const leg = (cam, variant) => page.evaluate(async ([c, v]) => {
  const arch = []; let src = null;
  for (const s of window.__scenes) s.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (/^arch_/.test(o.name)) { if (mats[0].type === 'MeshStandardMaterial' && !arch.includes(o)) arch.push(o); return; }
    for (const m of mats) if (!src && m.type === 'MeshStandardMaterial' && m.envMap && m.envMap.image && m.envMap.image.width === 768) src = m;
  });
  const restore = []; let applied = 0;
  for (const w of arch) {
    const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0; w.material = m0;
    const prevOBR = w.onBeforeRender; restore.push(() => { w.material = m0; w.onBeforeRender = prevOBR; });
    if (v === 'base') {
      if (!U.__env) { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_env'; U.__env = m; }
      w.material = U.__env;
      w.onBeforeRender = function (r, sc, cam2, g, material) { if (material === U.__env && src && src.envMap) { material.envMap = src.envMap; material.envMapIntensity = src.envMapIntensity; applied++; } if (prevOBR) prevOBR.apply(this, arguments); };
    }
  }
  const out = []; let r;
  window.__DTE__.setCamera(...c); r = await window.__DTE__.draw(); r = await window.__DTE__.draw();
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  const envOn = arch.filter((w) => w.material.envMap).length;
  restore.forEach((f) => f());
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, triangles: r.triangles, archMeshes: arch.length, envOn, applied, srcName: src ? src.name : null, srcI: src ? src.envMapIntensity : null };
}, [cam, variant]);
const VIEWS = [
  { name: 'gallery-back', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-back-mid', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
];
const seen = {};
for (const v of VIEWS) for (const variant of ['base', 'trial', 'base', 'trial']) {
  const t = await leg(v.cam, variant);
  const key = `${v.name}-${variant}`; seen[key] = (seen[key] || 0) + 1;
  const png = writePng(`${dir}/${key}${seen[key] > 1 ? '-again' : ''}.png`, await pixels());
  const rec = { view: v.name, ...t, pixelsSha256: png.pixelsSha256 };
  appendFileSync(`${dir}/t3time.jsonl`, JSON.stringify(rec) + '\n');
  console.log('LEG', v.name, t.variant, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls', t.drawCalls, 'tris', t.triangles, 'arch', t.archMeshes, 'with mirror', t.envOn, 'applied', t.applied, 'src', t.srcName, t.srcI, String(png.pixelsSha256).slice(0, 12));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('T3TIME_DONE', dir);
