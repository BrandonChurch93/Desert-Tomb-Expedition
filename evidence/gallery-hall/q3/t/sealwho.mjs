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


for (const v of ['gallery.test', 'scorpion.test']) {
  const r = await page.evaluate(async (v) => {
    const seen = {}; const l = window.__liner;
    l.onBeforeRender = (renderer, scene, cam) => { const t = renderer.getRenderTarget(); const k = `${cam.type} fov ${cam.fov} aspect ${cam.aspect} parent ${cam.parent?.type ?? '-'} ${cam.parent?.name ?? ''} target ${t ? `${t.width}x${t.height}${t.isWebGLCubeRenderTarget ? ' cube' : ''}` : 'screen'} at ${cam.getWorldPosition(cam.position.clone()).toArray().map((x) => x.toFixed(2)).join(',')}`; seen[k] = (seen[k] ?? 0) + 1; };
    await window.__DTE__.still(v); l.onBeforeRender = () => {}; return seen;
  }, v);
  console.log('DRAWN', v, JSON.stringify(r, null, 1));
}
await b.browser.close(); await server.close();
