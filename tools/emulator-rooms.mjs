// npm run emulator-rooms: the emulator's runs widened (the lead's follow-up 5, task 2), in the headset emulator
// (iwer, Quest 3 profile): the key and the mask reached by a hand; the kit's own out-of-reach places; how long the far
// words stand and whether they fade (kit/02-SUBJECT.md, The pick-up messages); whether the words hide the thing they
// name, and how far they stand from each eye, measured in both eye views from the scene by code.
// No stick can walk past the door seal in the live code yet (the rooms' mechanisms have no live use by a hand), so
// the test puts the walker in a room where a line says "put". Every line of the record says "emulator".
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, deg, emulatorVersion, RUN_SIZE, CAMP_WAY_OUT, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';
import { takeLineTheSceneDraws, TAKE_LINE_REACH_M } from './lib/take-line.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const M = config.messages;
const HZ = config.clock.tickHz;
const words = (thing) => [...M.items, ...(M.neededLater || [])].find((i) => i.thing === thing);
const LOCATION = { left: 'other_hand', right: 'main_hand' };
const READ_SLACK_M = 0.1; // as in the messages' run: how far from readDistanceM reading-distance words may stand and pass
const MUST_TAKE = ['torch', 'prybar', 'disc'];
// The far words' two numbers, as src/walk/state-table.ts has them (FAR_WORDS_HOLD_SECONDS, FAR_WORDS_FADE_SECONDS):
// chosen there, the kit gives no number for either.
const FAR_HOLD_S = 2;
const FAR_FADE_S = 1;
const FAR_TICKS = (FAR_HOLD_S + FAR_FADE_S) * HZ;

const lines = [];
const keep = lines.push.bind(lines);
lines.push = (line) => { process.stderr.write(`. ${String(line).slice(0, 150)}\n`); return keep(line); };
const checks = [];
const say = (part, text) => lines.push(`${part} | ${text}`);
const check = (part, ok, what, text) => { checks.push(ok); lines.push(`${part} | check ${ok ? 'pass' : 'FAIL'} | ${what} | ${text}`); };
const at = (p) => `x ${f3(p[0])} y ${f3(p[1])} z ${f3(p[2])}`;
const one = (actions) => (actions.length ? actions.map((a) => `${a.hand} hand ${a.kind} at tick ${a.tick}: ${a.action} (${a.detail})`).join('; ') : 'no action');
const rect = (q) => `x ${f3(q[0])} to ${f3(q[2])}, y ${f3(q[1])} to ${f3(q[3])}`;
/** The part of box b's edges in an eye view that the edges a lie over, from 0 to 1. */
const covered = (a, b) => {
  const ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  const oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
  const area = (b[2] - b[0]) * (b[3] - b[1]);
  return ox > 0 && oy > 0 && area > 0 ? (ox * oy) / area : 0;
};
const OVER_PART = 0.001; // a line counts as lying over a box when it lies over more than this part of it

const e = await openEmulator({ tier: 'rough' });
const w = wearer(e, config);
const of = (r, thing, kind) => r.messages.filter((m) => m.thing === thing && (!kind || m.kind === kind));

