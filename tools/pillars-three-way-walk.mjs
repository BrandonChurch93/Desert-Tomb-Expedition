/**
 * Unseeded three-mode walk driver for Areas 1 to 5:
 *   Dig Camp (Area 1) -> Tomb Front door seal (Area 2) -> Entry Ramp (Area 3)
 *   -> Hall of Pillars (Area 4: oil troughs + fire spread, 4 mirrors + sun seal,
 *      far door shut-and-solid while bridge_keyroom loads, then open) -> Area 5.
 *
 * Supports three live inputs with zero seeding (no place(), no mech(), no state patches):
 *   - desktop:    ?mode=live keyboard (WASD / Shift / E) + mouse drag via bindDesktopControls
 *   - controller: iwer 2.9.2 Quest 3 controllers (left stick + squeeze / trigger)
 *   - hand:       iwer 2.9.2 Quest 3 tracked hands (arm-swing locomotion + pinch)
 *
 * Reusable by whole-game drivers (e.g. Joiner job 494tc) via exported leg functions:
 *   WAYPOINTS_AREAS_1_TO_5, walkToXr, runCampAndTombDoorXr, runRampAndPillarsXr,
 *   runAreas1To5Xr, runAreas1To5Desktop.
 *
 * CLI usage:
 *   node tools/pillars-three-way-walk.mjs --mode=desktop
 *   node tools/pillars-three-way-walk.mjs --mode=controller
 *   node tools/pillars-three-way-walk.mjs --mode=hand [--no-release]
 *
 * Software headset (iwer 2.9.2) is not a real Meta Quest 3 headset.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';
import { launch } from './lib/browser.mjs';
import { serveDist } from './lib/serve.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const f3 = (n) => Number(n).toFixed(3);
const defaultLog = (...args) => process.stderr.write(`${args.join(' ')}\n`);

/**
 * Canonical Area 1-5 coordinates derived from world/layout.json and src/world/pillars/spec.ts.
 * Bridge hold intercepts only bridge_keyroom/keyroom.glb so pillars_treasury can still load
 * its shared sandstone/flame textures without stalling.
 */
export const WAYPOINTS_AREAS_1_TO_5 = Object.freeze({
  bridgeHoldRouteGlob: '**/assets/bridge_keyroom/keyroom.glb',
  campCrate: [22.65, 54.1],
  campLampStandDesktop: [[23.8, 53.8], [24.36, 52.85]],
  campLampStandXr: [24.36, 52.75],
  campLampFlame: [24.36, -0.25, 52.154],
  canyonToTombDoor: [
    [22.6, 53.2],
    [21.5, 51.0],
    [4.589, 28.553],
    [0.0, 22.0],
    [0.0, 10.0],
    [0.0, 7.0],
  ],
  tombDoorStand: [0.25, 1.3],
  tombDoorSealLook: [0.0, 0.9, 0.32],
  tombDoorSealHand: [0.0, 0.9, 0.5],
  rampEntry: [0.0, -3.0],
  rampDescent: [
    [-1.0, -10.0],
    [-1.2, -20.0],
    [-1.2, -26.0],
    [-1.9, -29.6],
  ],
  oilTroughStand: [-1.9, -29.6],
  oilTroughTouch: [-2.25, -2.75, -29.6],
  mirrors: [
    [2.0, -2.05, -32.337],
    [-1.867, -2.07, -37.996],
    [2.0, -2.09, -38.382],
    [2.0, -2.14, -44.993],
  ],
  farDoorApproach: [0.0, -51.5],
  farDoorPast: [0.0, -54.5],
  farDoorZ: -53.0,
});

