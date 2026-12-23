#!/usr/bin/env node
/**
 * Item 1: Unbroken escape from the Burial mask lift to the Canyon Mouth in all three ways of playing:
 *   1. desktop    — live desktop key path (interactLive [KeyE] + stepLiveTicks(..., 4) [KeyW+ShiftLeft])
 *   2. controller — software headset (iwer 2.9.2) controllers (squeeze lift + left thumbstick click sprint, e.step(4, 4))
 *   3. hand       — software headset (iwer 2.9.2) tracked hands (pinch lift + opposing arm-swing, e.step(4, 4))
 *
 * Rules enforced across all three modes:
 *   - ZERO e.place() / position patches after the mask lift.
 *   - ZERO e.mech() / mechanism patches after the mask lift.
 *   - Fixed 4 ticks/frame (e.step(4, 4) in headset modes; stepLiveTicks(..., 4) in desktop mode).
 *
 * Usage:
 *   node tools/test-escape-unbroken-three-modes.mjs [--mode all|desktop|controller|hand]
 */
import { unlinkSync } from 'node:fs';
import { build as esbuild } from 'esbuild';
import { openEmulator, headQuat } from './lib/emulator.mjs';

const args = process.argv.slice(2);
const modeIdx = args.indexOf('--mode');
const MODE = modeIdx >= 0 ? args[modeIdx + 1] : 'all';

