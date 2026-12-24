#!/usr/bin/env node
// Job 494xa (measure only): the walk in through Areas 1 to 5 by the repository's own three-way drive
// (tools/pillars-three-way-walk.mjs, unchanged; no seeding, no place(), no state patches), then the optional side
// trip into the Treasury (Area 4a) and back to the aisle, in one of the three play modes:
//   desktop     keys W / Shift and mouse drag on the live page
//   controller  iwer 2.9.2 Quest 3 controllers (left stick)
//   hand        iwer 2.9.2 Quest 3 tracked hands (arm swing)
// It exists because the whole-play drive (tools/emulator-full-playthrough-494tc.mjs) has no desktop mode and does
// not enter the Treasury. It changes nothing in the game. Run it through ./run-with-probe.mjs to get frame times.
// The route into the Treasury is the path of area 4a in world/layout.json.
// The software headset (iwer) is not a real Meta Quest 3.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer } from '../lib/emulator.mjs';
import { loadConfig } from '../lib/config.mjs';
import { launch } from '../lib/browser.mjs';
import { serveDist } from '../lib/serve.mjs';
import { runAreas1To5Xr, runAreas1To5Desktop, walkToXr } from '../pillars-three-way-walk.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2] || 'controller';
if (!['desktop', 'controller', 'hand'].includes(mode)) throw new Error(`mode must be desktop, controller or hand; got ${mode}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`494XA-TREASURY[${mode}] | ${a.join(' | ')}`);
const layout = JSON.parse(readFileSync(join(ROOT, 'world', 'layout.json'), 'utf8'));
const area4a = layout.areas.find((a) => String(a.id) === '4a');
const PATH_4A = area4a.path.map((p) => [p.p[0], p.p[2]]); // aisle, trough gap, door, chest, carved wall, door, aisle
const BACK_TO_AISLE = [[0, -51.5], PATH_4A[0]];
const DWELL_S = Number(process.env.DTE_TREASURY_DWELL_S || 8);

// --- desktop: the same turn-and-walk as tools/pillars-three-way-walk.mjs (its walkToDesktop is not exported) ---
async function turnToDesktop(page, targetYaw) {
  const s = await page.evaluate(() => window.__DTE__.state());
  let diff = targetYaw - s.walker.yaw;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const dx = -diff / 0.0025;
  if (Math.abs(dx) < 1) return;
  await page.evaluate((deltaX) => {
    const canvas = document.querySelector('canvas');
    canvas.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 160, clientY: 90 }));
    const steps = Math.max(1, Math.min(20, Math.ceil(Math.abs(deltaX) / 80)));
    for (let i = 0; i < steps; i++) window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: deltaX / steps, movementY: 0 }));
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
  }, dx);
  await sleep(60);
}
async function walkToDesktop(page, tx, tz, { run = true, stop = 0.45, maxMs = 45_000 } = {}) {
  const t0 = Date.now();
  let stuck = 0; let prevD = Infinity;
  if (run) await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  try {
    for (;;) {
      const p = await page.evaluate(() => { const s = window.__DTE__.state(); return { x: s.walker.x, z: s.walker.z, yaw: s.walker.yaw, areaId: s.areaId }; });
      const dx = tx - p.x; const dz = tz - p.z; const d = Math.hypot(dx, dz);
      if (d <= stop) return p;
      if (Math.abs(prevD - d) < 0.01) { stuck++; if (stuck >= 14) return p; } else stuck = 0;
      prevD = d;
      if (Date.now() - t0 > maxMs) return p;
      await turnToDesktop(page, Math.atan2(-dx, -dz));
      await sleep(120);
    }
  } finally {
    await page.keyboard.up('KeyW');
    if (run) await page.keyboard.up('ShiftLeft');
    await sleep(60);
  }
}

const result = { mode, areas1to5: null, treasury: [], ok: false };
const where = (page) => page.evaluate(() => { const s = window.__DTE__.state(); return { areaId: String(s.areaId), stateId: s.stateId, x: Math.round(s.walker.x * 100) / 100, z: Math.round(s.walker.z * 100) / 100, tick: s.tick }; });

if (mode === 'desktop') {
  const server = await serveDist();
  const b = await launch({ width: Number(process.env.DTE_W || 320), height: Number(process.env.DTE_H || 180) });
  try {
    await b.page.goto(`${server.url}?mode=live&tier=rough`);
    await b.page.evaluate(() => window.__DTE__.ready);
    const legs = await runAreas1To5Desktop(b.page, { checkRelease: true, log: (...a) => log(...a) });
    result.areas1to5 = { passedFarDoor: legs.farDoorOpened?.passedThroughOk ?? null, finalZ: legs.farDoorOpened?.finalZ ?? null };
    log('areas 1 to 5', JSON.stringify(result.areas1to5));
    for (const [x, z] of [...BACK_TO_AISLE, ...PATH_4A.slice(1, 4)]) { await walkToDesktop(b.page, x, z, { run: false, stop: 0.4 }); result.treasury.push(await where(b.page)); }
    // look round the room, a quarter turn at a time
    const t0 = Date.now(); let yaw = 0;
    while (Date.now() - t0 < DWELL_S * 1000) { yaw += Math.PI / 2; await turnToDesktop(b.page, yaw); await sleep(900); }
    const inRoom = await where(b.page);
    for (const [x, z] of PATH_4A.slice(4)) { await walkToDesktop(b.page, x, z, { run: false, stop: 0.4 }); result.treasury.push(await where(b.page)); }
    result.inRoom = inRoom; result.ok = inRoom.areaId === '4a';
    log('treasury', result.ok ? 'PASS' : 'STOP', JSON.stringify(inRoom));
  } finally {
    await b.browser.close();
    await server.close();
  }
} else {
  const config = loadConfig({ quiet: true });
  const e = await openEmulator({ tier: 'rough' });
  try {
    while (await e.page.evaluate(() => !!document.getElementById('loading'))) await sleep(400);
    await e.enter();
    const w = wearer(e, config);
    const legs = await runAreas1To5Xr(e, w, mode, { checkRelease: true, log: (...a) => log(...a) });
    result.areas1to5 = { passedFarDoor: legs.farDoorOpened?.passedThroughOk ?? null, finalZ: legs.farDoorOpened?.finalZ ?? null };
    log('areas 1 to 5', JSON.stringify(result.areas1to5));
    for (const [x, z] of [...BACK_TO_AISLE, ...PATH_4A.slice(1, 4)]) { await walkToXr(e, w, mode, x, z, { run: false, stop: 0.4, maxSteps: 160 }); result.treasury.push(await where(e.page)); }
    // look round the room: the head turns a full circle, 4 ticks to a frame
    const hz = config.clock.tickHz;
    for (let i = 0; i < DWELL_S * hz / 4; i++) { await w.setHead([0, 1.6, 0], (i / (DWELL_S * hz / 4)) * 2 * Math.PI, 0); await e.step(4, 4); }
    const inRoom = await where(e.page);
    for (const [x, z] of PATH_4A.slice(4)) { await walkToXr(e, w, mode, x, z, { run: false, stop: 0.4, maxSteps: 160 }); result.treasury.push(await where(e.page)); }
    result.inRoom = inRoom; result.ok = inRoom.areaId === '4a';
    log('treasury', result.ok ? 'PASS' : 'STOP', JSON.stringify(inRoom));
  } finally {
    await e.close();
  }
}
log('RESULT', JSON.stringify(result));
process.exitCode = result.ok ? 0 : 1;
