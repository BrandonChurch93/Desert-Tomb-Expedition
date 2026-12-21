import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { areaIdAtPosition, BRIDGE_SHAFT, floorHeightAt, type BoxCollider } from '../scenes/colliders';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { WalkSimulation } from './simulation';

const n = liveNumbers(config);
const idle: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };
function at(x = 0, z = -94) {
  const sim = new WalkSimulation(config.seed, n.tickHz);
  const y = floorHeightAt(x, z);
  Object.assign(sim.state.walker, { x, y, z, eyeY: y + n.eyeHeightM, yaw: 0, pitch: 0 });
  sim.state.areaId = areaIdAtPosition(x, z);
  return sim;
}

describe('resolved live movement', () => {
  it('records each outward gallery milestone once without replacing the physical room', () => {
    const sim = at(0, -104.8), s = sim.state;
    s.mechanisms.escapeActive = true;
    s.stateId = 'escape_burial_start';
    const go = (forward: number, count: number, right = 0) =>
      stepLiveTicks(sim, [], n, { ...idle, forward, right }, count);
    const events = (id: string) => s.events.filter(e => e.type === 'state' && e.detail.startsWith(id + ' '));
    go(-1, 4);
    expect(s.areaId).toBe('7');
    expect(s.stateId).toBe('escape_burial_start'); // room edge precedes the checkpoint
    go(-1, 18);
    expect(s.stateId).toBe('escape_gallery_start');
    expect(s.areaId).toBe('7');
    expect(events('escape_gallery_start')).toHaveLength(1);
    go(1, 24);
    expect(s.areaId).toBe('8');
    expect(s.mechanisms.escapeFurthestRoom).toBe('gallery');
    go(-1, 26);
    expect(s.areaId).toBe('7');
    expect(events('escape_gallery_start')).toHaveLength(1);
    // Bypass king_fallen_aisle ([0.677, -101.137]) on left, then king_toppling_left ([-2.35, -97.222]) on right
    go(0, Math.ceil(1.6 * n.tickHz / n.walkSpeedMps), -1);
    go(-1, Math.ceil(5.2 * n.tickHz / n.walkSpeedMps));
    go(0, Math.ceil(1.3 * n.tickHz / n.walkSpeedMps), 1);
    go(-1, Math.ceil(3.4 * n.tickHz / n.walkSpeedMps));
    expect(s.stateId).toBe('escape_gallery_run');
    expect(s.areaId).toBe('7');
    go(1, 25); go(-1, 25);
    expect(events('escape_gallery_run')).toHaveLength(1);
    expect(s.visitedAreas).not.toContain('9');
  });

  it('does not award an escape milestone on an inward, idle, or non-escape crossing', () => {
    const sim = at(0, -104.49), s = sim.state;
    s.mechanisms.escapeActive = true;
    stepLiveTicks(sim, [], n, idle, 3);
    stepLiveTicks(sim, [], n, { ...idle, forward:1 }, 6);
    s.mechanisms.escapeActive = false;
    stepLiveTicks(sim, [], n, { ...idle, forward:-1 }, 10);
    expect(s.visitedStates).not.toContain('escape_gallery_start');
  });

  it.each([
    ['outward', -1, 0, true, true],
    ['inward', 1, 0, true, false],
    ['sideways', 0, 1, true, false],
    ['idle', 0, 0, false, false],
  ] as const)('%s: flags follow actual motion, not key intent', (_label, forward, right, moving, out) => {
    const sim = at(), w = sim.state.walker;
    sim.state.mechanisms.escapeActive = true;
    stepLiveTicks(sim, [], n, { ...idle, forward, right });
    expect(w.moving).toBe(moving);
    expect(w.running).toBe(false);
    expect(w.movingTowardExit).toBe(out);
    expect(w.x).toBeCloseTo(right * n.walkSpeedMps / n.tickHz, 9);
    expect(w.z + 94).toBeCloseTo(-forward * n.walkSpeedMps / n.tickHz, 9);
    // Only actual outward displacement earns the slow (0.02 m/s) sand rate.
    const rise = sim.state.mechanisms.escapeSandLevelM.gallery;
    if (out) expect(rise).toBeCloseTo(0.02 / n.tickHz, 10);
    else expect(rise).toBeGreaterThan(0.02 / n.tickHz);
  });

  it('does not count running against a wall as one step toward the exit', () => {
    const sim = at(), w = sim.state.walker, z0 = w.z;
    const wall: BoxCollider = {
      id:'test-wall', areaId:'7', unit:'gallery', name:'Solid wall', kind:'wall', category:'wall',
      shape:'box', centre:[0, w.y + 1, z0 + n.bodyWidthM/2 + 0.5], size:[3,2,1],
      turnYRad:0, tiltXRad:0, tiltZRad:0, moves:false, escapeOnly:false, active:true,
    };
    stepLiveTicks(sim, [wall], n, { ...idle, forward:-1, run:true }, 3);
    expect(w.z).toBeCloseTo(z0, 10);
    expect([w.moving, w.running, w.movingTowardExit]).toEqual([false, false, false]);
  });

  it('applies yaw once and keeps it when running sideways; distance is exactly one tick', () => {
    const sim = at(), w = sim.state.walker, z0 = w.z;
    const yawDelta = 0.41, turn = 0.5;
    const yaw = yawDelta - turn * n.smoothDegreesPerSecond * Math.PI / 180 / n.tickHz;
    stepLiveTicks(sim, [], n, { ...idle, right:1, run:true, yawDelta, turn });
    expect(w.yaw).toBeCloseTo(yaw, 11);
    expect(w.x).toBeCloseTo(Math.cos(yaw) * n.runSpeedMps / n.tickHz, 10);
    expect(w.z-z0).toBeCloseTo(-Math.sin(yaw) * n.runSpeedMps / n.tickHz, 10);
    expect([w.moving, w.running, w.movingTowardExit]).toEqual([true, true, false]);
  });

  it('counts a tracked head shift on the first tick of a batch only', () => {
    const sim = at(), samples: boolean[][] = [], z0 = sim.state.walker.z;
    sim.onTick = s => samples.push([s.walker.moving, s.walker.running, s.walker.movingTowardExit]);
    stepLiveTicks(sim, [], n, { ...idle, run:true, headShift:[0.02, 0.04] }, 3);
    expect(samples).toEqual([[true,false,true],[false,false,false],[false,false,false]]);
    expect(sim.state.walker.x).toBeCloseTo(0.02, 11);
    expect(sim.state.walker.z-z0).toBeCloseTo(0.04, 11);
  });

  it('updates tracking and aim immediately without stepping simulation time', () => {
    const sim = at(), w = sim.state.walker, tick = sim.state.tick, z0 = w.z;
    expect(stepLiveTicks(sim, [], n, { ...idle, yawDelta:0.23, pitchDelta:0.12, headShift:[0.1,0.07] }, 0)).toBe(0);
    expect(sim.state.tick).toBe(tick);
    expect([w.yaw, w.pitch, w.x]).toEqual([0.23,0.12,0.1]);
    expect(w.z-z0).toBeCloseTo(0.07, 11);
  });

  it('does not turn a bridge checkpoint return into an outward stride', () => {
    const { maxZ, deckHalfWidthM } = BRIDGE_SHAFT;
    const sim = at(deckHalfWidthM + 0.3, maxZ + 0.001), w = sim.state.walker, z0 = w.z;
    stepLiveTicks(sim, [], n, { ...idle, forward:1, run:true });
    expect(sim.state.danger.setBackCount).toBe(1);
    expect(sim.state.danger.lastSetBack?.id).toBe('sb_bridge_fall');
    expect(w.z).toBeGreaterThan(z0);
    expect([w.moving, w.running, w.movingTowardExit]).toEqual([false,false,false]);
  });
});
