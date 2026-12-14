// game.mjs <outdir> <label=dist> [maxTicks=60000]: READ ONLY. One capture page of one build. The game's own walk (the autopilot of
// the full route, stepped by the page's own step()) is run until the walker stands near the far end of the Gallery of Kings; then the
// heap is drawn in the game's light as it then stands (the wall torches as the walk left them, the carried torch as the game has it).
import { mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { writePng } from '../../../../tools/lib/session.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [dir, leg, maxTicks = '60000'] = process.argv.slice(2);
const [label, d] = leg.split('=');
mkdirSync(dir, { recursive: true });
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(() => { window.__DTE__.setFormat(1280, 720); return window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
const brief = () => page.evaluate(() => { const s = window.__DTE__.state(); const m = s.mechanisms || {}; return { tick: s.tick, area: s.areaId, x: +s.walker.x.toFixed(2), z: +s.walker.z.toFixed(2), yaw: +s.walker.yaw.toFixed(2), lit: (m.galleryTorchesLit || []).map((v) => (v ? 1 : 0)).join(''), scorpion: m.scorpionEmerged }; });
const lights = () => page.evaluate(() => {
  let scene = null; for (const s of window.__scenes) if (s.getObjectByName('desert-tomb-blockout')) scene = s;
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const out = []; scene.traverse((o) => { if (o.isLight && shown(o) && o.intensity > 0) out.push([o.name, o.type, +o.intensity.toFixed(2)]); });
  return { n: out.length, sunSky: out.filter((l) => /Directional|Hemisphere/.test(l[1])), carried: out.filter((l) => /carr|torch_light|hand/i.test(l[0])).slice(0, 4), fog: scene.fog ? [scene.fog.isFogExp2 ? 'exp' : 'linear', scene.fog.density ?? null, scene.fog.near ?? null, scene.fog.far ?? null] : null };
});
const shot = async (name, cam) => {
  if (cam) await page.evaluate((c) => window.__DTE__.setCamera(...c), cam);
  const r = await page.evaluate(() => window.__DTE__.draw());
  const png = writePng(`${dir}/${label}-${name}.png`, await pixels());
  console.log('GAME', label, name, String(png.pixelsSha256).slice(0, 12), 'calls', r?.drawCalls, 'triangles', r?.triangles, JSON.stringify(await lights()).slice(0, 260));
};
const CAMS = { 'far-back': [[0, -1.85, -96.0], [0, -1.6, -72.0], 43], 'north-6m': [[0.5, -1.85, -91.0], [0, -3.0, -85.0], 43], 'north-3m': [[-0.4, -1.85, -88.0], [0, -3.1, -85.0], 43], 'south-5m': [[-0.5, -1.85, -80.0], [0, -3.0, -85.0], 43] };
// first the hall as the walker finds it: every wall torch out (the page as it loads)
for (const [k, c] of Object.entries(CAMS)) await shot('out-' + k, c);
const t0 = Date.now(); let last = null, farthest = null;
for (let t = 0; t < Number(maxTicks); t += 250) {
  await page.evaluate(() => window.__DTE__.step(250));
  const s = await brief();
  if (!last || s.area !== last.area) console.log('AT', JSON.stringify(s), ((Date.now() - t0) / 1000).toFixed(0) + ' s');
  last = s;
  if (s.z <= -93.0 && s.z > -104 && Math.abs(s.x) < 4) { farthest = s; break; }
}
console.log('STOPPED', JSON.stringify(last), 'far end reached', !!farthest);
if (farthest) { for (const [k, c] of Object.entries(CAMS)) await shot('lit-' + k, c); }
if (process.env.STILL !== '0') { await page.evaluate(() => window.__DTE__.still('gallery.test')); const png = writePng(`${dir}/${label}-s08-rough.png`, await pixels()); console.log('GAME', label, 's08-rough', String(png.pixelsSha256).slice(0, 12)); }
await b.browser.close(); await server.close();
console.log('GAME_DONE', label);
