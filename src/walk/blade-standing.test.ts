// A blade of the bridge reaches a walker who stands in its path, as it reaches one who walks into it.
//  - kit/02-SUBJECT.md line 292: "The blade bridge (area 5) | A blade, or a fall from the bridge | The near ledge, at
//    the start of the bridge: [0, -3.5, -55.0]".
//  - config/showcase.json, walk.note: the body's shape "is what a dart, a blade, a creature's strike or a falling
//    piece touches".
// Before: the blade was asked about only on a tick with a stride, so it swung through a walker who stood still.
// Run in node: no page, no headset and no emulator. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import layout from '../../world/layout.json';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { liveNumbers, stepLiveTicks } from './live-step';

const live = liveNumbers(config);
const still = { forward: 0, right: 0, turn: 0, run: false };
const area5 = (layout as any).areas.find((a: any) => a.id === '5');
const blade1 = area5.solids.find((s: any) => s.name === 'Bronze blade 1');
const waitPoint1 = area5.path[5].p as [number, number, number];
const CHAIN_LEN_M = 7.45; // src/scenes/colliders.ts, BLADE_CHAIN_LENGTH_M
const HIT_X_M = blade1.size[0] / 2 + config.walk.bodyWidthM / 2;
const tipX = (sim: WalkSimulation) => Math.sin(sim.state.mechanisms.bladeAnglesRad[0]) * CHAIN_LEN_M;

/** A walk with the bridge in place and the walker on the near ledge, stepped until blade 1 is far out to one side. */
function bridgeInPlace(): { sim: WalkSimulation; colliders: ReturnType<typeof buildLayoutColliders> } {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const w = sim.state.walker;
  w.x = 0; w.y = -3.5; w.z = -55.0; w.eyeY = w.y + config.walk.eyeHeightM;
  sim.state.mechanisms.bridgeChainPulled = true;
  sim.state.mechanisms.bridgeSwingProgress = 1;
  const colliders = buildLayoutColliders();
  for (let i = 0; i < 600 && Math.abs(tipX(sim)) < 1.44; i++) stepLiveTicks(sim, colliders, live, still, 1);
  expect(Math.abs(tipX(sim))).toBeGreaterThanOrEqual(1.44); // 0.82 of the 1.75 m swing, as 2.6 m was of 3.16 m (Ruling 538qd)
  expect(sim.state.danger.setBackCount).toBe(0);
  return { sim, colliders };
}
function standAt(sim: WalkSimulation, z: number): void {
  const w = sim.state.walker;
  w.x = 0; w.z = z;
}

describe('a blade of the bridge and a walker who stands still (kit/02-SUBJECT.md line 292)', () => {
  it('standing in blade 1\'s line: set back to [0, -3.5, -55.0] when the blade comes, with no step taken', () => {
    const { sim, colliders } = bridgeInPlace();
    standAt(sim, blade1.centre[2]);
    let ticks = 0;
    while (ticks < 300 && sim.state.danger.setBackCount === 0) {
      // until the blade is within reach of the body, the walker stands where he stood
      expect([sim.state.walker.x, sim.state.walker.z]).toEqual([0, blade1.centre[2]]);
      const before = Math.abs(tipX(sim));
      stepLiveTicks(sim, colliders, live, still, 1);
      ticks += 1;
      if (sim.state.danger.setBackCount === 0) expect(before).toBeGreaterThan(HIT_X_M);
      else expect(before).toBeLessThanOrEqual(HIT_X_M);
    }
    expect(ticks).toBeLessThan(300); // a swing out and back is under 5 s
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');
    expect([sim.state.walker.x, sim.state.walker.y, sim.state.walker.z]).toEqual([0, -3.5, -55.0]);
    // what stays: the bridge in place, the chain pulled
    expect(sim.state.mechanisms.bridgeSwingProgress).toBe(1);
    expect(sim.state.mechanisms.bridgeChainPulled).toBe(true);
    // back on the ledge the blades go on swinging and reach nothing
    for (let i = 0; i < 600; i++) stepLiveTicks(sim, colliders, live, still, 1);
    expect(sim.state.danger.setBackCount).toBe(1);
  });

  it('standing at the layout\'s waiting point, 0.4 m before blade 1: never reached', () => {
    const { sim, colliders } = bridgeInPlace();
    expect(waitPoint1[2] - blade1.centre[2]).toBeCloseTo(0.4, 9);
    standAt(sim, waitPoint1[2]);
    for (let i = 0; i < 1200; i++) stepLiveTicks(sim, colliders, live, still, 1);
    expect(sim.state.danger.setBackCount).toBe(0);
    expect([sim.state.walker.x, sim.state.walker.z]).toEqual([0, waitPoint1[2]]);
  });

  it('standing between two blades, and on either ledge: never reached', () => {
    for (const z of [-58.15, -55.0, -64.0]) {
      const { sim, colliders } = bridgeInPlace();
      standAt(sim, z);
      for (let i = 0; i < 1200; i++) stepLiveTicks(sim, colliders, live, still, 1);
      expect(sim.state.danger.setBackCount).toBe(0);
    }
  });

  it('in the escape no blade strikes a walker who stands (kit/02-SUBJECT.md line 325)', () => {
    for (const escape of [false, true]) {
      const { sim, colliders } = bridgeInPlace();
      // on the ledge until the blade is over the middle of the span
      for (let i = 0; i < 300 && Math.abs(tipX(sim)) > HIT_X_M; i++) stepLiveTicks(sim, colliders, live, still, 1);
      expect(Math.abs(tipX(sim))).toBeLessThanOrEqual(HIT_X_M);
      sim.state.mechanisms.escapeActive = escape;
      standAt(sim, blade1.centre[2]);
      stepLiveTicks(sim, colliders, live, still, 1);
      if (escape) expect(sim.state.danger.lastSetBack?.id ?? 'none').not.toBe('sb_bridge_blade');
      else expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_blade');
    }
  });
});
