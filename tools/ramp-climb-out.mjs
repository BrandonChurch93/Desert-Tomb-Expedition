#!/usr/bin/env node
// The Entry Ramp's climb back out in the escape, on the built page, by one of three ways (Rulings 538ua and 538tz,
// job 494we):
//   keys        REAL desktop keys in live Chromium: real key events (W, Shift) and mouse drags to look, the page's
//               own clock. No session is on during the climb.
//   controller  the controllers' stick in a software headset session.
//   hand        tracked hands in a software headset session (arms swung in turn).
// The software headset session is iwer 2.9.2: simulated, never a real Quest 3.
//
// The start is SEEDED, the same for all three, and every row says so: no desktop way sets a state, so the state is
// set in a software headset session: the test takes the clock, the escape's numbers before the lift are set as the
// Escape owner's own tools set them, the ramp's own numbers are set as a walker who came down the ramp leaves them
// (stone pressed by the pry bar, brazier and wall torches lit), the mask is lifted by the real right hand at the
// sarcophagus, and the walker is put just inside the Hall of Pillars doorway. From there on nothing is set.
//   keys: the session is LEFT and the clock is given back by `sessionTestRelease` (src/capture/interface.ts); the
//   page steps by its own clock and only real keys and the mouse move the walker.
//   controller, hand: the session stays on and its frames step the ticks.
// The way: from the hall doorway up the ramp, through the top doorway, out to the tomb front.
// The camp's torch and belt tools are not carried (they stay at the camp); the mask is in the hand.
// Measure only: reads window.__DTE__.state() and the page's own scene.userData.escapeNightBlend; no picture is saved
// or opened; no file of the repo is changed; the record goes to out/work/ramp-three/climb-out-<way>-<label>.json.
//
//   node tools/ramp-climb-out.mjs <label> <keys|controller|hand> [run|walk]     run is the default
//   RAMP_SIZE=64x36 makes the page small for the session ways (the state is measured, not the picture);
//   the keys way always uses the usual 320x180 (its drags are in that page's pixels).
//   RAMP_LIFT_WAIT_S=420 is the longest the tool waits, once, for the escape's gate before it tries the lift again
//   (job 494xd): a lift try that is told to wait ("Escape route settling") has started the group gallery_kings_far;
//   the tool then only reads deferredLoadStatus() until the groups escape and gallery_kings_far are ready. On a
//   64x36 page that took about 217 s on this machine (MEASURED Dec 23), far more than the 40 tries of before.
//   RAMP_LIFT_ONLY=1 stops the run after the lift (job 494xp): the lift's rows and the page errors are told, the walker
//   is not put at the hall doorway and no climb is made. For a lift proof inside a time limit (tracked hands).
//
// Machine note: one browser-backed run at a time; read MemAvailable first (about 3,000 MB wanted).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer, yawQuat } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const label = process.argv[2] ?? 'run';
const WAY_BY = ['keys', 'controller', 'hand'].includes(process.argv[3]) ? process.argv[3] : null;
if (!WAY_BY) { console.error('say the way: node tools/ramp-climb-out.mjs <label> <keys|controller|hand> [run|walk]'); process.exit(2); }
const RUN = process.argv[4] !== 'walk';
const SIZE = WAY_BY !== 'keys' && process.env.RAMP_SIZE ? process.env.RAMP_SIZE.split('x').map(Number) : null;
const KIND = { keys: 'desktop keys', controller: 'controllers', hand: 'tracked hands' }[WAY_BY];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LIFT_WAIT_S = Number(process.env.RAMP_LIFT_WAIT_S || 420);
const LIFT_ONLY = process.env.RAMP_LIFT_ONLY === '1';
const f3 = (v) => Math.round(v * 1000) / 1000;
const config = loadConfig({ quiet: true });
const hz = config.clock.tickHz;
const out = { label, way: WAY_BY, pace: RUN ? 'run' : 'walk', rows: [] };
const row = (step, ok, value) => { out.rows.push({ step, kind: KIND, ok, value }); console.log(`CLIMB | ${step} | ${KIND} | ${ok === null ? 'NOTE' : ok ? 'PASS' : 'FAIL'} | ${value}`); };

