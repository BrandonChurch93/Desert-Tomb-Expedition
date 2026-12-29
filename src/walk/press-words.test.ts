// The words of a blocked press (lead Ruling 538mg). Code evidence, not a picture.
// Presses go through the live paths only: `interactLive` for the desktop's keys, `stepSessionFrame` for the
// headset's hands. The camp crate is reached by a walk from the start; the rooms inside the tomb are not walked to
// here: the test puts the walker there, as src/walk/live-expedition-actions.test.ts does, and says so below.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../scenes/colliders';
import { INITIAL_TOOL_POSITIONS, MESSAGE_VISUAL_STYLE, dropTool, evaluateDoorSealGate, pickUpTool, type WorldMessagePlacement } from '../hands/tools';
import { CAMP_CRATE_LIDS } from '../world/camp/campCrates';
import { TREASURY_AREA_ID } from '../world/treasury/spec';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, TREASURY_CHEST_INTERACT_POS } from './live-step';
import { newSessionRigState, sessionNumbers, sessionToWorld, stepSessionFrame, type SessionHandSample, type SessionSample } from './session-input';
import { PRESS_WORDS_CLEAR_M, PRESS_WORDS_LEAST_M, PRESS_WORDS_LEAVE_M, clearReadDistanceM, pointInLayoutSolid, missingThingLine, missingThingsOf, showBlockedPressWords, tidyPressWords } from './press-words';

const live = liveNumbers(config);
const numbers = sessionNumbers(config);
const colliders = buildLayoutColliders() as BoxCollider[];
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const READ_M = MESSAGE_VISUAL_STYLE.readDistanceM;
const say = (line: string): void => console.log(`PRESSWORDS ${line}`);
const f3 = (v: number): string => v.toFixed(3);

function freshSim(): WalkSimulation {
  return new WalkSimulation(config.seed, config.clock.tickHz);
}

function walkTo(sim: WalkSimulation, x: number, z: number, stopM: number, maxTicks = 3600): number {
  const w = sim.state.walker;
  let ticks = 0;
  while (Math.hypot(x - w.x, z - w.z) > stopM && ticks < maxTicks) {
    const want = Math.atan2(-(x - w.x), -(z - w.z));
    stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
    ticks++;
  }
  return ticks;
}

/** The one message the renderer draws: the first that is not a `take` prompt (src/scenes/blockoutCore.ts). */
function shown(sim: WalkSimulation): WorldMessagePlacement | undefined {
  const t = sim.state.tools;
  return [...t.activeMessages, ...t.doorSealMessages].find((msg) => msg.kind !== 'take');
}

function hand(over: Partial<SessionHandSample> = {}): SessionHandSample {
  return { kind: 'controller', position: [0, 1.2, -0.3], quaternion: [0, 0, 0, 1], squeeze: 0, pinch: 0, stick: [0, 0], stickPressed: false, ...over };
}
function sample(over: Partial<SessionSample> = {}): SessionSample {
  return { head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] }, left: hand({ position: [-0.2, 1.2, -0.3] }), right: hand({ position: [0.2, 1.2, -0.3] }), ...over };
}

