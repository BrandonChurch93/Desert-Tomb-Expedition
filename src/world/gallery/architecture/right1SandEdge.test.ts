import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  buildRight1SandEdgeGeometry,
  countFlippedRight1SandTriangles,
  RIGHT1_SAND_REGION,
} from './right1SandEdge';

/**
 * Builds a minimal synthetic grid mimicking sand.glb's Right 1 + Left 1 columns
 * including the exact non-monotonic column-3 furrow dip (y=0.013 behind y=0.037).
 */
function buildSyntheticSandMesh(): {
  geom: THREE.BufferGeometry;
  offset: readonly [number, number, number];
} {
  const offset: readonly [number, number, number] = [0, -3.5, -87.35];
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const uv1s: number[] = [];
  const indices: number[] = [];

  const zRows = [-73.14, -73.63, -74.12, -74.61, -75.10, -75.59, -76.08, -76.57, -77.06, -77.55, -78.04];
  const xCols = [
    { x: 1.90, y: -0.004 },
    { x: 2.35, y: 0.037 },
    { x: 2.52, y: 0.013 }, // column-3 non-monotonic dip that flips under legacy shader
    { x: 2.82, y: 0.085 },
    { x: 3.30, y: 0.180 },
  ];

  const addSide = (signX: number): void => {
    const base = positions.length / 3;
    const cols = xCols.length;
    for (let r = 0; r < zRows.length; r++) {
      const lz = zRows[r] - offset[2];
      for (let c = 0; c < cols; c++) {
        positions.push(signX * xCols[c].x, xCols[c].y, lz);
        normals.push(0, 1, 0);
        uvs.push(c / (cols - 1), r / (zRows.length - 1));
        uv1s.push(c / (cols - 1), r / (zRows.length - 1));
      }
    }
    for (let r = 0; r < zRows.length - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i00 = base + r * cols + c;
        const i10 = i00 + 1;
        const i01 = i00 + cols;
        const i11 = i01 + 1;
        if (signX > 0) {
          indices.push(i00, i01, i10);
          indices.push(i10, i01, i11);
        } else {
          indices.push(i00, i10, i01);
          indices.push(i10, i11, i01);
        }
      }
    }
  };

  addSide(1);
  addSide(-1);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  geom.setIndex(indices);
  return { geom, offset };
}

describe('right1SandEdge', () => {
  it('eliminates all self-folding flipped triangles around Right 1 while keeping Left 1 bit-for-bit untouched', () => {
    const { geom: raw, offset } = buildSyntheticSandMesh();
    const rawFlipped = countFlippedRight1SandTriangles(raw, offset, false);
    expect(rawFlipped).toBeGreaterThan(0);

    const refined = buildRight1SandEdgeGeometry(raw, offset);
    const refinedFlipped = countFlippedRight1SandTriangles(refined, offset, true);
    expect(refinedFlipped).toBe(0);

    // Verify Left 1 (wx < 0) vertices and aSandLip sentinel (-1) are 100% untouched
    const rawPos = raw.getAttribute('position') as THREE.BufferAttribute;
    const refPos = refined.getAttribute('position') as THREE.BufferAttribute;
    const refLip = refined.getAttribute('aSandLip') as THREE.BufferAttribute;
    let leftChecked = 0;
    for (let i = 0; i < rawPos.count; i++) {
      const wx = offset[0] + rawPos.getX(i);
      if (wx < 0) {
        expect(refPos.getX(i)).toBe(rawPos.getX(i));
        expect(refPos.getY(i)).toBe(rawPos.getY(i));
        expect(refPos.getZ(i)).toBe(rawPos.getZ(i));
        expect(refLip.getX(i)).toBe(-1);
        leftChecked++;
      }
    }
    expect(leftChecked).toBeGreaterThan(0);

    // Verify Right 1 corner trough around (2.65, -74.80) is raised smoothly
    let maxRight1CornerY = -Infinity;
    for (let i = 0; i < refPos.count; i++) {
      const wx = offset[0] + refPos.getX(i);
      const wz = offset[2] + refPos.getZ(i);
      if (
        wx >= 2.45 &&
        wx <= 2.95 &&
        wz >= -75.05 &&
        wz <= -74.55 &&
        wx >= RIGHT1_SAND_REGION.minX
      ) {
        maxRight1CornerY = Math.max(maxRight1CornerY, refPos.getY(i));
      }
    }
    expect(maxRight1CornerY).toBeGreaterThan(0.18);

    raw.dispose();
    refined.dispose();
  });
});
