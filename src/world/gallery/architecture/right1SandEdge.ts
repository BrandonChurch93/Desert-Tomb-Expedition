import * as THREE from 'three';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash2(x: number, z: number): number {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function noise2(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export interface SubdivideRegionXZ {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * Conformal Red-Green local triangle subdivision on an indexed sand mesh.
 * Splits every triangle overlapping `region` into 4 sub-triangles (1:4) and
 * closes boundary neighbors conformally (1:2 or 1:3) with zero T-junctions.
 */
export function subdivideSandRegionConformal(
  sourceGeom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
  region: SubdivideRegionXZ,
): THREE.BufferGeometry {
  const srcPos = sourceGeom.getAttribute('position') as THREE.BufferAttribute;
  const srcNorm = sourceGeom.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const srcUv = sourceGeom.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const srcUv1 = sourceGeom.getAttribute('uv1') as THREE.BufferAttribute | undefined;
  const srcIdx = sourceGeom.getIndex();
  if (!srcIdx) return sourceGeom.clone();

  const [ox, , oz] = sandOffset;
  const positions: number[] = Array.from(srcPos.array as Float32Array);
  const normals: number[] | null = srcNorm ? Array.from(srcNorm.array as Float32Array) : null;
  const uvs: number[] | null = srcUv ? Array.from(srcUv.array as Float32Array) : null;
  const uv1s: number[] | null = srcUv1 ? Array.from(srcUv1.array as Float32Array) : null;

  const idxArr = srcIdx.array;
  const triCount = Math.floor(idxArr.length / 3);
  const edgeMid = new Map<string, number>();

  const edgeKey = (a: number, b: number): string => (a < b ? `${a}_${b}` : `${b}_${a}`);

  const getOrCreateMid = (a: number, b: number): number => {
    const key = edgeKey(a, b);
    const existing = edgeMid.get(key);
    if (existing !== undefined) return existing;
    const newIdx = positions.length / 3;
    positions.push(
      0.5 * (positions[a * 3] + positions[b * 3]),
      0.5 * (positions[a * 3 + 1] + positions[b * 3 + 1]),
      0.5 * (positions[a * 3 + 2] + positions[b * 3 + 2]),
    );
    if (normals) {
      let nx = 0.5 * (normals[a * 3] + normals[b * 3]);
      let ny = 0.5 * (normals[a * 3 + 1] + normals[b * 3 + 1]);
      let nz = 0.5 * (normals[a * 3 + 2] + normals[b * 3 + 2]);
      const len = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / len, ny / len, nz / len);
    }
    if (uvs) {
      uvs.push(
        0.5 * (uvs[a * 2] + uvs[b * 2]),
        0.5 * (uvs[a * 2 + 1] + uvs[b * 2 + 1]),
      );
    }
    if (uv1s) {
      uv1s.push(
        0.5 * (uv1s[a * 2] + uv1s[b * 2]),
        0.5 * (uv1s[a * 2 + 1] + uv1s[b * 2 + 1]),
      );
    }
    edgeMid.set(key, newIdx);
    return newIdx;
  };

  const inRegion = (vi: number): boolean => {
    const wx = ox + positions[vi * 3];
    const wz = oz + positions[vi * 3 + 2];
    return wx >= region.minX && wx <= region.maxX && wz >= region.minZ && wz <= region.maxZ;
  };

  const marked = new Uint8Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const a = idxArr[t * 3];
    const b = idxArr[t * 3 + 1];
    const c = idxArr[t * 3 + 2];
    const cx = ox + (positions[a * 3] + positions[b * 3] + positions[c * 3]) / 3;
    const cz = oz + (positions[a * 3 + 2] + positions[b * 3 + 2] + positions[c * 3 + 2]) / 3;
    const centerIn =
      cx >= region.minX && cx <= region.maxX && cz >= region.minZ && cz <= region.maxZ;
    if (centerIn || inRegion(a) || inRegion(b) || inRegion(c)) {
      marked[t] = 1;
      getOrCreateMid(a, b);
      getOrCreateMid(b, c);
      getOrCreateMid(c, a);
    }
  }

  const outIndices: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const a = idxArr[t * 3];
    const b = idxArr[t * 3 + 1];
    const c = idxArr[t * 3 + 2];
    const mab = edgeMid.get(edgeKey(a, b));
    const mbc = edgeMid.get(edgeKey(b, c));
    const mca = edgeMid.get(edgeKey(c, a));
    const splitCount =
      (mab !== undefined ? 1 : 0) + (mbc !== undefined ? 1 : 0) + (mca !== undefined ? 1 : 0);

    if (splitCount === 0) {
      outIndices.push(a, b, c);
    } else if (splitCount === 3) {
      outIndices.push(a, mab!, mca!);
      outIndices.push(mab!, b, mbc!);
      outIndices.push(mca!, mbc!, c);
      outIndices.push(mab!, mbc!, mca!);
    } else if (splitCount === 1) {
      if (mab !== undefined) {
        outIndices.push(a, mab, c);
        outIndices.push(mab, b, c);
      } else if (mbc !== undefined) {
        outIndices.push(a, b, mbc);
        outIndices.push(a, mbc, c);
      } else {
        outIndices.push(a, b, mca!);
        outIndices.push(mca!, b, c);
      }
    } else {
      if (mab === undefined) {
        outIndices.push(a, b, mbc!);
        outIndices.push(a, mbc!, mca!);
        outIndices.push(mca!, mbc!, c);
      } else if (mbc === undefined) {
        outIndices.push(a, mab, mca!);
        outIndices.push(mab, b, c);
        outIndices.push(mab, c, mca!);
      } else {
        outIndices.push(a, mab, c);
        outIndices.push(mab, b, mbc!);
        outIndices.push(mab, mbc!, c);
      }
    }
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (normals) out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  if (uvs) out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (uv1s) out.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1s, 2));
  out.setIndex(outIndices);
  return out;
}

