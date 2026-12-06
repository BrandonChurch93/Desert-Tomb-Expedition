// Gallery-local distance LOD for sculpted kings in ordinary playable ('rough') mode only.
// Builds one cached, UV-island-preserving vertex-clustered BufferGeometry per shared source mesh
// without altering any source GLB sculpt. Film tier and Bay 1 (left_1, right_1) always stay full.

import * as THREE from 'three';

export interface RoughKingLodConfig {
  /** Spatial clustering cell size in mesh-local metres for mid-far LOD1. */
  readonly cellSizeM: number;
  /** Horizontal distance (m) at or beyond which a distant king switches to LOD1 in rough play. */
  readonly farSwitchM: number;
  /** Horizontal distance (m) at or closer than which a LOD1 king restores full geometry (hysteresis). */
  readonly nearSwitchM: number;
  /** Spatial clustering cell size in mesh-local metres for deep-far LOD2 (dark far bays). */
  readonly deepCellSizeM?: number;
  /** Horizontal distance (m) at or beyond which a distant king switches to LOD2 in rough play. */
  readonly deepFarSwitchM?: number;
  /** Horizontal distance (m) at or closer than which a LOD2 king restores LOD1 (hysteresis). */
  readonly deepNearSwitchM?: number;
}

/**
 * R59B two-tier distance LOD (rough play only; film tier and Bay 1 always stay full):
 * - Bays 1-3 (brightly lit near/mid statues) stay 100% full at entry_walk and gallery.look.
 * - LOD1 (0.032 m cell, >=14.2 m) picks up dim Bay 4 (~15.1 m at entry).
 * - LOD2 (0.078 m cell, >=17.8 m) simplifies dark, crowded far Bays 5-8 (18.5-28.9 m at entry).
 */
export const DEFAULT_ROUGH_KING_LOD: RoughKingLodConfig = {
  cellSizeM: 0.032,
  farSwitchM: 14.2,
  nearSwitchM: 12.8,
  deepCellSizeM: 0.078,
  deepFarSwitchM: 17.8,
  deepNearSwitchM: 16.2,
};

/**
 * Deterministic, UV-island-preserving spatial vertex clustering for a BufferGeometry.
 * Groups vertices sharing the same quantized 3D cell and coarse UV0/UV1 tile, averages
 * positions and normals for smooth shading, picks a representative vertex's UVs so baked
 * lightmap seams never smear across atlas islands, and drops degenerate triangles.
 */
