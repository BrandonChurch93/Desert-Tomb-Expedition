// npm run emulator-draw: the session's draw between ticks, in the headset emulator (iwer, Quest 3 profile).
// The state steps whole ticks at clock.tickHz. A display of 72 or 90 Hz draws more often than that, so what is
// drawn is blended between the last two ticks. The emulator has no display rate of its own to set: the test makes
// each frame's time (its number over the rate) and the page chooses the whole ticks by the clock's own rule, as live.
// Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync } from 'node:fs';
import { openEmulator, writeRecord, emulatorVersion, RUN_SIZE } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const HZ = config.clock.tickHz;
const SPEED = config.walk.walkSpeedMps;
const EVEN_M = 1e-6; // how far the largest and the smallest step may differ and count as even, in metres: the run's own bound
const mm = (v) => (v * 1000).toFixed(4);

const lines = [
  `the session's draw between ticks, in the headset emulator. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`,
  'the emulator is not a headset: no line of this record is a number from a headset. The display rates are made by the test: frame k is given the time k over the rate, and no clock is read.',
  `the state steps ${HZ} whole ticks a second (clock.tickHz); the walker walks at ${SPEED} m/s (walk.walkSpeedMps) by the left stick, on the open sand of the camp, the head still.`,
];
const checks = [];
const check = (ok, what, text) => { checks.push(ok); lines.push(`check | ${ok ? 'pass' : 'FAIL'} | ${what} | ${text}`); };

/** One second of frames at `hz`, walking: the steps of the drawn place from frame to frame. */
async function second(hz, blend) {
  const e = await openEmulator({ tier: 'rough' });
  try {
    await e.enter();
    await e.set({ head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, left: { p: [-0.2, 1.2, -0.3], stick: [0, -1] }, right: { p: [0.2, 1.2, -0.3], stick: [0, 0] } });
    await e.step(6);
    const before = await e.report();
    await e.pace(hz, hz, blend);
    const r = await e.report();
    const d = r.drawn;
    // The first two frames are left out: the first has no frame before it, the second starts from a frame drawn at a whole tick.
    const stepsOf = (kx, kz) => d.slice(2).map((f, i) => Math.hypot(f[kx] - d[i + 1][kx], f[kz] - d[i + 1][kz]));
    const rig = stepsOf('x', 'z');
    const eye = stepsOf('eyeX', 'eyeZ');
    const noTick = d.slice(1).filter((f, i) => f.ticks === d[i].ticks).length;
    return {
      frames: d.length, ticks: r.tick - before.tick, noTick,
      rigMax: Math.max(...rig), rigMin: Math.min(...rig), eyeMax: Math.max(...eye), eyeMin: Math.min(...eye),
      went: Math.hypot(d[d.length - 1].eyeX - d[0].eyeX, d[d.length - 1].eyeZ - d[0].eyeZ),
      inputs: r.inputsSha256, state: r.stateSha256,
    };
  } finally { await e.close(); }
}

/** The other moving things: how the test sets each moving, and which drawn value of a frame is read. */
const THINGS = [
  { name: "the pillars hall's far door leaf", mech: { sunBeamHitsSeal: true }, key: 'farDoorX', read: 'drawn part, the left leaf\'s place across the door', unit: 'mm', scale: 1000, even: true },
  { name: 'the blade bridge swinging level', mech: { bridgeChainPulled: true }, key: 'bridgeDeployed', read: 'drawn from, the deck\'s part of its quarter turn', unit: 'of the swing', scale: 1, even: true },
  { name: "the key room's spiked ceiling", mech: { keyRoomTrapActive: true }, key: 'ceilingY', read: 'drawn part, the ceiling slab\'s height', unit: 'mm', scale: 1000, even: true },
  { name: "the key room's door slabs", mech: { keyRoomTrapActive: true }, key: 'keySlabsDrawnFrom', read: 'drawn from, the slabs\' part of their drop', unit: 'of the drop', scale: 1, even: true, frames: 0.5 },
  { name: "the sarcophagus's lid", mech: { sarcophagusUnlocked: true, sarcophagusLidOpenProgress: 0.001 }, key: 'lidX', read: 'drawn part, the lid\'s place along its slide', unit: 'mm', scale: 1000, even: true },
  { name: "the escape's sand in the burial chamber", place: [0, -108], mech: { escapeActive: true, escapeFurthestRoom: 'burial' }, key: 'sandBurialDrawnFrom', read: 'drawn from, the sand\'s depth', unit: 'mm', scale: 1000, even: true },
  // The blade: the number the picture is made from is measured (the state's angle, blended). The drawn part itself is
  // read beside it (`also`) and checked against that number in every frame (the mend of follow-up 9: src/scenes/blockout.ts, drawBladesFromState).
  { name: 'a swinging blade, seen from the near ledge', place: [0.5, -55.2], mech: null, key: 'bladeDrawnFrom', also: 'bladeTurn', read: 'drawn from, the state\'s angle of the first blade', unit: 'deg', scale: 180 / Math.PI, even: false },
];

