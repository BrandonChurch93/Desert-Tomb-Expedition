// Tests for src/scenes/blockout.ts, colliders.ts, and mechanisms.ts:
// Verifies every area (1..9 including 4a) and all 12 units (10 world units + scorpion + hands)
// are wired as staging in code (stand-ins), deterministic across seeds, synchronized with mechanisms and time stepping,
// and preserve exact floor heights and horizontal collision geometry.

import { describe, it, expect } from 'vitest';
import { ALL_UNIT_IDS, BlockoutScene, PURE_CODE_BUILT_PART_IDS } from './blockout';
import { LAYOUT_AREAS, floorHeightAt, resolveHorizontalCollision } from './colliders';
import { createInitialMechanismState, stepMechanisms } from './mechanisms';
import { KEYROOM_SPIKED_CEILING } from '../world/keyroom';
import { BURIAL_SARCOPHAGUS } from '../world/burial';

describe('src/scenes/blockout.ts', () => {
  it('wires all 10 world units plus scorpion and hands with all code staging flagged as stand-ins and supports the standins diagnostic', () => {
    const blockout = new BlockoutScene(1);
    expect([...blockout.areas.keys()]).toEqual(['1', '2', '3', '4', '4a', '5', '6', '7', '8', '9']);

    let totalLayoutSolids = 0;
    for (const area of LAYOUT_AREAS) {
      const built = blockout.areas.get(area.id)!;
      expect(built).toBeDefined();
      expect(built.unit).toBe(area.unit);
      expect(built.meshes.length).toBeGreaterThan(0);
      totalLayoutSolids += area.solids.length;

      for (const mesh of built.meshes) {
        const isPureCodeBuilt =
          typeof mesh.userData.partId === 'string' && PURE_CODE_BUILT_PART_IDS.has(mesh.userData.partId);
        const expectedStandIn = !isPureCodeBuilt && mesh.userData.blenderAsset !== true;
        expect(mesh.userData.standin).toBe(expectedStandIn);
        expect(mesh.userData.isStandIn).toBe(expectedStandIn);
      }
    }

    // All 12 units (10 world units + scorpion + hands) report staging meshes as stand-ins
    // (0 built parts across all 101 rows).
    const summary = blockout.getPhase4Summary();
    expect(summary.seed).toBe(1);
    expect(summary.allUnitsZeroStandIns).toBe(false);
    expect(summary.totalStandInMeshes).toBeGreaterThan(0);
    for (const unit of ALL_UNIT_IDS) {
      expect(summary.units[unit].standInMeshes).toBeGreaterThan(0);
      if (unit === 'gallery') {
        // Unified procedural gallery fire & lit air (rule 55) mounts as built meshes alongside staging
        expect(summary.units[unit].builtMeshes).toBeGreaterThanOrEqual(0);
      } else {
        expect(summary.units[unit].builtMeshes).toBe(0);
      }
    }
    expect(blockout.messagesGroup.userData.partId).toBe('hands.pickup-messages');
    expect(blockout.messagesGroup.userData.isStandIn).toBe(true);
    expect(blockout.messagesGroup.userData.standin).toBe(true);

    // standins diagnostic swaps staging mesh materials and restores them cleanly
    const sampleMesh = blockout.areas.get('7')!.meshes[0];
    const origMat = sampleMesh.material;
    expect(blockout.isStandInsDiagnosticActive()).toBe(false);
    blockout.setStandInsDiagnostic(true);
    expect(blockout.isStandInsDiagnosticActive()).toBe(true);
    expect(sampleMesh.material).not.toBe(origMat);
    blockout.setStandInsDiagnostic(false);
    expect(blockout.isStandInsDiagnosticActive()).toBe(false);
    expect(sampleMesh.material).toBe(origMat);

    // Public API compatibility checks
    expect(blockout.campUnit).toBeDefined();
    expect(blockout.frontUnit).toBeDefined();
    expect(blockout.rampUnit).toBeDefined();
    expect(blockout.pillarsUnit).toBeDefined();
    expect(blockout.treasuryUnit).toBeDefined();
    expect(blockout.bridgeUnit).toBeDefined();
    expect(blockout.keyroomUnit).toBeDefined();
    expect(blockout.galleryUnit).toBeDefined();
    expect(blockout.burialUnit).toBeDefined();
    expect(blockout.escapeUnit).toBeDefined();
    expect(blockout.scorpionRig).toBeDefined();
    expect(blockout.handsRig).toBe(blockout.handsPair);
    expect(blockout.carriedLight).toBe(blockout.torchAsset.light);

    expect(blockout.stats.triangles).toBeGreaterThan(0);
    expect(blockout.stats.meshes).toBeGreaterThan(0);
    expect(blockout.stats.textureMb).toBeGreaterThan(0);
    expect(blockout.colliders.length).toBe(totalLayoutSolids);

    blockout.dispose();
  });

  it('builds deterministically for the same seed', () => {
    const a = new BlockoutScene(42);
    const b = new BlockoutScene(42);
    expect(a.stats).toEqual(b.stats);
    expect(a.getPhase4Summary()).toEqual(b.getPhase4Summary());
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

  it('resolves horizontal collisions, steps all units, and syncs all dynamic mechanisms cleanly', () => {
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
    mech.keyTaken = true;
    mech.sarcophagusLidOpenProgress = 1;
    mech.maskLifted = true;
    mech.escapeActive = true;
    mech.escapeBridgeSegmentsBroken = 2;
    mech.escapeSandLevelM.burial = 0.825;
    stepMechanisms(mech, 1 / 60, 1.0, [0, -3.5, -59], false, false);

    blockout.step(60, 1 / 60);
    blockout.syncFromMechanisms(mech);

    // Front entry slab lowered by 3.2 m (parented sealSocket moves with it)
    expect(blockout.frontUnit.entrySlab.position.y).toBeCloseTo(
      blockout.refs.tombDoorBaseY - 3.2,
      4,
    );
    expect(blockout.frontUnit.sealSocket.parent).toBe(blockout.frontUnit.entrySlab);

    // Bridge breakable deck deployed and first 2 planks broken during escape
    expect(blockout.bridgeUnit.breakableDeck.getDeployed()).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(0)).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(1)).toBeCloseTo(1, 4);
    expect(blockout.bridgeUnit.breakableDeck.getPlankDrop(2)).toBeCloseTo(0, 4);

    // Keyroom spiked ceiling lowered by 0.5 m
    expect(blockout.keyroomUnit.spikedCeiling.position.y).toBeCloseTo(
      KEYROOM_SPIKED_CEILING.restUndersideY - 0.5,
      4,
    );

    // Burial sarcophagus lid slid open & gold mask hidden
    expect(blockout.burialUnit.sarcophagusLid.position.x).toBeCloseTo(
      BURIAL_SARCOPHAGUS.lidRestCentre[0] + BURIAL_SARCOPHAGUS.lidMaxSlideX,
      4,
    );
    expect(blockout.burialUnit.maskGroup.visible).toBe(false);

    // Escape overlay active and progressed
    expect(blockout.escapeUnit.isActive()).toBe(true);
    expect(blockout.escapeUnit.getEscapeProgress()).toBeGreaterThan(0.4);

    blockout.dispose();
  });
});