/** World-space bounds of the isolated Right 1 rough-tier sand fix. */
export const RIGHT1_SAND_REGION = {
  minX: 1.35,
  maxX: 4.35,
  minZ: -77.95,
  maxZ: -73.05,
} as const;

/**
 * Evaluates the exact vertex shader displacement used by `applySandEdgeFeather`
 * so unit tests can verify zero flipped triangles in XZ.
 */
export function evaluateSandShaderXZ(
  lx: number,
  ly: number,
  aSandLip: number,
  useRight1Fix: boolean,
): { tx: number; ty: number } {
  const legacyLip = smoothstep(0.048, 0.0, ly) * smoothstep(0.3, 0.85, Math.abs(lx));
  const useCustom = useRight1Fix && aSandLip >= 0;
  const lipT = useCustom ? aSandLip : legacyLip;
  const slideM = 0.52;
  const signX = lx < 0 ? -1 : 1;
  return {
    tx: lx - signX * slideM * lipT,
    ty: Math.max(ly, 0.005 * lipT),
  };
}

/**
 * Counts how many triangles in the Right 1 sand region invert their XZ orientation
 * under `applySandEdgeFeather`'s vertex displacement.
 */
export function countFlippedRight1SandTriangles(
  geom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
  useRight1Fix: boolean,
): number {
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const lipAttr = geom.getAttribute('aSandLip') as THREE.BufferAttribute | undefined;
  const idx = geom.getIndex();
  if (!idx) return 0;
  const [ox, , oz] = sandOffset;
  let flipped = 0;

  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    const b = idx.getX(i + 1);
    const c = idx.getX(i + 2);
    const ax = pos.getX(a), ay = pos.getY(a), az = pos.getZ(a);
    const bx = pos.getX(b), by = pos.getY(b), bz = pos.getZ(b);
    const cx = pos.getX(c), cy = pos.getY(c), cz = pos.getZ(c);
    const mwx = ox + (ax + bx + cx) / 3;
    const mwz = oz + (az + bz + cz) / 3;
    if (
      mwx < RIGHT1_SAND_REGION.minX ||
      mwx > RIGHT1_SAND_REGION.maxX ||
      mwz < RIGHT1_SAND_REGION.minZ ||
      mwz > RIGHT1_SAND_REGION.maxZ
    ) {
      continue;
    }
    const area0 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (Math.abs(area0) < 1e-8) continue;

    const la = lipAttr ? lipAttr.getX(a) : -1;
    const lb = lipAttr ? lipAttr.getX(b) : -1;
    const lc = lipAttr ? lipAttr.getX(c) : -1;
    const ta = evaluateSandShaderXZ(ax, ay, la, useRight1Fix);
    const tb = evaluateSandShaderXZ(bx, by, lb, useRight1Fix);
    const tc = evaluateSandShaderXZ(cx, cy, lc, useRight1Fix);
    const area1 = (tb.tx - ta.tx) * (cz - az) - (bz - az) * (tc.tx - ta.tx);
    if (area0 * area1 < 0) flipped++;
  }
  return flipped;
}

