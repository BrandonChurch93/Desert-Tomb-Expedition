// Guard: the sand drifts' sheet does not fold over itself where the sand shader slides its lip toward the middle of
// the hall. Between the plinths the sheet dips to 12-20 mm just behind a lip crest of 35-45 mm; the shader took
// those low spots for lip and slid them about 0.4 m inward, past the crest in front of them, so triangles turned
// over and showed as pale wedges with straight hard edges in the sand (plain in the lower corners of the scorpion
// view). The hall now fills those low spots to the lip height as it loads the sheet.

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applySandEdgeFeather, fillSandDipsBehindLipCrest, SAND_LIP_HEIGHT_M } from './loader';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');
const loaderSource = readFileSync(resolve(HERE, 'loader.ts'), 'utf8');

/** The sand sheet as it ships: the points and triangles of `sand.glb`, read straight from the file. */
function shippedSandSheet(): THREE.BufferGeometry {
  const file = readFileSync(resolve(REPO_ROOT, 'public/assets/gallery/architecture/sand.glb'));
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as {
    meshes: { primitives: { attributes: { POSITION: number }; indices: number }[] }[];
    accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[];
    bufferViews: { byteOffset?: number }[];
  };
  const binStart = 20 + jsonLength + 8;
  const startOf = (accessor: number): number => {
    const a = json.accessors[accessor]!;
    return binStart + (json.bufferViews[a.bufferView]!.byteOffset ?? 0) + (a.byteOffset ?? 0);
  };
  const primitive = json.meshes[0]!.primitives[0]!;
  const points = json.accessors[primitive.attributes.POSITION]!;
  const corners = json.accessors[primitive.indices]!;
  expect(points.componentType, 'positions are 32-bit floats').toBe(5126);
  expect(corners.componentType, 'triangle corners are 16-bit numbers').toBe(5123);
  const positions = new Float32Array(points.count * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = file.readFloatLE(startOf(primitive.attributes.POSITION) + i * 4);
  const index = new Uint16Array(corners.count);
  for (let i = 0; i < index.length; i++) index[i] = file.readUInt16LE(startOf(primitive.indices) + i * 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

/** A small sheet with the fault in it: four rows of rim, crest, a low spot behind the crest, and the drift's body. */
function smallSheetWithDip(): THREE.BufferGeometry {
  const across = [
    [2.1, -0.004],
    [2.5, 0.036],
    [2.65, 0.012],
    [2.95, 0.09],
    [3.4, 0.2],
  ] as const;
  const rows = 4;
  const positions: number[] = [];
  for (let row = 0; row < rows; row++) for (const [x, y] of across) positions.push(-x, y, row * 0.49);
  const index: number[] = [];
  for (let row = 0; row + 1 < rows; row++) {
    for (let col = 0; col + 1 < across.length; col++) {
      const a = row * across.length + col;
      const b = a + 1;
      const c = a + across.length;
      const d = c + 1;
      index.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  return geometry;
}

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

/** Where the sand shader draws a point of the sheet, seen from above: the same two lines as the vertex shader. */
function slidX(x: number, y: number): number {
  const sandLipT = smoothstep(0.048, 0.0, y) * smoothstep(0.3, 0.85, Math.abs(x));
  return x - Math.sign(x) * 0.54 * sandLipT;
}

/** How many triangles of the sheet turn over, seen from above, when the shader slides the lip. */
function turnedTriangles(geometry: THREE.BufferGeometry): number {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex()!;
  const areaFromAbove = (i: number, xOf: (point: number) => number): number => {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    return (
      (xOf(b) - xOf(a)) * (position.getZ(c) - position.getZ(a)) -
      (xOf(c) - xOf(a)) * (position.getZ(b) - position.getZ(a))
    );
  };
  let turned = 0;
  for (let i = 0; i < index.count; i += 3) {
    const asMade = areaFromAbove(i, (point) => position.getX(point));
    const asDrawn = areaFromAbove(i, (point) => slidX(position.getX(point), position.getY(point)));
    if (asMade * asDrawn < 0) turned += 1;
  }
  return turned;
}

const heights = (geometry: THREE.BufferGeometry): number[] => {
  const position = geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, point) => position.getY(point));
};

describe('the sand sheet does not fold where its lip is slid inward', () => {
  it('the slide this guard measures with is the one the sand shader runs', () => {
    const material = new THREE.MeshStandardMaterial();
    applySandEdgeFeather(material);
    const shader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    (material.onBeforeCompile as unknown as (s: typeof shader, r: unknown) => void)(shader, {});
    expect(shader.vertexShader).toContain(
      'float sandLipT = (1.0 - smoothstep(0.0, 0.048, position.y)) * smoothstep(0.30, 0.85, abs(position.x));',
    );
    expect(shader.vertexShader).toContain('transformed.x -= sign(position.x) * 0.54 * sandLipT;');
    // the height the fill lifts to is the height below which the shader treats sand as lip
    expect(SAND_LIP_HEIGHT_M).toBe(0.048);
    expect(shader.fragmentShader).toContain(`if (vSandLocalPos.y < ${SAND_LIP_HEIGHT_M}) {`);
  });

  it('a low spot behind the crest folds the sheet, and the fill takes the fold out', () => {
    const sheet = smallSheetWithDip();
    // the guard only means something while the unfilled sheet folds
    expect(turnedTriangles(sheet)).toBeGreaterThan(0);
    const before = heights(sheet);
    expect(fillSandDipsBehindLipCrest(sheet)).toBe(4);
    expect(turnedTriangles(sheet)).toBe(0);
    const after = heights(sheet);
    after.forEach((y, point) => {
      const column = point % 5;
      if (column === 2) expect(y).toBeCloseTo(SAND_LIP_HEIGHT_M, 6);
      else expect(y, 'rim, crest and body keep their heights').toBe(before[point]);
    });
  });

  it('the sand sheet as it ships has no turned triangle once the hall has filled it', () => {
    const sheet = shippedSandSheet();
    const before = heights(sheet);
    const lifted = fillSandDipsBehindLipCrest(sheet);
    expect(lifted).toBeGreaterThan(0);
    expect(turnedTriangles(sheet)).toBe(0);
    // only low points were moved, only upward, and only to the lip height; the rim on the paving is where it was
    const after = heights(sheet);
    let changed = 0;
    after.forEach((y, point) => {
      if (y === before[point]) return;
      changed += 1;
      expect(before[point]!).toBeGreaterThan(0);
      expect(before[point]!).toBeLessThan(SAND_LIP_HEIGHT_M);
      expect(y).toBeCloseTo(SAND_LIP_HEIGHT_M, 6);
    });
    expect(changed).toBe(lifted);
    // a second pass finds nothing left to fill
    expect(fillSandDipsBehindLipCrest(sheet)).toBe(0);
  });

  it('the hall fills the sand part as it loads it', () => {
    expect(loaderSource).toMatch(/if \(partName === 'sand'\) fillSandDipsBehindLipCrest\(geom\);/);
  });
});
