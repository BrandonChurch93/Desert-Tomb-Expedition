import * as THREE from 'three';

export interface DeformedHandMesh {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  dominantBoneName: string[];
  triDominantBone: string[];
}

export interface TransformedToolMesh {
  positions: Float32Array;
  indices: Uint32Array;
  worldToToolLocal: THREE.Matrix4;
  toolLocalToWorld: THREE.Matrix4;
}

export interface ContactFaceMetrics {
  bone: string;
  totalBoneVerts: number;
  contactFaceVerts: number;
  minDistMm: number;
  patchP10DistMm: number;
  patchMedianDistMm: number;
  meanNormalDot: number;
  nearestToolLocalY: number;
}

export interface ExactTorchGripReport {
  handTriCount: number;
  toolMountedTriCount: number;
  intersectingTriPairs: number;
  intersectingByBone: Record<string, number>;
  thumbSelfIntersections: number;
  contactFaces: ContactFaceMetrics[];
  globalMinVertexToToolMm: number;
}

export function extractDeformedSkinnedMesh(skinned: THREE.SkinnedMesh): DeformedHandMesh {
  skinned.updateMatrixWorld(true);
  skinned.skeleton.update();
  const geo = skinned.geometry;
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const idxAttr = geo.getIndex();
  const skinIdx = geo.getAttribute('skinIndex') as THREE.BufferAttribute;
  const skinW = geo.getAttribute('skinWeight') as THREE.BufferAttribute;
  const vCount = posAttr.count;

  const positions = new Float32Array(vCount * 3);
  const dominantBoneName: string[] = new Array(vCount);
  const v = new THREE.Vector3();

  for (let i = 0; i < vCount; i++) {
    v.fromBufferAttribute(posAttr, i);
    skinned.applyBoneTransform(i, v);
    v.applyMatrix4(skinned.matrixWorld);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y;
    positions[i * 3 + 2] = v.z;

    let bestW = -1;
    let bestB = 0;
    for (let k = 0; k < 4; k++) {
      const w = k === 0 ? skinW.getX(i) : k === 1 ? skinW.getY(i) : k === 2 ? skinW.getZ(i) : skinW.getW(i);
      if (w > bestW) {
        bestW = w;
        bestB = k === 0 ? skinIdx.getX(i) : k === 1 ? skinIdx.getY(i) : k === 2 ? skinIdx.getZ(i) : skinIdx.getW(i);
      }
    }
    dominantBoneName[i] = skinned.skeleton.bones[bestB]?.name ?? 'unknown';
  }

  const indices = idxAttr
    ? new Uint32Array(idxAttr.array)
    : Uint32Array.from({ length: vCount }, (_, i) => i);

  // Compute smooth outward vertex normals from deformed triangles
  const normals = new Float32Array(vCount * 3);
  const triCount = indices.length / 3;
  const triDominantBone: string[] = new Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const i0 = indices[t * 3];
    const i1 = indices[t * 3 + 1];
    const i2 = indices[t * 3 + 2];
    triDominantBone[t] = dominantBoneName[i0];
    const ax = positions[i0 * 3], ay = positions[i0 * 3 + 1], az = positions[i0 * 3 + 2];
    const bx = positions[i1 * 3], by = positions[i1 * 3 + 1], bz = positions[i1 * 3 + 2];
    const cx = positions[i2 * 3], cy = positions[i2 * 3 + 1], cz = positions[i2 * 3 + 2];
    const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
    const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;
    normals[i0 * 3] += nx; normals[i0 * 3 + 1] += ny; normals[i0 * 3 + 2] += nz;
    normals[i1 * 3] += nx; normals[i1 * 3 + 1] += ny; normals[i1 * 3 + 2] += nz;
    normals[i2 * 3] += nx; normals[i2 * 3 + 1] += ny; normals[i2 * 3 + 2] += nz;
  }
  for (let i = 0; i < vCount; i++) {
    const nx = normals[i * 3], ny = normals[i * 3 + 1], nz = normals[i * 3 + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }

  return { positions, normals, indices, dominantBoneName, triDominantBone };
}

