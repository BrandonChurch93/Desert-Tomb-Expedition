#!/usr/bin/env node
// Job 494tc: End-to-end playthrough in the software headset (iwer 2.9.2, profile metaQuest3)
// from Camp start through Areas 1..9 and back out to the canyon mouth, once with mode=controller
// and once with mode=hand, through live mechanisms only:
//   - NO e.place / sessionPlace
//   - NO e.mech / sessionMechanisms
//   - NO ensureDeferredForZ / waitForDeferredLoads
//   - NO desktop keys
//
// Usage:
//   node tools/emulator-full-playthrough-494tc.mjs controller
//   node tools/emulator-full-playthrough-494tc.mjs hand
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer, yawQuat, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const kind = process.argv[2];
if (kind !== 'controller' && kind !== 'hand') {
  console.error('Usage: node tools/emulator-full-playthrough-494tc.mjs <controller|hand>');
  process.exit(2);
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'out', 'work', '494tc');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const config = loadConfig({ quiet: true });
const hz = config.clock.tickHz;
const layout = JSON.parse(readFileSync(join(ROOT, 'world', 'layout.json'), 'utf8'));
const areaOf = (id) => layout.areas.find((x) => String(x.id) === String(id));
const pathOf = (id) => areaOf(id).path.map((s) => s.p);
const solidOf = (areaId, re) => areaOf(areaId).solids.find((s) => re.test(s.name));

const f3 = (v) => Math.round(v * 1000) / 1000;
const one = (actions) => (actions.length ? actions.map((x) => x.action).join('+') : 'none');

// Layout constants (read from world/layout.json & proven scripts)
const STONE = { centre: [0.45, -0.914, -7.797] };
const STONE_EDGE = [0.45, -6.549];

const PILLARS_TROUGH_STAND = [-1.6, -29.6];
const PILLARS_TROUGH_POS = [-1.9, -2.5, -29.6];
const PILLARS_MIRROR_STANDS = [[1.4, -32.04], [-1.27, -37.7], [1.4, -38.08], [1.4, -44.69]];
const PILLARS_MIRRORS = [[2.0, -32.337], [-1.867, -37.996], [2.0, -38.382], [2.0, -44.993]];

const P5 = pathOf(5);
const BASIN = solidOf(5, /^Small oil basin/).centre;
const CHAIN = solidOf(5, /^Pull chain/).centre;
const BLADES = [1, 2, 3, 4].map((n) => solidOf(5, new RegExp(`^Bronze blade ${n}$`)));
const BASIN_STAND = [P5[2][0], P5[2][2]];
const CHAIN_STAND = [P5[3][0], P5[3][2]];
const SPAN_START = [P5[4][0], P5[4][2]];
const WAITS = [5, 6, 7, 8].map((i) => [P5[i][0], P5[i][2]]);
const FAR_LEDGE = [P5[9][0], P5[9][2]];
const CHAIN_LEN_M = 7.45;
const BODY_HALF_M = config.walk?.bodyWidthM ? config.walk.bodyWidthM / 2 : 0.2;
const HIT_X_M = BLADES[0].size[0] / 2 + BODY_HALF_M;
const CLEAR_X_M = HIT_X_M + 0.15;

const ESCAPE_WAYPOINTS = [
  [0, -103.5], [0, -102.5], [-1.8, -102.0], [-1.8, -99.5],
  [1.0, -97.0], [1.0, -93.5], [-1.2, -88.0], [-1.2, -83.0],
  [0, -72.0], [0, -69.5], [0, -64.5], [0, -55.0],
  [0, -52.0], [0, -27.5], [0, 2.5], [0, 9.0], [0, 22.0], [4.589, 29.0],
];

const wallStartMs = Date.now();
const out = {
  mode: kind,
  emulator: 'iwer 2.9.2 / metaQuest3',
  steps: [],
  nonPlayerActions: [],
  forbiddenCalls: 0,
  firstStop: null,
  completed: false,
  pageErrors: 0,
  setBacks: 0,
  gameTicks: 0,
  gameSeconds: 0,
  wallSeconds: 0,
};

const writeOut = () => {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `run-${kind}.json`), JSON.stringify(out, null, 2));
};

const logStep = (area, step, ok, detail, extra = {}) => {
  const entry = { area, step, ok, detail, ...extra };
  out.steps.push(entry);
  console.log(`494TC[${kind}] | area ${area} | ${step} | ${ok ? 'PASS' : 'STOP'} | ${detail}`);
  if (!ok && !out.firstStop) {
    out.firstStop = { area, step, detail, ...extra };
  }
};

