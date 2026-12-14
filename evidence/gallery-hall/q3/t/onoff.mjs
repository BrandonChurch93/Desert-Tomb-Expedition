// onoff.mjs <dist_w3> : READ ONLY. One page of the air-card build; at every step of both walks the picture is drawn
// with the cards' own hooks (cull on) and with the hooks taken off (every card drawn whole, as at head), same page.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const steps = [];
for (let z = -77; z <= -68.5 + 1e-6; z += 0.5) steps.push({ name: `in_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] });
for (let z = -68.5; z >= -77 - 1e-6; z -= 0.5) steps.push({ name: `out_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
for (let z = -71.2; z <= -70.3 + 1e-6; z += 0.1) { steps.push({ name: `tin_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] }); steps.push({ name: `tout_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] }); }
steps.push({ name: 'obl_left', cam: [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43] });
steps.push({ name: 'obl_right', cam: [[3.0, -1.85, -73.0], [-0.5, -2.5, -70.2], 43] });
steps.push({ name: 'graze_wall', cam: [[-4.3, -1.85, -70.9], [4.0, -1.5, -70.4], 43] });
steps.push({ name: 'jamb_close', cam: [[-0.3, -1.85, -71.0], [0.5, -2.2, -70.2], 43] });
for (let z = -72.0; z >= -92.0 - 1e-6; z -= 0.6) steps.push({ name: `north_${(-z).toFixed(2)}`, cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
for (let z = -92.0; z <= -72.0 + 1e-6; z += 0.6) steps.push({ name: `south_${(-z).toFixed(2)}`, cam: [[0.6, -1.85, z], [0, -1.6, z + 7.7], 43] });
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
const found = await page.evaluate(() => {
  window.__cards = []; window.__culled = 0;
  for (const s of window.__scenes) s.traverse((o) => {
    if (!o.isMesh || !/^gallery_(air_fan|floor_dust_bank|shaped_haze_veil)/.test(o.name || o.parent?.name || '')) return;
    const own = o.onBeforeRender;
    const counted = function (r, sc, cam, g, m, gr) { own.call(this, r, sc, cam, g, m, gr); if (g.drawRange.count === 0) window.__culled++; };
    window.__cards.push({ o, counted });
    o.onBeforeRender = counted;
  });
  window.__setCards = (on) => { for (const c of window.__cards) c.o.onBeforeRender = on ? c.counted : () => {}; };
  return window.__cards.length;
});
console.log('ONOFF cards with a hook', found);
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};
const shot = async (cam, on) => {
  const r = await page.evaluate(async ([c, on]) => { window.__setCards(on); window.__culled = 0; window.__DTE__.setCamera(...c); const r = await window.__DTE__.draw(); return { drawCalls: r.drawCalls, culled: window.__culled }; }, [cam, on]);
  return { ...r, data: await pixels() };
};
let worst = 0, differing = 0, culledSteps = 0, culledMost = 0;
for (const s of steps) {
  const a = await shot(s.cam, true);
  const o = await shot(s.cam, false);
  let px = 0, mx = 0;
  if (!a.data.equals(o.data)) for (let i = 0; i < a.data.length; i += 4) { const dd = Math.max(Math.abs(a.data[i] - o.data[i]), Math.abs(a.data[i + 1] - o.data[i + 1]), Math.abs(a.data[i + 2] - o.data[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; } }
  if (px) differing++; if (mx > worst) worst = mx; if (a.culled) culledSteps++; if (a.culled > culledMost) culledMost = a.culled;
  console.log('ONOFF', s.name, 'cards made empty', a.culled, '(off:', o.culled + ')', 'calls', a.drawCalls, o.drawCalls, 'px differing', px, 'max', mx);
}
console.log('ONOFF_SUM steps', steps.length, 'steps with any differing px', differing, 'worst', worst, 'steps where cards were made empty', culledSteps, 'most cards made empty in a step', culledMost);
await b.browser.close(); await server.close();
console.log('ONOFF_DONE');