/** One second of frames at `hz` (or the part of it `thing.frames` names) of one moving thing. */
async function secondOfThing(thing, hz, blend) {
  const e = await openEmulator({ tier: 'rough' });
  try {
    await e.enter();
    await e.set({ head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, left: { p: [-0.2, 1.2, -0.3], stick: [0, 0] }, right: { p: [0.2, 1.2, -0.3], stick: [0, 0] } });
    if (thing.place) await e.place(thing.place[0], thing.place[1], 0);
    if (thing.mech && !(await e.mech(thing.mech))) throw new Error(`the test could not set ${thing.name} moving`);
    await e.step(6);
    const before = await e.report();
    await e.pace(Math.round(hz * (thing.frames ?? 1)), hz, blend);
    const r = await e.report();
    const d = r.drawn.map((f) => f.things[thing.key]);
    if (d.some((v) => typeof v !== 'number')) throw new Error(`${thing.name}: the frame has no drawn value ${thing.key}`);
    const steps = d.slice(2).map((v, i) => Math.abs(v - d[i + 1]));
    const also = thing.also ? r.drawn.map((f) => f.things[thing.also]) : null;
    const alsoOk = also && also.every((v) => typeof v === 'number');
    const alsoRange = alsoOk ? Math.max(...also) - Math.min(...also) : null;
    // The drawn part against the number its frame was drawn from, frame by frame: the largest difference.
    const alsoOff = alsoOk ? Math.max(...also.map((v, i) => Math.abs(v - d[i]))) : null;
    return { frames: d.length, ticks: r.tick - before.tick, max: Math.max(...steps), min: Math.min(...steps), all: Math.abs(d[d.length - 1] - d[0]), alsoRange, alsoOff, inputs: r.inputsSha256, state: r.stateSha256 };
  } finally { await e.close(); }
}

/** One second of frames at `hz`: the right stick held to the side with the turn set smooth, or the tomb door opening. */
async function secondOf(what, hz, blend) {
  const e = await openEmulator({ tier: 'rough' });
  try {
    await e.enter();
    const turning = what === 'turn';
    await e.set({ head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, left: { p: [-0.2, 1.2, -0.3], stick: [0, 0] }, right: { p: [0.2, 1.2, -0.3], stick: [turning ? 1 : 0, 0] } });
    const set = turning ? await e.turn('smooth') : await e.mech({ doorSunDiscTurned: true });
    if (!set) throw new Error(`the test could not set the ${what}`);
    await e.step(6);
    const before = await e.report();
    await e.pace(hz, hz, blend);
    const r = await e.report();
    const d = r.drawn;
    const wrap = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    const steps = d.slice(2).map((f, i) => (turning ? wrap(f.yaw - d[i + 1].yaw) : Math.abs(f.doorY - d[i + 1].doorY)));
    const all = turning ? wrap(d[d.length - 1].yaw - d[0].yaw) : Math.abs(d[d.length - 1].doorY - d[0].doorY);
    if (turning) await e.turn('snap');
    return {
      frames: d.length, ticks: r.tick - before.tick, max: Math.max(...steps), min: Math.min(...steps), all,
      progress: [before.mechanisms.tombDoorOpenProgress, r.mechanisms.tombDoorOpenProgress],
      inputs: r.inputsSha256, state: r.stateSha256,
    };
  } finally { await e.close(); }
}

