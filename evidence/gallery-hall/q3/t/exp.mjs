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
// the order things are drawn in, as the page's renderer sorts them: material ids of the hall's wall and of the key room's parts
const ids = await page.evaluate(() => {
  const out = []; for (const s of window.__scenes) s.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && /^(arch_end_wall_south|arch_wall_side|arch_floor|bk_keyroom|keyroom_|hero_door_keyroom)/.test(o.name)) out.push([o.name, o.material.id, o.renderOrder, o.material.transparent]); });
  return out.slice(0, 60);
});
console.log('MATERIAL IDS', JSON.stringify(ids));
const timed = (cam, variant) => page.evaluate(async ([c, v]) => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  if (!w.userData.__m0) w.userData.__m0 = w.material;
  w.material = w.userData.__m0; w.visible = true; w.renderOrder = 0;
  if (v === 'hidden') w.visible = false;
  if (v === 'first') w.renderOrder = -1;
  if (v === 'first-basic') { w.renderOrder = -1; if (!w.userData.__mb) { const C = w.userData.__m0.constructor; const proto = Object.getPrototypeOf(Object.getPrototypeOf(w.userData.__m0)); const m = w.userData.__m0.clone(); m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'plain'; m.normalMap = null; m.roughnessMap = null; m.metalnessMap = null; m.aoMap = null; m.envMapIntensity = 0; m.metalness = 0; m.roughness = 1; w.userData.__mb = m; } w.material = w.userData.__mb; }
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); r = await window.__DTE__.draw(); const out = [];
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  w.material = w.userData.__m0; w.visible = true; w.renderOrder = 0;
  const srt = [...out].sort((x, y) => x - y);
  return { variant: v, median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, drawCallsASample: r.drawCallsASample, trianglesASample: r.trianglesASample };
}, [cam, variant]);
const WALK = [
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-door-close', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },
];
for (const v of WALK) for (const variant of ['hidden', 'shown', 'first', 'hidden', 'first', 'first-basic', 'hidden', 'shown']) {
  const t = await timed(v.cam, variant);
  appendFileSync(`${dir}/exp-records.jsonl`, JSON.stringify({ view: v.name, ...t }) + '\n');
  console.log('TIME', v.name, t.variant, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls a sample', t.drawCallsASample, 'tris a sample', t.trianglesASample);
}
await b.browser.close(); await server.close();
console.log('EXP_DONE', dir);
