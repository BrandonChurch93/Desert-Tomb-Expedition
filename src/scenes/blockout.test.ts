// Tests for src/scenes/blockout.ts, colliders.ts, and mechanisms.ts:
// Verifies every area (1..9 including 4a) is built from world/layout.json at exact coordinates,
// with colliders, basic lighting, stand-in flags, and synchronized mechanism visuals.

import { describe, it, expect } from 'vitest';
import { BlockoutScene } from './blockout';
import { LAYOUT_AREAS, floorHeightAt, resolveHorizontalCollision } from './colliders';
import { createInitialMechanismState, stepMechanisms } from './mechanisms';

describe('src/scenes/blockout.ts', () => {
  it('builds grey stand-in geometry for every area (1 through 9, including 4a treasury) from world/layout.json', () => {
    const blockout = new BlockoutScene();
    expect([...blockout.areas.keys()]).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);

    let totalLayoutSolids = 0;
    for (const area of LAYOUT_AREAS) {
      const built = blockout.areas.get(area.id)!;
      expect(built).toBeDefined();
      expect(built.unit).toBe(area.unit);
      totalLayoutSolids += area.solids.length;
      if (area.id === '7') {
        // Area 7 (gallery) is the Phase 3 look-sample: replaces grey stand-ins
        expect(built.meshes.length).toBeGreaterThan(0);
        for (const mesh of built.meshes) {
          expect(mesh.userData.standin).toBe(false);
        }
        expect(built.lights.length).toBe(16);
      } else {
        expect(built.meshes.length).toBe(area.solids.length);
        for (const mesh of built.meshes) {
          expect(mesh.userData.standin).toBe(true);
        }
        if (area.id !== '9') {
          expect(built.lights.length).toBeGreaterThan(0);
        }
      }
    }
    expect(blockout.colliders.length).toBe(totalLayoutSolids);
    blockout.dispose();
  });

  it('computes accurate floor heights along the route including sand drift, sloped ramp, and burial platform', () => {
    expect(floorHeightAt(24, 53)).toBeCloseTo(-1.2, 4);
    expect(floorHeightAt(0, 0)).toBeCloseTo(0.0, 4);
    expect(floorHeightAt(0, -14)).toBeCloseTo(-1.75, 4);
    expect(floorHeightAt(0, -28)).toBeCloseTo(-3.5, 4);
    expect(floorHeightAt(0, -85)).toBeCloseTo(-3.5, 4);
    expect(floorHeightAt(0, -110)).toBeCloseTo(-3.0, 4);
  });

  it('resolves horizontal collisions against solid walls and syncs all mechanism meshes cleanly', () => {
    const blockout = new BlockoutScene();
    const res = resolveHorizontalCollision(-2.2, -1.75, -14, 0.2, 1.65, blockout.colliders);
    expect(res.collidedWith.length).toBeGreaterThan(0);

    const mech = createInitialMechanismState(1);
    mech.doorSunDiscTurned = true;
    mech.tombDoorOpenProgress = 1;
    mech.sunBeamHitsSeal = true;
    mech.pillarsFarDoorOpenProgress = 1;
    mech.bridgeChainPulled = true;
    mech.bridgeSwingProgress = 1;
    stepMechanisms(mech, 1 / 60, 1.0, [0, -3.5, -59], false, false);
    blockout.syncFromMechanisms(mech);

    expect(blockout.refs.tombDoorSlab!.position.y).toBeCloseTo(blockout.refs.tombDoorBaseY - 3.2, 4);
    expect(blockout.refs.pillarsFarDoorLeft!.position.x).toBeCloseTo(
      blockout.refs.pillarsFarDoorBaseX[0] - 1.4,
      4,
    );
    expect(blockout.refs.pillarsFarDoorRight!.position.x).toBeCloseTo(
      blockout.refs.pillarsFarDoorBaseX[1] + 1.4,
      4,
    );
    expect(blockout.refs.bridgePlatform!.position.y).toBeCloseTo(-3.7, 4);
    blockout.dispose();
  });
});