// DRAW_PART=1, 2, 3 or 4 runs one part alone into a record of its own (emulator-draw-part-N.txt), so that each ends inside
// 15 minutes on a slow machine. Part 1: the walk, the smooth turn, the tomb door's slab. Part 2: the first four of the
// other moving things. Part 3: the lid and the escape's sand. Part 4: a swinging blade (the sand's sessions are slow on software drawing,
// so the blade has a part of its own). Without DRAW_PART: all.
const PART = process.env.DRAW_PART || '';
if (!['', '1', '2', '3', '4'].includes(PART)) throw new Error(`DRAW_PART is 1, 2, 3 or 4, not ${PART}`);
const THINGS_NOW = PART === '1' ? [] : PART === '2' ? THINGS.slice(0, 4) : PART === '3' ? THINGS.slice(4, 6) : PART === '4' ? THINGS.slice(6) : THINGS;
if (PART) lines.push(`this record is part ${PART} of 4 of the draw run (DRAW_PART=${PART}), run alone, in the headset emulator: ${PART === '1' ? 'the walk, the smooth turn, the tomb door\'s slab' : THINGS_NOW.map((t) => t.name).join('; ')}. The four parts together are the whole run`);
let failed = null;
try {
  if (PART === '' || PART === '1') {
  for (const hz of [72, 90]) {
    const want = SPEED / hz;
    const plain = await second(hz, false);
    const blent = await second(hz, true);
    lines.push(`${hz} Hz | drawn at the last whole tick, no blend | ${plain.frames} frames, ${plain.ticks} ticks, ${plain.noTick} frames of no tick | the eye's step frame to frame: largest ${mm(plain.eyeMax)} mm, smallest ${mm(plain.eyeMin)} mm | the floor space's: largest ${mm(plain.rigMax)} mm, smallest ${mm(plain.rigMin)} mm`);
    lines.push(`${hz} Hz | blended between the last two ticks | ${blent.frames} frames, ${blent.ticks} ticks, ${blent.noTick} frames of no tick | the eye's step frame to frame: largest ${mm(blent.eyeMax)} mm, smallest ${mm(blent.eyeMin)} mm | the floor space's: largest ${mm(blent.rigMax)} mm, smallest ${mm(blent.rigMin)} mm | ${SPEED} m/s over ${hz} is ${mm(want)} mm`);
    check(plain.eyeMin < EVEN_M && Math.abs(plain.eyeMax - SPEED / HZ) < EVEN_M, `${hz} Hz without the blend the drawn place judders: a frame of no tick stands still, the others step a whole tick's way`, `smallest ${mm(plain.eyeMin)} mm, largest ${mm(plain.eyeMax)} mm; a tick's way is ${mm(SPEED / HZ)} mm`);
    check(blent.eyeMax - blent.eyeMin < EVEN_M && Math.abs(blent.eyeMax - want) < EVEN_M, `${hz} Hz with the blend the drawn place moves by even steps frame to frame`, `largest less smallest ${mm(blent.eyeMax - blent.eyeMin)} mm (the check allows ${mm(EVEN_M)} mm); each step ${mm(blent.eyeMax)} mm against ${mm(want)} mm`);
    check(blent.state === plain.state && blent.inputs === plain.inputs && blent.ticks === plain.ticks, `${hz} Hz the blend does not touch the state: the same frames with and without it end in the same state`, `${blent.ticks} ticks both; inputs sha256 ${blent.inputs.slice(0, 16)} both; end state sha256 ${blent.state.slice(0, 16)} both`);
  }
  // A smooth turn (walk.turn: snap is the headset's default, smooth an option the walker can switch on).
  const TURN = config.walk.turn.smoothDegreesPerSecond;
  const EVEN_DEG = 1e-6;
  const dg = (rad) => ((rad * 180) / Math.PI).toFixed(6);
  lines.push(`the smooth turn, in the headset emulator: the test sets the session's turn to smooth (walk.turn: an option the walker can switch on; the headset's default stays snap) and holds the right stick to the side; ${TURN} degrees a second (walk.turn.smoothDegreesPerSecond), the walker standing`);
  for (const hz of [72, 90]) {
    const plain = await secondOf('turn', hz, false);
    const blent = await secondOf('turn', hz, true);
    lines.push(`${hz} Hz smooth turn, emulator | no blend | ${plain.frames} frames, ${plain.ticks} ticks | the drawn turn's step frame to frame: largest ${dg(plain.max)} deg, smallest ${dg(plain.min)} deg | ${dg(plain.all)} deg from the first frame to the last`);
    lines.push(`${hz} Hz smooth turn, emulator | blended between the last two ticks | ${blent.frames} frames, ${blent.ticks} ticks | the drawn turn's step frame to frame: largest ${dg(blent.max)} deg, smallest ${dg(blent.min)} deg | ${dg(blent.all)} deg from the first frame to the last | an even turn is ${(TURN / hz).toFixed(6)} deg a frame`);
    check(plain.min < 1e-9 && Math.abs((plain.max * 180) / Math.PI - TURN / HZ) < EVEN_DEG, `${hz} Hz emulator, without the blend the smooth turn judders: a frame of no tick stands still, the others turn a whole tick's part`, `smallest ${dg(plain.min)} deg, largest ${dg(plain.max)} deg (a tick turns ${(TURN / HZ).toFixed(6)} deg)`);
    check(((blent.max - blent.min) * 180) / Math.PI < EVEN_DEG && Math.abs((blent.max * 180) / Math.PI - TURN / hz) < EVEN_DEG, `${hz} Hz emulator, with the blend the smooth turn is drawn by even steps frame to frame`, `largest less smallest ${dg(blent.max - blent.min)} deg (the check allows ${EVEN_DEG} deg); the step ${dg(blent.max)} deg against ${(TURN / hz).toFixed(6)} deg`);
    check(blent.state === plain.state && blent.inputs === plain.inputs && blent.ticks === plain.ticks, `${hz} Hz emulator, the blend does not touch the state of the smooth turn`, `${blent.ticks} ticks both; inputs sha256 ${blent.inputs}; end state sha256 ${blent.state}`);
  }
  // A moving thing: the tomb door's slab, travelling down as the state's tombDoorOpenProgress grows.
  lines.push(`a moving thing, in the headset emulator: the tomb door's slab. The test sets the state's doorSunDiscTurned (no hand turned the disc in this run: the seal's fit and turn by a hand are not this branch's); from then the tick opens the door, 1/${8 * HZ} of its way a tick (the slab travels 3.2 m down into the floor in 8 s), and the slab's drawn height is read each frame`);
  for (const hz of [72, 90]) {
    const plain = await secondOf('door', hz, false);
    const blent = await secondOf('door', hz, true);
    const tickMm = plain.max * 1000;
    lines.push(`${hz} Hz the door's slab, emulator | no blend | ${plain.frames} frames, ${plain.ticks} ticks, the door's progress ${plain.progress[0].toFixed(6)} to ${plain.progress[1].toFixed(6)} | the slab's drawn step frame to frame: largest ${mm(plain.max)} mm, smallest ${mm(plain.min)} mm`);
    lines.push(`${hz} Hz the door's slab, emulator | blended between the last two ticks | ${blent.frames} frames, ${blent.ticks} ticks, the door's progress ${blent.progress[0].toFixed(6)} to ${blent.progress[1].toFixed(6)} | the slab's drawn step frame to frame: largest ${mm(blent.max)} mm, smallest ${mm(blent.min)} mm | an even step is ${mm((plain.max * HZ) / hz)} mm a frame (a tick's way ${tickMm.toFixed(4)} mm, as measured without the blend)`);
    check(plain.min < 1e-9 && plain.max > 1e-4, `${hz} Hz emulator, without the blend the slab judders: a frame of no tick stands still, the others move a whole tick's way`, `smallest ${mm(plain.min)} mm, largest ${mm(plain.max)} mm`);
    check(blent.max - blent.min < EVEN_M && Math.abs(blent.max - (plain.max * HZ) / hz) < EVEN_M, `${hz} Hz emulator, with the blend the slab is drawn moving by even steps frame to frame`, `largest less smallest ${mm(blent.max - blent.min)} mm (the check allows ${mm(EVEN_M)} mm); the step ${mm(blent.max)} mm against ${mm((plain.max * HZ) / hz)} mm`);
    check(blent.state === plain.state && blent.inputs === plain.inputs && blent.ticks === plain.ticks, `${hz} Hz emulator, the blend does not touch the state of the opening door`, `${blent.ticks} ticks both; inputs sha256 ${blent.inputs}; end state sha256 ${blent.state}`);
  }
  }
  // The other moving things (follow-up 7, item 4): each set moving by the test's own setting of the state, then one
  // second of frames at 72 and at 90 Hz, without the blend and with it.
  lines.push('the other moving things, in the headset emulator. No hand sets them moving in the live code yet (the rooms\' mechanisms by a hand are not this branch\'s), so the test sets the state\'s own switch for each and the tick moves it. "drawn part" is the part\'s own place read from the scene; "drawn from" is the number the picture of that frame was made from, where the staging has no one part to read');
  for (const thing of THINGS_NOW) {
    for (const hz of [72, 90]) {
      const plain = await secondOfThing(thing, hz, false);
      const blent = await secondOfThing(thing, hz, true);
      const u = (v) => `${(v * thing.scale).toFixed(6)} ${thing.unit}`;
      lines.push(`${hz} Hz ${thing.name}, emulator | no blend | ${plain.frames} frames, ${plain.ticks} ticks | ${thing.read}: step frame to frame largest ${u(plain.max)}, smallest ${u(plain.min)}; ${u(plain.all)} from the first frame to the last`);
      lines.push(`${hz} Hz ${thing.name}, emulator | blended between the last two ticks | ${blent.frames} frames, ${blent.ticks} ticks | ${thing.read}: step frame to frame largest ${u(blent.max)}, smallest ${u(blent.min)}; ${u(blent.all)} from the first frame to the last`);
      if (thing.even) {
        check(plain.min < 1e-12 && plain.max > 0, `${hz} Hz emulator, without the blend ${thing.name} judders: a frame of no tick stands still`, `smallest ${u(plain.min)}, largest ${u(plain.max)}`);
        check(blent.min > 0 && (blent.max - blent.min) < 1e-6 * blent.max + 1e-9 && Math.abs(blent.max - (plain.max * HZ) / hz) < 1e-6 * blent.max + 1e-9, `${hz} Hz emulator, with the blend ${thing.name} is drawn moving by even steps frame to frame`, `largest less smallest ${u(blent.max - blent.min)}; the step ${u(blent.max)} against ${u((plain.max * HZ) / hz)}, a tick's way by ${HZ}/${hz}`);
      } else {
        check(plain.min < 1e-12 && blent.min > 0, `${hz} Hz emulator, ${thing.name} swings as a pendulum, so its steps are not even by its nature: without the blend a frame of no tick stands still, with it no frame does`, `no blend smallest ${u(plain.min)}, largest ${u(plain.max)}; blended smallest ${u(blent.min)}, largest ${u(blent.max)}`);
      }
      if (thing.also) {
        lines.push(`${hz} Hz ${thing.name}, emulator | the drawn part itself (the first blade's pivot, its turn read from the scene): it turns through ${plain.alsoRange === null ? 'UNKNOWN (no part to read)' : u(plain.alsoRange)} in the second without the blend and ${blent.alsoRange === null ? 'UNKNOWN' : u(blent.alsoRange)} with it; against the state's angle its frame was drawn from, the largest difference in any frame is ${plain.alsoOff === null ? 'UNKNOWN' : u(plain.alsoOff)} without the blend and ${blent.alsoOff === null ? 'UNKNOWN' : u(blent.alsoOff)} with it`);
        check(plain.alsoOff !== null && blent.alsoOff !== null && plain.alsoOff < 1e-12 && blent.alsoOff < 1e-12 && plain.alsoRange > 0 && blent.alsoRange > 0, `${hz} Hz emulator, the drawn blade's turn is the state's angle in every frame, with and without the blend, and it swings (kit/02-SUBJECT.md line 249)`, `largest difference ${plain.alsoOff === null ? 'UNKNOWN' : u(plain.alsoOff)} without the blend, ${blent.alsoOff === null ? 'UNKNOWN' : u(blent.alsoOff)} with it; it turns through ${plain.alsoRange === null ? 'UNKNOWN' : u(plain.alsoRange)} and ${blent.alsoRange === null ? 'UNKNOWN' : u(blent.alsoRange)}`);
      }
      check(blent.state === plain.state && blent.inputs === plain.inputs && blent.ticks === plain.ticks, `${hz} Hz emulator, the blend does not touch the state of ${thing.name}`, `${blent.ticks} ticks both; inputs sha256 ${blent.inputs}; end state sha256 ${blent.state}`);
    }
  }
  lines.push('emulator, the key room\'s two door slabs: the staging draws them as a switch, shut once the state\'s keyRoomDoorDropProgress passes 0.35 (src/scenes/blockout.ts, setDoorsShut), so no part of theirs travels in the picture and there is nothing to blend but the number above; their solid goes down with the progress on whole ticks (src/scenes/colliders.ts, keyRoomSlabCentreY)');
  lines.push('MISSING, emulator: the scorpion and the falling things of the escape (kings, columns, the bridge\'s pieces, the tomb front) are not measured here. Things in a hand follow the hand; a thing let go lies where the tick put it');
  lines.push('MISSING: the walk drawn by the blend stands one tick (1/60 s) behind the state; the head and the hands are not held back. What a wearer feels of it is not known from an emulator');
} catch (err) {
  failed = err;
  lines.push(`the run stopped: ${String(err && err.message ? err.message : err).split('\n')[0]}`);
}
const ok = !failed && checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING are not passed`);
const rec = writeRecord(PART ? `emulator-draw-part-${PART}.txt` : 'emulator-draw.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