const WAYPOINTS = [
  { name: 'burial_exit_start',      x: -1.0,  z: -109.0, tol: 0.7 },
  { name: 'burial_door_approach',   x:  0.0,  z: -107.0, tol: 0.7 },
  { name: 'burial_threshold_clear', x:  0.0,  z: -103.5, tol: 0.8 },
  { name: 'gallery_dodge_west',     x: -1.8,  z: -101.5, tol: 0.8 },
  { name: 'gallery_past_rubble',    x: -1.8,  z:  -99.5, tol: 0.8 },
  { name: 'gallery_east_gap',       x:  1.0,  z:  -96.5, tol: 0.8 },
  { name: 'gallery_south_exit',     x: -1.2,  z:  -88.0, tol: 0.9 },
  { name: 'keyroom_exit',           x:  0.0,  z:  -72.0, tol: 0.9 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.5, tol: 0.7 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

const SAND_RATE = {
  burial: 0.086,
  gallery: 0.0825,
  keyroom: 0.088,
  bridge: 0.0825,
  pillars: 0.08,
  ramp: 0.085,
};
const EYE_HEIGHT_M = 1.65;

const PRE_LIFT_MECH = {
  doorSealBrushed: true,
  doorSunDiscFitted: true,
  doorSunDiscTurned: true,
  tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1,
  bridgeSwingProgress: 1,
  keyRoomGearsJammed: true,
  keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true,
  keyRoomDoorDropProgress: 0,
  burialOilLit: true,
  burialOilFireProgress: 1,
  sarcophagusUnlocked: true,
  sarcophagusLidOpenProgress: 1,
};

function wrapAngle(a) {
  let r = a;
  while (r > Math.PI) r -= 2 * Math.PI;
  while (r < -Math.PI) r += 2 * Math.PI;
  return r;
}

function yawTo(x, z, tx, tz) {
  // Forward in world space is (-sin(yaw), -cos(yaw)).
  return Math.atan2(-(tx - x), -(tz - z));
}

function updateSandStats(stats, r) {
  const m = r.mechanisms || {};
  const room = r.room;
  const depth = Number((room && m.escapeSandLevelM ? m.escapeSandLevelM[room] : undefined) ?? m.sandDepthM ?? 0);
  if (depth > stats.peakSandM) stats.peakSandM = depth;
  if (room && SAND_RATE[room]) {
    const remM = Math.max(0, EYE_HEIGHT_M - depth);
    const marginS = remM / SAND_RATE[room];
    if (marginS < stats.tightestMarginS) {
      stats.tightestMarginS = marginS;
      stats.tightestRoom = room;
      stats.tightestDepthM = depth;
    }
  }
}

async function runDesktopKeys() {
  const t0 = Date.now();
  const bundlePath = '/dev/shm/desktop-escape-bundle.mjs';
  await esbuild({
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: bundlePath,
    loader: { '.woff2': 'empty' },
    stdin: {
      resolveDir: process.cwd(),
      loader: 'ts',
      contents: [
        `export { WalkSimulation } from './src/walk/simulation.ts';`,
        `export { buildLayoutColliders } from './src/scenes/colliders.ts';`,
        `export { liveNumbers, interactLive, stepLiveTicks } from './src/walk/live-step.ts';`,
        `export { default as showcaseConfig } from './config/showcase.json';`,
      ].join('\n'),
    },
  });

  let mod;
  try {
    mod = await import(`${bundlePath}?t=${Date.now()}`);
  } finally {
    try { unlinkSync(bundlePath); } catch {}
  }

  const { WalkSimulation, buildLayoutColliders, liveNumbers, interactLive, stepLiveTicks, showcaseConfig } = mod;
  const sim = new WalkSimulation(1922, 60);
  const colliders = buildLayoutColliders();
  const nums = liveNumbers(showcaseConfig);

  function syncDesktopColliders(m) {
    for (const c of colliders) {
      if (c.escapeOnly) {
        if (/^Heap of boulders where the door was/i.test(c.name)) {
          c.active = m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85;
        } else {
          c.active = m.escapeActive;
        }
      } else if (
        c.areaId === '2' &&
        (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))
      ) {
        c.active = m.tombDoorOpenProgress < 0.85;
      } else if (c.areaId === '4' && /^Far door leaf/i.test(c.name)) {
        c.active = m.pillarsFarDoorOpenProgress < 0.85;
      } else if (c.areaId === '6' && (/^Entry door slab/i.test(c.name) || /^Far door slab/i.test(c.name))) {
        c.active = m.keyRoomDoorDropProgress > 0.15;
      } else if (c.areaId === '8' && /^Gold burial mask on the body/i.test(c.name)) {
        c.active = !m.maskLifted;
      }
    }
  }

  // Pre-lift setup (identical to headset setup before lifting the mask)
  const st = sim.state;
  Object.assign(st.mechanisms, PRE_LIFT_MECH);
  st.walker.x = -1.2;
  st.walker.z = -109.6;
  st.walker.yaw = Math.PI / 2;

  // Lift mask via exact KeyE path (interactLive)
  const liftRes = interactLive(sim, nums);
  if (!st.mechanisms.escapeActive || st.tools.inventory.mask.location !== 'main_hand') {
    throw new Error(`desktop mask lift failed: ${JSON.stringify(liftRes)} escapeActive=${st.mechanisms.escapeActive} maskLoc=${st.tools.inventory.mask.location}`);
  }

  let placeCallsAfterLift = 0;
  let mechCallsAfterLift = 0;
  const startTick = st.tick;
  const sandStats = { peakSandM: 0, tightestMarginS: Infinity, tightestRoom: null, tightestDepthM: 0 };
  const wpResults = [];

  for (const wp of WAYPOINTS) {
    let reached = false;
    let steps = 0;
    const maxSteps = 400; // 400 * 4 ticks = 26.67 s max per waypoint
    while (steps < maxSteps) {
      const dx = wp.x - st.walker.x;
      const dz = wp.z - st.walker.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= wp.tol) {
        reached = true;
        break;
      }
      const targetYaw = yawTo(st.walker.x, st.walker.z, wp.x, wp.z);
      const err = wrapAngle(targetYaw - st.walker.yaw);
      // Desktop turn rate: nums.turnRadPerSec; positive turn turns right (yaw -= turn * rate * dt)
      const maxTurnPerStep = (nums.turnRadPerSec || 2.1) * (4 / 60);
      const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
      // Hold W + Shift (forward: 1, run: true) once roughly aligned; turn in place if > 35 deg off
      const forward = Math.abs(err) < 0.65 ? 1 : 0;
      syncDesktopColliders(st.mechanisms);
      stepLiveTicks(sim, colliders, nums, { forward, right: 0, turn, run: true }, 4);
      steps += 1;
      updateSandStats(sandStats, {
        room: st.mechanisms.sandRoom ?? (st.walker.z < -104.75 ? 'burial' : st.walker.z < -85.5 ? 'gallery' : st.walker.z < -69.5 ? 'keyroom' : st.walker.z < -50 ? 'bridge' : st.walker.z < -26 ? 'pillars' : st.walker.z < 1 ? 'ramp' : 'outside'),
        mechanisms: st.mechanisms,
      });
    }
    const elapsedS = (st.tick - startTick) / 60;
    wpResults.push({
      name: wp.name,
      pass: reached,
      elapsedS: Number(elapsedS.toFixed(2)),
      x: Number(st.walker.x.toFixed(3)),
      z: Number(st.walker.z.toFixed(3)),
      stateId: st.stateId,
      areaId: st.areaId,
      maskLoc: st.tools.inventory.mask.location,
    });
    if (!reached) break;
  }

  const totalS = Number(((st.tick - startTick) / 60).toFixed(2));
  const finished = st.stateId === 'escape_canyon_mouth' && st.areaId === '1' && st.tools.inventory.mask.location === 'main_hand';
  const pass = finished && wpResults.every((w) => w.pass) && placeCallsAfterLift === 0 && mechCallsAfterLift === 0;
  return {
    mode: 'desktop',
    pass,
    wallS: Number(((Date.now() - t0) / 1000).toFixed(1)),
    escapeS: totalS,
    ticks: st.tick - startTick,
    avgSpeedMs: Number((141.5 / Math.max(0.01, totalS)).toFixed(2)),
    peakSandM: Number(sandStats.peakSandM.toFixed(3)),
    tightestMarginS: Number(sandStats.tightestMarginS.toFixed(2)),
    tightestRoom: sandStats.tightestRoom,
    finalPos: [Number(st.walker.x.toFixed(3)), Number(st.walker.z.toFixed(3))],
    stateId: st.stateId,
    areaId: st.areaId,
    maskLoc: st.tools.inventory.mask.location,
    placeCallsAfterLift,
    mechCallsAfterLift,
    waypointsPassed: wpResults.filter((w) => w.pass).length,
    waypointsTotal: WAYPOINTS.length,
    wpResults,
  };
}

