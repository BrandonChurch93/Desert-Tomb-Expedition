// npm run emulator-hands: the hands' early test of kit/03-METHOD.md (Phase 2, on stand-ins), in the headset
// emulator (iwer, Quest 3 profile): a scripted reach, grab, use and put-down of each thing in `hands`, by emulated
// controllers (squeeze, trigger) and by emulated tracked hands (pinch). Every thing is a stand-in.
// Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, emulatorVersion, RUN_SIZE, CAMP_WAY_OUT, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { progress } from './lib/progress.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const pathOf = (id) => layout.areas.find((a) => String(a.id) === String(id)).path.map((s) => s.p);
const SLOT = { left: 'other', right: 'main' };
const LOCATION = { left: 'other_hand', right: 'main_hand' };
const RIDE_UP = 0.9; // where a riding thing rides above the floor under the walker (src/hands/tools.ts)

// HANDS_PART=1 or 2 runs one part alone into a record of its own (emulator-hands-part-N.txt), so that each ends well
// inside a run's time stop; `node tools/emulator-join.mjs hands` joins the two. Part 1: every thing at the camp, by
// controllers and then by tracked hands. Part 2: the pry bar, the sun disc and the torch are taken at the crate again
// by controllers and the torch is lit (without part 1's put-downs on the floor), then the walk to the door seal, the
// uses at the seal and the iron holder. Without HANDS_PART: all, whole, as before.
const PART = process.env.HANDS_PART || '';
if (!['', '1', '2'].includes(PART)) throw new Error(`HANDS_PART is 1 or 2, not ${PART}`);

const lines = [];
// Each line is also said at once on the error stream, so that a long run shows where it is.
const keep = lines.push.bind(lines);
// Since follow-up 16 each said line is stamped with the seconds since the run began, and a long walk says "still going"
// while it goes: the walk to the door seal is one check for some 1500 ticks, and on the eleventh landing's merge it
// said nothing for more than five minutes, which read as a hang and was none. The stamps and the "still going" lines
// are on the error stream only: no wall-clock time reaches the record.
const going = progress({ now: () => Number(process.hrtime.bigint() / 1000000n) / 1000, write: (text) => process.stderr.write(`. ${text}\n`), everyS: 20 });
lines.push = (line) => { going.say(String(line).slice(0, 140)); return keep(line); };
const checks = [];
const say = (thing, step, by, text) => lines.push(`${thing} | ${step} | ${by} | ${text}`);
const check = (thing, step, by, ok, text) => { checks.push(ok); lines.push(`${thing} | ${step} | ${by} | check ${ok ? 'pass' : 'FAIL'} | ${text}`); };

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
let walking = 'a walk';
w.beat = (ticks, left) => going.beat(walking, `${ticks} ticks walked on this leg, ${f3(left)} m were left before its last steps`);
const by = () => (w.mode === 'hand' ? 'tracked hand, pinch' : 'controller, squeeze');
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind} at tick ${a.tick}: ${a.action} (${a.detail})`).join('; ') : 'no action');

async function ridePoint() { const r = await e.report(); return [r.walker.x, r.walker.y + RIDE_UP, r.walker.z]; }
async function floorBeside(side, ahead = 0) {
  // A place on the floor 0.45 m to the hand's own side of the walker and `ahead` m in front, let go from 0.5 m above the floor.
  const r = await e.report();
  const sign = side === 'right' ? 1 : -1;
  return [
    r.walker.x + Math.cos(r.walker.yaw) * 0.45 * sign - Math.sin(r.walker.yaw) * ahead,
    r.walker.y + 0.5,
    r.walker.z - Math.sin(r.walker.yaw) * 0.45 * sign - Math.cos(r.walker.yaw) * ahead,
  ];
}
/** The reach: the walker comes within an arm of the place, bends, and the open hand goes there. */
async function reach(thing, side, point, label) {
  let r = await e.report();
  if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.55) await w.walkTo([point[0], point[2]], { stop: 0.4, perFrame: 2 });
  r = await e.report();
  await w.lookAt(point);
  const up = point[1] - r.walker.y;
  await w.setHead([0, up < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  r = await e.report();
  const stands = Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z);
  // A reach counts only from within an arm: the emulator would put a hand anywhere.
  check(thing, 'reach', by(), far <= ARM_M, `${side} hand at ${label}, ${at(point)}, ${f3(far)} m from the head (an arm here is ${ARM_M} m at most); the walker stands ${f3(stands)} m off`);
  return far <= ARM_M;
}
async function grab(thing, side, point, label) {
  const inArm = await reach(thing, side, point, label);
  const actions = await w.grip(side, 1);
  const r = await e.report();
  check(thing, 'grab', by(), inArm && actions.length === 1 && actions[0].action === 'pickup' && r.tools[thing].location === LOCATION[side], `${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
}
async function letGo(thing, side, point, label, want, wantLocation) {
  const inArm = await reach(thing, side, point, label);
  const actions = await w.grip(side, 0);
  const r = await e.report();
  check(thing, 'put-down', by(), inArm && actions.length === 1 && actions[0].action === want && wantLocation.includes(r.tools[thing].location), `${one(actions)}; the ${thing} is now ${r.tools[thing].location} at ${at(r.tools[thing].position)}`);
}
/** Where a thing is now, a little above its own place so that the hand is not in the floor. */
async function placeOf(thing) { const r = await e.report(); const p = r.tools[thing].position; return [p[0], p[1] + 0.03, p[2]]; }
const use = async (thing, side) => { const actions = await w.use(side); return actions; };
/** The torch, held in the left hand, is carried to the camp's map table and lit over the lamp there. */
async function lightAtTheTable() {
  await w.setHead([0, 1.6, 0]);
  const table = pathOf(1)[3];
  const toTable = await w.walkTo([table[0], table[2]], { stop: 0.1 });
  await w.hand('left', [24.36, -0.33 + 0.2, 52.154]);
  await e.step(1);
  const litBy = await use('torch', 'left');
  const r = await e.report();
  check('torch', 'use', 'controller, trigger', litBy.length === 1 && litBy[0].action === 'light_torch' && r.tools.torch.lit === true, `walked ${toTable.ticks} ticks to the map table, the torch held over the lamp; ${one(litBy)}; the torch is lit: ${r.tools.torch.lit}`);
}