describe('the answer of a press, read for its missing things', () => {
  it('a blocked answer names its things; any other answer names none', () => {
    expect(missingThingsOf({ action: 'jam_gears_blocked', detail: 'Missing: prybar' })).toEqual(['prybar']);
    expect(missingThingsOf({ action: 'door_blocked', detail: 'Missing: torch, prybar, disc' })).toEqual(['torch', 'prybar', 'disc']);
    expect(missingThingsOf({ action: 'door_blocked', detail: 'Missing: ' })).toEqual([]);
    expect(missingThingsOf({ action: 'x_blocked', detail: 'Missing: hammer' })).toEqual([]);
    expect(missingThingsOf({ action: 'pickup', detail: 'Missing: prybar' })).toEqual([]);
    expect(missingThingsOf({ action: 'none', detail: 'Nothing within reach' })).toEqual([]);
  });

  it('the line is the kit’s own: take in the camp, left behind elsewhere, dropped once the thing has been held', () => {
    const sim = freshSim();
    const s = sim.state;
    const items = (config as any).messages.items as Array<{ thing: string; take: string; dropped: string; leftBehind: string }>;
    const pry = items.find((i) => i.thing === 'prybar')!;
    const key = ((config as any).messages.neededLater as Array<{ thing: string; dropped: string }>).find((i) => i.thing === 'key')!;
    // at the start, in the camp, never taken
    expect(missingThingLine(s, 'prybar')).toEqual({ kind: 'leftBehind', text: pry.take });
    // never taken, the walker placed in the key room
    s.walker.x = -1.9; s.walker.y = -3.5; s.walker.z = -68.8;
    expect(missingThingLine(s, 'prybar')).toEqual({ kind: 'leftBehind', text: pry.leftBehind });
    // taken, then let go: the dropped line
    pickUpTool(s.tools, 'prybar', 'main');
    expect(missingThingLine(s, 'prybar')).toBeNull();
    dropTool(s.tools, 'prybar', [0, -3.5, -66.5]);
    expect(missingThingLine(s, 'prybar')).toEqual({ kind: 'dropped_far_once', text: pry.dropped });
    // the key has no take line and no left-behind line: its dropped line
    expect(missingThingLine(s, 'key')).toEqual({ kind: 'dropped_far_once', text: key.dropped });
    // the brush rides on the belt from the start: nothing to tell
    expect(missingThingLine(s, 'brush')).toBeNull();
    say(`lines: camp "${pry.take}"; elsewhere, never taken "${pry.leftBehind}"; let go "${pry.dropped}"; key "${key.dropped}"`);
  });

  it('an answer that is not blocked, and the tomb door’s own blocked answer, leave the list as it is', () => {
    const sim = freshSim();
    const s = sim.state;
    const before = s.tools.doorSealMessages;
    expect(showBlockedPressWords(s, live.eyeHeightM, { action: 'none', detail: 'Nothing within reach' })).toEqual({ action: 'none', detail: 'Nothing within reach' });
    showBlockedPressWords(s, live.eyeHeightM, { action: 'pickup', detail: 'Picked up torch' });
    showBlockedPressWords(s, live.eyeHeightM, { action: 'door_blocked', detail: 'Missing: torch, prybar, disc' });
    expect(s.tools.doorSealMessages).toBe(before);
    expect(s.tools.doorSealMessages).toEqual([]);
  });
});

describe('desktop keys: a walk from the start to the stack of crates, a press without the pry bar', () => {
  it('shows "Take the pry bar." in front of the walker; it stays while he stands, goes when he leaves, and goes when he takes the pry bar', () => {
    const sim = freshSim();
    const s = sim.state;
    const w = s.walker;
    expect(shown(sim)).toBeUndefined();
    const ticks = walkTo(sim, 20.5, 50.3, 0.15);
    const stack = CAMP_CRATE_LIDS[2].centre;
    walkTo(sim, stack[0], stack[2], 0.9, 600); // face the stack and step up to it
    const answer = interactLive(sim, live);
    expect(answer).toEqual({ action: 'camp_crate_blocked', detail: 'Missing: prybar' });
    expect(s.mechanisms.campClosedCratesOpened).toBe(0);

    const words = shown(sim)!;
    expect(words).toBeDefined();
    expect(words.thing).toBe('prybar');
    expect(words.text).toBe('Take the pry bar.');
    expect(words.atReadingDistance).toBe(true);
    expect(words.strongShadow).toBe(true); // the camp is under the open sky
    // at reading distance, the way he faces, a little over eye height; never fixed to the screen: a place in the world
    const [x, y, z] = words.worldPosition;
    expect(Math.hypot(x - w.x, z - w.z)).toBeCloseTo(READ_M, 6);
    expect(x - w.x).toBeCloseTo(-Math.sin(w.yaw) * READ_M, 6);
    expect(z - w.z).toBeCloseTo(-Math.cos(w.yaw) * READ_M, 6);
    expect(y).toBeCloseTo(w.y + live.eyeHeightM + 0.08, 6);
    // he faces the stack: the words float on the stack's side of him
    const toStack = Math.hypot(stack[0] - w.x, stack[2] - w.z);
    expect(Math.hypot(stack[0] - x, stack[2] - z)).toBeLessThan(toStack + 0.2);
    say(`desktop, camp crate: walked ${ticks} ticks, stands (${f3(w.x)}, ${f3(w.z)}), ${f3(toStack)} m from the top crate; press ${answer.action}; words "${words.text}" at (${f3(x)}, ${f3(y)}, ${f3(z)}), ${f3(Math.hypot(x - w.x, z - w.z))} m ahead`);

    // standing still for five seconds, and turning on the spot: the words stay where they are
    stepLiveTicks(sim, colliders, live, STILL, 5 * live.tickHz);
    stepLiveTicks(sim, colliders, live, { ...STILL, yawDelta: 1.2 }, 10);
    expect(shown(sim)!.worldPosition).toEqual([x, y, z]);

    // walking away: gone once he is more than PRESS_WORDS_LEAVE_M from them
    let goneAt = -1;
    for (let i = 0; i < 1200 && goneAt < 0; i++) {
      const want = Math.atan2(-(25.556 - w.x), -(55.011 - w.z)); // back toward the start
      stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
      if (!shown(sim)) goneAt = Math.hypot(x - w.x, z - w.z);
    }
    expect(goneAt).toBeGreaterThan(PRESS_WORDS_LEAVE_M);
    expect(goneAt).toBeLessThan(PRESS_WORDS_LEAVE_M + 0.2);
    expect(s.tools.doorSealMessages).toEqual([]);
    say(`walking away: the words went when he was ${f3(goneAt)} m from them (limit ${PRESS_WORDS_LEAVE_M} m)`);

    // back at the stack, the press again, then a copy of the state: the words are in the copy too
    walkTo(sim, 20.5, 50.3, 0.15);
    walkTo(sim, stack[0], stack[2], 0.9, 600);
    expect(interactLive(sim, live).action).toBe('camp_crate_blocked');
    expect(shown(sim)!.text).toBe('Take the pry bar.');
    expect(sim.snapshot().tools.doorSealMessages.map((msg) => msg.text)).toEqual(['Take the pry bar.']);
    // a second press does not pile the words up
    expect(interactLive(sim, live).action).toBe('camp_crate_blocked');
    expect(s.tools.doorSealMessages.length).toBe(1);

    // he has the pry bar (given to him here, no press): the words go on the next tick
    pickUpTool(s.tools, 'prybar', 'main');
    stepLiveTicks(sim, colliders, live, STILL, 1);
    expect(shown(sim)).toBeUndefined();
    // and now the same press opens the crate and shows nothing
    expect(interactLive(sim, live).action).toBe('pry_camp_crate');
    expect(s.tools.doorSealMessages).toEqual([]);
  });
});

