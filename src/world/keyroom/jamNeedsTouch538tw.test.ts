// Job 494wb, Ruling 538tw: in the headset the Key Room gears are jammed only by the pry bar HELD in a hand
// and TOUCHING a gear (live-step.ts, the held-bar touch; reach 0.86 m of the large gear's centre, 0.71 m of the small).
// A press of an empty hand at range, with the bar riding on the belt, must not jam them.
// The desktop E key under 3.5 m of the jam point stays as it is.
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
type Spot = [number, number];
type Kind = 'controller' | 'hand';
type G = { grab: number; trig: number };
const JAM: Spot = [-1.9, -68.8];
const O: G = { grab: 0, trig: 0 };
const HOLD: G = { grab: 1, trig: 0 };
const TRIGGER: G = { grab: 0, trig: 1 };
const IDLE_L: V3 = [-0.25, 1.15, -0.35];
const IDLE_R: V3 = [0.25, 1.15, -0.35];

/** Spots inside the room, by floor-plan distance from the jam point [-1.9, -68.8]. */
const NEAR: Spot = [-1.6, -68.4]; // 0.50 m
const PEDESTAL: Spot = [-0.48, -66.86]; // 2.40 m, where the key is taken
const IN_REACH: Spot = [0.529, -66.399]; // 3.415 m (walked to in job 494vs part A)
const OUT_OF_REACH: Spot = [0.789, -66.396]; // 3.607 m (walked to in job 494vs part A)
const far = (p: Spot) => Math.hypot(p[0] - JAM[0], p[1] - JAM[1]);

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

/** The trap sprung: the key taken at the pedestal, the lit torch in the other hand, the pry bar riding on the belt; then the walker is put at the spot, facing the gears. */
function sprung(spot: Spot): WalkSimulation {
  const sim = new WalkSimulation(42);
  const s = sim.state;
  s.areaId = '6';
  s.walker.x = KEYROOM_PEDESTAL.center[0]; s.walker.y = -3.5; s.walker.z = -67.3; s.walker.yaw = 0;
  pickUpTool(s.tools, 'torch', 'other'); s.tools.inventory.torch.lit = true;
  pickUpTool(s.tools, 'prybar', 'main');
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
  const take = interactLive(sim, live);
  if (take.action !== 'take_key') throw new Error(`setup: ${take.action}`);
  if (s.tools.inventory.prybar.location !== 'rides_at') holsterTool(s.tools, 'prybar');
  s.walker.x = spot[0]; s.walker.z = spot[1];
  s.walker.yaw = Math.atan2(-(-2.875 - spot[0]), -(-69.0 - spot[1]));
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);
  if (!s.mechanisms.keyRoomTrapActive || s.mechanisms.keyRoomGearsJammed) throw new Error('setup: trap not sprung');
  if (s.tools.inventory.prybar.location !== 'rides_at') throw new Error('setup: bar not on the belt');
  return sim;
}
/** The torch hand (left) is already shut on the torch, as in play. */
const rig = () => { const st = newSessionRigState(); st.closed.other = true; return st; };

/** One press of the EMPTY right hand with the bar on the belt. */
function pressAtRange(kind: Kind, spot: Spot, press: G, handAtWorld?: V3) {
  const sim = sprung(spot); const st = rig();
  const at = handAtWorld ? worldToLocal(sim, handAtWorld) : IDLE_R;
  stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, at, HOLD, O), 1);
  const f = stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, at, HOLD, press), 1);
  return { jammed: sim.state.mechanisms.keyRoomGearsJammed, bar: sim.state.tools.inventory.prybar.location, actions: f.actions.map((a) => a.action) };
}

