// ember.mjs <dist>: READ ONLY. Why do single spark pixels differ between head and the air-card trial on the walk?
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); await window.__DTE__.setTier('rough'); });
const VIEWS = [
  { name: 'tout_70.50', cam: [[0, -1.85, -70.5], [0, -1.6, -78.2], 43], px: [[1110, 348]] },
  { name: 'tout_70.70', cam: [[0, -1.85, -70.7], [0, -1.6, -78.4], 43], px: [[155, 334], [151, 290]] },
  { name: 'north_89.40', cam: [[0, -1.85, -89.4], [0, -1.6, -97.1], 43], px: [[706, 334], [280, 352]] },
];
const read = async (v) => {
  const out = [];
  for (const [x, y] of v.px) {
    const r = await page.evaluate(([f]) => window.__DTE__.pixels(f, 4), [(y * 1280 + x) * 4]);
    out.push([...Buffer.from(r.base64, 'base64')].slice(0, 3).join(','));
  }
  return out.join(' | ');
};
const draw = async (v, tag) => {
  const r = await page.evaluate(async (c) => { window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); return { drawCalls: r.drawCalls, triangles: r.triangles }; }, v.cam);
  console.log('EMBER', v.name, tag, JSON.stringify(r), await read(v));
};
const cards = (what) => page.evaluate((what) => {
  let k = 0; const names = [];
  for (const s of window.__scenes) s.traverse((o) => {
    if (!o.isMesh || !/^gallery_(air_fan|floor_dust_bank|shaped_haze_veil)/.test(o.name || o.parent?.name || '')) return;
    if (!o.__own) o.__own = o.onBeforeRender;
    if (what === 'off') o.onBeforeRender = () => {}; else if (what === 'on') o.onBeforeRender = o.__own;
    else if (what === 'log') { const own = o.__own; o.onBeforeRender = function (r, sc, cam, g, m, gr) { own.call(this, r, sc, cam, g, m, gr); if (g.drawRange.count === 0) (window.__culled ??= new Set()).add(o.name || o.parent?.name); }; }
    k++; if (names.length < 4) names.push(o.name || o.parent?.name);
  });
  return { k, names };
}, what);
for (const v of VIEWS) {
  await draw(v, 'as-built');
  await draw(v, 'as-built again');
  console.log('cards', JSON.stringify(await cards('off')));
  await draw(v, 'card hooks off');
  await cards('log'); await page.evaluate(() => { window.__culled = new Set(); });
  await draw(v, 'card hooks on');
  console.log('culled', JSON.stringify(await page.evaluate(() => [...(window.__culled ?? [])])));
  await cards('on');
}
await b.browser.close(); await server.close();
console.log('EMBER_DONE');
