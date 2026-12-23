#!/usr/bin/env node
// The Entry Ramp's steps in the software headset session (iwer 2.9.2; the emulator is never a headset), by
// controllers and by tracked hands, on the built page. A spot-check beside the Node table
// (src/world/ramp/rampThreeInputs.test.ts). Measure only: no picture is saved or opened, no file of the repo is
// changed; the record goes to out/work/ramp-three/emu-<label>.json (git-ignored) and the rows to the console.
//
//   node tools/ramp-three-emu.mjs <label> [all | controller,hand,escape,stepback]
//     the step rows. SEEDED where a row says so (the walker put at a place, numbers of the mechanisms set).
//   node tools/ramp-three-emu.mjs <label> whole:controller
//   node tools/ramp-three-emu.mjs <label> whole:hand
//     one whole way from the camp's start through the tomb door down into the hall by that input alone, in a
//     session of its own, with nothing set and nothing patched: the walker is put nowhere, no number of the
//     mechanisms is set and no section is asked for by the run (it only waits). The run fails if it tries to.
//
// Machine note: one browser-backed run at a time; read MemAvailable first (about 3,000 MB wanted).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEmulator, wearer, yawQuat, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { loadConfig } from './lib/config.mjs';

const label = process.argv[2] ?? 'run';
const onlyList = (process.argv[3] ?? 'all').split(',');
const want = (name) => onlyList.includes('all') || onlyList.includes(name);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const config = loadConfig({ quiet: true });
const hz = config.clock.tickHz;
const f3 = (v) => Math.round(v * 1000) / 1000;
const out = { label, rows: [] };
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'out', 'work', 'ramp-three');
const writeOut = () => { mkdirSync(OUT_DIR, { recursive: true }); writeFileSync(join(OUT_DIR, `emu-${label}.json`), JSON.stringify(out, null, 1)); };
/** whole:controller or whole:hand: one whole way by that input, nothing set and nothing patched. */
const WHOLE = /^whole:(controller|hand)$/.exec(onlyList[0] ?? '')?.[1] ?? null;
if (onlyList.some((n) => n.startsWith('whole')) && (!WHOLE || onlyList.length !== 1)) { console.error('a whole way is run alone: whole:controller or whole:hand'); process.exit(2); }
const row = (step, kind, ok, value) => { out.rows.push({ step, kind, ok, value }); console.log(`EMU | ${step} | ${kind} | ${ok === null ? 'NOTE' : ok ? 'PASS' : 'FAIL'} | ${value}`); };
const one = (actions) => (actions.length ? actions.map((x) => x.action).join('+') : 'none');

const STONE = { centre: [0.45, -0.914, -7.797], size: [1.4, 0.12, 0.9] };
const STONE_EDGE = [0.45, -6.549];
const TORCH_FIRE = [[-2.15, 0.819, -15.219], [2.15, 0.198, -20.18], [-2.15, -0.422, -25.142]];
const torchSpot = (i) => [TORCH_FIRE[i][0] > 0 ? TORCH_FIRE[i][0] - 0.7 : TORCH_FIRE[i][0] + 0.7, TORCH_FIRE[i][2]];

const e = await openEmulator({ tier: 'rough' });
out.code = e.code;
const call = (n, ...aa) => e.page.evaluate(([nn, x]) => window.__DTE__[nn](...x), [n, aa]);
const w = wearer(e, config);
const state = async () => { const s = await call('state'); return { m: s.mechanisms, d: s.danger, stateId: s.stateId, areaId: s.areaId, walker: s.walker, inv: s.tools.inventory }; };
const REST = { left: [-0.25, 1.0, -0.1], right: [0.25, 1.0, -0.1] };
const hands = async (dl, dr) => e.set({ left: { p: [REST.left[0], REST.left[1], REST.left[2] + dl] }, right: { p: [REST.right[0], REST.right[1], REST.right[2] + dr] } });
/** The walker put at a place looking along `yaw` of the world: the head is first set straight in its own space, so
 * the rig's turn is the walker's and the hands' own -z is the way the head looks (sessionPlace keeps the head's turn). */
const put = async (x, z, yaw) => { await w.setHead([0, 1.6, 0], 0); await e.step(1); const ok = await e.place(x, z, yaw); await e.step(1); return ok; };
/** Arms swung in turn along the gaze for `ticks` ticks (one frame a tick); stops early when `until` says so. */
const swing = async (ticks, amp, periodS, until) => {
  let t = 1;
  for (; t <= ticks; t += 1) {
    const s = amp * Math.sin((2 * Math.PI * t) / (periodS * hz));
    await hands(s, -s);
    await e.step(1);
    if (until && t % 6 === 0 && (await until())) break;
  }
  await hands(0, 0);
  await e.step(Math.round(hz / 2), 4);
  return Math.min(t, ticks);
};
const section = async (name, fn) => { try { await fn(); } catch (err) { row(name, '-', false, `ERROR ${String(err?.message ?? err).slice(0, 240)}`); } };

