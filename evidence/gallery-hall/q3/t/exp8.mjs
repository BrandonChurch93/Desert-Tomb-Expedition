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
const leg = (cam, variant, still) => page.evaluate(async ([c, v, still]) => {
  const arch = []; const L = {};
  for (const s of window.__scenes) s.traverse((o) => { if (o.isLight) L[o.name] = o; if (o.isMesh && /^arch_/.test(o.name) && o.material && o.material.type === 'MeshStandardMaterial' && !arch.includes(o)) arch.push(o); });
  const guardPatch = (sh) => {
    const f0 = sh.fragmentShader;
    let f = f0.replace('galleryPrevDiffuse = reflectedLight.directDiffuse;', 'if ( directLight.visible ) { galleryPrevDiffuse = reflectedLight.directDiffuse;');
    f = f.replace(/(\* gallerySpecScale;\s*\})/, '$1 }');
    window.__guardPatched = (window.__guardPatched || 0) + (f !== f0 && f.includes('gallerySpecScale;') ? 1 : 0);
    sh.fragmentShader = f;
  };
  const restore = [];
  for (const w of arch) {
    const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0; w.material = m0;
    const prevOBR = w.onBeforeRender; restore.push(() => { w.material = m0; w.onBeforeRender = prevOBR; });
    if (v === 'guard') {
      if (!U.__guard) { const m = m0.clone(); m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); guardPatch(sh); }; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_guard'; m.envMap = m0.envMap; U.__guard = m; }
      w.material = U.__guard;
      w.onBeforeRender = function (r, sc, cam2, g, material) { if (material === U.__guard && (material.envMap !== m0.envMap || material.envMapIntensity !== m0.envMapIntensity)) { material.envMap = m0.envMap; material.envMapIntensity = m0.envMapIntensity; } if (prevOBR) prevOBR.apply(this, arguments); };
    } else if (v === 'noenvall' || (v === 'noenvwall' && w.name === 'arch_end_wall_south')) {
      if (!U.__noenv) { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_noenv'; m.envMap = null; U.__noenv = m; }
      w.material = U.__noenv;
    }
  }
  const off = v === 'nocamp' ? ['camp_sunset_sun', 'camp_open_sky'].map((n) => L[n]) : []; const was = off.map((o) => o.visible); off.forEach((o) => { o.visible = false; });
  const out = []; let r;
  if (still) { r = await window.__DTE__.still(still); }
  else {
    window.__DTE__.setCamera(...c); r = await window.__DTE__.draw(); r = await window.__DTE__.draw();
    for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  }
  off.forEach((o, i) => { o.visible = was[i]; });
  restore.forEach((f) => f());
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: srt[7] ?? null, min: srt[0] ?? null, max: srt[14] ?? null, drawCalls: r.drawCalls, archMeshes: arch.length, guardPatched: window.__guardPatched || 0 };
}, [cam, variant, still ?? null]);
const VIEWS = [
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'gallery-back', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
];
const seen = {};
for (const v of VIEWS) for (const variant of ['shown', 'guard', 'noenvwall', 'noenvall', 'shown', 'guard']) {
  const t = await leg(v.cam, variant);
  const key = `${v.name}-${variant}`; seen[key] = (seen[key] || 0) + 1;
  const png = writePng(`${dir}/${key}${seen[key] > 1 ? '-again' : ''}.png`, await pixels());
  console.log('LEG', v.name, t.variant, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls', t.drawCalls, 'arch meshes', t.archMeshes, 'guard patched', t.guardPatched, String(png.pixelsSha256).slice(0, 12));
}
for (const variant of ['shown', 'nocamp']) {
  const t = await leg(null, variant, 'gallery.test');
  const png = writePng(`${dir}/still-gallery-test-${variant}.png`, await pixels());
  console.log('STILL gallery.test rough', variant, String(png.pixelsSha256).slice(0, 12));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('EXP8_DONE', dir);
