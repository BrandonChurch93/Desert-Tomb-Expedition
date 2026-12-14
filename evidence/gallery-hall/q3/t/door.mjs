// door.mjs <outdir> [aba]: ONE capture page of dist/ as built (rough, blockout, 1280x720). Proof pictures of the Key Room's far
// door from inside the Key Room and from the hall, with the door slab open, half and shut, and (with "aba") the frame time of
// the walking views with the hall's near end wall hidden / shown / hidden in ONE page (15 draws each, three rounds).
// The scene is reached through three.js's own devtools event (the page's code is not changed): the capture tool only reads
// the scene, and for the door's states moves the DRAWN slab mesh (keyroom_door_exit) by hand; no game state is touched.
// ONE browser job at a time: refuses to start when a Chromium is already running. Unmarked PNGs.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { launch } from '../../../../tools/lib/browser.mjs';
import { serveDist } from './serve_shm.mjs';   // option C: the site is served from memory
import { writePng } from '../../../../tools/lib/session.mjs';
let n = '0'; try { n = execSync('pgrep -fc "[c]hrom"', { encoding: 'utf8' }).trim(); } catch (e) { n = String(e.stdout ?? '0').trim() || '0'; }
if (n !== '0') { console.log('REFUSED: a Chromium is running (pgrep -fc chrom =', n, ')'); process.exit(2); }
const [dir, aba = ''] = process.argv.slice(2);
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
const pixels = async () => {
  const chunk = 6 * 1024 * 1024; let from = 0; const parts = []; let length = Infinity, w = 0, h = 0;
  while (from < length) { const r = await page.evaluate(([f, c]) => window.__DTE__.pixels(f, c), [from, chunk]); length = r.length; w = r.width; h = r.height; parts.push(Buffer.from(r.base64, 'base64')); from = r.to; }
  return { width: w, height: h, data: Buffer.concat(parts) };
};
const rec = (o) => appendFileSync(`${dir}/door-records.jsonl`, JSON.stringify(o) + '\n');

// first draw so the scene stands as drawn
await page.evaluate(() => { window.__DTE__.setCamera([0, -1.85, -78.0], [0, -1.6, -70.3], 43); return window.__DTE__.draw(); });

// what the scene holds (read only)
const probe = await page.evaluate(() => {
  const find = (name) => { const out = []; for (const s of window.__scenes) s.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const shown = (o) => { let v = true; for (let p = o; p; p = p.parent) v = v && p.visible; return v; };
  const box = (o) => {
    if (!o.geometry) return null; o.updateWorldMatrix(true, false); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); return [bb.min.toArray().map((v) => +v.toFixed(3)), bb.max.toArray().map((v) => +v.toFixed(3))];
  };
  const tell = (name) => find(name).map((o) => ({ name, type: o.type, visible: o.visible, shownWithParents: shown(o), inScene: (() => { let p = o; while (p.parent) p = p.parent; return p.isScene === true; })(), box: box(o), side: o.material && !Array.isArray(o.material) ? o.material.side : null, mat: o.material && !Array.isArray(o.material) ? { name: o.material.name, type: o.material.type, depthTest: o.material.depthTest, depthWrite: o.material.depthWrite, transparent: o.material.transparent, polygonOffset: o.material.polygonOffset, metalness: o.material.metalness, envMapIntensity: o.material.envMapIntensity } : null, renderOrder: o.renderOrder, layers: o.layers.mask, count: o.count ?? null, parent: o.parent ? o.parent.name : null, position: o.position.toArray().map((v) => +v.toFixed(3)) }));
  return {
    scenes: window.__scenes.length,
    names: ['keyroom_walls_sandstone', 'keyroom_door_exit', 'keyroom_door_entry', 'bk_keyroom_shell', 'bk_keyroom_doorframes', 'arch_end_wall_south', 'arch_end_wall'].map((nm) => ({ nm, found: tell(nm) })),
  };
});
writeFileSync(`${dir}/door-probe.json`, JSON.stringify(probe, null, 1));
console.log('PROBE', JSON.stringify(probe).slice(0, 3000));