const e = await openEmulator({ tier: 'rough' });
out.distCode = e.code;

// Strictly forbid any state patching or teleporting
e.place = async () => { out.forbiddenCalls += 1; throw new Error('FORBIDDEN: sessionPlace called'); };
e.mech = async () => { out.forbiddenCalls += 1; throw new Error('FORBIDDEN: sessionMechanisms called'); };

const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const state = async () => {
  const s = await call('state');
  return { m: s.mechanisms, d: s.danger, stateId: s.stateId, areaId: String(s.areaId), walker: s.walker, inv: s.tools.inventory, tick: s.tick };
};

const BRISK = { amp: 0.3, periodS: 0.5 };
const GENTLE = { amp: 0.2, periodS: 1.0 };
let swingT = 0;

const restAt = (side, off, local) => {
  const fx = -Math.sin(local);
  const fz = -Math.cos(local);
  const rx = Math.cos(local);
  const rz = -Math.sin(local);
  return [w.head.p[0] + rx * 0.25 * side + fx * (0.1 + off), 1.0, w.head.p[2] + rz * 0.25 * side + fz * (0.1 + off)];
};

const armsDown = async () => {
  const l = w.head.yaw;
  await e.set({
    left: { p: restAt(-1, 0, l), q: yawQuat(l) },
    right: { p: restAt(1, 0, l), q: yawQuat(l) },
  });
};

const swingTo = async (point, { stop = 0.3, run = false, maxS = 90 } = {}) => {
  let ticks = 0;
  let best = Infinity;
  let bestTick = 0;
  let phase = 1;
  let r = await e.report();
  while (ticks < maxS * hz) {
    const dx = point[0] - r.walker.x;
    const dz = point[1] - r.walker.z;
    const d = Math.hypot(dx, dz);
    if (d < stop) break;
    if (d < best - 0.004) { best = d; bestTick = ticks; }
    if (ticks - bestTick > 2.5 * hz) break;
    const local = Math.atan2(-dx, -dz) - r.rig.yaw;
    await w.setHead(w.head.p, local, 0);
    // Job 494tv pacing: engine clamps sessionPerFrame to config.clock.maxCatchUpTicks (4 ticks = 0.0667 s).
    // Stepping exactly 4 ticks per stereo frame with amp=0.086 m (run: 2*0.086/0.0667 = 2.58 m/s) or
    // amp=0.046 m (walk: 1.38 m/s) keeps opposing hand speed cleanly inside [0.3, 4.0] m/s with zero
    // decay frames and 4x fewer stereo renders than per-tick stepping, preserving exact 1/60 s ticks.
    const batch = d > 0.6 ? 4 : 2;
    const amp = (run && d > 1.0 ? 1.29 : 0.69) * (batch / hz);
    const sw = amp * phase;
    phase = -phase;
    await e.set({
      left: { p: restAt(-1, sw, local), q: yawQuat(local) },
      right: { p: restAt(1, -sw, local), q: yawQuat(local) },
    });
    await e.step(batch, batch);
    ticks += batch;
    r = await e.report();
  }
  await armsDown();
  await e.step(Math.round(hz / 3), Math.round(hz / 3));
  ticks += Math.round(hz / 3);
  r = await e.report();
  return { ticks, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z) };
};

const go = async (point, o = {}) => {
  if (kind === 'hand') return swingTo(point, o);
  const g = await w.walkTo(point, { stop: o.stop ?? 0.25, run: !!o.run, perFrame: o.perFrame ?? 4 });
  await armsDown();
  await e.step(2, 2);
  g.ticks += 2;
  return g;
};

// Walk through a doorway that may be held while the next deferred section loads (Ruling 538pa)
const goThroughDoor = async (point, { stop = 0.35, run = false, maxWaitLoops = 80 } = {}) => {
  for (let attempt = 0; attempt < maxWaitLoops; attempt++) {
    const g = await go(point, { stop, run, maxS: 45 });
    if (g.left <= stop + 0.15) return g;
    // Wait for deferred section door-hold to release while stepping frames
    await sleep(400);
    await e.step(24, 12);
  }
  const r = await e.report();
  return { ticks: 0, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z) };
};

