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

import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('/dev/shm/q3/pic', { recursive: true });
const tier = process.argv[3] ?? 'rough';
if (tier === 'film') await page.evaluate(async () => { await window.__DTE__.setTier('film'); });
// stills taken afresh (the room's mirror read is retaken) with the liner hidden, hidden again, and shown
for (const v of (tier === 'film' ? ['gallery.test', 'gallery.look'] : ['gallery.test', 'gallery.look', 'keyroom.test', 'burial.test', 'scorpion.test', 'bridge.test', 'scorpion.fit'])) {
  const h1 = await shot({ still: v }, true), h2 = await shot({ still: v }, true), s = await shot({ still: v }, false);
  const dn = diff(h1, h2), ds = diff(s, h2);
  let bg = 0, big = 0, mx = 0; for (const i of ds) { if (rgb(h2, i) === BG) bg++; else big++; mx = Math.max(mx, Math.abs(s[i] - h2[i]), Math.abs(s[i + 1] - h2[i + 1]), Math.abs(s[i + 2] - h2[i + 2])); }
  console.log('STILL', tier, v, 'hidden vs hidden again px', dn.length, '| shown vs hidden px', ds.length, 'of which background dot before', bg, 'other', big, 'worst', mx, T());
}
if (tier === 'rough') {
  await page.evaluate(async () => { await window.__DTE__.still('gallery.test'); });
  for (const [nm, cam] of [['key-inside', [[0.25, -1.85, -66.9], [-0.05, -2.35, -70.3], 55]], ['bridge-mid', [[0, -1.85, -58.0], [0, -1.8, -70.3], 43]], ['hall-door-jamb', [[-0.8, -1.85, -71.3], [0.5, -2.4, -70.2], 55]], ['ceiling_crack', [[0, -1.85, -88.0], [0, 3.0, -84.0], 70]], ['gallery-back', [[0, -1.85, -96.0], [0, -1.6, -72.0], 43]], ['near-door', [[0, -1.85, -78.0], [0, -1.6, -70.3], 43]]]) {
    const s = await shot({ cam }, false), h = await shot({}, true); const at = diff(s, h);
    let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (const i of at) { const x = (i / 4) % 1280, y = Math.floor(i / 4 / 1280); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    writeFileSync(`/dev/shm/q3/pic/${nm}_shown.rgba`, s); writeFileSync(`/dev/shm/q3/pic/${nm}_hidden.rgba`, h);
    console.log('PIC', nm, 'changed px', at.length, 'box x', x0, x1, 'rows', y0, y1, T());
  }
}
await b.browser.close(); await server.close();
console.log('SEALSTILL_DONE', T());