/**
 * Builds the isolated Right 1 rough-tier sand geometry:
 * 1. Conformal Red-Green local subdivision strictly around Right 1's plinth foot and flanking edge.
 * 2. Eliminates the non-monotonic column-3 furrow dips (`wz in [-77.75..-73.30]`) that caused
 *    `applySandEdgeFeather` to fold 7 triangles over themselves and leave razor-sharp angular/crescent
 *    seams right beside Right 1.
 * 3. Smoothly fills Right 1's front-aisle plinth corner V-trough `(2.65, -74.80)` with natural wind-drifted sand.
 * 4. Computes a per-vertex `aSandLip` attribute (`-1.0` everywhere outside Right 1) that restricts
 *    inward lip feathering strictly to the true monotonic inner edge so zero triangles invert.
 *
 * Left 1 (`wx < 0`), Bays 2–8 (`wz < -78.0`), and the untouched `film` tier remain bit-for-bit unchanged.
 */
export function buildRight1SandEdgeGeometry(
  sandBaseGeom: THREE.BufferGeometry,
  sandOffset: readonly [number, number, number],
): THREE.BufferGeometry {
  // Pass 1: Right 1 plinth foot + both flanking self-folding furrow zones (wz -77.70..-73.20)
  const pass1 = subdivideSandRegionConformal(sandBaseGeom, sandOffset, {
    minX: 1.65,
    maxX: 3.85,
    minZ: -77.70,
    maxZ: -73.20,
  });
  // Pass 2: tighter conformal pass around Right 1's front-aisle corner (2.65, -74.80)
  const geom = subdivideSandRegionConformal(pass1, sandOffset, {
    minX: 2.35,
    maxX: 3.22,
    minZ: -75.25,
    maxZ: -74.45,
  });
  pass1.dispose();

  const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
  const [ox, , oz] = sandOffset;

  // Find true inner boundary vertices (on edges belonging to only 1 triangle, with ly <= 0.005)
  const idx = geom.getIndex();
  const edgeUse = new Map<string, number>();
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      const b = idx.getX(i + 1);
      const c = idx.getX(i + 2);
      for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
        const key = u < v ? `${u}_${v}` : `${v}_${u}`;
        edgeUse.set(key, (edgeUse.get(key) ?? 0) + 1);
      }
    }
  }
  const isBoundaryVert = new Uint8Array(posAttr.count);
  for (const [key, count] of edgeUse.entries()) {
    if (count === 1) {
      const sep = key.indexOf('_');
      const u = Number(key.slice(0, sep));
      const v = Number(key.slice(sep + 1));
      isBoundaryVert[u] = 1;
      isBoundaryVert[v] = 1;
    }
  }

  // Track original normals so vertices outside Right 1 stay bit-for-bit untouched
  const origNorm = geom.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const origNormCopy = origNorm ? new Float32Array(origNorm.array as Float32Array) : null;
  const touched = new Uint8Array(posAttr.count);

  // Right 1 asymmetric wind-drifted sand lobes (strictly Right 1, wx > 0)
  const lobes = [
    // Right 1 front-aisle corner trough fill (removes the steep V-cut at (2.65, -74.80))
    { cx: 2.74, cz: -74.76, rx: 0.66, rz: 0.58, rise: 0.160, additive: false },
    // Tight corner-foot fillet resolved by Pass 2 conformal subdivision
    { cx: 2.68, cz: -74.84, rx: 0.44, rz: 0.44, rise: 0.070, additive: true },
    // Right 1 front-outer gentle shoulder
    { cx: 3.48, cz: -74.76, rx: 0.62, rz: 0.44, rise: 0.068, additive: false },
    // Right 1 aisle-mid soft pocket
    { cx: 2.68, cz: -75.28, rx: 0.48, rz: 0.46, rise: 0.062, additive: false },
  ];

  // Record per-row inner boundary X on Right 1 so we can ensure strictly monotonic height rise
  const boundarySamples: Array<{ wz: number; wx: number }> = [];
  for (let i = 0; i < posAttr.count; i++) {
    const wx = ox + posAttr.getX(i);
    const ly = posAttr.getY(i);
    const wz = oz + posAttr.getZ(i);
    if (
      isBoundaryVert[i] &&
      ly <= 0.005 &&
      wx >= 1.3 &&
      wx <= 2.4 &&
      wz >= RIGHT1_SAND_REGION.minZ - 0.5 &&
      wz <= RIGHT1_SAND_REGION.maxZ + 0.5
    ) {
      boundarySamples.push({ wz, wx });
    }
  }
  boundarySamples.sort((a, b) => a.wz - b.wz);

  const sampleInnerEdgeX = (wz: number): number => {
    if (boundarySamples.length === 0) return 1.9;
    if (wz <= boundarySamples[0].wz) return boundarySamples[0].wx;
    const last = boundarySamples[boundarySamples.length - 1];
    if (wz >= last.wz) return last.wx;
    for (let k = 0; k < boundarySamples.length - 1; k++) {
      const p0 = boundarySamples[k];
      const p1 = boundarySamples[k + 1];
      if (wz >= p0.wz && wz <= p1.wz) {
        const span = p1.wz - p0.wz;
        const t = span > 1e-5 ? (wz - p0.wz) / span : 0;
        return p0.wx + (p1.wx - p0.wx) * t;
      }
    }
    return 1.9;
  };

  const aSandLip = new Float32Array(posAttr.count);
  aSandLip.fill(-1.0);

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    let ly = posAttr.getY(i);
    const lz = posAttr.getZ(i);
    const wx = ox + lx;
    const wz = oz + lz;

    // Strictly Right 1 region only — Left 1 (wx < 0) and Bays 2–8 (wz < -77.95) are 100% untouched
    if (
      wx < RIGHT1_SAND_REGION.minX ||
      wx > RIGHT1_SAND_REGION.maxX ||
      wz < RIGHT1_SAND_REGION.minZ ||
      wz > RIGHT1_SAND_REGION.maxZ
    ) {
      continue;
    }

    const zEnv =
      smoothstep(RIGHT1_SAND_REGION.minZ, RIGHT1_SAND_REGION.minZ + 0.35, wz) *
      smoothstep(RIGHT1_SAND_REGION.maxZ, RIGHT1_SAND_REGION.maxZ - 0.35, wz);
    if (zEnv <= 1e-4) continue;

    const edgeX = sampleInnerEdgeX(wz);
    const distFromEdge = Math.max(0, wx - edgeX);

    // 1. Eliminate non-monotonic column-3 furrow dips (e.g. y=0.013..0.038 behind y=0.037..0.047)
    //    so height rises smoothly and monotonically from the inner flagstone edge toward Right 1.
    const monoFloor = 0.052 * smoothstep(0.18, 0.52, distFromEdge) + 0.042 * smoothstep(0.52, 0.98, distFromEdge);
    const targetMonoY = Math.max(ly, ly + (monoFloor - ly) * zEnv);
    if (targetMonoY > ly + 1e-5) {
      ly = targetMonoY;
      touched[i] = 1;
    }

    // 2. Smooth Right 1 plinth-foot drift fill (only inside Bay 1, never lifting the thin inner lip)
    const lipGuard = smoothstep(0.008, 0.032, ly) * smoothstep(0.20, 0.55, distFromEdge);
    if (lipGuard > 1e-4 && wz >= -76.35 && wz <= -73.65) {
      let addY = 0;
      for (let k = 0; k < lobes.length; k++) {
        const l = lobes[k];
        const dx = (wx - l.cx) / l.rx;
        const dz = (wz - l.cz) / l.rz;
        const r2 = dx * dx + dz * dz;
        if (r2 < 1.0) {
          const w = (1 - r2) * (1 - r2);
          if (l.additive) addY += l.rise * w;
          else addY = Math.max(addY, l.rise * w);
        }
      }
      if (addY > 1e-5) {
        const ripple = (noise2(wx * 3.8 + 1.7, wz * 3.8 + 4.3) - 0.5) * 0.010;
        ly += (addY + ripple * Math.min(1, addY * 8)) * lipGuard * zEnv;
        touched[i] = 1;
      }
    }

    if (touched[i]) {
      posAttr.setY(i, ly);
    }

    // 3. Monotonic, fold-free lip slide weight strictly decaying with distance from the inner edge
    //    so d(tx)/d(wx) >= 1 everywhere in Right 1 (mathematically impossible for outer vertices to cross inner ones).
    const customLip = 1.0 - smoothstep(0.0, 0.42, distFromEdge);
    aSandLip[i] = customLip;
  }

  posAttr.needsUpdate = true;
  geom.setAttribute('aSandLip', new THREE.BufferAttribute(aSandLip, 1));

  // Recompute smooth vertex normals only for the touched Right 1 vertices so untouched areas stay identical
  geom.computeVertexNormals();
  if (origNormCopy) {
    const newNorm = geom.getAttribute('normal') as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      if (!touched[i]) {
        newNorm.setXYZ(i, origNormCopy[i * 3], origNormCopy[i * 3 + 1], origNormCopy[i * 3 + 2]);
      }
    }
    newNorm.needsUpdate = true;
  }

  return geom;
}
