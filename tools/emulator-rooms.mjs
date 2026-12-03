// npm run emulator-rooms: the emulator's runs widened (the lead's follow-up 5, task 2), in the headset emulator
// (iwer, Quest 3 profile): the key and the mask reached by a hand; the kit's own out-of-reach places; how long the far
// words stand and whether they fade (kit/02-SUBJECT.md, The pick-up messages); whether the words hide the thing they
// name, and how far they stand from each eye, measured in both eye views from the scene by code.
// No stick can walk past the door seal in the live code yet (the rooms' mechanisms have no live use by a hand), so
// the test puts the walker in a room where a line says "put". Every line of the record says "emulator".
import { readFileSync } from 'node:fs';
import { openEmulator, wearer, writeRecord, f3, deg, emulatorVersion, RUN_SIZE, CAMP_WAY_OUT, ARM_M, BENT_HEAD_M } from './lib/emulator.mjs';

const config = JSON.parse(readFileSync(new URL('../config/showcase.json', import.meta.url), 'utf8'));
const M = config.messages;
const HZ = config.clock.tickHz;
const words = (thing) => [...M.items, ...(M.neededLater || [])].find((i) => i.thing === thing);
const LOCATION = { left: 'other_hand', right: 'main_hand' };
const READ_SLACK_M = 0.1; // as in the messages' run: how far from readDistanceM reading-distance words may stand and pass
const MUST_TAKE = ['torch', 'prybar', 'disc'];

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
try {
  lines.push(`the emulator's runs widened: the key and the mask, the kit's out-of-reach places, the far words, and the words against the things in both eye views. The emulator is iwer ${emulatorVersion()}, profile metaQuest3, in a headless Chromium on software drawing, the page ${RUN_SIZE.width}x${RUN_SIZE.height}.`);
  lines.push('the emulator is not a headset: no line of this record is a number from a headset. Every thing is a stand-in. Where a line says "put", the test put the walker there: no stick walks past the door seal in the live code yet.');
  lines.push(`config messages: dropSeconds ${M.dropSeconds} (${M.dropSeconds * HZ} ticks), dropFarM ${M.dropFarM}, returnSeconds ${M.returnSeconds} (${M.returnSeconds * HZ} ticks), readDistanceM ${M.readDistanceM}; tickHz ${HZ}`);
  let r = await e.enter();

  // ---- 1. the take words against the things, in both eye views ----------------------------------------------------
  const crate = [22.225, 54.381];
  await w.walkTo(crate, { stop: 1.6, perFrame: 2 });
  r = await e.report();
  const nearest = r.messages.filter((m) => m.kind === 'take').sort((a, b) => Math.hypot(a.worldPosition[0] - r.walker.x, a.worldPosition[2] - r.walker.z) - Math.hypot(b.worldPosition[0] - r.walker.x, b.worldPosition[2] - r.walker.z))[0];
  r = await lookAndRead(nearest.worldPosition);
  let sp = drawnFor(r, nearest);
  say('take words', `the walker stands ${f3(Math.hypot(crate[0] - r.walker.x, crate[1] - r.walker.z))} m from the open crate, the head turned to "${nearest.text}"; ${r.words.filter((x) => x.visible).length} line of words is drawn of ${r.messages.length} messages in the state (the scene draws one take line, the nearest within 2.5 m: src/scenes/blockout.ts, not this branch's)`);
  if (sp) {
    reading('take words', r, sp, `"${nearest.text}"`);
    const hid = MUST_TAKE.map((t) => [t, against('take words', r, sp, t, `"${nearest.text}" against the ${t}`)]);
    check('take words', !hid.find(([t]) => t === nearest.thing)[1], 'the words do not hide the thing they name, in either eye view', `"${nearest.text}": its edges lie over the ${nearest.thing}'s box in no eye view where the words are the nearer`);
    check('take words', hid.every(([, h]) => !h), 'the line lies across no other thing the walker must take, in either eye view', hid.map(([t, h]) => `${t}: ${h ? 'HIDDEN' : 'clear'}`).join(', '));
    say('take words', 'MISSING: a thing here is measured by the box round it, which is larger than the thing; letters are measured by the edges of their line, which is larger than the letters. A pass is on the safe side; no pixel was read');
  } else check('take words', false, 'the words are drawn', 'no drawn line stands where the state has the message');

  // The sun disc into the right hand, for the out-of-reach places below.
  const disc0 = r.tools.disc.position;
  await w.walkTo([disc0[0], disc0[2]], { stop: 0.5, perFrame: 2 });
  r = await hand('take words', 'disc', 'right', [disc0[0], disc0[1] + 0.03, disc0[2]], 'the open crate', 1, 'pickup', 'main_hand');
  await w.setHead([0, 1.6, 0]);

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
  let aboveAfter = 0;
  for (let i = 0; i < 90; i++) {
    await e.step(1);
    const x = await e.report();
    if (crossed === null && dist(x) > M.dropFarM) crossed = x.tick;
    const far = of(x, 'brush', 'dropped_far_once')[0];
    if (crossed !== null) aboveAfter += of(x, 'brush', 'dropped_above').length;
    if (far) seen.push({ tick: x.tick, m: far, sprite: drawnFor(x, far), r: x, d: dist(x) });
    if (crossed !== null && x.tick > crossed + 40) break;
  }
  await e.set({ left: { stick: [0, 0] } });
  if (seen.length) {
    const f = seen[0];
    say('far words', `the walker is more than dropFarM (${M.dropFarM} m) from the brush from tick ${crossed}; the far words "${f.m.text}" stand in the state at tick${seen.length === 1 ? '' : 's'} ${seen.map((x) => x.tick).join(', ')}: ${seen.length} tick${seen.length === 1 ? '' : 's'}, ${f3(seen.length / HZ)} s; drawn as a line of the scene in ${seen.filter((x) => x.sprite).length} of them, opacity ${seen.filter((x) => x.sprite).map((x) => f3(x.sprite.opacity)).join(', ') || 'none drawn'}`);
    if (f.sprite) {
      reading('far words', f.r, f.sprite, `"${f.m.text}" at tick ${f.tick}`);
      const eyesFar = f.sprite.inEyes.map((v) => v.far);
      check('far words', eyesFar.every((v) => Math.abs(v - M.readDistanceM) <= READ_SLACK_M), 'the far words stand at reading distance from each eye', `left eye ${f3(eyesFar[0])} m, right eye ${f3(eyesFar[1])} m (readDistanceM ${M.readDistanceM}; the check allows ${READ_SLACK_M} m)`);
      const hidesFar = against('far words', f.r, f.sprite, 'brush', `"${f.m.text}" against the brush, which lies ${f3(f.d)} m off`);
      say('far words', `the far words stand in the direction of the thing, as the kit has it, so their line lies ${hidesFar ? 'over' : 'clear of'} the far thing's box in the eye views: measured, no check`);
    }
    check('far words', seen.length >= 1 && crossed !== null && seen[0].tick - crossed <= 1, 'the far words show once, when the walker is more than dropFarM away', `first at tick ${seen[0].tick}, ${seen[0].tick - crossed} tick after the walker was more than dropFarM away`);
    say('far words', `NOT AS THE KIT HAS IT (kit/02-SUBJECT.md, The pick-up messages: "the same words show once at reading distance, in the direction of the thing, then fade"): the words stand ${seen.length} tick${seen.length === 1 ? '' : 's'} (${f3(seen.length / HZ)} s) and are gone the next; the state's message has no measure of fading and the drawn line's opacity is ${seen.filter((x) => x.sprite).map((x) => f3(x.sprite.opacity)).join(', ') || 'not drawn'} while it stands: no fade. ${aboveAfter} words stood above the thing in the ticks read after the walker was far. The words' code is src/hands/tools.ts and src/walk/state-table.ts, not this branch's`);
  } else {
    check('far words', false, 'the far words show once, when the walker is more than dropFarM away', `none in the ticks read; the walker was far from tick ${crossed}`);
  }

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
  let actions = await w.grip('right', 0);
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
  say('out of reach', `${r.tools.disc.location === 'unreachable' ? 'the thing is out of reach' : `NOT AS THE KIT HAS IT: the thing is ${r.tools.disc.location} at y ${f3(fell[1])}, level with the ledge's floor (y ${f3(r.walker.y)}): the live floor (src/scenes/colliders.ts, floorHeightAt) gives the ledge's height there and no shaft, so a thing does not fall down it; ${shaftWords.length ? `its dropped words "${shaftWords[0].text}" come after dropSeconds` : 'no words came'}. The floor is the world's, not this branch's`}`);
  say('out of reach', 'MISSING: behind a dropped slab and under the sand of the escape: the slabs of the key room do not drop and the escape does not run in the live code, so no hand can let a thing go there');
  // The disc is taken up again so that nothing lies about for the rooms below.
  await w.setHead([0, 1.6, 0]);
  await w.walkTo([fell[0], fell[2]], { stop: 0.45, perFrame: 2 });
  r = await e.report();
  say('out of reach', `the walker walks by the left stick toward the thing and stands at ${at([r.walker.x, r.walker.y, r.walker.z])}: ${r.walker.z < -56 ? `${f3(-56 - r.walker.z)} m past the ledge's edge, at the ledge's own height, where the layout has the shaft: the live floor lets the walker stand over the shaft with the bridge not raised` : 'still on the ledge'}`);
  r = await hand('out of reach', 'disc', 'right', [fell[0], fell[1] + 0.03, fell[2]], 'where it lies', 1, 'pickup', 'main_hand');
  r = await hand('out of reach', 'disc', 'right', rideOf(r), 'the satchel, where it rides', 0, 'holster', 'rides_at');
  await w.setHead([0, 1.6, 0]);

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
  await thingInRoom('key', 'left', [-0.6, -67.2, 0], true);
  // ---- 5. the mask, in the burial chamber --------------------------------------------------------------------------
  await thingInRoom('mask', 'right', [0.96, -111.188, Math.PI / 2], false);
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
const rec = writeRecord('emulator-rooms.txt', lines);
console.log(readFileSync(rec.path, 'utf8'));
console.log(`record: ${rec.path} (${rec.lines} lines, sha256 ${rec.sha256})`);
process.exit(ok ? 0 : 1);
