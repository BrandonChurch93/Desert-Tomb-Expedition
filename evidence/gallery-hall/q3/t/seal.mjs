// seal.mjs <dist_w5> [film]: READ ONLY. ONE page of the liner build; every view drawn with the liner shown and with it hidden
// (hidden = the head's picture), same page. (text below is sc4.mjs's, with the switch changed.)
// sc4: ONE page of the doorway-scissor build. Every view is drawn twice on the SAME page:
// with the doorway clip at work, and with the browser's own scissor switch held off (gl.enable(SCISSOR_TEST) not passed
// on), which draws every object whole exactly as the head does. Same page = no page-state strays. Unmarked, no pictures kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d, what = 'rough'] = process.argv.slice(2);
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
const server = await serveDist({ dir: d });
const b = await launch({ width: 1280, height: 720 });
const page = b.page;
await page.addInitScript(() => {
  window.__scenes = [];
  window.__THREE_DEVTOOLS__ = new EventTarget();
  window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => { if (e.detail && e.detail.isScene) window.__scenes.push(e.detail); });
  window.__clipOff = false; window.__clips = 0; window.__gls = 0;
  const wrap = (proto) => {
    if (!proto) return; const get = proto.getContext;
    proto.getContext = function (type, ...rest) {
      const gl = get.call(this, type, ...rest);
      if (gl && /webgl/.test(String(type)) && !gl.__sc4) {
        gl.__sc4 = true; window.__gls++;
        const enable = gl.enable.bind(gl);
        gl.enable = (cap) => { if (cap === gl.SCISSOR_TEST) { window.__clips++; if (window.__clipOff) return; } enable(cap); };
      }
      return gl;
    };
  };
  wrap(window.HTMLCanvasElement && HTMLCanvasElement.prototype); wrap(window.OffscreenCanvas && OffscreenCanvas.prototype);
});
await page.goto(`${server.url}?mode=capture&tier=rough&scene=blockout`);
await page.evaluate(() => window.__DTE__.ready);
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); });
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};
const linerFound = await page.evaluate(() => { window.__liner = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'gallery_shell_liner') window.__liner = o; }); return !!window.__liner; });
console.log('SEAL liner in the scene', linerFound); if (!linerFound) process.exit(1);
const shot = async (how, hidden) => {
  const r = await page.evaluate(async ([h, hidden]) => {
    window.__liner.visible = !hidden; let r;
    if (h.still) r = await window.__DTE__.still(h.still); else { if (h.cam) window.__DTE__.setCamera(...h.cam); r = await window.__DTE__.draw(); }
    window.__liner.visible = true; return { calls: r?.drawCalls, clips: 0 };
  }, [how, hidden]);
  return { ...r, data: await pixels() };
};
let views = 0, differing = 0, worst = 0, clipViews = 0, mostClips = 0, pxAll = 0, paleGone = 0, otherPx = 0, brighter = 0; const bad = [];
const lum = (d, i) => d[i] + d[i + 1] + d[i + 2];
const pair = async (tag, how, list = false) => {
  const a = await shot(how, false);
  const o = await shot(how.still ? {} : how, true);
  let px = 0, mx = 0, pale = 0, up = 0; const at = [];
  if (!a.data.equals(o.data)) for (let i = 0; i < a.data.length; i += 4) { const dd = Math.max(Math.abs(a.data[i] - o.data[i]), Math.abs(a.data[i + 1] - o.data[i + 1]), Math.abs(a.data[i + 2] - o.data[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; if (lum(o.data, i) > 300 && lum(a.data, i) < 60) pale++; if (lum(a.data, i) > lum(o.data, i)) up++; if (at.length < 40) at.push(`${(i / 4) % 1280},${Math.floor(i / 4 / 1280)}:${o.data[i]}.${o.data[i + 1]}.${o.data[i + 2]}>${a.data[i]}.${a.data[i + 1]}.${a.data[i + 2]}`); } }
  views++; pxAll += px; paleGone += pale; otherPx += px - pale; brighter += up; if (px) differing++; if (mx > worst) worst = mx; if (px > 60) bad.push(`${tag} px ${px} max ${mx}`);
  console.log('SEAL', tag, 'calls', a.calls, o.calls, 'px changed by the liner', px, 'max', mx, 'pale dot made dark', pale, 'other', px - pale, 'made brighter', up);
  if (list && px) console.log('SEAL_AT', tag, '(x,row: without liner > with liner)', at.join(' '));
};
const ND = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43], FWD = [[0, -1.85, -73.0], [0, -1.6, -92.0], 43], BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
const KEYV = [
  ['key-inside', [[0.25, -1.85, -66.9], [-0.05, -2.35, -70.3], 55]], ['key-inside-jamb', [[-0.38, -1.85, -69.25], [0.62, -2.3, -70.25], 55]],
  ['key-far', [[0, -1.85, -62.5], [0, -1.8, -70.3], 43]], ['key-threshold', [[0, -1.85, -70.0], [0, -1.7, -78.0], 43]],
  ['hall-door-close', [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43]], ['hall-door-jamb', [[-0.8, -1.85, -71.3], [0.5, -2.4, -70.2], 55]],
];
const slab = (y) => page.evaluate((yy) => { let dd = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'keyroom_door_exit') dd = o; }); if (!dd) return false; dd.matrixAutoUpdate = true; dd.position.y = yy; dd.updateMatrix(); dd.matrixAutoUpdate = false; dd.matrixWorldNeedsUpdate = true; return true; }, y);
const slabBack = () => page.evaluate(() => { for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'keyroom_door_exit') { o.matrixAutoUpdate = true; o.position.y = -0.5; } }); });