// ================================= one whole way, nothing set and nothing patched ====================================
// The camp's start, the tools by the hand, the lamp, the canyon, the seal, the slab, the stone pressed standing with
// the bar on the belt, and the whole descent through the lower doorway into the hall: by controllers or by tracked
// hands alone, in a session of its own. The walker's place, the mechanisms and the sections are the page's own.
if (WHOLE) {
  const kind = WHOLE;
  const kindName = kind === 'hand' ? 'tracked hands' : 'controllers';
  let forbidden = 0;
  e.place = async () => { forbidden += 1; throw new Error('nothing set: the walker is put nowhere in this run'); };
  e.mech = async () => { forbidden += 1; throw new Error('nothing patched: no number of the mechanisms is set in this run'); };
  const BRISK = { amp: 0.3, periodS: 0.5 };
  const GENTLE = { amp: 0.2, periodS: 1.0 };
  let swingT = 0;
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  /** A resting hand beside the head, `off` metres further along the gaze: in the session's own floor space. */
  const restAt = (side, off, local) => {
    const fx = -Math.sin(local); const fz = -Math.cos(local); const rx = Math.cos(local); const rz = -Math.sin(local);
    return [w.head.p[0] + rx * 0.25 * side + fx * (0.1 + off), 1.0, w.head.p[2] + rz * 0.25 * side + fz * (0.1 + off)];
  };
  const armsDown = async () => { const l = w.head.yaw; await e.set({ left: { p: restAt(-1, 0, l), q: yawQuat(l) }, right: { p: restAt(1, 0, l), q: yawQuat(l) } }); };
  /** Tracked hands: looks toward the point and swings the arms in turn along the gaze, a tick a frame; the brisk
   * swing far off, the gentle one for the last 1.2 m; aims again every 6th tick (every 2nd on the last 1.2 m). */
  const swingTo = async (point, { stop = 0.3, run = false, maxS = 120 } = {}) => {
    let ticks = 0; let best = Infinity; let bestTick = 0;
    let r = await e.report();
    while (ticks < maxS * hz) {
      const dx = point[0] - r.walker.x; const dz = point[1] - r.walker.z; const d = Math.hypot(dx, dz);
      if (d < stop) break;
      if (d < best - 0.004) { best = d; bestTick = ticks; }
      if (ticks - bestTick > 2 * hz) break; // held by a solid
      const local = Math.atan2(-dx, -dz) - r.rig.yaw;
      await w.setHead(w.head.p, local, 0);
      const g = run && d > 1.2 ? BRISK : GENTLE;
      for (let i = 0; i < (d > 1.2 ? 6 : 2); i++) {
        const sw = g.amp * Math.sin((2 * Math.PI * swingT) / (g.periodS * hz)); swingT += 1;
        await e.set({ left: { p: restAt(-1, sw, local), q: yawQuat(local) }, right: { p: restAt(1, -sw, local), q: yawQuat(local) } });
        await e.step(1); ticks += 1;
      }
      r = await e.report();
    }
    await armsDown();
    await e.step(Math.round(hz / 2), 4); ticks += Math.round(hz / 2);
    r = await e.report();
    return { ticks, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z) };
  };
  /** Walks to [x, z] by this run's own input. Returns the ticks, the straight metres between its ends, what is left. */
  const go = async (point, o = {}) => {
    const a = (await e.report()).walker;
    const g = kind === 'hand' ? await swingTo(point, o) : await w.walkTo(point, { stop: o.stop ?? 0.3, run: !!o.run });
    if (kind !== 'hand') { await armsDown(); await e.step(2, 2); g.ticks += 2; }
    return { ...g, metres: dist2(a, g.walker) };
  };
  /** A hand put at a place of the world; the head bends to BENT_HEAD_M when the place is beyond an arm (ARM_M) upright. */
  const reach = async (side, point) => {
    await w.lookAt(point);
    await w.setHead([0, 1.6, 0]);
    let far = await w.hand(side, point);
    let bent = false;
    if (far > ARM_M) { bent = true; await w.setHead([0, BENT_HEAD_M, 0]); far = await w.hand(side, point); }
    await e.step(1);
    return { far, bent };
  };
  const upright = async () => { await w.setHead([0, 1.6, 0]); await armsDown(); await e.step(1); };
  /** The empty hand's use: a controller's trigger pressed and let go; a tracked hand's pinch shut and opened. */
  const emptyHandUse = async (side) => (kind === 'hand' ? [...(await w.grip(side, 1)), ...(await w.grip(side, 0))] : await w.use(side));
  const reachNote = (x) => `${f3(x.far)} m from the head${x.bent ? ` (head bent to ${BENT_HEAD_M} m)` : ''}`;
  let allOk = true;
  const wrow = (step, ok, value) => { allOk = allOk && ok; row(`nothing set: ${step}`, kindName, ok, value); };
  try {
    while (await e.page.evaluate(() => !!document.getElementById('loading'))) await sleep(500);
    await e.enter();
    if (kind === 'hand') await w.setMode('hand', {});
    await w.setHead([0, 1.6, 0], 0);
    await armsDown();
    await e.step(1);
    const s0 = await state();
    const start = { ...s0.walker };
    const mode = await e.page.evaluate(() => window.__EMU__.primaryInputMode);
    wrow('the start', s0.d.setBackCount === 0 && s0.areaId === '1' && s0.inv.torch.location !== 'other_hand' && !s0.m.doorSunDiscTurned,
      `input ${mode}; walker where the page put it [${f3(start.x)}, ${f3(start.y)}, ${f3(start.z)}], area ${s0.areaId}; both hands empty; door seal not turned; set-backs 0`);

    // ---- the camp, by the hand: the pry bar and the disc to the belt, the torch kept in the left hand ----------------
    const notes = []; let campOk = true; let campTicks = 0;
    for (const [tool, side, keep] of [['prybar', 'right', false], ['disc', 'right', false], ['torch', 'left', true]]) {
      let r = await e.report();
      const p = r.tools[tool].position; const point = [p[0], p[1] + 0.03, p[2]];
      if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.55) campTicks += (await go([point[0], point[2]], { stop: 0.4 })).ticks;
      const x = await reach(side, point);
      const took = one(await w.grip(side, 1));
      r = await e.report();
      let note = `${tool}: ${side} hand ${reachNote(x)}, ${took} -> ${r.tools[tool].location}`;
      let ok = x.far <= ARM_M && r.tools[tool].location === (side === 'right' ? 'main_hand' : 'other_hand');
      await w.setHead([0, 1.6, 0]);
      if (!keep) {
        const far = await w.hand(side, [r.walker.x, r.walker.y + 0.9, r.walker.z]);
        await e.step(1);
        const let_go = one(await w.grip(side, 0));
        r = await e.report();
        note += `; opened at the waist (${f3(far)} m from the head): ${let_go} -> ${r.tools[tool].location}`;
        ok = ok && r.tools[tool].location === 'rides_at';
      }
      await upright();
      campOk = campOk && ok;
      notes.push(note);
    }
    wrow('camp tools by the hand', campOk, `${notes.join(' | ')}; walked ${campTicks} ticks between them`);

    // ---- the torch lit at the lamp on the table ---------------------------------------------------------------------
    {
      const g = await go([24.795, 52.949], { stop: kind === 'hand' ? 0.25 : 0.1 });
      const x = await reach('left', [24.36, -0.2, 52.154]);
      let r = await e.report();
      // the torch's head at the flame lights it by the touch alone, for a controller's hand as for a tracked one;
      // a controller's trigger is pressed only if the touch has not lit it
      let litBy = 'the hand at the flame, by the touch';
      if (!r.tools.torch.lit && kind !== 'hand') litBy = `trigger: ${one(await w.use('left'))}`;
      if (!r.tools.torch.lit && kind === 'hand') await e.step(2, 2);
      r = await e.report();
      await upright();
      wrow('torch lit at the lamp', r.tools.torch.lit === true && x.far <= ARM_M, `stood ${f3(g.left)} m from the lamp stand point; left hand ${reachNote(x)}: ${litBy} -> lit ${r.tools.torch.lit}`);
    }

    // ---- the canyon to the tomb door --------------------------------------------------------------------------------
    {
      let ticks = 0; let metres = 0; let leftMax = 0;
      for (const p of [[4.589, 28.553], [0, 22], [0, 10], [0, 7], [0, 1.1]]) { const g = await go(p, { stop: 0.3, run: true }); ticks += g.ticks; metres += g.metres; leftMax = Math.max(leftMax, g.left); }
      const s = await state();
      wrow('camp to the tomb door', s.areaId === '2' && leftMax < 0.45 && s.d.setBackCount === 0 && s.m.tombDoorOpenProgress === 0,
        `${kind === 'hand' ? 'arms in turn 0.30 m twice a second' : 'stick pressed in'}: ${f3(metres)} m (straight between the stops) in ${ticks} ticks (${f3(ticks / hz)} s) to [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], area ${s.areaId}; farthest left at a stop ${f3(leftMax)} m; slab shut (progress ${s.m.tombDoorOpenProgress}); set-backs ${s.d.setBackCount}`);
    }

    // ---- the seal by the empty right hand (the disc on the belt), then the slab by the page's own ticks ---------------
    {
      await go([0, 0.85], { stop: 0.1 });
      await w.look(0);
      const x = await reach('right', [0, 0.9, 0.5]);
      const acts = one(await emptyHandUse('right'));
      await upright();
      await w.look(0);
      let s = await state();
      const turned = s.m.doorSunDiscTurned === true;
      let ticks = 0; let waits = 0;
      // the door before a section stays shut until that section is ready (Ruling 538pa): the run only waits
      while (s.m.tombDoorOpenProgress < 0.85 && ticks < 60 * hz) { await e.step(40, 4); ticks += 40; s = await state(); if (s.m.tombDoorOpenProgress === 0) { await sleep(500); waits += 1; } }
      wrow('seal turned by the empty right hand, slab down', turned && s.m.tombDoorOpenProgress >= 0.85 && x.far <= ARM_M,
        `right hand ${reachNote(x)} at the socket, ${kind === 'hand' ? 'pinch shut and opened' : 'trigger'}: ${acts}; disc ${s.inv.disc.location}; slab progress ${f3(s.m.tombDoorOpenProgress)} after ${ticks} ticks (${f3(ticks / hz)} s; ${waits} half-second waits with the slab still at 0)`);
    }

    // ---- in, the stone pressed standing, and the whole descent into the hall -----------------------------------------
    {
      const a = await state(); let ticks = 0; let metres = 0;
      const gIn = await go(STONE_EDGE, { stop: 0.3 }); ticks += gIn.ticks; metres += gIn.metres;
      let s = await state();
      const stood = Math.hypot(s.walker.x - STONE.centre[0], s.walker.z - STONE.centre[2]);
      await w.look(0);
      await w.setHead([0, 1.6, 0]);
      const far = await w.hand('right', [s.walker.x + 0.25, s.walker.y + 1.3, s.walker.z - 0.4]);
      await e.step(1);
      const acts = [];
      // an unlit brazier nearer than the stone takes the first press (the torch is lit): press until the stone's
      for (let i = 0; i < 3 && !s.m.dartStonePressed; i++) { acts.push(one(await emptyHandUse('right'))); s = await state(); }
      await upright();
      wrow('stone pressed standing, the bar on the belt', s.areaId === '3' && s.m.dartStonePressed && s.m.dartsFired && s.inv.prybar.location === 'rides_at' && s.d.setBackCount === 0 && far <= ARM_M,
        `stood upright ${f3(stood)} m from the stone's centre (feet, floor plan), empty right hand ${f3(far)} m from the head at chest height, ${kind === 'hand' ? 'pinch' : 'trigger'}: ${acts.join(', ')}; pry bar ${s.inv.prybar.location}; darts fired ${s.m.dartsFired}; brazier lit ${s.m.rampBrazierLit}; set-backs ${s.d.setBackCount}`);
      let leftMax = gIn.left;
      for (const p of [[STONE.centre[0], STONE.centre[2]], [0, -14], [0, -27.6], [0, -28.9]]) { const g = await go(p, { stop: 0.3 }); ticks += g.ticks; metres += g.metres; leftMax = Math.max(leftMax, g.left); }
      s = await state();
      wrow('whole descent from the tomb door into the hall', s.areaId === '4' && s.walker.z < -28.5 && s.d.setBackCount === 0 && s.inv.torch.location === 'other_hand' && s.inv.torch.lit && leftMax < 0.45,
        `${kind === 'hand' ? 'arms in turn 0.20 m once a second' : 'stick, walk pace'}, over the pressed stone down the middle: ${f3(metres)} m (straight between the stops) in ${ticks} ticks (${f3(ticks / hz)} s) from z ${f3(a.walker.z)} to [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], area ${s.areaId}, ${f3(a.walker.y - s.walker.y)} m lower; torch ${s.inv.torch.location} lit ${s.inv.torch.lit}; set-backs on the whole way ${s.d.setBackCount}`);
      out.wholeTick = (await call('state')).tick ?? null;
    }
    row('nothing set: the run put the walker nowhere and set no number', kindName, forbidden === 0, `calls of sessionPlace or sessionMechanisms by this run: ${forbidden}; sections asked for by this run: 0 (the page asks by the walker's place, src/core/engine.ts:730)`);
    out.pageErrors = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
    console.log(`EMU | page errors | - | ${out.pageErrors === 0 ? 'PASS' : 'FAIL'} | ${out.pageErrors}`);
    out.wholeOk = allOk && forbidden === 0 && out.pageErrors === 0;
  } catch (err) {
    out.error = String(err?.message ?? err).slice(0, 400);
    console.log(`EMU | ERROR | - | FAIL | ${out.error}`);
  } finally {
    writeOut();
    await Promise.race([e.close(), sleep(15000)]);
  }
  process.exit(out.wholeOk ? 0 : 1);
}

