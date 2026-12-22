// Ruling 538og item 3: a thing let go by a headset hand above a low solid never comes to rest inside that solid.
// The three loose rocks 3, 6 and 7 at the canyon mouth (world/layout.json, Area 2) are the cases. Unseeded: the
// walker starts at the camp's start state and is moved only by the live step and the presses; the hand's let-go is
// the page's own call (`dropHeldLive` with the hand's place).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WalkSimulation } from './simulation';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks, type LiveNumbers } from './live-step';
import { buildLayoutColliders, floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../scenes/colliders';
import { FRONT_LOOSE_ROCKS } from '../world/front/spec';

const showcaseConfig = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const NUMS = liveNumbers(showcaseConfig);

function start() {
  return { sim: new WalkSimulation(showcaseConfig.seed, NUMS.tickHz), colliders: buildLayoutColliders() };
}
type W = ReturnType<typeof start>;

/** The page's own collider switch for the tomb door slab and the escape-only solids (src/scenes/blockoutCore.ts). */
function sync(w: W): void {
  const m = w.sim.state.mechanisms;
  for (const c of w.colliders as BoxCollider[]) {
    if (c.escapeOnly) c.active = m.escapeActive;
    else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = m.tombDoorOpenProgress < 0.85;
    }
  }
}

/** Mouse look toward the point and the forward key, a tick at a time; held up by a thing, the side keys, then on. */
function walkTo(w: W, nums: LiveNumbers, tx: number, tz: number, run = true, maxSeconds = 200): boolean {
  const s = w.sim.state;
  let best = Infinity, bestTick = s.tick, sidesteps = 0;
  for (let i = 0; i < maxSeconds * nums.tickHz; i++) {
    const dx = tx - s.walker.x, dz = tz - s.walker.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    stepLiveTicks(w.sim, w.colliders, nums, { forward: 1, right: 0, turn: 0, run, yawDelta: Math.atan2(-dx, -dz) - s.walker.yaw }, 1);
    sync(w);
    if (d < best - 0.004) { best = d; bestTick = s.tick; }
    if (s.tick - bestTick > 0.5 * nums.tickHz) {
      if (sidesteps >= 8) return false;
      const side = sidesteps % 2 === 0 ? 1 : -1;
      const ticks = Math.round((0.7 + 0.5 * Math.floor(sidesteps / 2)) * nums.tickHz);
      for (let k = 0; k < ticks; k++) {
        stepLiveTicks(w.sim, w.colliders, nums, { forward: 0.25, right: side, turn: 0, run: false }, 1);
        sync(w);
      }
      sidesteps += 1; best = Infinity; bestTick = s.tick;
    }
  }
  return false;
}

const press = (w: W) => { const r = interactLive(w.sim, NUMS); sync(w); return r.action; };
const CRATE: readonly [number, number] = [22.987, 54.946];
const MOUTH: readonly [number, number] = [4.589, 28.553];
type Held = 'torch' | 'prybar' | 'disc';

/** From the camp's start: the three things taken from the crate, then on foot to the place beside the rock. */
function walkerBeside(stand: readonly [number, number]): W {
  const w = start();
  expect(walkTo(w, NUMS, CRATE[0], CRATE[1])).toBe(true);
  expect([press(w), press(w), press(w)]).toEqual(['pickup', 'pickup', 'pickup']);
  for (const [x, z] of [MOUTH, [0, 22], [0, 13.2], stand] as const) expect(walkTo(w, NUMS, x, z)).toBe(true);
  return w;
}

/** True when the point is inside a solid that stops the walker (his own collision test, a body 1 mm wide, at that height). */
const inAnySolid = (w: W, at: readonly number[]): boolean =>
  resolveHorizontalCollision(at[0], at[1] - 0.15, at[2], 0.001, 0.15, w.colliders).collidedWith.length > 0;

// the walker stands beside the rock on open ground; the hand is 0.5 m from his middle, over the rock, 0.3 m above its top
const HAND_CASES: readonly { rock: number; stand: readonly [number, number]; hand: readonly [number, number] }[] = [
  { rock: 3, stand: [1.95, 8.6], hand: [2.45, 8.6] },
  { rock: 6, stand: [-0.1, 11.2], hand: [-0.6, 11.2] },
  { rock: 7, stand: [0.3, 10.8], hand: [0.8, 10.8] },
];

