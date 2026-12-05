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
import { EXTERIOR_HORIZON_SUN_GAP, exteriorHorizonSunGapTopAt, lowerExteriorHorizonAtSunGap } from '../exterior/horizonLoader';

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

  it('cuts the far horizon down in level terraces at the sun\'s bearings from the camera of S01, and only far away (camp rounds 4 and 5)', () => {
    const g = EXTERIOR_HORIZON_SUN_GAP;
    const at = (bearingDeg: number, distM: number): [number, number] => [
      g.fromXZ[0] + Math.sin((bearingDeg * Math.PI) / 180) * distM,
      g.fromXZ[1] + Math.cos((bearingDeg * Math.PI) / 180) * distM,
    ];
    const last = g.terraces[g.terraces.length - 1];
    // the lowest terrace in the window, far away; each terrace outward stands higher; one level in each band
    expect(exteriorHorizonSunGapTopAt(...at(177, 130))).toBe(g.terraces[0].topY);
    expect(exteriorHorizonSunGapTopAt(...at(g.bearingFromDeg + 0.2, 120))).toBe(g.terraces[0].topY);
    expect(exteriorHorizonSunGapTopAt(...at(g.bearingFromDeg - 1, 130))).toBe(g.terraces[1].topY);
    expect(exteriorHorizonSunGapTopAt(...at(g.bearingToDeg + 2.5, 130))).toBe(g.terraces[2].topY);
    for (let i = 1; i < g.terraces.length; i++) {
      expect(g.terraces[i].topY).toBeGreaterThan(g.terraces[i - 1].topY);
      expect(g.terraces[i].outDeg).toBeGreaterThan(g.terraces[i - 1].outDeg);
    }
    // nothing nearer than nearM, nothing outside the last terrace
    expect(exteriorHorizonSunGapTopAt(...at(177, g.nearM - 1))).toBe(Infinity);
    expect(exteriorHorizonSunGapTopAt(...at(g.bearingFromDeg - last.outDeg - 0.5, 130))).toBe(Infinity);
    expect(exteriorHorizonSunGapTopAt(...at(g.bearingToDeg + last.outDeg + 0.5, 130))).toBe(Infinity);
    expect(exteriorHorizonSunGapTopAt(...at(90, 130))).toBe(Infinity);
    expect(exteriorHorizonSunGapTopAt(...at(0, 130))).toBe(Infinity);

    // a wall of the mesa 36 m high, 130 m off, running across the whole gap and out of it on both sides
    const b0 = g.bearingFromDeg - last.outDeg - 4;
    const b1 = g.bearingToDeg + last.outDeg + 4;
    const [ax, az] = at(b0, 130);
    const [bx, bz] = at(b1, 130);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute([ax, 0, az, bx, 0, bz, bx, 36, bz, ax, 36, az], 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geom.setIndex([0, 1, 2, 0, 2, 3]);
    expect(lowerExteriorHorizonAtSunGap(geom)).toBe(2);
    const pos = geom.getAttribute('position');
    const uv = geom.getAttribute('uv');
    expect(uv.count).toBe(pos.count);
    const bearing = (x: number, z: number) => {
      const b = (Math.atan2(x - g.fromXZ[0], z - g.fromXZ[1]) * 180) / Math.PI;
      return b < 0 ? b + 360 : b;
    };
    const idx = geom.getIndex()!;
    let lowestTop = Infinity;
    let stepFaces = 0;
    for (let t = 0; t < idx.count; t += 3) {
      const ids = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
      const ys = ids.map((i) => pos.getY(i));
      const bs = ids.map((i) => bearing(pos.getX(i), pos.getZ(i)));
      // no vertex stands above the top of its band (a vertex on a band's edge may stand at either band's top)
      ids.forEach((i, k) => {
        const [x, z] = at(bs[k] - 0.01, 130);
        const [x2, z2] = at(bs[k] + 0.01, 130);
        expect(ys[k]).toBeLessThanOrEqual(Math.max(exteriorHorizonSunGapTopAt(x, z), exteriorHorizonSunGapTopAt(x2, z2)) + 1e-3);
      });
      // inside the gap every edge is level or upright: nothing slants (a slanted edge would change both its height and its bearing)
      const mid = (bs[0] + bs[1] + bs[2]) / 3;
      if (mid > g.bearingFromDeg - last.outDeg && mid < g.bearingToDeg + last.outDeg) {
        for (let k = 0; k < 3; k++) {
          const dy = Math.abs(ys[k] - ys[(k + 1) % 3]);
          const db = Math.abs(bs[k] - bs[(k + 1) % 3]);
          const inside = (b: number) => b > g.bearingFromDeg - last.outDeg + 0.01 && b < g.bearingToDeg + last.outDeg - 0.01;
          // the wall's own diagonal is the one slanted edge that was baked; it survives only under the lowest top
          if (dy > 1e-3 && db > 1e-3 && inside(bs[k]) && inside(bs[(k + 1) % 3])) expect(Math.max(ys[k], ys[(k + 1) % 3])).toBeLessThanOrEqual(last.topY + 1e-3);
        }
      }
      if (mid > g.bearingFromDeg && mid < g.bearingToDeg) lowestTop = Math.min(lowestTop, Math.max(...ys));
      // a step's upright face (all three corners at one bearing) shows at each height the rock the wall has at that
      // height (here v = height / 36), so its drawn layers lie level
      if (Math.max(...bs) - Math.min(...bs) < 1e-6 && Math.max(...ys) - Math.min(...ys) > 1e-3) {
        stepFaces++;
        for (const i of ids) expect(Math.abs(uv.getY(i) - pos.getY(i) / 36)).toBeLessThan(1e-3);
      }
    }
    expect(lowestTop).toBeLessThanOrEqual(g.terraces[0].topY + 1e-3);
    expect(stepFaces).toBeGreaterThan(0);
    // outside the gap the wall keeps its full height
    let full = 0;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 35.9) full++;
    expect(full).toBeGreaterThanOrEqual(2);
    geom.dispose();

    // a mesh that does not reach the gap is left exactly as it was
    const [cx, cz] = at(90, 130);
    const [dx, dz] = at(95, 130);
    const other = new THREE.BufferGeometry();
    other.setAttribute('position', new THREE.Float32BufferAttribute([cx, 0, cz, dx, 0, dz, dx, 36, dz], 3));
    expect(lowerExteriorHorizonAtSunGap(other)).toBe(0);
    expect(other.getAttribute('position').count).toBe(3);
    expect(other.getIndex()).toBeNull();
    other.dispose();
  });
});