describe('headset hands: a session frame with the trigger pressed, the hand on the top crate’s lid', () => {
  it('the answer is listed for the session and the words float toward the hand, at reading distance', () => {
    const sim = freshSim();
    const s = sim.state;
    const w = s.walker;
    walkTo(sim, 20.5, 50.3, 0.15);
    const crate = CAMP_CRATE_LIDS[2];
    walkTo(sim, crate.centre[0], crate.centre[2], 0.9, 600);
    const top: [number, number, number] = [crate.centre[0], crate.centre[1] + crate.size[1] * 0.5 + 0.05, crate.centre[2]];

    // where the hand must be in the session's own floor space to lie on the lid
    const st = newSessionRigState();
    const base = sample();
    const o = sessionToWorld(st, base, w, [0, 0, 0]);
    const ex = sessionToWorld(st, base, w, [1, 0, 0]);
    const ez = sessionToWorld(st, base, w, [0, 0, 1]);
    const a = ex[0] - o[0], b = ez[0] - o[0], c = ex[2] - o[2], d = ez[2] - o[2];
    const det = a * d - b * c;
    const dx = top[0] - o[0], dz = top[2] - o[2];
    const local: [number, number, number] = [(dx * d - b * dz) / det, top[1] - o[1], (a * dz - c * dx) / det];
    const armM = Math.hypot(local[0], local[2]);
    expect(armM).toBeLessThan(1.0); // within an arm's length of the head on the floor plan

    const frame = stepSessionFrame(sim, colliders, live, numbers, st, sample({ right: hand({ position: local, pinch: 1 }) }), 1);
    expect(frame.actions.length).toBe(1);
    const act = frame.actions[0];
    expect(act.kind).toBe('use');
    expect(act.action).toBe('camp_crate_blocked');
    expect(act.detail).toBe('Missing: prybar');
    expect(Math.hypot(act.at[0] - top[0], act.at[1] - top[1], act.at[2] - top[2])).toBeLessThan(0.02);

    const words = shown(sim)!;
    expect(words.text).toBe('Take the pry bar.');
    const [x, y, z] = words.worldPosition;
    const hx = act.at[0] - w.x, hz = act.at[2] - w.z, hl = Math.hypot(hx, hz);
    expect(x - w.x).toBeCloseTo((hx / hl) * READ_M, 6);
    expect(z - w.z).toBeCloseTo((hz / hl) * READ_M, 6);
    expect(y).toBeCloseTo(w.y + live.eyeHeightM + 0.08, 6);
    say(`headset, camp crate: hand ${f3(armM)} m from the head on the plan, on the lid; session answer ${act.kind} > ${act.action} (${act.detail}); words "${words.text}" at (${f3(x)}, ${f3(y)}, ${f3(z)})`);

    // further frames with the hand open: the words stay; they are world words, not tied to the head
    for (let i = 0; i < 90; i++) stepSessionFrame(sim, colliders, live, numbers, st, sample(), 1);
    expect(shown(sim)!.worldPosition).toEqual([x, y, z]);
  });
});

