import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TREASURY_GOLD_HEAP_VESSEL_SEATING } from './index';

interface GlbMeshData {
  positions: Float32Array;
  indices: Uint16Array | Uint32Array;
}

function readTreasuryGlbMesh(): GlbMeshData {
  const glbPath = resolve(process.cwd(), 'public/assets/pillars_treasury/treasury.glb');
  const buf = readFileSync(glbPath);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const jsonLen = view.getUint32(12, true);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen + 8;

  const prim = gltf.meshes[0].primitives[0];
  const posAcc = gltf.accessors[prim.attributes.POSITION];
  const posBv = gltf.bufferViews[posAcc.bufferView];
  const posOff = binStart + (posBv.byteOffset ?? 0) + (posAcc.byteOffset ?? 0);
  const positions = new Float32Array(buf.buffer, buf.byteOffset + posOff, posAcc.count * 3);

  const idxAcc = gltf.accessors[prim.indices];
  const idxBv = gltf.bufferViews[idxAcc.bufferView];
  const idxOff = binStart + (idxBv.byteOffset ?? 0) + (idxAcc.byteOffset ?? 0);
  const indices =
    idxAcc.componentType === 5123
      ? new Uint16Array(buf.buffer, buf.byteOffset + idxOff, idxAcc.count)
      : new Uint32Array(buf.buffer, buf.byteOffset + idxOff, idxAcc.count);

  return { positions, indices };
}

describe('TREASURY_GOLD_HEAP_VESSEL_SEATING (Ruling 538cc (f))', () => {
  it('matches all five upright gold heap vessels cleanly with zero component overlap and seats each below the sand surface', () => {
    const { positions, indices } = readTreasuryGlbMesh();
    const nV = positions.length / 3;
    const parent = new Int32Array(nV);
    for (let i = 0; i < nV; i++) parent[i] = i;
    const find = (v: number): number => {
      while (parent[v] !== v) {
        parent[v] = parent[parent[v]!]!;
        v = parent[v]!;
      }
      return v;
    };
    for (let i = 0; i < indices.length; i += 3) {
      const a = find(indices[i]!);
      const b = find(indices[i + 1]!);
      const c = find(indices[i + 2]!);
      if (a !== b) parent[b] = a;
      if (a !== c) parent[c] = a;
    }

    const bounds = new Map<number, { n: number; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }>();
    for (let i = 0; i < nV; i++) {
      const r = find(i);
      let b = bounds.get(r);
      if (!b) {
        b = { n: 0, minX: 99, maxX: -99, minY: 99, maxY: -99, minZ: 99, maxZ: -99 };
        bounds.set(r, b);
      }
      b.n++;
      const x = positions[i * 3]!;
      const y = positions[i * 3 + 1]!;
      const z = positions[i * 3 + 2]!;
      if (x < b.minX) b.minX = x;
      if (x > b.maxX) b.maxX = x;
      if (y < b.minY) b.minY = y;
      if (y > b.maxY) b.maxY = y;
      if (z < b.minZ) b.minZ = z;
      if (z > b.maxZ) b.maxZ = z;
    }

    const claimed = new Set<number>();
    for (const box of TREASURY_GOLD_HEAP_VESSEL_SEATING) {
      expect(box.dy).toBeLessThan(0);
      let matchedComps = 0;
      let minSeatedY = 99;
      for (const [r, b] of bounds) {
        if (
          b.minX >= box.minX && b.maxX <= box.maxX &&
          b.minY >= box.minY && b.maxY <= box.maxY &&
          b.minZ >= box.minZ && b.maxZ <= box.maxZ
        ) {
          expect(claimed.has(r)).toBe(false);
          claimed.add(r);
          matchedComps++;
          minSeatedY = Math.min(minSeatedY, b.minY + box.dy);
        }
      }
      expect(matchedComps).toBeGreaterThanOrEqual(6);
      expect(minSeatedY).toBeGreaterThan(-3.50);
    }
  });
});
