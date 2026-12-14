// liner.mjs <dist_w4> [film]: READ ONLY, page only: a sealing liner is added to the page's scene by hand (no file changed).
// sc4.mjs text follows: ONE page of the doorway-scissor build. Every view is drawn twice on the SAME page:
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
// the liner: an inward-facing dark box just outside the hall's own stone, with the doorway's hole in its south plate
const made = await page.evaluate(() => {
  let Mesh = null, Geo = null, Basic = null, Attr = null, hall = null;
  for (const s of window.__scenes) s.traverse((o) => {
    if (o.name === 'gallery_architecture') hall = o;
    if (!o.isMesh) return;
    if (!Mesh && o.type === 'Mesh' && !o.isInstancedMesh && !o.isSkinnedMesh) Mesh = o.constructor;
    if (!Geo && o.geometry?.type === 'BufferGeometry') { Geo = o.geometry.constructor; Attr = o.geometry.attributes.position.constructor; }
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!Basic && m?.type === 'MeshBasicMaterial') Basic = m.constructor;
  });
  if (!Mesh || !Geo || !Basic || !hall) return { ok: false, Mesh: !!Mesh, Geo: !!Geo, Basic: !!Basic, hall: !!hall };
  const ZN = -104.45, ZS = -70.05, ZP = -70.12, ZQ = -70.11;
  const R = (axis, at, a0, a1, b0, b1) => axis === 'x' ? [[at, a0, b0], [at, a0, b1], [at, a1, b1], [at, a1, b0]] : axis === 'y' ? [[a0, at, b0], [a1, at, b0], [a1, at, b1], [a0, at, b1]] : [[a0, b0, at], [a1, b0, at], [a1, b1, at], [a0, b1, at]];
  const quads = [
    R('x', -4.5, -3.7, 3.2, ZN, ZS), R('x', 4.5, -3.7, 3.2, ZN, ZS),
    R('y', -3.6, -4.6, 4.6, ZN, ZS), R('y', 3.1, -4.6, 4.6, ZN, ZS),
    R('z', ZP, -4.6, -0.505, -3.7, 3.2), R('z', ZP, 0.505, 4.6, -3.7, 3.2),
    R('z', ZQ, -0.6, 0.6, -1.485, 3.2), R('z', ZQ, -0.6, 0.6, -3.7, -3.51),
  ];
  const inside = [0, -0.25, -87.0]; const pos = [];
  for (const q of quads) {
    const [a, b, c, d] = q; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
    const toward = nx * (inside[0] - a[0]) + ny * (inside[1] - a[1]) + nz * (inside[2] - a[2]);
    const o = toward > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c];
    for (const p of o) pos.push(...p);
  }
  const g = new Geo(); g.setAttribute('position', new Attr(new Float32Array(pos), 3)); g.computeBoundingBox(); g.computeBoundingSphere();
  const m = new Basic({ color: 0x000000 }); m.fog = false; m.toneMapped = false;
  const liner = new Mesh(g, m); liner.name = 'gallery_shell_liner'; liner.castShadow = false; liner.receiveShadow = false;
  hall.updateWorldMatrix(true, false); const e = hall.matrixWorld.elements;
  hall.add(liner); window.__liner = liner;
  return { ok: true, tris: pos.length / 9, hallAt: [e[12], e[13], e[14]], hallParent: hall.parent?.name };
});
console.log('LINER made', JSON.stringify(made));
if (!made.ok) process.exit(1);
// one draw: how = {cam} | {still} | {} (draw again as it stands)
const shot = async (how, off, liner = true) => {
  const r = await page.evaluate(async ([h, off, liner]) => {
    window.__liner.visible = liner; window.__clipOff = off; window.__clips = 0; let r;
    if (h.still) r = await window.__DTE__.still(h.still); else { if (h.cam) window.__DTE__.setCamera(...h.cam); r = await window.__DTE__.draw(); }
    window.__clipOff = false; return { calls: r?.drawCalls, clips: window.__clips };
  }, [how, off, liner]);
  return { ...r, data: await pixels() };
};
const diff = (a, o) => { let px = 0, mx = 0; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) { const dd = Math.max(Math.abs(a[i] - o[i]), Math.abs(a[i + 1] - o[i + 1]), Math.abs(a[i + 2] - o[i + 2])); if (dd) { px++; if (dd > mx) mx = dd; } } return [px, mx]; };
let views = 0, differing = 0, worst = 0, clipViews = 0, mostClips = 0, linerViews = 0, linerPx = 0, linerWorst = 0; const bad = [];
const pair = async (tag, how) => {
  const a = await shot(how, false, true);
  const o = await shot(how.still ? {} : how, true, true);
  const h = await shot(how.still ? {} : how, true, false);
  const [px, mx] = diff(a.data, o.data); const [lp, lm] = diff(o.data, h.data);
  views++; if (px) { differing++; bad.push(`${tag} clip px ${px} max ${mx}`); } if (mx > worst) worst = mx; if (a.clips) clipViews++; if (a.clips > mostClips) mostClips = a.clips;
  if (lp) { linerViews++; linerPx += lp; if (lm > linerWorst) linerWorst = lm; bad.push(`${tag} LINER px ${lp} max ${lm}`); }
  console.log('SC4', tag, 'objects clipped', a.clips, 'calls', a.calls, o.calls, h.calls, 'CLIP on vs held off (liner in): px', px, 'max', mx, '| LINER in vs out (clip held off): px', lp, 'max', lm);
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
  await pair('rough lit still gallery.test', { still: 'gallery.test' });
  await pair('rough lit still gallery.look', { still: 'gallery.look' });
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await pair('rough lit near-door', { cam: ND });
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
} else {
  await page.evaluate(async () => { await window.__DTE__.setTier('film'); });
  console.log('SC4 film tier', T());
  await pair('film lit still gallery.test', { still: 'gallery.test' }); console.log(T());
  await pair('film lit still gallery.look', { still: 'gallery.look' });
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  await pair('film lit near-door', { cam: ND });
  await pair('film lit gallery-fwd', { cam: FWD });
  await pair('film lit gallery-back z-96.0', { cam: BACK });
  await pair('film lit hall-door-close', { cam: KEYV[4][1] });
  await pair('film lit obl_left', { cam: [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43] });
  await pair('film lit key-inside', { cam: KEYV[0][1] });
  await pair('film lit walk in_72.00', { cam: [[0, -1.85, -72.0], [0, -1.6, -64.3], 43] });
  await pair('film still scorpion.test', { still: 'scorpion.test' });
  await pair('film scorpion-state near-door', { cam: ND });
}
console.log('LINER_SUM views where the liner changes the picture', linerViews, 'px in all', linerPx, 'worst', linerWorst);
console.log('SC4_SUM', what, 'views', views, 'views with any differing px', differing, 'worst', worst, 'views where objects were clipped', clipViews, 'most objects clipped in a view', mostClips, T());
for (const l of bad) console.log('SC4_DIFF', l);
const cl = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', cl.length, JSON.stringify(cl).slice(0, 500));
await b.browser.close(); await server.close();
console.log('SC4_DONE', what);