// The escape's numbers before the lift: word for word from the Escape owner's tools/test-escape-unbroken-three-modes.mjs.
const PRE_LIFT_MECH = {
  doorSealBrushed: true, doorSunDiscFitted: true, doorSunDiscTurned: true, tombDoorOpenProgress: 1,
  pillarsFarDoorOpenProgress: 1, bridgeSwingProgress: 1, keyRoomGearsJammed: true, keyRoomDoorsDropped: false,
  keyRoomDoorsLockedOpen: true, keyRoomDoorDropProgress: 0, burialOilLit: true, burialOilFireProgress: 1,
  sarcophagusUnlocked: true, sarcophagusLidOpenProgress: 1,
};
// The ramp as a walker who came down it leaves it (tools/ramp-keys-page.mjs and tools/ramp-three-emu.mjs play these).
const RAMP_PLAYED = { dartStonePressed: true, dartsFired: true, rampBrazierLit: true, rampWallTorchesLit: [true, true, true] };
const START = [0, -29.5]; // just inside the Hall of Pillars doorway (the ramp's foot is z -28)
const TOMB_FRONT = [0.043, 16.882]; // the state table's escape_tomb_front
const WAY = [
  ['hall doorway', [0, -27.5]], ['ramp, a quarter up', [0, -21]], ['ramp, half way (state table escape_ramp_run)', [0, -14]], ['ramp, beside the stone', [0, -7.8]],
  ['ramp top', [0, -2.4]], ['top doorway', [0, 0.2]], ['outside the doorway', [0, 2.5]], ['court', [0, 9.0]], ['tomb front (state table escape_tomb_front)', TOMB_FRONT],
];

// The night of the escape, read from the page itself: three.js tells `__THREE_DEVTOOLS__` of every Scene it makes; the
// escape writes its night blend to `scene.userData.escapeNightBlend` (src/world/escape/nightSky.ts). Read only.
const onPage = (page) => page.addInitScript(() => {
  const scenes = []; window.__RAMP_SCENES__ = scenes;
  const hub = new EventTarget();
  hub.addEventListener('observe', (ev) => { const o = ev.detail; if (o && o.isScene) scenes.push(o); });
  window.__THREE_DEVTOOLS__ = hub;
});
const e = await openEmulator(SIZE ? { tier: 'rough', width: SIZE[0], height: SIZE[1], onPage } : { tier: 'rough', onPage });
out.code = e.code;
const page = e.page;
const call = (n, ...aa) => page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const state = () => page.evaluate(() => {
  const s = window.__DTE__.state();
  const v = (window.__RAMP_SCENES__ || []).map((sc) => (sc.userData ? sc.userData.escapeNightBlend : undefined)).filter((x) => typeof x === 'number');
  return {
    tick: s.tick, areaId: s.areaId, stateId: s.stateId, walker: { x: s.walker.x, y: s.walker.y, z: s.walker.z, yaw: s.walker.yaw },
    setBacks: s.danger.setBackCount, lastSetBack: s.danger.lastSetBack ? s.danger.lastSetBack.id : null,
    escape: s.mechanisms.escapeActive, furthest: s.mechanisms.escapeFurthestRoom, sandRamp: s.mechanisms.escapeSandLevelM.ramp, sandHall: s.mechanisms.escapeSandLevelM.pillars,
    heap: s.mechanisms.escapeTombFrontCollapseProgress, door: s.mechanisms.tombDoorOpenProgress, mask: s.tools.inventory.mask ? s.tools.inventory.mask.location : null,
    night: v.length ? Math.max(...v) : null,
  };
});
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---- the keys way: real key events and mouse drags ---------------------------------------------------------------------
let dragSign = -1; // yaw change for a drag to the right: found on the first drag
let dragKnown = false;
const drag = async (px) => {
  let left = Math.round(px);
  while (left !== 0) {
    const step = Math.max(-140, Math.min(140, left));
    const x0 = step > 0 ? 20 : 300;
    await page.mouse.move(x0, 90);
    await page.mouse.down();
    await page.mouse.move(x0 + step, 90, { steps: 2 });
    await page.mouse.up();
    left -= step;
  }
};
const held = new Set();
const key = async (code, down) => { if (down && !held.has(code)) { await page.keyboard.down(code); held.add(code); } else if (!down && held.has(code)) { await page.keyboard.up(code); held.delete(code); } };
const stopKeys = async () => { await key('KeyW', false); await key('ShiftLeft', false); };
/** By W (Shift to run) to within `stop` metres of [x, z], steering by mouse drags; the page's own clock. */
const keysTo = async (p, stop) => {
  let q = await state(); const t0 = q.tick;
  let best = Infinity; let bestTick = q.tick; let heldHere = false; let sandMax = q.sandRamp;
  for (;;) {
    q = await state();
    sandMax = Math.max(sandMax, q.sandRamp);
    const dx = p[0] - q.walker.x; const dz = p[1] - q.walker.z; const d = Math.hypot(dx, dz);
    if (d <= stop) break;
    if (d < best - 0.01) { best = d; bestTick = q.tick; }
    if (q.tick - bestTick > 4 * hz) { heldHere = true; break; } // held by a solid, or set back and coming no nearer
    const err = wrap(Math.atan2(-dx, -dz) - q.walker.yaw);
    if (Math.abs(err) > 0.03) {
      if (Math.abs(err) > 0.25) await key('KeyW', false);
      await drag((err / 0.0025) * dragSign);
      if (!dragKnown) { await sleep(200); const q2 = await state(); const got = wrap(q2.walker.yaw - q.walker.yaw); if (Math.abs(got) > 0.005) { if (Math.sign(got) !== Math.sign(err)) dragSign = -dragSign; dragKnown = true; } continue; }
    }
    if (Math.abs(err) <= 0.25) { await key('KeyW', true); await key('ShiftLeft', RUN); }
    await sleep(40);
  }
  q = await state();
  return { ticks: q.tick - t0, held: heldHere, sandMax };
};

