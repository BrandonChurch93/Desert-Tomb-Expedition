// npm run emulator-sand (node tools/emulator-sand.mjs): a thing let go under the sand of the escape, in the headset
// emulator (iwer, Quest 3 profile). kit/02-SUBJECT.md, The pick-up messages: "In the escape a thing that has gone
// under the rising sand counts as out of reach whatever the depth". The escape does not start by a hand in the live
// code yet, so the test sets the state: the escape runs, the sand 0.5 m deep in the burial chamber.
// The rooms' run (tools/emulator-rooms.mjs) tried this beside the sarcophagus, where the hand was inside the
// sarcophagus's solid: its lines "sand" measure that solid, not the sand. This run stands clear of every solid.
// Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, emulatorVersion, RUN_SIZE, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const M = config.messages;
const HZ = config.clock.tickHz;
const STAND = [0, -108]; // the burial chamber's floor, clear of every solid within 0.6 m (probed from the layout's solids by code)

const lines = [];
const checks = [];
const say = (text) => lines.push(`sand | ${text}`);
const check = (ok, what, text) => { checks.push(ok); lines.push(`sand | check ${ok ? 'pass' : 'FAIL'} | ${what} | ${text}`); };
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind} at tick ${a.tick}: ${a.action} (${a.detail})`).join('; ') : 'no action');
const of = (r, thing) => r.messages.filter((m) => m.thing === thing);

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
async function reach(side, point) {
  const r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}
async function stepTo(tick, every) {
  for (;;) {
    const r = await e.report();
    if (r.tick >= tick) return r;
    const n = Math.min(every, tick - r.tick);
    await e.step(n, Math.min(4, n));
  }
}

let failed = null;
try {
  lines.push(`a thing let go under the sand of the escape, in the headset emulator. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing is a stand-in. The test puts the walker in the burial chamber and sets the state of the escape: no stick walks there and no hand starts the escape in the live code yet.');
  await e.enter();
  let r = await e.report();
  await e.place(STAND[0], STAND[1], 0);
  await e.step(1);
  r = await e.report();
  const floorY = r.walker.y;
  say(`the walker is put in the burial chamber at ${at([r.walker.x, r.walker.y, r.walker.z])}, clear of every solid within 0.6 m; the sun disc is ${r.tools.disc.location} at ${at(r.tools.disc.position)}`);
  // The brush rides with the walker from the start: it is the thing let go here.
  const thing = 'brush';
  const ride = [r.walker.x, r.walker.y + 0.9, r.walker.z];
  let far = await reach('right', ride);
  let actions = await w.grip('right', 1);
  r = await e.report();
  check(far <= ARM_M && actions.length === 1 && actions[0].action === 'pickup' && r.tools[thing].location === 'main_hand', `controller, squeeze: the right hand takes the ${thing} from where it rides, from within an arm (${ARM_M} m)`, `${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
  await w.setHead([0, 1.6, 0]);
  const set = await e.mech({ escapeActive: true, escapeFurthestRoom: 'burial', escapeSandLevelM: { burial: 0.5 } });
  await e.step(1);
  r = await e.report();
  say(`the test sets the state: escapeActive, escapeFurthestRoom burial, the sand 0.5 m deep there (${set ? 'set' : 'NOT SET'}; in the state now ${f3(r.mechanisms.escapeSandLevelM.burial)} m); from then the tick's own rule lets the sand rise`);
  const point = [r.walker.x + Math.cos(r.walker.yaw) * 0.45, r.walker.y + 0.5, r.walker.z - Math.sin(r.walker.yaw) * 0.45];
  far = await reach('right', point);
  actions = await w.grip('right', 0);
  r = await e.report();
  const tick = r.tick;
  const lies = r.tools[thing].position;
  const depth0 = r.mechanisms.escapeSandLevelM.burial;
  const act = one(actions);
  const inSolid = actions.some((a) => /inside/.test(a.detail));
  r = await stepTo(tick + M.dropSeconds * HZ + 2, 30);
  const words = of(r, thing);
  const depth1 = r.mechanisms.escapeSandLevelM.burial;
  say(`the right hand lets the ${thing} go at ${at(point)}, ${f3(far)} m from the head, level with the sand's top; ${act}; it lies at ${at(lies)}, ${f3(lies[1] - floorY)} m above the floor (y ${f3(floorY)}); the sand is ${f3(depth0)} m deep at the let-go and ${f3(depth1)} m deep ${r.tick - tick} ticks later: the thing is ${f3(depth1 - (lies[1] - floorY))} m under the sand; walker now ${at([r.walker.x, r.walker.y, r.walker.z])}`);
  check(!inSolid, 'the hand let the thing go in no solid: what is measured is the sand', act);
  say(r.tools[thing].location === 'unreachable' && words.length === 0
    ? 'the thing under the sand is out of reach, with no words'
    : `NOT AS THE KIT HAS IT (kit/02-SUBJECT.md, The pick-up messages: "In the escape a thing that has gone under the rising sand counts as out of reach whatever the depth"): the thing under the sand is ${r.tools[thing].location}, with ${words.length ? `the words "${words[0].text}" (${words[0].kind}) at ${at(words[0].worldPosition)}` : 'no words'}: the live tick has no rule for the sand. Left, not mended: a mend needs the sand's depth of the thing's room in the tools' step (src/walk/state-table.ts, stepToolsAndMessages; src/hands/tools.ts, stepToolSystem), which the performer's list shares`);
  say('MISSING, emulator: one thing, one depth, one room; a thing let go above the sand that the sand then rises over is not tried');
} catch (err) {
  failed = err;
  lines.push(`the run stopped: ${String(err && err.message ? err.message : err).split('\n')[0]}`);
} finally {
  await e.close().catch(() => {});
}
const ok = !failed && checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING or NOT AS THE KIT HAS IT are not passed`);
const rec = writeRecord('emulator-sand.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