try {
  while (await e.page.evaluate(() => !!document.getElementById('loading'))) await sleep(500);
  for (const z of [40, 20, 0, -10, -20, -30]) await call('ensureDeferredForZ', z);
  await call('waitForDeferredLoads');
  await e.enter();
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);

  // ---- the camp, by hand: the torch (left hand, lit at the lamp) and the pry bar (right hand) -----------------------
  const take = async (tool, side) => {
    let r = await e.report();
    const p = r.tools[tool].position; const point = [p[0], p[1] + 0.03, p[2]];
    if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.55) await w.walkTo([point[0], point[2]], { stop: 0.4, perFrame: 2 });
    r = await e.report();
    await w.lookAt(point);
    await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
    await e.step(1);
    const far = await w.hand(side, point);
    await e.step(1);
    const took = await w.grip(side, 1);
    r = await e.report();
    await w.setHead([0, 1.6, 0]);
    return { far, took: one(took), location: r.tools[tool].location };
  };
  const t1 = await take('torch', 'left');
  const t2 = await take('prybar', 'right');
  {
    const layoutLampStand = [24.795, 52.949];
    await w.walkTo(layoutLampStand, { stop: 0.1 });
    await w.hand('left', [24.36, -0.33 + 0.2, 52.154]);
    await e.step(1);
    const litBy = await w.use('left');
    const r = await e.report();
    row('camp: torch in the left hand, lit at the lamp; pry bar in the right hand', 'controllers', t1.location === 'other_hand' && t2.location === 'main_hand' && r.tools.torch.lit === true,
      `torch ${t1.location} (hand ${f3(t1.far)} m from the head, ${t1.took}), lit ${r.tools.torch.lit} (${one(litBy)}); pry bar ${t2.location} (hand ${f3(t2.far)} m from the head, ${t2.took})`);
  }

  // ================================= controllers =====================================================================
  if (want('controller')) {
    await section('upper doorway, door shut: held', async () => {
      await put(0, 1.1, 0);
      await e.set({ left: { stick: [0, -1], click: true } });
      await e.step(120, 4);
      await e.set({ left: { stick: [0, 0], click: false } });
      await e.step(8, 4);
      const a = await e.report();
      await w.setHead([0, 1.6, -1.0], 0);
      await e.step(4, 4);
      const b = await e.report();
      await w.setHead([0, 1.6, 0], 0);
      await e.step(4, 4);
      row('upper doorway, door shut: held', 'controllers', a.walker.z > 0.3 && b.walker.z > 0.3 && a.areaId === '2', `stick run at the slab 2 s: z ${f3(a.walker.z)}; after a 1.0 m step of the head: z ${f3(b.walker.z)}, eye z ${f3(b.eye[2])} (slab face z 0.30); area ${a.areaId}`);
    });
    await section('upper doorway, door open: in', async () => {
      // SEEDED: the seal's turn is the Tomb Front's; the door's numbers are set, the slab runs down by the page's own ticks
      await put(0, 1.1, 0);
      const okPatch = await e.mech({ doorSealBrushed: true, doorSunDiscFitted: true, doorSunDiscTurned: true });
      let ticks = 0; let s = await state();
      while (s.m.tombDoorOpenProgress < 0.85 && ticks < 720) { await e.step(40, 4); ticks += 40; s = await state(); }
      const g = await w.walkTo([0, -2.4], { stop: 0.1 });
      s = await state();
      row('upper doorway, door open: in', 'controllers', s.areaId === '3' && g.left < 0.2, `SEEDED seal turned (patch ${okPatch}); slab down after ${ticks} ticks (progress ${f3(s.m.tombDoorOpenProgress)}); stick walk ${g.ticks} ticks to z ${f3(g.walker.z)}, area ${s.areaId}, y ${f3(g.walker.y)}`);
    });
    await section('pressure stone by foot + darts', async () => {
      // hands at the side first: a bar left low in the hand touches the stone before the foot does (live-step.ts ~1790)
      await hands(0, 0);
      await e.step(2, 2);
      await w.walkTo(STONE_EDGE, { stop: 0.1 });
      await e.mech({ dartStonePressed: false, dartsFired: false, rampDartsFiredAtS: null, rampTrapRearmAtS: null });
      await e.step(1);
      let s0 = await state();
      // the stick held towards the stone's centre, one tick a frame, looked at after every tick: the stick is let go on the set-back
      const r0 = await e.report();
      await w.look(Math.atan2(-(STONE.centre[0] - r0.walker.x), -(STONE.centre[2] - r0.walker.z)));
      await e.set({ left: { stick: [0, -1], click: false } });
      let ticks = 0; let s = s0; let onStoneZ = null;
      for (; ticks < 150; ) {
        await e.step(1); ticks += 1;
        s = await state();
        if (s.d.setBackCount > s0.d.setBackCount) break;
        onStoneZ = s.walker.z;
      }
      await e.set({ left: { stick: [0, 0], click: false } });
      await e.step(1);
      const sAfter = await state();
      row('pressure stone by foot', 'controllers', s.d.setBackCount === s0.d.setBackCount + 1 && s.d.lastSetBack?.id === 'sb_ramp_dart' && s.walker.z === 0 && s.walker.x === 0 && s.walker.y === 0,
        `stick walk from the stone's edge stop (z ${f3(s0.walker.z)}): set-back ${s.d.lastSetBack?.id} at tick ${ticks} (last z before it ${f3(onStoneZ)}; the stone's centre is z ${f3(STONE.centre[2])}); walker on that tick [${s.walker.x}, ${s.walker.y}, ${s.walker.z}], state ${s.stateId} (${s.d.lastSetBack?.returnStateId}), cue ${s.d.lastSetBack?.cue}; one tick later with the stick let go z ${f3(sAfter.walker.z)}`);
      const fired = s.m.dartStonePressed && s.m.dartsFired && s.m.rampDartsFiredAtS !== null;
      await e.step(hz * 2 + 8, 4);
      s = await state();
      const ready = !s.m.dartStonePressed && !s.m.dartsFired && s.m.rampTrapRearmAtS === null;
      row('darts', 'controllers', fired && ready, `fired with the set-back: ${fired}; ready again ${hz * 2 + 8} ticks later: ${ready}`);
    });
    await section('reach figures: trigger and E key', async () => {
      // SEEDED places on the stone's own line, up the ramp from its centre; the stone made ready before each try
      const tryAt = async (dist, how) => {
        await e.mech({ dartStonePressed: false, dartsFired: false, rampDartsFiredAtS: null, rampTrapRearmAtS: null });
        await put(STONE.centre[0], STONE.centre[2] + dist, 0);
        await hands(0, 0);
        await e.step(2, 2);
        let acts = '';
        if (how === 'trigger') acts = one(await w.use('right'));
        else { await e.page.keyboard.press('KeyE'); await e.step(2, 2); acts = 'E key'; }
        const s = await state();
        return `${dist} m: ${s.m.dartStonePressed ? 'pressed' : 'nothing'}${how === 'trigger' ? ` (${acts})` : ''}`;
      };
      const trig = [];
      for (const d of [2.1, 2.02, 1.98, 1.36]) trig.push(await tryAt(d, 'trigger'));
      row('reach: pry bar on the stone by the right trigger, hand at the side (SEEDED places)', 'controllers', /2\.02 m: nothing/.test(trig.join(';')) && /1\.98 m: pressed/.test(trig.join(';')), `walker's distance from the stone's centre on the floor plan -> ${trig.join('; ')}`);
      const keys = [];
      for (const d of [2.1, 2.02, 1.98, 1.36]) keys.push(await tryAt(d, 'key'));
      row('reach: pry bar on the stone by the E key pressed on the page, inside the session (SEEDED places)', 'desktop keys', /2\.02 m: nothing/.test(keys.join(';')) && /1\.98 m: pressed/.test(keys.join(';')), `walker's distance from the stone's centre on the floor plan -> ${keys.join('; ')}`);
      await e.mech({ dartStonePressed: false, dartsFired: false, rampDartsFiredAtS: null, rampTrapRearmAtS: null });
      await put(0, -2.4, 0);
      await e.step(2, 2);
    });
    await section('pressure stone by pry bar', async () => {
      await w.walkTo(STONE_EDGE, { stop: 0.1 });
      await hands(0, 0);
      await e.step(1);
      const acts = await w.use('right');
      let s = await state();
      const pressed = s.m.dartStonePressed && s.m.dartsFired && s.d.setBackCount === 1;
      const g = await w.walkTo([STONE.centre[0], STONE.centre[2]], { stop: 0.1 });
      await e.step(hz, 4);
      s = await state();
      row('pressure stone by pry bar', 'controllers', pressed && s.d.setBackCount === 1 && Math.abs(s.walker.z - STONE.centre[2]) < 0.45,
        `right trigger, hand at the side, from ${f3(Math.hypot(STONE_EDGE[0] - STONE.centre[0], STONE_EDGE[1] - STONE.centre[2]))} m: ${one(acts)}; then stood on the stone 1 s at z ${f3(s.walker.z)}: set-backs still ${s.d.setBackCount} (the 1 is the foot's, above)`);
    });
    await section('three wall torches + descent', async () => {
      const s0 = await state(); let ticks = 0;
      await w.walkTo([0.45, -9.2], { stop: 0.1 });
      const lit = [];
      for (let i = 0; i < 3; i++) {
        const g = await w.walkTo(torchSpot(i), { stop: 0.1 }); ticks += g.ticks;
        await hands(0, 0); await e.step(1);
        const acts = await w.use('left');
        const s = await state();
        lit.push(`torch ${i + 1}: ${one(acts)} -> ${s.m.rampWallTorchesLit.map((b) => (b ? 1 : 0)).join('')}`);
      }
      let s = await state();
      row('three wall torches', 'controllers', s.m.rampWallTorchesLit.every(Boolean), `left trigger, hand at the side, 0.7 m from each wall: ${lit.join('; ')}`);
      const g = await w.walkTo([0, -27.6], { stop: 0.1 });
      s = await state();
      row('descent to the foot', 'controllers', g.left < 0.2 && s.d.setBackCount === 1 && s.areaId === '3', `at [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], ${f3(s0.walker.y - s.walker.y)} m lower than the stone's edge stop; set-backs on the way down 0`);
    });
    await section('lower doorway + climb', async () => {
      const a = await w.walkTo([0, -28.9], { stop: 0.1 });
      const sa = await state();
      const b = await w.walkTo([0, -27.6], { stop: 0.1 });
      const sb = await state();
      row('lower doorway: into the hall and back', 'controllers', sa.areaId === '4' && sb.areaId === '3', `to z ${f3(a.walker.z)} (area ${sa.areaId}) in ${a.ticks} ticks; back to z ${f3(b.walker.z)} (area ${sb.areaId}) in ${b.ticks} ticks`);
      let ticks = 0;
      for (const p of [[-0.9, -9.2], [-0.9, -6.5], [0, -2.4]]) { const g = await w.walkTo(p, { stop: 0.15, run: true }); ticks += g.ticks; }
      const s = await state();
      row('climb (run)', 'controllers', Math.abs(s.walker.z + 2.4) < 0.3 && s.d.setBackCount === 1, `stick pressed in: ${ticks} ticks (${f3(ticks / hz)} s) to [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}]; set-backs on the climb 0`);
    });
  }

  // ================================= tracked hands ===================================================================
  if (want('hand')) {
    await section('tracked hands: mode', async () => {
      await e.mech({ dartStonePressed: false, dartsFired: false, rampDartsFiredAtS: null, rampTrapRearmAtS: null, rampWallTorchesLit: [false, false, false], doorSealBrushed: true, doorSunDiscFitted: true, doorSunDiscTurned: true, tombDoorOpenProgress: 1 });
      await w.setMode('hand', { left: true, right: true });
      await hands(0, 0);
      await e.step(4, 4);
      const r = await e.report();
      const mode = await e.page.evaluate(() => window.__EMU__.primaryInputMode);
      row('switch to tracked hands, tools kept', 'tracked hands', r.tools.torch.location === 'other_hand' && r.tools.prybar.location === 'main_hand' && r.tools.torch.lit, `input ${mode}; torch ${r.tools.torch.location} lit ${r.tools.torch.lit}; pry bar ${r.tools.prybar.location}; SEEDED: stone and wall torches put back as before, door open`);
    });
    await section('tracked hands: descent stretch', async () => {
      await put(-0.9, -9.2, 0);
      await e.step(4, 4);
      const a = await state();
      const t = await swing(2 * hz, 0.2, 1.0);
      const b = await state();
      row('descent, a 2 s stretch (SEEDED start beside the stone)', 'tracked hands', a.walker.z - b.walker.z > 1.0 && b.walker.y < a.walker.y && !b.m.dartStonePressed && b.d.setBackCount === a.d.setBackCount,
        `arms in turn 0.20 m once a second, ${t} ticks: ${f3(a.walker.z - b.walker.z)} m down the ramp (${f3((a.walker.z - b.walker.z) / (t / hz))} m/s), ${f3(a.walker.y - b.walker.y)} m lower; stone not pressed by the swung bar`);
    });
    await section('tracked hands: stone by pry bar', async () => {
      await put(-0.75, -7.8, -Math.PI / 2);
      await e.step(2, 2);
      const r = await e.report();
      const top = STONE.centre[1] + STONE.size[1] / 2;
      const tried = [];
      let s = await state();
      for (const over of [0.9, 0.6, 0.47, 0.45]) {
        const at = [STONE.centre[0] - STONE.size[0] / 2 + 0.05, top + over, -7.8];
        const overFloor = at[1] - r.walker.y;
        await w.setHead([0, overFloor < 0.65 ? BENT_HEAD_M : 1.6, 0], 0);
        const far = await w.hand('right', at);
        await e.step(1);
        s = await state();
        tried.push(`${over} m over the stone's top (${f3(overFloor)} m over the floor, hand ${f3(far)} m from the head${overFloor < 0.65 ? `, head bent to ${BENT_HEAD_M} m` : ''}): ${s.m.dartStonePressed ? 'pressed' : 'nothing'}`);
        if (s.m.dartStonePressed) break;
      }
      await w.setHead([0, 1.6, 0], 0);
      await hands(0, 0);
      await e.step(2, 2);
      row('reach: pry bar on the stone by the tracked hand that holds it (SEEDED place beside the stone)', 'tracked hands', s.m.dartStonePressed && s.m.dartsFired && /0\.47 m[^;]*: nothing/.test(tried.join(';')), `right hand with the bar over the stone's near edge: ${tried.join('; ')}; set-backs unchanged`);
    });
    await section('tracked hands: stone by foot', async () => {
      await e.mech({ dartStonePressed: false, dartsFired: false, rampDartsFiredAtS: null, rampTrapRearmAtS: null });
      await put(STONE_EDGE[0], STONE_EDGE[1], 0);
      await e.step(4, 4);
      const a = await state();
      const t = await swing(150, 0.2, 1.0, async () => (await state()).d.setBackCount > a.d.setBackCount);
      const s = await state();
      const fired = s.m.dartsFired;
      await e.step(2 * hz, 4);
      const s2 = await state();
      row('pressure stone by foot + darts (SEEDED start at the stone\'s edge, stone made ready)', 'tracked hands', s.d.setBackCount === a.d.setBackCount + 1 && s.d.lastSetBack?.id === 'sb_ramp_dart' && Math.hypot(s.walker.x, s.walker.z) < 0.5 && (s.d.lastSetBack?.setBackPosition ?? [1]).every((v) => v === 0),
        `arms in turn, set-back ${s.d.lastSetBack?.id} within ${t} ticks (looked at every 6th tick), to ${JSON.stringify(s.d.lastSetBack?.setBackPosition)} (${s.d.lastSetBack?.returnStateId}, cue ${s.d.lastSetBack?.cue}); walker after the arms came to rest [${f3(s.walker.x)}, ${f3(s.walker.y)}, ${f3(s.walker.z)}], state ${s.stateId}; darts fired ${fired}; ready again 2.5 s later: ${!s2.m.dartStonePressed && !s2.m.dartsFired}`);
    });
    await section('tracked hands: wall torches', async () => {
      const notes = [];
      let s = await state();
      for (let i = 0; i < 3; i++) {
        const spot = torchSpot(i); const fire = TORCH_FIRE[i];
        await hands(0, 0); await e.step(1); // the hand comes down before the next place: a raised hand moved with the walker would light the next torch on the way
        await put(spot[0], spot[1], fire[0] < 0 ? Math.PI / 2 : -Math.PI / 2);
        await hands(0, 0);
        await e.step(2, 2);
        const before = (await state()).m.rampWallTorchesLit[i];
        const r = await e.report();
        const head = [r.walker.x, r.walker.y + 1.6, r.walker.z];
        const d = Math.hypot(fire[0] - head[0], fire[1] - head[1], fire[2] - head[2]);
        const k = 0.6 / d;
        const at = [head[0] + (fire[0] - head[0]) * k, head[1] + (fire[1] - head[1]) * k, head[2] + (fire[2] - head[2]) * k];
        const far = await w.hand('left', at);
        await e.step(1);
        s = await state();
        notes.push(`torch ${i + 1}: lit before the reach ${before}; hand ${f3(far)} m from the head, ${f3(Math.hypot(at[0] - fire[0], at[1] - fire[1], at[2] - fire[2]))} m from the fire point -> lit ${s.m.rampWallTorchesLit[i]}`);
      }
      await hands(0, 0); await e.step(2, 2);
      row('three wall torches (SEEDED place 0.7 m from each wall)', 'tracked hands', s.m.rampWallTorchesLit.every(Boolean), notes.join('; '));
    });
    await section('tracked hands: lower doorway + climb', async () => {
      await put(0, -27.0, 0);
      await e.step(4, 4);
      const a = await state();
      const t = await swing(Math.round(1.5 * hz), 0.3, 0.5);
      const b = await state();
      row('lower doorway into the hall (SEEDED start 1 m before it)', 'tracked hands', b.areaId === '4' && b.walker.z < -28.2, `arms in turn 0.30 m twice a second, ${t} ticks: z ${f3(a.walker.z)} (area ${a.areaId}) to z ${f3(b.walker.z)} (area ${b.areaId})`);
      await put(0, -29.0, Math.PI);
      await e.step(4, 4);
      const c = await state();
      const t2 = await swing(2 * hz, 0.2, 1.0);
      const d = await state();
      row('lower doorway back out and the climb, a 2 s stretch (SEEDED start in the hall)', 'tracked hands', d.areaId === '3' && d.walker.z > c.walker.z + 1.0 && d.walker.y > c.walker.y - 0.001,
        `arms in turn 0.20 m once a second, ${t2} ticks: z ${f3(c.walker.z)} (area ${c.areaId}) to z ${f3(d.walker.z)} (area ${d.areaId}), ${f3(d.walker.z - c.walker.z)} m up the ramp, y ${f3(c.walker.y)} to ${f3(d.walker.y)}`);
    });
    await section('tracked hands: upper doorway shut', async () => {
      const okPatch = await e.mech({ tombDoorOpenProgress: 0, doorSunDiscTurned: false, doorSunDiscFitted: false });
      await put(0, 1.1, 0);
      await e.step(4, 4);
      const t = await swing(Math.round(1.5 * hz), 0.3, 0.5);
      const a = await e.report();
      await w.setHead([0, 1.6, -1.0], 0);
      await e.set({ left: { p: [REST.left[0], 1.0, -1.1] }, right: { p: [REST.right[0], 1.0, -1.1] } });
      await e.step(4, 4);
      const b = await e.report();
      await w.setHead([0, 1.6, 0], 0); await hands(0, 0); await e.step(4, 4);
      row('upper doorway, door shut: held (SEEDED: door put shut again, patch ' + okPatch + ')', 'tracked hands', a.walker.z > 0.3 && b.walker.z > 0.3, `arms in turn 0.30 m twice a second, ${t} ticks at the slab: z ${f3(a.walker.z)}; after a 1.0 m step of head and hands: z ${f3(b.walker.z)}, eye z ${f3(b.eye[2])} (slab face z 0.30)`);
      await e.mech({ tombDoorOpenProgress: 1, doorSunDiscTurned: true, doorSunDiscFitted: true });
    });
  }

  // ================================= the escape climb (SEEDED by a patch of the mechanisms) ==========================
  if (want('escape')) {
    await section('escape climb', async () => {
      await w.setMode('controller', { left: true, right: true });
      await hands(0, 0);
      await put(0, -27.6, Math.PI);
      const okPatch = await e.mech({ maskLifted: true, escapeActive: true, escapeFurthestRoom: 'ramp' });
      await e.step(8, 4);
      const a = await state();
      let ticks = 0; let sandMax = 0;
      for (const p of [[0, -14], [0, 0], [0, 5.5]]) {
        const g = await w.walkTo(p, { stop: 0.3, run: true }); ticks += g.ticks;
        const s = await state(); sandMax = Math.max(sandMax, s.m.escapeSandLevelM.ramp);
      }
      const b = await state();
      row('escape climb (SEEDED by patch at the foot: escape begun, no mask in the hand)', 'controllers', okPatch === true && b.walker.z > 5 && b.d.setBackCount === a.d.setBackCount,
        `stick pressed in: ${ticks} ticks (${f3(ticks / hz)} s) from z ${f3(a.walker.z)} to z ${f3(b.walker.z)} (area ${b.areaId}); set-backs ${b.d.setBackCount - a.d.setBackCount}; sand on the ramp at most ${f3(sandMax)} m at the stops; door heap fallen ${f3(b.m.escapeTombFrontCollapseProgress)}`);
      await w.setMode('hand', { left: true, right: true });
      await put(0, -27.6, Math.PI);
      await hands(0, 0);
      await e.step(4, 4);
      const c = await state();
      const t = await swing(Math.round(1.5 * hz), 0.3, 0.5);
      const d = await state();
      row('escape climb, a 1.5 s stretch from the foot (SEEDED by patch)', 'tracked hands', d.walker.z > c.walker.z + 1.5 && d.d.setBackCount === c.d.setBackCount,
        `arms in turn 0.30 m twice a second, ${t} ticks: ${f3(d.walker.z - c.walker.z)} m up the ramp (${f3((d.walker.z - c.walker.z) / (t / hz))} m/s), y ${f3(c.walker.y)} to ${f3(d.walker.y)}; set-backs ${d.d.setBackCount - c.d.setBackCount}; sand on the ramp ${f3(d.m.escapeSandLevelM.ramp)} m`);
    });
  }
  if (want('stepback')) {
    await section('step back', async () => {
      await w.setMode('hand', { left: true, right: true });
      const cases = [];
      for (const [name, fn] of [['arms in turn 0.20 m once a second', (t) => { const s = 0.2 * Math.sin((2 * Math.PI * t) / hz); return [s, -s]; }], ['both arms the same way together 0.20 m once a second', (t) => { const s = 0.2 * Math.sin((2 * Math.PI * t) / hz); return [s, s]; }]]) {
        await put(0, 21, 0);
        await hands(0, 0);
        await e.step(30, 4);
        const a = await e.report();
        for (let t = 1; t <= 3 * hz; t += 1) { const [l, r] = fn(t); await hands(l, r); await e.step(1); }
        const b = await e.report();
        await hands(0, 0);
        await e.step(hz, 4);
        const c = await e.report();
        cases.push({ name, alongGaze: f3(-(b.walker.z - a.walker.z)), moved: f3(Math.hypot(b.walker.x - a.walker.x, b.walker.z - a.walker.z)), after: f3(Math.hypot(c.walker.x - b.walker.x, c.walker.z - b.walker.z)) });
      }
      out.stepBack = cases;
      row('step-back figure (SEEDED place x 0 z 21, 3 s each)', 'tracked hands', null, cases.map((c) => `${c.name}: moved ${c.moved} m, ${c.alongGaze} m of it the way the head looks, ${c.after} m more in the second after stopping`).join('; '));
    });
  }
  out.pageErrors = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).length;
  out.pageErrorLines = e.consoleLines.filter((l) => l.startsWith('[pageerror]')).slice(0, 5);
  console.log(`EMU | page errors | - | ${out.pageErrors === 0 ? 'PASS' : 'FAIL'} | ${out.pageErrors}${out.pageErrors ? ' ' + out.pageErrorLines.join(' / ').slice(0, 400) : ''}`);
} catch (err) {
  out.error = String(err?.message ?? err).slice(0, 400);
  console.log(`EMU | ERROR | - | FAIL | ${out.error}`);
} finally {
  writeOut();
  await Promise.race([e.close(), sleep(15000)]);
}
process.exit(out.error || out.pageErrors || out.rows.some((r) => r.ok === false) ? 1 : 0);
