// npm run emulator-messages: the messages' early test of kit/03-METHOD.md (Phase 2, on the blockout), in the headset
// emulator (iwer, Quest 3 profile): a scripted run of pick up, drop near, drop far, drop out of reach and arrive
// without a tool, by emulated controllers. Each message is written down with its words, its kind, the tick, its
// place in the world, how far it is from the eye, how far off the view's axis, and where it falls in each eye view.
// Every line of the record says "emulator": nothing here is a number from a headset.
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, deg, emulatorVersion, RUN_SIZE, CAMP_WAY_OUT, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const layout = JSON.parse(readFileSync(new URL('../world/layout.json', import.meta.url), 'utf8'));
const pathOf = (id) => layout.areas.find((a) => String(a.id) === String(id)).path.map((s) => s.p);
const M = config.messages;
const HZ = config.clock.tickHz;
const words = (thing) => [...M.items, ...(M.neededLater || [])].find((i) => i.thing === thing);
const LOCATION = { left: 'other_hand', right: 'main_hand' };
const READ_SLACK_M = 0.1; // how far from readDistanceM the words of a reading-distance message may stand and pass, in metres: the run's own bound
const RIDE_UP = 0.9; // where a riding thing rides above the floor under the walker (src/hands/tools.ts)

const lines = [];
// Each line is also said at once on the error stream, so that a long run shows where it is.
const keep = lines.push.bind(lines);
lines.push = (line) => { process.stderr.write(`. ${String(line).slice(0, 140)}\n`); return keep(line); };
const checks = [];
const say = (part, text) => lines.push(`${part} | ${text}`);
const check = (part, ok, what, text) => { checks.push(ok); lines.push(`${part} | check ${ok ? 'pass' : 'FAIL'} | ${what} | ${text}`); };
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind} at tick ${a.tick}: ${a.action} (${a.detail})`).join('; ') : 'no action');

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);

/** One message as the session has it at this tick, measured against the eye and the view drawn last. */
function measure(m, r) {
  const d = [m.worldPosition[0] - r.eye[0], m.worldPosition[1] - r.eye[1], m.worldPosition[2] - r.eye[2]];
  const far = Math.hypot(d[0], d[1], d[2]);
  const axis = r.eyeAxis;
  const off = Math.acos(Math.max(-1, Math.min(1, (d[0] * axis[0] + d[1] * axis[1] + d[2] * axis[2]) / (far || 1))));
  const inside = m.inEyes.length === 2 && m.inEyes.every((v) => Math.abs(v[0]) <= 1 && Math.abs(v[1]) <= 1 && v[2] > -1 && v[2] < 1);
  return { far, off, inside };
}
function tell(part, m, r) {
  const q = measure(m, r);
  const eyes = m.inEyes.map((v, i) => `${i === 0 ? 'left' : 'right'} eye x ${f3(v[0])} y ${f3(v[1])}`).join(', ');
  say(part, `message "${m.text}" | kind ${m.kind} | thing ${m.thing} | tick ${r.tick} | at ${at(m.worldPosition)} | ${f3(q.far)} m from the eye | ${f3(deg(q.off))} deg off the view's axis | in the eye views (-1 to 1 across each): ${eyes} | inside both eye views: ${q.inside}`);
  return q;
}
const of = (r, thing, kind) => r.messages.filter((m) => m.thing === thing && (!kind || m.kind === kind));
const thingAt = (r, thing) => r.tools[thing].position;

/** Looks straight at a place, steps no tick, and reads the session once the view is drawn. */
async function lookAndRead(point) {
  await w.setHead([0, 1.6, 0]);
  await w.lookAt(point, true);
  await e.step(0);
  return e.report();
}
async function reach(side, point) {
  let r = await e.report();
  if (Math.hypot(point[0] - r.walker.x, point[2] - r.walker.z) > 0.6) await w.walkTo([point[0], point[2]], { stop: 0.5, perFrame: 2 });
  r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}
