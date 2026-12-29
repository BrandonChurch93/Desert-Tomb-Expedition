import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { stripObsoleteRampEntryStonework } from './index';

function loadHallStoneworkGeometry(): THREE.BufferGeometry {
  const buf = readFileSync(resolve(process.cwd(), 'public/assets/pillars_treasury/hall_stonework.glb'));
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes: Array<{ primitives: Array<{ attributes: Record<string, number>; indices: number }> }>;
    accessors: Array<{ bufferView: number; byteOffset?: number; count: number; componentType: number }>;
    bufferViews: Array<{ byteOffset?: number }>;
  };
  const binStart = 20 + jsonLen + 8;
  const prim = gltf.meshes[0].primitives[0];
  const posAcc = gltf.accessors[prim.attributes.POSITION];
  const posBv = gltf.bufferViews[posAcc.bufferView];
  const posArr = new Float32Array(
    buf.buffer,
    buf.byteOffset + binStart + (posBv.byteOffset ?? 0) + (posAcc.byteOffset ?? 0),
    posAcc.count * 3,
  );
  const idxAcc = gltf.accessors[prim.indices];
  const idxBv = gltf.bufferViews[idxAcc.bufferView];
  const IdxCtor = idxAcc.componentType === 5125 ? Uint32Array : Uint16Array;
  const idxArr = new IdxCtor(
    buf.buffer,
    buf.byteOffset + binStart + (idxBv.byteOffset ?? 0) + (idxAcc.byteOffset ?? 0),
    idxAcc.count,
  );
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posArr), 3));
  geom.setIndex(new THREE.BufferAttribute(new IdxCtor(idxArr), 1));
  return geom;
}

describe('stripObsoleteRampEntryStonework (Order 246)', () => {
  it('strips all 544 obsolete pre-Portal-1 jamb/sill triangles from hall_stonework.glb while keeping curbs/plinths intact', () => {
    const geom = loadHallStoneworkGeometry();
    const beforeTris = (geom.getIndex()?.count ?? 0) / 3;
    const stripped = stripObsoleteRampEntryStonework(geom);
    const afterTris = (geom.getIndex()?.count ?? 0) / 3;

    expect(stripped).toBe(544);
    expect(afterTris).toBe(beforeTris - 544);

    // Verify no remaining triangle touches the Portal 1 doorway seam zone (z > -28.95)
    const pos = geom.getAttribute('position');
    const idx = geom.getIndex()!;
    let maxKeptZ = -Infinity;
    for (let i = 0; i < idx.count; i++) {
      const z = pos.getZ(idx.getX(i));
      if (z > maxKeptZ) maxKeptZ = z;
    }
    expect(maxKeptZ).toBeLessThanOrEqual(-28.98);
    geom.dispose();
  });

  it('strips obsolete doorway triangles and preserves curb triangles on both indexed and non-indexed geometries', () => {
    const positions = new Float32Array([
      // Triangle 0: obsolete sill at z = -28.25
      -1.0, -3.45, -28.25,
       1.0, -3.45, -28.25,
       0.0, -3.50, -28.50,
      // Triangle 1: obsolete left jamb post at x = -1.88
      -1.88, -3.50, -28.25,
      -1.88,  0.10, -28.25,
      -1.93, -1.50, -28.39,
      // Triangle 2: oil-trough curb at z = -29.05 (must be kept)
      -2.50, -2.90, -29.05,
      -2.50, -2.90, -30.05,
      -2.30, -3.50, -29.55,
    ]);

    const indexed = new THREE.BufferGeometry();
    indexed.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    indexed.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(stripObsoleteRampEntryStonework(indexed)).toBe(2);
    expect(indexed.getIndex()!.count).toBe(3);
    expect(Array.from(indexed.getIndex()!.array)).toEqual([6, 7, 8]);
    indexed.dispose();

    const nonIndexed = new THREE.BufferGeometry();
    nonIndexed.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    expect(stripObsoleteRampEntryStonework(nonIndexed)).toBe(2);
    const p = nonIndexed.getAttribute('position');
    // Triangle 0 & 1 collapsed degenerate; Triangle 2 untouched
    expect(p.getZ(1)).toBeCloseTo(p.getZ(0), 5);
    expect(p.getY(4)).toBeCloseTo(p.getY(3), 5);
    expect(p.getZ(7)).toBeCloseTo(-30.05, 5);
    nonIndexed.dispose();
  });
});
