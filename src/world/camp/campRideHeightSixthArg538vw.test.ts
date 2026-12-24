// Ruling 538vw: the live step hands the pressing hand's head height to the tool system (the sixth argument of
// `stepToolSystem`), so the walk's own record of where the carried things ride (`state.tools.positions`) stands
// at the height the grab test of job 494xq answers at, and where Hands' job 494yb draws the belt:
// 0.9 m with the head at 1.6 m; 0.6 m with a seated head at 1.2 m; 0.45 m with the head at 1.0 m.
// The tool system keeps the last head height through the walk's own ticks (Hands' `lastHeadHeightM`).
// And the grab test must not come down twice once that record itself has come down.
// Node: no page, no headset. The walk is brought to its end from a cold start by the walk's own route script.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import { dropHeldLive, interactLive, liveNumbers, rideHeightM, type LiveHand } from '../../walk/live-step';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const END = 'escape_canyon_mouth';
const colliders = buildLayoutColliders() as BoxCollider[];
type P = [number, number, number];
type Id = 'key' | 'prybar' | 'mask' | 'torch' | 'disc' | 'brush';

function atEnd(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, HZ);
  sim.runScript(buildFullRouteScript({ includeTreasury: true, escapeRun: true }));
  expect(sim.state.stateId).toBe(END);
  return sim;
}

/** A place given as the wearer has it (right, up from the floor under him, -ahead), in the world. */
function world(sim: WalkSimulation, p: P): P {
  const w = sim.state.walker;
  const c = Math.cos(w.yaw), s = Math.sin(w.yaw);
  const right = p[0], forward = -p[2];
  return [w.x + c * right - s * forward, w.y + p[1], w.z - s * right - c * forward];
}

/** The left (other) hand of tracked hands, with the head's height over the floor under the walker. */
function hand(sim: WalkSimulation, p: P, headHeightM?: number): LiveHand {
  return { hand: 'other', at: world(sim, p), handKind: 'hand', ...(headHeightM === undefined ? {} : { headHeightM }) } as LiveHand;
}

const loc = (sim: WalkSimulation, id: Id) => sim.state.tools.inventory[id].location;

/** The things riding on the walker himself (not the torch standing in an iron holder). */
function riders(sim: WalkSimulation): Id[] {
  return (['prybar', 'disc', 'brush', 'key', 'torch'] as const).filter(
    (id) => loc(sim, id) === 'rides_at' && !(id === 'torch' && sim.state.tools.torchHolderId),
  );
}

/** How high over the floor under the walker the walk's own record has each riding thing, in metres. */
function recordedRideM(sim: WalkSimulation): number[] {
  return riders(sim).map((id) => sim.state.tools.positions[id][1] - sim.state.walker.y);
}

/** The key off the belt and back on it by the left hand, the head at `headM`: two hand actions, each at the belt for that head. */
function takeAndPutBackKey(sim: WalkSimulation, headM?: number): void {
  const beltM = rideHeightM(headM);
  expect(interactLive(sim, live, hand(sim, [-0.25, beltM + 0.05, -0.1], headM)).action).toBe('pickup');
  expect(loc(sim, 'key')).toBe('other_hand');
  expect(dropHeldLive(sim, colliders, live, hand(sim, [-0.25, beltM + 0.05, -0.1], headM)).action).toBe('holster');
  expect(loc(sim, 'key')).toBe('rides_at');
}

function idle(sim: WalkSimulation, ticks: number): void {
  for (let i = 0; i < ticks; i++) sim.stepOneTick();
}

