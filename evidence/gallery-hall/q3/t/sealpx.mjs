// sealpx.mjs <dist_w5>: READ ONLY. One page of the liner build. Where the liner changes a pixel, which face of the liner
// the line of sight meets and where; what showed there before; whether the liner changes the picture through the
// room's mirror read (stills taken with the liner hidden and shown); names of a few objects by pixel.
import { execSync } from 'node:child_process';
import * as THREE from 'three';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running'); process.exit(2); }
const [d] = process.argv.slice(2);
const T = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Boise' });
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
await page.evaluate(async () => { window.__DTE__.setFormat(1280, 720); await window.__DTE__.setTier('rough'); await window.__DTE__.still('gallery.test'); });
const info = await page.evaluate(() => {
  window.__liner = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'gallery_shell_liner') window.__liner = o; });
  const l = window.__liner; if (!l) return null;
  const chain = []; for (let p = l; p; p = p.parent) chain.unshift(p.name || p.type);
  return { keys: Object.keys(window.__DTE__), chain: chain.join(' > '), castShadow: l.castShadow, receiveShadow: l.receiveShadow, layers: l.layers.mask, renderOrder: l.renderOrder, mat: l.material.type, color: l.material.color.getHexString(), side: l.material.side, fog: l.material.fog, toneMapped: l.material.toneMapped, transparent: l.material.transparent, depthWrite: l.material.depthWrite, tris: l.geometry.attributes.position.count / 3, pos: Array.from(l.geometry.attributes.position.array), mw: Array.from(l.matrixWorld.elements) };
});
if (!info) { console.log('no liner'); process.exit(1); }
console.log('API', info.keys.join(' '));
console.log('LINER', info.chain, JSON.stringify({ ...info, pos: undefined, keys: undefined, chain: undefined, mw: undefined }), 'world matrix is identity', info.mw.every((v, i) => Math.abs(v - (i % 5 === 0 ? 1 : 0)) < 1e-9), T());
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(info.pos), 3));
const linerNode = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.FrontSide })); linerNode.updateMatrixWorld(true);
const QUAD = ['west x-4.5', 'east x+4.5', 'floor y-3.6', 'lid y+3.1', 'south plate west', 'south plate east', 'lintel strip', 'sill strip'];
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; parts.push(Buffer.from(r.base64, 'base64')); from += chunk; }
  return Buffer.concat(parts);
};
const shot = async (how, hidden) => { await page.evaluate(async ([h, hidden]) => { window.__liner.visible = !hidden; if (h.still) await window.__DTE__.still(h.still); else { if (h.cam) window.__DTE__.setCamera(...h.cam); await window.__DTE__.draw(); } window.__liner.visible = true; }, [how, hidden]); return pixels(); };
const diff = (a, o) => { const at = []; if (!a.equals(o)) for (let i = 0; i < a.length; i += 4) if (a[i] !== o[i] || a[i + 1] !== o[i + 1] || a[i + 2] !== o[i + 2]) at.push(i); return at; };
const BG = '223,198,147';
const rgb = (buf, i) => `${buf[i]},${buf[i + 1]},${buf[i + 2]}`;

// 1. through the mirror read: stills taken afresh with the liner hidden (twice) and shown
for (const v of ['gallery.test', 'gallery.look']) {
  const h1 = await shot({ still: v }, true), h2 = await shot({ still: v }, true), s = await shot({ still: v }, false);
  const dn = diff(h1, h2), ds = diff(s, h2);
  let bg = 0, big = 0; for (const i of ds) { if (rgb(h2, i) === BG) bg++; else big++; }
  console.log('STILL', v, 'hidden vs hidden again px', dn.length, '| shown vs hidden px', ds.length, 'of which background dot before', bg, 'other', big, T());
}
await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });

// 2. where the changed pixels lie
const ND = [[0, -1.85, -78.0], [0, -1.6, -70.3], 43], FWD = [[0, -1.85, -73.0], [0, -1.6, -92.0], 43], BACK = [[0, -1.85, -96.0], [0, -1.6, -72.0], 43];
const VIEWS = [
  ['near-door', ND], ['gallery-fwd', FWD], ['gallery-back', BACK],
  ['walk in_76.50', [[0, -1.85, -76.5], [0, -1.6, -68.8], 43]], ['walk in_75.50', [[0, -1.85, -75.5], [0, -1.6, -67.8], 43]], ['walk in_74.00', [[0, -1.85, -74.0], [0, -1.6, -66.3], 43]], ['walk in_73.00', [[0, -1.85, -73.0], [0, -1.6, -65.3], 43]], ['walk in_72.50', [[0, -1.85, -72.5], [0, -1.6, -64.8], 43]],
  ['walk out_70.00', [[0, -1.85, -70.0], [0, -1.6, -77.7], 43]], ['walk out_73.00', [[0, -1.85, -73.0], [0, -1.6, -80.7], 43]],
  ['obl_left', [[-3.5, -1.85, -71.5], [0.5, -2.5, -70.2], 43]], ['graze_wall', [[-4.3, -1.85, -70.9], [4.0, -1.5, -70.4], 43]], ['jamb_close', [[-0.3, -1.85, -71.0], [0.5, -2.2, -70.2], 43]],
  ['low_floor', [[0.2, -3.3, -74.0], [0, -2.6, -70.3], 43]], ['high_up', [[-1.0, 1.5, -80.0], [0, -2.0, -70.3], 43]],
  ['corner_up_e', [[-2.5, -1.85, -74.0], [4.3, 2.9, -70.3], 60]], ['corner_down_w', [[2.5, -1.85, -74.0], [-4.3, -3.5, -70.3], 60]],
  ['ceiling_south', [[0, -1.85, -80.0], [0, 3.0, -72.0], 70]], ['ceiling_crack', [[0, -1.85, -88.0], [0, 3.0, -84.0], 70]],
  ['west-aisle south_96', [[-3.6, -1.85, -96.0], [0, -2.2, -70.3], 43]], ['west-aisle south_76', [[-3.6, -1.85, -76.0], [0, -2.2, -70.3], 43]], ['east-aisle south_80', [[3.6, -1.85, -80.0], [0, -2.2, -70.3], 43]], ['east-aisle south_72', [[3.6, -1.85, -72.0], [0, -2.2, -70.3], 43]],
  ['key-inside (slab open)', [[0.25, -1.85, -66.9], [-0.05, -2.35, -70.3], 55]], ['key-far (bridge side, slab open)', [[0, -1.85, -62.5], [0, -1.8, -70.3], 43]], ['key-threshold', [[0, -1.85, -70.0], [0, -1.7, -78.0], 43]], ['hall-door-jamb', [[-0.8, -1.85, -71.3], [0.5, -2.4, -70.2], 55]],
  ['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['bridge-far', [[0.5, -1.85, -54.5], [0, -1.8, -70.3], 30]],
  ['burial-side-107', [[0, -1.85, -107.0], [0, -1.6, -99.0], 43]], ['burial-side-110', [[0.6, -1.85, -110.0], [-0.3, -1.6, -100.0], 43]], ['burial-back-wall', [[0, -1.85, -112.0], [0, -1.0, -100.0], 60]],
];
const ray = new THREE.Raycaster();
const others = {};
for (const [nm, cam] of VIEWS) {
  const s = await shot({ cam }, false), h = await shot({}, true);
  const at = diff(s, h);
  const c = new THREE.PerspectiveCamera(cam[2], 1280 / 720, 0.05, 500); c.position.set(...cam[0]); c.lookAt(...cam[1]); c.updateMatrixWorld(true); c.updateProjectionMatrix();
  const by = {}; let noHit = 0, bg = 0; const before = {}, after = {};
  for (const i of at) {
    const x = (i / 4) % 1280, row = Math.floor(i / 4 / 1280);
    ray.setFromCamera(new THREE.Vector2((x + 0.5) / 640 - 1, 1 - (row + 0.5) / 360), c);
    const hit = ray.intersectObject(linerNode, false)[0];
    const bv = rgb(h, i), av = rgb(s, i); after[av] = (after[av] ?? 0) + 1;
    if (bv === BG) bg++; else { before[bv] = (before[bv] ?? 0) + 1; (others[nm] ??= []).push({ i, x, row, bv, av }); }
    if (!hit) { noHit++; continue; }
    const q = QUAD[Math.floor(hit.faceIndex / 2)]; const e = (by[q] ??= { n: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, ax: {} });
    e.n++; const p = hit.point; e.x0 = Math.min(e.x0, p.x); e.x1 = Math.max(e.x1, p.x); e.y0 = Math.min(e.y0, p.y); e.y1 = Math.max(e.y1, p.y); e.z0 = Math.min(e.z0, p.z); e.z1 = Math.max(e.z1, p.z);
    // where the same line of sight crosses the hall's own sheets: the ceiling's height (y 3.0), the side walls' top (y 2.0) and the south wall's back (z -70.02)
    const o = ray.ray.origin, dd = ray.ray.direction; if (dd.y > 1e-6) { const t = (3.0 - o.y) / dd.y; const k = (Math.abs(o.x + t * dd.x)).toFixed(1); e.ax[k] = (e.ax[k] ?? 0) + 1; }
  }
  const parts = Object.entries(by).map(([q, e]) => `${q}: ${e.n} px, met at x ${e.x0.toFixed(2)}..${e.x1.toFixed(2)} y ${e.y0.toFixed(2)}..${e.y1.toFixed(2)} z ${e.z0.toFixed(2)}..${e.z1.toFixed(2)}${Object.keys(e.ax).length ? ' |x| where the sight line passes ceiling height y 3.0: ' + JSON.stringify(e.ax) : ''}`);
  console.log('WHERE', nm, 'changed px', at.length, 'background dot before', bg, 'other before', at.length - bg, JSON.stringify(before).slice(0, 300), 'after', JSON.stringify(after).slice(0, 120), 'sight line meets no liner face', noHit, '\n   ', parts.join('\n    '), T());
}

// 3. names by pixel: hide objects by halves until the one whose hiding changes the pixel is left
const who = async (cam, idx, linerHidden, rounds) => page.evaluate(async ([cam, idx, linerHidden, rounds]) => {
  const all = []; for (const s of window.__scenes) s.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isSprite || o.isLine) || o === window.__liner) return; let shown = true; for (let p = o; p; p = p.parent) shown = shown && p.visible; if (shown) all.push(o); });
  window.__liner.visible = !linerHidden;
  const px = async (hide) => { for (const o of hide) o.visible = false; window.__DTE__.setCamera(...cam); await window.__DTE__.draw(); for (const o of hide) o.visible = true; const r = window.__DTE__.pixels(idx, 4); const bin = atob(r.base64); return [0, 1, 2].map((k) => bin.charCodeAt(k)).join(','); };
  const found = [], out = [];
  for (let r = 0; r < rounds; r++) {
    const base = await px(found); let cand = all.filter((o) => !found.includes(o));
    if ((await px([...found, ...cand])) === base) { out.push({ rgb: base, name: '(nothing more: hiding every other object leaves it)' }); break; }
    while (cand.length > 1) { const half = cand.slice(0, cand.length >> 1); cand = (await px([...found, ...half])) !== base ? half : cand.slice(cand.length >> 1); }
    const o = cand[0]; const chain = []; for (let p = o; p; p = p.parent) chain.unshift(p.name || p.type); const m = Array.isArray(o.material) ? o.material[0] : o.material;
    out.push({ rgb: base, name: o.name, chain: chain.slice(-4).join(' > '), unit: o.userData?.unit, part: o.userData?.part ?? o.userData?.role, mat: `${m?.type} ${m?.name ?? ''}`, transparent: m?.transparent, tris: o.geometry ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count ?? 0) / 3 : 0 }); found.push(o);
  }
  window.__liner.visible = true; return out;
}, [cam, idx, linerHidden, rounds]);
const camOf = Object.fromEntries(VIEWS);
let named = 0;
for (const [nm, list] of Object.entries(others)) {
  if (named >= 14) break;
  for (const p of list.slice(0, 2)) { const r = await who(camOf[nm], p.i, true, 2); named++; console.log('BEHIND', nm, 'px', p.x, p.row, 'without liner', p.bv, 'with', p.av, JSON.stringify(r).slice(0, 700), T()); }
}
for (const [x, row] of [[12, 688], [1265, 688], [4, 700], [20, 680]]) { const r = await who(ND, (row * 1280 + x) * 4, false, 2); console.log('CORNER near-door px', x, row, JSON.stringify(r).slice(0, 700), T()); }
for (const [x, row] of [[840, 240], [834, 236], [846, 244], [840, 232], [840, 248]]) { const r = await who(BACK, (row * 1280 + x) * 4, false, 1); console.log('LILAC gallery-back px', x, row, JSON.stringify(r).slice(0, 500), T()); }

// 4. other rooms' stills, liner shown and hidden
for (const v of ['bridge.test', 'corridors.gallery', 'corridors.pillars', 'burial.walker', 'burial.test', 'hands.test', 'msg-dark']) {
  try { const s = await shot({ still: v }, false), h = await shot({}, true); const at = diff(s, h); let bg = 0; for (const i of at) if (rgb(h, i) === BG) bg++; console.log('ROOM still', v, 'changed px', at.length, 'background dot before', bg, 'other', at.length - bg, T()); } catch (e) { console.log('ROOM still', v, 'not drawn:', String(e).slice(0, 120)); }
}
await b.browser.close(); await server.close();
console.log('SEALPX_DONE', T());
