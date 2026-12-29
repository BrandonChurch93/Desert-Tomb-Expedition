// The words at the camp's lamp for a wearer with tracked hands (Ruling 538pd item 3, lead, Dec 22, 2026): "with
// tracked hands no words tell the player to touch the unlit torch to the lamp flame, and the camp is the first thing
// a headset player meets. Add one prompt for tracked hands only, shown while the unlit torch is in a tracked hand
// near the lamp and gone once the torch is lit; no words about a press. ... (b) controllers and desktop keep the
// words they have today".
// The plays are hand-driven: a fresh walk from the start, by a session's frames alone or by the desktop's keys
// alone. No walker is placed and no state is set. A tracked hand has no stick (src/walk/session-read.ts): its
// wearer walks on his own feet, the head moved across the session's floor at the walk's speed. A controller's
// wearer walks by the other hand's stick. Run in node: no page, no headset and no emulator. Nothing here is a
// headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import type { Vec3, WorldMessagePlacement } from '../../hands/tools';
import { WalkSimulation } from '../../walk/simulation';
import { formatSessionPickupMessage, interactLive, liveInteractionPrompts, liveNumbers, sessionPickupPrompts, stepLiveTicks } from '../../walk/live-step';
import { liveRestartPrompts } from '../../walk/live-restart';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionHandSample, type SessionSample } from '../../walk/session-input';
import { CAMP_LAMP_KEY_REACH_M, CAMP_LAMP_TOUCH_M } from './campTouchUse';
import { CAMP_OIL_LAMP } from './spec';

/** The line, word for word as the ruling gives it. */
const WORDS = 'Touch the torch to the lamp flame.';
/** Near the lamp: the walker to the flame on the ground. The scene draws a prompt of this kind from this far and no further. */
const NEAR_M = 2.5;
/** The words stand this far over the flame. */
const UP_M = 0.35;

const live = liveNumbers(config);
const session = sessionNumbers(config);
const EYE_M: number = config.walk.eyeHeightM;
const STEP_M = config.walk.walkSpeedMps / config.clock.tickHz;
const say = (line: string): void => console.log(`LAMPWORDS ${line}`);
const f3 = (v: number): string => v.toFixed(3);
const FLAME = CAMP_OIL_LAMP.firePoint;
type Side = 'left' | 'right';
type Kind = 'controller' | 'hand';
type P2 = readonly [number, number];

/** Round the table's west end to 1 m south of the flame, clear of the table and the crates (campTouchUse.test.ts). */
const TO_LAMP: readonly P2[] = [[22.7, 52.9], [22.9, 51.6], [FLAME[0], FLAME[2] - 1.0]];
/** West of the table, 2.83 m from the flame: past the 2.5 m (a waypoint of campTouchUse.test.ts). */
const AWAY: P2 = [21.6, 52.8];

/** Every line the game hands the scene in live play, as src/core/engine.ts (syncBlockoutVisuals) puts them together. */
function listed(sim: WalkSimulation, inSession: boolean): WorldMessagePlacement[] {
  const s = sim.state;
  return [
    ...s.tools.activeMessages.map((m) => formatSessionPickupMessage(m, inSession)),
    ...s.tools.doorSealMessages.map((m) => formatSessionPickupMessage(m, inSession)),
    ...liveInteractionPrompts(s, EYE_M, inSession),
    ...sessionPickupPrompts(s, EYE_M, inSession),
    ...liveRestartPrompts(s, EYE_M, inSession),
  ];
}

/**
 * The one line of them the scene draws, as src/scenes/blockoutCore.ts (syncWorldMessages) picks it, the open
 * crate's model being there: the first line that is no `take` line, else the nearest `take` line within 2.5 m.
 */
