import * as THREE from 'three';

export interface TriMeshData {
  /** World-space vertex positions, length = vertexCount * 3. */
  readonly positions: Float32Array;
  /** World-space area-weighted vertex outward normals, length = vertexCount * 3. */
  readonly normals: Float32Array;
  /** Triangle vertex indices, length = triCount * 3. */
  readonly indices: Uint32Array;
  /** Optional primary bone name per vertex (for skinned hand meshes). */
  readonly primaryBone?: readonly string[];
  /** Optional primary bone weight per vertex. */
  readonly primaryWeight?: Float32Array;
  /** Optional local-space Y per vertex (for classifying pry bar zones: cord/collar/shaft). */
  readonly localY?: Float32Array;
}

export interface TriIntersectionHit {
  readonly handTri: number;
  readonly barTri: number;
  readonly handBone: string;
  readonly barLocalY: number;
  readonly point: readonly [number, number, number];
}

export interface ContactFaceStats {
  readonly bone: string;
  readonly totalBoneVerts: number;
  readonly contactFaceVerts: number;
  /** Minimum exact Euclidean distance (mm) from intentional contact-face verts to bar triangles. */
  readonly minDistMm: number;
  /** 10th-percentile distance (mm) across contact-face verts within the pad contact patch. */
  readonly patchP10DistMm: number;
  /** Median distance (mm) across the closest 25% of intentional contact-face verts. */
  readonly patchMedianDistMm: number;
  /** Mean outward normal alignment dot(skinNormal, dirToBar) on the closest contact patch. */
  readonly meanNormalDot: number;
  /** Nearest bar local-Y (m) touched by this contact face (cord wrap: -0.105..+0.075, keeper/collar: +0.085..+0.125). */
  readonly nearestBarLocalY: number;
}

export interface ExactGripContactReport {
  readonly handTriCount: number;
  readonly barMountedTriCount: number;
  readonly intersectingTriPairs: number;
  readonly intersectingByBone: Record<string, number>;
  readonly sampleIntersections: readonly TriIntersectionHit[];
  readonly thumbSelfIntersections: number;
  readonly contactFaces: readonly ContactFaceStats[];
  /** Minimum exact distance (mm) from ANY hand vertex to ANY mounted-region bar triangle. */
  readonly globalMinVertexToBarMm: number;
}

function computeVertexNormals(positions: Float32Array, indices: Uint32Array): Float32Array {
  const normals = new Float32Array(positions.length);
  for (let t = 0; t < indices.length; t += 3) {
    const i0 = indices[t] * 3;
    const i1 = indices[t + 1] * 3;
    const i2 = indices[t + 2] * 3;
    const e1x = positions[i1] - positions[i0];
    const e1y = positions[i1 + 1] - positions[i0 + 1];
    const e1z = positions[i1 + 2] - positions[i0 + 2];
    const e2x = positions[i2] - positions[i0];
    const e2y = positions[i2 + 1] - positions[i0 + 1];
    const e2z = positions[i2 + 2] - positions[i0 + 2];
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    normals[i0] += nx; normals[i0 + 1] += ny; normals[i0 + 2] += nz;
    normals[i1] += nx; normals[i1 + 1] += ny; normals[i1 + 2] += nz;
    normals[i2] += nx; normals[i2 + 1] += ny; normals[i2 + 2] += nz;
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    if (len > 1e-12) {
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
  }
  return normals;
}

/**
 * Extracts world-space deformed vertices, outward normals, triangles, and primary bone assignments
 * from a real Three.js SkinnedMesh using Three.js's own `applyBoneTransform` + `matrixWorld`.
 */
export function extractDeformedSkinnedMesh(skinned: THREE.SkinnedMesh): TriMeshData {
  skinned.updateMatrixWorld(true);
  skinned.skeleton.update();

  const geom = skinned.geometry;
  const posAttr = geom.attributes.position;
  const skinIdx = geom.attributes.skinIndex;
  const skinW = geom.attributes.skinWeight;
  const vCount = posAttr.count;
  const positions = new Float32Array(vCount * 3);
  const primaryBone: string[] = new Array(vCount);
  const primaryWeight = new Float32Array(vCount);
  const bones = skinned.skeleton.bones;
  const v = new THREE.Vector3();

  for (let i = 0; i < vCount; i++) {
    v.fromBufferAttribute(posAttr, i);
    skinned.applyBoneTransform(i, v);
    v.applyMatrix4(skinned.matrixWorld);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y;
    positions[i * 3 + 2] = v.z;

    let bestW = -1;
    let bestBone = 'unknown';
    for (let k = 0; k < 4; k++) {
      const w = k === 0 ? skinW.getX(i) : k === 1 ? skinW.getY(i) : k === 2 ? skinW.getZ(i) : skinW.getW(i);
      const bi = k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i);
      if (w > bestW) {
        bestW = w;
        bestBone = bones[bi]?.name ?? 'unknown';
      }
    }
    primaryBone[i] = bestBone;
    primaryWeight[i] = bestW;
  }

  const idxAttr = geom.index;
  let indices: Uint32Array;
  if (idxAttr) {
    indices = new Uint32Array(idxAttr.count);
    for (let i = 0; i < idxAttr.count; i++) indices[i] = idxAttr.getX(i);
  } else {
    indices = new Uint32Array(vCount);
    for (let i = 0; i < vCount; i++) indices[i] = i;
  }

  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, indices, primaryBone, primaryWeight };
}