/** Looks straight at a place, steps no tick, and reads the session once the view is drawn. */
async function lookAndRead(point) {
  await w.lookAt(point, true);
  await e.step(0);
  return e.report();
}
/** The drawn words nearest a message of the state: the sprite of the scene, with its edges in each eye view. */
function drawnFor(r, m) {
  let best = null;
  for (const s of r.words) {
    const d = Math.hypot(s.position[0] - m.worldPosition[0], s.position[1] - m.worldPosition[1], s.position[2] - m.worldPosition[2]);
    if (d < 1e-3 && s.visible) best = s;
  }
  return best;
}
/** The words against a thing, in each eye view: do the words' edges lie over the thing's box, and are they nearer the eye. */
function against(part, r, sprite, thing, label) {
  const t = r.things[thing];
  const eyes = sprite.inEyes.map((v, i) => {
    const tv = t.inEyes[i];
    const part = covered(v.rect, tv.rect);
    return { part, lies: part > OVER_PART, nearer: v.far < tv.far, words: v, thing: tv };
  });
  const hides = eyes.some((x) => x.lies && x.nearer);
  say(part, `${label} | ${['left', 'right'].map((n, i) => `${n} eye: words ${rect(eyes[i].words.rect)}, ${f3(eyes[i].words.far)} m off; the ${thing}'s box ${rect(eyes[i].thing.rect)}, ${f3(eyes[i].thing.far)} m off; the words lie over ${(eyes[i].part * 100).toFixed(1)} % of the box`).join(' | ')}`);
  return hides;
}
function reading(part, r, sprite, label) {
  say(part, `${label} | the words are ${f3(sprite.size[0])} m wide and ${f3(sprite.size[1])} m tall in the world, opacity ${f3(sprite.opacity)} | ${['left', 'right'].map((n, i) => `${n} eye: ${f3(sprite.inEyes[i].far)} m from the eye, ${f3(sprite.inEyes[i].heightDeg)} deg tall, ${f3(sprite.inEyes[i].heightPx)} px tall in an eye view of this run`).join(' | ')}`);
}
/** Puts a hand at a place without walking; bends the head for a low place. Returns how far the hand is from the head. */
async function reach(side, point) {
  const r = await e.report();
  await w.lookAt(point);
  await w.setHead([0, point[1] - r.walker.y < 0.7 ? BENT_HEAD_M : 1.6, 0]);
  await e.step(1);
  const far = await w.hand(side, point);
  await e.step(1);
  return far;
}
async function floorBeside(side) {
  const r = await e.report();
  const sign = side === 'right' ? 1 : -1;
  return [r.walker.x + Math.cos(r.walker.yaw) * 0.45 * sign, r.walker.y + 0.5, r.walker.z - Math.sin(r.walker.yaw) * 0.45 * sign];
}
const rideOf = (r) => [r.walker.x, r.walker.y + 0.9, r.walker.z];
async function stepTo(tick, every, read) {
  for (;;) {
    const r = await e.report();
    if (r.tick >= tick) return r;
    const n = Math.min(every, tick - r.tick);
    await e.step(n, Math.min(4, n));
    if (read) read(await e.report());
  }
}
/** A grip or a let-go of a thing by a hand at a place, as one line with its check. */
async function hand(part, thing, side, point, where, value, want, wantLocation) {
  const far = await reach(side, point);
  const actions = await w.grip(side, value);
  const r = await e.report();
  const by = w.mode === 'hand' ? 'tracked hand, pinch' : 'controller, squeeze';
  check(part, far <= ARM_M && actions.length === 1 && actions[0].action === want && r.tools[thing].location === wantLocation,
    `${by}: the ${side} hand ${value ? 'closes on' : 'lets go'} the ${thing} at ${where}, from within an arm (${ARM_M} m)`,
    `hand at ${at(point)}, ${f3(far)} m from the head; ${one(actions)}; the ${thing} is now ${r.tools[thing].location}`);
  return r;
}

let failed = null;
// ROOMS_PART=1, 2 or 3 runs one part alone into a record of its own (emulator-rooms-part-N.txt), so that each ends
// inside 15 minutes on a slow machine. Every part begins with the take at the crate (section 1): the later sections
// need the sun disc in the hand. Part 1: the dropped and the far words. Part 2: the kit's out-of-reach places (shut
// door, shaft, the ledge's edge). Part 3: the key, the dropped slab, the mask, the sand. Without ROOMS_PART: all, whole.
const PART = process.env.ROOMS_PART || '';
const SECTIONS = { '': ['2', '3', '4', '4b', '5', '6'], 1: ['2'], 2: ['3'], 3: ['4', '4b', '5', '6'] };
if (!SECTIONS[PART]) throw new Error(`ROOMS_PART is 1, 2 or 3, not ${PART}`);
const does = (s) => SECTIONS[PART].includes(s);
try {
  lines.push(`the emulator's runs widened: the key and the mask, the kit's out-of-reach places, the far words, and the words against the things in both eye views. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing is a stand-in. Where a line says "put", the test put the walker there: no stick walks past the door seal in the live code yet.');
  lines.push(`config messages: dropSeconds ${M.dropSeconds} (${M.dropSeconds * HZ} ticks), dropFarM ${M.dropFarM}, returnSeconds ${M.returnSeconds} (${M.returnSeconds * HZ} ticks), readDistanceM ${M.readDistanceM}; tickHz ${HZ}`);
  let r = await e.enter();
  let actions;
  if (PART) lines.push(`this record is part ${PART} of 3 of the rooms run (ROOMS_PART=${PART}), run alone: the take at the crate, then ${PART === '1' ? 'the dropped and the far words' : PART === '2' ? 'the kit\'s out-of-reach places: the shut door, the shaft, the ledge\'s edge' : 'the key, the dropped slab, the mask and the sand of the escape'}. The three parts together are the whole run`);

  // ---- 1. the take words against the things, in both eye views ----------------------------------------------------
  const crate = [22.225, 54.381];
  await w.walkTo(crate, { stop: 1.6, perFrame: 2 });
  r = await e.report();
  // The line the scene draws is the nearest THING's (tools/lib/take-line.mjs), which need not be the nearest words.
  const picked = takeLineTheSceneDraws(r.messages, r.tools, r.walker);
  const nearest = picked ? picked.message : null;
  if (nearest) r = await lookAndRead(nearest.worldPosition);
  let sp = nearest ? drawnFor(r, nearest) : null;
  say('take words', nearest
    ? `the walker stands ${f3(Math.hypot(crate[0] - r.walker.x, crate[1] - r.walker.z))} m from the open crate's point, the head turned to "${nearest.text}": the ${nearest.thing} is the nearest thing, ${f3(picked.distanceM)} m from the walker's feet; ${r.words.filter((x) => x.visible).length} line of words is drawn of ${r.messages.length} messages in the state (the scene draws one take line, the nearest thing's within ${TAKE_LINE_REACH_M} m: src/scenes/blockout.ts, not this branch's)`
    : `the walker stands ${f3(Math.hypot(crate[0] - r.walker.x, crate[1] - r.walker.z))} m from the open crate's point; the state holds no take message of a thing within ${TAKE_LINE_REACH_M} m, of ${r.messages.length} messages`);
  check('take words', Boolean(sp), 'the one line of take words the scene draws stands where the state has the message of the nearest thing', sp ? `"${nearest.text}": a visible drawn line within 1 mm of the state's place for it, ${at(nearest.worldPosition)}` : 'no drawn line stands where the state has the message');
  if (sp) {
    reading('take words', r, sp, `"${nearest.text}"`);
    const hid = MUST_TAKE.map((t) => [t, against('take words', r, sp, t, `"${nearest.text}" against the ${t}`)]);
    check('take words', !hid.find(([t]) => t === nearest.thing)[1], 'the words do not hide the thing they name, in either eye view', `"${nearest.text}": its edges lie over the ${nearest.thing}'s box in no eye view where the words are the nearer`);
    check('take words', hid.every(([, h]) => !h), 'the line lies across no other thing the walker must take, in either eye view', hid.map(([t, h]) => `${t}: ${h ? 'HIDDEN' : 'clear'}`).join(', '));
    say('take words', 'MISSING: a thing here is measured by the box round it, which is larger than the thing; letters are measured by the edges of their line, which is larger than the letters. A pass is on the safe side; no pixel was read');
  }

  // The sun disc into the right hand, for the out-of-reach places below.
  const disc0 = r.tools.disc.position;
  await w.walkTo([disc0[0], disc0[2]], { stop: 0.5, perFrame: 2 });
  r = await hand('take words', 'disc', 'right', [disc0[0], disc0[1] + 0.03, disc0[2]], 'the open crate', 1, 'pickup', 'main_hand');
  await w.setHead([0, 1.6, 0]);
  if (PART === '3') {
    // Part 3 alone: the whole run comes to the key room with the sun disc riding in the satchel (it came back there
    // from the shaft in part 2), so here the hand puts it there.
    r = await hand('take words', 'disc', 'right', rideOf(await e.report()), 'the satchel, where it rides', 0, 'holster', 'rides_at');
    await w.setHead([0, 1.6, 0]);
  }

  if (does('2')) {
  // ---- 2. the dropped words against the thing; then the far words, each tick ----------------------------------------
  r = await hand('dropped words', 'brush', 'left', rideOf(r), 'the belt', 1, 'pickup', 'other_hand');
  r = await hand('dropped words', 'brush', 'left', await floorBeside('left'), 'the floor beside the walker', 0, 'drop', 'ground');
  const letGoTick = r.tick;
  const lies = r.tools.brush.position;
  await w.setHead([0, 1.6, 0]);
  r = await stepTo(letGoTick + M.dropSeconds * HZ + 1, 30);
  const up = of(r, 'brush', 'dropped_above')[0];
  if (up) {
    r = await lookAndRead(up.worldPosition);
    sp = drawnFor(r, up);
    if (sp) {
      reading('dropped words', r, sp, `"${up.text}", ${r.tick - letGoTick} ticks after the brush was let go`);
      const b = r.things.brush.box;
      say('dropped words', `the brush's box in the world is ${f3(b[3] - b[0])} m by ${f3(b[4] - b[1])} m (up) by ${f3(b[5] - b[2])} m; its words stand ${f3(up.worldPosition[1] - lies[1])} m above where it lies`);
      check('dropped words', !against('dropped words', r, sp, 'brush', `"${up.text}" against the brush, the head looking down at the words`), 'the words above a dropped thing lie over its box in neither eye view, from a standing head beside it', `the walker stands ${f3(Math.hypot(lies[0] - r.walker.x, lies[2] - r.walker.z))} m across the floor from the brush, where he let it go; a line counts as over a box when it lies over more than ${OVER_PART * 100} % of it. The box is larger than the thing: whether the thing itself is hidden where this fails is UNKNOWN`);
    } else check('dropped words', false, 'the dropped words are drawn', 'no drawn line stands where the state has the message');
  } else check('dropped words', false, 'the dropped words come', `no dropped words ${r.tick - letGoTick} ticks after the let-go`);

  // Away from the brush round the camp's solids until just short of dropFarM, then backward, facing it, tick by tick.
  await w.setHead([0, 1.6, 0]);
  const dist = (x) => Math.hypot(lies[0] - x.walker.x, lies[1] - x.walker.y, lies[2] - x.walker.z);
  const stops = [1.0, 2.0, 3.0];
  for (const p of [CAMP_WAY_OUT[1], CAMP_WAY_OUT[2], [20.0, 49.0]]) {
    for (let i = 0; i < 80; i++) {
      r = await e.report();
      if (stops.length && dist(r) > stops[0]) {
        const want = stops.shift();
        await e.set({ left: { stick: [0, 0] } });
        const now = of(r, 'brush', 'dropped_above')[0];
        if (now) {
          const x = await lookAndRead(now.worldPosition);
          const s2 = drawnFor(x, now);
          if (s2) {
            reading('dropped words', x, s2, `"${now.text}" from ${f3(dist(x))} m`);
            check('dropped words', !against('dropped words', x, s2, 'brush', `"${now.text}" against the brush from ${f3(dist(x))} m`), `the words above a dropped thing lie over its box in neither eye view, from a standing head more than ${want} m off`, `the walker is ${f3(dist(x))} m from the brush at tick ${x.tick}`);
          } else check('dropped words', false, `the dropped words are drawn from more than ${want} m off`, 'no drawn line stands where the state has the message');
        } else check('dropped words', false, `the dropped words stand from more than ${want} m off`, 'no such message in the state');
      }
      if (dist(r) > M.dropFarM - 0.35 || Math.hypot(p[0] - r.walker.x, p[1] - r.walker.z) < 0.15) break;
      await w.look(Math.atan2(-(p[0] - r.walker.x), -(p[1] - r.walker.z)));
      await e.set({ left: { stick: [0, -1] } });
      await e.step(6, 2);
    }
    if (dist(r) > M.dropFarM - 0.35) break;
  }
  await e.set({ left: { stick: [0, 0] } });
  await w.lookAt([lies[0], r.walker.y + 1.6, lies[2]]);
  await e.step(1);
  r = await e.report();
  say('far words', `the walker stands ${f3(dist(r))} m from the brush at tick ${r.tick}, facing it, and walks backward by the left stick, one tick to a frame, each tick read`);
  await e.set({ left: { stick: [0, 1] } });
  const seen = [];
  let crossed = null;
  let lastRead = null;
  let aboveAfter = 0;
  for (let i = 0; i < 120 + FAR_TICKS + 40; i++) {
    await e.step(1);
    const x = await e.report();
    if (crossed === null && dist(x) > M.dropFarM) crossed = x.tick;
    // A few ticks past dropFarM the walker stands still, so that he stays far while the words stand and fade.
    if (crossed !== null && x.tick === crossed + 6) await e.set({ left: { stick: [0, 0] } });
    const far = of(x, 'brush', 'dropped_far_once')[0];
    if (crossed !== null) aboveAfter += of(x, 'brush', 'dropped_above').length;
    if (far) {
      const sprite = drawnFor(x, far);
      seen.push({ tick: x.tick, m: far, sprite, r: seen.length ? null : x, d: dist(x), opacity: far.opacity, drawn: sprite ? sprite.opacity : null });
    }
    if (crossed !== null && x.tick > crossed + FAR_TICKS + 30) { lastRead = x.tick; break; }
  }
  await e.set({ left: { stick: [0, 0] } });
  if (seen.length) {
    const f = seen[0];
    const last = seen[seen.length - 1];
    const whole = seen.filter((x) => x.opacity === 1).length;
    const fading = seen.filter((x) => x.opacity < 1).map((x) => x.opacity);
    const falls = fading.slice(1).map((v, i) => fading[i] - v);
    const unbroken = seen.every((x, i) => i === 0 || x.tick === seen[i - 1].tick + 1);
    const drawnOn = seen.filter((x) => x.drawn !== null);
    const drawnOff = Math.max(0, ...drawnOn.map((x) => Math.abs(x.drawn - x.opacity)));
    say('far words', `the walker is more than dropFarM (${M.dropFarM} m) from the brush from tick ${crossed} and stands still from tick ${crossed + 6}; the far words "${f.m.text}" stand in the state from tick ${f.tick} to tick ${last.tick}, ${unbroken ? 'every tick between' : 'NOT every tick between'}: ${seen.length} ticks, ${f3(seen.length / HZ)} s; read to tick ${lastRead}, none after tick ${last.tick}; the words above the thing in the state while the walker is far: ${aboveAfter}`);
    say('far words', `how strongly they are drawn, in the state: 1.000 for ${whole} ticks (${f3(whole / HZ)} s), then falling for ${fading.length} ticks (${f3(fading.length / HZ)} s) from ${fading.length ? fading[0].toFixed(6) : '-'} to ${fading.length ? fading[fading.length - 1].toFixed(6) : '-'}, by steps of ${falls.length ? Math.max(...falls).toFixed(6) : '-'} at the largest and ${falls.length ? Math.min(...falls).toFixed(6) : '-'} at the smallest; then gone`);
    check('far words', unbroken && Math.abs(seen.length - FAR_TICKS) <= 1 && Math.abs(whole - (FAR_HOLD_S * HZ + 1)) <= 1 && falls.length > 0 && Math.max(...falls) - Math.min(...falls) < 1e-9 && Math.abs(falls[0] - 1 / (FAR_FADE_S * HZ)) < 1e-9 && last.opacity > 0 && last.opacity < 0.05,
      'the far words stand, then fade evenly, then are gone (kit/02-SUBJECT.md, The pick-up messages: "the same words show once at reading distance, in the direction of the thing, then fade")',
      `${seen.length} ticks in all against ${FAR_TICKS} (${FAR_HOLD_S} s whole and ${FAR_FADE_S} s of fading: both numbers are CHOSEN in src/walk/state-table.ts, the kit gives none; for the lead to rule); the last tick's strength ${last.opacity.toFixed(6)}`);
    check('far words', drawnOn.length === seen.length && drawnOff < 1e-6, 'the drawn line of the far words is as strong as the state has it, on every tick they stand', `a drawn line on ${drawnOn.length} of ${seen.length} ticks; the largest difference between the drawn line's opacity and the state's ${drawnOff.toFixed(9)}`);
    if (f.sprite) {
      reading('far words', f.r, f.sprite, `"${f.m.text}" at tick ${f.tick}`);
      const eyesFar = f.sprite.inEyes.map((v) => v.far);
      check('far words', eyesFar.every((v) => Math.abs(v - M.readDistanceM) <= READ_SLACK_M), 'the far words stand at reading distance from each eye', `left eye ${f3(eyesFar[0])} m, right eye ${f3(eyesFar[1])} m (readDistanceM ${M.readDistanceM}; the check allows ${READ_SLACK_M} m)`);
      const hidesFar = against('far words', f.r, f.sprite, 'brush', `"${f.m.text}" against the brush, which lies ${f3(f.d)} m off`);
      say('far words', `the far words stand in the direction of the thing, as the kit has it, so their line lies ${hidesFar ? 'over' : 'clear of'} the far thing's box in the eye views: measured, no check`);
    }
    check('far words', seen.length >= 1 && crossed !== null && seen[0].tick - crossed <= 1, 'the far words show once, when the walker is more than dropFarM away', `first at tick ${seen[0].tick}, ${seen[0].tick - crossed} tick after the walker was more than dropFarM away`);
  } else {
    check('far words', false, 'the far words show once, when the walker is more than dropFarM away', `none in the ticks read; the walker was far from tick ${crossed}`);
  }

  }
  if (does('3')) {
  // ---- 3. the kit's out-of-reach places (messages.unreachable) -----------------------------------------------------
  say('out of reach', `the kit's known places (config messages.unreachable): ${M.unreachable}`);
  // Behind a shut door: the tomb's door slab, shut. The walker is put at the door seal with the sun disc in the right hand.
  await w.setHead([0, 1.6, 0]);
  await e.place(0.25, 1.3, 0);
  await e.step(1);
  await w.walkTo([0, 0.3], { stop: 0.2, perFrame: 2 });
  r = await e.report();
  say('out of reach', `a shut door: the walker is put at the door seal and walks to the shut slab until it holds him: walker ${at([r.walker.x, r.walker.y, r.walker.z])}, area ${r.areaId ?? r.walker.areaId ?? ''}; the sun disc is ${r.tools.disc.location}`);
  const inSlab = [0.2, r.walker.y + 1.1, 0.15];
  const farSlab = await reach('right', inSlab);
  actions = await w.grip('right', 0);
  r = await e.report();
  const goneTick = r.tick;
  check('out of reach', farSlab <= ARM_M && actions.length === 1 && actions[0].action === 'drop_unreachable' && r.tools.disc.location === 'unreachable', 'a thing let go in the shut door slab is out of reach', `the right hand at ${at(inSlab)}, in the slab's solid (the layout's "Door slab with the socket ring"), ${f3(farSlab)} m from the head; ${one(actions)}; the sun disc is now ${r.tools.disc.location}`);
  await w.setHead([0, 1.6, 0]);
  let wordsSeen = 0;
  let reads = 0;
  let backAt = null;
  await stepTo(goneTick + M.returnSeconds * HZ + 12, 15, (x) => { reads += 1; wordsSeen += of(x, 'disc').length; if (backAt === null && x.tools.disc.location !== 'unreachable') backAt = x.tick; });
  r = await e.report();
  check('out of reach', wordsSeen === 0, 'a thing out of reach gets no words, and none when it comes back', `${wordsSeen} messages for the sun disc in ${reads} readings, every 15 ticks`);
  check('out of reach', r.tools.disc.location === 'rides_at' && backAt !== null && backAt - goneTick >= M.returnSeconds * HZ - 15 && backAt - goneTick <= M.returnSeconds * HZ + 15, 'it is back where it rides after returnSeconds', `let go at tick ${goneTick}; first read back at tick ${backAt}, ${backAt - goneTick} ticks after (returnSeconds is ${M.returnSeconds * HZ} ticks; read every 15); the sun disc is ${r.tools.disc.location}`);

  // Down the shaft under the blade bridge: the walker is put on the near ledge and lets the thing go past its edge.
  await e.place(0.5, -55.7, 0);
  await e.step(1);
  r = await hand('out of reach', 'disc', 'right', rideOf(await e.report()), 'the satchel, where it rides', 1, 'pickup', 'main_hand');
  await w.setHead([0, 1.6, 0]);
  r = await e.report();
  const overShaft = [0.5, r.walker.y + 1.2, -56.5];
  const farShaft = await reach('right', overShaft);
  actions = await w.grip('right', 0);
  r = await e.report();
  const shaftTick = r.tick;
  const fell = r.tools.disc.position;
  say('out of reach', `the shaft under the blade bridge: the walker is put on the layout's "Near ledge" (z -56 to -54) at ${at([r.walker.x, r.walker.y, r.walker.z])}; the right hand lets the sun disc go at ${at(overShaft)}, ${f3(farShaft)} m from the head, 0.5 m past the ledge's edge, over the shaft (in the layout the shaft lies from z -56 to -63.5 and goes down to y -15.5; the layout's bridge hangs down in it until its chain is pulled); ${one(actions)}; the sun disc is now ${r.tools.disc.location} at ${at(fell)}`);
  r = await stepTo(shaftTick + M.dropSeconds * HZ + 2, 30);
  const shaftWords = of(r, 'disc');
  check('out of reach', r.tools.disc.location === 'unreachable' && shaftWords.length === 0 && fell[1] < -15, 'a thing let go over the shaft under the blade bridge is out of reach, with no words (kit/02-SUBJECT.md line 344)', `the sun disc is ${r.tools.disc.location} at y ${f3(fell[1])} (the layout's shaft goes down to y -15.5); ${shaftWords.length} messages for it ${r.tick - shaftTick} ticks after the let-go`);
  // The ledge's edge: the walker walks by the left stick straight at the shaft, the bridge not raised.
  await w.setHead([0, 1.6, 0]);
  const edgeFrom = await e.report();
  await e.set({ left: { stick: [0, -1] } });
  let edge = edgeFrom;
  let furthest = edgeFrom.walker.z;
  let backAtTick = null;
  for (let i = 0; i < 40 && backAtTick === null; i++) {
    await e.step(1);
    edge = await e.report();
    if (edge.walker.z > furthest + 0.3) backAtTick = edge.tick; else furthest = Math.min(furthest, edge.walker.z);
  }
  await e.set({ left: { stick: [0, 0] } });
  await e.step(1);
  check('out of reach', backAtTick !== null && furthest > -56.0 && Math.abs(edge.walker.x) < 1e-6 && Math.abs(edge.walker.z + 55.0) < 1e-6 && Math.abs(edge.walker.y + 3.5) < 1e-6, 'a walker who steps off the ledge\'s edge has fallen and is set back to the start of the bridge, [0, -3.5, -55.0] (kit/02-SUBJECT.md line 292)', `from ${at([edgeFrom.walker.x, edgeFrom.walker.y, edgeFrom.walker.z])} by the left stick; the furthest the walker stood was z ${f3(furthest)} (the ledge's edge is z -56); at tick ${backAtTick} the walker is at ${at([edge.walker.x, edge.walker.y, edge.walker.z])}`);
  r = await stepTo(shaftTick + M.returnSeconds * HZ + 12, 30);
  check('out of reach', r.tools.disc.location === 'rides_at' && of(r, 'disc').length === 0, 'the thing down the shaft is back where it rides after returnSeconds, with no message', `the sun disc is ${r.tools.disc.location} at tick ${r.tick}, let go at tick ${shaftTick}; ${of(r, 'disc').length} messages for it`);
  await w.setHead([0, 1.6, 0]);

  }
  // ---- 4. the key, in the key room ---------------------------------------------------------------------------------
  async function thingInRoom(thing, side, stand, rides) {
    await w.setHead([0, 1.6, 0]);
    await e.place(stand[0], stand[1], stand[2]);
    await e.step(1);
    r = await e.report();
    const lay = r.tools[thing].position;
    say(thing, `the walker is put at ${at([r.walker.x, r.walker.y, r.walker.z])}, ${f3(Math.hypot(lay[0] - r.walker.x, lay[2] - r.walker.z))} m across the floor from the ${thing}, which is ${r.tools[thing].location} at ${at(lay)}`);
    r = await hand(thing, thing, side, [lay[0], lay[1] + 0.03, lay[2]], 'where it lies', 1, 'pickup', LOCATION[side]);
    if (w.mode === 'controller') {
      const used = await w.use(side);
      say(thing, `use | controller, trigger | ${one(used)}. MISSING: the live code has no use of the ${thing} by a hand (not this branch's: the hands and the tools)`);
    }
    r = await hand(thing, thing, side, await floorBeside(side), 'the floor beside the walker', 0, 'drop', 'ground');
    const downTick = r.tick;
    const down = r.tools[thing].position;
    r = await stepTo(downTick + M.dropSeconds * HZ + 1, 30);
    const dw = of(r, thing, 'dropped_above')[0];
    check(thing, Boolean(dw) && dw.text === words(thing).dropped, 'its dropped words come after dropSeconds', dw ? `"${dw.text}" at tick ${r.tick}, ${r.tick - downTick} ticks after the let-go, at ${at(dw.worldPosition)}` : 'no dropped words');
    r = await hand(thing, thing, side, [down[0], down[1] + 0.03, down[2]], 'the floor', 1, 'pickup', LOCATION[side]);
    check(thing, of(r, thing).length === 0, 'the words go when it is picked up', `${of(r, thing).length} messages for the ${thing} at tick ${r.tick}`);
    // Tracked hands: the same put-down and pick-up by a pinch.
    await w.setMode('hand', { [side]: true });
    r = await e.report();
    check(thing, r.tools[thing].location === LOCATION[side], 'the thing stays in the hand when the emulator changes from controllers to tracked hands', `the ${thing} is ${r.tools[thing].location}`);
    r = await hand(thing, thing, side, await floorBeside(side), 'the floor beside the walker', 0, 'drop', 'ground');
    const down2 = r.tools[thing].position;
    r = await hand(thing, thing, side, [down2[0], down2[1] + 0.03, down2[2]], 'the floor', 1, 'pickup', LOCATION[side]);
    if (rides) {
      r = await hand(thing, thing, side, rideOf(r), 'the place where it rides', 0, 'holster', 'rides_at');
    } else {
      const far = await reach(side, rideOf(r));
      const act = await w.grip(side, 0);
      r = await e.report();
      say(thing, `the ${thing} has no place to ride (hands.items): the ${side} hand lets it go at the riding point of the other things, ${f3(far)} m from the head; ${one(act)}; the ${thing} is now ${r.tools[thing].location}`);
    }
    await w.setMode('controller', {});
    r = await e.report();
    say(thing, `after it: walker ${at([r.walker.x, r.walker.y, r.walker.z])}, tick ${r.tick}`);
  }
  if (does('4')) await thingInRoom('key', 'left', [-0.6, -67.2, 0], true);

  if (does('4b')) {
  // ---- 4b. behind a dropped slab: the key room's entry slab, dropped ------------------------------------------------
  // No hand brings the slabs down in the live code yet (the key's taking by a hand does not spring the trap), so the
  // test sets the state's number: keyRoomDoorDropProgress 1, both slabs down and solid.
  await w.setHead([0, 1.6, 0]);
  await e.place(0.2, -66.45, Math.PI);
  await e.step(1);
  const slabSet = await e.mech({ keyRoomDoorDropProgress: 1 });
  await e.step(2);
  r = await e.report();
  say('dropped slab', `the walker is put in the key room at ${at([r.walker.x, r.walker.y, r.walker.z])}, by the way in; the test sets the state's keyRoomDoorDropProgress to 1 (${slabSet ? 'set' : 'NOT SET'}; in the state now ${r.mechanisms.keyRoomDoorDropProgress}): no hand brings the slabs down in the live code yet. The layout's "Entry door slab (way in)" is 1.2 by 2.2 by 0.3 m, at z -65.85 when down`);
  if (r.tools.disc.location !== 'main_hand') r = await hand('dropped slab', 'disc', 'right', rideOf(r), 'the satchel, where it rides', 1, 'pickup', 'main_hand');
  await w.setHead([0, 1.6, 0]);
  r = await e.report();
  const inDropped = [0.2, r.walker.y + 1.1, -65.85];
  const farIn = await reach('right', inDropped);
  actions = await w.grip('right', 0);
  r = await e.report();
  const slabTick = r.tick;
  const laySlab = r.tools.disc.position;
  const slabAct = one(actions);
  r = await stepTo(slabTick + M.dropSeconds * HZ + 2, 30);
  const slabWords = of(r, 'disc');
  say('dropped slab', `the right hand is put in the doorway of the way in at ${at(inDropped)}, ${f3(farIn)} m from the head, where the dropped slab stands (the layout: 1.2 wide, 2.2 high, 0.3 thick, travels 2.2 m down), and lets the sun disc go; ${slabAct}; ${r.tick - slabTick} ticks later the sun disc is ${r.tools.disc.location} at ${at(laySlab)}, with ${slabWords.length ? `the words "${slabWords[0].text}" (${slabWords[0].kind})` : 'no words'}`);
  const slabOut = r.tools.disc.location === 'unreachable' && slabWords.length === 0;
  say('dropped slab', slabOut ? 'a thing let go in the dropped slab is out of reach, with no words' : `NOT AS THE KIT HAS IT (config messages.unreachable: "behind a shut door or a dropped slab"): the thing let go where the dropped slab stands is ${r.tools.disc.location}, not out of reach. In the live code the slab's solid does not travel down with the slab: its box stays at the layout's rest height, up in the wall (centre y -0.2, from y -1.3 to y 0.9), and is only switched on when the slab is down (src/scenes/blockout.ts, syncFromMechanisms); the doorway below it, from the floor (y ${f3(r.walker.y)}) to y -1.3, holds no solid, for a hand or for the walker's body. Left: the slab's solid belongs to the key room's mechanism and to the walker's own collision, which this branch must not change`);
  if (slabOut) {
    await stepTo(slabTick + M.returnSeconds * HZ + 12, 30);
    r = await e.report();
    check('dropped slab', r.tools.disc.location === 'rides_at', 'it is back where it rides after returnSeconds', `the sun disc is ${r.tools.disc.location} at tick ${r.tick}, let go at tick ${slabTick}`);
  } else {
    // The slabs up again (the test's own setting), and the disc taken up where it lies.
    await e.mech({ keyRoomDoorDropProgress: 0 });
    await e.step(2);
    await w.setHead([0, 1.6, 0]);
    await w.walkTo([laySlab[0], laySlab[2]], { stop: 0.45, perFrame: 2 });
    r = await hand('dropped slab', 'disc', 'right', [laySlab[0], laySlab[1] + 0.03, laySlab[2]], 'where it lies, the slabs set up again by the test', 1, 'pickup', 'main_hand');
    r = await hand('dropped slab', 'disc', 'right', rideOf(r), 'the satchel, where it rides', 0, 'holster', 'rides_at');
  }
  // Behind the dropped slab, and the walker at it. The hand goes through the slab to the far side (in the live code a
  // hand is not stopped by a solid: the hands' and the tools' work, not this branch's) and lets the thing go there.
  if (slabOut) {
    await w.setHead([0, 1.6, 0]);
    await e.place(0.2, -66.21, Math.PI);
    await e.step(1);
    r = await hand('dropped slab', 'disc', 'right', rideOf(await e.report()), 'the satchel, where it rides', 1, 'pickup', 'main_hand');
    await w.setHead([0, 1.6, 0]);
    r = await e.report();
    const behind = [0.2, r.walker.y + 1.3, -65.6];
    const farBehind = await reach('right', behind);
    actions = await w.grip('right', 0);
    const behindTick = (await e.report()).tick;
    await e.step(2);
    r = await e.report();
    const layBehind = r.tools.disc.position;
    check('dropped slab', farBehind <= ARM_M && r.tools.disc.location === 'unreachable' && of(r, 'disc').length === 0, 'a thing let go behind the dropped slab is out of reach, with no words (kit/02-SUBJECT.md line 344)', `the right hand lets the sun disc go at ${at(behind)}, ${f3(farBehind)} m from the head, on the bridge's side of the slab (the slab's solid lies from z -66 to -65.7); ${one(actions)}; it lies at ${at(layBehind)} and is ${r.tools.disc.location} two ticks later; walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);
    await w.setHead([0, 1.6, 0]);
    await e.set({ left: { stick: [0, -1] } });
    await e.step(40, 2);
    await e.set({ left: { stick: [0, 0] } });
    await e.step(1);
    r = await e.report();
    check('dropped slab', r.walker.z <= -66.0 - 0.19, 'the doorway under the dropped slab stops the walker', `40 ticks of the left stick straight at the slab: the walker stands at ${at([r.walker.x, r.walker.y, r.walker.z])}, ${f3(-66.0 - r.walker.z)} m from the slab's face (z -66); the body is ${f3(config.walk.bodyWidthM / 2)} m to its edge`);
    r = await stepTo(behindTick + M.returnSeconds * HZ + 12, 30);
    check('dropped slab', r.tools.disc.location === 'rides_at' && of(r, 'disc').length === 0, 'it is back where it rides after returnSeconds, with no message', `the sun disc is ${r.tools.disc.location} at tick ${r.tick}, let go at tick ${behindTick}`);
  }
  await e.mech({ keyRoomDoorDropProgress: 0 });
  await e.step(2);
  }
  if (does('5')) {
  // ---- 5. the mask, in the burial chamber --------------------------------------------------------------------------
  await thingInRoom('mask', 'right', [0.96, -111.188, Math.PI / 2], false);

  }
  if (does('6')) {
  // ---- 6. under the sand of the escape -----------------------------------------------------------------------------
  // The escape does not start by a hand in the live code yet, so the test sets the state: the escape runs, the walker
  // in the burial chamber, the sand 0.5 m deep there. From then the tick's own rule lets the sand rise.
  await w.setHead([0, 1.6, 0]);
  // Open floor of the burial chamber, clear of every solid (the sarcophagus's box stands further in).
  await e.place(0, -108, 0);
  await e.step(1);
  r = await hand('sand', 'disc', 'right', rideOf(await e.report()), 'the satchel, where it rides', 1, 'pickup', 'main_hand');
  await w.setHead([0, 1.6, 0]);
  const sandSet = await e.mech({ escapeActive: true, escapeFurthestRoom: 'burial', escapeSandLevelM: { burial: 0.5 } });
  await e.step(1);
  r = await e.report();
  say('sand', `the walker is put in the burial chamber at ${at([r.walker.x, r.walker.y, r.walker.z])}; the test sets the state: escapeActive, escapeFurthestRoom burial, the sand 0.5 m deep there (${sandSet ? 'set' : 'NOT SET'}; in the state now ${f3(r.mechanisms.escapeSandLevelM.burial)} m): the escape does not start by a hand in the live code yet`);
  const floorY = r.walker.y;
  const sandPoint = await floorBeside('right');
  const farSand = await reach('right', sandPoint);
  actions = await w.grip('right', 0);
  r = await e.report();
  const sandTick = r.tick;
  const inSand = r.tools.disc.position;
  const depthAtLetGo = r.mechanisms.escapeSandLevelM.burial;
  r = await stepTo(sandTick + M.dropSeconds * HZ + 2, 30);
  const sandWords = of(r, 'disc');
  const depthNow = r.mechanisms.escapeSandLevelM.burial;
  say('sand', `the right hand lets the sun disc go at ${at(sandPoint)}, ${f3(farSand)} m from the head; ${one(actions)}; it lies at ${at(inSand)}, ${f3(inSand[1] - floorY)} m above the floor (y ${f3(floorY)}), the sand ${f3(depthAtLetGo)} m deep at the let-go and ${f3(depthNow)} m deep ${r.tick - sandTick} ticks later: the thing is ${f3(depthNow - (inSand[1] - floorY))} m under the sand; walker now ${at([r.walker.x, r.walker.y, r.walker.z])}`);
  check('sand', r.tools.disc.location === 'unreachable' && sandWords.length === 0 && depthNow > inSand[1] - floorY, 'in the escape a thing under the rising sand is out of reach whatever the depth, with no words (kit/02-SUBJECT.md lines 344 and 345)', `the sun disc is ${r.tools.disc.location}, ${f3(depthNow - (inSand[1] - floorY))} m under the sand, ${sandWords.length} messages for it ${r.tick - sandTick} ticks after the let-go`);
  r = await stepTo(sandTick + M.returnSeconds * HZ + 12, 30);
  check('sand', r.tools.disc.location === 'rides_at' && of(r, 'disc').length === 0, 'it is back where it rides after returnSeconds, with no message', `the sun disc is ${r.tools.disc.location} at tick ${r.tick}, let go at tick ${sandTick}; the sand is ${f3(r.mechanisms.escapeSandLevelM.burial)} m deep then; walker ${at([r.walker.x, r.walker.y, r.walker.z])}`);
  }
  say('all', 'MISSING: the way to the key room and the burial chamber is not walked: past the door seal the rooms\' mechanisms have no live use by a hand (not this branch\'s), so the test puts the walker there. The spiked ceiling, the gears and the sarcophagus\'s lid and lock are not tried');
  say('all', 'MISSING: nothing here is a picture read: the words and the things are measured from the scene by code, in the eye views the session drew last');
} catch (err) {
  failed = err;
  lines.push(`the run stopped: ${String(err && err.message ? err.message : err).split('\n')[0]}`);
} finally {
  await e.close().catch(() => {});
}
const ok = !failed && checks.every(Boolean);
lines.push(`result: ${ok ? 'every check passed' : 'A CHECK FAILED'}; ${checks.filter(Boolean).length} of ${checks.length} checks passed; the lines marked MISSING or NOT AS THE KIT HAS IT are not passed`);
const rec = writeRecord(PART ? `emulator-rooms-part-${PART}.txt` : 'emulator-rooms.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