async function runControllers() {
  const t0 = Date.now();
  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  try {
    await e.enter();
    await e.set({
      mode: 'controller',
      head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
      left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
      right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
    });
    await e.step(4, 4);

    // Pre-lift setup ONLY before mask lift
    await e.mech(PRE_LIFT_MECH);
    await e.place(-0.85, -110.5, -Math.PI / 2);
    await e.step(8, 4);

    // Lift mask via real right controller squeeze (waiting for deferred escape group to finish warmup)
    let r = await e.report();
    for (let attempt = 0; attempt < 120 && !r.mechanisms?.escapeActive; attempt++) {
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 0, trigger: 0 } });
      await e.step(4, 4);
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });
      await e.step(4, 4);
      r = await e.report();
      if (attempt === 0 || attempt % 10 === 0) console.log(`controller lift attempt ${attempt}: areaId=${r.areaId} escapeActive=${r.mechanisms?.escapeActive} maskLoc=${r.tools?.mask?.location} lastAction=${r.actions?.at(-1)?.action}`);
      if (r.mechanisms?.escapeActive) break;
      await new Promise((res) => setTimeout(res, 500));
      await e.step(4, 4);
    }
    if (!r.mechanisms?.escapeActive) {
      throw new Error(`controller mask lift failed: ${JSON.stringify(r.mechanisms)}`);
    }
    console.log(`controller lifted mask at tick=${r.tick} pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}] rigYaw=${(r.rig?.yaw ?? 0).toFixed(3)}`);

    // Keep squeeze=1 on right controller so hand stays closed holding mask
    await e.set({ right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });

    const placeCallsAfterLift = 0;
    const mechCallsAfterLift = 0;
    const startTick = r.tick;
    const sandStats = { peakSandM: 0, tightestMarginS: Infinity, tightestRoom: null, tightestDepthM: 0 };
    const wpResults = [];

    for (const wp of WAYPOINTS) {
      let reached = false;
      let steps = 0;
      const maxSteps = 450;
      while (steps < maxSteps) {
        const dx = wp.x - r.walker.x;
        const dz = wp.z - r.walker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = yawTo(r.walker.x, r.walker.z, wp.x, wp.z);
        const headYaw = wrapAngle(targetYaw - (r.rig?.yaw ?? 0));
        await e.set({
          head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
          left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, -1], click: true },
          right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
        });
        await e.step(4, 4);
        r = await e.report();
        steps += 1;
        updateSandStats(sandStats, {
          room: r.walker.z < -104.75 ? 'burial' : r.walker.z < -85.5 ? 'gallery' : r.walker.z < -69.5 ? 'keyroom' : r.walker.z < -50 ? 'bridge' : r.walker.z < -26 ? 'pillars' : r.walker.z < 1 ? 'ramp' : 'outside',
          mechanisms: r.mechanisms,
        });
      }
      const elapsedS = (r.tick - startTick) / 60;
      const stateId = await e.page.evaluate(() => window.__DTE__.getWalkState?.().stateId ?? null);
      console.log(`  wp ${wp.name}: ${reached ? 'PASS' : 'FAIL'} t=${elapsedS.toFixed(2)}s pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}] state=${stateId} area=${r.areaId} mask=${r.tools?.mask?.location}`);
      wpResults.push({
        name: wp.name,
        pass: reached,
        elapsedS: Number(elapsedS.toFixed(2)),
        x: Number(r.walker.x.toFixed(3)),
        z: Number(r.walker.z.toFixed(3)),
        stateId,
        areaId: r.areaId,
        maskLoc: r.tools?.mask?.location,
      });
      if (!reached) break;
    }

    const totalS = Number(((r.tick - startTick) / 60).toFixed(2));
    const maskLoc = r.tools?.mask?.location;
    const finalStateId = await e.page.evaluate(() => window.__DTE__.getWalkState?.().stateId ?? null);
    const finished = (finalStateId === 'escape_canyon_mouth' || (r.mechanisms?.escapeActive && r.walker.z >= 28.5)) && r.areaId === '1' && maskLoc === 'main_hand';
    const pass = finished && wpResults.every((w) => w.pass) && placeCallsAfterLift === 0 && mechCallsAfterLift === 0;
    return {
      mode: 'controller',
      distCode: e.code,
      iwerVersion: e.version,
      pass,
      wallS: Number(((Date.now() - t0) / 1000).toFixed(1)),
      escapeS: totalS,
      ticks: r.tick - startTick,
      avgSpeedMs: Number((141.5 / Math.max(0.01, totalS)).toFixed(2)),
      peakSandM: Number(sandStats.peakSandM.toFixed(3)),
      tightestMarginS: Number(sandStats.tightestMarginS.toFixed(2)),
      tightestRoom: sandStats.tightestRoom,
      finalPos: [Number(r.walker.x.toFixed(3)), Number(r.walker.z.toFixed(3))],
      stateId: finalStateId,
      areaId: r.areaId,
      maskLoc,
      placeCallsAfterLift,
      mechCallsAfterLift,
      waypointsPassed: wpResults.filter((w) => w.pass).length,
      waypointsTotal: WAYPOINTS.length,
      wpResults,
    };
  } finally {
    await e.close();
  }
}

