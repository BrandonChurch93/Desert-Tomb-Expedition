// Whole-walk row G6 (lead Ruling 538mh, Dec 21, 2026): a thing left inside when the tomb front falls.
//  - config/showcase.json `messages.note`: "A thing that cannot be reached (down the shaft under the blade bridge,
//    behind a shut door or a dropped slab, under the sand of the escape) is back at returnsTo after returnSeconds,
//    with no message, so nobody is stuck. ... the places named are the known ones, not the whole rule."
//  - world/layout.json, area 9: "Heap of boulders where the door was (about 20 blocks)", centre [0, 0.05, 1.65],
//    size [6.0, 2.5, 2.7]: "The front falls in and seals the doorway as the walker gets out."
// The probe that found it: the mask let go in the doorway at z 1.45, the front fell, and the mask stayed on the
// ground under the boulders for good.
// The escape is seeded by the test (mask in the hand, escape on, the walker in the doorway). The letting go is the
// desktop's own (`dropHeldLive` with no hand) or a headset hand's, and the walking is the live step.
// Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import layout from '../../world/layout.json';
import { buildLayoutColliders, floorHeightAt, type BoxCollider } from '../scenes/colliders';
import { ESCAPE_DOORWAY_HEAP } from '../world/escape/spec';
import { TOMB_FRONT_HEAP_SOLID_FROM, WalkSimulation, thingIsBehindFallenFront } from './simulation';
import { dropHeldLive, liveNumbers, stepLiveTicks } from './live-step';
import type { ToolId } from '../hands/tools';

const live = liveNumbers(config);
const HZ = config.clock.tickHz;
const RETURN_TICKS = config.messages.returnSeconds * HZ;
const STILL = { forward: 0, right: 0, turn: 0, run: false };
const f3 = (v: number): string => v.toFixed(3);
const say = (line: string): void => console.log(`HEAPREACH ${line}`);

/** The layout's solids with the tomb door open and the heap as the page has it (on from 0.85 of the fall). */
function syncedColliders(sim: WalkSimulation, colliders: BoxCollider[]): BoxCollider[] {
  const m = sim.state.mechanisms;
  for (const c of colliders) {
    if (c.escapeOnly) {
      c.active = /^Heap of boulders where the door was/i.test(c.name)
        ? m.escapeActive && m.escapeTombFrontCollapseProgress >= 0.85
        : m.escapeActive;
    } else if (c.areaId === '2' && (/^Door slab with the socket ring/i.test(c.name) || /^Socket ring on the door slab/i.test(c.name))) {
      c.active = false; // the door is open: the walker came out through it
    }
  }
  return colliders;
}

interface Walk { sim: WalkSimulation; colliders: BoxCollider[] }
/** A walker in the escape, in the doorway, facing out (yaw π looks to +z) or in (yaw 0). */
function inTheDoorway(z: number, yaw: number): Walk {
  const sim = new WalkSimulation(config.seed, HZ);
  const s = sim.state;
  const y = floorHeightAt(0, z);
  Object.assign(s.walker, { x: 0, y, z, eyeY: y + config.walk.eyeHeightM, yaw, pitch: 0 });
  s.areaId = '2';
  s.stateId = 'escape_ramp_run';
  s.mechanisms.escapeActive = true;
  s.mechanisms.maskLifted = true;
  s.mechanisms.tombDoorOpenProgress = 1;
  s.mechanisms.escapeFurthestRoom = 'ramp';
  return { sim, colliders: buildLayoutColliders() as BoxCollider[] };
}
function hold(k: Walk, id: ToolId, where: 'main_hand' | 'other_hand' = 'main_hand'): void {
  const t = k.sim.state.tools.inventory[id];
  t.location = where; t.everPickedUp = true; t.lastHand = where === 'main_hand' ? 'main' : 'other';
}
function tick(k: Walk, input = STILL, ticks = 1): void {
  for (let i = 0; i < ticks; i++) stepLiveTicks(k.sim, syncedColliders(k.sim, k.colliders), live, input, 1);
}
/** Walks out along z by the live step, the look held to +z. */
function walkOutTo(k: Walk, z: number): void {
  const w = k.sim.state.walker;
  for (let i = 0; i < 1200 && w.z < z; i++) tick(k, { forward: 1, right: 0, turn: 0, run: false, yawDelta: Math.PI - w.yaw } as any);
  if (w.z < z) throw new Error(`walk out to z ${z} stalled at (${f3(w.x)}, ${f3(w.z)})`);
}
const wordsFor = (k: Walk, id: string) => k.sim.state.tools.activeMessages.filter((w) => w.thing === id);

