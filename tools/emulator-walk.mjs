// npm run emulator-walk: kit/08-BUILD-ORDER.md, Phase 2, step 2, in the headset emulator (iwer, Quest 3 profile).
// The walk enters through WebXR at the rough tier; the walker walks and turns by the sticks; the session's own
// frames step whole ticks and draw both eyes. Run twice from the start: the same list of session inputs must end
// in the same state. Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { openEmulator, wearer, writeRecord, f3, deg, emulatorVersion, RUN_SIZE } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const perTick = config.walk.walkSpeedMps / config.clock.tickHz;
const snap = config.walk.turn.snapDegrees;
const shot = process.argv.includes('--picture');

async function run() {
  const lines = [];
  const checks = [];
  const check = (name, ok, detail) => { checks.push(ok); lines.push(`check | ${ok ? 'pass' : 'FAIL'} | ${name} | ${detail}`); };
  const e = await openEmulator({ tier: 'rough' });
  const w = wearer(e, config);
  const place = (r) => `walker x ${f3(r.walker.x)} y ${f3(r.walker.y)} z ${f3(r.walker.z)} yaw ${f3(deg(r.walker.yaw))} deg, tick ${r.tick}`;
  try {
    const info = await e.page.evaluate(() => window.__DTE__.info());
    const r0 = await e.enter();
    lines.push(`entered through WebXR by the page's own button; tier ${info.tier}; ${place(r0)}`);
    check('the page presents a session', r0.presenting && r0.inSession, `presenting ${r0.presenting}`);
    check('the session draws two eyes', r0.eyes === 2, `${r0.eyes} eye views in the session's camera`);
    check('the tier is rough', info.tier === 'rough', `tier ${info.tier}`);
    check('the test holds the clock and the walk stands at tick 0', r0.clockTaken && r0.tick === 0 && r0.ticks === 0, `tick ${r0.tick}, ${r0.ticks} ticks stepped by ${r0.frames} session frames so far`);

    await w.setHead([0, 1.6, 0], 0);
    await e.set({ left: { p: [-0.2, 1.1, -0.3], stick: [0, 0] }, right: { p: [0.2, 1.1, -0.3], stick: [0, 0] } });
    await e.step(1);
    let a = await e.report();
    check('a frame steps the one tick asked of it', a.tick === 1 && a.steppedFrames === 1, `tick ${a.tick} after ${a.steppedFrames} stepped frame`);

    // The other hand's stick walks.
    await e.set({ left: { stick: [0, -1] } });
    await e.step(120);
    let b = await e.report();
    let went = Math.hypot(b.walker.x - a.walker.x, b.walker.z - a.walker.z);
    lines.push(`left stick pushed away for 120 ticks, one tick to a frame: ${place(b)}`);
    check('the left stick walks at walk.walkSpeedMps', Math.abs(went - 120 * perTick) < 1e-6, `went ${f3(went)} m; 120 ticks at ${config.walk.walkSpeedMps} m/s is ${f3(120 * perTick)} m`);
    check('120 ticks took 120 frames of the session', b.steppedFrames - a.steppedFrames === 120 && b.tick - a.tick === 120, `${b.steppedFrames - a.steppedFrames} stepped frames, ${b.tick - a.tick} ticks`);
    const ahead = Math.atan2(-(b.walker.x - a.walker.x), -(b.walker.z - a.walker.z));
    check('it walks the way the head looks', Math.abs(Math.sin(ahead - a.walker.yaw)) < 1e-6, `heading walked ${f3(deg(ahead))} deg, walker's yaw ${f3(deg(a.walker.yaw))} deg`);

    // The main hand's stick turns as walk.turn has it: snap.
    await e.set({ left: { stick: [0, 0] }, right: { stick: [1, 0] } });
    await e.step(20);
    let c = await e.report();
    lines.push(`right stick held to the right for 20 ticks: ${place(c)}`);
    check(`one push is one snap of walk.turn.snapDegrees to the right`, Math.abs(deg(b.walker.yaw - c.walker.yaw) - snap) < 1e-6, `turned ${f3(deg(b.walker.yaw - c.walker.yaw))} deg; snapDegrees is ${snap}; walk.turn.headset is "${config.walk.turn.headset}"`);
    check('a turn moves the walker nowhere', c.walker.x === b.walker.x && c.walker.z === b.walker.z, `moved ${f3(Math.hypot(c.walker.x - b.walker.x, c.walker.z - b.walker.z))} m`);
    for (let i = 0; i < 2; i++) {
      await e.set({ right: { stick: [0, 0] } });
      await e.step(2);
      await e.set({ right: { stick: [-1, 0] } });
      await e.step(2);
    }
    await e.set({ right: { stick: [0, 0] } });
    await e.step(1);
    let d = await e.report();
    lines.push(`right stick pushed to the left twice, let go between: ${place(d)}`);
    check('two pushes to the left are two snaps to the left', Math.abs(deg(d.walker.yaw - c.walker.yaw) - 2 * snap) < 1e-6, `turned ${f3(deg(d.walker.yaw - c.walker.yaw))} deg`);

    // Sideways and back by the same stick; the stick's click runs.
    await e.set({ left: { stick: [-1, 0] } });
    await e.step(60, 2);
    let s1 = await e.report();
    went = Math.hypot(s1.walker.x - d.walker.x, s1.walker.z - d.walker.z);
    lines.push(`left stick to the left for 60 ticks, two ticks to a frame: ${place(s1)}`);
    check('the left stick steps sideways', Math.abs(went - 60 * perTick) < 1e-6 && Math.abs(Math.sin(Math.atan2(-(s1.walker.x - d.walker.x), -(s1.walker.z - d.walker.z)) - d.walker.yaw) - 1) < 1e-6, `went ${f3(went)} m, to the left of the view at a right angle`);
    check('two ticks to a frame: 60 ticks took 30 frames', s1.steppedFrames - d.steppedFrames === 30, `${s1.steppedFrames - d.steppedFrames} stepped frames`);
    await e.set({ left: { stick: [0, 1], click: true } });
    await e.step(30);
    let s2 = await e.report();
    went = Math.hypot(s2.walker.x - s1.walker.x, s2.walker.z - s1.walker.z);
    lines.push(`left stick pulled back with its click held for 30 ticks: ${place(s2)}`);
    check('the stick pulled back with its click runs backward at walk.runSpeedMps', Math.abs(went - 30 * 2 * perTick * (config.walk.runSpeedMps / (2 * config.walk.walkSpeedMps))) < 1e-6, `went ${f3(went)} m; 30 ticks at ${config.walk.runSpeedMps} m/s is ${f3(30 * config.walk.runSpeedMps / config.clock.tickHz)} m`);

    // The head: its turn is the walker's, its own step across the floor moves the walker.
    await e.set({ left: { stick: [0, 0], click: false } });
    await w.setHead([0, 1.6, 0], 0.5);
    await e.step(1);
    let h1 = await e.report();
    check('the head turned 0.5 rad turns the walker 0.5 rad', Math.abs(h1.walker.yaw - s2.walker.yaw - 0.5) < 1e-6, `walker turned ${f3(h1.walker.yaw - s2.walker.yaw)} rad`);
    await w.setHead([0.3, 1.6, -0.2], 0.5);
    await e.step(1);
    let h2 = await e.report();
    went = Math.hypot(h2.walker.x - h1.walker.x, h2.walker.z - h1.walker.z);
    lines.push(`the head stepped 0.3 m to its right and 0.2 m ahead in the room: ${place(h2)}`);
    check('the head\'s own step across the floor moves the walker as far', Math.abs(went - Math.hypot(0.3, 0.2)) < 1e-6, `walker moved ${f3(went)} m; the head moved ${f3(Math.hypot(0.3, 0.2))} m`);
    check('the eye is drawn over the walker', Math.abs(h2.eye[0] - h2.walker.x) < 1e-4 && Math.abs(h2.eye[2] - h2.walker.z) < 1e-4 && Math.abs(h2.eye[1] - (h2.walker.y + 1.6)) < 1e-4, `eye of the session's camera at x ${f3(h2.eye[0])} y ${f3(h2.eye[1])} z ${f3(h2.eye[2])}; the walker's floor is at y ${f3(h2.walker.y)} and the head is 1.6 m up in the room`);

    // Frames that are asked for no tick step none.
    const framesBefore = h2.frames;
    await new Promise((done) => setTimeout(done, 400));
    const idle = await e.report();
    check('frames asked for no tick step none', idle.tick === h2.tick && idle.frames > framesBefore, `${idle.frames - framesBefore} session frames drawn, tick stayed ${idle.tick}`);

    const end = await e.report();
    lines.push(`end of the run: ${place(end)}; ${end.steppedFrames} stepped frames, ${end.ticks} ticks, area ${end.areaId}`);
    await e.exit();
    const after = await e.report();
    check('the session ends and the page is the desktop\'s again', !after.presenting && !after.inSession, `presenting ${after.presenting}`);
    return { lines, ok: checks.every(Boolean), inputs: end.inputsSha256, inputsCount: end.inputsCount, state: end.stateSha256 };
  } finally {
    await e.close();
  }
}

