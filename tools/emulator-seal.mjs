// npm run emulator-seal: one run in the headset emulator (iwer, Quest 3 profile) that walks to the tomb's door seal with
// every tool the seal asks for, and through the doorway behind it, by the sticks: kit/09-QA-GAUNTLET.md, row 15, as far
// as the live code goes. The walker is tried against the shut slab, then against the slab while it opens, then walks
// through. Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, emulatorVersion, RUN_SIZE, CAMP_WAY_OUT, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const pathOf = (id) => layout.areas.find((a) => String(a.id) === String(id)).path.map((s) => s.p);
const HZ = config.clock.tickHz;
const LOCATION = { left: 'other_hand', right: 'main_hand' };
const RIDE_UP = 0.9; // where a riding thing rides above the floor under the walker (src/hands/tools.ts)
const OPEN_SECONDS = 8; // the slab's way down takes 8 s in the state (src/scenes/mechanisms.ts)
const SOLID_GOES_AT = 0.85; // the slab's solid goes at this part of its way (src/scenes/blockout.ts)

const lines = [];
const keep = lines.push.bind(lines);
lines.push = (line) => { process.stderr.write(`. ${String(line).slice(0, 140)}\n`); return keep(line); };
const checks = [];
const say = (part, text) => lines.push(`${part} | ${text}`);
const check = (part, ok, what, text) => { checks.push(ok); lines.push(`${part} | check ${ok ? 'pass' : 'FAIL'} | ${what} | ${text}`); };
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;
const here = (r) => at([r.walker.x, r.walker.y, r.walker.z]);
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind} at tick ${a.tick}: ${a.action} (${a.detail})`).join('; ') : 'no action');
const carried = (r) => ['torch', 'prybar', 'disc', 'brush'].map((t) => `${t} ${r.tools[t].location}`).join(', ');

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);

async function ridePoint() { const r = await e.report(); return [r.walker.x, r.walker.y + RIDE_UP, r.walker.z]; }
async function placeOf(thing) { const p = (await e.report()).tools[thing].position; return [p[0], p[1] + 0.03, p[2]]; }
async function reach(side, point) {
  let r = await e.report();
  if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.55) await w.walkTo([point[0], point[2]], { stop: 0.4, perFrame: 2 });
  r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}
async function grab(thing, side, point, label) {
  const far = await reach(side, point);
  const actions = await w.grip(side, 1);
  const r = await e.report();
  check('the tools', far <= ARM_M && actions.length === 1 && actions[0].action === 'pickup' && r.tools[thing].location === LOCATION[side], `the ${side} hand picks up the ${thing} from ${label}, within an arm (${ARM_M} m)`, `hand ${f3(far)} m from the head; ${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
}
async function ride(thing, side, label) {
  const far = await reach(side, await ridePoint());
  const actions = await w.grip(side, 0);
  const r = await e.report();
  check('the tools', far <= ARM_M && actions.length === 1 && actions[0].action === 'holster' && r.tools[thing].location === 'rides_at', `the ${side} hand puts the ${thing} where it rides (${label})`, `${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
}
/** Pushes the left stick toward a place behind the slab and says how far the walker came. */
async function tryThrough(part, when, wantHeld) {
  const before = await e.report();
  const went = await w.walkTo([0, -1.0], { stop: 0.05 });
  const r = await e.report();
  const held = r.walker.z > 0 && r.areaId === '2';
  check(part, held === wantHeld, wantHeld ? `${when}: the walker is held at the door (by the slab's solid or the ring's on its face)` : `${when}: the walker walks through the doorway`, `left stick pushed toward x 0.000 z -1.000 for ${went.ticks} ticks from ${here(before)} at tick ${before.tick}; the walker is at ${here(r)}, area ${r.areaId}, ${f3(went.left)} m short of that place, at tick ${r.tick}; the state's slab is ${f3(r.mechanisms.tombDoorOpenProgress)} of its way down`);
  return r;
}

try {
  lines.push(`the walk through the tomb's door seal in the headset emulator: kit/09-QA-GAUNTLET.md, row 15 ("the walk goes on to the first shut way and through it"), as far as the live code goes. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, emulated controllers, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing, both hands, the slab and the seal are stand-ins.');
  const r0 = await e.enter();
  check('session', r0.presenting && r0.eyes === 2 && r0.tick === 0, 'the page presents a session at tick 0', `presenting ${r0.presenting}, ${r0.eyes} eye views, tick ${r0.tick}`);
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);
  let r = await e.report();
  say('the tools', `at the start: ${carried(r)}; the walker at ${here(r)}, area ${r.areaId}`);

  // ---- every tool the seal asks for --------------------------------------------------------------------------
  await grab('prybar', 'right', await placeOf('prybar'), 'the open crate');
  await ride('prybar', 'right', 'the belt loop');
  await grab('disc', 'right', await placeOf('disc'), 'the open crate');
  await ride('disc', 'right', 'the satchel');
  await grab('torch', 'left', await placeOf('torch'), 'the open crate');
  await w.setHead([0, 1.6, 0]);
  const table = pathOf(1)[3];
  const toTable = await w.walkTo([table[0], table[2]], { stop: 0.1 });
  await w.hand('left', [24.36, -0.33 + 0.2, 52.154]);
  await e.step(1);
  const litBy = await w.use('left');
  r = await e.report();
  check('the tools', litBy.length === 1 && litBy[0].action === 'light_torch' && r.tools.torch.lit === true, 'the torch is lit at the lamp on the camp\'s map table', `walked ${toTable.ticks} ticks to the map table, the torch held over the lamp; ${one(litBy)}; the torch is lit: ${r.tools.torch.lit}`);
  check('the tools', r.tools.brush.location === 'rides_at' && r.tools.prybar.location === 'rides_at' && r.tools.disc.location === 'rides_at' && r.tools.torch.location === 'other_hand', 'the walker has the brush, the pry bar, the sun disc and the torch with him', carried(r));

  // ---- to the door seal, by the sticks -----------------------------------------------------------------------
  let walked = 0;
  for (const p of [...CAMP_WAY_OUT, ...[pathOf(1)[4], ...pathOf(2).slice(1, 4)].map((q) => [q[0], q[2]])]) walked += (await w.walkTo(p, { stop: 0.3, run: true })).ticks;
  walked += (await w.walkTo([0.25, 1.3], { stop: 0.05 })).ticks;
  r = await e.report();
  check('to the seal', Math.hypot(r.walker.x - 0.25, r.walker.z - 1.3) < 0.3 && r.areaId === '2', 'the walker reaches the door seal by the sticks', `${walked} ticks, run by the left stick with its click held, round the camp's solids and then along the layout's path points; walker at ${here(r)}, area ${r.areaId}, tick ${r.tick}; ${carried(r)}`);
  check('to the seal', r.mechanisms.doorSunDiscTurned === false && r.mechanisms.tombDoorOpenProgress === 0, 'the slab is shut', `disc fitted ${r.mechanisms.doorSunDiscFitted}, turned ${r.mechanisms.doorSunDiscTurned}; the slab ${f3(r.mechanisms.tombDoorOpenProgress)} of its way down`);

  // ---- the shut slab ------------------------------------------------------------------------------------------
  await tryThrough('the shut slab', 'before the seal is used', true);
  walked = (await w.walkTo([0.25, 1.3], { stop: 0.05 })).ticks;
  r = await e.report();
  say('the shut slab', `walked back ${walked} ticks to ${here(r)}`);

  // ---- the seal -----------------------------------------------------------------------------------------------
  await w.lookAt([0, 0.9, 0.32]);
  await w.hand('right', [0, 0.9, 0.5]);
  await e.step(1);
  const used = await w.use('right');
  r = await e.report();
  const usedTick = used.length ? used[0].tick : r.tick;
  check('the seal', used.length === 1 && used[0].action === 'door_open' && r.mechanisms.doorSealBrushed && r.mechanisms.doorSunDiscFitted && r.mechanisms.doorSunDiscTurned, 'the right controller\'s trigger at the socket ring, the right hand empty: the seal is brushed, the disc fitted and turned', `${one(used)}; brushed ${r.mechanisms.doorSealBrushed}, fitted ${r.mechanisms.doorSunDiscFitted}, turned ${r.mechanisms.doorSunDiscTurned}; ${carried(r)}`);
  check('the seal', r.messages.filter((m) => m.kind === 'leftBehind' || m.kind === 'dropped_far_once').length === 0, 'no words about a missing tool', `${r.messages.length} messages${r.messages.length ? ': ' + r.messages.map((m) => `"${m.text}" (${m.kind})`).join(', ') : ''}`);
  say('the seal', 'MISSING: one press does the brushing, the fit and the turn in the live code; no hand brushes the seal, carries the disc to the socket or turns it, and the disc is not held in two hands (the hands and the tools, kit/03-METHOD.md; not built in this run)');

  // ---- the slab while it opens --------------------------------------------------------------------------------
  r = await tryThrough('the slab opens', 'while the slab goes down', true);
  const goesAt = Math.ceil(SOLID_GOES_AT * OPEN_SECONDS * HZ);
  const wait = usedTick + goesAt - 4 - r.tick;
  if (wait > 0) await e.step(wait, Math.min(4, wait));
  let first = null;
  for (let i = 0; i < 12 && !first; i++) {
    await e.step(1);
    const x = await e.report();
    if (x.mechanisms.tombDoorOpenProgress >= SOLID_GOES_AT) first = x;
  }
  if (first) check('the slab opens', Math.abs(first.tick - usedTick - goesAt) <= 1, `the state's slab is ${SOLID_GOES_AT} of its way down ${goesAt} ticks after the seal is used`, `used at tick ${usedTick}, first at ${SOLID_GOES_AT} or more at tick ${first.tick}: ${first.tick - usedTick} ticks, ${f3((first.tick - usedTick) / HZ)} s; read at every tick from tick ${usedTick + goesAt - 4}; the slab is then ${f3(first.mechanisms.tombDoorOpenProgress)} of its way (${OPEN_SECONDS} s for the whole way)`);
  else check('the slab opens', false, `the state's slab is ${SOLID_GOES_AT} of its way down ${goesAt} ticks after the seal is used`, 'not there within 12 ticks of that time');
  await e.step(2);

  // ---- through the doorway ------------------------------------------------------------------------------------
  r = await tryThrough('through the doorway', `the slab ${SOLID_GOES_AT} of its way down or more`, false);
  const in3 = pathOf(3)[1];
  const more = await w.walkTo([in3[0], in3[2]], { stop: 0.3 });
  r = await e.report();
  check('through the doorway', r.areaId === '3' && r.walker.z < -4 && Math.hypot(r.walker.x - in3[0], r.walker.z - in3[2]) < 0.35, 'the walker walks on down the entry ramp to the layout\'s next path point', `${more.ticks} ticks by the left stick to ${here(r)} (the layout's point: ${at(in3)}), area ${r.areaId}, tick ${r.tick}; the slab ${f3(r.mechanisms.tombDoorOpenProgress)} of its way down`);
  check('through the doorway', r.areaId === '3' && r.walker.z < 0 && r.tools.brush.location === 'rides_at' && r.tools.prybar.location === 'rides_at' && r.tools.torch.location === 'other_hand' && r.tools.torch.lit === true, 'the walker is behind the door (area 3) and the tools are still with him, the torch lit in the left hand', `walker at ${here(r)}, area ${r.areaId}; ${carried(r)}; torch lit ${r.tools.torch.lit}; ${r.messages.length} messages`);
  say('through the doorway', `the sun disc is ${r.tools.disc.location} after the seal is used`);

  lines.push(`all | the slab's solid and its picture | STATED from the code, not measured in this run: the solid goes when the state's slab is ${SOLID_GOES_AT} of its way down (src/scenes/blockout.ts), where the drawn slab stands ${f3(SOLID_GOES_AT * 3.2)} m down of 3.200 m; the solid of the socket ring on the slab's face goes with it; the solids are switched where the scene is brought to the state, once a session frame, so with more than one tick to a frame it can go some ticks after the state's ${SOLID_GOES_AT}`);
  lines.push('all | the way out through the seal in the escape | MISSING: not walked in this run');
  lines.push('all | tracked hands | MISSING: this run is by controllers; a tracked hand has no stick');
  const end = await e.report();
  lines.push(`end of the run: tick ${end.tick}, ${end.steppedFrames} stepped session frames, never more than ${config.clock.maxCatchUpTicks} ticks to a frame`);
  lines.push(`${end.inputsCount} session inputs, sha256 ${end.inputsSha256}; end state sha256 ${end.stateSha256}`);
} catch (err) {
  checks.push(false);
  lines.push(`the run stopped: ${String((err && err.message) || err).split('\n')[0]}`);
} finally {
  await e.close();
}
const ok = checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING are not passed`);
const rec = writeRecord('emulator-seal.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
