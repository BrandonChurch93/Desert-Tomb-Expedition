// Unit tests for src/world/pillars (Phase 4 · Area 4 Hall of Pillars):
// Verifies deterministic seeded builds, rough/preview/film budgets, layout bounds matching
// world/layout.json Area 4, stand-in flags, flickering trough fires via update(t), and interactive states.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildPillarsUnit,
  PILLARS_AREA_ID,
  PILLARS_BUDGET,
  PILLARS_FAR_DOOR,
  PILLARS_UNIT,
  type PillarsTier,
} from './index';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area4 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === PILLARS_AREA_ID,
)!;

describe('src/world/pillars (Phase 4 · Area 4 Hall of Pillars)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, lights, and update(t)', () => {
    const a = buildPillarsUnit({ seed: 404, tier: 'rough' });
    const b = buildPillarsUnit({ seed: 404, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(5);
    expect(b.lights.length).toBe(5);

    for (let i = 0; i < a.meshes.length; i++) {
      const posA = a.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = b.meshes[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    a.update(2.45);
    b.update(2.45);
    for (let i = 0; i < a.lights.length; i++) {
      expect(a.lights[i].intensity).toBe(b.lights[i].intensity);
      expect(a.lights[i].visible).toBe(b.lights[i].visible);
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough and unit targets across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: PillarsTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildPillarsUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.tier).toBe(tier);
      expect(stats.triangles).toBeGreaterThan(4_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(PILLARS_BUDGET.unitMaxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(PILLARS_BUDGET.unitMaxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(PILLARS_BUDGET.unitMaxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 4 bounding boxes for floor, ceiling, columns, and interior props', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Hall floor: x ∈ [-5, 5], top y = -3.5, z ∈ [-53, -28]
    const floorBox = new THREE.Box3().setFromObject(byName.get('pillars_floor_sandstone')!);
    expect(floorBox.min.x).toBeCloseTo(area4.bounds.min[0], 3);
    expect(floorBox.max.x).toBeCloseTo(area4.bounds.max[0], 3);
    expect(floorBox.max.y).toBeCloseTo(area4.floor_level, 3);
    expect(floorBox.min.z).toBeCloseTo(area4.bounds.min[2], 3);
    expect(floorBox.max.z).toBeCloseTo(area4.bounds.max[2], 3);

    // Hall ceiling + beams: spans x ∈ [-5, 5], z ∈ [-53, -28], top of ceiling at 5.8
    const ceilBox = new THREE.Box3().setFromObject(byName.get('pillars_ceiling_stone')!);
    expect(ceilBox.min.x).toBeCloseTo(area4.bounds.min[0], 3);
    expect(ceilBox.max.x).toBeCloseTo(area4.bounds.max[0], 3);
    expect(ceilBox.max.y).toBeGreaterThanOrEqual(area4.bounds.max[1]);
    expect(ceilBox.min.z).toBeCloseTo(area4.bounds.min[2], 3);
    expect(ceilBox.max.z).toBeCloseTo(area4.bounds.max[2], 3);

    // 8 gilded columns rise from plinth top (-3.0) to ceiling underside (+5.5)
    const colBox = new THREE.Box3().setFromObject(byName.get('pillars_gilded_columns')!);
    expect(colBox.min.y).toBeCloseTo(area4.floor_level + 0.5, 2);
    expect(colBox.max.y).toBeCloseTo(area4.bounds.max[1], 2);
    expect(colBox.min.x).toBeGreaterThanOrEqual(area4.bounds.min[0] - 0.35);
    expect(colBox.max.x).toBeLessThanOrEqual(area4.bounds.max[0] + 0.35);

    // Oil beds, bronze stands/braziers, sand drifts, and iron sconces sit inside Area 4 bounds
    for (const propName of [
      'pillars_oil_beds',
      'pillars_bronze_stands_and_braziers',
      'pillars_iron_sconces',
      'pillars_sand_drifts',
    ]) {
      const mesh = byName.get(propName);
      expect(mesh).toBeDefined();
      const box = new THREE.Box3().setFromObject(mesh!);
      expect(box.min.x).toBeGreaterThanOrEqual(area4.bounds.min[0] - 0.1);
      expect(box.max.x).toBeLessThanOrEqual(area4.bounds.max[0] + 0.1);
      expect(box.min.y).toBeGreaterThanOrEqual(area4.floor_level - 0.1);
      expect(box.max.y).toBeLessThanOrEqual(area4.bounds.max[1] + 0.1);
      expect(box.min.z).toBeGreaterThanOrEqual(area4.bounds.min[2] - 0.1);
      expect(box.max.z).toBeLessThanOrEqual(area4.bounds.max[2] + 0.1);
    }

    unit.dispose();
  });

  it('tags group and every code-staged mesh as stand-ins (userData.isStandIn = true, unit = pillars, areaId = 4)', () => {
    const unit = buildPillarsUnit({ seed: 1, tier: 'rough' });
    expect(unit.group.userData.isStandIn).toBe(true);
    expect(unit.group.userData.standin).toBe(true);
    expect(unit.group.userData.unit).toBe(PILLARS_UNIT);
    expect(unit.group.userData.areaId).toBe(PILLARS_AREA_ID);

    let meshCount = 0;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(PILLARS_UNIT);
        expect(obj.userData.areaId).toBe(PILLARS_AREA_ID);
      }
    });
    expect(meshCount).toBe(unit.meshes.length);
    unit.dispose();
  });

  it('animates trough fire flicker via update(t) and supports SP5/SP17 interactive controls and dispose()', () => {
    const unit = buildPillarsUnit({ seed: 7, tier: 'rough', troughsLit: true, beamActive: true });
    const intensities: number[] = [];
    for (const t of [0, 0.18, 0.45, 1.15, 2.65]) {
      unit.update(t);
      intensities.push(unit.lights[1].intensity);
    }
    expect(Math.min(...intensities)).toBeGreaterThan(2.0);
    expect(Math.max(...intensities) - Math.min(...intensities)).toBeGreaterThan(0.05);

    // SP5/SP17 dark-start: extinguish oil troughs cleanly while roof hole light remains
    unit.setTroughsLit(false);
    expect(unit.lights[0].visible).toBe(true);
    expect(unit.lights[1].visible).toBe(false);
    expect(unit.lights[1].intensity).toBe(0);

    // Far door sliding leaves open sideways by 1.4 m each
    const leftPivot = unit.group.getObjectByName('pillars_far_door_left_pivot')!;
    const rightPivot = unit.group.getObjectByName('pillars_far_door_right_pivot')!;
    expect(leftPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafLeftCentre[0], 5);
    expect(rightPivot.position.x).toBeCloseTo(PILLARS_FAR_DOOR.leafRightCentre[0], 5);
    unit.setFarDoorOpen(1);
    expect(leftPivot.position.x).toBeCloseTo(
      PILLARS_FAR_DOOR.leafLeftCentre[0] - PILLARS_FAR_DOOR.slideDistanceM,
      5,
    );
    expect(rightPivot.position.x).toBeCloseTo(
      PILLARS_FAR_DOOR.leafRightCentre[0] + PILLARS_FAR_DOOR.slideDistanceM,
      5,
    );

    // Mirror pivot turns cleanly
    unit.setMirrorAngle(0, 0.75);
    const mirror0Pivot = unit.group.getObjectByName('pillars_mirror_near_right_pivot')!;
    expect(mirror0Pivot.rotation.y).toBeCloseTo(0.75, 5);

    // Escape night switches roof light to cool moonlight and turns off sun-driven mirror beam
    const beamMesh = unit.group.getObjectByName('pillars_mirror_beams')!;
    expect(beamMesh.visible).toBe(true);
    unit.setEscapeNight(true);
    expect(beamMesh.visible).toBe(false);
    expect(unit.lights[0].intensity).toBeLessThan(1.0);

    unit.dispose();
  });

  it('keeps mirror faces, mirror rims, and far solar seal dark when unsolved and lights them when solved', () => {
    const unit = buildPillarsUnit({ seed: 42, tier: 'rough', troughsLit: false, beamActive: false });
    const sealLeft = unit.group.getObjectByName('pillars_sun_seal_left') as THREE.Mesh;
    const sealRight = unit.group.getObjectByName('pillars_sun_seal_right') as THREE.Mesh;
    const sealGlow = unit.group.getObjectByName('pillars_seal_hit_glow') as THREE.Mesh;
    const mirrorBezel = unit.group.getObjectByName('pillars_mirror_bezels') as THREE.InstancedMesh;
    const mirrorFace = unit.group.getObjectByName('pillars_mirror_faces') as THREE.InstancedMesh;

    expect(sealLeft).toBeTruthy();
    expect(sealRight).toBeTruthy();
    expect(sealGlow).toBeTruthy();
    expect(mirrorBezel).toBeTruthy();
    expect(mirrorFace).toBeTruthy();
    expect(mirrorBezel.count).toBe(4);
    expect(mirrorFace.count).toBe(4);

    const sealMat = sealLeft.material as THREE.MeshStandardMaterial;
    const rimMat = mirrorBezel.material as THREE.MeshStandardMaterial;
    const faceMat = mirrorFace.material as THREE.MeshStandardMaterial;

    // Unsolved dark state: zero emissive on seal and mirrors, glow plane hidden, reflective bronze setup present
    expect(sealMat.emissiveIntensity).toBe(0);
    expect(rimMat.emissiveIntensity).toBe(0);
    expect(faceMat.emissiveIntensity).toBe(0);
    expect(faceMat.metalness).toBeGreaterThanOrEqual(0.9);
    expect(faceMat.roughness).toBeLessThanOrEqual(0.12);
    expect(rimMat.metalness).toBeGreaterThanOrEqual(0.8);
    expect(unit.group.getObjectByName('pillars_mirror_env_camera')).toBeTruthy();
    expect(sealGlow.visible).toBe(false);

    // Solved state (far door shut): seal warms under beam without flattening hammered relief, mirrors stay physical reflective bronze, glow visible
    unit.setBeamActive(true);
    expect(sealMat.emissiveIntensity).toBeGreaterThan(0.3);
    expect(sealMat.emissiveIntensity).toBeLessThan(0.6);
    expect(sealMat.metalness).toBeGreaterThanOrEqual(0.9);
    expect(rimMat.emissiveIntensity).toBe(0);
    expect(faceMat.emissiveIntensity).toBeLessThanOrEqual(0.1);
    expect(sealGlow.visible).toBe(true);

    // Opening the far door hides the stationary hit-glow plane while the two seal halves slide apart
    unit.setFarDoorOpen(1);
    expect(sealGlow.visible).toBe(false);

    unit.dispose();
  });
});
