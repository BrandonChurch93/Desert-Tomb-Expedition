#!/usr/bin/env node
/**
 * The dig camp played start to finish by headset hands, in one emulator session, cold: the same eight steps as the
 * keys-only play-through (src/world/camp/campPlayThrough.test.ts), made by what a headset tracks: the head, two
 * hands, the other hand's stick, a squeeze or a pinch. Lead's job 494st (Dec 22, 2026, 9:55 PM): the script that
 * lived under out/work, now a tracked tool another helper can run.
 *
 *   node tools/camp-hand-play.mjs [--mode swing|controller|hand] [--quick] [--record <file>]
 *
 *   --mode swing (the default): tracked hands from start to finish and no controller at any tick. He walks as
 *       Rulings 538ps / 538pz give a tracked hand to walk (src/walk/session-input.ts): both arms swung to and fro
 *       against each other, the head turned the way he goes; a brisk swing is a run. Every closing and opening of a
 *       hand is a pinch.
 *   --mode controller: controllers from start to finish: the left stick walks him (pressed for a run), a squeeze
 *       closes a hand.
 *   --mode hand: tracked hands (pinch) for every closing and opening of a hand; he walks with the controllers'
 *       stick, the hands kept as they are.
 *   --quick: only the start, the taking, the lamp and the crates.
 *   --record <file>: the lines of the run written to a file as well (nothing is written without it).
 *   (MODES=, QUICK=1 and RECORD= in the environment do the same.)
 *
 * The eight steps: 1 the start (the camp's entry, empty hands, three take lines); 2 the torch, the sun disc and the
 * pry bar taken from the tool crate; 3 the torch lit at the lamp by touch; 4 the map taken up, read, carried and laid
 * back; 5 the lit torch let go, its line, taken back still lit; 6 three crate lids levered by touch; 7 a solid stops
 * him (the tent); 8 the run to the canyon mouth with all three things, and back.
 *
 * Run on the built page (dist/; `npm run build` first) in the headset emulator (iwer, Quest 3 profile) through the
 * kit's own tools/lib/emulator.mjs: the page's own session path. The emulator is not a headset: no line of a run is
 * a number from a headset.
 * Cold: no walker is placed and no mechanism is set. e.place and e.mech are never called
 * (src/world/camp/campHandPlayTool.test.ts holds the file to that, and its places to the game's own numbers).
 * Ruling 538np: the camp's two uses by touch. The hand that holds the unlit torch at the lamp's flame lights it and
 * the hand that holds the pry bar at a shut crate's lid levers it, with no press, in every mode.
 * STILLS=<dir> SIZE=<w>x<h> in the environment: unmarked pictures of the session as the emulator shows it, at the
 * lamp and at a lid. Without STILLS no picture is saved.
 *
 * Exit 0: every check passed and all eight steps work (four with --quick). Exit 1: a check failed, a step does not
 * work, or the run broke off with an error. Exit 2: a wrong argument.
 * The kit's emulator rewrites tracked tools/reports/phase-2/*.txt as it opens: `git checkout -- tools/reports/phase-2/`
 * after a run.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openEmulator, wearer, f3, emulatorVersion, headQuat, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(readFileSync(new URL('config/showcase.json', root), 'utf8'));
const opts = { mode: process.env.MODES || 'swing', quick: process.env.QUICK === '1', record: process.env.RECORD || '' };
{
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--mode' && i + 1 < args.length) opts.mode = String(args[++i]);
    else if (a === '--quick') opts.quick = true;
    else if (a === '--record' && i + 1 < args.length) opts.record = String(args[++i]);
    else { console.error(`camp-hand-play: unknown argument ${a}. Usage: node tools/camp-hand-play.mjs [--mode swing|controller|hand] [--quick] [--record <file>]`); process.exit(2); }
  }
  if (!['swing', 'controller', 'hand'].includes(opts.mode)) { console.error(`camp-hand-play: --mode is swing, controller or hand, not ${opts.mode}`); process.exit(2); }
}
const MODE = opts.mode;
const RECORD = opts.record;
const QUICK = opts.quick;
const SWING = MODE === 'swing';
/** How he walks, for the record's lines. */
const HOW = SWING ? 'of swinging the arms' : 'on the stick';
const STILLS = process.env.STILLS || '';
const SIZE = (process.env.SIZE || '320x180').split('x').map(Number);
const LAMP_TOUCH_M = 0.65; // src/world/camp/campTouchUse.ts CAMP_LAMP_TOUCH_M
const BAR_TOUCH_M = 0.46; // src/world/camp/campTouchUse.ts CAMP_CRATE_BAR_TOUCH_M
const lines = [];
const say = (l) => { lines.push(l); console.log(`XRCAMP ${l}`); };
const checks = [];
const check = (ok, text) => { checks.push(Boolean(ok)); say(`check ${ok ? 'pass' : 'FAIL'} | ${text}`); return Boolean(ok); };
const at3 = (p) => `[${f3(p[0])}, ${f3(p[1])}, ${f3(p[2])}]`;
const at2 = (p) => `[${f3(p[0])}, ${f3(p[1])}]`;
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind}: ${a.action} (${a.detail})`).join('; ') : 'no action');
const acts = (actions) => actions.map((a) => a.action).join(',');

const DEG = Math.PI / 180;
const SAND_Y = -1.2;
const RIDE_UP = 0.9; // where a riding thing rides above the floor under the walker (src/walk/live-step.ts RIDE_HEIGHT_M)
const FLAME = [24.36, -0.2, 52.154]; // src/world/camp/spec.ts CAMP_OIL_LAMP.firePoint
const MAP_REST = [23.972688, -0.43615, 52.558399]; // src/world/camp/spec.ts CAMP_MAP_REST
const SHEET = { size: [0.666, 0, 0.458], turn: 8.2 * DEG }; // the sheet's half sizes 0.333 and 0.229, turned with the table
// The crates that can be opened, as src/world/camp/campCrates.ts has them (CAMP_CRATE_LIDS): the boxes a hand's press is measured to.
const CRATES = {
  right_edge: { centre: [25.18, -0.975, 52.32], size: [0.8, 0.45, 0.5], turn: 35 * DEG, way: [[26.4, 52.7]] },
  stack_top: { centre: [20.021, -0.525, 51.375], size: [0.8, 0.45, 0.5], turn: 35 * DEG, way: [[25.6, 51.0], [20.9, 50.2], [20.2, 50.3], [19.5, 50.63]] },
  left_of_tent: { centre: [19.12, -0.975, 54.12], size: [0.8, 0.45, 0.5], turn: 35 * DEG, way: [[21.8, 50.6], [21.6, 52.8], [19.9, 55.2]] },
};
const TENT = [17.497, 52.397];
const MOUTH = [4.589, 28.553];
/** A box's own frame, as distanceToCrateBox and campMapReachDistance turn it. */
const toLocal = (b, x, z) => { const dx = x - b.centre[0], dz = z - b.centre[2], c = Math.cos(b.turn), s = Math.sin(b.turn); return [dx * c - dz * s, dx * s + dz * c]; };
const toWorld = (b, lx, lz) => { const c = Math.cos(b.turn), s = Math.sin(b.turn); return [b.centre[0] + lx * c + lz * s, b.centre[2] - lx * s + lz * c]; };
/** The point of a box's top nearest to [x, z] in plan, `inset` metres inside its edge, `over` metres above the top. */
const topPoint = (b, x, z, inset, over) => {
  const [lx, lz] = toLocal(b, x, z);
  const hx = b.size[0] * 0.5 - inset, hz = b.size[2] * 0.5 - inset;
  const [wx, wz] = toWorld(b, Math.max(-hx, Math.min(hx, lx)), Math.max(-hz, Math.min(hz, lz)));
  return [wx, b.centre[1] + b.size[1] * 0.5 + over, wz];
};
/** How far [x, z] is outside a box in plan (0 inside it). */
/** From a point to a box, in three dimensions (0 inside it), as distanceToCrateBox has it. */
const toBox = (b, p) => { const [lx, lz] = toLocal(b, p[0], p[2]); return Math.hypot(Math.max(0, Math.abs(lx) - b.size[0] * 0.5), Math.max(0, Math.abs(p[1] - b.centre[1]) - b.size[1] * 0.5), Math.max(0, Math.abs(lz) - b.size[2] * 0.5)); };
const outside = (b, x, z) => { const [lx, lz] = toLocal(b, x, z); return Math.hypot(Math.max(0, Math.abs(lx) - b.size[0] * 0.5), Math.max(0, Math.abs(lz) - b.size[2] * 0.5)); };

const e = await openEmulator({ tier: 'rough', width: SIZE[0], height: SIZE[1] });
const w = wearer(e, config);
const by = () => (w.mode === 'hand' ? 'tracked hand, pinch' : 'controller, squeeze');
const HAND_OF = { left: 'other_hand', right: 'main_hand' };
const worked = [];
const works = (ok, what) => { worked.push(ok); say(`${worked.length}. ${ok ? 'works' : 'DOES NOT WORK'}: ${what}`); };
try {
  const state = () => e.page.evaluate(() => {
    const s = window.__DTE__.state();
    const m = s.mechanisms;
    return {
      areaId: String(s.areaId), stateId: s.stateId, visited: s.visitedStates,
      lids: m.campCrateLidsOpen.map((b) => (b ? 1 : 0)).join(''), opened: m.campClosedCratesOpened,
      map: m.campMapLocation, mapRead: m.campMapRead, mapAt: m.campMapPosition,
      words: [...s.tools.activeMessages, ...s.tools.doorSealMessages].map((x) => ({ thing: x.thing, kind: x.kind, text: x.text, at: x.worldPosition, near: x.atReadingDistance })),
    };
  });
  const told = (ws) => ws.map((x) => `${x.kind} ${x.thing} ${x.text}`).join(' | ') || 'none';

  const r0 = await e.enter();
  say(`iwer ${emulatorVersion()}, profile metaQuest3, rough tier, dist code ${e.code}${e.rebuilt ? ' (rebuilt)' : ''}; presenting ${r0.presenting}, ${r0.eyes} eye views. The emulator is not a headset. Part: ${MODE}.`);
  await w.setHead([0, 1.6, 0], 0);
  const shut = { left: false, right: false };
  // Where the hands are when they do nothing: before him at his waist. With the pry bar in it the main hand is
  // carried at the shoulder: a bar at the waist is within its own length of a crate he walks up to.
  const pose = { left: [-0.2, 1.1, -0.3], right: [0.2, 1.1, -0.3] };
  const WAIST = [0.2, 1.1, -0.3], SHOULDER = [0.25, 1.45, -0.05];
  // MODES=swing: where he stands in the headset's floor space, off its middle, after his real steps (at most ROOM_M).
  // Every place the script gives the head is taken from there, and the hands at rest are carried with him.
  const off = [0, 0];
  const realSteps = [];
  const posed = (side) => [pose[side][0] + off[0], pose[side][1], pose[side][2] + off[1]];
  const setHead0 = w.setHead.bind(w);
  w.setHead = async (p, yaw = w.head.yaw, pitch = 0) => setHead0(p === w.head.p ? p : [p[0] + off[0], p[1], p[2] + off[1]], yaw, pitch);
  const rest = async () => {
    await w.setHead([0, 1.6, 0]);
    await e.set({ left: { p: posed('left'), stick: [0, 0] }, right: { p: posed('right'), stick: [0, 0] } });
    await e.step(1);
  };
  /** Where a hand at its resting place is in the world. */
  const restAt = async (side) => {
    const q = await e.report();
    const c = Math.cos(q.rig.yaw), s = Math.sin(q.rig.yaw), l = posed(side);
    return [q.rig.x + l[0] * c + l[2] * s, q.rig.y + l[1], q.rig.z - l[0] * s + l[2] * c];
  };
  const far3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const since = async (n) => (await e.report()).actions.slice(n);
  const count = async () => (await e.report()).actions.length;
  const shot = async (name, point) => {
    if (!STILLS) return;
    await w.lookAt(point, true);
    await e.step(2);
    mkdirSync(STILLS, { recursive: true });
    await e.page.screenshot({ path: join(STILLS, `${name}-${MODE}.png`) });
    say(`still | ${name}-${MODE}.png: the session as the emulator shows it, both eyes, ${SIZE[0]}x${SIZE[1]}, the head turned to the place; nothing drawn on it`);
  };
  await rest();
  if (MODE === 'hand' || SWING) await w.setMode('hand', shut);

  // A tracked hand has no stick: he walks with the controllers, each hand kept shut or open as it is, and the hands
  // are tracked again where he stands.
  // MODES=swing. The arms as a walking person swings them: each hand to and fro along the way he looks, 0.25 m
  // either side of where it is carried, the two against each other, at 1.0 m/s (one swing a second); brisk for a
  // run, 2.4 m/s and 0.3 m either side (two swings a second). Only what a headset tracks is set: the head's turn and the two hands' places.
  // What src/walk/session-input.ts makes of a swing (read on the 73rd join): any swing over 0.3 m/s is the whole
  // walking speed, and he walks on while the 0.35 s hold lasts and the swing figure is over 0.2: about 20 ticks
  // (0.43 m at a walk) after the arms stop. So the arms stop that far short of the place; if he then stands more
  // than 0.22 m short, one small swing more (the shortest step, about 0.43 m). What is left, up to 0.3 m, he makes
  // up as a person does: a real step in the room (the head's place in the headset's floor space moves, and the
  // session moves the walker with it).
  const TICK_HZ = config.clock.tickHz;
  const ROOM_M = 0.3;
  const HALF_M = 0.25;
  const swingTo = async (point, { stop = 0.05, run = false } = {}) => {
    let ticks = 0, s = 0, dir = 1, best = Infinity, sinceBest = 0, still = 0, held = false, pulses = 0;
    // This copy (Dec 22, 2026, for Hands' candidate/arm-swing-538qw @ 8ad8f312): the walker's speed now follows the
    // swing and he stops within 0.1 s (MEASURED by xr-camp-swing-feel.mjs on that build: 0.023 m after a walk,
    // 0.082 m after a run; a swing of under 0.03 m of hand travel moves him 0 m). So the arms swing on until he is
    // 0.05 m short, slower (0.5 m/s) over the last 0.6 m, and there are no small swings after he stands.
    const COAST_M = 0.05;
    for (let i = 0; i < 4000; i++) {
      const r = await e.report();
      const dx = point[0] - r.walker.x, dz = point[1] - r.walker.z;
      const d = Math.hypot(dx, dz);
      const swingingOn = d - stop > COAST_M;
      if (d < best - 1e-3) { best = d; sinceBest = 0; } else if (swingingOn) sinceBest += 4;
      if (sinceBest > 90) { held = true; break; } // held by a solid: the arms swung for 1.5 s and he is no nearer
      const brisk = run && d - stop > 1.5;
      const frame = !brisk && d - stop > 2.0 ? 8 : 4;
      const half = brisk ? 0.3 : HALF_M;
      let yaw = w.head.yaw;
      if (swingingOn) {
        const mps = brisk ? 2.4 : (d - stop > 0.6 ? 1.0 : 0.5);
        yaw = Math.atan2(-dx, -dz) - r.rig.yaw;
        still = 0;
        s += dir * mps * (frame / TICK_HZ);
        if (Math.abs(s) > half) { s = Math.sign(s) * (2 * half - Math.abs(s)); dir = -dir; }
      } else {
        still += frame;
        if (still >= 28) break; // he stands: the rest is a step in the room
      }
      const f = [-Math.sin(yaw), -Math.cos(yaw)];
      const pl = posed('left'), pr = posed('right');
      w.head = { p: w.head.p, yaw, pitch: 0 };
      await e.set({
        head: { p: w.head.p, q: headQuat(yaw, 0) },
        left: { p: [pl[0] + f[0] * s, pl[1], pl[2] + f[1] * s] },
        right: { p: [pr[0] - f[0] * s, pr[1], pr[2] - f[1] * s] },
      });
      await e.step(frame, frame);
      ticks += frame;
    }
    await e.step(8, 4);
    ticks += 8;
    let r = await e.report();
    let stepped = 0;
    if (!held) {
      // the real step: what is left to the place, in the headset's floor space, as far as the room goes
      const dx = point[0] - r.walker.x, dz = point[1] - r.walker.z;
      const c = Math.cos(r.rig.yaw), sn = Math.sin(r.rig.yaw);
      const want = [off[0] + dx * c - dz * sn, off[1] + dx * sn + dz * c];
      const len = Math.hypot(want[0], want[1]);
      const k = len > ROOM_M ? ROOM_M / len : 1;
      const next = [want[0] * k, want[1] * k];
      stepped = Math.hypot(next[0] - off[0], next[1] - off[1]);
      off[0] = next[0]; off[1] = next[1];
      await w.setHead([0, 1.6, 0]);
      const pl = posed('left'), pr = posed('right');
      await e.set({ left: { p: pl }, right: { p: pr } });
      await e.step(2);
      ticks += 2;
      r = await e.report();
      realSteps.push(stepped);
    }
    return { ticks, walker: r.walker, left: Math.hypot(point[0] - r.walker.x, point[1] - r.walker.z), stepped, held };
  };
  const walk = async (point, opts) => {
    if (SWING) return swingTo(point, opts);
    const was = w.mode;
    if (was === 'hand') await w.setMode('controller', shut);
    const t = await w.walkTo(point, opts);
    if (was === 'hand') await w.setMode('hand', shut);
    return t;
  };
  const here = async () => { const r = await e.report(); return [r.walker.x, r.walker.z]; };
  /** The stick pushed from point to point, as a person steers round the camp's things; each point must be reached. */
  const go = async (run, points, label) => {
    await rest();
    let ticks = 0;
    for (const p of points) {
      const t = await walk(p, { stop: 0.3, run, perFrame: 4 });
      ticks += t.ticks;
      if (t.left > 0.35) { check(false, `${label} | to ${at2(p)}: held at ${at2([t.walker.x, t.walker.z])}, ${f3(t.left)} m short, after ${t.ticks} ticks ${HOW}`); return ticks; }
    }
    check(true, `${label} | ${points.map(at2).join(' > ')}: ${ticks} ticks ${HOW}${run ? (SWING ? ', a brisk swing (a run)' : ', the stick pressed (a run)') : ''}, now at ${at2(await here())}`);
    return ticks;
  };
  /** The head turns to the place and bends if it is low; the hand goes there. Returns how far the hand is from the head. */
  const reach = async (side, point, come = null) => {
    let r = await e.report();
    let walked = 0;
    if (come !== null && Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > come + 0.15) {
      await rest();
      walked = (await walk([point[0], point[2]], { stop: come, perFrame: 4 })).ticks;
    }
    r = await e.report();
    await w.lookAt(point);
    await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
    await e.step(1);
    const far = await w.hand(side, point);
    await e.step(1);
    return { far, walked };
  };
  const grip = async (side, v) => { const a = await w.grip(side, v); shut[side] = v === 1; return a; };
  const ridePoint = async () => { const r = await e.report(); return [r.walker.x, r.walker.y + RIDE_UP, r.walker.z]; };
  /** The hand closed on a tool where it lies. */
  const take = async (side, thing, label, come = 0.4) => {
    const p = (await e.report()).tools[thing].position;
    const g = await reach(side, [p[0], p[1] + 0.03, p[2]], come);
    const a = await grip(side, 1);
    const q = await e.report();
    return check(g.far <= ARM_M && acts(a) === 'pickup' && q.tools[thing].location === HAND_OF[side],
      `${label} | ${by()} | ${side} hand closed at the ${thing} at ${at3(p)}, ${f3(g.far)} m from the head (an arm is ${ARM_M} m at most)${g.walked ? `, after ${g.walked} ticks ${HOW}` : ''}: ${one(a)}; the ${thing} is now ${q.tools[thing].location}`);
  };
  /** The hand opened where the thing rides on him. */
  const toRide = async (side, thing, label) => {
    const g = await reach(side, await ridePoint());
    const a = await grip(side, 0);
    const q = await e.report();
    return check(g.far <= ARM_M && acts(a) === 'holster' && q.tools[thing].location === 'rides_at',
      `${label} | ${by()} | ${side} hand opened where the ${thing} rides, ${f3(g.far)} m from the head: ${one(a)}; the ${thing} is now ${q.tools[thing].location}`);
  };

  // ---- 1. the start ------------------------------------------------------------------------------------------
  let r = await e.report();
  let s = await state();
  await e.step(1);
  let ws = (await state()).words;
  let ok = check(Math.abs(r.walker.x - 25.556) < 1e-6 && Math.abs(r.walker.z - 55.011) < 1e-6 && s.areaId === '1' && (QUICK || s.stateId === 'camp_arrival'),
    `1 | begins at ${at2([r.walker.x, r.walker.z])}, area ${s.areaId}, id ${s.stateId}, tick ${r.tick}`);
  ok = check(['torch', 'prybar', 'disc'].every((t) => r.tools[t].location === 'camp_crate') && r.tools.brush.location === 'rides_at' && s.map === 'table',
    `1 | torch ${r.tools.torch.location}, pry bar ${r.tools.prybar.location}, disc ${r.tools.disc.location}, brush ${r.tools.brush.location}, map ${s.map}`) && ok;
  ok = check(told(ws) === 'take torch Take the torch. | take prybar Take the pry bar. | take disc Take the sun disc.', `1 | lines in the session: ${told(ws)}`) && ok;
  works(ok, 'the start: at the camp entry, empty hands, three take lines');

  // ---- 2. the three things of the open crate -----------------------------------------------------------------
  const left = [];
  ok = await take('left', 'torch', '2 | torch');
  left.push((await state()).words.length);
  ok = (await take('right', 'disc', '2 | disc')) && ok;
  left.push((await state()).words.length);
  ok = (await toRide('right', 'disc', '2 | disc to the satchel')) && ok;
  ok = (await take('right', 'prybar', '2 | pry bar')) && ok;
  left.push((await state()).words.length);
  await e.step(1); // the ids follow at the tick after a press, as the keys' E is followed by a frame
  r = await e.report(); s = await state();
  ok = check(left.join(',') === '2,1,0' && r.tools.torch.lit === false && (QUICK || s.stateId === 'camp_tools_taken'),
    `2 | take lines left after each taking: ${left.join(', ')}; torch lit ${r.tools.torch.lit}; id ${s.stateId}; he stands at ${at2([r.walker.x, r.walker.z])}`) && ok;
  works(ok, `the three things taken by closing a hand on each (${by()}): torch in the other hand, disc to where it rides, pry bar in the main hand`);

  // ---- 3. the torch lit at the lamp, by touch --------------------------------------------------------------
  pose.right = SHOULDER; // the bar is in the main hand from here
  ok = (await go(false, [[22.7, 52.9], [22.9, 51.6]], '3 | round the west end of the table')) > 0;
  await rest();
  let t = await walk([FLAME[0], FLAME[2] - 1.0], { stop: 0.05, perFrame: 4 });
  await rest();
  await w.lookAt(FLAME);
  await e.step(1);
  r = await e.report();
  const hangs = far3(await restAt('left'), FLAME);
  ok = check(t.left <= 0.06 && hangs > LAMP_TOUCH_M && r.tools.torch.lit === false,
    `3 | he stands at ${at2([r.walker.x, r.walker.z])}, ${f3(Math.hypot(FLAME[0] - r.walker.x, FLAME[2] - r.walker.z))} m from the lamp; the hand that holds the torch, at his waist, is ${f3(hangs)} m from the flame (the touch is ${LAMP_TOUCH_M} m): torch lit ${r.tools.torch.lit}`) && ok;
  // The hand is brought toward the flame from the south, at the flame's height, 0.02 m a step, until the torch
  // lights. Where the session reads the hand is the action's own place: a controller's grip, a tracked hand's wrist
  // (src/walk/session-read.ts), which in the emulator is not where the emulator's hand is set.
  const STEP = 0.02;
  let g = { far: 0 }, a = [], lit = [], set = [0, 0, 0], steps = 0;
  let n0 = await count();
  for (let d = 0.90; d > 0.30; d -= STEP) {
    set = [FLAME[0], FLAME[1], FLAME[2] - d];
    g = await reach('left', set);
    lit = await since(n0);
    if (lit.length) break;
    steps++;
  }
  r = await e.report();
  const readAt = lit.length ? lit[0].at : set;
  const readOff = [readAt[0] - set[0], readAt[1] - set[1], readAt[2] - set[2]];
  const dLit = far3(readAt, FLAME);
  const dBefore = far3([readAt[0], readAt[1], readAt[2] - STEP], FLAME);
  ok = check(g.far <= ARM_M && lit.length === 1 && lit[0].hand === 'other' && lit[0].kind === 'use' && lit[0].action === 'light_torch' && r.tools.torch.lit === true
    && dLit <= LAMP_TOUCH_M && dBefore > LAMP_TOUCH_M && steps > 0,
    `3 | ${by()} | the hand that holds the torch brought toward the flame from the south, at the flame's height, ${STEP} m a step, no press: unlit for ${steps} steps; then, the session reading the hand ${f3(dLit)} m from the flame (the emulator's hand set ${f3(far3(set, FLAME))} m from it, ${f3(g.far)} m from the head; the session reads ${w.mode === 'hand' ? 'a tracked hand\'s wrist' : 'a controller\'s grip'}, ${f3(Math.hypot(...readOff))} m from where the emulator's hand is set): ${one(lit)}; torch lit ${r.tools.torch.lit}; one step before, the session's hand was ${f3(dBefore)} m from the flame: unlit`) && ok;
  await shot('torch-lit-at-the-lamp', FLAME);
  n0 = await count();
  await e.step(30);
  const more = await since(n0);
  s = await state();
  ok = check(more.length === 0 && (QUICK || s.stateId === 'camp_torch_lit'), `3 | 30 ticks on, the hand still there: ${one(more)}; id ${s.stateId}`) && ok;
  works(ok, 'the torch lit at the lamp by touch: the hand that holds it within 0.65 m of the flame, no press, no other hand');

  // ---- 4. the map --------------------------------------------------------------------------------------------
  if (!QUICK) {
  r = await e.report();
  ok = true;
  if (r.tools.prybar.location === 'main_hand') { ok = await toRide('right', 'prybar', '4 | pry bar to its loop, to free the main hand'); pose.right = WAIST; }
  await rest();
  t = await walk([23.97, 51.85], { stop: 0.05, perFrame: 4 });
  s = await state();
  const sheet = { centre: s.mapAt, ...SHEET };
  const onSheet = topPoint(sheet, t.walker.x, t.walker.z, 0.05, 0.03);
  g = await reach('right', onSheet);
  a = await grip('right', 1);
  s = await state(); r = await e.report();
  ok = check(g.far <= ARM_M && acts(a) === 'pickup_map' && s.map === 'main_hand' && s.mapRead === true,
    `4 | ${by()} | from ${at2([t.walker.x, t.walker.z])} the main hand closed on the sheet at ${at3(onSheet)}, ${f3(g.far)} m from the head: ${one(a)}; map ${s.map}, read ${s.mapRead}, id ${s.stateId}`) && ok;
  await rest();
  t = await walk([25.3, 50.7], { stop: 0.2, perFrame: 4 });
  s = await state();
  const withHim = Math.hypot(s.mapAt[0] - t.walker.x, s.mapAt[2] - t.walker.z);
  ok = check(withHim < 0.7 && s.words.length === 0, `4 | carried to ${at2([t.walker.x, t.walker.z])} (${t.ticks} ticks): the map is at ${at3(s.mapAt)}, ${f3(withHim)} m from him in plan; lines: ${told(s.words)}`) && ok;
  t = await walk([23.97, 51.85], { stop: 0.05, perFrame: 4 });
  const lay = [23.97, MAP_REST[1] + 0.06, 52.36];
  g = await reach('right', lay);
  a = await grip('right', 0);
  s = await state();
  const offRest = Math.hypot(s.mapAt[0] - MAP_REST[0], s.mapAt[1] - MAP_REST[1], s.mapAt[2] - MAP_REST[2]);
  ok = check(g.far <= ARM_M && acts(a) === 'place_on_table' && s.map === 'table' && offRest < 1e-9,
    `4 | ${by()} | back at ${at2([t.walker.x, t.walker.z])} the hand opened over the table at ${at3(lay)}, ${f3(g.far)} m from the head: ${one(a)}; map ${s.map} at ${at3(s.mapAt)}, ${f3(offRest)} m from its own place`) && ok;
  works(ok, `the map taken up from the table by a closed hand (read), carried and laid back in its place by the opened hand (${by()})`);

  // ---- 5. the lit torch let go and taken back ----------------------------------------------------------------
  ok = (await go(false, [[24.6, 50.6]], '5 | to open sand south of the table')) > 0;
  r = await e.report();
  const beside = [r.walker.x - Math.cos(r.walker.yaw) * 0.45, SAND_Y + 0.5, r.walker.z + Math.sin(r.walker.yaw) * 0.45];
  g = await reach('left', beside);
  a = await grip('left', 0);
  r = await e.report();
  const lies = [...r.tools.torch.position];
  ok = check(g.far <= ARM_M && acts(a) === 'drop' && r.tools.torch.location === 'ground' && r.tools.torch.lit === true,
    `5 | ${by()} | the other hand opened 0.5 m over the sand beside him, ${f3(g.far)} m from the head: ${one(a)}; torch ${r.tools.torch.location} at ${at3(lies)}, lit ${r.tools.torch.lit}`) && ok;
  await rest();
  await e.step(148, 4);
  const early = (await state()).words;
  await e.step(40, 4);
  ws = (await state()).words;
  ok = check(early.length === 0 && told(ws) === 'dropped_above torch Pick up your torch.' && Math.hypot(ws[0].at[0] - lies[0], ws[0].at[2] - lies[2]) < 0.05 && ws[0].at[1] > lies[1] + 0.3,
    `5 | lines 2.5 s after the letting go: ${told(early)}; 0.7 s later: ${told(ws)}${ws[0] ? ` at ${at3(ws[0].at)}` : ''}`) && ok;
  // Ruling 538ov: [26.5, 46.0] stands on a dune now. The far place is on the camp's own path, 7 m from the table's stop toward the gap.
  t = await walk([20.33, 47.56], { stop: 0.3, perFrame: 4 });
  await e.step(1);
  const far = Math.hypot(lies[0] - t.walker.x, lies[2] - t.walker.z);
  ws = (await state()).words;
  ok = check(t.left <= 0.35 && far > 4 && ws.length === 1 && `${ws[0].kind} ${ws[0].thing} ${ws[0].text} ${ws[0].near}` === 'dropped_far_once torch Pick up your torch. true',
    `5 | walked to ${at2([t.walker.x, t.walker.z])}, ${f3(far)} m from the torch (the kit's far is 4 m): ${told(ws)}${ws[0] ? `, at reading distance ${ws[0].near}` : ''}`) && ok;
  await e.step(1200, 4);
  ws = (await state()).words;
  ok = check(ws.length === 0, `5 | 20 s on, standing: lines ${told(ws)}`) && ok;
  t = await walk([lies[0], lies[2]], { stop: 0.4, perFrame: 4 });
  await e.step(1);
  ws = (await state()).words;
  ok = check(ws.map((x) => x.kind).join(',') === 'dropped_above', `5 | back at ${at2([t.walker.x, t.walker.z])}: ${told(ws)}`) && ok;
  ok = (await take('left', 'torch', '5 | torch taken back')) && ok;
  r = await e.report(); s = await state();
  ok = check(r.tools.torch.lit === true && s.words.length === 0, `5 | torch ${r.tools.torch.location}, lit ${r.tools.torch.lit}; lines ${told(s.words)}`) && ok;
  works(ok, `the lit torch let go by an opened hand, its line above it after 3 s, the far line once, taken back by a closed hand still lit (${by()})`);

  } // not QUICK

  // ---- 6. the three crate lids -------------------------------------------------------------------------------
  s = await state();
  ok = check(s.lids === '00000', `6 | lids before: ${s.lids}`);
  r = await e.report();
  if (r.tools.prybar.location !== 'main_hand') {
    // The bar taken from its loop into the main hand: the hand closed where the things ride.
    g = await reach('right', await ridePoint());
    a = await grip('right', 1);
    r = await e.report();
    ok = check(r.tools.prybar.location === 'main_hand', `6 | ${by()} | the main hand closed where the things ride, ${f3(g.far)} m from the head: ${one(a)}; pry bar ${r.tools.prybar.location}, disc ${r.tools.disc.location}, brush ${r.tools.brush.location}`) && ok;
  }
  pose.right = SHOULDER;
  for (const id of ['right_edge', 'stack_top', 'left_of_tent']) {
    const c = CRATES[id];
    ok = (await go(false, c.way, `6 | ${id} | the way, the bar carried at the shoulder`)) > 0 && ok;
    t = await walk([c.centre[0], c.centre[2]], { stop: 0.45, perFrame: 4 });
    await rest();
    await w.lookAt([c.centre[0], 0, c.centre[2]]);
    await e.step(30);
    const stands = outside(c, t.walker.x, t.walker.z);
    const carried = toBox(c, await restAt('right'));
    const before = (await state()).lids;
    ok = check(carried > BAR_TOUCH_M && before[{ right_edge: 4, stack_top: 2, left_of_tent: 3 }[id]] === '0',
      `6 | ${id} | he stands at ${at2([t.walker.x, t.walker.z])}, ${f3(stands)} m outside the crate's box, for 30 ticks; the hand that holds the bar, at his shoulder, is ${f3(carried)} m from the box (the touch is ${BAR_TOUCH_M} m): lids ${before}`) && ok;
    const lid = topPoint(c, t.walker.x, t.walker.z, 0.15, 0.03);
    n0 = await count();
    g = await reach('right', lid);
    a = await since(n0);
    s = await state();
    ok = check(g.far <= ARM_M && a.length === 1 && a[0].hand === 'main' && a[0].kind === 'use' && a[0].action === 'pry_camp_crate' && s.lids !== before,
      `6 | ${id} | ${by()} | the hand that holds the bar at the lid, ${at3(lid)}, ${f3(g.far)} m from the head, no press: ${one(a)}; lids ${before} > ${s.lids}${a[0] ? `; the session reads that hand at ${at3(a[0].at)}, ${f3(toBox(c, a[0].at))} m from the box` : ''}`) && ok;
    if (id === 'stack_top') { await shot('lid-levered-by-the-bar', [c.centre[0], c.centre[1] + 0.3, c.centre[2]]); }
    n0 = await count();
    await e.step(30);
    a = await since(n0);
    ok = check(a.length === 0, `6 | ${id} | 30 ticks on, the hand still at the open crate: ${one(a)}`) && ok;
  }
  s = await state();
  ok = check(s.lids === '00111' && s.opened === 3, `6 | lids ${s.lids}, opened ${s.opened}`) && ok;
  works(ok, `three crate lids levered open by touch: the hand that holds the bar at the lid, no press (${by()}); the two under the stack stay shut`);

  if (!QUICK) {
  // ---- 7. a solid stops him ----------------------------------------------------------------------------------
  ok = (await go(false, [[20.9, 53.2]], '7 | east of the tent')) > 0;
  t = await walk(TENT, { stop: 0.3, perFrame: 4 });
  ok = check(t.left > 1.4, `7 | ${SWING ? 'the arms swung' : 'the stick pushed'} straight at the tent's middle for ${t.ticks} ticks: held at ${at2([t.walker.x, t.walker.z])}, ${f3(t.left)} m from its middle`) && ok;
  works(ok, 'held at the tent\'s side');

  // ---- 8. out to the canyon mouth and back -------------------------------------------------------------------
  const ticks = await go(true, [[21.9, 52.6], [22.5, 49.5], MOUTH], '8 | round the crate stack, over open sand, to the mouth');
  ok = ticks > 0;
  ok = (await go(false, [[4.2, 27.5]], '8 | into the mouth')) > 0 && ok;
  r = await e.report(); s = await state();
  const out = s.visited.join(' > ');
  ok = check(s.areaId === '2' && s.stateId === 'front_canyon_entry' && r.tools.torch.location === 'other_hand' && r.tools.torch.lit === true
    && ['main_hand', 'rides_at'].includes(r.tools.prybar.location) && r.tools.disc.location === 'rides_at' && r.tools.brush.location === 'rides_at',
    `8 | area ${s.areaId}, id ${s.stateId}; torch ${r.tools.torch.location} lit ${r.tools.torch.lit}, pry bar ${r.tools.prybar.location}, disc ${r.tools.disc.location}, brush ${r.tools.brush.location}; ids: ${out}`) && ok;
  ok = (await go(true, [[8.0, 33.0]], '8 | back toward the camp')) > 0 && ok;
  s = await state();
  ok = check(s.areaId === '1' && s.stateId === 'camp_torch_lit', `8 | back: area ${s.areaId}, id ${s.stateId}; ids: ${s.visited.join(' > ')}`) && ok;
  works(ok, `ran from the camp to the canyon mouth in ${ticks} ticks (${f3(ticks / config.clock.tickHz)} s) with all three things: area 2, front_canyon_entry; back in the camp the camp ids return`);

  } // not QUICK

  const end = await e.report();
  if (SWING) say(`tracked hands alone: no controller at any tick; ${realSteps.length} walks ended with a real step in the room, the longest ${f3(Math.max(0, ...realSteps))} m, ${realSteps.filter((v) => v > 0.2).length} of them over 0.2 m; he ends ${f3(Math.hypot(off[0], off[1]))} m from the middle of his floor space (the room allowed is ${ROOM_M} m)`);
  say(`ticks in all: ${end.tick}; checks: ${checks.filter(Boolean).length} of ${checks.length} pass; mechanics of the camp played by headset hands (${MODE}${QUICK ? ', the quick part' : ''}): ${worked.filter(Boolean).length} of ${worked.length} work`);
} catch (err) {
  checks.push(false);
  say(`ERROR ${err && err.stack ? err.stack : err}`);
} finally {
  if (RECORD) writeFileSync(RECORD, `${lines.join('\n')}\n`);
  await e.close();
}
process.exit(checks.length > 0 && checks.every(Boolean) && worked.length === (QUICK ? 4 : 8) && worked.every(Boolean) ? 0 : 1);
