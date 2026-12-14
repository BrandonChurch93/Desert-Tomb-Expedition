// sc6b.mjs <dist_w6> [film] (env SKIP=1: the second half of the rough list only): READ ONLY. ONE page of the doorway-scissor build. Every view is drawn twice on the SAME page:
// with the doorway clip at work, and with the browser's own scissor switch held off (gl.enable(SCISSOR_TEST) not passed
// on), which draws every object whole exactly as the head does. Same page = no page-state strays. Unmarked, no pictures kept.
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d, what = 'rough'] = process.argv.slice(2);
const SKIP = process.env.SKIP === '1'; // only what follows the walks: slab shut, the neighbours, the sizes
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
// one draw: how = {cam} | {still} | {} (draw again as it stands)
const shot = async (how, off) => {
  const r = await page.evaluate(async ([h, off]) => {
    window.__clipOff = off; window.__clips = 0; let r;
    if (h.still) r = await window.__DTE__.still(h.still); else { if (h.cam) window.__DTE__.setCamera(...h.cam); r = await window.__DTE__.draw(); }
    window.__clipOff = false; return { calls: r?.drawCalls, clips: window.__clips };
  }, [how, off]);
  return { ...r, data: await pixels() };
};
const diff = (a, o) => { let px = 0, mx = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; } } return [px, mx]; };
let views = 0, differing = 0, worst = 0, clipViews = 0, mostClips = 0; const bad = [];
const pair = async (tag, how, again = false) => {
  const a = await shot(how, false);
  const o = await shot(how.still ? {} : how, true);
  const [px, mx] = diff(a.data, o.data);
  let extra = '';
  if (again) { const c = await shot(how.still ? {} : how, false); const [p2, m2] = diff(a.data, c.data); extra = ` | clip drawn again vs first: px ${p2} max ${m2}`; }
  views++; if (px) { differing++; bad.push(`${tag} px ${px} max ${mx}`); } if (mx > worst) worst = mx; if (a.clips) clipViews++; if (a.clips > mostClips) mostClips = a.clips;
  console.log('SC4', tag, 'objects clipped', a.clips, '(held off:', o.clips + ')', 'calls', a.calls, o.calls, 'px differing', px, 'max', mx + extra);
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
  console.log('SC4 gl contexts wrapped', await page.evaluate(() => window.__gls), T());
  console.log('SC4 liner in the scene', await page.evaluate(() => { let n = 0; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'gallery_shell_liner' && o.visible) n++; }); return n; }));
  await pair('rough lit still gallery.test', { still: 'gallery.test' }, true);
  await pair('rough lit still gallery.look', { still: 'gallery.look' }, true);
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await pair('rough lit near-door', { cam: ND }, true);
  await pair('rough lit gallery-fwd', { cam: FWD });
  await pair('rough lit gallery-back z-96.0', { cam: BACK });
  // who carries the hooks (read only): the after hook's own text holds the scissor call
  const who = await page.evaluate(() => {
    const groups = {}; let total = 0; const mats = {};
    for (const s of window.__scenes) s.traverse((o) => {
      if (!o.isMesh || !/\.state\.scissor\(/.test(String(o.onAfterRender))) return;
      total++;
      const chain = []; for (let p = o; p; p = p.parent) chain.unshift(p.name || p.type);
      let unit = ''; for (let p = o; p && !unit; p = p.parent) unit = p.userData?.unit || p.userData?.areaId || '';
      const key = `${chain[1] ?? chain[0]} / ${chain[2] ?? '-'}${unit ? ' [unit ' + unit + ']' : ''}`;
      groups[key] = (groups[key] || 0) + 1;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; const mt = m?.type || '?'; mats[mt] = (mats[mt] || 0) + 1;
    });
    return { total, groups, mats };
  });
  console.log('SC4_HOOKED total', who.total, 'materials', JSON.stringify(who.mats));
  for (const [k, v] of Object.entries(who.groups).sort((x, y) => y[1] - x[1])) console.log('SC4_HOOKED', v, k);
  if (!SKIP) {
  for (let z = -77; z <= -68.5 + 1e-6; z += 0.5) await pair(`rough lit walk in_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] });
  for (let z = -68.5; z >= -77 - 1e-6; z -= 0.5) await pair(`rough lit walk out_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
  for (let z = -71.2; z <= -70.3 + 1e-6; z += 0.1) { await pair(`rough lit walk tin_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] }); await pair(`rough lit walk tout_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] }); }
  }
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
  if (!SKIP) {
  for (const [nm, cam] of odd) await pair(`rough lit ${nm}`, { cam });
  for (let z = -72.0; z >= -103.0 - 1e-6; z -= 1.0) await pair(`rough lit hall north_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z - 7.7], 43] });
  for (let z = -103.0; z <= -72.0 + 1e-6; z += 1.0) await pair(`rough lit hall south_${(-z).toFixed(2)}`, { cam: [[0.6, -1.85, z], [0, -1.6, z + 7.7], 43] });
  for (let z = -100.0; z <= -72.0 + 1e-6; z += 4.0) { await pair(`rough lit hall west-aisle south_${(-z).toFixed(2)}`, { cam: [[-3.6, -1.85, z], [0, -2.2, -70.3], 43] }); await pair(`rough lit hall east-aisle south_${(-z).toFixed(2)}`, { cam: [[3.6, -1.85, z], [0, -2.2, -70.3], 43] }); }
  }
  for (const [state, y] of SKIP ? [['shut', -2.5]] : [['open', -0.5], ['half', -1.5], ['shut', -2.5]]) {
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
  for (const [nm, cam] of [['burial-side-107', [[0, -1.85, -107.0], [0, -1.6, -99.0], 43]], ['burial-side-110', [[0.6, -1.85, -110.0], [-0.3, -1.6, -100.0], 43]], ['north-door-inside', [[0, -1.85, -103.0], [0, -1.6, -110.0], 43]], ['north-door-oblique', [[3.0, -1.85, -101.0], [-1.0, -1.6, -106.0], 60]], ['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['bridge-far', [[0.5, -1.85, -54.5], [0, -1.8, -70.3], 30]], ['burial-back-wall', [[0, -1.85, -112.0], [0, -1.0, -100.0], 60]]]) await pair(`rough burial-state ${nm}`, { cam });
  for (const v of ['bridge.test', 'corridors.gallery', 'corridors.pillars', 'burial.walker', 'hands.test', 'msg-dark', 'msg-bright', 'camp.test', 'ramp.test', 'front.test', 'ramp.s03']) {
    try { await pair(`rough still ${v}`, { still: v }); } catch (e) { console.log('SC4_NOVIEW', v, String(e.message).split('\n')[0].slice(0, 90)); }
  }
  for (const [nm, cam] of [['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['near-door', ND], ['gallery-back', BACK], ['gallery-fwd', FWD]]) await pair(`rough last-state ${nm}`, { cam });
  try {
  // a second pixel ratio and a second picture size on the same page: the rectangle must follow both
  await page.evaluate(async () => { window.__DTE__.setFormat(1920, 1080); await window.__DTE__.still('gallery.test'); });
  for (const [nm, cam] of [['near-door', ND], ['gallery-back', BACK], ['obl_left', odd[0][1]], ['hall-door-jamb', KEYV[5][1]], ['corner_up_e', odd[7][1]]]) await pair(`rough 1920x1080 ${nm}`, { cam });
  await page.evaluate(async () => { window.__DTE__.setFormat(1080, 1920); await window.__DTE__.still('gallery.test'); });
  for (const [nm, cam] of [['near-door', ND], ['gallery-back', BACK], ['obl_left', odd[0][1]]]) await pair(`rough 1080x1920 ${nm}`, { cam });
  await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); });
  } catch (e) { console.log('SC4_SIZES_FAILED', String(e.message).split('\n')[0].slice(0, 200)); }
} else {
  await page.evaluate(async () => { await window.__DTE__.setTier('film'); });
  console.log('SC4 film tier', T());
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
  await pair('film scorpion-state gallery-back', { cam: BACK });
  await pair('film still keyroom.test', { still: 'keyroom.test' });
  await pair('film keyroom-state hall-door-jamb', { cam: KEYV[5][1] });
  await pair('film keyroom-state near-door', { cam: ND });
  await pair('film keyroom-state corner_up_e', { cam: [[-2.5, -1.85, -74.0], [4.3, 2.9, -70.3], 60] });
  await pair('film keyroom-state ceiling_south', { cam: [[0, -1.85, -80.0], [0, 3.0, -72.0], 70] });
  for (let z = -76; z <= -71 + 1e-6; z += 1.0) await pair(`film keyroom-state walk in_${(-z).toFixed(2)}`, { cam: [[0, -1.85, z], [0, -1.6, z + 7.7], 43] });
}
console.log('SC4_SUM', what, 'views', views, 'views with any differing px', differing, 'worst', worst, 'views where objects were clipped', clipViews, 'most objects clipped in a view', mostClips, T());
for (const l of bad) console.log('SC4_DIFF', l);
const cl = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', cl.length, JSON.stringify(cl).slice(0, 500));
await b.browser.close(); await server.close();
console.log('SC4_DONE', what);
