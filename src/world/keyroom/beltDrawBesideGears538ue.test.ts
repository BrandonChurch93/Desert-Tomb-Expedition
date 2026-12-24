// Job 494wb, Ruling 538ue: a press (squeeze or pinch) by a hand that does NOT hold the pry bar is never taken by
// the Key Room gears: the belt answers, or whatever else is in reach. So, standing right before the gears while the
// trap runs, a squeeze or a pinch at the belt draws the pry bar; then the touch with the held bar jams the gears
// (Ruling 538tw). The fault this cures: inside a gear's touch radius (0.86 m of the large gear's centre, 0.71 m of
// the small) the gears kept the press from the belt (live-step.ts, handInWorldActionTouchRadius) and nothing happened.
import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { holsterTool, pickUpTool, stepToolSystem } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import { interactLive, liveNumbers, ridingToolWorldPosition } from '../../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';
import { KEYROOM_GEAR_RECESS, KEYROOM_PEDESTAL } from './spec';

const live = liveNumbers(showcaseConfig);
const sess = sessionNumbers(showcaseConfig);
const colliders = buildLayoutColliders();
type V3 = [number, number, number];
type Kind = 'controller' | 'hand';
type G = { grab: number; trig: number };
const O: G = { grab: 0, trig: 0 };
const HOLD: G = { grab: 1, trig: 0 };
const TRIGGER: G = { grab: 0, trig: 1 };
const LARGE = KEYROOM_GEAR_RECESS.largeGearCenter;
const SMALL = KEYROOM_GEAR_RECESS.smallGearCenter;
const LARGE_TOUCH_M = 0.86;
const SMALL_TOUCH_M = 0.71;
const d3 = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const insideAGear = (p: readonly number[]) => d3(p, LARGE) <= LARGE_TOUCH_M || d3(p, SMALL) <= SMALL_TOUCH_M;

function worldToLocal(sim: WalkSimulation, w: readonly [number, number, number]): V3 {
  const s = sim.state;
  const dx = w[0] - s.walker.x; const dy = w[1] - s.walker.y; const dz = w[2] - s.walker.z;
  const cy = Math.cos(s.walker.yaw); const sy = Math.sin(s.walker.yaw);
  return [dx * cy - dz * sy, dy, dx * sy + dz * cy];
}

/** Controllers: squeeze = grab, trigger = use. Tracked hands: the pinch is the only close. */
function sample(kind: Kind, leftPos: V3, rightPos: V3, l: G, r: G): SessionSample {
  const hand = (position: V3, g: G) => ({
    kind, position, quaternion: [0, 0, 0, 1] as [number, number, number, number],
    squeeze: kind === 'controller' ? g.grab : 0,
    pinch: kind === 'hand' ? g.grab : g.trig,
    stick: [0, 0] as [number, number], stickPressed: false,
  });
  return { head: { position: [0, live.eyeHeightM, 0], quaternion: [0, 0, 0, 1] }, left: hand(leftPos, l), right: hand(rightPos, r) } as SessionSample;
}

/**
 * The trap sprung: the key taken at the pedestal and riding, the pry bar riding on the belt; the walker put at
 * [x, z] facing the gears. torch 'other': the lit torch is in the left hand, as in play. torch 'none': it was left
 * at the camp, so the left hand is empty.
 */