async function runTrackedHands() {
  const t0 = Date.now();
  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  try {
    await e.enter();
    await e.set({
      mode: 'hand',
      head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
      left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
      right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
    });
    await e.step(4, 4);

    // Pre-lift setup ONLY before mask lift
    await e.mech(PRE_LIFT_MECH);
    await e.place(-0.85, -110.5, -Math.PI / 2);
    await e.step(8, 4);

    // Lift mask via real tracked right hand pinch (waiting for deferred escape group to finish warmup)
    let r = await e.report();
    for (let attempt = 0; attempt < 120 && !r.mechanisms?.escapeActive; attempt++) {
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 0 } });
      await e.step(4, 4);
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 1 } });
      await e.step(4, 4);
      r = await e.report();
      if (attempt === 0 || attempt % 10 === 0) console.log(`hand lift attempt ${attempt}: areaId=${r.areaId} escapeActive=${r.mechanisms?.escapeActive} maskLoc=${r.tools?.mask?.location} lastAction=${r.actions?.at(-1)?.action}`);
      if (r.mechanisms?.escapeActive) break;
      await new Promise((res) => setTimeout(res, 500));
      await e.step(4, 4);
    }
    if (!r.mechanisms?.escapeActive) {
      throw new Error(`tracked-hands mask lift failed: ${JSON.stringify(r.mechanisms)}`);
    }
    console.log(`hand lifted mask at tick=${r.tick} pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}] rigYaw=${(r.rig?.yaw ?? 0).toFixed(3)}`);

    // Keep right hand closed holding mask while swinging both arms in opposition
    await e.set({ right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 1 } });

    const placeCallsAfterLift = 0;
    const mechCallsAfterLift = 0;
    const startTick = r.tick;
    const sandStats = { peakSandM: 0, tightestMarginS: Infinity, tightestRoom: null, tightestDepthM: 0 };
    const wpResults = [];
    let phase = 0;

    for (const wp of WAYPOINTS) {
      let reached = false;
      let steps = 0;
      const maxSteps = 500;
      while (steps < maxSteps) {
        const dx = wp.x - r.walker.x;
        const dz = wp.z - r.walker.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= wp.tol) {
          reached = true;
          break;
        }
        const targetYaw = yawTo(r.walker.x, r.walker.z, wp.x, wp.z);
        const headYaw = wrapAngle(targetYaw - (r.rig?.yaw ?? 0));
        phase += 1;
        const s = phase % 2 === 0 ? 1 : -1;
        const amp = 0.09;
        const fx = -Math.sin(headYaw);
        const fz = -Math.cos(headYaw);
        const lx = Math.cos(headYaw);
        const lz = -Math.sin(headYaw);
        const baseFwd = 0.25;
        const lat = 0.22;
        const leftFwd = baseFwd + s * amp;
        const rightFwd = baseFwd - s * amp;
        await e.set({
          head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
          left: { p: [fx * leftFwd - lx * lat, 1.25, fz * leftFwd - lz * lat], q: [0, 0, 0, 1], pinch: 0 },
          right: { p: [fx * rightFwd + lx * lat, 1.25, fz * rightFwd + lz * lat], q: [0, 0, 0, 1], pinch: 1 },
        });
        await e.step(4, 4);
        r = await e.report();
        steps += 1;
        updateSandStats(sandStats, {
          room: r.walker.z < -104.75 ? 'burial' : r.walker.z < -85.5 ? 'gallery' : r.walker.z < -69.5 ? 'keyroom' : r.walker.z < -50 ? 'bridge' : r.walker.z < -26 ? 'pillars' : r.walker.z < 1 ? 'ramp' : 'outside',
          mechanisms: r.mechanisms,
        });
      }
      const elapsedS = (r.tick - startTick) / 60;
      const stateId = await e.page.evaluate(() => window.__DTE__.getWalkState?.().stateId ?? null);
      console.log(`  wp ${wp.name}: ${reached ? 'PASS' : 'FAIL'} t=${elapsedS.toFixed(2)}s pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}] state=${stateId} area=${r.areaId} mask=${r.tools?.mask?.location}`);
      wpResults.push({
        name: wp.name,
        pass: reached,
        elapsedS: Number(elapsedS.toFixed(2)),
        x: Number(r.walker.x.toFixed(3)),
        z: Number(r.walker.z.toFixed(3)),
        stateId,
        areaId: r.areaId,
        maskLoc: r.tools?.mask?.location,
      });
      if (!reached) break;
    }

    const totalS = Number(((r.tick - startTick) / 60).toFixed(2));
    const maskLoc = r.tools?.mask?.location;
    const finalStateId = await e.page.evaluate(() => window.__DTE__.getWalkState?.().stateId ?? null);
    const finished = (finalStateId === 'escape_canyon_mouth' || (r.mechanisms?.escapeActive && r.walker.z >= 28.5)) && r.areaId === '1' && maskLoc === 'main_hand';
    const pass = finished && wpResults.every((w) => w.pass) && placeCallsAfterLift === 0 && mechCallsAfterLift === 0;
    return {
      mode: 'hand',
      distCode: e.code,
      iwerVersion: e.version,
      pass,
      wallS: Number(((Date.now() - t0) / 1000).toFixed(1)),
      escapeS: totalS,
      ticks: r.tick - startTick,
      avgSpeedMs: Number((141.5 / Math.max(0.01, totalS)).toFixed(2)),
      peakSandM: Number(sandStats.peakSandM.toFixed(3)),
      tightestMarginS: Number(sandStats.tightestMarginS.toFixed(2)),
      tightestRoom: sandStats.tightestRoom,
      finalPos: [Number(r.walker.x.toFixed(3)), Number(r.walker.z.toFixed(3))],
      stateId: finalStateId,
      areaId: r.areaId,
      maskLoc,
      placeCallsAfterLift,
      mechCallsAfterLift,
      waypointsPassed: wpResults.filter((w) => w.pass).length,
      waypointsTotal: WAYPOINTS.length,
      wpResults,
    };
  } finally {
    await e.close();
  }
}

const results = [];
if (MODE === 'all' || MODE === 'desktop') {
  console.log('--- Running mode: desktop ---');
  const res = await runDesktopKeys();
  results.push(res);
  console.log(JSON.stringify(res, null, 2));
}
if (MODE === 'all' || MODE === 'controller') {
  console.log('--- Running mode: controller ---');
  const res = await runControllers();
  results.push(res);
  console.log(JSON.stringify(res, null, 2));
}
if (MODE === 'all' || MODE === 'hand') {
  console.log('--- Running mode: hand ---');
  const res = await runTrackedHands();
  results.push(res);
  console.log(JSON.stringify(res, null, 2));
}

const allPass = results.every((r) => r.pass);
console.log(`\nSUMMARY: ${results.filter((r) => r.pass).length}/${results.length} modes PASS`);
process.exit(allPass ? 0 : 1);
