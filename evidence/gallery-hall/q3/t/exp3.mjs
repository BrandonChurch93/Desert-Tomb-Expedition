// exp.mjs <outdir>: ONE capture page of dist/ as built. Frame-time trials of the near end wall IN THE PAGE (no file changed):
// wall hidden / shown as built / shown drawn first (renderOrder -1) / cheaper materials, 15 draws each, at walking views.
import { appendFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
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
// what lights the page holds
const lights = await page.evaluate(() => {
  const out = []; for (const s of window.__scenes) s.traverse((o) => { if (o.isLight) { let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; out.push([o.type, o.name, vis, +o.intensity.toFixed(3), o.castShadow]); } });
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  const m = w.material;
  return { scenes: window.__scenes.length, lights: out, wall: { type: m.type, env: !!m.envMap, envI: m.envMapIntensity, key: String(m.customProgramCacheKey()).slice(0, 300), defines: m.defines, fog: m.fog, side: m.side } };
});
console.log('LIGHTS', JSON.stringify(lights));
const timed = (cam, variant) => page.evaluate(async ([c, v]) => {
  let w = null, Basic = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; if (!Basic && o.isMesh && o.material && o.material.type === 'MeshBasicMaterial') Basic = o.material.constructor; });
  const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0;
  w.material = m0; w.visible = true;
  const make = {
    flat: () => new Basic({ color: 0x1a1008 }),
    map: () => new Basic({ map: m0.map, color: 0x403020 }),
    plainstd: () => { const m = m0.clone(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain'; m.normalMap = null; m.roughnessMap = null; m.metalnessMap = null; m.aoMap = null; m.metalness = 0; m.roughness = 1; return m; },
    plainstdnoenv: () => { const m = make.plainstd(); m.customProgramCacheKey = () => 'plain-noenv'; m.envMap = null; return m; },
    noenv: () => { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_noenv'; m.envMap = null; return m; },
    nonormal: () => { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_nonormal'; m.normalMap = null; return m; },
  };
  if (v === 'hidden') w.visible = false;
  else if (v !== 'shown') { if (!U['__' + v]) U['__' + v] = make[v](); w.material = U['__' + v]; }
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const out = [];
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  w.material = m0; w.visible = true;
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, drawCallsASample: r.drawCallsASample, trianglesASample: r.trianglesASample };
}, [cam, variant]);
const WALK = [
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-door-close', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },
];
for (const v of WALK) for (const variant of ['hidden', 'shown', 'flat', 'map', 'plainstd', 'plainstdnoenv', 'noenv', 'nonormal', 'shown', 'hidden']) {
  let t; try { t = await timed(v.cam, variant); } catch (e) { console.log('VARIANT FAILED', variant, String(e).slice(0, 300)); continue; }
  appendFileSync(`${dir}/exp3-records.jsonl`, JSON.stringify({ view: v.name, ...t }) + '\n');
  console.log('TIME', v.name, t.variant, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls a sample', t.drawCallsASample, 'tris a sample', t.trianglesASample);
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('EXP3_DONE', dir);
