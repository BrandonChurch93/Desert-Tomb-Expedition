// exp.mjs <outdir>: ONE capture page of dist/ as built. Frame-time trials of the near end wall IN THE PAGE (no file changed):
// wall hidden / shown as built / shown drawn first (renderOrder -1) / cheaper materials, 15 draws each, at walking views.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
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
const info = await page.evaluate(async () => {
  window.__DTE__.setCamera([0, -1.85, -73.0], [0, -1.6, -92.0], 43); await window.__DTE__.draw();
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  const chain = []; for (let p = w; p; p = p.parent) chain.push(`${p.type}:${p.name}:${p.children.length}`);
  let root = w; while (root.parent) root = root.parent;
  // the group two below... print each ancestor's direct children names (short)
  const levels = []; for (let p = w.parent; p; p = p.parent) levels.push({ name: p.name, type: p.type, kids: p.children.map((c) => `${c.type}:${c.name}`).slice(0, 60) });
  // every drawn mesh within the hall's bounds by world position of its bounding sphere, with material types
  const box = { min: [-8, -6, -98], max: [8, 6, -68] };
  const types = {}; const names = [];
  root.traverse((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material) return;
    let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; if (!vis || o.layers.mask === 0) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let top = o; while (top.parent && top.parent.parent && top.parent.parent.parent) top = top.parent;
    const key = mats.map((m) => m.type).join('+'); types[key] = (types[key] || 0) + 1;
    const path = []; for (let p = o; p && path.length < 5; p = p.parent) path.push(p.name || p.type);
    names.push(`${o.type}|${key}|${path.join('<')}`);
  });
  return { chain, levels, types, n: names.length, names: names.slice(0, 400) };
});
writeFileSync(`${dir}/tree.json`, JSON.stringify(info, null, 1));
console.log('CHAIN', JSON.stringify(info.chain)); console.log('TYPES', JSON.stringify(info.types), info.n);
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 8).map((l) => String(l).slice(0, 240));
console.log('console lines of concern', bad.length, JSON.stringify(bad));
await b.browser.close(); await server.close();
console.log('EXP10_DONE', dir);
