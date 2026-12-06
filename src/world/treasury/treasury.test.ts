// Unit tests for src/world/treasury (Phase 4 · Area 4a Side Treasury):
// Verifies deterministic seeded builds, rough/preview/film budgets, layout bounds matching
// world/layout.json Area 4a, stand-in flags, flickering wall sconce update(t), and interactive states.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildTreasuryUnit,
  TREASURY_AREA_ID,
  TREASURY_BUDGET,
  TREASURY_UNIT,
  type TreasuryTier,
} from './index';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area4a = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === TREASURY_AREA_ID,
)!;

describe('src/world/treasury (Phase 4 · Area 4a Side Treasury)', () => {
  it('builds deterministically for the same seed and tier with identical geometry, lights, and update(t)', () => {
    const a = buildTreasuryUnit({ seed: 42, tier: 'rough' });
    const b = buildTreasuryUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(1);
    expect(b.lights.length).toBe(1);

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

    a.update(3.25);
    b.update(3.25);
    expect(a.lights[0].intensity).toBe(b.lights[0].intensity);
    expect(a.lights[0].visible).toBe(true);

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough and unit targets across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: TreasuryTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildTreasuryUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.tier).toBe(tier);
      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(TREASURY_BUDGET.unitMaxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(TREASURY_BUDGET.unitMaxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(TREASURY_BUDGET.unitMaxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 4a bounding boxes for floor, ceiling, walls, and interior props', () => {
    const unit = buildTreasuryUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Floor slab: x ∈ [5.6, 11.6], top y = -3.5, z ∈ [-42.25, -37.25]
    const floorBox = new THREE.Box3().setFromObject(byName.get('treasury_floor_limestone')!);
    expect(floorBox.min.x).toBeCloseTo(area4a.bounds.min[0], 3);
    expect(floorBox.max.x).toBeCloseTo(area4a.bounds.max[0], 3);
    expect(floorBox.max.y).toBeCloseTo(area4a.floor_level, 3);
    expect(floorBox.min.z).toBeCloseTo(area4a.bounds.min[2], 3);
    expect(floorBox.max.z).toBeCloseTo(area4a.bounds.max[2], 3);

    // Rough rock ceiling: x ∈ [5.6, 11.6], underside y = -0.9, z ∈ [-42.25, -37.25]
    const ceilBox = new THREE.Box3().setFromObject(byName.get('treasury_ceiling_rock')!);
    expect(ceilBox.min.x).toBeCloseTo(area4a.bounds.min[0], 3);
    expect(ceilBox.max.x).toBeCloseTo(area4a.bounds.max[0], 3);
    expect(ceilBox.min.y).toBeCloseTo(area4a.bounds.max[1], 3);
    expect(ceilBox.min.z).toBeCloseTo(area4a.bounds.min[2], 3);
    expect(ceilBox.max.z).toBeCloseTo(area4a.bounds.max[2], 3);

    // Carved north relief wall at z = -42.4 (inner face -42.25)
    const carvedBox = new THREE.Box3().setFromObject(byName.get('treasury_wall_carved')!);
    expect(carvedBox.min.x).toBeCloseTo(area4a.bounds.min[0], 3);
    expect(carvedBox.max.x).toBeCloseTo(area4a.bounds.max[0], 3);
    expect(carvedBox.min.y).toBeCloseTo(area4a.bounds.min[1], 3);
    expect(carvedBox.max.y).toBeCloseTo(area4a.bounds.max[1], 3);

    // Chests, gold offerings, amphorae, and bronze artifacts sit inside room bounds
    for (const propName of [
      'treasury_chests_wood',
      'treasury_gold_offerings',
      'treasury_clay_amphorae',
      'treasury_bronze_artifacts',
      'treasury_toppled_statue',
    ]) {
      const mesh = byName.get(propName);
      expect(mesh).toBeDefined();
      const box = new THREE.Box3().setFromObject(mesh!);
      expect(box.min.x).toBeGreaterThanOrEqual(area4a.bounds.min[0] - 0.1);
      expect(box.max.x).toBeLessThanOrEqual(area4a.bounds.max[0] + 0.1);
      expect(box.min.y).toBeGreaterThanOrEqual(area4a.floor_level - 0.05);
      expect(box.max.y).toBeLessThanOrEqual(area4a.bounds.max[1] + 0.05);
      expect(box.min.z).toBeGreaterThanOrEqual(area4a.bounds.min[2] - 0.1);
      expect(box.max.z).toBeLessThanOrEqual(area4a.bounds.max[2] + 0.1);
    }

    unit.dispose();
  });

  it('tags group and every code-staged mesh as stand-ins (userData.isStandIn = true, unit = treasury)', () => {
    const unit = buildTreasuryUnit({ seed: 1, tier: 'rough' });
    expect(unit.group.userData.isStandIn).toBe(true);
    expect(unit.group.userData.standin).toBe(true);
    expect(unit.group.userData.unit).toBe(TREASURY_UNIT);
    expect(unit.group.userData.areaId).toBe(TREASURY_AREA_ID);

    let meshCount = 0;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(TREASURY_UNIT);
        expect(obj.userData.areaId).toBe(TREASURY_AREA_ID);
      }
    });
    expect(meshCount).toBe(unit.meshes.length);
    unit.dispose();
  });

  it('animates the flickering wall sconce via update(t) and supports SP5/SP8 interactive controls', () => {
    const unit = buildTreasuryUnit({ seed: 7, tier: 'rough', sconceLit: true });
    const intensities: number[] = [];
    for (const t of [0, 0.15, 0.42, 1.1, 2.75]) {
      unit.update(t);
      intensities.push(unit.lights[0].intensity);
    }
    // Flicker varies across time while staying strictly positive
    expect(Math.min(...intensities)).toBeGreaterThan(1.5);
    expect(Math.max(...intensities) - Math.min(...intensities)).toBeGreaterThan(0.05);

    // SP5 dark-start toggle extinguishes sconce light and flame cleanly
    unit.setSconceLit(false);
    expect(unit.lights[0].visible).toBe(false);
    expect(unit.lights[0].intensity).toBe(0);

    // SP8 hero chest lid opens to 100 degrees and wall dust veil clears when brushed
    const lidPivot = unit.group.getObjectByName('treasury_hero_chest_lid_pivot')!;
    const dustVeil = unit.group.getObjectByName('treasury_wall_dust_veil')!;
    expect(lidPivot.rotation.z).toBeCloseTo(0, 5);
    expect(dustVeil.visible).toBe(true);

    unit.setChestOpen(1);
    unit.setWallBrushed(true);
    expect(lidPivot.rotation.z).toBeCloseTo((-100 * Math.PI) / 180, 5);
    expect(dustVeil.visible).toBe(false);

    // SP8 scorpion jewel taken state hides both gold body and lapis inlay cleanly
    const jewelGold = unit.group.getObjectByName('treasury_gold_scorpion_jewel')!;
    const jewelLapis = unit.group.getObjectByName('treasury_gold_scorpion_jewel_lapis')!;
    expect(jewelGold.visible).toBe(true);
    expect(jewelLapis.visible).toBe(true);
    unit.setJewelTaken(true);
    expect(jewelGold.visible).toBe(false);
    expect(jewelLapis.visible).toBe(false);
    unit.setJewelTaken(false);
    expect(jewelGold.visible).toBe(true);
    expect(jewelLapis.visible).toBe(true);

    unit.dispose();
  });
});