async function grab(part, thing, side, point) {
  const far = await reach(side, point);
  const actions = await w.grip(side, 1);
  const r = await e.report();
  check(part, far <= ARM_M && actions.length === 1 && actions[0].action === 'pickup' && r.tools[thing].location === LOCATION[side], `the ${side} hand picks up the ${thing} from within an arm (${ARM_M} m)`, `hand ${f3(far)} m from the head; ${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
  return r;
}
async function letGo(part, thing, side, point, want, wantLocation) {
  const far = await reach(side, point);
  const actions = await w.grip(side, 0);
  const r = await e.report();
  check(part, far <= ARM_M && actions.length === 1 && actions[0].action === want && r.tools[thing].location === wantLocation, `the ${side} hand lets the ${thing} go from within an arm (${ARM_M} m)`, `hand at ${at(point)}, ${f3(far)} m from the head; ${one(actions)}; the ${thing} is now ${r.tools[thing].location} at ${at(r.tools[thing].position)}`);
  return r;
}
async function floorBeside(side) {
  const r = await e.report();
  const sign = side === 'right' ? 1 : -1;
  return [r.walker.x + Math.cos(r.walker.yaw) * 0.45 * sign, r.walker.y + 0.5, r.walker.z - Math.sin(r.walker.yaw) * 0.45 * sign];
}
async function placeOf(thing) { const p = thingAt(await e.report(), thing); return [p[0], p[1] + 0.03, p[2]]; }
/** Steps one tick at a time, at most `most` ticks, until `test` holds for the report; returns that report or null. */
async function untilTick(most, test) {
  for (let i = 0; i < most; i++) {
    await e.step(1);
    const r = await e.report();
    if (test(r)) return r;
  }
  return null;
}
/** Steps to a tick in frames of four ticks, reading the session after every frame-group of `every` ticks. */
async function stepTo(tick, every, read) {
  for (;;) {
    const r = await e.report();
    if (r.tick >= tick) return r;
    const n = Math.min(every, tick - r.tick);
    await e.step(n, Math.min(4, n));
    if (read) read(await e.report());
  }
}

// MESSAGES_PART=1, 2 or 3 runs one part alone into a record of its own (emulator-messages-part-N.txt), so that each ends
// inside 15 minutes on a slow machine: alone, on software drawing, the whole run was cut by a 14 minute stop in its fourth
// section. Each part starts at the start and picks up the torch and the sun disc, as the whole run does. Part 1: drop near
// and drop far. Part 2: drop out of reach. Part 3: arrive without a tool. Without MESSAGES_PART: all, in one session.
const PART = process.env.MESSAGES_PART || '';
if (!['', '1', '2', '3'].includes(PART)) throw new Error(`MESSAGES_PART is 1, 2 or 3, not ${PART}`);
try {
  if (PART) lines.push(`this record is part ${PART} of 3 of the messages run (MESSAGES_PART=${PART}), run alone, in the headset emulator: the pick up, then ${PART === '1' ? 'drop near and drop far' : PART === '2' ? 'drop out of reach' : 'arrive without a tool'}. The three parts together are the whole run`);
  lines.push(`the messages' early test in the headset emulator: kit/03-METHOD.md, The pick-up messages, Verification test (Phase 2, on the blockout). The emulator is iwer ${emulatorVersion()}, profile metaQuest3, emulated controllers, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing is a stand-in.');
  lines.push(`config messages: dropSeconds ${M.dropSeconds} (${M.dropSeconds * HZ} ticks), dropFarM ${M.dropFarM}, returnSeconds ${M.returnSeconds} (${M.returnSeconds * HZ} ticks), readDistanceM ${M.readDistanceM}; tickHz ${HZ}`);
  const r0 = await e.enter();
  check('session', r0.presenting && r0.eyes === 2 && r0.tick === 0, 'the page presents a session at tick 0', `presenting ${r0.presenting}, ${r0.eyes} eye views, tick ${r0.tick}`);
  await w.setHead([0, 1.6, 0], 0);
  await e.set({ left: { p: [-0.2, 1.1, -0.3] }, right: { p: [0.2, 1.1, -0.3] } });
  await e.step(1);

  // ---- 1. pick up --------------------------------------------------------------------------------------------
  let r = await lookAndRead([22.225, -0.5, 54.381]);
  say('pick up', `the walker stands at its start, ${at([r.walker.x, r.walker.y, r.walker.z])}, and looks at the open crate`);
  for (const thing of ['torch', 'prybar', 'disc']) {
    const m = of(r, thing, 'take')[0];
    if (m) {
      const q = tell('pick up', m, r);
      const t = thingAt(r, thing);
      check('pick up', m.text === words(thing).take && q.inside, `the take words of the ${thing} float beside it at the start`, `"${m.text}" is messages.items' take; ${f3(Math.hypot(m.worldPosition[0] - t[0], m.worldPosition[1] - t[1], m.worldPosition[2] - t[2]))} m from the ${thing} at ${at(t)}`);
    } else check('pick up', false, `the take words of the ${thing} float beside it at the start`, 'no such message');
  }
  check('pick up', r.messages.length === 3, 'no other message stands at the start', `${r.messages.length} messages`);
  r = await grab('pick up', 'torch', 'left', await placeOf('torch'));
  check('pick up', of(r, 'torch').length === 0 && of(r, 'prybar', 'take').length === 1 && of(r, 'disc', 'take').length === 1, 'the torch\'s words go at the tick it is picked up; the others stay', `tick ${r.tick}: ${r.messages.map((m) => `"${m.text}"`).join(', ')}`);
  r = await grab('pick up', 'disc', 'right', await placeOf('disc'));
  check('pick up', of(r, 'disc').length === 0 && of(r, 'prybar', 'take').length === 1, 'the sun disc\'s words go at the tick it is picked up; the pry bar\'s stay', `tick ${r.tick}: ${r.messages.map((m) => `"${m.text}"`).join(', ')}`);
  say('pick up', 'the pry bar is left in the open crate and never picked up in this run: the last part needs it left behind');

  const p1 = pathOf(1);
  let walked = 0;
  if (PART === '' || PART === '1') {
  // ---- 2. drop near ------------------------------------------------------------------------------------------
  r = await letGo('drop near', 'disc', 'right', await floorBeside('right'), 'drop', 'ground');
  const dropTick = r.tick;
  let seen = 0;
  r = await stepTo(dropTick + M.dropSeconds * HZ - 6, 30, (x) => { seen += of(x, 'disc').length; });
  check('drop near', seen === 0, `no words for the sun disc before dropSeconds are over`, `read every 30 ticks from tick ${dropTick} to tick ${r.tick}: ${seen} messages for it`);
  r = await untilTick(12, (x) => of(x, 'disc', 'dropped_above').length === 1);
  if (r) {
    check('drop near', Math.abs(r.tick - dropTick - M.dropSeconds * HZ) <= 1, 'the dropped words come dropSeconds after the thing is let go', `let go at tick ${dropTick}, first there at tick ${r.tick}: ${r.tick - dropTick} ticks, ${f3((r.tick - dropTick) / HZ)} s; read at every tick from tick ${dropTick + M.dropSeconds * HZ - 6}`);
    r = await lookAndRead(of(r, 'disc')[0].worldPosition);
    const m = of(r, 'disc', 'dropped_above')[0];
    const q = tell('drop near', m, r);
    const t = thingAt(r, 'disc');
    check('drop near', m.text === words('disc').dropped && Math.abs(m.worldPosition[0] - t[0]) < 1e-9 && Math.abs(m.worldPosition[2] - t[2]) < 1e-9 && m.worldPosition[1] > t[1] && q.inside, 'the words are the thing\'s dropped words and stand above the thing, inside both eye views', `"${m.text}"; ${f3(m.worldPosition[1] - t[1])} m straight above the sun disc at ${at(t)}; the walker is ${f3(Math.hypot(t[0] - r.walker.x, t[2] - r.walker.z))} m from it across the floor`);
  } else check('drop near', false, 'the dropped words come dropSeconds after the thing is let go', 'no dropped words within 12 ticks of that time');
  r = await grab('drop near', 'disc', 'right', await placeOf('disc'));
  check('drop near', of(r, 'disc').length === 0, 'the words go at the tick the thing is picked up', `tick ${r.tick}: ${of(r, 'disc').length} messages for the sun disc`);

  // ---- 3. drop far -------------------------------------------------------------------------------------------
  r = await letGo('drop far', 'disc', 'right', await floorBeside('right'), 'drop', 'ground');
  const farTick = r.tick;
  const lies = thingAt(r, 'disc');
  await w.setHead([0, 1.6, 0]);
  // Away round the camp's solids to the open sand, at a run: more than dropFarM off before dropSeconds are over.
  const away = [20.0, 49.0];
  walked = 0;
  for (const p of [CAMP_WAY_OUT[1], CAMP_WAY_OUT[2], away]) walked += (await w.walkTo(p, { stop: 0.1, run: true })).ticks;
  r = await e.report();
  const farAway = Math.hypot(lies[0] - r.walker.x, lies[1] - r.walker.y, lies[2] - r.walker.z);
  check('drop far', farAway > M.dropFarM && r.tick < farTick + M.dropSeconds * HZ - 6 && of(r, 'disc').length === 0, 'the walker is more than dropFarM away before dropSeconds are over', `ran ${walked} ticks by the left stick with its click held; at tick ${r.tick} the walker is ${f3(farAway)} m from the sun disc; let go at tick ${farTick}`);
  r = await stepTo(farTick + M.dropSeconds * HZ - 6, 30);
  // The head looks toward the thing before the words come, so that the view of that tick is the one measured.
  r = await lookAndRead([lies[0], r.walker.y + 1.6, lies[2]]);
  let first = null;
  let stood = 0;
  let above = 0;
  for (let i = 0; i < 24; i++) {
    await e.step(1);
    const x = await e.report();
    const far = of(x, 'disc', 'dropped_far_once');
    above += of(x, 'disc', 'dropped_above').length;
    if (far.length) { stood += 1; if (!first) first = x; }
  }
  if (first) {
    const m = of(first, 'disc', 'dropped_far_once')[0];
    const q = tell('drop far', m, first);
    const toThing = Math.atan2(-(lies[0] - first.walker.x), -(lies[2] - first.walker.z));
    const toWords = Math.atan2(-(m.worldPosition[0] - first.walker.x), -(m.worldPosition[2] - first.walker.z));
    const across = Math.hypot(m.worldPosition[0] - first.walker.x, m.worldPosition[2] - first.walker.z);
    check('drop far', Math.abs(first.tick - farTick - M.dropSeconds * HZ) <= 1, 'the far words come dropSeconds after the thing is let go', `let go at tick ${farTick}, there at tick ${first.tick}: ${first.tick - farTick} ticks`);
    check('drop far', m.text === words('disc').dropped && m.atReadingDistance && Math.abs(q.far - M.readDistanceM) <= READ_SLACK_M && Math.abs(toThing - toWords) < 1e-6 && q.inside, 'the same words, at reading distance, in the direction of the thing, inside both eye views', `"${m.text}"; ${f3(q.far)} m from the eye, ${f3(across)} m across the floor (readDistanceM ${M.readDistanceM}; the check allows ${READ_SLACK_M} m, because the code brings the words up toward eye height, which shortens the way to them); heading to the words ${f3(deg(toWords))} deg, to the thing ${f3(deg(toThing))} deg`);
    check('drop far', above === 0, 'no words stand above the thing while the walker is far', `${above} such messages in the 24 ticks read`);
    check('drop far', stood >= 1, 'the far words show once', `they stand in the state for ${stood} tick${stood === 1 ? '' : 's'} of the 24 read, each tick read`);
    if (stood <= 2) say('drop far', `MISSING: "then fade" (config messages.note). In the live code the far words stand for ${stood} tick, ${f3(stood / HZ)} s: too short to read. No fade is measured here`);
    else say('drop far', `the far words still stand at the last of the 24 ticks read here; how long they stand and how they fade is measured tick by tick in the rooms' run (tools/reports/phase-2/emulator-rooms.txt, the lines "far words")`);
  } else check('drop far', false, 'the far words come dropSeconds after the thing is let go', 'no far words in the 24 ticks read');
  // Back to the thing: within dropFarM its words stand above it again, until it is picked up.
  await w.setHead([0, 1.6, 0]);
  for (const p of [CAMP_WAY_OUT[2], CAMP_WAY_OUT[1]]) await w.walkTo(p, { stop: 0.1, run: true });
  await w.walkTo([lies[0], lies[2]], { stop: 0.6, perFrame: 2 });
  r = await lookAndRead([lies[0], lies[1] + 0.38, lies[2]]);
  await e.step(1);
  r = await lookAndRead([lies[0], lies[1] + 0.38, lies[2]]);
  const again = of(r, 'disc', 'dropped_above')[0];
  if (again) tell('drop far', again, r);
  check('drop far', Boolean(again), 'back within dropFarM the dropped words stand above the thing', again ? `the walker is ${f3(Math.hypot(lies[0] - r.walker.x, lies[2] - r.walker.z))} m from it` : 'no such message');
  r = await grab('drop far', 'disc', 'right', await placeOf('disc'));
  check('drop far', of(r, 'disc').length === 0, 'the words go at the tick the thing is picked up', `tick ${r.tick}: ${of(r, 'disc').length} messages for the sun disc`);

  }
  if (PART === '' || PART === '2') {
  // ---- 4. drop out of reach ----------------------------------------------------------------------------------
  // The shut crate at the right edge of the camp (src/world/camp/spec.ts, closed_crate_edge_right): a solid.
  const crate = [24.804, -0.975, 52.38];
  await w.setHead([0, 1.6, 0]);
  await w.walkTo([p1[1][0], p1[1][2]], { stop: 0.1 });
  const toCrate = await w.walkTo([crate[0], crate[2]], { stop: 0.3, perFrame: 2 });
  r = await e.report();
  const off = Math.hypot(r.walker.x - crate[0], r.walker.z - crate[2]);
  const inCrate = [crate[0] + ((r.walker.x - crate[0]) / off) * 0.12, -0.9, crate[2] + ((r.walker.z - crate[2]) / off) * 0.12];
  say('drop out of reach', `the walker walked ${toCrate.ticks} ticks to the shut crate at the right edge of the camp and is held by it ${f3(off)} m from its middle; the hand goes inside the crate's solid`);
  r = await letGo('drop out of reach', 'disc', 'right', inCrate, 'drop_unreachable', 'unreachable');
  const lostTick = r.tick;
  let wordsSeen = of(r, 'disc').length;
  let reads = 1;
  await w.setHead([0, 1.6, 0]);
  r = await stepTo(lostTick + M.returnSeconds * HZ - 6, 20, (x) => { wordsSeen += of(x, 'disc').length; reads += 1; });
  check('drop out of reach', r.tools.disc.location === 'unreachable', 'the thing stays out of reach until returnSeconds are over', `at tick ${r.tick}, ${r.tick - lostTick} ticks after it was let go, the sun disc is ${r.tools.disc.location}`);
  let back = null;
  for (let i = 0; i < 12 && !back; i++) {
    await e.step(1);
    const x = await e.report();
    wordsSeen += of(x, 'disc').length; reads += 1;
    if (x.tools.disc.location !== 'unreachable') back = x;
  }
  if (back) {
    const ride = [back.walker.x, back.walker.y + RIDE_UP, back.walker.z];
    const p = thingAt(back, 'disc');
    check('drop out of reach', Math.abs(back.tick - lostTick - M.returnSeconds * HZ) <= 1 && back.tools.disc.location === 'rides_at' && Math.hypot(p[0] - ride[0], p[1] - ride[1], p[2] - ride[2]) < 1e-9, 'after returnSeconds the thing is back where it rides', `let go at tick ${lostTick}, back at tick ${back.tick}: ${back.tick - lostTick} ticks, ${f3((back.tick - lostTick) / HZ)} s; the sun disc is ${back.tools.disc.location} at ${at(p)} (messages returnsTo: "${words('disc').returnsTo}")`);
  } else check('drop out of reach', false, 'after returnSeconds the thing is back where it rides', 'not back within 12 ticks of that time');
  for (let i = 0; i < 6; i++) { await e.step(1); wordsSeen += of(await e.report(), 'disc').length; reads += 1; }
  check('drop out of reach', wordsSeen === 0, 'a thing out of reach gets no words, and none when it comes back', `${wordsSeen} messages for the sun disc in ${reads} readings: every 20 ticks, then every tick from 6 ticks before returnSeconds to 6 ticks after the return`);
  say('drop out of reach', 'MISSING: the places the kit names (the shaft under the blade bridge, a shut door, a dropped slab, the sand of the escape) are not reached in this run; a shut crate stands in for them. That a hand letting go inside a solid puts the thing out of reach is this branch\'s own rule');

  }
  if (PART === '' || PART === '3') {
  // ---- 5. arrive without a tool ------------------------------------------------------------------------------
  r = await e.report();
  say('arrive without a tool', `before the walk: the torch is ${r.tools.torch.location}, the sun disc ${r.tools.disc.location}, the brush ${r.tools.brush.location}, the pry bar ${r.tools.prybar.location} (never picked up); the pry bar's take words still stand at the crate: ${of(r, 'prybar', 'take').length === 1}`);
  walked = 0;
  for (const p of [...CAMP_WAY_OUT, ...[p1[4], ...pathOf(2).slice(1, 4)].map((q) => [q[0], q[2]])]) walked += (await w.walkTo(p, { stop: 0.3, run: true })).ticks;
  walked += (await w.walkTo([0.25, 1.3], { stop: 0.05 })).ticks;
  r = await e.report();
  check('arrive without a tool', Math.hypot(r.walker.x - 0.25, r.walker.z - 1.3) < 0.3, 'the walker reaches the door seal by the sticks', `${walked} ticks, run by the left stick with its click held, round the camp's solids and then along the layout's path points; walker at ${at([r.walker.x, r.walker.y, r.walker.z])}, area ${r.areaId}, tick ${r.tick}`);
  check('arrive without a tool', r.messages.filter((m) => m.thing !== 'prybar' || m.kind !== 'take').length === 0, 'no words about the missing tool before the way forward is tried', `${r.messages.length} messages: ${r.messages.map((m) => `"${m.text}" (${m.kind})`).join(', ')}`);
  await w.lookAt([0, 0.9, 0.32]);
  await e.step(1);
  const tried = await w.use('right');
  r = await e.report();
  check('arrive without a tool', tried.length === 1 && tried[0].action === 'door_blocked' && r.mechanisms.doorSunDiscTurned === false, 'the sun disc will not turn without the pry bar', `the right controller's trigger at the seal; ${one(tried)}; disc turned: ${r.mechanisms.doorSunDiscTurned}`);
  const left = r.messages.find((m) => m.thing === 'prybar' && m.kind === 'leftBehind');
  if (left) {
    const camp = thingAt(r, 'prybar');
    r = await lookAndRead(left.worldPosition);
    const m = r.messages.find((x) => x.thing === 'prybar' && x.kind === 'leftBehind');
    const q = tell('arrive without a tool', m, r);
    const toThing = Math.atan2(-(camp[0] - r.walker.x), -(camp[2] - r.walker.z));
    const toWords = Math.atan2(-(m.worldPosition[0] - r.walker.x), -(m.worldPosition[2] - r.walker.z));
    const across = Math.hypot(m.worldPosition[0] - r.walker.x, m.worldPosition[2] - r.walker.z);
    check('arrive without a tool', m.text === words('prybar').leftBehind && m.atReadingDistance && Math.abs(q.far - M.readDistanceM) <= READ_SLACK_M && Math.abs(toThing - toWords) < 1e-6 && q.inside, 'its leftBehind words stand at reading distance, in the direction of the thing, inside both eye views', `"${m.text}"; ${f3(q.far)} m from the eye, ${f3(across)} m across the floor (readDistanceM ${M.readDistanceM}; the check allows ${READ_SLACK_M} m); heading to the words ${f3(deg(toWords))} deg, to the pry bar at the camp ${f3(deg(toThing))} deg; the pry bar is ${f3(Math.hypot(camp[0] - r.walker.x, camp[2] - r.walker.z))} m away`);
    const others = r.messages.filter((x) => x !== m && !(x.thing === 'prybar' && x.kind === 'take'));
    check('arrive without a tool', others.length === 0, 'no words for a thing the walker has with him', `${others.length} other messages${others.length ? ': ' + others.map((x) => `"${x.text}" (${x.kind})`).join(', ') : ''}`);
    say('arrive without a tool', 'the walker faces the door when he tries it, and the camp lies behind him: the words stand in the direction of the thing, so he must turn to read them. Measured above after the head turned to them');
  } else check('arrive without a tool', false, 'its leftBehind words stand at reading distance, in the direction of the thing', `no such message; ${r.messages.length} messages: ${r.messages.map((m) => `"${m.text}" (${m.kind})`).join(', ')}`);
  }

  lines.push('all | faces the walker | STATED, not measured: the words are drawn as a sprite of the renderer, which is turned to each eye\'s view by the renderer itself (src/hands/tools.ts)');
  lines.push('all | never hides the thing it names | MISSING: not measured in this run');
  lines.push('all | the reading test and the letter size in the emulator\'s views | MISSING: not measured in this run; the letter size stands as the desktop\'s reading test set it');
  lines.push('all | the drawing of the words | MISSING: the run measures the state\'s messages and where each falls in the eye views by the eyes\' own matrices; no picture of the words was read');
  lines.push('all | key, mask, brush | MISSING: their dropped words are not tried in this run; the torch\'s and the pry bar\'s dropped words neither');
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
const rec = writeRecord(PART ? `emulator-messages-part-${PART}.txt` : 'emulator-messages.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