try {
  lines.push(`the hands' early test in the headset emulator: kit/03-METHOD.md, The hands and the tools, Verification test (Phase 2, on stand-ins). The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing and both hands are stand-ins.');
  if (PART) lines.push(`this record is part ${PART} of 2 of the hands run (HANDS_PART=${PART}), run alone: ${PART === '1' ? 'every thing at the camp, by controllers and then by tracked hands; the walk to the door seal, the uses at the seal and the iron holder are part 2' : 'the pry bar, the sun disc and the torch taken at the crate again by controllers and the torch lit, then the walk to the door seal, the uses at the seal and the iron holder; the put-downs on the floor and the tracked hands at the camp are part 1'}. The two parts are joined by tools/emulator-join.mjs`);
  let r;
  const r0 = await e.enter();
  check('session', 'enter', 'the page\'s own button', r0.presenting && r0.eyes === 2 && r0.tick === 0, `presenting ${r0.presenting}, ${r0.eyes} eye views, tick ${r0.tick}`);
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);

  if (PART !== '2') {
  // ---- controllers -------------------------------------------------------------------------------------------
  // The brush: on the belt from the start.
  await grab('brush', 'right', await ridePoint(), 'the belt');
  say('brush', 'use', 'controller, trigger', `${one(await use('brush', 'right'))}; its uses are at the door seal and the treasury wall: the seal is brushed clear below, at the door`);
  await letGo('brush', 'right', await floorBeside('right'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('brush', 'right', await placeOf('brush'), 'the brush on the floor');
  await letGo('brush', 'right', await ridePoint(), 'the belt', 'holster', ['rides_at']);

  // The pry bar: in the open crate.
  await grab('prybar', 'right', await placeOf('prybar'), 'the pry bar in the open crate');
  const pryUse = await use('prybar', 'right');
  say('prybar', 'use', 'controller, trigger', `${one(pryUse)}; MISSING: the live code has no use of the pry bar by a hand or a key (crates, the trap stone, the gears and the scorpion are steps of the walk's script only)`);
  await letGo('prybar', 'right', await floorBeside('right'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('prybar', 'right', await placeOf('prybar'), 'the pry bar on the floor');
  await letGo('prybar', 'right', await ridePoint(), 'the place where it rides (the belt loop)', 'holster', ['rides_at']);

  // The sun disc: in the open crate.
  await grab('disc', 'right', await placeOf('disc'), 'the sun disc in the open crate');
  say('disc', 'use', 'controller', 'its use is at the door seal: below, at the door. MISSING: `hands` gives it to both hands; the live code holds it in one');
  await letGo('disc', 'right', await floorBeside('right'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('disc', 'right', await placeOf('disc'), 'the sun disc on the floor');
  await letGo('disc', 'right', await ridePoint(), 'the place where it rides (the satchel)', 'holster', ['rides_at']);

  // The torch: in the open crate, unlit; lit at the lamp on the camp's map table.
  await grab('torch', 'left', await placeOf('torch'), 'the torch in the open crate');
  await letGo('torch', 'left', await floorBeside('left'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('torch', 'left', await placeOf('torch'), 'the torch on the floor');
  await lightAtTheTable();

  // ---- tracked hands -----------------------------------------------------------------------------------------
  await w.setMode('hand', { left: true });
  r = await e.report();
  check('torch', 'hold', 'tracked hand, pinch', r.tools.torch.location === 'other_hand', `the emulator changed from controllers to tracked hands with the left hand kept shut: the torch is ${r.tools.torch.location}`);
  // The riding things ride at one point in the live code, and a hand there takes the first of them: the pry bar.
  await grab('prybar', 'right', await ridePoint(), 'the place where it rides');
  await letGo('prybar', 'right', await floorBeside('right'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('prybar', 'right', await placeOf('prybar'), 'the pry bar on the floor');
  await letGo('torch', 'left', await floorBeside('left'), 'the floor beside the walker', 'drop', ['ground']);
  r = await e.report();
  check('torch', 'put-down', 'tracked hand, pinch', r.tools.torch.lit === true, `on the floor the torch stays lit: ${r.tools.torch.lit}`);
  await grab('disc', 'left', await ridePoint(), 'the place where it rides');
  await letGo('disc', 'left', await floorBeside('left'), 'the floor beside the walker', 'drop', ['ground']);
  await grab('brush', 'left', await ridePoint(), 'the belt');
  await letGo('brush', 'left', await floorBeside('left', 0.3), 'the floor beside the walker, 0.3 m ahead of the sun disc', 'drop', ['ground']);
  await grab('brush', 'left', await placeOf('brush'), 'the brush on the floor');
  await letGo('brush', 'left', await ridePoint(), 'the belt', 'holster', ['rides_at']);
  await grab('disc', 'left', await placeOf('disc'), 'the sun disc on the floor');
  await letGo('disc', 'left', await ridePoint(), 'the place where it rides (the satchel)', 'holster', ['rides_at']);
  await letGo('prybar', 'right', await ridePoint(), 'the place where it rides (the belt loop)', 'holster', ['rides_at']);
  await grab('torch', 'left', await placeOf('torch'), 'the torch on the floor');
  await w.setHead([0, 1.6, 0]);
  } else {
  // ---- part 2's own way to the same hold: the things from the crate to where they ride, the torch lit ---------
  await grab('prybar', 'right', await placeOf('prybar'), 'the pry bar in the open crate');
  await letGo('prybar', 'right', await ridePoint(), 'the place where it rides (the belt loop)', 'holster', ['rides_at']);
  await grab('disc', 'right', await placeOf('disc'), 'the sun disc in the open crate');
  await letGo('disc', 'right', await ridePoint(), 'the place where it rides (the satchel)', 'holster', ['rides_at']);
  await grab('torch', 'left', await placeOf('torch'), 'the torch in the open crate');
  await lightAtTheTable();
  }

  if (PART !== '1') {
  // ---- to the door seal, by the sticks -----------------------------------------------------------------------
  walking = 'the walk to the door seal';
  await w.setMode('controller', { left: true });
  let walked = 0;
  for (const p of [...CAMP_WAY_OUT, ...[pathOf(1)[4], ...pathOf(2).slice(1, 4)].map((q) => [q[0], q[2]])]) walked += (await w.walkTo(p, { stop: 0.3, run: true })).ticks;
  walked += (await w.walkTo([0.25, 1.3], { stop: 0.05 })).ticks;
  r = await e.report();
  check('walk', 'to the door seal', 'controller, left stick', Math.hypot(r.walker.x - 0.25, r.walker.z - 1.3) < 0.3 && r.tools.torch.location === 'other_hand', `${walked} ticks, run by the left stick with its click held, round the camp's solids and then along the layout's path points, the torch in the left hand; walker at ${at([r.walker.x, r.walker.y, r.walker.z])}, area ${r.areaId}`);

  // The brush and the sun disc are used at the seal: a tracked hand has no trigger, so an empty hand shut on nothing is the use.
  await w.setMode('hand', { left: true });
  await w.lookAt([0, 0.9, 0.32]);
  await w.hand('right', [0, 0.9, 0.5]);
  await e.step(1);
  const seal = await w.grip('right', 1);
  r = await e.report();
  check('brush', 'use', 'tracked hand, pinch', r.mechanisms.doorSealBrushed === true, `the empty right hand shut at the socket ring; ${one(seal)}; the seal is brushed clear: ${r.mechanisms.doorSealBrushed}, the brush ${r.tools.brush.location}`);
  check('disc', 'use', 'tracked hand, pinch', seal.length === 1 && seal[0].action === 'door_open' && r.mechanisms.doorSunDiscFitted && r.mechanisms.doorSunDiscTurned, `the same press: ${one(seal)}; disc fitted ${r.mechanisms.doorSunDiscFitted}, turned ${r.mechanisms.doorSunDiscTurned}; the disc is ${r.tools.disc.location}. MISSING: one press does both in the live code, and no hand carries the disc to the socket or turns it`);
  await w.grip('right', 0);

  // The torch's put-down: the iron holder at the door seal; and taken back from it.
  const holder = [0.85, 0.85, 1.1];
  await letGo('torch', 'left', holder, 'the iron holder at the door seal (src/hands/tools.ts, holder_door_seal)', 'place_in_holder', ['door_seal_holder']);
  r = await e.report();
  check('torch', 'put-down', 'tracked hand, pinch', r.torchHolderId === 'holder_door_seal' && r.tools.torch.lit === true, `the torch stands in ${r.torchHolderId}, lit: ${r.tools.torch.lit}`);
  await grab('torch', 'left', holder, 'the iron holder at the door seal');
  } else {
  say('all', 'the walk to the door seal, the uses at the seal, the iron holder', 'none', 'not in this part: they are part 2 of the hands run (HANDS_PART=2)');
  }

  // The key and the mask.
  say('key', 'reach, grab, use, put-down', 'none', 'MISSING: not reached in this run. The key lies on the pedestal of the key room (area 6), behind the rooms of the way in; this run ends at the door seal');
  say('mask', 'reach, grab, use, put-down', 'none', 'MISSING: not reached in this run. The mask lies in the sarcophagus (area 8); this run ends at the door seal');
  lines.push('all | walking with tracked hands | MISSING: a tracked hand has no stick, so with tracked hands the walker moves only by the wearer\'s own steps across his floor; every walk of this run is by a controller\'s stick');
  lines.push('all | nothing passes through the hand, the thing or the world | MISSING: not measured. The live code has no shape for a hand or a held thing, so nothing stops a hand at a solid');
  lines.push('all | the riding places | MISSING: the pry bar, the sun disc and the brush ride at one point over the walker\'s floor in the live code, so a hand there takes the first of them and cannot choose');
  const end = await e.report();
  const perFrame = end.steppedFrames ? end.ticks / end.steppedFrames : 0;
  lines.push(`end of the run: tick ${end.tick}, ${end.steppedFrames} stepped session frames, ${f3(perFrame)} ticks to a frame on average and never more than ${config.clock.maxCatchUpTicks}; every grab, use and let-go above is one tick of the session, named by its tick`);
  lines.push(`${end.inputsCount} session inputs, sha256 ${end.inputsSha256}; end state sha256 ${end.stateSha256}`);
} catch (err) {
  checks.push(false);
  lines.push(`the run stopped: ${String((err && err.message) || err).split('\n')[0]}`);
} finally {
  await e.close();
}
const ok = checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING are not passed`);
const gap = going.longest();
process.stderr.write(`. the run took ${Math.round(going.seconds())} s by the wall clock; the longest stretch between two said lines was ${Math.round(gap.seconds)} s, ended by: ${gap.endedAt.slice(0, 100)}\n`);
const rec = writeRecord(PART ? `emulator-hands-part-${PART}.txt` : 'emulator-hands.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
