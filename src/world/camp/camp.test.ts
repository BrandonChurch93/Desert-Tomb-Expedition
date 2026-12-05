// Unit tests for src/world/camp (Phase 4 · Area 1: The dig camp).
// Verifies determinism, rough/preview/film budgets, world/layout.json Area 1 bounds and props,
// canyon gap clearance, stand-in flags, deterministic update(t) animation, and clean disposal.

import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import layoutData from '../../../world/layout.json';
import showcaseConfig from '../../../config/showcase.json';
import {
  buildCampUnit,
  CAMP_AREA_ID,
  CAMP_BUDGET,
  CAMP_DEFAULT_SEED,
  CAMP_OIL_LAMP,
  CAMP_UNIT,
} from './index';
import { CAMP_CANYON_OPENING, CAMP_MAP_TABLE, CAMP_OPEN_CRATE, CAMP_TENT } from './spec';
import { EXTERIOR_HORIZON_SUN_GAP, exteriorHorizonSunGapWeight, lowerExteriorHorizonAtSunGap } from '../exterior/horizonLoader';

interface LayoutAreaJson {
  id: string;
  bounds: { min: number[]; max: number[] };
  floor_level: number;
  fires: Array<{ name: string; p: number[]; state: string }>;
}

const area1 = (layoutData.areas as unknown as LayoutAreaJson[]).find(
  (a) => String(a.id) === CAMP_AREA_ID,
)!;

function collectMeshes(group: THREE.Group): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) out.push(obj);
  });
  return out;
}

