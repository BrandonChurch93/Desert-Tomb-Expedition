// Camp / canyon ground, round 3: the fill at the bend, measured from its own points.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { campGroundHeight } from './ground';
import {
  BEND_FILL_CLEAR,
  BEND_FILL_UNDER,
  CAMP_GROUND_BEND_FILL_MESH,
  bendFillHeight,
  bendFillReach,
  bentSideX,
  buildCampBendFill,
  buildCampBendFillMesh,
} from './groundBendFill';
import { campGroundTone, straightStripUv } from './groundSurface';

const FLOOR = -1.2;
const S = Math.sin((35 * Math.PI) / 180);
const C = Math.cos((35 * Math.PI) / 180);

describe('camp ground round 3: the fill at the bend', () => {
  const g = buildCampBendFill();
  const pos = g.getAttribute('position');

  it('lies wholly outside both slabs: past the court slab’s end and clear of the bent slab’s sides', () => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      expect(z).toBeGreaterThanOrEqual(22);
      const side = x * C - (z - 22) * S;
      expect(Math.abs(side) - 1.25).toBeGreaterThan(BEND_FILL_CLEAR - 1e-6);
    }
    expect(bentSideX(0, true)).toBeCloseTo(1.25 / C, 9);
    expect(bentSideX(0.5, false)).toBeCloseTo((-1.25 + 0.5 * S) / C, 9);
  });

  it('is never level with a walked surface nor over one, and meets the end face within a millimetre of its top', () => {
    let atFace = 0;
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeLessThanOrEqual(FLOOR - BEND_FILL_UNDER + 1e-6);
      if (pos.getZ(i) === 22 && Math.abs(pos.getX(i)) <= 3.5) {
        atFace++;
        expect(pos.getY(i)).toBeGreaterThan(FLOOR - 0.001);
      }
    }
    expect(atFace).toBeGreaterThan(30);
  });

  it('fills the trough the apron leaves at the face, and goes under the apron at its far edge and past the corners', () => {
    for (const x of [-3.4, -3, -2.6, -2.2, -1.8, 1.8, 2.2, 2.6, 3, 3.4]) {
      // at the face the apron is 3 cm under the slab's top: the fill stands over it there
      expect(bendFillHeight(x, 22.01) - campGroundHeight(x, 22.01)).toBeGreaterThan(0.02);
      // at its far edge it is under the apron
      const reach = bendFillReach(x);
      expect(reach).toBeGreaterThan(0.44);
      expect(reach).toBeLessThan(0.76);
      expect(bendFillHeight(x, 22 + reach)).toBeLessThan(campGroundHeight(x, 22 + reach) - 0.004);
    }
    for (let dz = 0; dz <= 0.75; dz += 0.05) {
      for (const x of [-3.75, 3.75]) expect(bendFillHeight(x, 22 + dz)).toBeLessThan(campGroundHeight(x, 22 + dz) - 0.004);
    }
    // every point of its outer rim is under the apron
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      if (z >= 22.75 - 1e-6 || Math.abs(x) >= 3.75 - 1e-6) expect(pos.getY(i)).toBeLessThan(campGroundHeight(x, z) - 0.004);
    }
  });

  it('faces up, is small, and wears the court slab’s mapping and the strip’s colour at the face', () => {
    const normal = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const color = g.getAttribute('color');
    for (let i = 0; i < pos.count; i++) {
      expect(normal.getY(i)).toBeGreaterThan(0.9);
      const [u, v] = straightStripUv(pos.getX(i), pos.getZ(i));
      expect(uv.getX(i)).toBeCloseTo(u, 5);
      expect(uv.getY(i)).toBeCloseTo(v, 5);
      const tone = campGroundTone(pos.getX(i), pos.getZ(i));
      expect(color.getZ(i)).toBeCloseTo(tone[2], 5);
    }
    expect(g.getIndex()!.count / 3).toBe(2 * 20 * 12 * 2);
    expect(campGroundTone(2.5, 22.05)[2]).toBeLessThan(1.3);
  });

  it('is a mesh of the sand row, casting no shadow, in the material it is given', () => {
    const material = new THREE.MeshStandardMaterial();
    const mesh = buildCampBendFillMesh(material);
    expect(mesh.name).toBe(CAMP_GROUND_BEND_FILL_MESH);
    expect(mesh.material).toBe(material);
    expect(mesh.castShadow).toBe(false);
    expect(mesh.receiveShadow).toBe(true);
    expect(mesh.userData.partId).toBe('camp.dunes-and-sand-ground');
    mesh.geometry.dispose();
    material.dispose();
  });
});