describe('a headset hand lets a thing go above a low solid (Ruling 538og item 3)', () => {
  for (const c of HAND_CASES) {
    it(`loose rock ${c.rock} at the canyon mouth: the thing rests on the floor at the walker's side of the rock, not inside it`, () => {
      const rock = FRONT_LOOSE_ROCKS.find((r) => r.index === c.rock)!;
      const w = walkerBeside(c.stand);
      const s = w.sim.state;
      const top = rock.centre[1] + rock.size[1] / 2;
      const hx = s.walker.x + (c.hand[0] - c.stand[0]), hz = s.walker.z + (c.hand[1] - c.stand[1]);
      // the hand is over the rock as it is drawn, and above it
      expect(Math.abs(hx - rock.centre[0])).toBeLessThan(rock.size[0] / 2);
      expect(Math.abs(hz - rock.centre[2])).toBeLessThan(rock.size[2] / 2);
      const r = dropHeldLive(w.sim, w.colliders, NUMS, { hand: 'main', at: [hx, top + 0.3, hz] });
      expect(r.action).toBe('drop');
      const held = /^Dropped (torch|prybar|disc)/.exec(r.detail)![1] as Held;
      expect(s.tools.inventory[held].location).toBe('ground');
      const at = s.tools.positions[held];
      const insideRock =
        Math.abs(at[0] - rock.centre[0]) < rock.size[0] / 2 && Math.abs(at[2] - rock.centre[2]) < rock.size[2] / 2 &&
        at[1] < top && at[1] > rock.centre[1] - rock.size[1] / 2;
      expect(insideRock).toBe(false);
      expect(inAnySolid(w, at)).toBe(false);
      // on the floor, between the walker and the hand, nearer the walker than the hand was
      expect(at[1]).toBeCloseTo(floorHeightAt(at[0], at[2]) + 0.08, 6);
      const fromWalker = Math.hypot(at[0] - s.walker.x, at[2] - s.walker.z);
      expect(fromWalker).toBeLessThan(Math.hypot(hx - s.walker.x, hz - s.walker.z));
      // 0.1 m short of the rock (to the centimetre of the search)
      const gap = Math.max(Math.abs(at[0] - rock.centre[0]) - rock.size[0] / 2, Math.abs(at[2] - rock.centre[2]) - rock.size[2] / 2);
      expect(gap).toBeGreaterThan(0.09);
      expect(gap).toBeLessThan(0.125);
    });
  }

  it('open floor under the hand: the thing lies under the hand, as before', () => {
    const w = walkerBeside([0, 13.2]);
    const s = w.sim.state;
    const hx = s.walker.x + 0.5, hz = s.walker.z;
    const handY = floorHeightAt(hx, hz) + 0.9;
    expect(inAnySolid(w, [hx, floorHeightAt(hx, hz) + 0.08, hz])).toBe(false);
    const r = dropHeldLive(w.sim, w.colliders, NUMS, { hand: 'main', at: [hx, handY, hz] });
    expect(r.action).toBe('drop');
    const held = /^Dropped (torch|prybar|disc)/.exec(r.detail)![1] as Held;
    const at = s.tools.positions[held];
    expect(at[0]).toBeCloseTo(hx, 9);
    expect(at[2]).toBeCloseTo(hz, 9);
    expect(at[1]).toBeCloseTo(floorHeightAt(hx, hz) + 0.08, 9);
  });

  it('a hand inside the rock at the hand\'s own height is still out of reach, as before', () => {
    const rock = FRONT_LOOSE_ROCKS.find((r) => r.index === 3)!;
    const w = walkerBeside([1.95, 8.6]);
    const s = w.sim.state;
    const hx = s.walker.x + 0.75, hz = s.walker.z;
    const r = dropHeldLive(w.sim, w.colliders, NUMS, { hand: 'main', at: [hx, rock.centre[1], hz] });
    expect(r.action).toBe('drop_unreachable');
  });
});