describe('the heap of boulders where the door was (world/layout.json, area 9)', () => {
  it('is where the layout gives it, and is solid from the same part of the fall as the page has it', () => {
    const area = (layout as any).areas.find((a: any) => a.id === '9');
    const heap = area.solids.find((s: any) => /^Heap of boulders where the door was/.test(s.name));
    expect(heap.centre).toEqual([0.0, 0.05, 1.65]);
    expect(heap.size).toEqual([6.0, 2.5, 2.7]);
    expect([...ESCAPE_DOORWAY_HEAP.centre]).toEqual(heap.centre);
    expect([...ESCAPE_DOORWAY_HEAP.size]).toEqual(heap.size);
    expect(TOMB_FRONT_HEAP_SOLID_FROM).toBe(0.85);
  });

  it('a thing under the heap or in the tomb behind it is out of reach; beside it or out in the court it is not', () => {
    const on = (x: number, z: number, walkerZ = 9, progress = 1, escape = true): boolean =>
      thingIsBehindFallenFront(escape, progress, x, z, walkerZ);
    expect(on(0, 1.45)).toBe(true); // the probe's place, in the doorway
    expect(on(0, 2.2)).toBe(true);
    expect(on(2.9, 0.35)).toBe(true);
    expect(on(0, 0.29)).toBe(true); // behind the heap
    expect(on(0, -6)).toBe(true); // down the ramp
    expect(on(0, 3.05)).toBe(false); // on the court side of the heap
    expect(on(3.2, 2.0)).toBe(false); // beside the heap, on the court
    expect(on(2.2, 6.5)).toBe(false);
    expect(on(0, 1.45, 9, 0.84)).toBe(false); // the front still falling: the heap not yet solid
    expect(on(0, 1.45, 9, 1, false)).toBe(false); // no escape, no heap
    expect(on(0, 1.45, 2.0)).toBe(false); // a walker not yet clear of the doorway is with the thing
  });
});

