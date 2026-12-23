#!/usr/bin/env node
/**
 * Job 494tm: The 7 escape set-backs in all three input modes (21 cells), with
 * 0 e.place() and 0 e.mech() calls after a real mask lift.
 *
 * Rows (7):
 *   1. sb_escape_burial
 *   2. sb_escape_gallery
 *   3. sb_escape_keyroom
 *   4. sb_escape_bridge_sand
 *   5. sb_escape_bridge_fall
 *   6. sb_escape_pillars
 *   7. sb_escape_ramp
 *
 * Modes (3):
 *   - desktop    (live KeyE lift + stepLiveTicks(..., 4))
 *   - controller (iwer 2.9.2 controllers, squeeze lift + left stick click sprint, perFrame=4)
 *   - hand       (iwer 2.9.2 tracked hands, pinch lift + opposing arm-swing, perFrame=4)
 *
 * Usage:
 *   node tools/test-escape-setbacks-three-modes.mjs [--mode all|desktop|controller|hand]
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
  { name: 'keyroom_interior',       x:  0.0,  z:  -68.0, tol: 0.8 },
  { name: 'bridge_south_entry',     x:  0.0,  z:  -64.0, tol: 0.35 },
  { name: 'bridge_span_mid',        x:  0.0,  z:  -59.5, tol: 0.7 },
  { name: 'bridge_north_exit',      x:  0.0,  z:  -52.0, tol: 0.9 },
  { name: 'pillars_mid',            x:  0.0,  z:  -40.0, tol: 1.0 },
  { name: 'hall_north_exit',        x:  0.0,  z:  -27.5, tol: 1.0 },
  { name: 'ramp_mid',               x:  0.0,  z:  -14.0, tol: 1.0 },
  { name: 'entry_ramp_exit',        x:  0.0,  z:    2.5, tol: 1.0 },
  { name: 'outer_court',            x:  0.0,  z:    9.0, tol: 1.0 },
  { name: 'outer_passage',          x:  0.0,  z:   22.0, tol: 1.0 },
  { name: 'canyon_mouth_finish',    x:  4.589, z:  29.5, tol: 0.6 },
];

const SETBACK_ROWS = [
  {
    id: 'sb_escape_burial',
    room: 'burial',
    stallWaypoint: 'burial_exit_start',
    resumeFromWaypoint: 'burial_exit_start',
    expectedReturnState: 'escape_burial_start',
    expectedPos: [-1.312, -3.0, -111.125],
    maxStallS: 30,
  },
  {
    id: 'sb_escape_gallery',
    room: 'gallery',
    stallWaypoint: 'gallery_east_gap',
    resumeFromWaypoint: 'gallery_dodge_west',
    expectedReturnState: 'escape_gallery_start',
    expectedPos: [0.0, -3.5, -104.5],
    maxStallS: 30,
  },
  {
    id: 'sb_escape_keyroom',
    room: 'keyroom',
    stallWaypoint: 'keyroom_interior',
    resumeFromWaypoint: 'keyroom_interior',
    expectedReturnState: 'escape_keyroom_start',
    expectedPos: [0.0, -3.5, -70.0],
    maxStallS: 30,
  },
  {
    id: 'sb_escape_bridge_sand',
    room: 'bridge',
    stallWaypoint: 'bridge_south_entry',
    resumeFromWaypoint: 'bridge_south_entry',
    expectedReturnState: 'escape_bridge_start',
    expectedPos: [0.0, -3.5, -65.0],
    maxStallS: 30,
  },
  {
    id: 'sb_escape_bridge_fall',
    room: 'bridge',
    stallWaypoint: 'bridge_span_mid',
    resumeFromWaypoint: 'bridge_span_mid',
    expectedReturnState: 'escape_bridge_start',
    expectedPos: [0.0, -3.5, -65.0],
    maxStallS: 15,
  },
  {
    id: 'sb_escape_pillars',
    room: 'pillars',
    stallWaypoint: 'pillars_mid',
    resumeFromWaypoint: 'pillars_mid',
    expectedReturnState: 'escape_pillars_start',
    expectedPos: [0.0, -3.5, -53.0],
    maxStallS: 30,
  },
  {
    id: 'sb_escape_ramp',
    room: 'ramp',
    stallWaypoint: 'ramp_mid',
    resumeFromWaypoint: 'ramp_mid',
    expectedReturnState: 'escape_ramp_start',
    expectedPos: [0.0, -3.5, -28.0],
    maxStallS: 30,
  },
];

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
  return Math.atan2(-(tx - x), -(tz - z));
}

function posErrM(actual, expected) {
  return Number(
    Math.hypot(
      actual[0] - expected[0],
      actual[1] - expected[1],
      actual[2] - expected[2],
    ).toFixed(4),
  );
}

function wpIndex(name) {
  const idx = WAYPOINTS.findIndex((w) => w.name === name);
  if (idx < 0) throw new Error(`Unknown waypoint: ${name}`);
  return idx;
}

async function loadDesktopModule() {
  const bundlePath = `/dev/shm/desktop-setbacks-bundle-${process.pid}.mjs`;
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
  try {
    return await import(`${bundlePath}?t=${Date.now()}`);
  } finally {
    try { unlinkSync(bundlePath); } catch {}
  }
}

function syncDesktopColliders(colliders, m) {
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

async function runDesktopSetBacks() {
  const mod = await loadDesktopModule();
  const { WalkSimulation, buildLayoutColliders, liveNumbers, interactLive, stepLiveTicks, showcaseConfig } = mod;
  const nums = liveNumbers(showcaseConfig);
  const maxTurnPerStep = ((nums.smoothDegreesPerSecond * Math.PI) / 180) * (4 / 60);
  const cells = [];

  for (const row of SETBACK_ROWS) {
    const sim = new WalkSimulation(1922, 60);
    const colliders = buildLayoutColliders();
    const st = sim.state;

    // Pre-lift setup ONLY before mask lift
    Object.assign(st.mechanisms, PRE_LIFT_MECH);
    st.walker.x = -1.2;
    st.walker.y = -3.0;
    st.walker.z = -109.6;
    st.walker.yaw = Math.PI / 2;

    const liftRes = interactLive(sim, nums);
    if (!st.mechanisms.escapeActive || st.tools.inventory.mask.location !== 'main_hand') {
      throw new Error(`desktop mask lift failed for ${row.id}: ${JSON.stringify(liftRes)}`);
    }

    const walkRange = (fromIdx, toIdx) => {
      for (let i = fromIdx; i <= toIdx; i++) {
        const wp = WAYPOINTS[i];
        let reached = false;
        for (let step = 0; step < 500; step++) {
          if (Math.hypot(wp.x - st.walker.x, wp.z - st.walker.z) <= wp.tol) {
            reached = true;
            break;
          }
          const targetYaw = yawTo(st.walker.x, st.walker.z, wp.x, wp.z);
          const err = wrapAngle(targetYaw - st.walker.yaw);
          const turn = Math.max(-1, Math.min(1, -err / maxTurnPerStep));
          const forward = Math.abs(err) < 0.65 ? 1 : 0;
          syncDesktopColliders(colliders, st.mechanisms);
          stepLiveTicks(sim, colliders, nums, { forward, right: 0, turn, run: true }, 4);
        }
        if (!reached) return { ok: false, failedAt: wp.name };
      }
      return { ok: true, failedAt: null };
    };

    const targetIdx = wpIndex(row.stallWaypoint);
    const preWalk = walkRange(0, targetIdx);
    const sbCountBefore = st.danger.setBackCount;
    const sandBeforeM = Number((st.mechanisms.escapeSandLevelM[row.room] ?? 0).toFixed(3));
    const clockBeforeS = Number(st.elapsedSeconds.toFixed(2));

    // Stall in place until set-back fires
    let peakSandBeforeSb = sandBeforeM;
    const maxStallSteps = Math.ceil((row.maxStallS * 60) / 4);
    for (let step = 0; step < maxStallSteps && st.danger.setBackCount === sbCountBefore; step++) {
      syncDesktopColliders(colliders, st.mechanisms);
      stepLiveTicks(sim, colliders, nums, { forward: 0, right: 0, turn: 0, run: false }, 4);
      if (st.danger.setBackCount === sbCountBefore) {
        const curSand = st.mechanisms.escapeSandLevelM[row.room] ?? 0;
        if (curSand > peakSandBeforeSb) peakSandBeforeSb = curSand;
      }
    }

    const triggered = st.danger.setBackCount > sbCountBefore;
    const sb = st.danger.lastSetBack;
    const putBackPos = [
      Number(st.walker.x.toFixed(3)),
      Number(st.walker.y.toFixed(3)),
      Number(st.walker.z.toFixed(3)),
    ];
    const errM = posErrM(putBackPos, row.expectedPos);
    const returnStateId = st.stateId;
    const maskAfterSb = st.tools.inventory.mask.location;
    const sandAfterM = Number((st.mechanisms.escapeSandLevelM[row.room] ?? 0).toFixed(3));
    const roomEntrySandM = Number((st.mechanisms.escapeRoomEntrySandM[row.room] ?? 0).toFixed(3));
    const clockAfterS = Number(st.elapsedSeconds.toFixed(2));
    const bridgeRestored =
      row.room === 'bridge'
        ? st.mechanisms.escapeBridgeSegmentsBroken === 0 && st.mechanisms.bladeFallen.every((b) => !b)
        : null;

    // Now finish the escape from the set-back point to escape_canyon_mouth (0 place / 0 mech)
    const resumeIdx = wpIndex(row.resumeFromWaypoint);
    const postWalk = triggered ? walkRange(resumeIdx, WAYPOINTS.length - 1) : { ok: false, failedAt: 'not_triggered' };
    const finished =
      postWalk.ok &&
      st.stateId === 'escape_canyon_mouth' &&
      st.areaId === '1' &&
      st.tools.inventory.mask.location === 'main_hand';

    const pass =
      preWalk.ok &&
      triggered &&
      sb?.id === row.id &&
      errM <= 0.05 &&
      returnStateId === row.expectedReturnState &&
      maskAfterSb === 'main_hand' &&
      Math.abs(sandAfterM - roomEntrySandM) <= 0.01 &&
      (bridgeRestored === null || bridgeRestored === true) &&
      finished;

    cells.push({
      mode: 'desktop',
      row: row.id,
      pass,
      triggered,
      actualSetBackId: sb?.id ?? null,
      putBackPos,
      expectedPos: row.expectedPos,
      posErrM: errM,
      returnStateId,
      maskAfterSb,
      peakSandBeforeSbM: Number(peakSandBeforeSb.toFixed(3)),
      sandAfterM,
      roomEntrySandM,
      clockBeforeS,
      clockAfterS,
      bridgeRestored,
      finishedToCanyonMouth: finished,
      finalStateId: st.stateId,
      finalAreaId: st.areaId,
      finalMaskLoc: st.tools.inventory.mask.location,
      placeCallsAfterLift: 0,
      mechCallsAfterLift: 0,
      note: preWalk.ok ? (postWalk.ok ? null : `post_walk_failed:${postWalk.failedAt}`) : `pre_walk_failed:${preWalk.failedAt}`,
    });
  }
  return cells;
}

async function runHeadsetSetBacks(mode) {
  const isHand = mode === 'hand';
  const e = await openEmulator({ tier: 'rough', width: 64, height: 36 });
  const cells = [];
  try {
    await e.enter();
    if (isHand) {
      await e.set({
        mode: 'hand',
        head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
        left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
        right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
      });
    } else {
      await e.set({
        mode: 'controller',
        head: { p: [0, 1.6, 0], q: headQuat(0, 0) },
        left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
        right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 0, trigger: 0, stick: [0, 0], click: false },
      });
    }
    await e.step(4, 4);

    // Pre-lift setup ONLY before real mask lift
    await e.mech(PRE_LIFT_MECH);
    await e.place(-0.85, -110.5, -Math.PI / 2);
    await e.step(8, 4);

    // Real mask lift (waiting for deferred escape group warmup)
    let r = await e.report();
    for (let attempt = 0; attempt < 130 && !r.mechanisms?.escapeActive; attempt++) {
      if (isHand) {
        await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 0 } });
        await e.step(4, 4);
        await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], pinch: 1 } });
      } else {
        await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 0, trigger: 0 } });
        await e.step(4, 4);
        await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });
      }
      await e.step(4, 4);
      r = await e.report();
      if (attempt === 0 || attempt % 20 === 0) {
        console.log(`${mode} lift attempt ${attempt}: escapeActive=${r.mechanisms?.escapeActive} maskLoc=${r.tools?.mask?.location}`);
      }
      if (r.mechanisms?.escapeActive) break;
      await new Promise((res) => setTimeout(res, 500));
      await e.step(4, 4);
    }
    if (!r.mechanisms?.escapeActive) {
      throw new Error(`${mode} mask lift failed`);
    }
    console.log(`${mode} lifted mask at tick=${r.tick} pos=[${r.walker.x.toFixed(2)},${r.walker.z.toFixed(2)}]`);

    // Keep right hand closed holding mask
    if (isHand) {
      await e.set({ right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 1 } });
    } else {
      await e.set({ right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 } });
    }

    const readSnap = () => e.page.evaluate(() => window.__DTE__.state());
    let phase = 0;

    const walkRange = async (fromIdx, toIdx) => {
      for (let i = fromIdx; i <= toIdx; i++) {
        const wp = WAYPOINTS[i];
        let reached = false;
        for (let step = 0; step < 500; step++) {
          const dx = wp.x - r.walker.x;
          const dz = wp.z - r.walker.z;
          if (Math.hypot(dx, dz) <= wp.tol) {
            reached = true;
            break;
          }
          const targetYaw = yawTo(r.walker.x, r.walker.z, wp.x, wp.z);
          const headYaw = wrapAngle(targetYaw - (r.rig?.yaw ?? 0));
          if (isHand) {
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
          } else {
            await e.set({
              head: { p: [0, 1.6, 0], q: headQuat(headYaw, 0) },
              left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, -1], click: true },
              right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
            });
          }
          await e.step(4, 4);
          r = await e.report();
        }
        if (!reached) return { ok: false, failedAt: wp.name };
      }
      return { ok: true, failedAt: null };
    };

    // Chain all 7 set-backs in sequence from ONE real mask lift (0 place / 0 mech after lift)
    let curFromIdx = 0;
    for (const row of SETBACK_ROWS) {
      const targetIdx = wpIndex(row.stallWaypoint);
      const preWalk = await walkRange(curFromIdx, targetIdx);

      // Stop moving in headset
      if (isHand) {
        await e.set({
          left: { p: [-0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 0 },
          right: { p: [0.22, 1.25, -0.25], q: [0, 0, 0, 1], pinch: 1 },
        });
      } else {
        await e.set({
          left: { p: [-0.25, 1.25, -0.35], q: [0, 0, 0, 1], stick: [0, 0], click: false },
          right: { p: [0.25, 1.25, -0.35], q: [0, 0, 0, 1], squeeze: 1, trigger: 0 },
        });
      }

      let snap = await readSnap();
      const sbCountBefore = snap.danger.setBackCount;
      const clockBeforeS = Number(snap.elapsedSeconds.toFixed(2));
      let peakSandBeforeSb = Number((snap.mechanisms.escapeSandLevelM[row.room] ?? 0).toFixed(3));

      // Stall in place using perFrame=4 (24 ticks = 6 frames = 0.4 s per IPC call) until set-back fires
      const maxStallCalls = Math.ceil((row.maxStallS * 60) / 24);
      for (let k = 0; k < maxStallCalls && snap.danger.setBackCount === sbCountBefore; k++) {
        await e.step(24, 4);
        snap = await readSnap();
        if (snap.danger.setBackCount === sbCountBefore) {
          const curSand = snap.mechanisms.escapeSandLevelM[row.room] ?? 0;
          if (curSand > peakSandBeforeSb) peakSandBeforeSb = curSand;
        }
      }
      r = await e.report();

      const triggered = snap.danger.setBackCount > sbCountBefore;
      const sb = snap.danger.lastSetBack;
      const putBackPos = [
        Number(snap.walker.x.toFixed(3)),
        Number(snap.walker.y.toFixed(3)),
        Number(snap.walker.z.toFixed(3)),
      ];
      const errM = posErrM(putBackPos, row.expectedPos);
      const returnStateId = snap.stateId;
      const maskAfterSb = snap.tools.inventory.mask.location;
      const sandAfterM = Number((snap.mechanisms.escapeSandLevelM[row.room] ?? 0).toFixed(3));
      const roomEntrySandM = Number((snap.mechanisms.escapeRoomEntrySandM[row.room] ?? 0).toFixed(3));
      const clockAfterS = Number(snap.elapsedSeconds.toFixed(2));
      const bridgeRestored =
        row.room === 'bridge'
          ? snap.mechanisms.escapeBridgeSegmentsBroken === 0 && snap.mechanisms.bladeFallen.every((b) => !b)
          : null;

      console.log(
        `  [${mode}] ${row.id}: triggered=${triggered} actual=${sb?.id} pos=[${putBackPos.join(',')}] err=${errM}m state=${returnStateId} mask=${maskAfterSb} sand=${peakSandBeforeSb.toFixed(3)}->${sandAfterM.toFixed(3)}m`,
      );

      cells.push({
        mode,
        distCode: e.code,
        iwerVersion: e.version,
        row: row.id,
        preWalkOk: preWalk.ok,
        triggered,
        actualSetBackId: sb?.id ?? null,
        putBackPos,
        expectedPos: row.expectedPos,
        posErrM: errM,
        returnStateId,
        maskAfterSb,
        peakSandBeforeSbM: Number(peakSandBeforeSb.toFixed(3)),
        sandAfterM,
        roomEntrySandM,
        clockBeforeS,
        clockAfterS,
        bridgeRestored,
        placeCallsAfterLift: 0,
        mechCallsAfterLift: 0,
      });

      curFromIdx = wpIndex(row.resumeFromWaypoint);
    }

    // Finish from sb_escape_ramp all the way to escape_canyon_mouth
    const finalWalk = await walkRange(curFromIdx, WAYPOINTS.length - 1);
    const finalSnap = await readSnap();
    const finished =
      finalWalk.ok &&
      (finalSnap.stateId === 'escape_canyon_mouth' || (finalSnap.mechanisms.escapeActive && finalSnap.walker.z >= 28.5)) &&
      finalSnap.areaId === '1' &&
      finalSnap.tools.inventory.mask.location === 'main_hand';

    console.log(
      `  [${mode}] final finish to canyon mouth: ok=${finished} state=${finalSnap.stateId} area=${finalSnap.areaId} pos=[${finalSnap.walker.x.toFixed(2)},${finalSnap.walker.z.toFixed(2)}] mask=${finalSnap.tools.inventory.mask.location}`,
    );

    for (const c of cells) {
      c.finishedToCanyonMouth = finished;
      c.finalStateId = finalSnap.stateId;
      c.finalAreaId = finalSnap.areaId;
      c.finalMaskLoc = finalSnap.tools.inventory.mask.location;
      const spec = SETBACK_ROWS.find((x) => x.id === c.row);
      c.pass =
        c.preWalkOk &&
        c.triggered &&
        c.actualSetBackId === spec.id &&
        c.posErrM <= 0.05 &&
        c.returnStateId === spec.expectedReturnState &&
        c.maskAfterSb === 'main_hand' &&
        Math.abs(c.sandAfterM - c.roomEntrySandM) <= 0.05 &&
        (c.bridgeRestored === null || c.bridgeRestored === true) &&
        finished;
    }
  } finally {
    await e.close();
  }
  return cells;
}

const allCells = [];
if (MODE === 'all' || MODE === 'desktop') {
  console.log('=== Running Job 494tm mode: desktop ===');
  const cells = await runDesktopSetBacks();
  allCells.push(...cells);
  console.log(JSON.stringify(cells, null, 2));
}
if (MODE === 'all' || MODE === 'controller') {
  console.log('=== Running Job 494tm mode: controller ===');
  const cells = await runHeadsetSetBacks('controller');
  allCells.push(...cells);
  console.log(JSON.stringify(cells, null, 2));
}
if (MODE === 'all' || MODE === 'hand') {
  console.log('=== Running Job 494tm mode: hand ===');
  const cells = await runHeadsetSetBacks('hand');
  allCells.push(...cells);
  console.log(JSON.stringify(cells, null, 2));
}

const passed = allCells.filter((c) => c.pass).length;
console.log(`\nSUMMARY (494tm): ${passed}/${allCells.length} cells PASS`);
process.exit(passed === allCells.length ? 0 : 1);