function sprung(x: number, z: number, torch: 'other' | 'none'): WalkSimulation {
  const sim = new WalkSimulation(42);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = KEYROOM_PEDESTAL.center[0]; s.walker.y = -3.5; s.walker.z = -67.3; s.walker.yaw = 0;
  if (torch === 'other') { pickUpTool(s.tools, 'torch', 'other'); s.tools.inventory.torch.lit = true; }
  pickUpTool(s.tools, 'prybar', 'main');
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
  const take = interactLive(sim, live);
  if (take.action !== 'take_key') throw new Error(`setup: ${take.action}`);
  if (s.tools.inventory.prybar.location !== 'rides_at') holsterTool(s.tools, 'prybar');
  s.walker.x = x; s.walker.z = z;
  s.walker.yaw = Math.atan2(-(-2.875 - x), -(-69.0 - z));
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
  if (!s.mechanisms.keyRoomTrapActive || s.mechanisms.keyRoomGearsJammed) throw new Error('setup: trap not sprung');
  if (s.tools.inventory.prybar.location !== 'rides_at') throw new Error('setup: bar not on the belt');
  if (s.tools.inventory.key.location !== 'rides_at') throw new Error('setup: key not riding');
  return sim;
}
/** A hand's resting point away from the gears and away from the belt: 0.7 m behind the walker's back, chest high. */
const awayFromGears = (sim: WalkSimulation, side: number): V3 =>
  worldToLocal(sim, [sim.state.walker.x + 0.7, sim.state.walker.y + 1.2, sim.state.walker.z + side]);

/** The right hand, empty, closes at the bar's riding point; then, still closed, it is carried onto the large gear. */
function drawThenTouch(kind: Kind, x: number, z: number, hand: 'right' | 'left' = 'right') {
  const torch = hand === 'right' ? 'other' : 'none';
  const sim = sprung(x, z, torch); const s = sim.state;
  const st = newSessionRigState(); st.closed.other = torch === 'other';
  const beltPoint = ridingToolWorldPosition(s.walker, 'prybar', s.tools.positions.prybar);
  const rl = worldToLocal(sim, beltPoint);
  const rest = awayFromGears(sim, hand === 'right' ? -0.3 : 0.3);
  const restG = torch === 'other' ? HOLD : O;
  const fr = (pos: V3, g: G) => (hand === 'right' ? sample(kind, rest, pos, restG, g) : sample(kind, pos, rest, g, O));
  stepSessionFrame(sim, colliders, live, sess, st, fr(rl, O), 1);
  const draw = stepSessionFrame(sim, colliders, live, sess, st, fr(rl, HOLD), 1);
  const drawActions = draw.actions.map((a) => a.action);
  const barAfterDraw = s.tools.inventory.prybar.location;
  const touch = stepSessionFrame(sim, colliders, live, sess, st, fr(worldToLocal(sim, LARGE), HOLD), 1);
  return {
    beltPointInsideAGear: insideAGear(beltPoint), beltToLarge: d3(beltPoint, LARGE), beltToSmall: d3(beltPoint, SMALL),
    drawActions, barAfterDraw,
    allActions: [...drawActions, ...touch.actions.map((a) => a.action)],
    jammed: s.mechanisms.keyRoomGearsJammed, bar: s.tools.inventory.prybar.location,
  };
}