export function extractTransformedToolMesh(toolRoot: THREE.Object3D): TransformedToolMesh {
  toolRoot.updateMatrixWorld(true);
  const posList: number[] = [];
  const idxList: number[] = [];
  const v = new THREE.Vector3();
  let vertOffset = 0;

  toolRoot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible) return;
    const geo = mesh.geometry;
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
      posList.push(v.x, v.y, v.z);
    }
    const idx = geo.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) idxList.push(idx.getX(i) + vertOffset);
    } else {
      for (let i = 0; i < pos.count; i++) idxList.push(i + vertOffset);
    }
    vertOffset += pos.count;
  });

  const toolLocalToWorld = toolRoot.matrixWorld.clone();
  const worldToToolLocal = toolLocalToWorld.clone().invert();
  return {
    positions: new Float32Array(posList),
    indices: new Uint32Array(idxList),
    worldToToolLocal,
    toolLocalToWorld,
  };
}

function closestPointOnTriangleSq(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
  out: Float64Array,
): number {
  const abx = bx - ax, aby = by - ay, abz = bz - az;
  const acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    out[0] = ax; out[1] = ay; out[2] = az;
    return apx * apx + apy * apy + apz * apz;
  }
  const bpx = px - bx, bpy = py - by, bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    out[0] = bx; out[1] = by; out[2] = bz;
    return bpx * bpx + bpy * bpy + bpz * bpz;
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    const qx = ax + v * abx, qy = ay + v * aby, qz = az + v * abz;
    out[0] = qx; out[1] = qy; out[2] = qz;
    const dx = px - qx, dy = py - qy, dz = pz - qz;
    return dx * dx + dy * dy + dz * dz;
  }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    out[0] = cx; out[1] = cy; out[2] = cz;
    return cpx * cpx + cpy * cpy + cpz * cpz;
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    const qx = ax + w * acx, qy = ay + w * acy, qz = az + w * acz;
    out[0] = qx; out[1] = qy; out[2] = qz;
    const dx = px - qx, dy = py - qy, dz = pz - qz;
    return dx * dx + dy * dy + dz * dz;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    const qx = bx + w * (cx - bx), qy = by + w * (cy - by), qz = bz + w * (cz - bz);
    out[0] = qx; out[1] = qy; out[2] = qz;
    const dx = px - qx, dy = py - qy, dz = pz - qz;
    return dx * dx + dy * dy + dz * dz;
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  const qx = ax + abx * v + acx * w;
  const qy = ay + aby * v + acy * w;
  const qz = az + abz * v + acz * w;
  out[0] = qx; out[1] = qy; out[2] = qz;
  const dx = px - qx, dy = py - qy, dz = pz - qz;
  return dx * dx + dy * dy + dz * dz;
}

function segmentIntersectsTriangle(
  p0x: number, p0y: number, p0z: number,
  p1x: number, p1y: number, p1z: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
): boolean {
  const dx = p1x - p0x, dy = p1y - p0y, dz = p1z - p0z;
  const e1x = bx - ax, e1y = by - ay, e1z = bz - az;
  const e2x = cx - ax, e2y = cy - ay, e2z = cz - az;
  const hx = dy * e2z - dz * e2y;
  const hy = dz * e2x - dx * e2z;
  const hz = dx * e2y - dy * e2x;
  const det = e1x * hx + e1y * hy + e1z * hz;
  if (Math.abs(det) < 1e-10) return false;
  const invDet = 1 / det;
  const sx = p0x - ax, sy = p0y - ay, sz = p0z - az;
  const u = invDet * (sx * hx + sy * hy + sz * hz);
  if (u < 0 || u > 1) return false;
  const qx = sy * e1z - sz * e1y;
  const qy = sz * e1x - sx * e1z;
  const qz = sx * e1y - sy * e1x;
  const v = invDet * (dx * qx + dy * qy + dz * qz);
  if (v < 0 || u + v > 1) return false;
  const t = invDet * (e2x * qx + e2y * qy + e2z * qz);
  return t >= 1e-6 && t <= 1 - 1e-6;
}