// ---- the session ways: the controllers' stick, or tracked hands swung in turn -------------------------------------------
const w = wearer(e, config);
const BRISK = { amp: 0.3, periodS: 0.5 };
const GENTLE = { amp: 0.2, periodS: 1.0 };
let swingT = 0;
const restAt = (side, off, local) => {
  const fx = -Math.sin(local); const fz = -Math.cos(local); const rx = Math.cos(local); const rz = -Math.sin(local);
  return [w.head.p[0] + rx * 0.25 * side + fx * (0.1 + off), 1.0, w.head.p[2] + rz * 0.25 * side + fz * (0.1 + off)];
};
const armsDown = async () => { const l = w.head.yaw; await e.set({ left: { p: restAt(-1, 0, l), q: yawQuat(l) }, right: { p: restAt(1, 0, l), q: yawQuat(l) } }); };
/** Tracked hands: looks toward the point and swings the arms in turn along the gaze, a tick a frame. */
const swingTo = async (p, stop) => {
  let ticks = 0; let best = Infinity; let bestTick = 0; let heldHere = false; let sandMax = 0;
  let r = await e.report();
  while (ticks < 120 * hz) {
    const dx = p[0] - r.walker.x; const dz = p[1] - r.walker.z; const d = Math.hypot(dx, dz);
    if (d < stop) break;
    if (d < best - 0.004) { best = d; bestTick = ticks; }
    if (ticks - bestTick > 2 * hz) { heldHere = true; break; } // held by a solid, or set back
    const local = Math.atan2(-dx, -dz) - r.rig.yaw;
    await w.setHead(w.head.p, local, 0);
    const g = RUN && d > 1.2 ? BRISK : GENTLE;
    for (let i = 0; i < (d > 1.2 ? 6 : 2); i++) {
      const sw = g.amp * Math.sin((2 * Math.PI * swingT) / (g.periodS * hz)); swingT += 1;
      await e.set({ left: { p: restAt(-1, sw, local), q: yawQuat(local) }, right: { p: restAt(1, -sw, local), q: yawQuat(local) } });
      await e.step(1); ticks += 1;
    }
    r = await e.report();
    sandMax = Math.max(sandMax, (await state()).sandRamp);
  }
  await armsDown();
  await e.step(Math.round(hz / 2), 4); ticks += Math.round(hz / 2);
  return { ticks, held: heldHere, sandMax };
};
const stickTo = async (p, stop) => {
  const g = await w.walkTo(p, { stop, run: RUN });
  await armsDown(); await e.step(2, 2);
  const q = await state();
  return { ticks: g.ticks + 2, held: g.left > stop + 0.2, sandMax: q.sandRamp };
};
const go = WAY_BY === 'keys' ? keysTo : WAY_BY === 'hand' ? swingTo : stickTo;
const HOW = WAY_BY === 'keys' ? (RUN ? 'real keys W + Shift, mouse drags to look, the page\'s own clock' : 'real key W, mouse drags to look, the page\'s own clock')
  : WAY_BY === 'hand' ? (RUN ? 'arms in turn 0.30 m twice a second' : 'arms in turn 0.20 m once a second') : (RUN ? 'stick pressed in' : 'stick');

