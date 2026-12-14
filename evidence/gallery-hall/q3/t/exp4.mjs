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
const drawAs = (cam, variant) => page.evaluate(async ([c, v]) => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  const U = w.userData; if (!U.__m0) U.__m0 = w.material; const m0 = U.__m0;
  const make = {
    noenv: () => { const m = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = () => m0.customProgramCacheKey() + '_noenv'; m.envMap = null; return m; },
  };
  w.material = m0;
  if (v !== 'shown') { if (!U['__' + v]) U['__' + v] = make[v](); w.material = U['__' + v]; }
  window.__DTE__.setCamera(...c); await window.__DTE__.draw(); const r = await window.__DTE__.draw();
  w.material = m0;
  return r.drawCalls;
}, [cam, variant]);
const VIEWS = [
  { name: 'gallery-back', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-door-close', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },
  { name: 'walk-back-mid', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
];
for (const v of VIEWS) for (const variant of ['shown', 'noenv', 'shown']) {
  await drawAs(v.cam, variant);
  const png = writePng(`${dir}/${v.name}-${variant}${variant === 'shown' && VIEWS.done?.[v.name] ? '-again' : ''}.png`, await pixels());
  (VIEWS.done ??= {})[v.name] = true;
  console.log('PIC', v.name, variant, String(png.pixelsSha256).slice(0, 12));
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('EXP4_DONE', dir);
