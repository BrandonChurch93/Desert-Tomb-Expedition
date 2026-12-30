import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import {
  areaIdAtPosition,
  buildLayoutColliders,
  floorHeightAt,
  resolveHorizontalCollision,
  syncEscapeFallenColumnColliders,
} from '../scenes/colliders';
import { liveNumbers, stepLiveTicks } from './live-step';
import { WalkSimulation } from './simulation';
import {
  applyStuckRescue,
  isStuckHintActive,
  newStuckRescueState,
  observeDoorwayCrossing,
  observeStuckProgress,
  OUTDOOR_RESCUE_PATHS,
} from './stuck-rescue';

const NUMS = liveNumbers(config);
const RADIUS = config.walk.bodyWidthM * 0.5;
const EYE = config.walk.eyeHeightM;

describe('Order 407 F02: small loose rocks do not stop the player at the canyon mouth', () => {
  it('walking straight south from (-0.44, 11.80) passes Loose rocks 8 and 6 into the Tomb Front court without stalling or showing the stuck hint', () => {
    const cols = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, NUMS.tickHz);
    const rescue = newStuckRescueState();
    const s = sim.state;
    s.areaId = '2';
    s.walker.x = -0.44;
    s.walker.z = 11.8;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.walker.yaw = 0; // facing -Z toward Tomb Front door

    for (let i = 0; i < 240; i++) {
      stepLiveTicks(sim, cols, NUMS, { forward: 1, right: 0, turn: 0, run: false }, 1);
      observeStuckProgress(rescue, s, true, 1);
    }

    expect(s.walker.z).toBeLessThan(8.0);
    expect(isStuckHintActive(rescue)).toBe(false);
  });

  it('player steps right over ankle-height Loose rock 8 (18 cm) and Loose rock 5 (24 cm)', () => {
    const cols = buildLayoutColliders();
    // Loose rock 8 only: centre [-1.00, -1.11, 11.60] (18 cm)
    const rock8 = cols.filter((c) => c.name === 'Loose rock 8 at the canyon mouth');
    expect(rock8).toHaveLength(1);
    const r8 = resolveHorizontalCollision(-1.0, -1.2, 11.6, RADIUS, EYE, rock8, { x: -1.0, z: 11.8 });
    expect(r8.collidedWith).toEqual([]);
    expect(r8.z).toBeCloseTo(11.6, 5);

    // Loose rock 5 only: centre [-0.90, -1.08, 10.60] (24 cm)
    const rock5 = cols.filter((c) => c.name === 'Loose rock 5 at the canyon mouth');
    expect(rock5).toHaveLength(1);
    const r5 = resolveHorizontalCollision(-0.9, -1.2, 10.6, RADIUS, EYE, rock5, { x: -0.9, z: 10.8 });
    expect(r5.collidedWith).toEqual([]);
    expect(r5.z).toBeCloseTo(10.6, 5);
  });

  it('walking straight south down canyon lanes (x in [-0.75, +0.75]) steps over or slides past all loose rocks cleanly', () => {
    const cols = buildLayoutColliders();
    for (const startX of [-0.75, -0.44, 0, 0.44, 0.75]) {
      const sim = new WalkSimulation(config.seed, NUMS.tickHz);
      const s = sim.state;
      s.areaId = '2';
      s.walker.x = startX;
      s.walker.z = 13.0;
      s.walker.y = floorHeightAt(startX, 13.0);
      s.walker.yaw = 0;

      stepLiveTicks(sim, cols, NUMS, { forward: 1, right: 0, turn: 0, run: false }, 300);
      expect(s.walker.z, `lane x=${startX} should pass canyon mouth rocks cleanly`).toBeLessThan(8.5);
    }
  });
});

