// Tests for src/scenes/blockout.ts, colliders.ts, and mechanisms.ts:
// Verifies every area (1..9 including 4a) is built from world/layout.json at exact coordinates,
// Phase 3 core units (gallery, scorpion, hands) have ZERO stand-ins,
// Phase 3 sightline samples (burial, keyroom, bridge, pillars) replace their layout solids without overlap,
// and colliders, lighting, seed determinism, and mechanism visuals stay synchronized.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { BlockoutScene } from './blockout';
import { LAYOUT_AREAS, floorHeightAt, resolveHorizontalCollision } from './colliders';
import { createInitialMechanismState, stepMechanisms } from './mechanisms';

const SIGHTLINE_AREA_IDS = new Set(['4', '5', '6', '8']);

describe('src/scenes/blockout.ts', () => {
  it('builds every area (1 through 9, including 4a treasury) with Phase 3 gallery, scorpion, hands, and sightline samples cleanly wired', () => {
    const blockout = new BlockoutScene(1);
    expect([...blockout.areas.keys()]).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);

    let totalLayoutSolids = 0;
    for (const area of LAYOUT_AREAS) {
      const built = blockout.areas.get(area.id)!;
      expect(built).toBeDefined();
      expect(built.unit).toBe(area.unit);
      totalLayoutSolids += area.solids.length;

      if (area.id === '7') {
        // Area 7 (gallery + upgraded scorpion hero rig): ZERO stand-ins
        expect(built.meshes.length).toBeGreaterThan(0);
        for (const mesh of built.meshes) {
          expect(mesh.userData.standin).toBe(false);
          expect(mesh.userData.isStandIn).toBe(false);
        }
        expect(built.lights.length).toBe(16);
      } else if (SIGHTLINE_AREA_IDS.has(area.id)) {
        // Areas 4, 5, 6, 8: sightline sample meshes + non-replaced fallback stand-ins only
        expect(built.sampleGroup).toBeDefined();
        expect(built.replacedSolidNames!.length).toBeGreaterThan(0);
        const replaced = new Set(built.replacedSolidNames);

        const sampleMeshes = built.meshes.filter((m) => m.userData.sample === true);
        const fallbackMeshes = built.meshes.filter((m) => m.userData.sample !== true);
        expect(sampleMeshes.length).toBeGreaterThan(0);
        for (const m of sampleMeshes) {
          expect(m.userData.standin).toBe(false);
          expect(m.userData.isStandIn).toBe(false);
        }

        const expectedFallbackCount = area.solids.filter((s) => !replaced.has(s.name)).length;
        expect(fallbackMeshes.length).toBe(expectedFallbackCount);
        for (const m of fallbackMeshes) {
          expect(m.userData.standin).toBe(true);
          expect(m.userData.isStandIn).toBe(true);
          expect(replaced.has(String(m.userData.solidName))).toBe(false);
        }
        expect(built.lights.length).toBeGreaterThan(0);
      } else {
        expect(built.meshes.length).toBe(area.solids.length);
        for (const mesh of built.meshes) {
          expect(mesh.userData.standin).toBe(true);
          expect(mesh.userData.isStandIn).toBe(true);
        }
        if (area.id !== '9') {
          expect(built.lights.length).toBeGreaterThan(0);
        }
      }
    }

    // Area 4 'Hall floor' fallback stand-in must be trimmed so it does not overlap pillars_sample_far_floor_strip (z in [-53, -45])
    const pillarsArea = blockout.areas.get('4')!;
    const hallFloorFallback = pillarsArea.meshes.find((m) => m.userData.solidName === 'Hall floor');
    expect(hallFloorFallback).toBeDefined();
    pillarsArea.group.updateMatrixWorld(true);
    const floorBox = new THREE.Box3().setFromObject(hallFloorFallback!);
    expect(floorBox.min.z).toBeCloseTo(-45.0, 3);
    expect(floorBox.max.z).toBeCloseTo(-28.0, 3);

    // Core Phase 3 units (gallery, scorpion, hands) must have ZERO stand-ins
    const summary = blockout.getPhase3Summary();
    expect(summary.seed).toBe(1);
    expect(summary.allCoreUnitsZeroStandIns).toBe(true);
    expect(summary.gallery.builtMeshes).toBeGreaterThan(0);
    expect(summary.gallery.standInMeshes).toBe(0);
    expect(summary.scorpion.builtMeshes).toBeGreaterThan(0);
    expect(summary.scorpion.standInMeshes).toBe(0);
    expect(summary.hands.builtMeshes).toBeGreaterThan(0);
    expect(summary.hands.standInMeshes).toBe(0);

    for (const unit of ['burial', 'keyroom', 'bridge', 'pillars'] as const) {
      expect(summary.sightlineSamples[unit].sampleMeshes).toBeGreaterThan(0);
      expect(summary.sightlineSamples[unit].replacedSolids).toBeGreaterThan(0);
    }

    expect(blockout.colliders.length).toBe(totalLayoutSolids);
    blockout.dispose();
  });

  it('builds deterministically for the same seed', () => {
    const a = new BlockoutScene(42);
    const b = new BlockoutScene(42);
    expect(a.stats).toEqual(b.stats);
    expect(a.getPhase3Summary()).toEqual(b.getPhase3Summary());
    a.dispose();
    b.dispose();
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
    const blockout = new BlockoutScene(1);
    const res = resolveHorizontalCollision(-2.2, -1.75, -14, 0.2, 1.65, blockout.colliders);
    expect(res.collidedWith.length).toBeGreaterThan(0);

    const mech = createInitialMechanismState(1);
    mech.doorSunDiscTurned = true;
    mech.tombDoorOpenProgress = 1;
    mech.sunBeamHitsSeal = true;
    mech.pillarsFarDoorOpenProgress = 1;
    mech.bridgeChainPulled = true;
    mech.bridgeSwingProgress = 1;
    mech.keyRoomCeilingDropM = 0.5;
    mech.sarcophagusLidOpenProgress = 1;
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
    expect(blockout.refs.keyRoomCeilingSlab!.position.y).toBeCloseTo(
      blockout.refs.keyRoomBaseY.ceiling - 0.5,
      4,
    );
    expect(blockout.refs.keyRoomSpikes!.position.y).toBeCloseTo(
      blockout.refs.keyRoomBaseY.spikes - 0.5,
      4,
    );
    expect(blockout.refs.sarcophagusLid!.position.x).toBeCloseTo(
      blockout.refs.sarcophagusLidBaseX + 0.75,
      4,
    );
    blockout.dispose();
  });
});