function trianglesIntersect(
  a0x: number, a0y: number, a0z: number,
  a1x: number, a1y: number, a1z: number,
  a2x: number, a2y: number, a2z: number,
  b0x: number, b0y: number, b0z: number,
  b1x: number, b1y: number, b1z: number,
  b2x: number, b2y: number, b2z: number,
): boolean {
  return (
    segmentIntersectsTriangle(a0x, a0y, a0z, a1x, a1y, a1z, b0x, b0y, b0z, b1x, b1y, b1z, b2x, b2y, b2z) ||
    segmentIntersectsTriangle(a1x, a1y, a1z, a2x, a2y, a2z, b0x, b0y, b0z, b1x, b1y, b1z, b2x, b2y, b2z) ||
    segmentIntersectsTriangle(a2x, a2y, a2z, a0x, a0y, a0z, b0x, b0y, b0z, b1x, b1y, b1z, b2x, b2y, b2z) ||
    segmentIntersectsTriangle(b0x, b0y, b0z, b1x, b1y, b1z, a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z) ||
    segmentIntersectsTriangle(b1x, b1y, b1z, b2x, b2y, b2z, a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z) ||
    segmentIntersectsTriangle(b2x, b2y, b2z, b0x, b0y, b0z, a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z)
  );
}

const LEFT_CONTACT_BONES = [
  'hand_l',
  'index_03_l',
  'middle_03_l',
  'ring_03_l',
  'pinky_03_l',
  'thumb_03_l',
] as const;

