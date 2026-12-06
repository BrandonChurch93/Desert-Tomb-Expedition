// walk.mjs <dist name> <walk|run> <out name>: the page in live mode (?mode=live, rough tier), the walker driven from the
// camp's start by the browser's own keyboard (KeyW held; ShiftLeft held to run). The view is turned by mouse-move events
// given to the page's own handler while the mouse button is held on the picture. Places are read from __DTE__.state().
import { launch } from '../../../tools/lib/browser.mjs';
import { serveDist } from '../../../tools/lib/serve.mjs';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
const [distName, speed, outName] = process.argv.slice(2);
const W = 480, H = 270;
const dir = join(process.cwd(), 'out/work/front_r5', distName);
const server = await serveDist({ dir, ensureFresh: false, code: 'x' });
const b = await launch({ width: W, height: H });
const page = b.page;
await page.goto(`${server.url}?mode=live&tier=rough`);
await page.evaluate(() => window.__DTE__.ready);
const st = () => page.evaluate(() => { const s = window.__DTE__.state(); return { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw, tick: s.tick, area: s.areaId }; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const turnBy = (dyaw) => page.evaluate((dx) => window.dispatchEvent(new MouseEvent('mousemove', { movementX: dx, movementY: 0 })), -dyaw / 0.0025);
const B = [0, 22], DIR = [Math.sin(35 * Math.PI / 180), Math.cos(35 * Math.PI / 180)], NL = [-DIR[1], DIR[0]];
const P = (d, off = 0) => [B[0] + d * DIR[0] + off * NL[0], B[1] + d * DIR[1] + off * NL[1]];
const along = (p) => (p.x - B[0]) * DIR[0] + (p.z - B[1]) * DIR[1];
const side = (p) => (p.x - B[0]) * NL[0] + (p.z - B[1]) * NL[1]; // positive: toward the left bent face
const t0 = Date.now();
const track = [], segs = [];
await page.mouse.move(W / 2, H / 2); await page.mouse.down();
let s = await st();
const start = { ...s };
if (speed === 'run') await page.keyboard.down('ShiftLeft');
async function go(name, target, { reach = 0.25, press = false, maxTicks = 4000 } = {}) {
  const from = { ...s }; let best = Infinity, bestTick = s.tick, lastTick = -1, held = false, reached = false;
  const tick0 = s.tick;
  await page.keyboard.down('KeyW');
  for (;;) {
    s = await st();
    if (s.tick !== lastTick) {
      lastTick = s.tick;
      track.push([s.tick, +s.x.toFixed(4), +s.z.toFixed(4), +s.yaw.toFixed(4), name]);
      const dx = target[0] - s.x, dz = target[1] - s.z, dist = Math.hypot(dx, dz);
      if (dist < reach) { reached = true; break; }
      if (dist < best - 0.02) { best = dist; bestTick = s.tick; }
      if (s.tick - bestTick > 150) { held = true; break; }
      if (s.tick - tick0 > maxTicks) break;
      const want = Math.atan2(-dx, -dz);
      const d = Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw));
      if (Math.abs(d) > 0.002) await turnBy(d);
    }
    await sleep(40);
  }
  await page.keyboard.up('KeyW');
  await sleep(120); s = await st();
  const seg = { name, target, from: [from.x, from.z], end: [s.x, s.z], ticks: s.tick - tick0, reached, held, endAlongBentLegM: along(s), endSideOfBentLineM: side(s), area: s.area, wallSeconds: (Date.now() - t0) / 1000 };
  if (press) {
    seg.centreInsideDrawnLeftRockM = side(s) - 1.25; seg.centreInsideDrawnRightRockM = -side(s) - 1.25;
    await sleep(400); await page.screenshot({ path: join(process.cwd(), 'out/work/front_r5', `${outName}_${name}.png`) });
  }
  segs.push(seg); console.log(JSON.stringify(seg));
  return seg;
}
const mouth = P(8);
const out10 = [mouth[0] + 10 * 0.6378, mouth[1] + 10 * 0.7701];
await go('camp_1', [26.3, 53.0]);
await go('camp_2', [25.5, 50.0]);
await go('to_10m_outside_mouth', out10);
await go('in_mouth', mouth);
await go('in_bent_5m', P(5));
await go('press_left_face_at_5m', P(5, 4), { press: true, maxTicks: 600 });
await go('back_to_line_1', P(5), { maxTicks: 900 });
await go('press_right_face_at_5m', P(5, -4), { press: true, maxTicks: 600 });
await go('back_to_line_2', P(5), { maxTicks: 900 });
await go('in_bent_2m', P(2));
await go('in_bend', [0, 22]);
await go('in_straight_z16', [0, 16]);
await go('in_court_mouth_z12', [0, 12]);
await go('back_bend', [0, 22]);
await go('back_bent_4m', P(4));
await go('back_mouth', mouth);
await go('back_10m_outside_mouth', out10);
if (speed === 'run') await page.keyboard.up('ShiftLeft');
// on the bent leg's centre-line legs: how far the body's edge stayed from each drawn bent face
const line = track.filter((t) => /^(in_mouth|in_bent_5m|in_bent_2m|in_bend|back_bent_4m|back_mouth)$/.test(t[4]));
let minEdgeToFace = Infinity;
for (const t of line) { const p = { x: t[1], z: t[2] }; const a = along(p); if (a > 0.5 && a < 7.9) minEdgeToFace = Math.min(minEdgeToFace, 1.25 - Math.abs(side(p)) - 0.2); }
const rec = { dist: distName, speed, page: `${W}x${H}`, tier: 'rough', mode: 'live', start, segments: segs, bodyEdgeNearestDrawnBentFaceOnCentreLineM: minEdgeToFace, ticks: s.tick, wallSeconds: (Date.now() - t0) / 1000, track };
writeFileSync(join(process.cwd(), 'out/work/front_r5', `${outName}.json`), JSON.stringify(rec));
console.log('done', outName, s.tick, 'ticks', rec.wallSeconds, 's');
await b.browser.close(); await server.close();