/**
 * Extracts all transformed world-space triangles from a static tool hierarchy (e.g. `prybar.glb`),
 * preserving each vertex's tool-local Y coordinate for zone reporting (cord wrap, keeper/collar, shaft).
 */
export function extractTransformedToolMesh(root: THREE.Object3D): TriMeshData {
  root.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.geometry?.attributes?.position) {
      meshes.push(obj);
    }
  });

  let totalVerts = 0;
  let totalIdx = 0;
  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    totalVerts += pos.count;
    totalIdx += m.geometry.index ? m.geometry.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const localY = new Float32Array(totalVerts);
  const indices = new Uint32Array(totalIdx);
  const invRoot = root.matrixWorld.clone().invert();
  const v = new THREE.Vector3();
  const vLocal = new THREE.Vector3();
  let vOff = 0;
  let iOff = 0;

  for (const m of meshes) {
    const pos = m.geometry.attributes.position;
    const toRootLocal = invRoot.clone().multiply(m.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      vLocal.copy(v).applyMatrix4(toRootLocal);
      localY[vOff + i] = vLocal.y;
      v.applyMatrix4(m.matrixWorld);
      positions[(vOff + i) * 3] = v.x;
      positions[(vOff + i) * 3 + 1] = v.y;
      positions[(vOff + i) * 3 + 2] = v.z;
    }
    const idx = m.geometry.index;
    if (idx) {
      for (let i = 0; i < idx.count; i++) indices[iOff + i] = vOff + idx.getX(i);
      iOff += idx.count;
    } else {
      for (let i = 0; i < pos.count; i++) indices[iOff + i] = vOff + i;
      iOff += pos.count;
    }
    vOff += pos.count;
  }

  const normals = computeVertexNormals(positions, indices);
  return { positions, normals, indices, localY };
}

/** Exact segment-vs-triangle intersection (Möller–Trumbore) returning hit point or null. */
function segmentIntersectsTriangle(
  p0x: number, p0y: number, p0z: number,
  p1x: number, p1y: number, p1z: number,
  a0x: number, a0y: number, a0z: number,
  a1x: number, a1y: number, a1z: number,
  a2x: number, a2y: number, a2z: number,
): [number, number, number] | null {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  const e1x = a1x - a0x, e1y = a1y - a0y, e1z = a1z - a0z;
  const e2x = a2x - a0x, e2y = a2y - a0y, e2z = a2z - a0z;
  const hx = dy * e2z - dz * e2y;
  const hy = dz * e2x - dx * e2z;
  const hz = dx * e2y - dy * e2x;
  const a = e1x * hx + e1y * hy + e1z * hz;
  if (a > -1e-11 && a < 1e-11) return null;
  const f = 1.0 / a;
  const sx = p0x - a0x, sy = p0y - a0y, sz = p0z - a0z;
  const u = f * (sx * hx + sy * hy + sz * hz);
  if (u < -1e-7 || u > 1.0 + 1e-7) return null;
  const qx = sy * e1z - sz * e1y;
  const qy = sz * e1x - sx * e1z;
  const qz = sx * e1y - sy * e1x;
  const v = f * (dx * qx + dy * qy + dz * qz);
  if (v < -1e-7 || u + v > 1.0 + 1e-7) return null;
  const t = f * (e2x * qx + e2y * qy + e2z * qz);
  if (t >= -1e-7 && t <= 1.0 + 1e-7) {
    return [p0x + dx * t, p0y + dy * t, p0z + dz * t];
  }
  return null;
}