describe('inside the tomb (the walker is put in place by the test; the press is the live press)', () => {
  it('key room gears without the pry bar: "Pick up your pry bar." when it was let go; goes when he walks off', () => {
    const sim = freshSim();
    const s = sim.state;
    const w = s.walker;
    pickUpTool(s.tools, 'prybar', 'main');
    dropTool(s.tools, 'prybar', [0, -3.5, -60.0]); // let go on the bridge side, out of the room
    s.areaId = '6';
    w.x = -0.5; w.y = -3.5; w.z = -67.2;
    expect(interactLive(sim, live).action).toBe('take_key');
    w.x = -1.2; w.z = -68.2; w.yaw = Math.atan2(-(-1.9 - w.x), -(-68.8 - w.z)); // facing the gears
    const answer = interactLive(sim, live);
    expect(answer).toEqual({ action: 'jam_gears_blocked', detail: 'Missing: prybar' });
    const words = s.tools.doorSealMessages.find((msg) => msg.thing === 'prybar')!;
    expect(words.text).toBe('Pick up your pry bar.');
    expect(words.kind).toBe('dropped_far_once');
    expect(words.strongShadow).toBe(false);
    expect(Math.hypot(words.worldPosition[0] - w.x, words.worldPosition[2] - w.z)).toBeCloseTo(READ_M, 6);
    say(`key room gears: ${answer.action}; words "${words.text}" ${f3(Math.hypot(words.worldPosition[0] - w.x, words.worldPosition[2] - w.z))} m ahead`);
    // he steps away inside the room (the slabs are down): 2 m is not leaving, 3.2 m from the words is
    w.x = words.worldPosition[0]; w.z = words.worldPosition[2] + 2.0;
    tidyPressWords(s, live.doorSealReachM);
    expect(s.tools.doorSealMessages.some((msg) => msg.thing === 'prybar')).toBe(true);
    w.z = words.worldPosition[2] + PRESS_WORDS_LEAVE_M + 0.2;
    tidyPressWords(s, live.doorSealReachM);
    expect(s.tools.doorSealMessages.some((msg) => msg.thing === 'prybar')).toBe(false);
  });

  it('treasury chest, scorpion and sarcophagus: each blocked press shows its thing’s line', () => {
    const lines: string[] = [];
    // the hero chest, pry bar never taken
    {
      const sim = freshSim();
      const s = sim.state;
      s.areaId = TREASURY_AREA_ID;
      s.walker.x = TREASURY_CHEST_INTERACT_POS[0] - 0.9; s.walker.y = -3.5; s.walker.z = TREASURY_CHEST_INTERACT_POS[2];
      const r = interactLive(sim, live);
      expect(r).toEqual({ action: 'treasury_chest_blocked', detail: 'Missing: prybar' });
      expect(shown(sim)!.text).toBe('Pick up the pry bar.');
      // he faces the room's back wall past the chest: the words are pulled in, clear of the wall, not inside it
      s.walker.yaw = -Math.PI / 2; // facing +x
      expect(interactLive(sim, live).action).toBe('treasury_chest_blocked');
      const p = shown(sim)!.worldPosition;
      const out = Math.hypot(p[0] - s.walker.x, p[2] - s.walker.z);
      expect(p[0]).toBeGreaterThan(s.walker.x);
      expect(out).toBeLessThan(READ_M);
      expect(out).toBeGreaterThanOrEqual(PRESS_WORDS_LEAST_M);
      expect(pointInLayoutSolid(p[0], p[1], p[2])).toBe(false);
      expect(pointInLayoutSolid(p[0] + PRESS_WORDS_CLEAR_M - 0.06, p[1], p[2])).toBe(false);
      expect(pointInLayoutSolid(p[0] + PRESS_WORDS_CLEAR_M + 0.06, p[1], p[2])).toBe(true);
      lines.push(`${r.action} "${shown(sim)!.text}" (facing the back wall the words stand ${f3(out)} m out, ${PRESS_WORDS_CLEAR_M} m short of the wall)`);
    }
    // the scorpion, pry bar let go
    {
      const sim = freshSim();
      const s = sim.state;
      pickUpTool(s.tools, 'prybar', 'main');
      dropTool(s.tools, 'prybar', [0, -3.5, -75.0]);
      s.areaId = '7';
      s.mechanisms.scorpionEmerged = true;
      s.walker.x = s.mechanisms.scorpionPosition[0]; s.walker.y = -3.5; s.walker.z = s.mechanisms.scorpionPosition[2] + 3.0;
      const r = interactLive(sim, live);
      expect(r).toEqual({ action: 'strike_scorpion_blocked', detail: 'Missing: prybar' });
      expect(s.tools.doorSealMessages.map((msg) => msg.text)).toEqual(['You dropped your pry bar. Go back and pick it up.']);
      lines.push(`${r.action} "${s.tools.doorSealMessages[0].text}"`);
    }
    // the sarcophagus, no key
    {
      const sim = freshSim();
      const s = sim.state;
      s.areaId = '8';
      s.mechanisms.burialOilLit = true;
      s.walker.x = 0; s.walker.y = -3.0; s.walker.z = -108.5;
      const r = interactLive(sim, live);
      expect(r).toEqual({ action: 'unlock_sarcophagus_blocked', detail: 'Missing: key' });
      expect(shown(sim)!.text).toBe('Pick up the key.');
      expect(shown(sim)!.thing).toBe('key');
      lines.push(`${r.action} "${shown(sim)!.text}"`);
      // the key comes to him: the words go on the next tick
      pickUpTool(s.tools, 'key', 'other');
      stepLiveTicks(sim, colliders, live, STILL, 1);
      expect(s.tools.doorSealMessages).toEqual([]);
    }
    say(`inside the tomb: ${lines.join('; ')}`);
  });
});