const reach = async (side, point) => {
  await w.lookAt(point);
  await w.setHead([0, 1.6, 0]);
  let far = await w.hand(side, point);
  let bent = false;
  if (far > ARM_M) {
    bent = true;
    await w.setHead([0, BENT_HEAD_M, 0]);
    far = await w.hand(side, point);
  }
  await e.step(1);
  return { far, bent };
};

const upright = async () => {
  await w.setHead([0, 1.6, 0]);
  await armsDown();
  await e.step(1);
};

const emptyHandUse = async (side) => {
  if (kind === 'hand') {
    const a1 = await w.grip(side, 1);
    const a2 = await w.grip(side, 0);
    return [...a1, ...a2];
  }
  return w.use(side);
};

const gripOrUse = async (side) => {
  if (kind === 'hand') return emptyHandUse(side);
  const g1 = await w.grip(side, 1);
  await w.grip(side, 0);
  if (g1.length > 0 && g1.some((a) => a.action !== 'none')) return g1;
  return w.use(side);
};

try {
  // Wait for initial loading overlay to clear naturally
  while (await e.page.evaluate(() => !!document.getElementById('loading'))) await sleep(400);
  await e.enter();
  if (kind === 'hand') await w.setMode('hand', {});
  await w.setHead([0, 1.6, 0], 0);
  await armsDown();
  await e.step(1);

  let s = await state();
  logStep('1', 'start', s.areaId === '1' && s.d.setBackCount === 0,
    `pos=[${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}] state=${s.stateId}`);

  // ========================== AREA 1: DIG CAMP ==========================
  for (const [tool, side, keep] of [['prybar', 'right', false], ['disc', 'right', false], ['torch', 'left', true]]) {
    let r = await e.report();
    const p = r.tools[tool].position;
    const pt = [p[0], p[1] + 0.03, p[2]];
    if (Math.hypot(pt[0] - r.walker.x, pt[2] - r.walker.z) > 0.55) {
      await go([pt[0], pt[2]], { stop: 0.4 });
    }
    const x = await reach(side, pt);
    const took = one(await w.grip(side, 1));
    r = await e.report();
    let ok = x.far <= ARM_M && r.tools[tool].location === (side === 'right' ? 'main_hand' : 'other_hand');
    await w.setHead([0, 1.6, 0]);
    if (!keep) {
      await w.hand(side, [r.walker.x, r.walker.y + 0.9, r.walker.z]);
      await e.step(1);
      await w.grip(side, 0);
      r = await e.report();
      ok = ok && r.tools[tool].location === 'rides_at';
    }
    await upright();
    if (!ok) {
      logStep('1', `take_${tool}`, false, `far=${f3(x.far)} took=${took} loc=${r.tools[tool].location}`, { walker: r.walker });
      throw new Error(`STOP at Area 1 take_${tool}`);
    }
  }
  logStep('1', 'camp_tools', true, 'prybar=rides_at, disc=rides_at, torch=other_hand');

  // Light torch at camp lamp
  {
    await go([24.795, 52.949], { stop: kind === 'hand' ? 0.25 : 0.1 });
    const x = await reach('left', [24.36, -0.2, 52.154]);
    let r = await e.report();
    if (!r.tools.torch.lit && kind !== 'hand') await w.use('left');
    if (!r.tools.torch.lit) await e.step(2, 2);
    r = await e.report();
    await upright();
    const ok = r.tools.torch.lit === true && x.far <= ARM_M;
    logStep('1', 'light_torch', ok, `lit=${r.tools.torch.lit} far=${f3(x.far)}`, { walker: r.walker });
    if (!ok) throw new Error('STOP at Area 1 light_torch');
  }

  // ========================== AREA 2: TOMB FRONT ==========================
  for (const p of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) {
    await go(p, { stop: 0.3, run: true });
  }
  await go([0, 0.85], { stop: 0.1 });
  await w.look(0);
  {
    const x = await reach('right', [0, 0.9, 0.5]);
    const acts = one(await emptyHandUse('right'));
    await upright();
    await w.look(0);
    s = await state();
    let ticks = 0;
    while (s.m.tombDoorOpenProgress < 0.85 && ticks < 90 * hz) {
      await e.step(30, 15);
      ticks += 30;
      s = await state();
      if (s.m.tombDoorOpenProgress === 0) await sleep(400);
    }
    const ok = s.m.doorSunDiscTurned === true && s.m.tombDoorOpenProgress >= 0.85;
    logStep('2', 'door_seal_open', ok, `acts=${acts} turned=${s.m.doorSunDiscTurned} open=${f3(s.m.tombDoorOpenProgress)} far=${f3(x.far)}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 2 door_seal_open');
  }

  // ========================== AREA 3: ENTRY RAMP ==========================
  await goThroughDoor(STONE_EDGE, { stop: 0.3 });
  s = await state();
  await w.look(0);
  await w.setHead([0, 1.6, 0]);
  await w.hand('right', [s.walker.x + 0.25, s.walker.y + 1.3, s.walker.z - 0.4]);
  await e.step(1);
  const rampActs = [];
  for (let i = 0; i < 3 && !s.m.dartStonePressed; i++) {
    rampActs.push(one(await emptyHandUse('right')));
    s = await state();
  }
  await upright();
  if (!s.m.dartStonePressed) {
    logStep('3', 'press_dart_stone', false, `acts=${rampActs.join(',')} pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}]`, { walker: s.walker });
    throw new Error('STOP at Area 3 press_dart_stone');
  }
  for (const p of [[STONE.centre[0], STONE.centre[2]], [0, -14], [0, -27.6], [0, -28.9]]) {
    await goThroughDoor(p, { stop: 0.3 });
  }
  s = await state();
  logStep('3', 'ramp_descent', s.areaId === '4' && s.walker.z < -28.4,
    `acts=${rampActs.join(',')} pos=[${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}] area=${s.areaId}`, { walker: s.walker });
  if (s.areaId !== '4') throw new Error('STOP at Area 3 ramp_descent');

  // ========================== AREA 4: HALL OF PILLARS ==========================
  {
    await go(PILLARS_TROUGH_STAND, { stop: 0.15 });
    await reach('left', PILLARS_TROUGH_POS);
    s = await state();
    if (!s.m.pillarsOilLit) {
      if (kind !== 'hand') await w.use('left');
      else await emptyHandUse('right');
      await e.step(2, 2);
      s = await state();
    }
    if (!s.m.pillarsOilLit) {
      // Try right hand toward trough
      await reach('right', PILLARS_TROUGH_POS);
      await gripOrUse('right');
      await e.step(2, 2);
      s = await state();
    }
    await upright();
    let t = 0;
    while (s.m.pillarsOilFireProgress < 1 && t < 450) {
      await e.step(30, 4);
      t += 30;
      s = await state();
    }
    const ok = s.m.pillarsOilLit === true && s.m.pillarsOilFireProgress >= 1;
    logStep('4', 'pillars_oil_lit', ok, `lit=${s.m.pillarsOilLit} fire=${f3(s.m.pillarsOilFireProgress)}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 4 pillars_oil_lit');
  }

  // Align 4 mirrors
  {
    const mActs = [];
    for (let i = 0; i < 4; i++) {
      if (i === 0 || i === 3) await go([-0.4, PILLARS_MIRROR_STANDS[i][1]], { stop: 0.15 });
      await go(PILLARS_MIRROR_STANDS[i], { stop: 0.1 });
      const pt = [PILLARS_MIRRORS[i][0], -2.0, PILLARS_MIRRORS[i][1]];
      await reach('right', pt);
      const a = await gripOrUse('right');
      mActs.push(one(a));
      await upright();
      await e.step(2, 2);
    }
    let t = 0;
    s = await state();
    while (s.m.pillarsFarDoorOpenProgress < 0.99 && t < 300) {
      await e.step(30, 4);
      t += 30;
      s = await state();
    }
    const ok = s.m.sunBeamHitsSeal === true && s.m.pillarsFarDoorOpenProgress >= 0.99;
    logStep('4', 'pillars_mirrors_door', ok, `acts=[${mActs.join(',')}] seal=${s.m.sunBeamHitsSeal} door=${f3(s.m.pillarsFarDoorOpenProgress)}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 4 pillars_mirrors_door');
  }

  await go([0, -44.69], { stop: 0.25 });
  await goThroughDoor([0, -52.0], { stop: 0.25 });
  await goThroughDoor([0, -55.0], { stop: 0.25 });
  s = await state();
  logStep('4', 'enter_bridge', s.areaId === '5', `pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}] area=${s.areaId}`, { walker: s.walker });
  if (s.areaId !== '5') throw new Error('STOP at Area 4 enter_bridge');

  // ========================== AREA 5: BLADE BRIDGE ==========================
  // 1. Light basin
  {
    await go(BASIN_STAND, { stop: 0.1 });
    await reach('left', BASIN);
    s = await state();
    if (!s.m.bridgeOilBasinLit) {
      await reach('right', BASIN);
      await gripOrUse('right');
      await e.step(2, 2);
      s = await state();
    }
    await upright();
    let t = 0;
    while (s.m.bridgeGutterFireProgress < 1 && t < 360) {
      await e.step(30, 4);
      t += 30;
      s = await state();
    }
    const ok = s.m.bridgeOilBasinLit === true && s.m.bridgeGutterFireProgress >= 1;
    logStep('5', 'bridge_basin_lit', ok, `lit=${s.m.bridgeOilBasinLit} fire=${f3(s.m.bridgeGutterFireProgress)}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 5 bridge_basin_lit');
  }

  // 2. Pull chain
  {
    await go(CHAIN_STAND, { stop: 0.1 });
    await reach('right', CHAIN);
    const a = await gripOrUse('right');
    await upright();
    let t = 0;
    s = await state();
    while (s.m.bridgeSwingProgress < 1 && t < 480) {
      await e.step(30, 4);
      t += 30;
      s = await state();
    }
    const ok = s.m.bridgeChainPulled === true && s.m.bridgeSwingProgress >= 1;
    logStep('5', 'bridge_chain_pulled', ok, `act=${one(a)} pulled=${s.m.bridgeChainPulled} swing=${f3(s.m.bridgeSwingProgress)}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 5 bridge_chain_pulled');
  }

  // 3. Cross blades
  {
    const sb0 = (await state()).d.setBackCount;
    await go(SPAN_START, { stop: 0.1 });
    for (let i = 0; i < 4; i++) {
      await go(WAITS[i], { stop: 0.1 });
      await w.lookAt([0, -2.95, BLADES[i].centre[2]]);
      let stood = 0;
      let before = Math.abs(Math.sin((await state()).m.bladeAnglesRad[i]) * CHAIN_LEN_M);
      while (stood < 600) {
        await e.step(2, 2);
        stood += 2;
        const x = Math.abs(Math.sin((await state()).m.bladeAnglesRad[i]) * CHAIN_LEN_M);
        if (x >= CLEAR_X_M && x > before) break;
        before = x;
      }
    }
    await go(FAR_LEDGE, { stop: 0.15 });
    await go([0, -64.0], { stop: 0.2 });
    await goThroughDoor([0, -65.5], { stop: 0.25 });
    s = await state();
    const ok = s.areaId === '6' || s.walker.z <= -64.5;
    logStep('5', 'bridge_crossed', ok, `pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}] area=${s.areaId} bridgeSetBacks=${s.d.setBackCount - sb0}`, { walker: s.walker });
    if (!ok) throw new Error('STOP at Area 5 bridge_crossed');
  }

  // ========================== AREA 6: KEY ROOM ==========================
  {
    await go([0, -67.5], { stop: 0.2 });
    let r = await e.report();
    const kp = r.tools.key.position;
    await reach('right', [kp[0], kp[1], kp[2]]);
    const tookKey = await w.grip('right', 1);
    r = await e.report();
    // Release right hand at waist so key rides in satchel
    await w.setHead([0, 1.6, 0]);
    await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]);
    await e.step(1);
    await w.grip('right', 0);
    await upright();
    s = await state();
    const keyOk = s.m.keyRoomTrapActive === true && (s.inv.key.location === 'rides_at' || s.inv.key.location === 'main_hand');
    logStep('6', 'take_key', keyOk, `acts=${one(tookKey)} trap=${s.m.keyRoomTrapActive} keyLoc=${s.inv.key.location}`, { walker: s.walker });
    if (!keyOk) throw new Error('STOP at Area 6 take_key');

    // Jam gears on west wall. Job 494wb (Ruling 538tw): in the headset the pry bar must be HELD in a hand and must
    // TOUCH a gear; a press of an empty hand at range no longer jams. So: walk to the recess, draw the bar from the
    // belt (the right hand closes at its riding point), carry the closed hand onto a gear. No press at the gears.
    const keyTick = s.tick;
    await go([-1.9, -68.8], { stop: 0.15 });
    r = await e.report();
    await w.lookAt([-2.875, -2.1, -69.0]);
    await w.setHead([0, 1.6, 0]);
    await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]);
    await e.step(1);
    const drawAct = await w.grip('right', 1);
    r = await e.report();
    const drawOk = r.tools.prybar.location === 'main_hand';
    s = await state();
    logStep('6', 'draw_prybar', drawOk && s.m.keyRoomGearsJammed === false,
      `acts=${one(drawAct)} loc=${r.tools.prybar.location} jammed=${s.m.keyRoomGearsJammed}`, { walker: r.walker });
    if (!drawOk || s.m.keyRoomGearsJammed) throw new Error('STOP at Area 6 draw_prybar');
    const actsBeforeTouch = r.actions.length;
    const headAt = [r.walker.x, r.walker.y + 1.6, r.walker.z];
    let touchNote = 'no gear reached';
    // The small gear, then the large (src/world/keyroom/spec.ts, KEYROOM_GEAR_RECESS): the hand goes no farther
    // than 0.95 m from the head.
    for (const [gearName, gear] of [['small', [-2.82, -2.14, -68.74]], ['large', [-2.9, -2.02, -69.18]]]) {
      const len = Math.hypot(gear[0] - headAt[0], gear[1] - headAt[1], gear[2] - headAt[2]);
      const k = Math.min(1, 0.95 / len);
      const hp = [0, 1, 2].map((i) => headAt[i] + (gear[i] - headAt[i]) * k);
      const far = await w.hand('right', hp);
      for (let i = 0; i < 4 && !s.m.keyRoomGearsJammed; i++) {
        await e.step(2, 2);
        s = await state();
      }
      touchNote = `${gearName} gear: hand ${f3(far)} m from the head, ${f3(Math.hypot(hp[0] - gear[0], hp[1] - gear[1], hp[2] - gear[2]))} m from its centre`;
      if (s.m.keyRoomGearsJammed) break;
    }
    r = await e.report();
    const jamAct = r.actions.slice(actsBeforeTouch);
    await upright();
    // The spiked ceiling ends the run when it is 0.75 m down (spike tips 2.4 m, eye 1.65 m: src/walk/simulation.ts,
    // the key room check in step); it comes down 0.75 m in 20 s (src/scenes/mechanisms.ts, CEILING_DROP_SPEED_MPS).
    const ceilingDownM = s.m.keyRoomCeilingDropM;
    const spareS = (0.75 - ceilingDownM) / (0.75 / 20.0);
    const jamOk = s.m.keyRoomGearsJammed === true && r.tools.prybar.location === 'gear_recess' &&
      jamAct.some((a) => a.action === 'jam_gears');
    logStep('6', 'jam_gears', jamOk,
      `acts=${one(jamAct)} jammed=${s.m.keyRoomGearsJammed} bar=${r.tools.prybar.location} touch=[${touchNote}] ` +
      `ticksAfterKey=${s.tick - keyTick} ceilingDownM=${f3(ceilingDownM)} spareSeconds=${Math.round(spareS * 100) / 100}`,
      { walker: s.walker, ceilingDownM, spareSeconds: spareS, ticksAfterKey: s.tick - keyTick });
    if (!jamOk) throw new Error('STOP at Area 6 jam_gears');

    // Job 494tv (Ruling 538sf Condition g): wait until both Key Room slabs finish lifting
    // (keyRoomDoorDropProgress <= 0, ~3.1 s), then pull the wedged pry bar from 'gear_recess'
    // with a fresh empty-hand grip within HAND_REACH_M of prybar position and stow on belt.
    {
      let waitTicks = 0;
      s = await state();
      while (s.m.keyRoomDoorDropProgress > 0 && waitTicks < 360) {
        await e.step(15, 15);
        waitTicks += 15;
        s = await state();
      }
      await w.grip('right', 0);
      await e.step(1);
      let r = await e.report();
      const bp = r.tools.prybar.position;
      if (Math.hypot(bp[0] - r.walker.x, bp[2] - r.walker.z) > 0.7) {
        await go([Math.max(-2.2, bp[0] + 0.55), bp[2]], { stop: 0.35 });
        r = await e.report();
      }
      const x = await reach('right', [bp[0], bp[1], bp[2]]);
      const pullAct = await w.grip('right', 1);
      r = await e.report();
      let pulled = r.tools.prybar.location === 'main_hand';
      if (pulled) {
        await w.setHead([0, 1.6, 0]);
        await w.hand('right', [r.walker.x, r.walker.y + 0.9, r.walker.z]);
        await e.step(1);
        await w.grip('right', 0);
        r = await e.report();
      }
      await upright();
      const pullOk = pulled && r.tools.prybar.location === 'rides_at';
      logStep('6', 'pull_prybar_from_gears', pullOk,
        `acts=${one(pullAct)} far=${f3(x.far)} waitTicks=${waitTicks} loc=${r.tools.prybar.location}`, { walker: r.walker });
      if (!pullOk) throw new Error('STOP at Area 6 pull_prybar_from_gears');
    }

    // Walk into Gallery (Door 4 hold may wait for Gallery/Scorpion/Kings)
    await go([0, -69.2], { stop: 0.2 });
    await goThroughDoor([0, -72.0], { stop: 0.3, maxWaitLoops: 120 });
    s = await state();
    logStep('6', 'exit_keyroom', s.areaId === '7' && s.walker.z < -70.5,
      `pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}] area=${s.areaId}`, { walker: s.walker });
    if (s.areaId !== '7') throw new Error('STOP at Area 6 exit_keyroom');
  }

  // ========================== AREA 7: GALLERY & SCORPION ==========================
  {
    const sb0 = (await state()).d.setBackCount;
    await go([-1.2, -85.0], { stop: 0.35, run: true });
    await go([0, -95.2], { stop: 0.35, run: true });
    s = await state();
    let strikes = 0;
    let loops = 0;
    while (!s.m.scorpionDefeated && loops < 40) {
      loops += 1;
      if (!s.m.scorpionEmerged) {
        await go([0, -95.2], { stop: 0.35, run: true });
        await e.step(20, 4);
        s = await state();
        continue;
      }
      const sp = s.m.scorpionPosition ?? [0, -3.5, -96.0];
      const targetZ = Math.min(-72.5, sp[2] + 1.5);
      await go([sp[0], targetZ], { stop: 0.35, run: true, maxS: 15 });
      s = await state();
      const sp2 = s.m.scorpionPosition ?? sp;
      await reach('right', [sp2[0], -2.5, sp2[2]]);
      const act = await emptyHandUse('right');
      if (act.some((a) => a.action === 'strike_scorpion')) strikes += 1;
      await upright();
      await e.step(15, 4);
      s = await state();
    }
    logStep('7', 'scorpion_defeated', s.m.scorpionDefeated === true,
      `defeated=${s.m.scorpionDefeated} strikes=${strikes} loops=${loops} fightSetBacks=${s.d.setBackCount - sb0} pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}]`, { walker: s.walker });
    if (!s.m.scorpionDefeated) throw new Error('STOP at Area 7 scorpion_defeated');

    await goThroughDoor([0, -104.5], { stop: 0.3, run: true, maxWaitLoops: 100 });
    await goThroughDoor([-0.25, -105.4], { stop: 0.25, maxWaitLoops: 100 });
    s = await state();
    logStep('7', 'enter_burial', s.areaId === '8', `pos=[${f3(s.walker.x)}, ${f3(s.walker.z)}] area=${s.areaId}`, { walker: s.walker });
    if (s.areaId !== '8') throw new Error('STOP at Area 7 enter_burial');
  }

  // ========================== AREA 8: BURIAL CHAMBER ==========================
  // 1. Light burial oil
  {
    await reach('left', [-0.25, -2.5, -105.4]);
    s = await state();
    if (!s.m.burialOilLit) {
      if (kind !== 'hand') await w.use('left');
      else await emptyHandUse('left');
      await e.step(2, 2);
      s = await state();
    }
    if (!s.m.burialOilLit) {
      await reach('right', [-0.25, -2.5, -105.4]);
      await gripOrUse('right');
      await e.step(2, 2);
      s = await state();
    }
    await upright();
    logStep('8', 'light_burial_oil', s.m.burialOilLit === true, `burialOilLit=${s.m.burialOilLit} state=${s.stateId}`, { walker: s.walker });
    if (!s.m.burialOilLit) throw new Error('STOP at Area 8 light_burial_oil');
  }

  // 2. Unlock sarcophagus
  {
    await go([0, -108.5], { stop: 0.15 });
    await reach('right', [0, -2.0, -109.2]);
    let act = await emptyHandUse('right');
    s = await state();
    if (!s.m.sarcophagusUnlocked) {
      act = await gripOrUse('right');
      s = await state();
    }
    await upright();
    logStep('8', 'unlock_sarcophagus', s.m.sarcophagusUnlocked === true, `act=${one(act)} unlocked=${s.m.sarcophagusUnlocked}`, { walker: s.walker });
    if (!s.m.sarcophagusUnlocked) throw new Error('STOP at Area 8 unlock_sarcophagus');
  }

  // 3. Push sarcophagus lid
  {
    await go([-1.312, -110.25], { stop: 0.15 });
    await reach('right', [-0.75, -2.1, -110.25]);
    let act = await emptyHandUse('right');
    s = await state();
    if (s.m.sarcophagusLidOpenProgress === 0) {
      act = await gripOrUse('right');
      s = await state();
    }
    await upright();
    let t = 0;
    while (s.m.sarcophagusLidOpenProgress < 0.99 && t < 540) {
      await e.step(30, 4);
      t += 30;
      s = await state();
    }
    logStep('8', 'push_sarcophagus_lid', s.m.sarcophagusLidOpenProgress >= 0.99, `act=${one(act)} lidOpen=${f3(s.m.sarcophagusLidOpenProgress)}`, { walker: s.walker });
    if (s.m.sarcophagusLidOpenProgress < 0.99) throw new Error('STOP at Area 8 push_sarcophagus_lid');
  }

  // 4. Lift golden burial mask (wait if escape assets are still loading)
  {
    await go([-1.312, -111.0], { stop: 0.2 });
    let lifted = false;
    let lastAct = 'none';
    for (let attempt = 0; attempt < 80 && !lifted; attempt++) {
      const r = await e.report();
      const mp = r.tools.mask.position;
      await reach('right', [mp[0], mp[1], mp[2]]);
      const a = await w.grip('right', 1);
      lastAct = one(a);
      s = await state();
      if (s.m.escapeActive === true) {
        lifted = true;
        break;
      }
      // If waiting for escape assets, release, wait, step, retry
      await w.grip('right', 0);
      await upright();
      await sleep(500);
      await e.step(30, 4);
    }
    // Keep right hand closed (holding mask!) while standing upright
    await w.setHead([0, 1.6, 0]);
    await armsDown();
    await e.step(1);
    s = await state();
    logStep('8', 'lift_mask', lifted, `act=${lastAct} escapeActive=${s.m.escapeActive} maskLoc=${s.inv.mask.location}`, { walker: s.walker });
    if (!lifted) throw new Error('STOP at Area 8 lift_mask');
  }

  // ========================== AREA 9: ESCAPE TO CANYON MOUTH ==========================
  {
    const sb0 = (await state()).d.setBackCount;
    for (const pt of ESCAPE_WAYPOINTS) {
      await go(pt, { stop: 0.45, run: true, maxS: 45 });
      s = await state();
      if (s.stateId === 'escape_canyon_mouth') break;
    }
    s = await state();
    const ok = s.stateId === 'escape_canyon_mouth';
    logStep('9', 'escape_canyon_mouth', ok,
      `state=${s.stateId} area=${s.areaId} pos=[${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}] escapeSetBacks=${s.d.setBackCount - sb0}`, { walker: s.walker });
    out.completed = ok;
  }

  s = await state();
  out.setBacks = s.d.setBackCount;
  out.gameTicks = s.tick ?? 0;
  out.gameSeconds = f3((s.tick ?? 0) / hz);
  out.pageErrors = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
  out.wallSeconds = f3((Date.now() - wallStartMs) / 1000);
  console.log(`494TC[${kind}] | SUMMARY | completed=${out.completed} | setBacks=${out.setBacks} | ticks=${out.gameTicks} | gameS=${out.gameSeconds} | wallS=${out.wallSeconds} | pageErrors=${out.pageErrors} | forbidden=${out.forbiddenCalls}`);
} catch (err) {
  const s = await state().catch(() => null);
  out.error = String(err?.message ?? err).slice(0, 400);
  if (s) {
    out.setBacks = s.d.setBackCount;
    out.gameTicks = s.tick ?? 0;
    out.gameSeconds = f3((s.tick ?? 0) / hz);
    out.lastState = { areaId: s.areaId, stateId: s.stateId, walker: s.walker };
  }
  out.pageErrors = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
  out.wallSeconds = f3((Date.now() - wallStartMs) / 1000);
  console.log(`494TC[${kind}] | ERROR | ${out.error} | wallS=${out.wallSeconds} | pageErrors=${out.pageErrors}`);
} finally {
  writeOut();
  await Promise.race([e.close(), sleep(15000)]);
}

process.exit(out.completed && out.forbiddenCalls === 0 && out.pageErrors === 0 ? 0 : 1);