describe('Order 407 F03: Hold R returns outdoor players to the nearest point on the path facing direction of travel', () => {
  it('at (-0.44, 11.80) on the way in, Hold R steps onto the path at (0, 11.80) facing -Z (not 16 m back at (4.3, 27.2) facing a wall)', () => {
    const cols = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, NUMS.tickHz);
    const rescue = newStuckRescueState();
    const s = sim.state;

    // Simulate entering Area 2 from Area 1 so lastDoorway is populated as in a real walk
    s.walker.x = 4.3;
    s.walker.z = 27.2;
    observeDoorwayCrossing(rescue, '1', s);

    // Move to the F02/F03 canyon mouth spot
    s.walker.x = -0.44;
    s.walker.z = 11.8;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.areaId = '2';

    const target = applyStuckRescue(rescue, s)!;
    expect(target).not.toBeNull();
    expect(target.areaId).toBe('2');
    expect(target.x).toBeCloseTo(0, 3);
    expect(target.z).toBeCloseTo(11.8, 3);
    expect(Math.hypot(target.x - -0.44, target.z - 11.8)).toBeLessThan(1.0);
    // Facing -Z (straight toward Tomb Front door)
    expect(target.yaw).toBeCloseTo(0, 4);

    // Stepping forward 2 m along the rescued facing direction moves freely down the path (not into a wall)
    const fwdX = target.x - Math.sin(target.yaw) * 2.0;
    const fwdZ = target.z - Math.cos(target.yaw) * 2.0;
    const r = resolveHorizontalCollision(fwdX, floorHeightAt(fwdX, fwdZ), fwdZ, RADIUS, EYE, cols);
    expect(Math.hypot(r.x - fwdX, r.z - fwdZ)).toBeLessThan(1e-4);
  });

  it('in the bent slot canyon on the way in, Hold R returns to the nearest bend centerline facing down the canyon (clear ahead)', () => {
    const cols = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, NUMS.tickHz);
    const rescue = newStuckRescueState();
    const s = sim.state;
    s.walker.x = 2.6;
    s.walker.z = 25.0;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.areaId = '2';

    const target = applyStuckRescue(rescue, s)!;
    expect(Math.hypot(target.x - 2.6, target.z - 25.0)).toBeLessThan(1.0);
    const expectedYaw = Math.atan2(4.3, 27.2 - 22.0);
    expect(target.yaw).toBeCloseTo(expectedYaw, 4);

    // 2 m ahead along travel yaw is clear of canyon walls
    const fwdX = target.x - Math.sin(target.yaw) * 2.0;
    const fwdZ = target.z - Math.cos(target.yaw) * 2.0;
    const r = resolveHorizontalCollision(fwdX, floorHeightAt(fwdX, fwdZ), fwdZ, RADIUS, EYE, cols);
    expect(Math.hypot(r.x - fwdX, r.z - fwdZ)).toBeLessThan(1e-4);
  });

  it('during escape in Area 2, Hold R returns to the nearest escape path point facing toward the exit', () => {
    const sim = new WalkSimulation(config.seed, NUMS.tickHz);
    const rescue = newStuckRescueState();
    const s = sim.state;
    s.mechanisms.escapeActive = true;
    s.walker.x = -0.44;
    s.walker.z = 11.8;
    s.walker.y = floorHeightAt(s.walker.x, s.walker.z);
    s.areaId = '2';

    const target = applyStuckRescue(rescue, s)!;
    expect(target.x).toBeCloseTo(0, 3);
    expect(target.z).toBeCloseTo(11.8, 3);
    // Facing +Z (toward canyon exit)
    expect(Math.abs(Math.abs(target.yaw) - Math.PI)).toBeLessThan(1e-4);
  });

  it('every 0.25 m sample along all outdoor rescue paths is clear of colliders and inside its expected area', () => {
    const colsIn = buildLayoutColliders();
    const colsEsc = buildLayoutColliders();
    for (const c of colsEsc) if (c.escapeOnly) c.active = true;
    syncEscapeFallenColumnColliders(colsEsc, true, 6);

    for (const route of OUTDOOR_RESCUE_PATHS) {
      const cols = route.escape ? colsEsc : colsIn;
      for (let i = 0; i < route.points.length - 1; i++) {
        const [x0, z0] = route.points[i]!;
        const [x1, z1] = route.points[i + 1]!;
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.25));
        for (let k = 0; k <= steps; k++) {
          const t = k / steps;
          const x = x0 + (x1 - x0) * t;
          const z = z0 + (z1 - z0) * t;
          const y = floorHeightAt(x, z);
          expect(areaIdAtPosition(x, z), `${route.label} (${x.toFixed(2)}, ${z.toFixed(2)})`).toBe(route.areaId);
          const r = resolveHorizontalCollision(x, y, z, 0.35, 1.75, cols);
          expect(
            Math.hypot(r.x - x, r.z - z),
            `${route.label} (${x.toFixed(2)}, ${z.toFixed(2)}) hit ${r.collidedWith.join(',')}`,
          ).toBeLessThan(1e-4);
        }
      }
    }
  });

  it('real hazard set-backs (such as falling into the Blade Bridge shaft) remain intact', () => {
    const cols = buildLayoutColliders();
    const sim = new WalkSimulation(config.seed, NUMS.tickHz);
    const s = sim.state;
    s.areaId = '5';
    s.mechanisms.bridgeSwingProgress = 1;
    s.walker.x = 0.0;
    s.walker.z = -59.0;
    s.walker.y = floorHeightAt(0, -59.0);
    s.walker.yaw = 0;
    const beforeSetBacks = s.danger.setBackCount;

    // Walk sideways off the 1.2 m bridge deck into the shaft until set-back fires
    for (let i = 0; i < 60 && s.danger.setBackCount === beforeSetBacks; i++) {
      stepLiveTicks(sim, cols, NUMS, { forward: 0, right: 1, turn: 0, run: false }, 1);
    }

    expect(s.danger.setBackCount).toBeGreaterThan(beforeSetBacks);
    expect(s.walker.x).toBeCloseTo(0, 2);
    expect(s.walker.z).toBeCloseTo(-55.0, 2);
  });
});