export function evaluateExactTorchGripContact(
  hand: DeformedHandMesh,
  tool: TransformedToolMesh,
): ExactTorchGripReport {
  const hPos = hand.positions;
  const hNorm = hand.normals;
  const hIdx = hand.indices;
  const hTriCount = hIdx.length / 3;

  // Compute hand world AABB expanded by 3 cm to filter mounted tool triangles
  let hMinX = Infinity, hMinY = Infinity, hMinZ = Infinity;
  let hMaxX = -Infinity, hMaxY = -Infinity, hMaxZ = -Infinity;
  for (let i = 0; i < hPos.length; i += 3) {
    const x = hPos[i], y = hPos[i + 1], z = hPos[i + 2];
    if (x < hMinX) hMinX = x; if (x > hMaxX) hMaxX = x;
    if (y < hMinY) hMinY = y; if (y > hMaxY) hMaxY = y;
    if (z < hMinZ) hMinZ = z; if (z > hMaxZ) hMaxZ = z;
  }
  const pad = 0.03;
  hMinX -= pad; hMinY -= pad; hMinZ -= pad;
  hMaxX += pad; hMaxY += pad; hMaxZ += pad;

  const tPos = tool.positions;
  const tIdx = tool.indices;
  const tTriTotal = tIdx.length / 3;
  const mountedTris: number[] = [];
  const tBbox = new Float32Array(tTriTotal * 6);

  for (let t = 0; t < tTriTotal; t++) {
    const i0 = tIdx[t * 3] * 3, i1 = tIdx[t * 3 + 1] * 3, i2 = tIdx[t * 3 + 2] * 3;
    const x0 = tPos[i0], y0 = tPos[i0 + 1], z0 = tPos[i0 + 2];
    const x1 = tPos[i1], y1 = tPos[i1 + 1], z1 = tPos[i1 + 2];
    const x2 = tPos[i2], y2 = tPos[i2 + 1], z2 = tPos[i2 + 2];
    const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
    const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
    const minZ = Math.min(z0, z1, z2), maxZ = Math.max(z0, z1, z2);
    if (maxX < hMinX || minX > hMaxX || maxY < hMinY || minY > hMaxY || maxZ < hMinZ || minZ > hMaxZ) continue;
    const o = t * 6;
    tBbox[o] = minX; tBbox[o + 1] = minY; tBbox[o + 2] = minZ;
    tBbox[o + 3] = maxX; tBbox[o + 4] = maxY; tBbox[o + 5] = maxZ;
    mountedTris.push(t);
  }

  // Exact hand-vs-torch triangle-triangle intersection
  let intersectingTriPairs = 0;
  const intersectingByBone: Record<string, number> = {};
  const thumbTris: number[] = [];
  const fingerTris: number[] = [];

  for (let ht = 0; ht < hTriCount; ht++) {
    const bone = hand.triDominantBone[ht];
    if (bone.startsWith('thumb_02_') || bone.startsWith('thumb_03_')) thumbTris.push(ht);
    else if (
      bone.startsWith('index_') ||
      bone.startsWith('middle_') ||
      bone.startsWith('ring_') ||
      bone.startsWith('pinky_')
    ) {
      fingerTris.push(ht);
    }

    const i0 = hIdx[ht * 3] * 3, i1 = hIdx[ht * 3 + 1] * 3, i2 = hIdx[ht * 3 + 2] * 3;
    const a0x = hPos[i0], a0y = hPos[i0 + 1], a0z = hPos[i0 + 2];
    const a1x = hPos[i1], a1y = hPos[i1 + 1], a1z = hPos[i1 + 2];
    const a2x = hPos[i2], a2y = hPos[i2 + 1], a2z = hPos[i2 + 2];
    const minX = Math.min(a0x, a1x, a2x), maxX = Math.max(a0x, a1x, a2x);
    const minY = Math.min(a0y, a1y, a2y), maxY = Math.max(a0y, a1y, a2y);
    const minZ = Math.min(a0z, a1z, a2z), maxZ = Math.max(a0z, a1z, a2z);

    for (let m = 0; m < mountedTris.length; m++) {
      const tt = mountedTris[m];
      const o = tt * 6;
      if (maxX < tBbox[o] || minX > tBbox[o + 3] || maxY < tBbox[o + 1] || minY > tBbox[o + 4] || maxZ < tBbox[o + 2] || minZ > tBbox[o + 5]) continue;
      const j0 = tIdx[tt * 3] * 3, j1 = tIdx[tt * 3 + 1] * 3, j2 = tIdx[tt * 3 + 2] * 3;
      if (trianglesIntersect(
        a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z,
        tPos[j0], tPos[j0 + 1], tPos[j0 + 2],
        tPos[j1], tPos[j1 + 1], tPos[j1 + 2],
        tPos[j2], tPos[j2 + 1], tPos[j2 + 2],
      )) {
        intersectingTriPairs++;
        intersectingByBone[bone] = (intersectingByBone[bone] ?? 0) + 1;
      }
    }
  }

  // Exact thumb-vs-finger self-intersection
  let thumbSelfIntersections = 0;
  for (let a = 0; a < thumbTris.length; a++) {
    const ht = thumbTris[a];
    const i0 = hIdx[ht * 3] * 3, i1 = hIdx[ht * 3 + 1] * 3, i2 = hIdx[ht * 3 + 2] * 3;
    const a0x = hPos[i0], a0y = hPos[i0 + 1], a0z = hPos[i0 + 2];
    const a1x = hPos[i1], a1y = hPos[i1 + 1], a1z = hPos[i1 + 2];
    const a2x = hPos[i2], a2y = hPos[i2 + 1], a2z = hPos[i2 + 2];
    const minX = Math.min(a0x, a1x, a2x), maxX = Math.max(a0x, a1x, a2x);
    const minY = Math.min(a0y, a1y, a2y), maxY = Math.max(a0y, a1y, a2y);
    const minZ = Math.min(a0z, a1z, a2z), maxZ = Math.max(a0z, a1z, a2z);
    for (let b = 0; b < fingerTris.length; b++) {
      const ft = fingerTris[b];
      const j0 = hIdx[ft * 3] * 3, j1 = hIdx[ft * 3 + 1] * 3, j2 = hIdx[ft * 3 + 2] * 3;
      const b0x = hPos[j0], b0y = hPos[j0 + 1], b0z = hPos[j0 + 2];
      const b1x = hPos[j1], b1y = hPos[j1 + 1], b1z = hPos[j1 + 2];
      const b2x = hPos[j2], b2y = hPos[j2 + 1], b2z = hPos[j2 + 2];
      if (
        maxX < Math.min(b0x, b1x, b2x) || minX > Math.max(b0x, b1x, b2x) ||
        maxY < Math.min(b0y, b1y, b2y) || minY > Math.max(b0y, b1y, b2y) ||
        maxZ < Math.min(b0z, b1z, b2z) || minZ > Math.max(b0z, b1z, b2z)
      ) continue;
      if (trianglesIntersect(a0x, a0y, a0z, a1x, a1y, a1z, a2x, a2y, a2z, b0x, b0y, b0z, b1x, b1y, b1z, b2x, b2y, b2z)) {
        thumbSelfIntersections++;
      }
    }
  }

  // Closest surface distance on intentional contact faces for palm and each distal pad
  const q = new Float64Array(3);
  const bestQ = new Float64Array(3);
  const tmpLocal = new THREE.Vector3();
  const contactFaces: ContactFaceMetrics[] = [];
  let globalMinVertexToToolMm = Infinity;

  for (const targetBone of LEFT_CONTACT_BONES) {
    let totalBoneVerts = 0;
    const dists: number[] = [];
    const dots: number[] = [];
    let bestDistSq = Infinity;
    let bestLocalY = 0;

    for (let v = 0; v < hand.dominantBoneName.length; v++) {
      if (hand.dominantBoneName[v] !== targetBone) continue;
      totalBoneVerts++;
      const px = hPos[v * 3], py = hPos[v * 3 + 1], pz = hPos[v * 3 + 2];
      let minSq = Infinity;
      for (let m = 0; m < mountedTris.length; m++) {
        const tt = mountedTris[m];
        const o = tt * 6;
        const dx = px < tBbox[o] ? tBbox[o] - px : px > tBbox[o + 3] ? px - tBbox[o + 3] : 0;
        const dy = py < tBbox[o + 1] ? tBbox[o + 1] - py : py > tBbox[o + 4] ? py - tBbox[o + 4] : 0;
        const dz = pz < tBbox[o + 2] ? tBbox[o + 2] - pz : pz > tBbox[o + 5] ? pz - tBbox[o + 5] : 0;
        if (dx * dx + dy * dy + dz * dz >= minSq) continue;
        const j0 = tIdx[tt * 3] * 3, j1 = tIdx[tt * 3 + 1] * 3, j2 = tIdx[tt * 3 + 2] * 3;
        const dSq = closestPointOnTriangleSq(
          px, py, pz,
          tPos[j0], tPos[j0 + 1], tPos[j0 + 2],
          tPos[j1], tPos[j1 + 1], tPos[j1 + 2],
          tPos[j2], tPos[j2 + 1], tPos[j2 + 2],
          q,
        );
        if (dSq < minSq) {
          minSq = dSq;
          bestQ[0] = q[0]; bestQ[1] = q[1]; bestQ[2] = q[2];
        }
      }
      const d = Math.sqrt(minSq);
      const dMm = d * 1000;
      if (dMm < globalMinVertexToToolMm) globalMinVertexToToolMm = dMm;
      const toX = (bestQ[0] - px) / (d || 1);
      const toY = (bestQ[1] - py) / (d || 1);
      const toZ = (bestQ[2] - pz) / (d || 1);
      const ndot = hNorm[v * 3] * toX + hNorm[v * 3 + 1] * toY + hNorm[v * 3 + 2] * toZ;
      if (ndot >= 0.35) {
        dists.push(dMm);
        dots.push(ndot);
        if (minSq < bestDistSq) {
          bestDistSq = minSq;
          tmpLocal.set(bestQ[0], bestQ[1], bestQ[2]).applyMatrix4(tool.worldToToolLocal);
          bestLocalY = tmpLocal.y;
        }
      }
    }

    dists.sort((a, b) => a - b);
    const n = dists.length;
    const meanDot = n ? dots.reduce((a, b) => a + b, 0) / n : 0;
    contactFaces.push({
      bone: targetBone,
      totalBoneVerts,
      contactFaceVerts: n,
      minDistMm: n ? +dists[0].toFixed(2) : 999,
      patchP10DistMm: n ? +dists[Math.floor(n * 0.1)].toFixed(2) : 999,
      patchMedianDistMm: n ? +dists[Math.floor(n * 0.5)].toFixed(2) : 999,
      meanNormalDot: +meanDot.toFixed(2),
      nearestToolLocalY: +bestLocalY.toFixed(3),
    });
  }

  return {
    handTriCount: hTriCount,
    toolMountedTriCount: mountedTris.length,
    intersectingTriPairs,
    intersectingByBone,
    thumbSelfIntersections,
    contactFaces,
    globalMinVertexToToolMm: +globalMinVertexToToolMm.toFixed(2),
  };
}
