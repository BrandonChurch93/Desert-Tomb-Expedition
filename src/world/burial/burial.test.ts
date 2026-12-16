// Unit tests for src/world/burial (Phase 4 · Area 8 Burial Chamber & Sarcophagus):
// Verifies deterministic seeded builds, rough/preview/film budgets, Area 8 layout bounds,
// horizontal sliding sarcophagus lid + hero mask pickup controls, stand-in flags, and dispose().

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildBurialUnit,
  BURIAL_AREA_ID,
  BURIAL_BUDGET,
  BURIAL_SARCOPHAGUS,
  BURIAL_UNIT,
  type BurialTier,
} from './index';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area8 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === BURIAL_AREA_ID,
)!;

describe('src/world/burial (Phase 4 · Area 8 Burial Chamber & Sarcophagus)', () => {
  it('keeps drifting dust fine and fire-dependent without reducing the film particle count', () => {
    const unit = buildBurialUnit({ seed: 8080, tier: 'film', firesLit: false });
    try {
      const mesh = unit.group.getObjectByName('burial_dust_motes');
      expect(mesh).toBeInstanceOf(THREE.InstancedMesh);
      if (!(mesh instanceof THREE.InstancedMesh)) throw new Error('Missing dust instances');
      expect(mesh.count).toBe(84);
      expect(mesh.visible).toBe(true);
      expect(mesh.scale.x).toBe(0);
      unit.setFiresLit(true);
      unit.update(1.25);
      expect(mesh.visible).toBe(true);
      expect(mesh.scale.x).toBe(1);
      expect(mesh.material).toBeInstanceOf(THREE.MeshBasicMaterial);
      expect((mesh.material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.24);
      const matrix = new THREE.Matrix4();
      const scale = new THREE.Vector3();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        scale.setFromMatrixScale(matrix);
        for (const axis of scale.toArray()) {
          expect(axis).toBeGreaterThanOrEqual(0.0028 - 1e-8);
          expect(axis).toBeLessThanOrEqual(0.0065 + 1e-8);
        }
      }
      unit.setFiresLit(false);
      expect(mesh.visible).toBe(true);
      expect(mesh.scale.x).toBe(0);
    } finally {
      unit.dispose();
    }
  });

  it('builds deterministically for the same seed and tier with identical geometry, lights, and update(t)', () => {
    const a = buildBurialUnit({ seed: 8080, tier: 'rough' });
    const b = buildBurialUnit({ seed: 8080, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());
    expect(a.meshes.map((m) => m.name)).toEqual(b.meshes.map((m) => m.name));
    expect(a.lights.length).toBe(4);
    expect(b.lights.length).toBe(4);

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

    a.update(4.125);
    b.update(4.125);
    for (let i = 0; i < a.lights.length; i++) {
      expect(a.lights[i].intensity).toBe(b.lights[i].intensity);
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within unit budgets and budgets.rough across rough, preview, and film tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: BurialTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildBurialUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.tier).toBe(tier);
      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(BURIAL_BUDGET.unitMaxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(BURIAL_BUDGET.unitMaxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(BURIAL_BUDGET.unitMaxTextureMb);

      unit.dispose();
    }
  });

  it('matches world/layout.json Area 8 bounds for floor, ceiling, walls, dais, sarcophagus, and props', () => {
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(unit.meshes.map((m) => [m.name, m]));

    // Floor slab: x ∈ [-3.125, 3.125], top y = -3.5, z ∈ [-112.5, -105.0]
    const floorBox = new THREE.Box3().setFromObject(byName.get('burial_floor_sandstone')!);
    expect(floorBox.min.x).toBeCloseTo(area8.bounds.min[0], 3);
    expect(floorBox.max.x).toBeCloseTo(area8.bounds.max[0], 3);
    expect(floorBox.max.y).toBeCloseTo(area8.floor_level, 3);
    expect(floorBox.min.z).toBeCloseTo(area8.bounds.min[2], 3);
    expect(floorBox.max.z).toBeCloseTo(area8.bounds.max[2], 3);

    // Star ceiling cap spans Area 8 footprint and rises to y = 0.7+
    const ceilBox = new THREE.Box3().setFromObject(byName.get('burial_star_ceiling_and_band')!);
    expect(ceilBox.min.x).toBeCloseTo(area8.bounds.min[0], 2);
    expect(ceilBox.max.x).toBeCloseTo(area8.bounds.max[0], 2);
    expect(ceilBox.max.y).toBeGreaterThanOrEqual(area8.bounds.max[1]);
    expect(ceilBox.min.z).toBeCloseTo(area8.bounds.min[2], 2);
    expect(ceilBox.max.z).toBeCloseTo(area8.bounds.max[2], 2);

    // Sarcophagus box sits on the dais at y ∈ [-3.0, -2.25]
    const sarcBox = new THREE.Box3().setFromObject(byName.get('burial_sarcophagus_box')!);
    expect(sarcBox.min.y).toBeCloseTo(-3.0, 2);
    expect(sarcBox.max.y).toBeCloseTo(-2.25, 2);
    expect(sarcBox.min.x).toBeGreaterThan(area8.bounds.min[0]);
    expect(sarcBox.max.x).toBeLessThan(area8.bounds.max[0]);

    // Interior props stay inside Area 8 bounds
    for (const propName of [
      'burial_dais_stone',
      'burial_canopic_jars_alabaster',
      'burial_chests_wood',
      'burial_treasure_bronze',
      'burial_braziers_iron',
      'burial_coin_heaps',
    ]) {
      const mesh = byName.get(propName);
      expect(mesh).toBeDefined();
      const box = new THREE.Box3().setFromObject(mesh!);
      expect(box.min.x).toBeGreaterThanOrEqual(area8.bounds.min[0] - 0.15);
      expect(box.max.x).toBeLessThanOrEqual(area8.bounds.max[0] + 0.15);
      expect(box.min.y).toBeGreaterThanOrEqual(area8.floor_level - 0.05);
      expect(box.max.y).toBeLessThanOrEqual(area8.bounds.max[1] + 0.05);
      expect(box.min.z).toBeGreaterThanOrEqual(area8.bounds.min[2] - 0.15);
      expect(box.max.z).toBeLessThanOrEqual(area8.bounds.max[2] + 0.15);
    }

    unit.dispose();
  });

  it('slides the stone sarcophagus lid horizontally without falling and supports mask pickup + fire flicker', () => {
    const unit = buildBurialUnit({ seed: 7, tier: 'rough', firesLit: true });
    const [restX, restY, restZ] = BURIAL_SARCOPHAGUS.lidRestCentre;

    // Rest state (frac = 0)
    expect(unit.sarcophagusLid.position.x).toBeCloseTo(restX, 5);
    expect(unit.sarcophagusLid.position.y).toBeCloseTo(restY, 5);
    expect(unit.sarcophagusLid.position.z).toBeCloseTo(restZ, 5);
    expect(unit.sarcophagusLid.rotation.x).toBe(0);
    expect(unit.sarcophagusLid.rotation.z).toBe(0);

    // Halfway slide (frac = 0.5)
    unit.setLidSlide(0.5);
    expect(unit.sarcophagusLid.position.x).toBeCloseTo(
      restX + BURIAL_SARCOPHAGUS.lidMaxSlideX * 0.5,
      5,
    );
    expect(unit.sarcophagusLid.position.y).toBeCloseTo(restY, 5);
    expect(unit.sarcophagusLid.position.z).toBeCloseTo(restZ, 5);

    // Full slide (frac = 1.0) & clamping above 1 / below 0
    unit.setLidSlide(1.5);
    expect(unit.sarcophagusLid.position.x).toBeCloseTo(
      restX + BURIAL_SARCOPHAGUS.lidMaxSlideX,
      5,
    );
    expect(unit.sarcophagusLid.position.y).toBeCloseTo(restY, 5);
    expect(unit.sarcophagusLid.rotation.x).toBe(0);
    expect(unit.sarcophagusLid.rotation.z).toBe(0);

    unit.setLidSlide(-0.4);
    expect(unit.sarcophagusLid.position.x).toBeCloseTo(restX, 5);

    // Hero gold burial mask pickup toggle
    expect(unit.maskGroup.visible).toBe(true);
    unit.setMaskTaken(true);
    expect(unit.maskGroup.visible).toBe(false);
    unit.setMaskTaken(false);
    expect(unit.maskGroup.visible).toBe(true);

    // Fire light flicker & SP5 dark-start toggle
    const samples: number[] = [];
    for (const t of [0, 0.2, 0.55, 1.3, 2.4]) {
      unit.update(t);
      samples.push(unit.lights[0].intensity);
    }
    expect(Math.min(...samples)).toBeGreaterThan(2.5);
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(0.05);

    unit.setFiresLit(false);
    for (const l of unit.lights) {
      expect(l.visible).toBe(true);
      expect(l.intensity).toBe(0);
    }

    expect(() => unit.dispose()).not.toThrow();
  });

  it('tags group, sub-groups, and every code-staged mesh as stand-ins', () => {
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    expect(unit.group.userData.isStandIn).toBe(true);
    expect(unit.group.userData.standin).toBe(true);
    expect(unit.group.userData.unit).toBe(BURIAL_UNIT);
    expect(unit.group.userData.areaId).toBe(BURIAL_AREA_ID);

    let meshCount = 0;
    unit.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        expect(obj.userData.isStandIn).toBe(true);
        expect(obj.userData.standin).toBe(true);
        expect(obj.userData.unit).toBe(BURIAL_UNIT);
        expect(obj.userData.areaId).toBe(BURIAL_AREA_ID);
      }
    });
    expect(meshCount).toBe(unit.meshes.length);
    expect(meshCount).toBe(unit.getBudgetStats().drawCalls);

    unit.dispose();
  });

  it('pins sand vent trickles and dust motes with explicit non-zero renderOrder and depthWrite=false (Ruling 538ck)', () => {
    const unit = buildBurialUnit({ seed: 1, tier: 'rough' });
    const trickle = unit.group.getObjectByName('burial_sand_vents_trickle') as THREE.Mesh | undefined;
    const motes = unit.group.getObjectByName('burial_dust_motes') as THREE.InstancedMesh | undefined;

    expect(trickle).toBeDefined();
    expect(motes).toBeDefined();
    expect(trickle!.renderOrder).toBe(4);
    expect(motes!.renderOrder).toBe(6);

    const trickleMat = trickle!.material as THREE.MeshStandardMaterial;
    const motesMat = motes!.material as THREE.MeshBasicMaterial;
    expect(trickleMat.transparent).toBe(true);
    expect(trickleMat.depthWrite).toBe(false);
    expect(motesMat.transparent).toBe(true);
    expect(motesMat.depthWrite).toBe(false);

    unit.dispose();
  });
});