export function buildClusteredLodGeometry(
  source: THREE.BufferGeometry,
  cellSizeM: number,
): THREE.BufferGeometry {
  const posAttr = source.getAttribute('position');
  if (!posAttr || posAttr.count < 12 || cellSizeM <= 0) {
    return source;
  }
  const normAttr = source.getAttribute('normal');
  const uvAttr = source.getAttribute('uv');
  const uv1Attr = source.getAttribute('uv1');
  const invCell = 1 / cellSizeM;

  // Map each source vertex to a cluster id keyed by quantized (x, y, z) + coarse UV island bucket
  const vertToCluster = new Int32Array(posAttr.count);
  const clusterMap = new Map<string, number>();
  const repVert: number[] = [];
  const sumX: number[] = [];
  const sumY: number[] = [];
  const sumZ: number[] = [];
  const sumNx: number[] = [];
  const sumNy: number[] = [];
  const sumNz: number[] = [];
  const counts: number[] = [];

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const gx = Math.floor(x * invCell);
    const gy = Math.floor(y * invCell);
    const gz = Math.floor(z * invCell);
    // Coarse 8x8 UV1 bucket prevents merging vertices across baked lightmap island seams
    const u1b = uv1Attr ? Math.floor(uv1Attr.getX(i) * 8) : 0;
    const v1b = uv1Attr ? Math.floor(uv1Attr.getY(i) * 8) : 0;
    const key = `${gx},${gy},${gz},${u1b},${v1b}`;

    let cid = clusterMap.get(key);
    if (cid === undefined) {
      cid = repVert.length;
      clusterMap.set(key, cid);
      repVert.push(i);
      sumX.push(x);
      sumY.push(y);
      sumZ.push(z);
      sumNx.push(normAttr ? normAttr.getX(i) : 0);
      sumNy.push(normAttr ? normAttr.getY(i) : 1);
      sumNz.push(normAttr ? normAttr.getZ(i) : 0);
      counts.push(1);
    } else {
      sumX[cid] += x;
      sumY[cid] += y;
      sumZ[cid] += z;
      if (normAttr) {
        sumNx[cid] += normAttr.getX(i);
        sumNy[cid] += normAttr.getY(i);
        sumNz[cid] += normAttr.getZ(i);
      }
      counts[cid] += 1;
    }
    vertToCluster[i] = cid;
  }

  const indexAttr = source.getIndex();
  const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(posAttr.count / 3);
  const newIndices: number[] = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;
    const c0 = vertToCluster[i0]!;
    const c1 = vertToCluster[i1]!;
    const c2 = vertToCluster[i2]!;
    if (c0 === c1 || c1 === c2 || c2 === c0) continue;
    newIndices.push(c0, c1, c2);
  }

  // If decimation didn't materially reduce triangle count or collapsed everything, keep source
  if (newIndices.length < 12 || newIndices.length / 3 >= triCount * 0.92) {
    return source;
  }

  const nClusters = repVert.length;
  const outPos = new Float32Array(nClusters * 3);
  const outNorm = normAttr ? new Float32Array(nClusters * 3) : null;
  const outUv = uvAttr ? new Float32Array(nClusters * 2) : null;
  const outUv1 = uv1Attr ? new Float32Array(nClusters * 2) : null;

  for (let c = 0; c < nClusters; c++) {
    const inv = 1 / counts[c]!;
    outPos[c * 3] = sumX[c]! * inv;
    outPos[c * 3 + 1] = sumY[c]! * inv;
    outPos[c * 3 + 2] = sumZ[c]! * inv;
    if (outNorm) {
      const nx = sumNx[c]!;
      const ny = sumNy[c]!;
      const nz = sumNz[c]!;
      const len = Math.hypot(nx, ny, nz) || 1;
      outNorm[c * 3] = nx / len;
      outNorm[c * 3 + 1] = ny / len;
      outNorm[c * 3 + 2] = nz / len;
    }
    const rv = repVert[c]!;
    if (outUv && uvAttr) {
      outUv[c * 2] = uvAttr.getX(rv);
      outUv[c * 2 + 1] = uvAttr.getY(rv);
    }
    if (outUv1 && uv1Attr) {
      outUv1[c * 2] = uv1Attr.getX(rv);
      outUv1[c * 2 + 1] = uv1Attr.getY(rv);
    }
  }

  const lod = new THREE.BufferGeometry();
  lod.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  if (outNorm) lod.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  if (outUv) lod.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  if (outUv1) lod.setAttribute('uv1', new THREE.BufferAttribute(outUv1, 2));
  lod.setIndex(newIndices);
  lod.computeBoundingBox();
  lod.computeBoundingSphere();
  return lod;
}

export interface RoughKingLodTarget {
  readonly id: string;
  readonly slot: string;
  readonly root: THREE.Object3D;
  readonly centerXZ: readonly [number, number];
}

type LodLevel = 0 | 1 | 2;

interface MeshPair {
  readonly mesh: THREE.Mesh;
  readonly full: THREE.BufferGeometry;
  readonly lod1: THREE.BufferGeometry;
  readonly lod2: THREE.BufferGeometry;
}

interface KingLodState {
  readonly target: RoughKingLodTarget;
  readonly pairs: readonly MeshPair[];
  readonly pinnedFull: boolean;
  lodLevel: LodLevel;
}

export interface RoughKingLodController {
  /** Updates king geometry selection for the current camera position and render tier. */
  update(cameraPos: THREE.Vector3, tier: string): void;
  /** Returns counts of kings currently using LOD vs full geometry. */
  getStats(): {
    totalKings: number;
    lodKings: number;
    lod1Kings: number;
    lod2Kings: number;
    fullTriangles: number;
    activeTriangles: number;
  };
  /** Restores all full geometries and disposes generated LOD BufferGeometries. */
  dispose(): void;
}

function geometryTriangles(g: THREE.BufferGeometry): number {
  const idx = g.getIndex();
  if (idx) return Math.floor(idx.count / 3);
  const pos = g.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}