export async function waitDeferredXr(e, id, zHint, { timeoutMs = 480_000, log = defaultLog } = {}) {
  const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
  const t0 = Date.now();
  let iter = 0;
  for (;;) {
    if (zHint !== undefined && iter % 10 === 0) await call('ensureDeferredForZ', zHint);
    const groups = await call('deferredLoadStatus');
    const g = groups.find((x) => x.id === id);
    if (!g || g.ready) {
      log('DEFERRED_READY', id, `in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return Date.now() - t0;
    }
    if (iter % 25 === 0) {
      log(
        'DEFERRED_WAIT',
        id,
        `${((Date.now() - t0) / 1000).toFixed(0)}s`,
        groups.map((x) => `${x.id}:${x.triggered ? 'T' : '-'}${x.ready ? 'R' : '-'}`).join(' '),
      );
    }
    await e.step(0);
    iter++;
    if (Date.now() - t0 > timeoutMs) throw new Error(`${id} timeout`);
    await sleep(20);
  }
}

export async function reachXr(e, w, side, point) {
  const r = await e.report();
  await w.lookAt(point);
  const dy = point[1] - r.walker.y;
  await w.setHead([0, dy < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}

/**
 * Walks the XR wearer to (tx, tz) using controller left stick or tracked-hand arm swing.
 * Tracked-hand mode uses 6-tick frames (0.10 s < HAND_SWING_HOLD_S 0.12 s) with 0.11 m
 * swing amplitude (2.2 m/s) so arm-swing stays in continuous run without resetting hold ticks.
 */
export async function walkToXr(e, w, mode, tx, tz, { run = true, stop = 0.55, maxSteps = 220 } = {}) {
  let phase = 1;
  let stuck = 0;
  let prevD = Infinity;
  await w.setHead([0, 1.6, 0]);
  const r0 = await e.report();
  const rigYaw = r0.rig.yaw;
  const amp = run ? 0.11 : 0.05;
  const stepTicks = mode === 'hand' ? 6 : 12;
  const pose = () => e.page.evaluate(() => {
    const s = window.__DTE__.state();
    return { x: s.walker.x, y: s.walker.y, z: s.walker.z, tick: s.tick, areaId: s.areaId };
  });
  let p = await pose();
  for (let i = 0; i < maxSteps; i++) {
    const dx = tx - p.x;
    const dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    if (d <= stop) break;
    if (Math.abs(prevD - d) < 0.005 && i > 4) {
      stuck++;
      if (stuck >= 6) break;
    } else {
      stuck = 0;
    }
    prevD = d;
    const worldYaw = Math.atan2(-dx, -dz);
    const headYaw = worldYaw - rigYaw;
    const fx = -Math.sin(headYaw);
    const fz = -Math.cos(headYaw);
    const rx = Math.cos(headYaw);
    const rz = -Math.sin(headYaw);
    const sy = Math.sin(headYaw / 2);
    const cy = Math.cos(headYaw / 2);
    w.head = { p: w.head.p, yaw: headYaw, pitch: 0 };
    if (mode === 'controller') {
      await e.set({
        head: { p: w.head.p, q: [0, sy, 0, cy] },
        left: { p: [w.head.p[0] - 0.28 * rx, 1.15, w.head.p[2] - 0.28 * rz], stick: [0, -1], click: run },
        right: { p: [w.head.p[0] + 0.28 * rx, 1.15, w.head.p[2] + 0.28 * rz] },
      });
    } else {
      const la = amp * phase;
      const ra = -amp * phase;
      await e.set({
        head: { p: w.head.p, q: [0, sy, 0, cy] },
        left: { p: [w.head.p[0] - 0.28 * rx + la * fx, 1.15, w.head.p[2] - 0.28 * rz + la * fz] },
        right: { p: [w.head.p[0] + 0.28 * rx + ra * fx, 1.15, w.head.p[2] + 0.28 * rz + ra * fz] },
      });
      phase = -phase;
    }
    await e.step(stepTicks, stepTicks);
    p = await pose();
  }
  if (mode === 'controller') {
    await e.set({ left: { stick: [0, 0], click: false } });
    await e.step(1);
  }
  return p;
}

/**
 * Leg 1 (Areas 1-2, XR): cold start in Dig Camp -> take torch, disc, prybar -> light torch
 * at camp lamp -> walk open canyon path to Tomb Front -> brush seal & turn sun disc ->
 * wait for Tomb Door open + ramp_corridors & pillars_treasury ready.
 */
export async function runCampAndTombDoorXr(e, w, mode, { log = defaultLog } = {}) {
  const fullState = () => e.page.evaluate(() => window.__DTE__.state());
  await w.setHead([0, 1.6, 0], 0);
  await e.step(1);
  await w.setMode(mode, {});

  await walkToXr(e, w, mode, WAYPOINTS_AREAS_1_TO_5.campCrate[0], WAYPOINTS_AREAS_1_TO_5.campCrate[1], {
    run: false, stop: 0.45, maxSteps: 60,
  });
  let r = await e.report();
  await reachXr(e, w, 'left', r.tools.torch.position);
  await w.grip('left', 1);

  r = await e.report();
  await reachXr(e, w, 'right', r.tools.disc.position);
  await w.grip('right', 1);
  let s = await fullState();
  await reachXr(e, w, 'right', [s.walker.x, s.walker.y + 0.9, s.walker.z]);
  await w.grip('right', 0);

  r = await e.report();
  await reachXr(e, w, 'right', r.tools.prybar.position);
  await w.grip('right', 1);
  s = await fullState();
  await reachXr(e, w, 'right', [s.walker.x, s.walker.y + 0.9, s.walker.z]);
  await w.grip('right', 0);

  await walkToXr(e, w, mode, WAYPOINTS_AREAS_1_TO_5.campLampStandXr[0], WAYPOINTS_AREAS_1_TO_5.campLampStandXr[1], {
    run: false, stop: 0.45, maxSteps: 60,
  });
  await reachXr(e, w, 'left', WAYPOINTS_AREAS_1_TO_5.campLampFlame);
  await e.step(4, 1);
  await w.setHead([0, 1.6, 0]);
  s = await fullState();
  const campLit = {
    mode,
    torchLit: s.tools.inventory.torch.lit,
    discLoc: s.tools.inventory.disc.location,
    prybarLoc: s.tools.inventory.prybar.location,
    brushLoc: s.tools.inventory.brush.location,
    tick: s.tick,
  };
  log('CAMP_LIT', JSON.stringify(campLit));

  for (const [wx, wz] of WAYPOINTS_AREAS_1_TO_5.canyonToTombDoor) {
    await walkToXr(e, w, mode, wx, wz, { run: true, stop: 0.45, maxSteps: 360 });
  }
  await walkToXr(e, w, mode, WAYPOINTS_AREAS_1_TO_5.tombDoorStand[0], WAYPOINTS_AREAS_1_TO_5.tombDoorStand[1], {
    run: false, stop: 0.08, maxSteps: 200,
  });
  await w.lookAt(WAYPOINTS_AREAS_1_TO_5.tombDoorSealLook);
  await w.hand('right', WAYPOINTS_AREAS_1_TO_5.tombDoorSealHand);
  await e.step(1);
  for (let tries = 0; tries < 3; tries++) {
    s = await fullState();
    if (s.mechanisms.doorSunDiscTurned) break;
    if (mode === 'controller') {
      await w.use('right');
    } else {
      await w.grip('right', 1);
      await w.grip('right', 0);
    }
  }
  for (let i = 0; i < 40; i++) {
    s = await fullState();
    if (s.mechanisms.tombDoorOpenProgress >= 0.9) break;
    await e.step(8, 8);
  }
  const tombDoor = {
    mode,
    pos: [s.walker.x, s.walker.y, s.walker.z].map(f3),
    openProg: +f3(s.mechanisms.tombDoorOpenProgress),
    brushed: s.mechanisms.doorSealBrushed,
    discFitted: s.mechanisms.doorSunDiscFitted,
    discTurned: s.mechanisms.doorSunDiscTurned,
    tick: s.tick,
  };
  log('TOMB_DOOR', JSON.stringify(tombDoor));
  await waitDeferredXr(e, 'ramp_corridors', -3, { log });
  await waitDeferredXr(e, 'pillars_treasury', -3, { log });

  return { campLit, tombDoor };
}

/**
 * Leg 2 (Areas 3-5, XR): enter Entry Ramp -> descend into Hall of Pillars -> light oil troughs
 * & wait for fire spread -> align all 4 mirrors & sun seal -> optionally verify far door
 * shut-and-solid while bridge_keyroom loads -> release bridge_keyroom & walk into Area 5.
 */
export async function runRampAndPillarsXr(
  e,
  w,
  mode,
  { releaseBridgeKeyroom = null, checkRelease = true, log = defaultLog } = {},
) {
  const fullState = () => e.page.evaluate(() => window.__DTE__.state());
  const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);

  await walkToXr(e, w, mode, WAYPOINTS_AREAS_1_TO_5.rampEntry[0], WAYPOINTS_AREAS_1_TO_5.rampEntry[1], {
    run: true, stop: 0.6, maxSteps: 80,
  });
  let s = await fullState();
  const rampStart = {
    mode,
    seeded: false,
    areaId: s.areaId,
    pos: [s.walker.x, s.walker.y, s.walker.z].map(f3),
    tick: s.tick,
  };
  log('RAMP_START', JSON.stringify(rampStart));

  for (const [wx, wz] of WAYPOINTS_AREAS_1_TO_5.rampDescent) {
    await walkToXr(e, w, mode, wx, wz, { run: true, stop: 0.6, maxSteps: 140 });
  }
  s = await fullState();

  const oilStartTick = s.tick;
  await reachXr(e, w, 'left', WAYPOINTS_AREAS_1_TO_5.oilTroughTouch);
  await e.step(4, 1);
  await w.setHead([0, 1.6, 0]);
  s = await fullState();
  const oilLit = s.mechanisms.pillarsOilLit;
  const fireProgAfterTouch = s.mechanisms.pillarsOilFireProgress;
  for (let i = 0; i < 60; i++) {
    s = await fullState();
    if (s.mechanisms.pillarsOilFireProgress >= 1.0) break;
    await e.step(8, 8);
  }
  const oilTroughs = {
    mode,
    seeded: false,
    oilLit,
    fireProgAfterTouch: +f3(fireProgAfterTouch),
    fireProgEnd: +f3(s.mechanisms.pillarsOilFireProgress),
    spreadSeconds: +((s.tick - oilStartTick) / 60).toFixed(2),
    tick: s.tick,
  };
  log('OIL_TROUGHS', JSON.stringify(oilTroughs));

  const mirrorStartTick = s.tick;
  let turns = 0;
  for (const [mx, my, mz] of WAYPOINTS_AREAS_1_TO_5.mirrors) {
    const sx = mx > 0 ? mx - 1.0 : mx + 1.0;
    await walkToXr(e, w, mode, sx, mz, { run: true, stop: 0.55, maxSteps: 100 });
    await w.lookAt([mx, my, mz]);
    await w.hand('right', [mx, my, mz]);
    await e.step(1);
    if (mode === 'controller') {
      await w.use('right');
    } else {
      await w.grip('right', 1);
      await w.grip('right', 0);
    }
    turns++;
  }
  s = await fullState();
  const mirrorsSeal = {
    mode,
    seeded: false,
    turns,
    mirrorsAligned: s.mechanisms.mirrorsAligned,
    sunBeamHitsSeal: s.mechanisms.sunBeamHitsSeal,
    seconds: +((s.tick - mirrorStartTick) / 60).toFixed(2),
    tick: s.tick,
  };
  log('MIRRORS_SEAL', JSON.stringify(mirrorsSeal));

  for (let i = 0; i < 35; i++) {
    s = await fullState();
    if (s.mechanisms.pillarsFarDoorOpenProgress >= 1.0) break;
    await e.step(8, 8);
  }
  const groupsWhileHeld = await call('deferredLoadStatus');
  const bkHeld = groupsWhileHeld.find((g) => g.id === 'bridge_keyroom');
  await walkToXr(e, w, mode, WAYPOINTS_AREAS_1_TO_5.farDoorApproach[0], WAYPOINTS_AREAS_1_TO_5.farDoorApproach[1], {
    run: true, stop: 0.5, maxSteps: 80,
  });
  const pushWhileLoading = await walkToXr(
    e, w, mode, WAYPOINTS_AREAS_1_TO_5.farDoorPast[0], WAYPOINTS_AREAS_1_TO_5.farDoorPast[1],
    { run: true, stop: 0.4, maxSteps: 40 },
  );
  s = await fullState();
  const farDoorHeld = {
    mode,
    seeded: false,
    bridgeKeyroomReady: bkHeld?.ready,
    mechOpenProgress: +f3(s.mechanisms.pillarsFarDoorOpenProgress),
    blockedZ: +f3(pushWhileLoading.z),
    shutAndSolidOk:
      bkHeld?.ready === false &&
      pushWhileLoading.z > WAYPOINTS_AREAS_1_TO_5.farDoorZ &&
      s.mechanisms.pillarsFarDoorOpenProgress >= 0.99,
    tick: s.tick,
  };
  log('FAR_DOOR_HELD', JSON.stringify(farDoorHeld));

  let farDoorOpened = null;
  if (checkRelease) {
    if (typeof releaseBridgeKeyroom === 'function') await releaseBridgeKeyroom();
    await waitDeferredXr(e, 'bridge_keyroom', -50, { log });
    await e.step(4, 4);
    const afterOpen = await walkToXr(
      e, w, mode, WAYPOINTS_AREAS_1_TO_5.farDoorPast[0], WAYPOINTS_AREAS_1_TO_5.farDoorPast[1],
      { run: true, stop: 0.5, maxSteps: 60 },
    );
    s = await fullState();
    farDoorOpened = {
      mode,
      seeded: false,
      passedThroughOk: afterOpen.z <= -53.5,
      finalZ: +f3(afterOpen.z),
      areaId: s.areaId,
      tick: s.tick,
    };
    log('FAR_DOOR_OPENED', JSON.stringify(farDoorOpened));
  }

  return { rampStart, oilTroughs, mirrorsSeal, farDoorHeld, farDoorOpened };
}

/** Composes Leg 1 (Areas 1-2) and Leg 2 (Areas 3-5) for reuse by whole-game XR drivers. */
export async function runAreas1To5Xr(e, w, mode, opts = {}) {
  const leg1 = await runCampAndTombDoorXr(e, w, mode, opts);
  const leg2 = await runRampAndPillarsXr(e, w, mode, opts);
  return { ...leg1, ...leg2 };
}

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
    const stepX = deltaX / steps;
    for (let i = 0; i < steps; i++) {
      window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: stepX, movementY: 0 }));
    }
    window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
  }, dx);
  await sleep(60);
}

async function walkToDesktop(page, tx, tz, { run = true, stop = 0.45, maxMs = 45_000 } = {}) {
  const t0 = Date.now();
  let stuck = 0;
  let prevD = Infinity;
  if (run) await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  try {
    for (;;) {
      const p = await page.evaluate(() => {
        const s = window.__DTE__.state();
        return { x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw, tick: s.tick, areaId: s.areaId };
      });
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      if (d <= stop) return p;
      if (Math.abs(prevD - d) < 0.01) {
        stuck++;
        if (stuck >= 14) return p;
      } else {
        stuck = 0;
      }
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

async function waitDeferredDesktop(page, id, zHint, { timeoutMs = 300_000, log = defaultLog } = {}) {
  const t0 = Date.now();
  let iter = 0;
  for (;;) {
    if (zHint !== undefined && iter % 5 === 0) {
      await page.evaluate((z) => window.__DTE__.ensureDeferredForZ(z), zHint);
    }
    const groups = await page.evaluate(() => window.__DTE__.deferredLoadStatus());
    const g = groups.find((x) => x.id === id);
    if (!g || g.ready) {
      log('DEFERRED_READY', id, `in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
      return Date.now() - t0;
    }
    iter++;
    if (Date.now() - t0 > timeoutMs) throw new Error(`${id} timeout`);
    await sleep(250);
  }
}

/**
 * Unseeded desktop (?mode=live) walk for Areas 1-5 using keyboard WASD/Shift/E + mouse drag.
 */
export async function runAreas1To5Desktop(
  page,
  { releaseBridgeKeyroom = null, checkRelease = true, log = defaultLog } = {},
) {
  const fullState = () => page.evaluate(() => window.__DTE__.state());
  await sleep(1000);

  await walkToDesktop(page, WAYPOINTS_AREAS_1_TO_5.campCrate[0], WAYPOINTS_AREAS_1_TO_5.campCrate[1], {
    run: false, stop: 0.45,
  });
  for (let i = 0; i < 15; i++) {
    const s = await fullState();
    const inv = s.tools.inventory;
    if (inv.torch.location !== 'camp_crate' && inv.disc.location !== 'camp_crate' && inv.prybar.location !== 'camp_crate') break;
    await page.keyboard.press('KeyE');
    await sleep(300);
  }
  for (const [wx, wz] of WAYPOINTS_AREAS_1_TO_5.campLampStandDesktop) {
    await walkToDesktop(page, wx, wz, { run: false, stop: 0.35 });
  }
  await turnToDesktop(page, 0);
  for (let i = 0; i < 10; i++) {
    const s = await fullState();
    if (s.tools.inventory.torch.lit) break;
    await page.keyboard.press('KeyE');
    await sleep(300);
  }
  let s = await fullState();
  const campLit = {
    mode: 'desktop',
    torchLit: s.tools.inventory.torch.lit,
    discLoc: s.tools.inventory.disc.location,
    prybarLoc: s.tools.inventory.prybar.location,
    brushLoc: s.tools.inventory.brush.location,
    tick: s.tick,
  };
  log('CAMP_LIT', JSON.stringify(campLit));

  for (const [wx, wz] of WAYPOINTS_AREAS_1_TO_5.canyonToTombDoor) {
    await walkToDesktop(page, wx, wz, { run: true, stop: 0.55 });
  }
  await walkToDesktop(page, WAYPOINTS_AREAS_1_TO_5.tombDoorStand[0], WAYPOINTS_AREAS_1_TO_5.tombDoorStand[1], {
    run: false, stop: 0.15,
  });
  await turnToDesktop(page, 0);
  for (let i = 0; i < 5; i++) {
    s = await fullState();
    if (s.mechanisms.doorSunDiscTurned) break;
    await page.keyboard.press('KeyE');
    await sleep(250);
  }
  const tDoor0 = Date.now();
  while (Date.now() - tDoor0 < 30_000) {
    s = await fullState();
    if (s.mechanisms.tombDoorOpenProgress >= 0.9) break;
    await sleep(250);
  }
  const tombDoor = {
    mode: 'desktop',
    openProg: +f3(s.mechanisms.tombDoorOpenProgress),
    brushed: s.mechanisms.doorSealBrushed,
    discFitted: s.mechanisms.doorSunDiscFitted,
    discTurned: s.mechanisms.doorSunDiscTurned,
    tick: s.tick,
  };
  log('TOMB_DOOR', JSON.stringify(tombDoor));
  await waitDeferredDesktop(page, 'ramp_corridors', -3, { log });
  await waitDeferredDesktop(page, 'pillars_treasury', -3, { log });

  await walkToDesktop(page, WAYPOINTS_AREAS_1_TO_5.rampEntry[0], WAYPOINTS_AREAS_1_TO_5.rampEntry[1], {
    run: true, stop: 0.6,
  });
  s = await fullState();
  const rampStart = {
    mode: 'desktop',
    seeded: false,
    areaId: s.areaId,
    pos: [s.walker.x, s.walker.y, s.walker.z].map(f3),
    tick: s.tick,
  };
  log('RAMP_START', JSON.stringify(rampStart));

  for (const [wx, wz] of WAYPOINTS_AREAS_1_TO_5.rampDescent) {
    await walkToDesktop(page, wx, wz, { run: true, stop: 0.6 });
  }
  s = await fullState();
  const oilStartTick = s.tick;
  await turnToDesktop(
    page,
    Math.atan2(-(WAYPOINTS_AREAS_1_TO_5.oilTroughTouch[0] - s.walker.x), -(WAYPOINTS_AREAS_1_TO_5.oilTroughTouch[2] - s.walker.z)),
  );
  for (let i = 0; i < 4; i++) {
    s = await fullState();
    if (s.mechanisms.pillarsOilLit) break;
    await page.keyboard.press('KeyE');
    await sleep(200);
  }
  s = await fullState();
  const oilLit = s.mechanisms.pillarsOilLit;
  const fireProgAfterTouch = s.mechanisms.pillarsOilFireProgress;
  const tFire0 = Date.now();
  while (Date.now() - tFire0 < 60_000) {
    s = await fullState();
    if (s.mechanisms.pillarsOilFireProgress >= 1.0) break;
    await sleep(250);
  }
  const oilTroughs = {
    mode: 'desktop',
    seeded: false,
    oilLit,
    fireProgAfterTouch: +f3(fireProgAfterTouch),
    fireProgEnd: +f3(s.mechanisms.pillarsOilFireProgress),
    spreadSeconds: +((s.tick - oilStartTick) / 60).toFixed(2),
    tick: s.tick,
  };
  log('OIL_TROUGHS', JSON.stringify(oilTroughs));

  const mirrorStartTick = s.tick;
  let turns = 0;
  for (const [mx, , mz] of WAYPOINTS_AREAS_1_TO_5.mirrors) {
    const sx = mx > 0 ? mx - 1.0 : mx + 1.0;
    await walkToDesktop(page, sx, mz, { run: true, stop: 0.55 });
    s = await fullState();
    await turnToDesktop(page, Math.atan2(-(mx - s.walker.x), -(mz - s.walker.z)));
    await page.keyboard.press('KeyE');
    await sleep(200);
    turns++;
  }
  s = await fullState();
  const mirrorsSeal = {
    mode: 'desktop',
    seeded: false,
    turns,
    mirrorsAligned: s.mechanisms.mirrorsAligned,
    sunBeamHitsSeal: s.mechanisms.sunBeamHitsSeal,
    seconds: +((s.tick - mirrorStartTick) / 60).toFixed(2),
    tick: s.tick,
  };
  log('MIRRORS_SEAL', JSON.stringify(mirrorsSeal));

  const tFar0 = Date.now();
  while (Date.now() - tFar0 < 40_000) {
    s = await fullState();
    if (s.mechanisms.pillarsFarDoorOpenProgress >= 1.0) break;
    await sleep(250);
  }
  const groupsWhileHeld = await page.evaluate(() => window.__DTE__.deferredLoadStatus());
  const bkHeld = groupsWhileHeld.find((g) => g.id === 'bridge_keyroom');
  await walkToDesktop(page, WAYPOINTS_AREAS_1_TO_5.farDoorApproach[0], WAYPOINTS_AREAS_1_TO_5.farDoorApproach[1], {
    run: true, stop: 0.5,
  });
  const pushWhileLoading = await walkToDesktop(
    page, WAYPOINTS_AREAS_1_TO_5.farDoorPast[0], WAYPOINTS_AREAS_1_TO_5.farDoorPast[1],
    { run: true, stop: 0.4, maxMs: 12_000 },
  );
  s = await fullState();
  const farDoorHeld = {
    mode: 'desktop',
    seeded: false,
    bridgeKeyroomReady: bkHeld?.ready,
    mechOpenProgress: +f3(s.mechanisms.pillarsFarDoorOpenProgress),
    blockedZ: +f3(pushWhileLoading.z),
    shutAndSolidOk:
      bkHeld?.ready === false &&
      pushWhileLoading.z > WAYPOINTS_AREAS_1_TO_5.farDoorZ &&
      s.mechanisms.pillarsFarDoorOpenProgress >= 0.99,
    tick: s.tick,
  };
  log('FAR_DOOR_HELD', JSON.stringify(farDoorHeld));

  let farDoorOpened = null;
  if (checkRelease) {
    if (typeof releaseBridgeKeyroom === 'function') await releaseBridgeKeyroom();
    await waitDeferredDesktop(page, 'bridge_keyroom', -50, { log });
    await sleep(400);
    const afterOpen = await walkToDesktop(
      page, WAYPOINTS_AREAS_1_TO_5.farDoorPast[0], WAYPOINTS_AREAS_1_TO_5.farDoorPast[1],
      { run: true, stop: 0.5, maxMs: 15_000 },
    );
    s = await fullState();
    farDoorOpened = {
      mode: 'desktop',
      seeded: false,
      passedThroughOk: afterOpen.z <= -53.5,
      finalZ: +f3(afterOpen.z),
      areaId: s.areaId,
      tick: s.tick,
    };
    log('FAR_DOOR_OPENED', JSON.stringify(farDoorOpened));
  }

  return { campLit, tombDoor, rampStart, oilTroughs, mirrorsSeal, farDoorHeld, farDoorOpened };
}

async function runCli() {
  const args = process.argv.slice(2);
  const eqArg = args.find((a) => a.startsWith('--mode='));
  const sepIdx = args.indexOf('--mode');
  const mode = eqArg
    ? eqArg.slice('--mode='.length)
    : (sepIdx >= 0 && args[sepIdx + 1] ? args[sepIdx + 1] : (process.env.XR_MODE || 'controller'));
  const checkRelease = !args.includes('--no-release');
  if (!['desktop', 'controller', 'hand'].includes(mode)) {
    throw new Error(`Unsupported --mode=${mode}; expected desktop, controller, or hand`);
  }

  const heldRoutes = [];
  let bridgeHeld = true;
  const releaseBridgeKeyroom = async () => {
    bridgeHeld = false;
    while (heldRoutes.length) {
      const rt = heldRoutes.shift();
      await rt.continue().catch(() => {});
    }
  };

  if (mode === 'desktop') {
    const server = await serveDist();
    const b = await launch({ width: 320, height: 180 });
    try {
      await b.page.route(WAYPOINTS_AREAS_1_TO_5.bridgeHoldRouteGlob, (route) => {
        if (bridgeHeld) heldRoutes.push(route);
        else route.continue();
      });
      await b.page.goto(`${server.url}?mode=live&tier=rough`);
      await b.page.evaluate(() => window.__DTE__.ready);
      await runAreas1To5Desktop(b.page, { releaseBridgeKeyroom, checkRelease });
    } finally {
      bridgeHeld = false;
      while (heldRoutes.length) await heldRoutes.shift().abort().catch(() => {});
      await b.browser.close();
      await server.close();
    }
    return;
  }

  const config = loadConfig({ quiet: true });
  const e = await openEmulator({
    tier: 'rough',
    width: 320,
    height: 180,
    onPage: (page) => {
      page.route(WAYPOINTS_AREAS_1_TO_5.bridgeHoldRouteGlob, (route) => {
        if (bridgeHeld) heldRoutes.push(route);
        else route.continue();
      });
    },
  });
  try {
    await e.enter();
    const w = wearer(e, config);
    await runAreas1To5Xr(e, w, mode, { releaseBridgeKeyroom, checkRelease });
  } finally {
    bridgeHeld = false;
    while (heldRoutes.length) await heldRoutes.shift().abort().catch(() => {});
    await e.close();
  }
}

const isDirectEntry =
  Boolean(process.argv[1]) &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);
if (isDirectEntry) {
  await runCli();
}