try {
  while (await page.evaluate(() => !!document.getElementById('loading'))) await sleep(500);
  // ---- the SEEDED start, in a software headset session ------------------------------------------------------------------
  await e.enter();
  if (WAY_BY === 'hand') await w.setMode('hand', {});
  await w.setHead([0, 1.6, 0], 0);
  await armsDown();
  await e.step(1);
  let sets = 0;
  const put = async (x, z, yaw) => { sets += 1; await w.setHead([0, 1.6, 0], 0); await e.step(1); const ok = await e.place(x, z, yaw); await e.step(1); return ok; };
  sets += 1; await call('ensureDeferredForZ', -110); await call('waitForDeferredLoads');
  sets += 1; const okMech = await e.mech({ ...PRE_LIFT_MECH, ...RAMP_PLAYED });
  const okPut1 = await put(-0.85, -110.5, -Math.PI / 2);
  await e.step(8, 4);
  let s = await state(); let tries = 0;
  const lift = WAY_BY === 'hand' ? (v) => ({ pinch: v }) : (v) => ({ squeeze: v, trigger: 0 });
  // each try of the lift is recorded: the tick, and the actions the page's own step gave back for it
  const liftTries = []; const liftWall0 = Date.now(); let liftWait = null;
  for (; tries < 40 && !s.escape; tries++) {
    const before = (await e.report()).actions.length;
    await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], ...lift(0) } });
    await e.step(4, 4);
    await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], ...lift(1) } });
    await e.step(4, 4);
    s = await state();
    liftTries.push({ try: tries + 1, tick: s.tick, wallS: f3((Date.now() - liftWall0) / 1000), actions: (await e.report()).actions.slice(before).map((x) => (typeof x === 'string' ? x : x.action ?? JSON.stringify(x))) });
    if (s.escape) break;
    // ---- the wait for the escape gate: read only (job 494xd). Once, after the first try that was told to wait.
    if (!liftWait && liftTries[liftTries.length - 1].actions.includes('lift_mask_waiting')) {
      const ready = async () => { const st = await call('deferredLoadStatus'); const g = (id) => st.find((x) => x.id === id)?.ready === true; return { escape: g('escape'), kingsFar: g('gallery_kings_far') }; };
      const w0 = Date.now(); let g = await ready(); let waited = 0;
      await e.set({ right: { p: [0.0, 0.85, -0.75], q: [0, 0, 0, 1], ...lift(0) } });
      while (!(g.escape && g.kingsFar) && Date.now() - w0 < LIFT_WAIT_S * 1000) { await e.step(4, 4); waited += 4; await sleep(500); g = await ready(); }
      liftWait = { afterTry: tries + 1, wallS: f3((Date.now() - w0) / 1000), ticks: waited, escapeReady: g.escape, kingsFarReady: g.kingsFar };
    }
    // ---- the wait ends
    await sleep(500);
  }
  out.liftTries = liftTries; out.liftWait = liftWait;
  let liftNote = `mask lifted by the real right hand at the sarcophagus (${WAY_BY === 'hand' ? 'pinch' : 'squeeze'}, try ${tries + 1}): mask ${s.mask}`;
  if (!s.escape) { sets += 1; await e.mech({ maskLifted: true, escapeActive: true }); liftNote = `the hand's lift did not come in ${tries} tries; escape SET by patch (no mask in the hand)`; }
  {
    // the tries, told in runs of the same answer
    const runs = [];
    for (const x of liftTries) { const a = x.actions.join('+') || 'no action'; const last = runs[runs.length - 1]; if (last && last.a === a) { last.to = x.try; last.tickTo = x.tick; last.wallTo = x.wallS; } else runs.push({ a, from: x.try, to: x.try, tickFrom: x.tick, tickTo: x.tick, wallFrom: x.wallS, wallTo: x.wallS }); }
    row('the mask lift, try by try (same pose each try: right hand at [0, 0.85, -0.75] of the floor space, shut after 4 ticks open; half a second of wall time between tries)', null,
      runs.map((r) => `${r.from === r.to ? `try ${r.from}` : `tries ${r.from} to ${r.to}`}: ${r.a} (tick ${r.tickFrom}${r.to > r.from ? ` to ${r.tickTo}` : ''}; ${r.wallFrom}${r.to > r.from ? ` to ${r.wallTo}` : ''} s of wall time after the first try began)`).join(' | ')
        + (liftWait ? ` | after try ${liftWait.afterTry} the tool waited ${liftWait.wallS} s of wall time (${liftWait.ticks} ticks, hand open, nothing set) for the escape's gate, read by deferredLoadStatus(): group escape ${liftWait.escapeReady ? 'ready' : 'NOT ready'}, group gallery_kings_far ${liftWait.kingsFarReady ? 'ready' : 'NOT ready'} at its end` : ' | no wait was needed'));
  }
  if (LIFT_ONLY) row('the run stops after the lift (RAMP_LIFT_ONLY=1): the walker is not put at the hall doorway, no climb is made', liftTries.some((x) => x.actions.includes('lift_mask')) && s.escape === true && s.mask === 'main_hand', `lifted by the hand itself: ${liftTries.some((x) => x.actions.includes('lift_mask'))}; escapeActive ${s.escape}; mask ${s.mask}; tries ${liftTries.length}; set calls so far ${sets}`); else {
  const okPut2 = await put(START[0], START[1], Math.PI);
  await armsDown();
  await e.step(4, 4);
  if (WAY_BY === 'keys') await e.exit();
  s = await state();
  const presenting = (await e.report()).presenting;
  row(`SEEDED start just inside the Hall of Pillars doorway, the escape begun${WAY_BY === 'keys' ? ', the session left' : ''}`, okMech && okPut1 && okPut2 && s.escape === true && s.areaId === '4' && presenting === (WAY_BY !== 'keys'),
    `set in a software headset session (iwer ${e.version}, ${WAY_BY === 'hand' ? 'tracked hands' : 'controllers'}; simulated, not a real Quest 3), ${sets} set calls: ${liftNote}; walker put at [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}] looking out, area ${s.areaId}; escapeActive ${s.escape}; furthest room ${s.furthest}; sand hall ${f3(s.sandHall)} m, ramp ${f3(s.sandRamp)} m; door slab ${f3(s.door)}; stone pressed, brazier and three wall torches lit (set); session presenting ${presenting}; torch and belt tools not carried`);

  if (WAY_BY === 'keys') {
    // ---- the clock: held after the seeded start, then given back --------------------------------------------------------
    const t0 = s.tick; const z0 = s.walker.z;
    await key('KeyW', true); await key('ShiftLeft', RUN);
    await sleep(2000);
    await stopKeys();
    const h = await state();
    row('after the seeded start the clock stays held: W held 2 s of wall time moves nothing', h.tick === t0 && h.walker.z === z0, `ticks ${h.tick - t0}, walker moved ${f3(Math.abs(h.walker.z - z0))} m`);
    const released = await call('sessionTestRelease');
    const releasedAgain = await call('sessionTestRelease');
    row('sessionTestRelease gives the clock back to the page (a second call does nothing)', released === true && releasedAgain === false, `first call ${released}, second call ${releasedAgain}`);
  }

  // ---- the climb, by the way alone: nothing set from here on ------------------------------------------------------------
  const wall0 = Date.now();
  const a = await state();
  const stops = []; const nights = [['start', a.night]];
  let stuck = 0; let setBacks = 0; let lastSb = a.setBacks; let sandMax = a.sandRamp; let metres = 0; let prev = a.walker; let moved = 0;
  for (const [name, p] of WAY) {
    const g = await go(p, 0.4);
    moved += g.ticks;
    const q = await state();
    sandMax = Math.max(sandMax, g.sandMax, q.sandRamp);
    const sbNew = q.setBacks - lastSb; lastSb = q.setBacks; setBacks += sbNew;
    const left = Math.hypot(p[0] - q.walker.x, p[1] - q.walker.z);
    const ok = !g.held && left <= 0.6;
    if (!ok) stuck += 1;
    metres += Math.hypot(q.walker.x - prev.x, q.walker.z - prev.z); prev = q.walker;
    nights.push([name, q.night]);
    stops.push(`${name} [${p[0]}, ${p[1]}]: ${ok ? 'reached' : `NOT reached, ${f3(left)} m short, walker held at [${f3(q.walker.x)}, ${f3(q.walker.y)}, ${f3(q.walker.z)}]`}, tick +${q.tick - a.tick}, area ${q.areaId}, ramp sand ${f3(q.sandRamp)} m, night blend ${q.night === null ? 'not readable' : f3(q.night)}${sbNew ? `, SET-BACK ${q.lastSetBack}` : ''}`);
    if (!ok) break;
  }
  if (WAY_BY === 'keys') { await stopKeys(); await sleep(300); }
  s = await state();
  const wallS = (Date.now() - wall0) / 1000;
  const ticks = s.tick - a.tick;
  const outAt = Math.hypot(s.walker.x - TOMB_FRONT[0], s.walker.z - TOMB_FRONT[1]);
  out.climb = { metres: f3(metres), ticks, gameSeconds: f3(ticks / hz), wallSeconds: f3(wallS), outAtM: f3(outAt), stuck, setBacks, sandMaxM: f3(sandMax), stateId: s.stateId };
  row('the climb back out, hall doorway to the tomb front', stuck === 0 && setBacks === 0 && outAt <= 0.6 && s.escape === true && ticks > 0,
    `${HOW}: ${f3(metres)} m (straight between the stops) in ${ticks} ticks = ${f3(ticks / hz)} s of the game (${f3(wallS)} s of wall time on this machine, which draws by software) from [${f3(a.walker.x)}, ${f3(a.walker.y)}, ${f3(a.walker.z)}] to [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], area ${s.areaId}, state ${s.stateId}; came out at the tomb front: ${outAt <= 0.6} (${f3(outAt)} m from the state table's point); sticking places ${stuck}; set-backs ${setBacks}; ramp sand at most ${f3(sandMax)} m (eye height 1.65 m); furthest room ${s.furthest}; door heap fallen behind ${f3(s.heap)}; mask ${s.mask}; set calls on the climb 0`);
  {
    const vals = nights.map((x) => x[1]); const readable = vals.every((v) => typeof v === 'number');
    row('at night (the page\'s own scene.userData.escapeNightBlend, read at the start and at each stop)', readable && vals.every((v) => v >= 0.99) ? true : null,
      readable ? `at the start ${f3(vals[0])}; lowest ${f3(Math.min(...vals))}, highest ${f3(Math.max(...vals))} over ${vals.length} readings; at the tomb front ${f3(vals[vals.length - 1])} (1 = full night)` : `not readable: ${JSON.stringify(nights)}`);
    out.nights = nights;
  }
  row('the stops', null, stops.join(' | '));
  } // ---- RAMP_LIFT_ONLY: the climb is left out to here
  out.pageErrors = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
  console.log(`CLIMB | page errors | - | ${out.pageErrors === 0 ? 'PASS' : 'FAIL'} | ${out.pageErrors}${out.pageErrors ? ' ' + e.consoleLines.filter((l) => l.startsWith('[pageerror]')).slice(0, 3).join(' / ').slice(0, 400) : ''}`);
} catch (err) {
  out.error = String(err?.stack ?? err?.message ?? err).slice(0, 600);
  console.log(`CLIMB | ERROR | - | FAIL | ${out.error}`);
} finally {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'work', 'ramp-three');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `climb-out-${WAY_BY}-${label}.json`), JSON.stringify(out, null, 1));
  await Promise.race([e.close(), sleep(15000)]);
}
process.exit(out.error || out.pageErrors || out.rows.some((r) => r.ok === false) ? 1 : 0);
