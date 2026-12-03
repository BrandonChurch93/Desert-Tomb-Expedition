// Deterministic procedural geometry helpers for src/hands/.
// Zero Math.random, zero wall clock, zero external URLs.

import * as THREE from 'three';
import { hashInts, toUnit } from '../core/random';

/**
 * Merges an array of BufferGeometries into a single non-indexed BufferGeometry
 * with normalized position, normal, and uv attributes. Disposes intermediate clones.
 */
export function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  const normalized: THREE.BufferGeometry[] = [];
  let totalVerts = 0;

  for (const raw of geometries) {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    const pos = g.getAttribute('position');
    if (!pos || pos.count === 0) {
      g.dispose();
      continue;
    }
    if (!g.getAttribute('uv')) {
      const uvs = new Float32Array(pos.count * 2);
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    }
    totalVerts += pos.count;
    normalized.push(g);
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);

  let vOffset = 0;
  for (const g of normalized) {
    const pos = g.getAttribute('position');
    const norm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      const i3 = (vOffset + i) * 3;
      const i2 = (vOffset + i) * 2;
      positions[i3] = pos.getX(i);
      positions[i3 + 1] = pos.getY(i);
      positions[i3 + 2] = pos.getZ(i);
      normals[i3] = norm.getX(i);
      normals[i3 + 1] = norm.getY(i);
      normals[i3 + 2] = norm.getZ(i);
      uvs[i2] = uv.getX(i);
      uvs[i2 + 1] = uv.getY(i);
    }

    vOffset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Applies a transform matrix in-place and returns the geometry for fluent composition.
 */
export function transformGeometry(
  geo: THREE.BufferGeometry,
  pos?: [number, number, number],
  rot?: [number, number, number],
  scale?: [number, number, number],
): THREE.BufferGeometry {
  const m = new THREE.Matrix4();
  const p = pos ? new THREE.Vector3(pos[0], pos[1], pos[2]) : new THREE.Vector3(0, 0, 0);
  const q = rot
    ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], 'XYZ'))
    : new THREE.Quaternion();
  const s = scale ? new THREE.Vector3(scale[0], scale[1], scale[2]) : new THREE.Vector3(1, 1, 1);
  m.compose(p, q, s);
  geo.applyMatrix4(m);
  return geo;
}

/**
 * Deterministically perturbs vertices along their normals using spatial integer hashing,
 * giving hand-forged / carved / weathered organic imperfection without Math.random.
 */
export function perturbVerticesSeeded(
  geo: THREE.BufferGeometry,
  seed: number,
  salt: number,
  amplitude: number,
  quantizeScale = 1000,
): THREE.BufferGeometry {
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Quantize position so welded seam vertices displace identically (no cracks).
    const qx = Math.round(x * quantizeScale);
    const qy = Math.round(y * quantizeScale);
    const qz = Math.round(z * quantizeScale);
    const h = toUnit(hashInts(seed, salt, qx * 73856093 ^ qy * 19349663 ^ qz * 83492791));
    const d = (h * 2 - 1) * amplitude;
    pos.setXYZ(i, x + norm.getX(i) * d, y + norm.getY(i) * d, z + norm.getZ(i) * d);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Counts triangles in a BufferGeometry.
 */
export function countGeometryTriangles(geo: THREE.BufferGeometry): number {
  if (geo.index) {
    return Math.floor(geo.index.count / 3);
  }
  const pos = geo.getAttribute('position');
  return pos ? Math.floor(pos.count / 3) : 0;
}
