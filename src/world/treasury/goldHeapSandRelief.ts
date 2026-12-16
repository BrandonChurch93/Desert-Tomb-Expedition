// Ruling 538cf: relieves sculpted sand-mound ridge poke-through under the central
// gold-heap vessels in `treasury.glb` (the shallow bowl at x=[6.75,7.23], z=[-41.65,-41.16]
// and the fallen goblet/urn at x=[7.19,7.43], z=[-41.53,-41.25]) without touching
// `src/world/treasury/index.ts`, adding geometry, draw calls, or assets.

import * as THREE from 'three';
import { TREASURY_ASSET } from '../pillarsTreasury/blenderAssets';

export interface GoldHeapSandReliefBasin {
  readonly id: string;
  readonly cx: number;
  readonly cz: number;
  readonly innerRadius: number;
  readonly outerRadius: number;
  readonly maxY: number;
}

export const TREASURY_GOLD_HEAP_SAND_RELIEF_BASINS: readonly GoldHeapSandReliefBasin[] = [
  // Shallow gold bowl behind the foreground urn (r=5049/5112, base y=-3.12, rim y=-3.02)
  { id: 'bowl_center_back', cx: 6.99, cz: -41.405, innerRadius: 0.25, outerRadius: 0.37, maxY: -3.115 },
  // Fallen horizontal gold goblet/urn (r=3862/3956/3681, base y=-3.13, top y=-2.97)
  { id: 'fallen_goblet', cx: 7.31, cz: -41.39, innerRadius: 0.18, outerRadius: 0.30, maxY: -3.120 },
] as const;

export interface GoldHeapSandReliefResult {
  readonly relievedVertices: number;
  readonly restore: () => void;
}

function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Clamp sand-mound ridge vertices that poke above the resting bases of the central
 * gold-heap vessels inside the loaded `treasury.glb` shell, and recompute smooth
 * vertex normals on the sand mound component. Returns a lossless `restore()` callback.
 */
export function relieveTreasuryGoldHeapSandPokeThrough(
  group: THREE.Group,
): GoldHeapSandReliefResult {
  const shell = group.getObjectByName(TREASURY_ASSET.id);
  if (!shell) return { relievedVertices: 0, restore: () => undefined };

  const restores: Array<() => void> = [];
  let relievedVertices = 0;

  shell.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const geom = obj.geometry;
    const pos = geom.getAttribute('position');
    const normAttr = geom.getAttribute('normal');
    const idx = geom.getIndex();
    if (!pos || !normAttr || !idx) return;

    const nV = pos.count;
    const idxArr = idx.array;
    const parent = new Int32Array(nV);
    for (let i = 0; i < nV; i++) parent[i] = i;
    const find = (x: number): number => {
      while (parent[x]! !== x) {
        parent[x] = parent[parent[x]!]!;
        x = parent[x]!;
      }
      return x;
    };
    const unite = (a: number, b: number): void => {
      a = find(a);
      b = find(b);
      if (a !== b) parent[a] = b;
    };
    for (let i = 0; i < idxArr.length; i += 3) {
      unite(idxArr[i]!, idxArr[i + 1]!);
      unite(idxArr[i + 1]!, idxArr[i + 2]!);
    }

    const bounds = new Map<
      number,
      { n: number; minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
    >();
    for (let i = 0; i < nV; i++) {
      const r = find(i);
      let b = bounds.get(r);
      if (!b) {
        b = { n: 0, minX: 99, maxX: -99, minY: 99, maxY: -99, minZ: 99, maxZ: -99 };
        bounds.set(r, b);
      }
      b.n++;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (x < b.minX) b.minX = x;
      if (x > b.maxX) b.maxX = x;
      if (y < b.minY) b.minY = y;
      if (y > b.maxY) b.maxY = y;
      if (z < b.minZ) b.minZ = z;
      if (z > b.maxZ) b.maxZ = z;
    }

    let sandRoot = -1;
    for (const [r, b] of bounds) {
      if (
        b.n >= 150 &&
        b.n <= 400 &&
        b.minX >= 5.2 &&
        b.maxX <= 9.2 &&
        b.minY <= -3.47 &&
        b.maxY <= -2.9 &&
        b.minZ >= -42.8 &&
        b.maxZ <= -40.0
      ) {
        sandRoot = r;
        break;
      }
    }
    if (sandRoot < 0) return;

    const isSandVert = new Uint8Array(nV);
    const savedY: Array<[number, number]> = [];
    const savedN: Array<[number, number, number, number]> = [];

    for (let i = 0; i < nV; i++) {
      if (find(i) !== sandRoot) continue;
      isSandVert[i] = 1;
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      let targetY = y;
      for (const basin of TREASURY_GOLD_HEAP_SAND_RELIEF_BASINS) {
        const d = Math.hypot(x - basin.cx, z - basin.cz);
        if (d >= basin.outerRadius) continue;
        const t =
          d <= basin.innerRadius
            ? 1.0
            : 1.0 - smoothstep01((d - basin.innerRadius) / (basin.outerRadius - basin.innerRadius));
        const clamped = y + (Math.min(y, basin.maxY) - y) * t;
        if (clamped < targetY) targetY = clamped;
      }
      targetY = Math.max(-3.5, targetY);
      if (targetY < y - 1e-5) {
        savedY.push([i, y]);
        pos.setY(i, targetY);
      }
    }

    if (savedY.length === 0) return;
    relievedVertices += savedY.length;
    pos.needsUpdate = true;

    for (let i = 0; i < nV; i++) {
      if (!isSandVert[i]) continue;
      savedN.push([i, normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i)]);
    }

    const accN = new Float32Array(nV * 3);
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const fn = new THREE.Vector3();
    for (let i = 0; i < idxArr.length; i += 3) {
      const a = idxArr[i]!;
      const b = idxArr[i + 1]!;
      const c = idxArr[i + 2]!;
      if (!isSandVert[a] && !isSandVert[b] && !isSandVert[c]) continue;
      ab.set(pos.getX(b) - pos.getX(a), pos.getY(b) - pos.getY(a), pos.getZ(b) - pos.getZ(a));
      ac.set(pos.getX(c) - pos.getX(a), pos.getY(c) - pos.getY(a), pos.getZ(c) - pos.getZ(a));
      fn.crossVectors(ab, ac);
      for (const vi of [a, b, c]) {
        accN[vi * 3]! += fn.x;
        accN[vi * 3 + 1]! += fn.y;
        accN[vi * 3 + 2]! += fn.z;
      }
    }
    for (let i = 0; i < nV; i++) {
      if (!isSandVert[i]) continue;
      const nx = accN[i * 3]!;
      const ny = accN[i * 3 + 1]!;
      const nz = accN[i * 3 + 2]!;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-6) normAttr.setXYZ(i, nx / len, ny / len, nz / len);
    }
    normAttr.needsUpdate = true;

    restores.push(() => {
      for (const [vi, oy] of savedY) pos.setY(vi, oy);
      pos.needsUpdate = true;
      for (const [vi, nx, ny, nz] of savedN) normAttr.setXYZ(vi, nx, ny, nz);
      normAttr.needsUpdate = true;
    });
  });

  return {
    relievedVertices,
    restore: () => {
      for (const fnRestore of restores) fnRestore();
    },
  };
}