/** Exact 3D triangle-triangle intersection test via 6 edge-vs-opposite-triangle tests. */
export function trianglesIntersect(
  aPos: Float32Array, ai0: number, ai1: number, ai2: number,
  bPos: Float32Array, bi0: number, bi1: number, bi2: number,
): [number, number, number] | null {
  const ax0 = aPos[ai0], ay0 = aPos[ai0 + 1], az0 = aPos[ai0 + 2];
  const ax1 = aPos[ai1], ay1 = aPos[ai1 + 1], az1 = aPos[ai1 + 2];
  const ax2 = aPos[ai2], ay2 = aPos[ai2 + 1], az2 = aPos[ai2 + 2];
  const bx0 = bPos[bi0], by0 = bPos[bi0 + 1], bz0 = bPos[bi0 + 2];
  const bx1 = bPos[bi1], by1 = bPos[bi1 + 1], bz1 = bPos[bi1 + 2];
  const bx2 = bPos[bi2], by2 = bPos[bi2 + 1], bz2 = bPos[bi2 + 2];

  // Fast AABB rejection
  if (Math.max(ax0, ax1, ax2) < Math.min(bx0, bx1, bx2) || Math.min(ax0, ax1, ax2) > Math.max(bx0, bx1, bx2)) return null;
  if (Math.max(ay0, ay1, ay2) < Math.min(by0, by1, by2) || Math.min(ay0, ay1, ay2) > Math.max(by0, by1, by2)) return null;
  if (Math.max(az0, az1, az2) < Math.min(bz0, bz1, bz2) || Math.min(az0, az1, az2) > Math.max(bz0, bz1, bz2)) return null;

  return (
    segmentIntersectsTriangle(ax0, ay0, az0, ax1, ay1, az1, bx0, by0, bz0, bx1, by1, bz1, bx2, by2, bz2) ||
    segmentIntersectsTriangle(ax1, ay1, az1, ax2, ay2, az2, bx0, by0, bz0, bx1, by1, bz1, bx2, by2, bz2) ||
    segmentIntersectsTriangle(ax2, ay2, az2, ax0, ay0, az0, bx0, by0, bz0, bx1, by1, bz1, bx2, by2, bz2) ||
    segmentIntersectsTriangle(bx0, by0, bz0, bx1, by1, bz1, ax0, ay0, az0, ax1, ay1, az1, ax2, ay2, az2) ||
    segmentIntersectsTriangle(bx1, by1, bz1, bx2, by2, bz2, ax0, ay0, az0, ax1, ay1, az1, ax2, ay2, az2) ||
    segmentIntersectsTriangle(bx2, by2, bz2, bx0, by0, bz0, ax0, ay0, az0, ax1, ay1, az1, ax2, ay2, az2)
  );
}

