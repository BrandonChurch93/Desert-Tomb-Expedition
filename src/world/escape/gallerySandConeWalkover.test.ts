import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders, resolveHorizontalCollision } from '../../scenes/colliders';
import { liveNumbers, stepLiveTicks, type LiveMoveInput } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';

const nav = liveNumbers(config);
const idle: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

describe('Gallery 0.2 m sand cone walk-over (Gap 5)', () => {
  it('classifies the 0.2 m Gallery sand cone as walk-over floor without blocking horizontal movement', () => {
    const colliders = buildLayoutColliders();
    const cone = colliders.find(
      (c) => c.areaId === '7' && c.name === 'Sand cone under the ceiling crack',
    );
    expect(cone).toBeDefined();
    expect(cone!.category).toBe('floor');
    expect(cone!.size[1]).toBeCloseTo(0.2, 4);

    const atCentre = resolveHorizontalCollision(0, -3.5, -85.0, nav.bodyWidthM * 0.5, nav.eyeHeightM, colliders);
    expect(atCentre.collidedWith).toEqual([]);
    expect(atCentre.x).toBe(0);
    expect(atCentre.z).toBe(-85.0);
  });

  it('lets a hand-driven centreline escape runner cross z = -85.45 and [0, -3.5, -85.0] without stopping', () => {
    const colliders = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, nav.tickHz);
    sim.state.mechanisms.escapeActive = true;
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -88.0;
    sim.state.walker.yaw = 0;

    // 3 s at 2.6 m/s = 7.8 m (+Z), crossing z = -85.45 and z = -85.0 straight along x = 0.
    stepLiveTicks(sim, colliders, nav, { ...idle, forward: -1, run: true }, nav.tickHz * 3);

    expect(sim.state.walker.z).toBeGreaterThan(-82.0);
    expect(Math.abs(sim.state.walker.x)).toBeLessThan(1e-6);
  });

  it('lets a hand-driven centreline walker heading into the tomb cross [0, -3.5, -85.0] without stopping', () => {
    const colliders = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, nav.tickHz);
    sim.state.walker.x = 0;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -82.0;
    sim.state.walker.yaw = 0;

    // 5 s at 1.3 m/s = 6.5 m (-Z), crossing z = -85.0 straight along x = 0.
    stepLiveTicks(sim, colliders, nav, { ...idle, forward: 1, run: false }, nav.tickHz * 5);

    expect(sim.state.walker.z).toBeLessThan(-88.0);
    expect(Math.abs(sim.state.walker.x)).toBeLessThan(1e-6);
  });
});