// the door's states: the slab's centre height (keyroom/spec.ts KEYROOM_DOORS.exit: open -0.5, shut -2.5)
const STATES = [['open', -0.5], ['half', -1.5], ['shut', -2.5]];
const VIEWS = [
  { name: 'key-inside', cam: [[0.25, -1.85, -66.9], [-0.05, -2.35, -70.3], 55] },         // standing in the Key Room, looking out through its far door
  { name: 'key-inside-jamb', cam: [[-0.38, -1.85, -69.25], [0.62, -2.3, -70.25], 55] },   // close and slanted: the door's right jamb from inside
  { name: 'hall-door-close', cam: [[0.5, -1.85, -73.0], [-0.6, -1.9, -70.3], 43] },       // the hall's side, close (= walk-door-close-rough)
  { name: 'hall-door-jamb', cam: [[-0.8, -1.85, -71.3], [0.5, -2.4, -70.2], 55] },        // the hall's side, slanted into the right jamb
];
for (const [state, y] of STATES) {
  const ok = await page.evaluate((yy) => {
    let d = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'keyroom_door_exit') d = o; });
    if (!d) return false;
    d.matrixAutoUpdate = true; d.position.y = yy; d.updateMatrix(); d.matrixAutoUpdate = false; d.matrixWorldNeedsUpdate = true;   // holds whatever the page's own sync then writes to .position
    return true;
  }, y);
  for (const v of VIEWS) {
    const r = await page.evaluate(([c]) => { window.__DTE__.setCamera(...c); return window.__DTE__.draw(); }, [v.cam]);
    const where = await page.evaluate(() => { let d = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'keyroom_door_exit') d = o; }); return d ? [d.matrixWorld.elements[13], d.matrixWorld.elements[14]] : null; });
    const png = writePng(`${dir}/${v.name}-${state}.png`, await pixels());
    rec({ view: v.name, state, slabSet: ok, slabCentreYZDrawn: where, drawCalls: r?.drawCalls, trianglesASample: r?.trianglesASample, pixelsSha256: png.pixelsSha256 });
    console.log(v.name, state, 'slab y,z drawn', JSON.stringify(where), String(png.pixelsSha256).slice(0, 12), 'calls', r?.drawCalls, 'tris', r?.trianglesASample);
  }
}
// the slab back as the page keeps it
await page.evaluate(() => { for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'keyroom_door_exit') { o.matrixAutoUpdate = true; o.position.y = -0.5; } }); });

// frame time: 15 draws a round, in the page
const timed = (cam, hide) => page.evaluate(async ([c, h]) => {
  let w = null; for (const s of window.__scenes) s.traverse((o) => { if (o.name === 'arch_end_wall_south') w = o; });
  if (w) w.visible = !h;
  window.__DTE__.setCamera(...c); let r = await window.__DTE__.draw(); const out = [];
  for (let i = 0; i < 15; i++) { const a = performance.now(); r = await window.__DTE__.draw(); out.push(performance.now() - a); }
  if (w) w.visible = true;
  const srt = [...out].sort((x, y) => x - y);
  return { wall: w ? (h ? 'hidden' : 'shown') : 'absent', median: srt[7], min: srt[0], max: srt[14], drawCalls: r.drawCalls, drawCallsASample: r.drawCallsASample, trianglesASample: r.trianglesASample };
}, [cam, hide]);
const WALK = [
  { name: 'walk-back-near', cam: [[0, -1.85, -78.0], [0, -1.6, -70.3], 43] },
  { name: 'walk-back-mid', cam: [[0.6, -1.85, -88.0], [-0.3, -1.7, -72.0], 43] },
  { name: 'gallery-back', cam: [[0, -1.85, -96.0], [0, -1.6, -72.0], 43] },
];
const order = aba === 'aba' ? [true, false, true, false, true] : aba === 'pics' ? [] : [false, false, false];   // 'pics': pictures only
for (const v of WALK) {
  for (const hide of order) {
    const t = await timed(v.cam, hide);
    rec({ timing: v.name, ...t });
    console.log('TIME', v.name, t.wall, 'median', t.median.toFixed(1), 'min', t.min.toFixed(1), 'max', t.max.toFixed(1), 'calls', t.drawCalls, 'calls a sample', t.drawCallsASample, 'tris a sample', t.trianglesASample);
  }
}
const bad = (b.consoleLines ?? []).filter((l) => /error|fail/i.test(String(l))).slice(0, 6).map((l) => String(l).slice(0, 200));
console.log('console lines of concern', bad.length, JSON.stringify(bad).slice(0, 600));
await b.browser.close(); await server.close();
console.log('DOOR_DONE', dir);