describe('Ruling 538ue: beside the gears the belt answers a press by a hand that does not hold the pry bar', () => {
  const kinds: Array<[string, Kind]> = [['controller squeeze', 'controller'], ['tracked-hand pinch', 'hand']];
  // Before the large gear (z -69.18) and before the small gear (z -68.74); the room's west wall is x -2.6, the body 0.2 m.
  const rows: Array<[number, number, boolean]> = [
    [-2.40, -69.18, true], [-2.35, -69.18, true], [-2.30, -69.18, true], [-2.25, -69.18, false],
    [-2.40, -68.74, true], [-2.35, -68.74, true], [-2.30, -68.74, true], [-2.25, -68.74, false],
  ];
  for (const [x, z, inside] of rows) {
    for (const [name, kind] of kinds) {
      it(`walker at x ${x.toFixed(2)}, z ${z.toFixed(2)} (belt point ${inside ? 'inside' : 'outside'} a gear's touch radius): a ${name} at the belt draws the pry bar; then the touch with the bar jams`, () => {
        const r = drawThenTouch(kind, x, z);
        expect(r.beltPointInsideAGear).toBe(inside);
        expect(r.drawActions).toContain('pickup');
        // Outside the radius the bar is in the hand and nothing is jammed yet; inside it the held bar already touches.
        if (!inside) expect(r.barAfterDraw).toBe('main_hand');
        expect(r.allActions).toContain('jam_gears');
        expect(r.jammed).toBe(true);
        expect(r.bar).toBe('gear_recess');
      });
    }
  }

  for (const [name, kind] of kinds) {
    it(`either hand: at x -2.40 the LEFT hand (no torch in it), by a ${name} at the belt, draws the pry bar; then its touch jams`, () => {
      const r = drawThenTouch(kind, -2.4, -69.18, 'left');
      expect(r.beltPointInsideAGear).toBe(true);
      expect(r.drawActions).toContain('pickup');
      expect(r.allActions).toContain('jam_gears');
      expect(r.jammed).toBe(true);
      expect(r.bar).toBe('gear_recess');
    });
  }

  // The pry bar in one hand (held away from the gears); the other, empty hand presses at the belt beside the gears.
  for (const barHand of ['main', 'other'] as const) {
    for (const [name, kind] of kinds) {
      const pressing = barHand === 'main' ? 'left' : 'right';
      it(`pry bar held in the ${barHand === 'main' ? 'right' : 'left'} hand: a ${name} of the empty ${pressing} hand at the belt beside the gears is answered by the belt (the key), not kept by the gears`, () => {
        const sim = sprung(-2.4, -69.18, 'none'); const s = sim.state;
        pickUpTool(s.tools, 'prybar', barHand);
        stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
        const st = newSessionRigState(); st.closed[barHand] = true;
        const keyRide = ridingToolWorldPosition(s.walker, 'key', s.tools.positions.key);
        expect(insideAGear(keyRide)).toBe(true);
        const kl = worldToLocal(sim, keyRide);
        const barRest = awayFromGears(sim, barHand === 'main' ? -0.3 : 0.3);
        expect(insideAGear([s.walker.x + 0.7, s.walker.y + 1.2, s.walker.z + (barHand === 'main' ? -0.3 : 0.3)])).toBe(false);
        const fr = (g: G) => (barHand === 'main' ? sample(kind, kl, barRest, g, HOLD) : sample(kind, barRest, kl, HOLD, g));
        stepSessionFrame(sim, colliders, live, sess, st, fr(O), 1);
        expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
        const f = stepSessionFrame(sim, colliders, live, sess, st, fr(HOLD), 1);
        expect(f.actions.map((a) => a.action)).toContain('pickup');
        expect(s.tools.inventory.key.location).toBe(barHand === 'main' ? 'other_hand' : 'main_hand');
        expect(s.tools.inventory.prybar.location).toBe(barHand === 'main' ? 'main_hand' : 'other_hand');
        expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
      });
    }
  }

  // The hand that does not hold the bar is never the gears': pressed ON the large gear it jams nothing.
  const presses: Array<[string, Kind, G]> = [['controller trigger', 'controller', TRIGGER], ['controller squeeze', 'controller', HOLD], ['tracked-hand pinch', 'hand', HOLD]];
  for (const [name, kind, press] of presses) {
    it(`pry bar held in the left hand, away from the gears: a ${name} of the empty right hand ON the large gear does not jam`, () => {
      const sim = sprung(-2.4, -69.18, 'none'); const s = sim.state;
      pickUpTool(s.tools, 'prybar', 'other');
      stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
      const st = newSessionRigState(); st.closed.other = true;
      const barRest = awayFromGears(sim, 0.3); const on = worldToLocal(sim, LARGE);
      stepSessionFrame(sim, colliders, live, sess, st, sample(kind, barRest, on, HOLD, O), 1);
      const f = stepSessionFrame(sim, colliders, live, sess, st, sample(kind, barRest, on, HOLD, press), 1);
      expect(f.actions.map((a) => a.action)).not.toContain('jam_gears');
      expect(s.mechanisms.keyRoomGearsJammed).toBe(false);
      expect(s.tools.inventory.prybar.location).toBe('other_hand');
    });
  }
});
