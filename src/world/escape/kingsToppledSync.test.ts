import { describe, expect, it } from 'vitest';
import { BlockoutScene } from '../../scenes/blockout';
import { WalkSimulation } from '../../walk/simulation';
import { buildEscapeUnit } from './index';

describe('Area 9 Escape — Gallery king topple & set-back sync (m.escapeKingsToppled)', () => {
  it('syncs fallenKingMesh visibility and fallingKingMesh tilt to setKingsToppled while preserving standalone fixed-view stills', () => {
    const unit = buildEscapeUnit({ initialActive: true, initialProgress: 0.5 });
    unit.setEyePosition([0, 1.65, -95]);

    // Standalone setEscapeProgress (fixed-view stills like escape.s12) shows fallen king and mid-tilt falling king
    unit.setEscapeProgress(0.5);
    const fallenKing = unit.group.getObjectByName('escape_fallen_king');
    expect(fallenKing).toBeTruthy();
    expect(fallenKing?.visible).toBe(true);
    expect(unit.fallingKingMesh.rotation.z).toBeLessThan(-0.7);

    // Live play with escapeKingsToppled === 0: fallen king hidden, falling king upright even at high sand progress
    unit.setEscapeProgress(0.65);
    unit.setKingsToppled?.(0);
    expect(fallenKing?.visible).toBe(false);
    expect(unit.fallingKingMesh.rotation.z).toBeCloseTo(0, 6);

    // First king toppled (z >= -104.5): fallen king appears, second king still upright
    unit.setKingsToppled?.(1);
    expect(fallenKing?.visible).toBe(true);
    expect(unit.fallingKingMesh.rotation.z).toBeCloseTo(0, 6);

    // Second king toppled (z >= -102.0): both fallen and toppling king active
    unit.setKingsToppled?.(2);
    expect(fallenKing?.visible).toBe(true);
    expect(unit.fallingKingMesh.rotation.z).toBeLessThan(-0.7);

    // Gallery rising-sand set-back resets escapeKingsToppled -> 0: both reset cleanly
    unit.setKingsToppled?.(0);
    expect(fallenKing?.visible).toBe(false);
    expect(unit.fallingKingMesh.rotation.z).toBeCloseTo(0, 6);

    // Standalone fixed-view call resets live override back to null
    unit.setEscapeProgress(0.5);
    expect(fallenKing?.visible).toBe(true);
    expect(unit.fallingKingMesh.rotation.z).toBeLessThan(-0.7);

    unit.dispose();
  });

  it('syncs BlockoutScene escape king meshes and escapeOnly king colliders to m.escapeKingsToppled', () => {
    const sim = new WalkSimulation(42);
    const scene = new BlockoutScene();
    scene.escapeUnit.setEyePosition([0, 1.65, -95]);

    const m = sim.state.mechanisms;
    m.escapeActive = true;
    m.escapeSandLevelM.gallery = 0.9;
    m.escapeKingsToppled = 0;
    scene.syncFromMechanisms(m);

    const fallenCollider = scene.colliders.find((c) => /^Fallen king across the aisle/i.test(c.name));
    const fallingCollider = scene.colliders.find((c) => /^King falling from the right/i.test(c.name));
    expect(fallenCollider).toBeTruthy();
    expect(fallingCollider).toBeTruthy();

    const fallenMesh = scene.root.getObjectByName('escape_fallen_king');
    const fallingMesh = scene.root.getObjectByName('escape_falling_king');
    expect(fallenMesh).toBeTruthy();
    expect(fallingMesh).toBeTruthy();

    // 0 kings toppled: neither king collider is active, fallen mesh hidden, falling mesh upright
    expect(fallenCollider?.active).toBe(false);
    expect(fallingCollider?.active).toBe(false);
    expect(fallenMesh?.visible).toBe(false);
    expect(fallingMesh?.rotation.z).toBeCloseTo(0, 6);

    // 1 king toppled: fallen king collider & mesh active; falling king still upright & inactive
    m.escapeKingsToppled = 1;
    scene.syncFromMechanisms(m);
    expect(fallenCollider?.active).toBe(true);
    expect(fallingCollider?.active).toBe(false);
    expect(fallenMesh?.visible).toBe(true);
    expect(fallingMesh?.rotation.z).toBeCloseTo(0, 6);

    // 2 kings toppled: both colliders active and falling king tilted
    m.escapeKingsToppled = 2;
    scene.syncFromMechanisms(m);
    expect(fallenCollider?.active).toBe(true);
    expect(fallingCollider?.active).toBe(true);
    expect(fallenMesh?.visible).toBe(true);
    expect(fallingMesh?.rotation.z).toBeLessThan(-0.7);

    // Set-back reset to 0: both colliders deactivate and meshes reset
    m.escapeKingsToppled = 0;
    scene.syncFromMechanisms(m);
    expect(fallenCollider?.active).toBe(false);
    expect(fallingCollider?.active).toBe(false);
    expect(fallenMesh?.visible).toBe(false);
    expect(fallingMesh?.rotation.z).toBeCloseTo(0, 6);

    scene.dispose();
  });
});