if (what === 'rough') {
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  console.log(T());
  await pair('rough lit still gallery.test', { still: 'gallery.test' }, true);
  await pair('rough lit still gallery.look', { still: 'gallery.look' }, true);
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await pair('rough lit near-door', { cam: ND }, true);
  await pair('rough lit gallery-fwd', { cam: FWD }, true);
  await pair('rough lit gallery-back z-96.0', { cam: BACK }, true);
  for (let z = -77; z <= -68.5 + 1e-6; z += 0.5) await pair(`rough lit walk in_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] });
  for (let z = -68.5; z >= -77 - 1e-6; z -= 0.5) await pair(`rough lit walk out_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
  for (let z = -71.2; z <= -70.3 + 1e-6; z += 0.1) { await pair(`rough lit walk tin_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] }); await pair(`rough lit walk tout_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] }); }
  const odd = [
    ['obl_left', [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43]], ['obl_right', [[3.0, -1.85, -73.0], [-0.5, -2.5, -70.2], 43]],
    ['graze_wall', [[-4.3, -1.85, -70.9], [4.0, -1.5, -70.4], 43]], ['jamb_close', [[-0.3, -1.85, -71.0], [0.5, -2.2, -70.2], 43]],
    ['low_floor', [[0.2, -3.3, -74.0], [0, -2.6, -70.3], 43]], ['high_up', [[-1.0, 1.5, -80.0], [0, -2.0, -70.3], 43]],
    ['corner_up_w', [[2.5, -1.85, -74.0], [-4.3, 2.9, -70.3], 60]], ['corner_up_e', [[-2.5, -1.85, -74.0], [4.3, 2.9, -70.3], 60]],
    ['corner_down_w', [[2.5, -1.85, -74.0], [-4.3, -3.5, -70.3], 60]], ['corner_down_e', [[-2.5, -1.85, -74.0], [4.3, -3.5, -70.3], 60]],
    ['ceiling_south', [[0, -1.85, -80.0], [0, 3.0, -72.0], 70]], ['ceiling_crack', [[0, -1.85, -88.0], [0, 3.0, -84.0], 70]],
    ['wide_door', [[0, -1.85, -72.0], [0, -1.6, -70.3], 90]], ['side_w_wall', [[0, -1.85, -75.0], [-4.4, -1.6, -72.0], 60]], ['side_e_wall', [[0, -1.85, -75.0], [4.4, -1.6, -72.0], 60]],
    ['nose_to_wall', [[2.0, -1.85, -70.5], [2.0, -1.85, -70.3], 43]], ['nose_to_door', [[0, -1.85, -70.45], [0, -1.85, -60.0], 43]],
  ];
  for (const [nm, cam] of odd) await pair(`rough lit ${nm}`, { cam });
  for (let z = -72.0; z >= -103.0 - 1e-6; z -= 1.0) await pair(`rough lit hall north_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
  for (let z = -103.0; z <= -72.0 + 1e-6; z += 1.0) await pair(`rough lit hall south_${(-z).toFixed(2)}`, { cam: [[0.6, -1.85, z], [0, -1.6, z + 7.7], 43] });
  for (let z = -100.0; z <= -72.0 + 1e-6; z += 4.0) { await pair(`rough lit hall west-aisle south_${(-z).toFixed(2)}`, { cam: [[-3.6, -1.85, z], [0, -2.2, -70.3], 43] }); await pair(`rough lit hall east-aisle south_${(-z).toFixed(2)}`, { cam: [[3.6, -1.85, z], [0, -2.2, -70.3], 43] }); }
  for (const [state, y] of [['open', -0.5], ['half', -1.5], ['shut', -2.5]]) {
    const ok = await slab(y);
    for (const [nm, cam] of [...KEYV, ['near-door', ND], ['gallery-back', BACK]]) await pair(`rough lit slab-${state}${ok ? '' : '(slab not found)'} ${nm}`, { cam });
  }
  await slabBack();
  await pair('rough still keyroom.test', { still: 'keyroom.test' });
  for (const [nm, cam] of KEYV) await pair(`rough keyroom-state ${nm}`, { cam });
  await pair('rough still burial.test', { still: 'burial.test' });
  await pair('rough burial-state gallery-back', { cam: BACK });
  await pair('rough still scorpion.test', { still: 'scorpion.test' });
  for (const [nm, cam] of [['near-door', ND], ['gallery-fwd', FWD], ['gallery-back', BACK], ['hall-door-close', KEYV[4][1]]]) await pair(`rough scorpion-state ${nm}`, { cam });
  await pair('rough still scorpion.fit', { still: 'scorpion.fit' });
  await pair('rough scorpion-fit-state gallery-back', { cam: BACK });
  await pair('rough still burial.test again', { still: 'burial.test' });
  for (const [nm, cam] of [['burial-side-107', [[0, -1.85, -107.0], [0, -1.6, -99.0], 43]], ['burial-side-110', [[0.6, -1.85, -110.0], [-0.3, -1.6, -100.0], 43]], ['north-door-inside', [[0, -1.85, -103.0], [0, -1.6, -110.0], 43]], ['north-door-oblique', [[3.0, -1.85, -101.0], [-1.0, -1.6, -106.0], 60]]]) await pair(`rough burial-state ${nm}`, { cam });
  for (const [nm, cam] of [['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['bridge-far', [[0.5, -1.85, -54.5], [0, -1.8, -70.3], 30]], ['burial-back-wall', [[0, -1.85, -112.0], [0, -1.0, -100.0], 60]]]) await pair(`rough burial-state ${nm}`, { cam });
  for (const v of ['bridge.test', 'corridors.gallery', 'corridors.pillars', 'burial.walker', 'hands.test', 'msg-dark', 'camp.test', 'ramp.test', 'front.test']) await pair(`rough still ${v}`, { still: v });
  await pair('rough still bridge.test again', { still: 'bridge.test' });
  for (const [nm, cam] of [['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['bridge-far', [[0.5, -1.85, -54.5], [0, -1.8, -70.3], 30]]]) await pair(`rough bridge-state ${nm}`, { cam });
} else {
  await page.evaluate(async () => { await window.__DTE__.setTier('film'); });
  console.log('SEAL film tier', T());
  await pair('film lit still gallery.test', { still: 'gallery.test' }, true); console.log(T());
  await pair('film lit still gallery.look', { still: 'gallery.look' });
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await pair('film lit near-door', { cam: ND }, true);
  await pair('film lit gallery-fwd', { cam: FWD });
  await pair('film lit gallery-back z-96.0', { cam: BACK });
  await pair('film lit hall-door-close', { cam: KEYV[4][1] });
  await pair('film lit obl_left', { cam: [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43] });
  await pair('film lit key-inside', { cam: KEYV[0][1] });
  await pair('film lit walk in_72.00', { cam: [[0, -1.85, -72.0], [0, -1.6, -64.3], 43] });
  await pair('film still scorpion.test', { still: 'scorpion.test' });
  await pair('film scorpion-state near-door', { cam: ND });
  await pair('film still keyroom.test', { still: 'keyroom.test' });
  await pair('film keyroom-state key-inside', { cam: KEYV[0][1] });
  await pair('film keyroom-state key-far', { cam: KEYV[2][1] });
  await pair('film still burial.test', { still: 'burial.test' });
  await pair('film burial-state burial-side-107', { cam: [[0, -1.85, -107.0], [0, -1.6, -99.0], 43] });
}
console.log('SEAL_SUM', what, 'views', views, 'views the liner changes', differing, 'px in all', pxAll, 'pale dots made dark', paleGone, 'other px', otherPx, 'px made brighter', brighter, 'worst', worst, T());
for (const l of bad) console.log('SEAL_MANY', l);
const cl = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', cl.length, JSON.stringify(cl).slice(0, 500));
await b.browser.close(); await server.close();
console.log('SEAL_DONE', what);