describe('src/world/camp (Phase 4 · Area 1 Expedition Camp)', () => {
  it('builds 100% deterministically for the same seed and tier', () => {
    const a = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const b = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });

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

    // update(t) is also deterministic for identical t
    a.update(4.25);
    b.update(4.25);
    const lampA = a.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    const lampB = b.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    expect(lampA.intensity).toBe(lampB.intensity);

    const hazeA = a.group.getObjectByName('camp_desert_haze_wisps')!;
    const hazeB = b.group.getObjectByName('camp_desert_haze_wisps')!;
    expect(hazeA.position.toArray()).toEqual(hazeB.position.toArray());

    a.dispose();
    b.dispose();
  });

  it('produces distinct deterministic procedural detail for different seeds', () => {
    const a = buildCampUnit({ seed: 1922, tier: 'rough' });
    const b = buildCampUnit({ seed: 7777, tier: 'rough' });

    const pebblesA = a.group.getObjectByName('camp_desert_pebbles') as THREE.Mesh;
    const pebblesB = b.group.getObjectByName('camp_desert_pebbles') as THREE.Mesh;
    const posA = pebblesA.geometry.attributes.position as THREE.BufferAttribute;
    const posB = pebblesB.geometry.attributes.position as THREE.BufferAttribute;

    expect(posA.count).toBe(posB.count);
    expect(posA.getX(0)).not.toBe(posB.getX(0));

    a.dispose();
    b.dispose();
  });

  it('stays well within rough and film triangle, draw-call, and texture budgets', () => {
    const rough = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const film = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'film' });

    const roughStats = rough.getBudgetStats();
    const filmStats = film.getBudgetStats();
    const configRough = showcaseConfig.budgets.rough;

    expect(roughStats.withinRoughBudget).toBe(true);
    expect(roughStats.triangles).toBeGreaterThan(2_000);
    expect(roughStats.triangles).toBeLessThanOrEqual(configRough.triangles);
    expect(roughStats.triangles).toBeLessThanOrEqual(CAMP_BUDGET.rough.maxTriangles);
    expect(roughStats.drawCalls).toBeGreaterThan(10);
    expect(roughStats.drawCalls).toBeLessThanOrEqual(configRough.drawCalls);
    expect(roughStats.textureMb).toBeGreaterThan(0);
    expect(roughStats.textureMb).toBeLessThanOrEqual(configRough.textureMb);

    expect(filmStats.triangles).toBeGreaterThan(roughStats.triangles);
    expect(filmStats.triangles).toBeLessThanOrEqual(CAMP_BUDGET.film.maxTriangles);
    expect(filmStats.drawCalls).toBeLessThanOrEqual(CAMP_BUDGET.film.maxDrawCalls);
    expect(filmStats.textureMb).toBeGreaterThan(roughStats.textureMb);
    expect(filmStats.textureMb).toBeLessThanOrEqual(CAMP_BUDGET.film.maxTextureMb);

    rough.dispose();
    film.dispose();
  });

  it('matches world/layout.json Area 1 floor level, prop placements, lamp fire point, and canyon gap', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    camp.group.updateMatrixWorld(true);

    // Tent sits on the sand floor y = -1.2 and rises to y = +1.2 around CAMP_TENT.centre
    const tentMesh = camp.group.getObjectByName('camp_tent_canvas') as THREE.Mesh;
    const tentBox = new THREE.Box3().setFromObject(tentMesh);
    expect(tentBox.min.y).toBeCloseTo(area1.floor_level, 1);
    expect(tentBox.max.y).toBeCloseTo(CAMP_TENT.centre[1] + CAMP_TENT.size[1] * 0.5, 1);
    const tentCenter = tentBox.getCenter(new THREE.Vector3());
    expect(Math.hypot(tentCenter.x - CAMP_TENT.centre[0], tentCenter.z - CAMP_TENT.centre[2])).toBeLessThan(0.5);

    // Map table feet rest on y = -1.2 and tabletop sits at y = -0.45
    const tableMesh = camp.group.getObjectByName('camp_map_table') as THREE.Mesh;
    const tableBox = new THREE.Box3().setFromObject(tableMesh);
    expect(tableBox.min.y).toBeCloseTo(area1.floor_level, 1);
    expect(tableBox.max.y).toBeCloseTo(CAMP_MAP_TABLE.centre[1] + CAMP_MAP_TABLE.size[1] * 0.5, 1);

    // Open crate straw sits inside CAMP_OPEN_CRATE location
    const strawMesh = camp.group.getObjectByName('camp_open_crate_straw') as THREE.Mesh;
    const strawCenter = new THREE.Box3().setFromObject(strawMesh).getCenter(new THREE.Vector3());
    expect(
      Math.hypot(strawCenter.x - CAMP_OPEN_CRATE.centre[0], strawCenter.z - CAMP_OPEN_CRATE.centre[2]),
    ).toBeLessThan(0.35);

    // Oil lamp light sits at exact layout.json fire point [24.36, -0.2, 52.154] and burns on arrival (SP14)
    const lampLight = camp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    expect(lampLight).toBeDefined();
    expect(lampLight.intensity).toBeGreaterThan(0);
    expect(lampLight.position.x).toBeCloseTo(area1.fires[0].p[0], 3);
    expect(lampLight.position.y).toBeCloseTo(area1.fires[0].p[1], 3);
    expect(lampLight.position.z).toBeCloseTo(area1.fires[0].p[2], 3);
    expect(lampLight.position.x).toBeCloseTo(CAMP_OIL_LAMP.firePoint[0], 3);

    // Red rock cliffs span the canyon mouth backdrop without enclosing the camp apron
    const cliffsMesh = camp.group.getObjectByName('camp_red_rock_cliffs') as THREE.Mesh;
    const cliffsBox = new THREE.Box3().setFromObject(cliffsMesh);
    expect(cliffsBox.max.y).toBeGreaterThan(20);
    expect(cliffsBox.min.x).toBeLessThan(CAMP_CANYON_OPENING.centre[0]);
    expect(cliffsBox.max.x).toBeGreaterThan(CAMP_CANYON_OPENING.centre[0]);

    camp.dispose();
  });

  it('tags every code-staged mesh as a stand-in with unit = camp', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const meshes = collectMeshes(camp.group);
    expect(meshes.length).toBeGreaterThanOrEqual(20);

    for (const mesh of meshes) {
      expect(mesh.userData.isStandIn).toBe(true);
      expect(mesh.userData.standin).toBe(true);
      expect(mesh.userData.unit).toBe(CAMP_UNIT);
      expect(mesh.userData.areaId).toBe(CAMP_AREA_ID);
      expect(typeof mesh.userData.partId).toBe('string');
      expect((mesh.userData.partId as string).startsWith('camp.')).toBe(true);
    }

    camp.dispose();
  });

  it('animates lamp flicker and desert haze purely as a function of t and disposes cleanly', () => {
    const camp = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    const lamp = camp.group.getObjectByName('camp_oil_lamp_light') as THREE.PointLight;
    const haze = camp.group.getObjectByName('camp_desert_haze_wisps')!;

    camp.update(0.0);
    const lamp0 = lamp.intensity;
    const hazeX0 = haze.position.x;

    camp.update(1.75);
    const lamp1 = lamp.intensity;
    const hazeX1 = haze.position.x;

    expect(lamp1).not.toBe(lamp0);
    expect(hazeX1).not.toBe(hazeX0);

    // Returning to t = 0 reproduces exact initial state (no cumulative drift)
    camp.update(0.0);
    expect(lamp.intensity).toBe(lamp0);
    expect(haze.position.x).toBe(hazeX0);

    expect(() => camp.dispose()).not.toThrow();
  });

  it('lowers the far horizon only at the sun\'s bearings from the camera of S01, and only far away (camp round 4, ruling 1)', () => {
    const g = EXTERIOR_HORIZON_SUN_GAP;
    const at = (bearingDeg: number, distM: number): [number, number] => [
      g.fromXZ[0] + Math.sin((bearingDeg * Math.PI) / 180) * distM,
      g.fromXZ[1] + Math.cos((bearingDeg * Math.PI) / 180) * distM,
    ];
    // full in the window, far away
    expect(exteriorHorizonSunGapWeight(...at(177, 130))).toBeCloseTo(1, 6);
    // nothing nearer than nearM, nothing outside the window's soft edges
    expect(exteriorHorizonSunGapWeight(...at(177, g.nearM - 1))).toBe(0);
    expect(exteriorHorizonSunGapWeight(...at(g.bearingFromDeg - g.fadeLowDeg - 0.5, 130))).toBe(0);
    expect(exteriorHorizonSunGapWeight(...at(g.bearingToDeg + g.fadeHighDeg + 0.5, 130))).toBe(0);
    expect(exteriorHorizonSunGapWeight(...at(90, 130))).toBe(0);
    expect(exteriorHorizonSunGapWeight(...at(0, 130))).toBe(0);

    // a mesa 36 m high at 130 m keeps keepShare of its height in the window; the same mesa elsewhere is not moved
    const [ax, az] = at(177, 130);
    const [bx, bz] = at(120, 130);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute([ax, g.baseY + 36, az, bx, g.baseY + 36, bz, ax, g.baseY - 2, az], 3));
    expect(lowerExteriorHorizonAtSunGap(geom)).toBe(1);
    const pos = geom.getAttribute('position');
    expect(pos.getY(0)).toBeCloseTo(g.baseY + 36 * g.keepShare, 4);
    // (positions are stored as 32-bit floats: compared to four places)
    expect(pos.getY(1)).toBeCloseTo(g.baseY + 36, 4);
    expect(pos.getY(2)).toBeCloseTo(g.baseY - 2, 4);
    geom.dispose();
  });
});
