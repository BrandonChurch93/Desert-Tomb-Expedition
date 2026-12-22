// Unit tests for src/world/front (Phase 4 · Area 2: The canyon and the tomb front).
// Verifies deterministic build, triangle/draw-call/texture budgets, bounding boxes matching
// world/layout.json Area 2, entrySlab + sealSocket vertical sync, update(t), and stand-in flags.

import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import { BlockoutScene } from '../../scenes/blockout';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import * as campLoader from '../camp/loader';
import {
  applyFrontCanyonShadow,
  createFrontMaterials,
  readFrontEscapeNightBlend,
  setFrontMaterialNightBlend,
} from './materials';
import { createFrontTextureAtlas } from './textures';
import { collectMeshInventory, isPartStandIn, syncStandInFlags } from '../../parts/register';
import { FRONT_EXIT_HAZE_HANDLE_PART_ID } from './spec';
import {
  buildFrontUnit,
  FRONT_AREA_ID,
  FRONT_BUDGET,
  FRONT_SOLIDS,
  FRONT_UNIT,
  type FrontTier,
} from './index';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
}

const area2 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === FRONT_AREA_ID,
)!;

function collectMeshes(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) out.push(obj);
  });
  return out;
}

describe('src/world/front (Phase 4 · Area 2 Tomb Entrance / Front)', () => {
  it('builds deterministically for the same seed and tier across geometry, stats, and update(t)', () => {
    const a = buildFrontUnit({ seed: 42, tier: 'rough' });
    const b = buildFrontUnit({ seed: 42, tier: 'rough' });

    expect(a.getBudgetStats()).toEqual(b.getBudgetStats());

    const meshesA = collectMeshes(a.group);
    const meshesB = collectMeshes(b.group);
    expect(meshesA.map((m) => m.name)).toEqual(meshesB.map((m) => m.name));

    for (let i = 0; i < meshesA.length; i++) {
      const posA = meshesA[i].geometry.attributes.position as THREE.BufferAttribute;
      const posB = meshesB[i].geometry.attributes.position as THREE.BufferAttribute;
      expect(posA.count).toBe(posB.count);
      for (const idx of [0, Math.floor(posA.count / 2), posA.count - 1]) {
        expect(posA.getX(idx)).toBe(posB.getX(idx));
        expect(posA.getY(idx)).toBe(posB.getY(idx));
        expect(posA.getZ(idx)).toBe(posB.getZ(idx));
      }
    }

    // update(t) must be pure & deterministic for any timestamp
    a.update(3.25);
    b.update(3.25);
    for (let i = 0; i < meshesA.length; i++) {
      expect(meshesA[i].position.toArray()).toEqual(meshesB[i].position.toArray());
      expect(meshesA[i].scale.toArray()).toEqual(meshesB[i].scale.toArray());
    }

    a.dispose();
    b.dispose();
  });

  it('stays well within budgets.rough (triangles, draw calls, texture MB) across all tiers', () => {
    const roughBudget = showcaseConfig.budgets.rough;
    const tiers: FrontTier[] = ['rough', 'preview', 'film'];

    for (const tier of tiers) {
      const unit = buildFrontUnit({ seed: 1, tier });
      const stats = unit.getBudgetStats();

      expect(stats.triangles).toBeGreaterThan(2_000);
      expect(stats.triangles).toBeLessThanOrEqual(roughBudget.triangles);
      expect(stats.triangles).toBeLessThanOrEqual(FRONT_BUDGET.maxTriangles);

      expect(stats.drawCalls).toBeGreaterThan(0);
      expect(stats.drawCalls).toBeLessThanOrEqual(roughBudget.drawCalls);
      expect(stats.drawCalls).toBeLessThanOrEqual(FRONT_BUDGET.maxDrawCalls);

      expect(stats.textureMb).toBeGreaterThan(0);
      expect(stats.textureMb).toBeLessThanOrEqual(roughBudget.textureMb);
      expect(stats.textureMb).toBeLessThanOrEqual(FRONT_BUDGET.maxTextureMb);

      expect(stats.lights).toBe(0);
      unit.dispose();
    }
  });

  it('matches world/layout.json Area 2 bounds, entrySlab geometry, sealSocket placement, and seated figures', () => {
    const unit = buildFrontUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const byName = new Map(collectMeshes(unit.group).map((m) => [m.name, m]));

    // Canyon & court floor spans x ∈ [-3.5, 5.7+], top at floor_level (-1.2), z from 0 to ~29.6
    const groundBox = new THREE.Box3().setFromObject(byName.get('front_canyon_court_ground')!);
    expect(groundBox.min.x).toBeCloseTo(area2.bounds.min[0], 2);
    expect(groundBox.min.z).toBeCloseTo(area2.bounds.min[2], 2);
    expect(groundBox.max.y).toBeGreaterThanOrEqual(area2.floor_level - 0.05);
    expect(groundBox.max.y).toBeLessThanOrEqual(area2.floor_level + 0.1);
    expect(groundBox.max.z).toBeGreaterThan(28.0);

    // Massive stone entry slab door: centre [0, 1.6, 0.15], size [1.2, 3.2, 0.3]
    expect(unit.entrySlab.name).toBe('front_entry_slab');
    expect(unit.entrySlab.position.x).toBeCloseTo(FRONT_SOLIDS.entrySlab.centre[0], 4);
    expect(unit.entrySlab.position.y).toBeCloseTo(FRONT_SOLIDS.entrySlab.centre[1], 4);
    expect(unit.entrySlab.position.z).toBeCloseTo(FRONT_SOLIDS.entrySlab.centre[2], 4);

    // Measure slab geometry bounds directly (without child sealSocket protrusion)
    unit.entrySlab.geometry.computeBoundingBox();
    const slabSize = new THREE.Vector3();
    unit.entrySlab.geometry.boundingBox!.getSize(slabSize);
    expect(slabSize.x).toBeCloseTo(FRONT_SOLIDS.entrySlab.size[0], 2);
    expect(slabSize.y).toBeCloseTo(FRONT_SOLIDS.entrySlab.size[1], 2);
    expect(slabSize.z).toBeCloseTo(FRONT_SOLIDS.entrySlab.size[2], 1);

    // Bronze sun-disc seal socket: world rest centre [0, 0.9, 0.32], outer ray ring ~0.9 m across
    const socketWorldPos = new THREE.Vector3();
    unit.sealSocket.getWorldPosition(socketWorldPos);
    expect(socketWorldPos.x).toBeCloseTo(FRONT_SOLIDS.sealSocket.worldCentre[0], 3);
    expect(socketWorldPos.y).toBeCloseTo(FRONT_SOLIDS.sealSocket.worldCentre[1], 3);
    expect(socketWorldPos.z).toBeCloseTo(FRONT_SOLIDS.sealSocket.worldCentre[2], 3);

    const socketBox = new THREE.Box3().setFromObject(unit.sealSocket);
    const socketSize = new THREE.Vector3();
    socketBox.getSize(socketSize);
    expect(socketSize.x).toBeCloseTo(FRONT_SOLIDS.sealSocket.outerDiameter, 1);
    expect(socketSize.y).toBeCloseTo(FRONT_SOLIDS.sealSocket.outerDiameter, 1);

    // Star frieze & winged solar lintel relief sit above the 3.2 m doorway
    const reliefBox = new THREE.Box3().setFromObject(byName.get('front_star_frieze_and_solar_lintel')!);
    expect(reliefBox.min.y).toBeGreaterThan(3.0);
    expect(reliefBox.max.y).toBeLessThan(3.85);
    expect(reliefBox.max.x - reliefBox.min.x).toBeGreaterThan(3.5);

    // Seated guardian figures flank the doorway inside court bounds
    const guardianBox = new THREE.Box3().setFromObject(byName.get('front_seated_guardians')!);
    expect(guardianBox.min.x).toBeGreaterThanOrEqual(-2.4);
    expect(guardianBox.max.x).toBeLessThanOrEqual(2.4);
    expect(guardianBox.min.y).toBeCloseTo(area2.floor_level, 1);
    expect(guardianBox.max.y).toBeGreaterThan(2.2);

    unit.dispose();
  });

  it('syncs sealSocket vertically when entrySlab travels 3.2 m down into the floor', () => {
    const unit = buildFrontUnit({ seed: 1, tier: 'rough' });
    unit.group.updateMatrixWorld(true);

    const restPos = new THREE.Vector3();
    unit.sealSocket.getWorldPosition(restPos);
    expect(restPos.y).toBeCloseTo(0.9, 4);

    // Simulate mechanism openProgress = 1.0 (door slab travels 3.2 m straight down)
    unit.entrySlab.position.y = FRONT_SOLIDS.entrySlab.centre[1] - FRONT_SOLIDS.entrySlab.travelDownM;
    unit.group.updateMatrixWorld(true);

    const openPos = new THREE.Vector3();
    unit.sealSocket.getWorldPosition(openPos);
    expect(openPos.y).toBeCloseTo(0.9 - 3.2, 4);

    unit.dispose();
  });

  it('tags every code-staged mesh as a stand-in with unit="front" and areaId="2"', () => {
    const unit = buildFrontUnit({ seed: 7, tier: 'rough' });
    const meshes = collectMeshes(unit.group);
    expect(meshes.length).toBeGreaterThan(8);

    for (const mesh of meshes) {
      expect(mesh.userData.isStandIn).toBe(true);
      expect(mesh.userData.standin).toBe(true);
      expect(mesh.userData.unit).toBe(FRONT_UNIT);
      expect(mesh.userData.areaId).toBe(FRONT_AREA_ID);
    }

    // Verify update(t) animates sand wisps cleanly without NaN
    const wisp = meshes.find((m) => m.name === 'front_sand_wisp_1')!;
    expect(wisp).toBeDefined();
    unit.update(0.0);
    const y0 = wisp.position.y;
    unit.update(1.2);
    const y1 = wisp.position.y;
    expect(Number.isFinite(y0)).toBe(true);
    expect(Number.isFinite(y1)).toBe(true);
    expect(y1).not.toBe(y0);

    expect(() => unit.dispose()).not.toThrow();
  });

  it('the canyon exit haze handle draws nothing, belongs to a built row, and is not counted as a stand-in (Ruling 538mi item 4)', () => {
    const unit = buildFrontUnit({ seed: 7, tier: 'rough' });
    const handle = unit.group.getObjectByName('front_canyon_exit_haze');
    // Escape's night code and its test look for a Mesh of this exact name that shows by day.
    expect(handle).toBeInstanceOf(THREE.Mesh);
    const mesh = handle as THREE.Mesh;
    expect(mesh.visible).toBe(true);
    // nothing is drawn with it: no triangle, and a material that writes neither colour nor depth
    expect(mesh.geometry.drawRange.count).toBe(0);
    expect(mesh.geometry.getIndex()).toBeNull();
    const mat = mesh.material as THREE.MeshBasicMaterial;
    expect(mat.name).toBe('front_canyon_exit_haze_mat');
    expect(mat.colorWrite).toBe(false);
    expect(mat.depthWrite).toBe(false);
    // no other mesh of the unit is drawn with that material
    expect(collectMeshes(unit.group).filter((m) => m.material === mat)).toEqual([mesh]);
    // its row is a built row of parts/PARTS.json
    expect(mesh.userData.partId).toBe(FRONT_EXIT_HAZE_HANDLE_PART_ID);
    expect(isPartStandIn(FRONT_EXIT_HAZE_HANDLE_PART_ID)).toBe(false);
    // the register's own stamp and count (King 1's functions, as the page runs them)
    syncStandInFlags(unit.group);
    expect(mesh.userData.isStandIn).toBe(false);
    expect(mesh.userData.standin).toBe(false);
    const rows = collectMeshInventory(unit.group);
    expect(rows.filter((r) => r.rawLabel === 'front_canyon_exit_haze')).toEqual([]);
    expect(rows.filter((r) => r.resolvedPartId === null && r.standInCount > 0).map((r) => r.rawLabel)).not.toContain('front_canyon_exit_haze');
    unit.dispose();
  });

  it('keeps front_door_slab_hero y synced to entrySlab y on syncFromMechanisms() at 0, 0.5 and 1', async () => {
    const heroGroup = new THREE.Group();
    const heroDoorMat = new THREE.MeshStandardMaterial();
    const heroDoorGeo = new THREE.BoxGeometry(1.2, 3.2, 0.3);
    const heroDoorSlab = new THREE.Mesh(heroDoorGeo, heroDoorMat);
    heroDoorSlab.name = 'front_door_slab_hero';
    heroDoorSlab.position.set(0, FRONT_SOLIDS.entrySlab.centre[1], FRONT_SOLIDS.entrySlab.centre[2]);
    heroGroup.add(heroDoorSlab);

    const stubHero: campLoader.LoadedCampHeroUnit = {
      unit: 'front',
      group: heroGroup,
      meshesByName: new Map([['front_door_slab_hero', heroDoorSlab]]),
      dispose: () => {
        heroDoorGeo.dispose();
        heroDoorMat.dispose();
      },
    };

    const hadWindow = 'window' in globalThis;
    const prevWindow = (globalThis as Record<string, unknown>).window;
    if (!hadWindow) {
      (globalThis as Record<string, unknown>).window = { location: { search: '' } };
    }
    const spy = vi.spyOn(campLoader, 'loadCampAreaHero').mockImplementation(async (unit) => {
      if (unit === 'front') return stubHero;
      return {
        unit,
        group: new THREE.Group(),
        meshesByName: new Map(),
        dispose: () => {},
      };
    });

    const blockout = new BlockoutScene(1);
    try {
      await blockout.frontUnit.assetsReady;
      const mech = createInitialMechanismState(1);
      for (const progress of [0, 0.5, 1]) {
        mech.tombDoorOpenProgress = progress;
        blockout.syncFromMechanisms(mech);
        expect(heroDoorSlab.position.y).toBeCloseTo(blockout.frontUnit.entrySlab.position.y, 6);
        expect(heroDoorSlab.position.y).toBeCloseTo(
          FRONT_SOLIDS.entrySlab.centre[1] - progress * FRONT_SOLIDS.entrySlab.travelDownM,
          6,
        );
      }
    } finally {
      blockout.dispose();
      spy.mockRestore();
      if (!hadWindow) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
    }
  });

  it('syncs facade night-grade uniform from scene.userData.escapeNightBlend without altering day shader (Ruling 538gg)', () => {
    const scene = new THREE.Scene();
    const unit = buildFrontUnit({ seed: 1 });
    scene.add(unit.group);

    expect(readFrontEscapeNightBlend(unit.group)).toBe(0);

    const mat = new THREE.MeshLambertMaterial({ name: 'test_facade_night' });
    applyFrontCanyonShadow(mat, 'canyonShadowOnly', 'facade');
    const uniform = mat.userData.frontNightBlendUniform as { value: number } | undefined;
    expect(uniform).toBeDefined();
    expect(uniform?.value).toBe(0);

    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: '#include <common>\n#include <worldpos_vertex>\n',
      fragmentShader: '#include <common>\n#include <tonemapping_fragment>\n#include <dithering_fragment>\n',
    };
    mat.onBeforeCompile(shader as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    expect(shader.uniforms.uFrontNightBlend).toBe(uniform);
    expect(shader.fragmentShader).toContain('uniform float uFrontNightBlend;');
    expect(shader.fragmentShader).toContain('canyonTint = mix(canyonTint, vec3(1.0), uFrontNightBlend);');
    expect(shader.fragmentShader).toContain('vec3(0.60, 0.72, 1.02)');
    expect(shader.fragmentShader).toContain('#include <dithering_fragment>');

    scene.userData.escapeNightBlend = 0.65;
    expect(readFrontEscapeNightBlend(unit.group)).toBeCloseTo(0.65, 6);
    setFrontMaterialNightBlend(mat, readFrontEscapeNightBlend(unit.group));
    expect(uniform?.value).toBeCloseTo(0.65, 6);

    const atlas = createFrontTextureAtlas(1, 'rough');
    const frontMats = createFrontMaterials(atlas);
    const carvedUniform = frontMats.carvedSandstone.userData.frontNightBlendUniform as { value: number } | undefined;
    const reliefUniform = frontMats.carvedReliefLight.userData.frontNightBlendUniform as { value: number } | undefined;
    expect(carvedUniform?.value).toBe(0);
    expect(reliefUniform?.value).toBe(0);
    setFrontMaterialNightBlend(frontMats.carvedSandstone, readFrontEscapeNightBlend(unit.group));
    setFrontMaterialNightBlend(frontMats.carvedReliefLight, readFrontEscapeNightBlend(unit.group));
    expect(carvedUniform?.value).toBeCloseTo(0.65, 6);
    expect(reliefUniform?.value).toBeCloseTo(0.65, 6);

    unit.update(1.0);
    scene.userData.escapeNightBlend = 0;
    unit.update(2.0);
    setFrontMaterialNightBlend(frontMats.carvedSandstone, readFrontEscapeNightBlend(unit.group));
    expect(carvedUniform?.value).toBe(0);

    frontMats.dispose();
    atlas.dispose();
    mat.dispose();
    unit.dispose();
  });
});