describe('Ruling 538vw: the hand\'s head height goes to the tool system with each hand action', () => {
  it('head at 1.6 m: the record has the riding things at 0.9 m after a hand action, and 120 ticks later', () => {
    const sim = atEnd();
    expect(riders(sim).length).toBeGreaterThan(1);
    takeAndPutBackKey(sim, 1.6);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.9, 6);
    idle(sim, 120);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.9, 6);
  });

  it('a seated head at 1.2 m: the record has the riding things at 0.6 m after a hand action, and 120 ticks later', () => {
    const sim = atEnd();
    takeAndPutBackKey(sim, 1.2);
    expect(recordedRideM(sim).length).toBeGreaterThan(1);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.6, 6);
    idle(sim, 120);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.6, 6);
  });

  it('the head at 1.0 m: the record has the riding things at 0.45 m after a hand action, and 120 ticks later', () => {
    const sim = atEnd();
    takeAndPutBackKey(sim, 1.0);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.45, 6);
    idle(sim, 120);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.45, 6);
  });

  it('seated, then standing again: a hand action with the head back at 1.6 m brings the record back to 0.9 m', () => {
    const sim = atEnd();
    takeAndPutBackKey(sim, 1.2);
    idle(sim, 30);
    takeAndPutBackKey(sim, 1.6);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.9, 6);
  });

  it('no head given (the desktop, and every hand of the tests before job 494xq): the record stays at 0.9 m', () => {
    const sim = atEnd();
    takeAndPutBackKey(sim);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.9, 6);
    idle(sim, 120);
    for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.9, 6);
  });

  describe('the grab test does not come down twice once the record has come down', () => {
    it('seated head at 1.2 m, the record already at 0.6 m: a pinch at the middle of the belt 0.7 m up takes a thing; 0.2 m up takes none', () => {
      const sim = atEnd();
      takeAndPutBackKey(sim, 1.2);
      idle(sim, 30);
      const before = riders(sim);
      // 0.2 m up is 0.4 m under the belt at 0.6 m (out of the hand's 0.35 m), and 0.1 m from a place brought down twice (0.3 m).
      expect(interactLive(sim, live, hand(sim, [0.05, 0.2, 0.0], 1.2)).action).not.toBe('pickup');
      expect(riders(sim)).toEqual(before);
      // 0.7 m up is 0.1 m over the belt at 0.6 m, and 0.4 m from a place brought down twice.
      expect(interactLive(sim, live, hand(sim, [0.05, 0.7, 0.0], 1.2)).action).toBe('pickup');
      expect(riders(sim).length).toBe(before.length - 1);
    });

    it('the head at 1.0 m, the record already at 0.45 m: a pinch at the middle of the belt 0.45 m up takes a thing; 0.05 m up takes none', () => {
      const sim = atEnd();
      takeAndPutBackKey(sim, 1.0);
      idle(sim, 30);
      const before = riders(sim);
      // 0.05 m up is 0.4 m under the belt at 0.45 m, and 0.05 m from a place brought down twice (0.0 m).
      expect(interactLive(sim, live, hand(sim, [0.05, 0.05, 0.0], 1.0)).action).not.toBe('pickup');
      expect(riders(sim)).toEqual(before);
      expect(interactLive(sim, live, hand(sim, [0.05, 0.45, 0.0], 1.0)).action).toBe('pickup');
      expect(riders(sim).length).toBe(before.length - 1);
    });

    it('seated, then standing: with the record still at 0.6 m, at head 1.6 m a pinch 0.4 m up takes none; at the middle of the belt 0.9 m up it takes a thing', () => {
      const sim = atEnd();
      takeAndPutBackKey(sim, 1.2);
      idle(sim, 30);
      for (const m of recordedRideM(sim)) expect(m).toBeCloseTo(0.6, 6);
      const before = riders(sim);
      // 0.4 m up is 0.5 m under the belt of a standing wearer (0.9 m), and 0.2 m from where the record still has it (0.6 m).
      expect(interactLive(sim, live, hand(sim, [0.05, 0.4, 0.0], 1.6)).action).not.toBe('pickup');
      expect(riders(sim)).toEqual(before);
      expect(interactLive(sim, live, hand(sim, [0.05, 0.9, 0.0], 1.6)).action).toBe('pickup');
      expect(riders(sim).length).toBe(before.length - 1);
    });
  });
});