/** The bar drawn from the belt (a close at its riding point), then the closed hand carried to a point; no new press. */
function drawAndCarry(kind: Kind, spot: Spot, carryTo: readonly [number, number, number]) {
  const sim = sprung(spot); const st = rig(); const s = sim.state;
  const ride = ridingToolWorldPosition(s.walker, 'prybar', s.tools.positions.prybar);
  const rl = worldToLocal(sim, ride);
  stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, rl, HOLD, O), 1);
  stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, rl, HOLD, HOLD), 1);
  const barAfterDraw = s.tools.inventory.prybar.location; const jammedAtDraw = s.mechanisms.keyRoomGearsJammed;
  stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, IDLE_R, HOLD, HOLD), 1);
  const jammedHeldIdle = s.mechanisms.keyRoomGearsJammed;
  const f = stepSessionFrame(sim, colliders, live, sess, st, sample(kind, IDLE_L, worldToLocal(sim, carryTo), HOLD, HOLD), 1);
  return { barAfterDraw, jammedAtDraw, jammedHeldIdle, jammed: s.mechanisms.keyRoomGearsJammed, bar: s.tools.inventory.prybar.location, actions: f.actions.map((a) => a.action) };
}

describe('Ruling 538tw: in the headset the gears jam only by the held pry bar touching a gear', () => {
  const spots: Array<[string, Spot]> = [['0.50 m', NEAR], ['2.40 m (the pedestal spot)', PEDESTAL], ['3.42 m', IN_REACH]];
  const presses: Array<[string, Kind, G]> = [
    ['controller trigger', 'controller', TRIGGER],
    ['controller squeeze', 'controller', HOLD],
    ['tracked-hand pinch', 'hand', HOLD],
  ];
  for (const [label, spot] of spots) {
    for (const [name, kind, press] of presses) {
      it(`(a) bar on the belt, ${name} of the empty hand at ${label}: the gears are NOT jammed`, () => {
        expect(far(spot)).toBeLessThan(3.5);
        const r = pressAtRange(kind, spot, press);
        expect(r.actions).not.toContain('jam_gears');
        expect(r.jammed).toBe(false);
        expect(r.bar).toBe('rides_at');
      });
    }
  }
  for (const [name, kind, press] of presses) {
    it(`(a) bar on the belt, ${name} of the empty hand held ON the large gear: still NOT jammed (the bar is not in the hand)`, () => {
      const r = pressAtRange(kind, NEAR, press, [...KEYROOM_GEAR_RECESS.largeGearCenter] as V3);
      expect(r.actions).not.toContain('jam_gears');
      expect(r.jammed).toBe(false);
      expect(r.bar).toBe('rides_at');
    });
  }

  for (const kind of ['controller', 'hand'] as const) {
    const who = kind === 'controller' ? 'controllers' : 'tracked hands';
    for (const [gear, centre] of [['large', KEYROOM_GEAR_RECESS.largeGearCenter], ['small', KEYROOM_GEAR_RECESS.smallGearCenter]] as const) {
      it(`(b) ${who}: the bar drawn from the belt and carried onto the ${gear} gear jams them`, () => {
        const r = drawAndCarry(kind, NEAR, centre);
        expect(r.barAfterDraw).toBe('main_hand');
        expect(r.jammedAtDraw).toBe(false);
        expect(r.jammedHeldIdle).toBe(false);
        expect(r.actions).toContain('jam_gears');
        expect(r.jammed).toBe(true);
        expect(r.bar).toBe('gear_recess');
      });
    }
    it(`(b) ${who}: the bar held 1.5 m short of the gears does not jam them`, () => {
      const L = KEYROOM_GEAR_RECESS.largeGearCenter;
      const r = drawAndCarry(kind, NEAR, [L[0] + 1.5, L[1], L[2]]);
      expect(r.barAfterDraw).toBe('main_hand');
      expect(r.jammed).toBe(false);
      expect(r.bar).toBe('main_hand');
    });
  }

  it('(c) desktop E at 3.42 m still jams the gears', () => {
    expect(far(IN_REACH)).toBeCloseTo(3.415, 2);
    const sim = sprung(IN_REACH);
    const r = interactLive(sim, live);
    expect(r.action).toBe('jam_gears');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(true);
    expect(sim.state.tools.inventory.prybar.location).toBe('gear_recess');
  });
  it('(c) desktop E at 3.61 m does not jam the gears', () => {
    expect(far(OUT_OF_REACH)).toBeCloseTo(3.607, 2);
    const sim = sprung(OUT_OF_REACH);
    const r = interactLive(sim, live);
    expect(r.action).not.toBe('jam_gears');
    expect(sim.state.mechanisms.keyRoomGearsJammed).toBe(false);
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');
  });
});