export function createRoughKingLodController(
  targets: readonly RoughKingLodTarget[],
  config: RoughKingLodConfig = DEFAULT_ROUGH_KING_LOD,
): RoughKingLodController {
  // Share one generated LOD BufferGeometry per unique source BufferGeometry per tier
  const lod1Cache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const lod2Cache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const generatedLods: THREE.BufferGeometry[] = [];
  const states: KingLodState[] = [];

  const hasDeepTier =
    typeof config.deepCellSizeM === 'number' &&
    config.deepCellSizeM > config.cellSizeM &&
    typeof config.deepFarSwitchM === 'number' &&
    typeof config.deepNearSwitchM === 'number';

  for (const target of targets) {
    // Always protect Bay 1 (near left & near right kings + bases) at every distance
    const pinnedFull = target.slot === 'left_1' || target.slot === 'right_1';
    const pairs: MeshPair[] = [];
    if (!pinnedFull) {
      target.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const full = obj.geometry;
        if (!(full instanceof THREE.BufferGeometry)) return;
        let lod1 = lod1Cache.get(full);
        if (!lod1) {
          lod1 = buildClusteredLodGeometry(full, config.cellSizeM);
          lod1Cache.set(full, lod1);
          if (lod1 !== full) generatedLods.push(lod1);
        }
        let lod2 = lod1;
        if (hasDeepTier) {
          const cached2 = lod2Cache.get(full);
          if (cached2) {
            lod2 = cached2;
          } else {
            lod2 = buildClusteredLodGeometry(full, config.deepCellSizeM!);
            lod2Cache.set(full, lod2);
            if (lod2 !== full && lod2 !== lod1) generatedLods.push(lod2);
          }
        }
        pairs.push({ mesh: obj, full, lod1, lod2 });
      });
    }
    states.push({ target, pairs, pinnedFull, lodLevel: 0 });
  }

  const applyLevel = (st: KingLodState, level: LodLevel): void => {
    if (st.lodLevel === level) return;
    st.lodLevel = level;
    for (const p of st.pairs) {
      p.mesh.geometry = level === 0 ? p.full : level === 1 ? p.lod1 : p.lod2;
    }
  };

  return {
    update(cameraPos: THREE.Vector3, tier: string): void {
      const allowLod = tier === 'rough';
      for (const st of states) {
        if (!allowLod || st.pinnedFull) {
          applyLevel(st, 0);
          continue;
        }
        const dx = cameraPos.x - st.target.centerXZ[0];
        const dz = cameraPos.z - st.target.centerXZ[1];
        const dist = Math.hypot(dx, dz);

        let next: LodLevel = st.lodLevel;
        if (hasDeepTier) {
          const deepFar = config.deepFarSwitchM!;
          const deepNear = config.deepNearSwitchM!;
          if (next === 0) {
            if (dist >= deepFar) next = 2;
            else if (dist >= config.farSwitchM) next = 1;
          } else if (next === 1) {
            if (dist >= deepFar) next = 2;
            else if (dist <= config.nearSwitchM) next = 0;
          } else {
            if (dist <= config.nearSwitchM) next = 0;
            else if (dist <= deepNear) next = 1;
          }
        } else {
          if (next === 0 && dist >= config.farSwitchM) next = 1;
          else if (next !== 0 && dist <= config.nearSwitchM) next = 0;
        }
        applyLevel(st, next);
      }
    },
    getStats() {
      let lod1Kings = 0;
      let lod2Kings = 0;
      let fullTriangles = 0;
      let activeTriangles = 0;
      for (const st of states) {
        if (st.lodLevel === 1) lod1Kings++;
        else if (st.lodLevel === 2) lod2Kings++;
        for (const p of st.pairs) {
          fullTriangles += geometryTriangles(p.full);
          const g = st.lodLevel === 0 ? p.full : st.lodLevel === 1 ? p.lod1 : p.lod2;
          activeTriangles += geometryTriangles(g);
        }
      }
      return {
        totalKings: states.length,
        lodKings: lod1Kings + lod2Kings,
        lod1Kings,
        lod2Kings,
        fullTriangles,
        activeTriangles,
      };
    },
    dispose(): void {
      for (const st of states) {
        applyLevel(st, 0);
      }
      for (const g of generatedLods) {
        g.dispose();
      }
      generatedLods.length = 0;
    },
  };
}