describe('a thing let go in the doorway, and the front falls (row G6)', () => {
  it('the mask let go on the desktop at z 1.45: on the ground while the way is open, out of reach as the heap goes solid, and back in the hand after messages.returnSeconds with no words', () => {
    const k = inTheDoorway(1.45, Math.PI);
    const s = k.sim.state;
    const mask = s.tools.inventory.mask;
    hold(k, 'mask');
    tick(k, STILL, 2);
    const r = dropHeldLive(k.sim, syncedColliders(k.sim, k.colliders), live);
    expect(r.action).toBe('drop');
    expect(mask.location).toBe('ground');
    const [mx, , mz] = s.tools.positions.mask;
    expect(mx).toBeCloseTo(0, 6);
    expect(mz).toBeCloseTo(2.2, 6); // 0.75 m ahead, under where the heap will lie (z 0.3 to 3.0)
    // He walks out. Until the heap is solid the mask lies there and can be gone back for.
    let solidAtZ = NaN;
    for (let i = 0; i < 1200 && s.walker.z < 9.0; i++) {
      tick(k, { forward: 1, right: 0, turn: 0, run: false, yawDelta: Math.PI - s.walker.yaw } as any);
      if (s.mechanisms.escapeTombFrontCollapseProgress < TOMB_FRONT_HEAP_SOLID_FROM) expect(mask.location).toBe('ground');
      else if (Number.isNaN(solidAtZ)) { solidAtZ = s.walker.z; expect(mask.location).toBe('unreachable'); }
    }
    expect(s.walker.z).toBeGreaterThanOrEqual(9.0);
    expect(s.mechanisms.escapeTombFrontCollapseProgress).toBe(1);
    expect(k.colliders.find((c) => /^Heap of boulders where the door was/i.test(c.name))!.active).toBe(true);
    expect(mask.location === 'unreachable' || mask.location === 'main_hand').toBe(true);
    expect(solidAtZ).toBeGreaterThan(3.2 + 5.0 * 0.85 - 0.05);
    expect(solidAtZ).toBeLessThan(3.2 + 5.0 * 0.85 + 0.2);
    // It comes back to the hand that held it, with no words, messages.returnSeconds after the heap went solid.
    let words = 0;
    let back = -1;
    for (let t = 1; t <= RETURN_TICKS + 4 && back < 0; t++) {
      tick(k);
      words += wordsFor(k, 'mask').length;
      if (mask.location === 'main_hand') back = t;
    }
    say(`mask let go at z ${f3(mz)}; heap solid with the walker at z ${f3(solidAtZ)}; back in the hand ${back} ticks after he stopped at z ${f3(s.walker.z)} (returnSeconds ${config.messages.returnSeconds} s = ${RETURN_TICKS} ticks)`);
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(RETURN_TICKS + 1);
    expect(words).toBe(0);
    expect(mask.location).toBe('main_hand');
  });

  it('a pry bar let go inward from the doorway lies in the tomb behind the heap and comes back to its riding place', () => {
    const k = inTheDoorway(0.9, 0);
    const s = k.sim.state;
    const bar = s.tools.inventory.prybar;
    hold(k, 'prybar');
    tick(k, STILL, 2);
    expect(dropHeldLive(k.sim, syncedColliders(k.sim, k.colliders), live).action).toBe('drop');
    expect(s.tools.positions.prybar[2]).toBeCloseTo(0.15, 6);
    walkOutTo(k, 9.0);
    let back = -1;
    let words = 0;
    for (let t = 1; t <= RETURN_TICKS + 4 && back < 0; t++) {
      tick(k);
      words += wordsFor(k, 'prybar').length;
      if (bar.location === 'rides_at') back = t;
    }
    say(`pry bar behind the heap at z ${f3(0.15)}: rides again ${back} ticks after he stopped`);
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(RETURN_TICKS + 1);
    expect(words).toBe(0);
  });

  it('a headset hand that lets the mask go in the doorway gets it back the same way', () => {
    const k = inTheDoorway(1.45, Math.PI);
    const s = k.sim.state;
    const mask = s.tools.inventory.mask;
    hold(k, 'mask', 'other_hand');
    tick(k, STILL, 2);
    const r = dropHeldLive(k.sim, syncedColliders(k.sim, k.colliders), live, { hand: 'other', at: [0.3, s.walker.y + 0.4, 1.75] } as any);
    expect(r.action).toBe('drop');
    expect(mask.location).toBe('ground');
    walkOutTo(k, 9.0);
    let back = -1;
    for (let t = 1; t <= RETURN_TICKS + 4 && back < 0; t++) {
      tick(k);
      if (mask.location === 'other_hand' || mask.location === 'main_hand') back = t;
    }
    expect(back).toBeGreaterThan(0);
    expect(back).toBeLessThanOrEqual(RETURN_TICKS + 1);
    expect(mask.location).toBe('other_hand');
  });

  it('a thing let go out in the court, clear of the heap, stays where it lies when the front falls', () => {
    const k = inTheDoorway(1.45, Math.PI);
    const s = k.sim.state;
    const mask = s.tools.inventory.mask;
    hold(k, 'mask');
    walkOutTo(k, 3.6);
    expect(dropHeldLive(k.sim, syncedColliders(k.sim, k.colliders), live).action).toBe('drop');
    const mz = s.tools.positions.mask[2];
    expect(mz).toBeGreaterThan(3.0);
    walkOutTo(k, 9.0);
    tick(k, STILL, RETURN_TICKS + 4);
    expect(s.mechanisms.escapeTombFrontCollapseProgress).toBe(1);
    expect(mask.location).toBe('ground');
    expect(s.tools.positions.mask[2]).toBeCloseTo(mz, 6);
  });
});
