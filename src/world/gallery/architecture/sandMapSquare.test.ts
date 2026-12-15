// Guard: the sand drifts' maps are laid in square tiles. The sheet as it ships lays one tile 8.8 m across the hall and
// 3.5 m along it, so every grain and ripple painted in the maps was drawn out 2.5 times across the hall; seen low and
// near (the sand at the foot of the plinths in the gallery and scorpion views) the grain read as short hairs lying
// across the hall, like a hide. The hall now makes the tile reach as far across the hall as along it when it loads
// the sheet.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { laySandMapsSquare } from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');

/** The sand sheet as it ships: points, both sets of map coordinates and triangles of `sand.glb`, read from the file. */
function shippedSandSheet(): THREE.BufferGeometry {
  const file = readFileSync(resolve(REPO_ROOT, 'public/assets/gallery/architecture/sand.glb'));
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as {
    meshes: {
      primitives: { attributes: { POSITION: number; TEXCOORD_0: number; TEXCOORD_1: number }; indices: number }[];
    }[];
    accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[];
    bufferViews: { byteOffset?: number }[];
  };
  const binStart = 20 + jsonLength + 8;
  const floats = (accessor: number, perPoint: number): Float32Array => {
    const a = json.accessors[accessor]!;
    expect(a.componentType, 'the sheet holds 32-bit floats').toBe(5126);
    const start = binStart + (json.bufferViews[a.bufferView]!.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const out = new Float32Array(a.count * perPoint);
    for (let i = 0; i < out.length; i++) out[i] = file.readFloatLE(start + i * 4);
    return out;
  };
  const primitive = json.meshes[0]!.primitives[0]!;
  const corners = json.accessors[primitive.indices]!;
  expect(corners.componentType, 'triangle corners are 16-bit numbers').toBe(5123);
  const cornersStart = binStart + (json.bufferViews[corners.bufferView]!.byteOffset ?? 0) + (corners.byteOffset ?? 0);
  const index = new Uint16Array(corners.count);
  for (let i = 0; i < index.length; i++) index[i] = file.readUInt16LE(cornersStart + i * 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(floats(primitive.attributes.POSITION, 3), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(floats(primitive.attributes.TEXCOORD_0, 2), 2));
  geometry.setAttribute('uv1', new THREE.BufferAttribute(floats(primitive.attributes.TEXCOORD_1, 2), 2));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

/**
 * How far one tile of the maps reaches on the ground in every triangle of a sheet (m): across the hall (along x) and
 * along it (along z), each as [least, most]. Triangles with no area seen from above are left out.
 */
function tileReach(geometry: THREE.BufferGeometry): {
  across: [number, number];
  along: [number, number];
  counted: number;
} {
  const p = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  const index = geometry.getIndex()!;
  const across: [number, number] = [Infinity, -Infinity];
  const along: [number, number] = [Infinity, -Infinity];
  let counted = 0;
  for (let t = 0; t < index.count; t += 3) {
    const a = index.getX(t);
    const b = index.getX(t + 1);
    const c = index.getX(t + 2);
    const x1 = p.getX(b) - p.getX(a);
    const z1 = p.getZ(b) - p.getZ(a);
    const x2 = p.getX(c) - p.getX(a);
    const z2 = p.getZ(c) - p.getZ(a);
    const det = x1 * z2 - x2 * z1;
    if (Math.abs(det) < 1e-7) continue;
    const u1 = uv.getX(b) - uv.getX(a);
    const u2 = uv.getX(c) - uv.getX(a);
    const v1 = uv.getY(b) - uv.getY(a);
    const v2 = uv.getY(c) - uv.getY(a);
    const uPerX = (u1 * z2 - u2 * z1) / det;
    const uPerZ = (x1 * u2 - x2 * u1) / det;
    const vPerX = (v1 * z2 - v2 * z1) / det;
    const vPerZ = (x1 * v2 - x2 * v1) / det;
    // the maps run straight with the hall: u only across it, v only along it
    expect(Math.abs(uPerZ)).toBeLessThan(1e-3);
    expect(Math.abs(vPerX)).toBeLessThan(1e-3);
    const reachAcross = 1 / Math.abs(uPerX);
    const reachAlong = 1 / Math.abs(vPerZ);
    across[0] = Math.min(across[0], reachAcross);
    across[1] = Math.max(across[1], reachAcross);
    along[0] = Math.min(along[0], reachAlong);
    along[1] = Math.max(along[1], reachAlong);
    counted++;
  }
  return { across, along, counted };
}

/** A small flat sheet whose map tile reaches `acrossM` across the hall and `alongM` along it. */
function smallSheet(acrossM: number, alongM: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (const z of [0, 1.75, 3.5]) {
    for (const x of [-4.4, -2.2, 2.2, 4.4]) {
      positions.push(x, 0.1, z);
      uvs.push((x + 4.4) / acrossM, 1 - z / alongM);
    }
  }
  const index: number[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const a = row * 4 + col;
      index.push(a, a + 4, a + 1, a + 1, a + 4, a + 5);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(index);
  return geometry;
}

describe("the sand drifts' maps are laid in square tiles", () => {
  it('the sheet as it ships draws its maps out about 2.5 times across the hall, and the hall lays them square', () => {
    const sheet = shippedSandSheet();
    const shipped = tileReach(sheet);
    expect(shipped.counted).toBeGreaterThan(1000);
    // as shipped: 8.8 m across the hall, 3.5 m along it, in every triangle
    expect(shipped.across[0]).toBeCloseTo(8.8, 2);
    expect(shipped.across[1]).toBeCloseTo(8.8, 2);
    expect(shipped.along[0]).toBeCloseTo(3.5, 2);
    expect(shipped.along[1]).toBeCloseTo(3.5, 2);

    const stretch = laySandMapsSquare(sheet);
    expect(stretch).toBeCloseTo(8.8 / 3.5, 3);
    const laid = tileReach(sheet);
    expect(laid.counted).toBe(shipped.counted);
    // as laid: the tile reaches as far across the hall as along it, in every triangle, to within 1 mm in 3.5 m
    expect(laid.across[0]).toBeCloseTo(3.5, 2);
    expect(laid.across[1]).toBeCloseTo(3.5, 2);
    expect(laid.along[0]).toBeCloseTo(3.5, 2);
    expect(laid.along[1]).toBeCloseTo(3.5, 2);
    expect(Math.abs(laid.across[1] / laid.along[0] - 1)).toBeLessThan(1e-3);
    expect(Math.abs(laid.across[0] / laid.along[1] - 1)).toBeLessThan(1e-3);
  });

  it('only the first set of map coordinates changes, and only across the hall', () => {
    const sheet = shippedSandSheet();
    const before = shippedSandSheet();
    const stretch = laySandMapsSquare(sheet);
    expect(Array.from(sheet.getAttribute('position').array)).toEqual(Array.from(before.getAttribute('position').array));
    // the second set carries the sheet's baked light and stays as shipped
    expect(Array.from(sheet.getAttribute('uv1').array)).toEqual(Array.from(before.getAttribute('uv1').array));
    expect(Array.from(sheet.getIndex()!.array)).toEqual(Array.from(before.getIndex()!.array));
    const uv = sheet.getAttribute('uv');
    const was = before.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      expect(uv.getY(i)).toBe(was.getY(i));
      expect(uv.getX(i)).toBeCloseTo(was.getX(i) * stretch, 5);
    }
  });

  it('laying it a second time changes nothing', () => {
    const sheet = shippedSandSheet();
    laySandMapsSquare(sheet);
    const once = Array.from(sheet.getAttribute('uv').array);
    expect(laySandMapsSquare(sheet)).toBe(1);
    expect(Array.from(sheet.getAttribute('uv').array)).toEqual(once);
  });

  it('a square sheet is left alone, and one that is not is made square whichever way it is drawn out', () => {
    const square = smallSheet(3.5, 3.5);
    const squareWas = Array.from(square.getAttribute('uv').array);
    expect(laySandMapsSquare(square)).toBe(1);
    expect(Array.from(square.getAttribute('uv').array)).toEqual(squareWas);

    const wide = smallSheet(8.8, 3.5);
    expect(laySandMapsSquare(wide)).toBeCloseTo(8.8 / 3.5, 5);
    expect(tileReach(wide).across[0]).toBeCloseTo(3.5, 4);
    expect(tileReach(wide).across[1]).toBeCloseTo(3.5, 4);

    const narrow = smallSheet(2, 3.5);
    expect(laySandMapsSquare(narrow)).toBeCloseTo(2 / 3.5, 5);
    expect(tileReach(narrow).across[0]).toBeCloseTo(3.5, 4);
    expect(tileReach(narrow).along[0]).toBeCloseTo(3.5, 4);

    // a sheet with no map coordinates, or no points, is left alone
    const bare = new THREE.BufferGeometry();
    bare.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]), 3));
    expect(laySandMapsSquare(bare)).toBe(1);
  });

  it('the hall lays the sand square as it loads the sheet, before it sets up the sand shader', () => {
    const calls = loaderSource.match(/laySandMapsSquare\(geom\);/g) ?? [];
    expect(calls, 'called once, on the loaded sheet').toHaveLength(1);
    expect(loaderSource).toMatch(
      /if \(partName === 'sand'\) \{\s*(?:\/\/[^\n]*\n\s*)*laySandMapsSquare\(geom\);\s*applySandEdgeFeather\(material\);/,
    );
  });
});
