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
// t3time2.mjs: Trial 3 AS BUILT (hall stone reads the room mirror only where it is used) against the baseline put back IN
// THE SAME PAGE: a clone of each hall stone material whose fragment text is turned back to the stock mirror reads of 32012cf5.
import * as THREE_NS from 'three';
const leanMaps = THREE_NS.ShaderChunk.lights_fragment_maps
  .replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')
  .replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', 'if ( galleryEnvWeight > 0.0 ) { radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ); }');
const leg = (cam, variant) => page.evaluate(async ([c, v, leanMaps]) => {
  const arch = [];
  for (const s of window.__scenes) s.traverse((o) => { if (o.isMesh && /^arch_/.test(o.name) && o.material && o.material.type === 'MeshStandardMaterial' && !arch.includes(o)) arch.push(o); });
  const back = (sh) => {
    const f0 = sh.fragmentShader; let f = f0;
    const had = f.includes(leanMaps); f = f.replace(leanMaps, '');
    const at = f.indexOf('vec3 galleryLight = texture2D( uGalleryLight, vGalleryLmUv )');
    if (had && at >= 0) { f = f.slice(0, at) + '#include <lights_fragment_maps>\n        ' + f.slice(at); window.__backPatched = (window.__backPatched || 0) + 1; }
    else { f = f0; window.__backMissed = (window.__backMissed || 0) + 1; }
    sh.fragmentShader = f;
  };
  const restore = []; let applied = 0;
  for (const w of arch) {
    const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0; w.material = m0;
    const prevOBR = w.onBeforeRender; restore.push(() => { w.material = m0; w.onBeforeRender = prevOBR; });
    if (v === 'base') {
      if (!U.__base) { const m = m0.clone(); m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); back(sh); }; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_base'; m.envMap = m0.envMap; U.__base = m; }
      w.material = U.__base;
      w.onBeforeRender = function (r, sc, cam2, g, material) { if (material === U.__base && (material.envMap !== m0.envMap || material.envMapIntensity !== m0.envMapIntensity)) { material.envMap = m0.envMap; material.envMapIntensity = m0.envMapIntensity; applied++; } if (prevOBR) prevOBR.apply(this, arguments); };
    }
  }
  const out = []; let r;
  window.__DTE__.setCamera(...c); r = await window.__DTE__.draw(); r = await window.__DTE__.draw();
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  const envOn = arch.filter((w) => w.material.envMap).length; const keys = [...new Set(arch.map((w) => w.material.customProgramCacheKey()))];
  restore.forEach((f) => f());
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, triangles: r.triangles, archMeshes: arch.length, envOn, applied, backPatched: window.__backPatched || 0, backMissed: window.__backMissed || 0, keys };
}, [cam, variant, leanMaps]);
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
  appendFileSync(`${dir}/t3time2.jsonl`, JSON.stringify(rec) + '\n');
  console.log('LEG', v.name, t.variant, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls', t.drawCalls, 'tris', t.triangles, 'arch', t.archMeshes, 'with mirror', t.envOn, 'applied', t.applied, 'turned back', t.backPatched, 'missed', t.backMissed, String(png.pixelsSha256).slice(0, 12));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('T3TIME2_DONE', dir);
