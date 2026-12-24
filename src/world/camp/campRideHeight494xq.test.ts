// Job 494xq, ruling 538uw: the things carried on the walker ride at a height taken from the head. With the head
// at 1.6 m (or higher) they ride at 0.9 m, never above. Below that the riding place comes down 0.75 m for each
// metre the head comes down, and never under 0.3 m: head 1.2 m -> 0.6 m; head 0.9 m -> 0.375 m.
// The row that failed live (Escape's row 11, head at 0.9 m): a pinch in the air 0.7 m up and 0.35 m ahead took
// the key off the belt, because the belt stood at a fixed 0.9 m, 0.2 m over that hand and level with the head.
// Here: the live step's own press and let-go, a hand given with the head's height (`LiveHand.headHeightM`).
// Node: no page, no headset. The walk is brought to its end from a cold start by the walk's own route script.
import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, type BoxCollider } from '../../scenes/colliders';
import { WalkSimulation, buildFullRouteScript } from '../../walk/simulation';
import * as liveStep from '../../walk/live-step';
import { dropHeldLive, interactLive, liveNumbers, type LiveHand } from '../../walk/live-step';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const END = 'escape_canyon_mouth';
type P = [number, number, number];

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

const loc = (sim: WalkSimulation, id: 'key' | 'prybar' | 'mask' | 'torch' | 'disc' | 'brush') => sim.state.tools.inventory[id].location;

/** One pinch of the empty left hand at `p`, the head at `headM`: what the press did, and where the key then is. */
function pinch(p: P, headM?: number): { action: string; key: string } {
  const sim = atEnd();
  expect(loc(sim, 'key')).toBe('rides_at');
  expect(loc(sim, 'mask')).toBe('main_hand');
  const r = interactLive(sim, live, hand(sim, p, headM));
  return { action: r.action, key: loc(sim, 'key') };
}

/** The key taken into the left hand (seeded at the belt's own place for that head), then that hand opened at `p`. */
function letGo(p: P, headM?: number): { action: string; key: string } {
  const sim = atEnd();
  sim.state.tools.inventory.key.location = 'other_hand'; // SEEDED: the key in the left hand
  const colliders = buildLayoutColliders() as BoxCollider[];
  const r = dropHeldLive(sim, colliders, live, hand(sim, p, headM));
  return { action: r.action, key: loc(sim, 'key') };
}