/** Exact closest point on triangle ABC to point P (Ericson, Real-Time Collision Detection §5.1.5). */
export function closestPointOnTriangle(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  out: [number, number, number],
): number {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    out[0] = ax; out[1] = ay; out[2] = az;
    return Math.hypot(px - ax, py - ay, pz - az);
  }

  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    out[0] = bx; out[1] = by; out[2] = bz;
    return Math.hypot(px - bx, py - by, pz - bz);
  }

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    out[0] = ax + v * abx; out[1] = ay + v * aby; out[2] = az + v * abz;
    return Math.hypot(px - out[0], py - out[1], pz - out[2]);
  }

  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    out[0] = cx; out[1] = cy; out[2] = cz;
    return Math.hypot(px - cx, py - cy, pz - cz);
  }

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    out[0] = ax + w * acx; out[1] = ay + w * acy; out[2] = az + w * acz;
    return Math.hypot(px - out[0], py - out[1], pz - out[2]);
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    out[0] = bx + w * (cx - bx); out[1] = by + w * (cy - by); out[2] = bz + w * (cz - bz);
    return Math.hypot(px - out[0], py - out[1], pz - out[2]);
  }

  const denom = 1.0 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  out[0] = ax + abx * v + acx * w;
  out[1] = ay + aby * v + acy * w;
  out[2] = az + abz * v + acz * w;
  return Math.hypot(px - out[0], py - out[1], pz - out[2]);
}

const CONTACT_BONES = [
  'hand_r',
  'index_03_r',
  'middle_03_r',
  'ring_03_r',
  'pinky_03_r',
  'thumb_03_r',
] as const;

/**
 * Evaluates exact triangle-triangle intersections and intentional palmar/pad contact-face
 * surface clearances between a deformed skinned hand mesh and a transformed pry bar mesh.
 */
