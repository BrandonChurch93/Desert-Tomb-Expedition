// Gallery-local distance LOD for sculpted kings in ordinary playable ('rough') mode only.
// Builds one cached, UV-island-preserving vertex-clustered BufferGeometry per shared source mesh
// without altering any source GLB sculpt. Film tier and Bay 1 (left_1, right_1) always stay full.

import * as THREE from 'three';

export interface RoughKingLodConfig {
  /** Spatial clustering cell size in mesh-local metres. */
  readonly cellSizeM: number;
  /** Horizontal distance (m) at or beyond which a distant king switches to LOD in rough play. */
  readonly farSwitchM: number;
  /** Horizontal distance (m) at or closer than which a king restores full geometry (hysteresis). */
  readonly nearSwitchM: number;
}

/** Conservative default: keeps Bays 1-4 full at gallery.look, simplifies dark far Bays 5-8. */
export const DEFAULT_ROUGH_KING_LOD: RoughKingLodConfig = {
  cellSizeM: 0.032,
  farSwitchM: 15.5,
  nearSwitchM: 14.0,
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

interface MeshPair {
  readonly mesh: THREE.Mesh;
  readonly full: THREE.BufferGeometry;
  readonly lod: THREE.BufferGeometry;
}

interface KingLodState {
  readonly target: RoughKingLodTarget;
  readonly pairs: readonly MeshPair[];
  readonly pinnedFull: boolean;
  usingLod: boolean;
}

export interface RoughKingLodController {
  /** Updates king geometry selection for the current camera position and render tier. */
  update(cameraPos: THREE.Vector3, tier: string): void;
  /** Returns counts of kings currently using LOD vs full geometry. */
  getStats(): { totalKings: number; lodKings: number; fullTriangles: number; activeTriangles: number };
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
  // Share one generated LOD BufferGeometry per unique source BufferGeometry (far-bay clones reuse source geometry)
  const lodCache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const generatedLods: THREE.BufferGeometry[] = [];
  const states: KingLodState[] = [];

  for (const target of targets) {
    // Always protect Bay 1 (near left & near right kings + bases) at every distance
    const pinnedFull = target.slot === 'left_1' || target.slot === 'right_1';
    const pairs: MeshPair[] = [];
    if (!pinnedFull) {
      target.root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const full = obj.geometry;
        if (!(full instanceof THREE.BufferGeometry)) return;
        let lod = lodCache.get(full);
        if (!lod) {
          lod = buildClusteredLodGeometry(full, config.cellSizeM);
          lodCache.set(full, lod);
          if (lod !== full) generatedLods.push(lod);
        }
        pairs.push({ mesh: obj, full, lod });
      });
    }
    states.push({ target, pairs, pinnedFull, usingLod: false });
  }

  const applyState = (st: KingLodState, useLod: boolean): void => {
    if (st.usingLod === useLod) return;
    st.usingLod = useLod;
    for (const p of st.pairs) {
      p.mesh.geometry = useLod ? p.lod : p.full;
    }
  };

  return {
    update(cameraPos: THREE.Vector3, tier: string): void {
      const allowLod = tier === 'rough';
      for (const st of states) {
        if (!allowLod || st.pinnedFull) {
          applyState(st, false);
          continue;
        }
        const dx = cameraPos.x - st.target.centerXZ[0];
        const dz = cameraPos.z - st.target.centerXZ[1];
        const dist = Math.hypot(dx, dz);
        if (!st.usingLod && dist >= config.farSwitchM) {
          applyState(st, true);
        } else if (st.usingLod && dist <= config.nearSwitchM) {
          applyState(st, false);
        }
      }
    },
    getStats() {
      let lodKings = 0;
      let fullTriangles = 0;
      let activeTriangles = 0;
      for (const st of states) {
        if (st.usingLod) lodKings++;
        for (const p of st.pairs) {
          fullTriangles += geometryTriangles(p.full);
          activeTriangles += geometryTriangles(st.usingLod ? p.lod : p.full);
        }
      }
      return { totalKings: states.length, lodKings, fullTriangles, activeTriangles };
    },
    dispose(): void {
      for (const st of states) {
        applyState(st, false);
      }
      for (const g of generatedLods) {
        g.dispose();
      }
      generatedLods.length = 0;
    },
  };
}