describe('Job 494xq, ruling 538uw: the riding height is taken from the head', () => {
  it('the scale: 0.9 m at head 1.6 m and never above; 0.75 m down for each metre the head comes down; never under 0.3 m', () => {
    const rideHeightM = (liveStep as unknown as { rideHeightM?: (h?: number) => number }).rideHeightM;
    expect(typeof rideHeightM).toBe('function');
    expect(rideHeightM!(1.6)).toBeCloseTo(0.9, 9);
    expect(rideHeightM!(1.65)).toBeCloseTo(0.9, 9);
    expect(rideHeightM!(2.0)).toBeCloseTo(0.9, 9);
    expect(rideHeightM!(1.4)).toBeCloseTo(0.75, 9);
    expect(rideHeightM!(1.2)).toBeCloseTo(0.6, 9);
    expect(rideHeightM!(1.0)).toBeCloseTo(0.45, 9);
    expect(rideHeightM!(0.9)).toBeCloseTo(0.375, 9);
    expect(rideHeightM!(0.8)).toBeCloseTo(0.3, 9);
    expect(rideHeightM!(0.2)).toBeCloseTo(0.3, 9);
    expect(rideHeightM!()).toBeCloseTo(0.9, 9);       // no head given (the desktop): as before
    expect(rideHeightM!(Number.NaN)).toBeCloseTo(0.9, 9);
  });

  describe('head at 1.6 m: as it was', () => {
    it('a pinch in the air (1.4 m up, 0.35 m ahead) takes nothing', () => {
      expect(pinch([-0.25, 1.4, -0.35], 1.6)).toEqual({ action: 'none', key: 'rides_at' });
    });
    it('a pinch at the belt (1.0 m up, 0.1 m ahead) takes the key', () => {
      expect(pinch([-0.25, 1.0, -0.1], 1.6)).toEqual({ action: 'pickup', key: 'other_hand' });
    });
    it('a hand opened at the belt (1.0 m up) puts the key back; opened in the air (1.4 m up) drops it', () => {
      expect(letGo([-0.25, 1.0, -0.1], 1.6)).toEqual({ action: 'holster', key: 'rides_at' });
      expect(letGo([-0.25, 1.4, -0.35], 1.6).key).toBe('ground');
    });
  });

  describe('head at 1.2 m: the things ride at 0.6 m', () => {
    it('a pinch in the air 0.2 m under the head (1.0 m up, 0.35 m ahead) takes nothing', () => {
      expect(pinch([-0.25, 1.0, -0.35], 1.2)).toEqual({ action: 'none', key: 'rides_at' });
    });
    it('a pinch at the belt (0.6 m up, 0.1 m ahead) takes the key', () => {
      expect(pinch([-0.25, 0.6, -0.1], 1.2)).toEqual({ action: 'pickup', key: 'other_hand' });
    });
    it('a hand opened at the belt (0.5 m up) puts the key back; opened 0.2 m under the head (1.0 m up, 0.35 m ahead) drops it', () => {
      expect(letGo([-0.25, 0.5, -0.1], 1.2)).toEqual({ action: 'holster', key: 'rides_at' });
      expect(letGo([-0.25, 1.0, -0.35], 1.2).key).toBe('ground');
    });
  });

  describe('head at 0.9 m: the things ride at 0.375 m', () => {
    it('THE FAIL ROW: a pinch in the air 0.7 m up and 0.35 m ahead does not take the key', () => {
      expect(pinch([-0.25, 0.7, -0.35], 0.9)).toEqual({ action: 'none', key: 'rides_at' });
    });
    it('a pinch 0.1 m over the head (1.0 m up, 0.1 m ahead: where the belt is for a standing wearer) takes nothing', () => {
      expect(pinch([-0.25, 1.0, -0.1], 0.9)).toEqual({ action: 'none', key: 'rides_at' });
    });
    it('a pinch at the bent wearer\'s own waist (0.45 m up, 0.1 m ahead) takes the key', () => {
      expect(pinch([-0.25, 0.45, -0.1], 0.9)).toEqual({ action: 'pickup', key: 'other_hand' });
    });
    it('a hand opened at his waist (0.45 m up) puts the key back; opened at 1.0 m up drops it', () => {
      expect(letGo([-0.25, 0.45, -0.1], 0.9)).toEqual({ action: 'holster', key: 'rides_at' });
      expect(letGo([-0.25, 1.0, -0.1], 0.9).key).toBe('ground');
    });
  });

  it('no head given (a hand as every test before this job gives it): the belt answers at 0.9 m, as before', () => {
    expect(pinch([-0.25, 1.0, -0.1])).toEqual({ action: 'pickup', key: 'other_hand' });
    expect(pinch([-0.25, 0.45, -0.1])).toEqual({ action: 'none', key: 'rides_at' });
  });

  it('the things at the middle of the belt come down with it: at head 0.9 m a pinch at the middle, 0.4 m up, takes one; at 0.9 m up none', () => {
    const riders = (sim: WalkSimulation) => (['prybar', 'disc', 'brush', 'key', 'torch'] as const).filter((id) => loc(sim, id) === 'rides_at');
    const low = atEnd();
    const before = riders(low);
    expect(before.length).toBeGreaterThan(1); // more than the key rides at the end
    const r = interactLive(low, live, hand(low, [0.05, 0.4, 0.0], 0.9));
    expect(r.action).toBe('pickup');
    expect(riders(low).length).toBe(before.length - 1);
    const high = atEnd();
    expect(interactLive(high, live, hand(high, [0.05, 0.9, 0.0], 0.9)).action).toBe('none');
    expect(riders(high)).toEqual(before);
  });
});