const one = await run();
const two = await run();
const same = one.inputs === two.inputs && one.state === two.state;
const lines = [
  `the walk in the headset emulator: kit/08-BUILD-ORDER.md, Phase 2, step 2. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`,
  'the emulator is not a headset: no line of this record is a number from a headset.',
  ...one.lines,
  `run 1: ${one.inputsCount} session inputs, sha256 ${one.inputs}; end state sha256 ${one.state}`,
  `run 2: ${two.inputsCount} session inputs, sha256 ${two.inputs}; end state sha256 ${two.state}`,
  `check | ${same ? 'pass' : 'FAIL'} | the same list of session inputs ends in the same state, run twice from the start | inputs ${one.inputs === two.inputs ? 'equal' : 'DIFFER'}, states ${one.state === two.state ? 'equal' : 'DIFFER'}`,
  `result: ${one.ok && two.ok && same ? 'every check passed' : 'A CHECK FAILED'}`,
];
if (shot) {
  // One unmarked picture of the session as the emulator shows it, both eyes, for a report. Git ignores out/work/.
  const e = await openEmulator({ tier: 'rough', width: 1280, height: 720 });
  try {
    await e.enter();
    await e.set({ head: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, left: { p: [-0.25, 1.25, -0.45] }, right: { p: [0.25, 1.25, -0.45] } });
    await e.step(3);
    const dir = join(process.cwd(), 'out', 'work', 'headset-session');
    mkdirSync(dir, { recursive: true });
    await e.page.screenshot({ path: join(dir, 'emulator-walk-both-eyes.png') });
  } finally { await e.close(); }
}
const rec = writeRecord('emulator-walk.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(one.ok && two.ok && same ? 0 : 1);