export function evaluateExactGripContact(
  hand: TriMeshData,
  bar: TriMeshData,
  options: {
    readonly contactNormalDotMin?: number;
    readonly maxIntersectionSamples?: number;
  } = {},
): ExactGripContactReport {
  const contactNormalDotMin = options.contactNormalDotMin ?? 0.35;
  const maxSamples = options.maxIntersectionSamples ?? 12;

  // Hand world AABB (expanded by 30 mm to capture all mounted-region bar triangles: cord, collar, shaft)
  let hMinX = Infinity, hMinY = Infinity, hMinZ = Infinity;
  let hMaxX = -Infinity, hMaxY = -Infinity, hMaxZ = -Infinity;
  for (let i = 0; i < hand.positions.length; i += 3) {
    const x = hand.positions[i], y = hand.positions[i + 1], z = hand.positions[i + 2];
    if (x < hMinX) hMinX = x; if (x > hMaxX) hMaxX = x;
    if (y < hMinY) hMinY = y; if (y > hMaxY) hMaxY = y;
    if (z < hMinZ) hMinZ = z; if (z > hMaxZ) hMaxZ = z;
  }
  const padM = 0.03;
  hMinX -= padM; hMinY -= padM; hMinZ -= padM;
  hMaxX += padM; hMaxY += padM; hMaxZ += padM;

  // Filter bar triangles overlapping the expanded hand AABB and index them in a 15 mm spatial grid
  const cellM = 0.015;
  const mountedBarTris: number[] = [];
  const barTriMin = new Float32Array((bar.indices.length / 3) * 3);
  const barTriMax = new Float32Array((bar.indices.length / 3) * 3);
  const grid = new Map<string, number[]>();

  const cellKey = (cx: number, cy: number, cz: number) => `${cx},${cy},${cz}`;
  const bPos = bar.positions;
  const bIdx = bar.indices;
  const bTriCount = bIdx.length / 3;

  for (let t = 0; t < bTriCount; t++) {
    const i0 = bIdx[t * 3] * 3, i1 = bIdx[t * 3 + 1] * 3, i2 = bIdx[t * 3 + 2] * 3;
    const minX = Math.min(bPos[i0], bPos[i1], bPos[i2]);
    const maxX = Math.max(bPos[i0], bPos[i1], bPos[i2]);
    const minY = Math.min(bPos[i0 + 1], bPos[i1 + 1], bPos[i2 + 1]);
    const maxY = Math.max(bPos[i0 + 1], bPos[i1 + 1], bPos[i2 + 1]);
    const minZ = Math.min(bPos[i0 + 2], bPos[i1 + 2], bPos[i2 + 2]);
    const maxZ = Math.max(bPos[i0 + 2], bPos[i1 + 2], bPos[i2 + 2]);
    if (maxX < hMinX || minX > hMaxX || maxY < hMinY || minY > hMaxY || maxZ < hMinZ || minZ > hMaxZ) {
      continue;
    }
    mountedBarTris.push(t);
    barTriMin[t * 3] = minX; barTriMin[t * 3 + 1] = minY; barTriMin[t * 3 + 2] = minZ;
    barTriMax[t * 3] = maxX; barTriMax[t * 3 + 1] = maxY; barTriMax[t * 3 + 2] = maxZ;
    const cx0 = Math.floor(minX / cellM), cx1 = Math.floor(maxX / cellM);
    const cy0 = Math.floor(minY / cellM), cy1 = Math.floor(maxY / cellM);
    const cz0 = Math.floor(minZ / cellM), cz1 = Math.floor(maxZ / cellM);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const k = cellKey(cx, cy, cz);
          let arr = grid.get(k);
          if (!arr) { arr = []; grid.set(k, arr); }
          arr.push(t);
        }
      }
    }
  }

  // 1. Exact triangle-triangle intersection test across all hand triangles vs mounted bar triangles
  const hPos = hand.positions;
  const hIdx = hand.indices;
  const hTriCount = hIdx.length / 3;
  const seenStamp = new Int32Array(bTriCount);
  let stamp = 0;
  let intersectingTriPairs = 0;
  const intersectingByBone: Record<string, number> = {};
  const sampleIntersections: TriIntersectionHit[] = [];

  for (let ht = 0; ht < hTriCount; ht++) {
    const hi0 = hIdx[ht * 3] * 3, hi1 = hIdx[ht * 3 + 1] * 3, hi2 = hIdx[ht * 3 + 2] * 3;
    const minX = Math.min(hPos[hi0], hPos[hi1], hPos[hi2]);
    const maxX = Math.max(hPos[hi0], hPos[hi1], hPos[hi2]);
    const minY = Math.min(hPos[hi0 + 1], hPos[hi1 + 1], hPos[hi2 + 1]);
    const maxY = Math.max(hPos[hi0 + 1], hPos[hi1 + 1], hPos[hi2 + 1]);
    const minZ = Math.min(hPos[hi0 + 2], hPos[hi1 + 2], hPos[hi2 + 2]);
    const maxZ = Math.max(hPos[hi0 + 2], hPos[hi1 + 2], hPos[hi2 + 2]);
    const cx0 = Math.floor(minX / cellM), cx1 = Math.floor(maxX / cellM);
    const cy0 = Math.floor(minY / cellM), cy1 = Math.floor(maxY / cellM);
    const cz0 = Math.floor(minZ / cellM), cz1 = Math.floor(maxZ / cellM);

    stamp++;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        for (let cz = cz0; cz <= cz1; cz++) {
          const bucket = grid.get(cellKey(cx, cy, cz));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const bt = bucket[bi];
            if (seenStamp[bt] === stamp) continue;
            seenStamp[bt] = stamp;
            if (
              maxX < barTriMin[bt * 3] || minX > barTriMax[bt * 3] ||
              maxY < barTriMin[bt * 3 + 1] || minY > barTriMax[bt * 3 + 1] ||
              maxZ < barTriMin[bt * 3 + 2] || minZ > barTriMax[bt * 3 + 2]
            ) continue;
            const bi0 = bIdx[bt * 3] * 3, bi1 = bIdx[bt * 3 + 1] * 3, bi2 = bIdx[bt * 3 + 2] * 3;
            const hit = trianglesIntersect(hPos, hi0, hi1, hi2, bPos, bi0, bi1, bi2);
            if (hit) {
              intersectingTriPairs++;
              const bone = hand.primaryBone?.[hIdx[ht * 3]] ?? 'unknown';
              intersectingByBone[bone] = (intersectingByBone[bone] ?? 0) + 1;
              if (sampleIntersections.length < maxSamples) {
                const barY = bar.localY
                  ? (bar.localY[bIdx[bt * 3]] + bar.localY[bIdx[bt * 3 + 1]] + bar.localY[bIdx[bt * 3 + 2]]) / 3
                  : 0;
                sampleIntersections.push({
                  handTri: ht,
                  barTri: bt,
                  handBone: bone,
                  barLocalY: barY,
                  point: hit,
                });
              }
            }
          }
        }
      }
    }
  }

  // 2. Exact closest-surface distance for intentional contact-face vertices on palm + each distal pad
  const tmpClosest: [number, number, number] = [0, 0, 0];
  const bestClosest: [number, number, number] = [0, 0, 0];

  function exactClosestBarPoint(px: number, py: number, pz: number): { dist: number; qx: number; qy: number; qz: number; barY: number } {
    let bestD = Infinity;
    let bestBarTri = -1;
    // Check 3x3x3 neighborhood first, fall back to full mountedBarTris if empty or > cellM
    const cx = Math.floor(px / cellM), cy = Math.floor(py / cellM), cz = Math.floor(pz / cellM);
    stamp++;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = grid.get(cellKey(cx + dx, cy + dy, cz + dz));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const bt = bucket[i];
            if (seenStamp[bt] === stamp) continue;
            seenStamp[bt] = stamp;
            const bi0 = bIdx[bt * 3] * 3, bi1 = bIdx[bt * 3 + 1] * 3, bi2 = bIdx[bt * 3 + 2] * 3;
            const d = closestPointOnTriangle(
              px, py, pz,
              bPos[bi0], bPos[bi0 + 1], bPos[bi0 + 2],
              bPos[bi1], bPos[bi1 + 1], bPos[bi1 + 2],
              bPos[bi2], bPos[bi2 + 1], bPos[bi2 + 2],
              tmpClosest,
            );
            if (d < bestD) {
              bestD = d;
              bestClosest[0] = tmpClosest[0]; bestClosest[1] = tmpClosest[1]; bestClosest[2] = tmpClosest[2];
              bestBarTri = bt;
            }
          }
        }
      }
    }
    if (bestD > cellM) {
      for (let i = 0; i < mountedBarTris.length; i++) {
        const bt = mountedBarTris[i];
        // AABB lower-bound cull
        const dx = px < barTriMin[bt * 3] ? barTriMin[bt * 3] - px : px > barTriMax[bt * 3] ? px - barTriMax[bt * 3] : 0;
        if (dx >= bestD) continue;
        const dy = py < barTriMin[bt * 3 + 1] ? barTriMin[bt * 3 + 1] - py : py > barTriMax[bt * 3 + 1] ? py - barTriMax[bt * 3 + 1] : 0;
        if (dy >= bestD) continue;
        const dz = pz < barTriMin[bt * 3 + 2] ? barTriMin[bt * 3 + 2] - pz : pz > barTriMax[bt * 3 + 2] ? pz - barTriMax[bt * 3 + 2] : 0;
        if (dx * dx + dy * dy + dz * dz >= bestD * bestD) continue;
        const bi0 = bIdx[bt * 3] * 3, bi1 = bIdx[bt * 3 + 1] * 3, bi2 = bIdx[bt * 3 + 2] * 3;
        const d = closestPointOnTriangle(
          px, py, pz,
          bPos[bi0], bPos[bi0 + 1], bPos[bi0 + 2],
          bPos[bi1], bPos[bi1 + 1], bPos[bi1 + 2],
          bPos[bi2], bPos[bi2 + 1], bPos[bi2 + 2],
          tmpClosest,
        );
        if (d < bestD) {
          bestD = d;
          bestClosest[0] = tmpClosest[0]; bestClosest[1] = tmpClosest[1]; bestClosest[2] = tmpClosest[2];
          bestBarTri = bt;
        }
      }
    }
    const barY = bestBarTri >= 0 && bar.localY
      ? (bar.localY[bIdx[bestBarTri * 3]] + bar.localY[bIdx[bestBarTri * 3 + 1]] + bar.localY[bIdx[bestBarTri * 3 + 2]]) / 3
      : 0;
    return { dist: bestD, qx: bestClosest[0], qy: bestClosest[1], qz: bestClosest[2], barY };
  }

  let globalMinM = Infinity;
  const boneTotal: Record<string, number> = {};
  const boneSamples: Record<string, Array<{ distMm: number; normalDot: number; barY: number }>> = {};
  for (const b of CONTACT_BONES) {
    boneTotal[b] = 0;
    boneSamples[b] = [];
  }

  const vCount = hPos.length / 3;
  for (let i = 0; i < vCount; i++) {
    const px = hPos[i * 3], py = hPos[i * 3 + 1], pz = hPos[i * 3 + 2];
    const bone = hand.primaryBone?.[i] ?? 'unknown';
    const isTargetBone = bone in boneSamples && (hand.primaryWeight?.[i] ?? 0) >= 0.5;
    if (isTargetBone) boneTotal[bone]++;

    const res = exactClosestBarPoint(px, py, pz);
    if (res.dist < globalMinM) globalMinM = res.dist;
    if (!isTargetBone || !Number.isFinite(res.dist) || res.dist <= 1e-9) continue;

    const dirX = (res.qx - px) / res.dist;
    const dirY = (res.qy - py) / res.dist;
    const dirZ = (res.qz - pz) / res.dist;
    const nx = hand.normals[i * 3], ny = hand.normals[i * 3 + 1], nz = hand.normals[i * 3 + 2];
    const normalDot = nx * dirX + ny * dirY + nz * dirZ;
    if (normalDot >= contactNormalDotMin) {
      boneSamples[bone].push({ distMm: res.dist * 1000, normalDot, barY: res.barY });
    }
  }

  const contactFaces: ContactFaceStats[] = CONTACT_BONES.map((bone) => {
    const list = boneSamples[bone].sort((a, b) => a.distMm - b.distMm);
    if (list.length === 0) {
      return {
        bone,
        totalBoneVerts: boneTotal[bone],
        contactFaceVerts: 0,
        minDistMm: Infinity,
        patchP10DistMm: Infinity,
        patchMedianDistMm: Infinity,
        meanNormalDot: 0,
        nearestBarLocalY: 0,
      };
    }
    const patchN = Math.max(1, Math.min(list.length, Math.ceil(list.length * 0.25)));
    const p10Idx = Math.min(list.length - 1, Math.floor(list.length * 0.10));
    const medIdx = Math.floor(patchN / 2);
    let dotSum = 0;
    for (let k = 0; k < patchN; k++) dotSum += list[k].normalDot;
    return {
      bone,
      totalBoneVerts: boneTotal[bone],
      contactFaceVerts: list.length,
      minDistMm: +list[0].distMm.toFixed(2),
      patchP10DistMm: +list[p10Idx].distMm.toFixed(2),
      patchMedianDistMm: +list[medIdx].distMm.toFixed(2),
      meanNormalDot: +(dotSum / patchN).toFixed(2),
      nearestBarLocalY: +list[0].barY.toFixed(3),
    };
  });

  // 3. Exact thumb-vs-fingers self-intersection check (catches thumb tip poking through curled fingers)
  const thumbTris: number[] = [];
  const fingerTris: number[] = [];
  for (let t = 0; t < hTriCount; t++) {
    const b = hand.primaryBone?.[hIdx[t * 3]] ?? '';
    if (b === 'thumb_02_r' || b === 'thumb_03_r') thumbTris.push(t);
    else if (b.startsWith('index_') || b.startsWith('middle_') || b.startsWith('ring_') || b.startsWith('pinky_')) {
      fingerTris.push(t);
    }
  }
  let thumbSelfIntersections = 0;
  for (let i = 0; i < thumbTris.length; i++) {
    const tt = thumbTris[i];
    const ti0 = hIdx[tt * 3] * 3, ti1 = hIdx[tt * 3 + 1] * 3, ti2 = hIdx[tt * 3 + 2] * 3;
    for (let j = 0; j < fingerTris.length; j++) {
      const ft = fingerTris[j];
      const fi0 = hIdx[ft * 3] * 3, fi1 = hIdx[ft * 3 + 1] * 3, fi2 = hIdx[ft * 3 + 2] * 3;
      if (trianglesIntersect(hPos, ti0, ti1, ti2, hPos, fi0, fi1, fi2)) {
        thumbSelfIntersections++;
      }
    }
  }

  return {
    handTriCount: hTriCount,
    barMountedTriCount: mountedBarTris.length,
    intersectingTriPairs,
    intersectingByBone,
    sampleIntersections,
    thumbSelfIntersections,
    contactFaces,
    globalMinVertexToBarMm: +(globalMinM * 1000).toFixed(2),
  };
}