describe('the words keep clear of the layout’s walls', () => {
  it('in the open the reading distance is kept; against a wall the words come nearer but never under the least', () => {
    // the start of the walk, open ground ahead
    expect(clearReadDistanceM(25.556, -1.2 + live.eyeHeightM, 55.011, 0, -1)).toBe(READ_M);
    // the burial chamber's platform, nose to the back wall: found by stepping toward -z until a solid is met
    const y = -3.0 + live.eyeHeightM + 0.08;
    let wallZ = -108.5;
    while (!pointInLayoutSolid(0, y, wallZ) && wallZ > -130) wallZ -= 0.01;
    expect(wallZ).toBeGreaterThan(-130);
    const near = clearReadDistanceM(0, y, wallZ + 0.5, 0, -1);
    const mid = clearReadDistanceM(0, y, wallZ + 1.2, 0, -1);
    expect(near).toBe(PRESS_WORDS_LEAST_M);
    expect(mid).toBeGreaterThan(PRESS_WORDS_LEAST_M);
    expect(mid).toBeLessThan(1.2 - PRESS_WORDS_CLEAR_M + 0.06);
    expect(pointInLayoutSolid(0, y, wallZ + 1.2 - mid)).toBe(false);
    say(`walls: burial back wall met at z ${f3(wallZ)}; 1.2 m from it the words stand ${f3(mid)} m out; 0.5 m from it ${f3(near)} m (the least)`);
  });
});

describe('the tomb door’s seal keeps its own words', () => {
  it('a blocked door press shows the gate’s words as before, and the tidy leaves words near the door alone', () => {
    const sim = freshSim();
    const s = sim.state;
    const w = s.walker;
    s.areaId = '2';
    w.x = 0; w.y = -0.1; w.z = 1.1 + 1.5;
    const answer = interactLive(sim, live);
    expect(answer.action).toBe('door_blocked');
    expect(answer.detail).toBe('Missing: torch, prybar, disc');
    const placed = s.tools.doorSealMessages.map((msg) => `${msg.thing}:${msg.kind}:${msg.text}`);
    // the same as the gate gives by itself
    const alone = freshSim();
    alone.state.walker.x = 0; alone.state.walker.y = -0.1; alone.state.walker.z = 1.1 + 1.5;
    const gate = evaluateDoorSealGate(alone.state.tools, true, [0, -0.1, 2.6], live.eyeHeightM, false);
    expect(placed).toEqual(gate.worldMessages.map((msg) => `${msg.thing}:${msg.kind}:${msg.text}`));
    expect(placed.length).toBe(3);
    // a tick at the seal, and a tidy with the walker far off: the door's words are not this file's to take away
    stepLiveTicks(sim, colliders, live, STILL, 1);
    expect(s.tools.doorSealMessages.length).toBe(3);
    const far = { walker: { x: INITIAL_TOOL_POSITIONS.prybar[0], y: -1.2, z: INITIAL_TOOL_POSITIONS.prybar[2], yaw: 0 }, tools: s.tools };
    tidyPressWords(far, live.doorSealReachM);
    expect(s.tools.doorSealMessages.length).toBe(3);
    say(`tomb door: ${answer.action} (${answer.detail}); the gate's own ${placed.length} words: ${s.tools.doorSealMessages.map((msg) => `"${msg.text}"`).join(' ')}`);
  });
});