function drawn(list: readonly WorldMessagePlacement[]): WorldMessagePlacement | null {
  const other = list.filter((m) => m.kind !== 'take');
  if (other.length > 0) return other[0];
  let best: WorldMessagePlacement | null = null;
  let bestD = Infinity;
  for (const m of list) {
    if (m.walkerDistanceM === undefined) return m;
    if (m.walkerDistanceM <= 2.5 && m.walkerDistanceM < bestD) { bestD = m.walkerDistanceM; best = m; }
  }
  return best;
}

interface Seen { kind: Kind | 'keys'; lamp: number; held: boolean; lit: boolean; lines: number; drawnText: string | null }

/** A wearer of a headset: one session from the walk's start, with tracked hands or with two controllers. */
function wearer(kind0: Kind) {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const colliders = buildLayoutColliders() as BoxCollider[];
  const w = sim.state.walker;
  const inv = sim.state.tools.inventory;
  const rig = newSessionRigState();
  /** Each hand from the head, across the floor, and its height over the floor. */
  const off: Record<Side, Vec3> = { left: [-0.25, 0.75, 0], right: [0.25, 0.75, 0] };
  const grip: Record<Side, number> = { left: 0, right: 0 };
  const tracked: Record<Side, boolean> = { left: true, right: true };
  const head: [number, number] = [0, 0];
  let kind: Kind = kind0;
  let headYaw = 0;
  let headY = 1.6;
  const seen: Seen[] = [];
  const sample = (stick: P2 | null): SessionSample => {
    const hand = (side: Side): SessionHandSample | null => (tracked[side] ? {
      kind, position: [head[0] + off[side][0], off[side][1], head[1] + off[side][2]], quaternion: [0, 0, 0, 1],
      // A controller's squeeze holds; a tracked hand's pinch holds. No trigger is pulled in this file.
      squeeze: kind === 'controller' ? grip[side] : 0, pinch: kind === 'hand' ? grip[side] : 0,
      stick: kind === 'controller' && side === 'left' && stick ? stick : [0, 0], stickPressed: false,
    } : null);
    return { head: { position: [head[0], headY, head[1]], quaternion: [0, Math.sin(headYaw / 2), 0, Math.cos(headYaw / 2)] }, left: hand('left'), right: hand('right') };
  };
  const note = (): Seen => {
    const list = listed(sim, true);
    const d = drawn(list);
    const one: Seen = {
      kind, lamp: Math.hypot(FLAME[0] - w.x, FLAME[2] - w.z),
      held: inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand', lit: inv.torch.lit,
      lines: list.filter((m) => m.text === WORDS).length, drawnText: d ? d.text : null,
    };
    seen.push(one);
    return one;
  };
  const frame = (stick: P2 | null = null) => {
    const a = stepSessionFrame(sim, colliders, live, session, rig, sample(stick), 1).actions;
    note();
    return a;
  };
  frame(); // the session opens looking where the walker looked
  const me = {
    sim, w, inv, seen, frame,
    last: (): Seen => seen[seen.length - 1],
    list: (): WorldMessagePlacement[] => listed(sim, true),
    setKind: (k: Kind) => { kind = k; },
    track: (side: Side, on: boolean) => { tracked[side] = on; },
    lamp: (): number => Math.hypot(FLAME[0] - w.x, FLAME[2] - w.z),
    dist: (p: P2): number => Math.hypot(p[0] - w.x, p[1] - w.z),
    aim: (p: P2) => { headYaw = Math.atan2(-(p[0] - w.x), -(p[1] - w.z)) - rig.rigYaw; },
    /** Toward the point until `done` or held still: the stick pushed away, or with tracked hands his own steps. */
    walkUntil: (p: P2, done: () => boolean): void => {
      let still = 0;
      for (let i = 0; i < 6000 && !done() && still < 30; i++) {
        me.aim(p);
        const bx = w.x, bz = w.z;
        if (kind === 'controller') frame([0, -1]);
        else {
          const dx = p[0] - w.x, dz = p[1] - w.z, len = Math.hypot(dx, dz) || 1, go = Math.min(STEP_M, len);
          const c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
          head[0] += ((dx * c - dz * s) / len) * go;
          head[1] += ((dx * s + dz * c) / len) * go;
          frame();
        }
        still = Math.hypot(w.x - bx, w.z - bz) < 1e-6 ? still + 1 : 0;
      }
      frame();
    },
    walkTo: (p: P2, stop = 0.3): boolean => { me.walkUntil(p, () => me.dist(p) <= stop); return me.dist(p) <= stop; },
    go: (...points: P2[]) => { for (const p of points) expect(me.walkTo(p), `to [${p[0]}, ${p[1]}], held at [${f3(w.x)}, ${f3(w.z)}]`).toBe(true); },
    /** A hand put at a place of the world (the head bends to what is low). Returns how far that is from the head. */
    handTo: (side: Side, p: readonly number[]): number => {
      headY = p[1] - w.y < 0.7 ? 0.8 : 1.6;
      const dx = p[0] - w.x, dz = p[2] - w.z, c = Math.cos(rig.rigYaw), s = Math.sin(rig.rigYaw);
      off[side] = [dx * c - dz * s, p[1] - w.y, dx * s + dz * c];
      return Math.hypot(off[side][0], off[side][1] - headY, off[side][2]);
    },
    hang: () => { headY = 1.6; off.left = [-0.25, 0.75, 0]; off.right = [0.25, 0.75, 0]; },
    close: (side: Side) => { grip[side] = 1; return frame(); },
    open: (side: Side) => { grip[side] = 0; return frame(); },
    /** The hand closed on the torch where it lies, and kept closed. */
    takeTorch: (side: Side): void => {
      const p = sim.state.tools.positions.torch;
      if (me.dist([p[0], p[2]]) > 0.55) me.walkTo([p[0], p[2]], 0.4);
      me.aim([p[0], p[2]]);
      const far = me.handTo(side, [p[0], p[1] + 0.03, p[2]]);
      frame();
      const a = me.close(side);
      expect(far, 'the torch: an arm').toBeLessThanOrEqual(1.0);
      expect(a.map((x) => x.action)).toEqual(['pickup']);
      me.hang();
      frame();
    },
    /** The torch hand held `m` from the flame, at the flame's height, on the walker's side of it. */
    torchHandToFlame: (side: Side, m: number): number => {
      const dx = w.x - FLAME[0], dz = w.z - FLAME[2], len = Math.hypot(dx, dz);
      return me.handTo(side, [FLAME[0] + (dx / len) * m, FLAME[1], FLAME[2] + (dz / len) * m]);
    },
  };
  return me;
}

