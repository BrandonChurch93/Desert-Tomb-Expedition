// A session's pry-bar strike: the rules of what counts, in node, with the touch given by the test.
// No page, no headset, no emulator and no mesh. Nothing here is a headset's number.
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import { SESSION_HIT_RECOVER_S, SessionEncounter } from './sessionEncounter';

const HZ = config.clock.tickHz;
// 0.1 m in one tick: 6 m/s at 60 Hz
const far: [number, number, number] = [0.2, 1.2, -0.3];
const near: [number, number, number] = [0.2, 1.2, -0.4];

function fight(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  const s = sim.state;
  s.areaId = '7';
  s.walker.x = 0; s.walker.y = -3.5; s.walker.z = -95.0;
  sim.stepOneTick();
  s.tools.inventory.prybar.location = 'main_hand';
  return sim;
}

describe('a session strike with the pry bar', () => {
  it('counts a touch that begins while the hand moves fast, once', () => {
    const sim = fight(); const e = new SessionEncounter();
    expect(sim.state.mechanisms.scorpionEmerged).toBe(true);
    expect(e.step(sim, far, 1, () => false)).toBeNull();
    sim.stepOneTick();
    expect(e.step(sim, near, 1, () => true)).toBe('hit');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
    sim.stepOneTick();
    expect(e.step(sim, far, 1, () => true)).toBeNull(); // still touching: held, not begun
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
  });

  it('counts nothing for a first sample, a slow hand, a missing mesh or a hand with no bar', () => {
    const sim = fight(); const e = new SessionEncounter();
    expect(e.step(sim, near, 1, () => true)).toBeNull();
    e.reset(); e.step(sim, far, 1, () => false);
    expect(e.step(sim, [0.2, 1.2, -0.31], 1, () => true)).toBeNull(); // 0.01 m in a tick: 0.6 m/s
    e.reset(); e.step(sim, far, 1, () => null);
    expect(e.step(sim, near, 1, () => true)).toBeNull();
    e.reset(); e.step(sim, far, 1, () => false);
    expect(e.step(sim, null, 1, () => true)).toBeNull();
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
  });

  it('counts no second hit inside the recoil, and the next one after it', () => {
    const sim = fight(); const e = new SessionEncounter();
    e.step(sim, far, 1, () => false);
    expect(e.step(sim, near, 1, () => true)).toBe('hit');
    sim.stepOneTick(); e.step(sim, far, 1, () => false);
    sim.stepOneTick();
    expect(e.step(sim, near, 1, () => true)).toBeNull();
    for (let i = 0; i < Math.round(SESSION_HIT_RECOVER_S * HZ); i++) sim.stepOneTick();
    e.step(sim, far, 1, () => false);
    expect(e.step(sim, near, 1, () => true)).toBe('hit');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(2);
  });

  it('fells the creature after the hits the seed asks for, by the same action as the press', () => {
    const sim = fight(); const e = new SessionEncounter();
    const m = sim.state.mechanisms;
    let last: string | null = null;
    for (let n = 0; n < 6; n++) {
      e.step(sim, far, 1, () => false);
      last = e.step(sim, near, 1, () => true);
      if (m.scorpionDefeated) break;
      for (let i = 0; i < 40; i++) sim.stepOneTick();
    }
    expect(last).toBe('defeated');
    expect(m.scorpionHitsTaken).toBe(m.scorpionHitsRequired);
    expect(sim.state.stateId).toBe('gallery_scorpion_defeated');
    e.step(sim, far, 1, () => false);
    expect(e.step(sim, near, 1, () => true)).toBeNull();
  });

  it('Order 254: counts a fast point-blank swing even when the bar already overlaps the scorpion, while rejecting slow resting overlap', () => {
    const sim = fight(); const e = new SessionEncounter();
    // Initial sample already touching (e.g. player stepped right into the claws/body) -> first sample never counts
    expect(e.step(sim, far, 1, () => true)).toBeNull();
    sim.stepOneTick();
    // Slow resting overlap (0.6 m/s) -> 0 hits
    expect(e.step(sim, [0.2, 1.2, -0.31], 1, () => true)).toBeNull();
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(0);
    sim.stepOneTick();
    // Fast point-blank swing while still touching (6 m/s) -> counts!
    expect(e.step(sim, [0.2, 1.2, -0.41], 1, () => true)).toBe('hit');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
    // Inside recoil window -> still rejected
    sim.stepOneTick();
    expect(e.step(sim, [0.2, 1.2, -0.31], 1, () => true)).toBeNull();
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(1);
    // After recoil finishes, another fast point-blank swing counts
    for (let i = 0; i < Math.round(SESSION_HIT_RECOVER_S * HZ); i++) sim.stepOneTick();
    expect(e.step(sim, [0.2, 1.2, -0.41], 1, () => true)).toBe('hit');
    expect(sim.state.mechanisms.scorpionHitsTaken).toBe(2);
  });
});
