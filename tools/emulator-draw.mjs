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

let failed = null;
try {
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
  lines.push('MISSING: a smooth turn drawn between ticks is in the code and not measured here: walk.turn.headset is snap, and a snap is drawn whole in its frame, no part of it shown');
  lines.push('MISSING: the moving things: each progress the state keeps (a door, a slab, the sand) is blended in the draw by the same part of a tick; no run here measures one. Things in a hand follow the hand; a thing let go lies where the tick put it');
  lines.push('MISSING: the walk drawn by the blend stands one tick (1/60 s) behind the state; the head and the hands are not held back. What a wearer feels of it is not known from an emulator');
} catch (err) {
  failed = err;
  lines.push(`the run stopped: ${String(err && err.message ? err.message : err).split('\n')[0]}`);
}
const ok = !failed && checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING are not passed`);
const rec = writeRecord('emulator-draw.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