/** Each line that was drawn in a play, once, in the order it first came. */
const drawnTexts = (seen: readonly Seen[]): string[] => [...new Set(seen.map((s) => s.drawnText).filter((t): t is string => t !== null))];

describe('the camp lamp\'s words for tracked hands (Ruling 538pd item 3)', () => {
  it('tracked hands: with the unlit torch in a hand the line is in the list when the walker is within 2.5 m of the flame, once, over the flame, and the scene draws it; further off it is not there', () => {
    const me = wearer('hand');
    me.takeTorch('left');
    expect([me.inv.torch.location, me.inv.torch.lit]).toEqual(['other_hand', false]);
    const atCrate = me.lamp();
    me.go(...TO_LAMP);
    const near = me.lamp();
    const line = me.list().filter((m) => m.text === WORDS);
    say(`tracked hands, the torch pinched in the left hand at the open crate ${f3(atCrate)} m from the flame; walked on his own steps to [${f3(me.w.x)}, ${f3(me.w.z)}], ${f3(near)} m from the flame: ${line.length} line(s) "${WORDS}"; the scene draws ${JSON.stringify(me.last().drawnText)}`);
    expect(near).toBeLessThan(1.1);
    expect(line.length).toBe(1);
    expect(line[0].thing).toBe('torch');
    expect(line[0].kind).toBe('take');
    expect(line[0].worldPosition[0]).toBeCloseTo(FLAME[0], 6);
    expect(line[0].worldPosition[1]).toBeCloseTo(FLAME[1] + UP_M, 6);
    expect(line[0].worldPosition[2]).toBeCloseTo(FLAME[2], 6);
    expect(line[0].walkerDistanceM).toBeCloseTo(near, 6);
    expect(line[0].strongShadow).toBe(true); // the camp is in daylight, as its "Take the pry bar." is
    expect(line[0].opacity ?? 1).toBe(1);
    expect(me.last().drawnText).toBe(WORDS);
    // No word of a press: a tracked hand has none to give.
    expect(/press|squeeze|trigger|pinch|pull|button|key|E:|Q:/i.test(WORDS)).toBe(false);

    // Away again, past 2.5 m, and back.
    me.go([22.9, 51.6], [22.7, 52.9]);
    expect(me.walkTo(AWAY, 0.05)).toBe(true);
    const away = me.lamp();
    expect(away).toBeGreaterThan(NEAR_M);
    expect(me.last().lines).toBe(0);
    me.go([22.7, 52.9]);
    expect(me.lamp()).toBeLessThan(NEAR_M);
    expect(me.last().lines).toBe(1);

    // At every frame of the play: the line is there exactly when the unlit torch is held within 2.5 m of the flame.
    const held = me.seen.filter((s) => s.held);
    const wrong = held.filter((s) => s.lines !== (s.lamp <= NEAR_M ? 1 : 0));
    const before = me.seen.filter((s) => !s.held && s.lines > 0);
    const farthestWith = Math.max(...held.filter((s) => s.lines > 0).map((s) => s.lamp));
    const nearestWithout = Math.min(...held.filter((s) => s.lines === 0).map((s) => s.lamp));
    say(`${me.seen.length} frames, ${held.length} with the torch held: the line in ${held.filter((s) => s.lines > 0).length} of them, farthest ${f3(farthestWith)} m; not in ${held.filter((s) => s.lines === 0).length}, nearest ${f3(nearestWithout)} m; ${wrong.length} frames against the rule; ${before.length} frames with the line before the torch was held`);
    expect(held.filter((s) => s.lines > 0).length).toBeGreaterThan(100);
    expect(held.filter((s) => s.lines === 0).length).toBeGreaterThan(20);
    expect(wrong.length).toBe(0);
    expect(before.length).toBe(0);
    expect(farthestWith).toBeLessThanOrEqual(NEAR_M);
    expect(nearestWithout).toBeGreaterThan(NEAR_M);
  });

  it('tracked hands: the torch touched to the flame is lit and the line is gone in that same frame, and stays gone', () => {
    const me = wearer('hand');
    me.takeTorch('left');
    me.go(...TO_LAMP);
    me.aim([FLAME[0], FLAME[2]]);
    me.frame();
    expect(me.last().lines).toBe(1);
    const reachA = me.torchHandToFlame('left', 0.70);
    for (let i = 0; i < 30; i++) me.frame();
    expect(me.inv.torch.lit).toBe(false);
    expect(me.last().lines).toBe(1); // held near the flame, not yet at it: the line still stands
    const reachB = me.torchHandToFlame('left', 0.60);
    const a = me.frame();
    say(`the torch hand 0.700 m from the flame (${f3(reachA)} m from the head) for 30 frames: unlit, the line stands; 0.600 m from it (${f3(reachB)} m from the head): ${a.map((x) => x.action).join(', ')}; lit ${me.inv.torch.lit}; lines in that frame ${me.last().lines}; the scene draws ${JSON.stringify(me.last().drawnText)}`);
    expect(reachB).toBeLessThanOrEqual(1.0);
    expect(0.60).toBeLessThanOrEqual(CAMP_LAMP_TOUCH_M);
    expect(a.map((x) => x.action)).toEqual(['light_torch']);
    expect(me.inv.torch.lit).toBe(true);
    expect(me.last().lines).toBe(0);
    expect(me.last().drawnText).not.toBe(WORDS);
    me.hang();
    for (let i = 0; i < 120; i++) { me.frame(); expect(me.last().lines).toBe(0); }
    expect(me.sim.state.tools.doorSealMessages.filter((m) => m.text === WORDS).length).toBe(0);
  });

  it('tracked hands: the torch let go beside the lamp takes the line with it; a torch hand the headset loses sight of keeps the line while the other hand is seen, and loses it while neither is', () => {
    const me = wearer('hand');
    me.takeTorch('left');
    me.go(...TO_LAMP);
    expect(me.last().lines).toBe(1);

    // The torch hand out of the headset's sight (no sample for it): the other hand still says these are hands.
    me.track('left', false);
    for (let i = 0; i < 10; i++) me.frame();
    const oneLost = me.last().lines;
    me.track('right', false);
    for (let i = 0; i < 10; i++) me.frame();
    const bothLost = me.last().lines;
    me.track('left', true);
    me.track('right', true);
    me.frame();
    const backInSight = me.last().lines;
    say(`beside the lamp, ${f3(me.lamp())} m: the torch hand out of sight, the other seen: ${oneLost} line; both out of sight: ${bothLost}; both seen again: ${backInSight}; torch still ${me.inv.torch.location}`);
    expect(oneLost).toBe(1);
    expect(bothLost).toBe(0);
    expect(backInSight).toBe(1);
    expect(me.inv.torch.location).toBe('other_hand');

    // The pinch opened: the torch falls. The session lets a hand's thing go after the camp's touch has been read
    // (src/walk/session-input.ts), so the frame of the let-go still has the line; the next frame has none.
    const a = me.open('left');
    const atLetGo = me.last().lines;
    me.frame();
    say(`the pinch opened: ${a.map((x) => x.action).join(', ')}; the torch is ${me.inv.torch.location}; lines in the frame of the let-go ${atLetGo}, in the next ${me.last().lines}`);
    expect(me.inv.torch.location).toBe('ground');
    expect(atLetGo).toBeLessThanOrEqual(1);
    expect(me.last().lines).toBe(0);
    for (let i = 0; i < 30; i++) { me.frame(); expect(me.last().lines).toBe(0); }
  });

  it('controllers: the same play shows the line in no frame, and the lines the scene draws are the ones it drew before', () => {
    const me = wearer('controller');
    me.takeTorch('left');
    me.go(...TO_LAMP);
    me.aim([FLAME[0], FLAME[2]]);
    me.frame();
    const near = me.lamp();
    me.go([22.9, 51.6], [22.7, 52.9]);
    expect(me.walkTo(AWAY, 0.05)).toBe(true);
    const texts = drawnTexts(me.seen);
    const withLine = me.seen.filter((s) => s.lines > 0).length;
    say(`controllers, the torch squeezed in the left hand, to ${f3(near)} m from the flame and away: ${me.seen.length} frames, the line in ${withLine}; the scene drew ${JSON.stringify(texts)}`);
    expect(near).toBeLessThan(1.1);
    expect(me.inv.torch.lit).toBe(false);
    expect(withLine).toBe(0);
    expect(texts).toEqual(CONTROLLER_LINES_AS_BUILT);
  });

  it('a wearer who takes up controllers beside the lamp loses the line at the next frame; one who leaves the session for the keys loses it at the next tick', () => {
    const me = wearer('hand');
    me.takeTorch('left');
    me.go(...TO_LAMP);
    expect(me.last().lines).toBe(1);
    me.setKind('controller'); // the same closed hand, now a controller's squeeze
    me.frame();
    const asControllers = me.last().lines;
    me.setKind('hand');
    me.frame();
    const asHandsAgain = me.last().lines;
    expect(me.inv.torch.location).toBe('other_hand');
    // The session ends: from here the desktop's keys step the same walk.
    const colliders = buildLayoutColliders() as BoxCollider[];
    stepLiveTicks(me.sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    const onKeys = listed(me.sim, false).filter((m) => m.text === WORDS).length;
    for (let i = 0; i < 60; i++) stepLiveTicks(me.sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    const onKeysLater = listed(me.sim, false).filter((m) => m.text === WORDS).length;
    say(`beside the lamp with the line up: controllers taken up, next frame ${asControllers} line; hands again ${asHandsAgain}; the session left, one tick of the keys ${onKeys}; 60 more ${onKeysLater}`);
    expect(asControllers).toBe(0);
    expect(asHandsAgain).toBe(1);
    expect(onKeys).toBe(0);
    expect(onKeysLater).toBe(0);
  });

  it('the desktop\'s keys: the same way with the torch shows the line at no tick, the lines the scene draws are the ones it drew before, and the key lights the torch as it did', () => {
    const sim = new WalkSimulation(config.seed, config.clock.tickHz);
    const colliders = buildLayoutColliders() as BoxCollider[];
    const w = sim.state.walker, inv = sim.state.tools.inventory;
    const lamp = (): number => Math.hypot(FLAME[0] - w.x, FLAME[2] - w.z);
    const seen: Seen[] = [];
    const note = (): void => {
      const list = listed(sim, false);
      const d = drawn(list);
      seen.push({ kind: 'keys', lamp: lamp(), held: inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand', lit: inv.torch.lit, lines: list.filter((m) => m.text === WORDS).length, drawnText: d ? d.text : null });
    };
    /** The mouse turned to a place and W held, a tick at a time. */
    const walkTo = (p: P2, stop: number): boolean => {
      for (let i = 0; i < 3600 && Math.hypot(p[0] - w.x, p[1] - w.z) > stop; i++) {
        const want = Math.atan2(-(p[0] - w.x), -(p[1] - w.z));
        stepLiveTicks(sim, colliders, live, { forward: 1, right: 0, turn: 0, run: false, yawDelta: want - w.yaw }, 1);
        note();
      }
      return Math.hypot(p[0] - w.x, p[1] - w.z) <= stop;
    };
    const torchAt = sim.state.tools.positions.torch;
    expect(walkTo([torchAt[0], torchAt[2]], 0.4)).toBe(true);
    // The key, until the torch is his (it takes the nearest thing first).
    const told: string[] = [];
    for (let i = 0; i < 6 && inv.torch.location === 'camp_crate'; i++) { told.push(interactLive(sim, live).action); note(); }
    expect(inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand', `the key did ${told.join(', ')}; the torch is ${inv.torch.location}`).toBe(true);
    for (const p of TO_LAMP) expect(walkTo(p, 0.3)).toBe(true);
    const near = lamp();
    for (let i = 0; i < 30; i++) { stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1); note(); }
    const texts = drawnTexts(seen);
    const withLine = seen.filter((s) => s.lines > 0).length;
    const press = interactLive(sim, live);
    note();
    say(`the keys: the key did ${told.join(', ')}; with the torch to ${f3(near)} m from the flame: ${seen.length} ticks, the line in ${withLine}; the scene drew ${JSON.stringify(texts)}; the key there: ${press.action} (${press.detail}); lit ${inv.torch.lit}`);
    expect(near).toBeLessThan(CAMP_LAMP_KEY_REACH_M);
    expect(withLine).toBe(0);
    expect(texts).toEqual(KEYS_LINES_AS_BUILT);
    expect(press.action).toBe('light_torch');
    expect(inv.torch.lit).toBe(true);
    expect(seen[seen.length - 1].lines).toBe(0);
  });
});

/**
 * What the scene drew in these two plays on the base (join/candidate-494pd-494pe @ 51c2ef23), before the line
 * existed: MEASURED by this file's own run there and written down here, so the same plays show the same after.
 */
const CONTROLLER_LINES_AS_BUILT: string[] = [
  'Squeeze to take the torch.',
  'Squeeze to take the sun disc.',
  'Pull trigger or touch lamp to light torch.',
];
const KEYS_LINES_AS_BUILT: string[] = ['E: Take torch', 'E: Take sun disc (to satchel)', 'E: Light torch at lantern'];
