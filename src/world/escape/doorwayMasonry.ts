import * as THREE from 'three';

/** A small repeatable random source: the same seed gives the same numbers on every load. */
function cleaveRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Blocks smaller than this many triangles (the little chips) are left as they are. */
export const DOORWAY_CLEAVE_MIN_TRIANGLES = 100;
/** How many break faces each block gets. */
export const DOORWAY_CLEAVE_PLANES = 7;

/**
 * Order 495ea (c): the fallen blocks of `doorway_masonry.glb` are neat boxes and read as a pile of cubes.
 * This breaks each block along a few flat faces, the way stone splits: for every block (a set of triangles that
 * hang together) it picks `DOORWAY_CLEAVE_PLANES` directions from the block's own place, and every point that lies
 * beyond the break face in that direction is laid onto the face. Corners and edges come off as flat facets.
 *
 * Nothing is added and nothing grows: a point only moves toward its block's middle and never leaves the box the
 * block filled before, so each block stays inside the space it had. The count of points and triangles does not
 * change.
 * The same file gives the same shape on every load.
 */
export function cleaveDoorwayBlocks(geom: THREE.BufferGeometry): void {
  if (geom.userData.doorwayMasonryCleaved) return;
  const pos = geom.getAttribute('position');
  if (!pos) return;
  const vertCount = pos.count;
  const index = geom.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(vertCount / 3);
  if (triCount === 0) return;

  // Points that share a place count as one point, so a block's faces hang together.
  const keyToPoint = new Map<string, number>();
  const pointOf = new Int32Array(vertCount);
  for (let i = 0; i < vertCount; i++) {
    const key = `${Math.round(pos.getX(i) * 200)},${Math.round(pos.getY(i) * 200)},${Math.round(pos.getZ(i) * 200)}`;
    let p = keyToPoint.get(key);
    if (p === undefined) {
      p = keyToPoint.size;
      keyToPoint.set(key, p);
    }
    pointOf[i] = p;
  }
  const parent = new Int32Array(keyToPoint.size);
  for (let i = 0; i < parent.length; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    while (parent[x] !== r) {
      const next = parent[x];
      parent[x] = r;
      x = next;
    }
    return r;
  };
  const triBlock = new Int32Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const a = find(pointOf[index ? index.getX(t * 3) : t * 3]);
    const b = find(pointOf[index ? index.getX(t * 3 + 1) : t * 3 + 1]);
    const c = find(pointOf[index ? index.getX(t * 3 + 2) : t * 3 + 2]);
    parent[b] = a;
    parent[find(c)] = a;
  }
  const blockTris = new Map<number, number>();
  for (let t = 0; t < triCount; t++) {
    const r = find(pointOf[index ? index.getX(t * 3) : t * 3]);
    triBlock[t] = r;
    blockTris.set(r, (blockTris.get(r) ?? 0) + 1);
  }
  const blockVerts = new Map<number, number[]>();
  for (let i = 0; i < vertCount; i++) {
    const r = find(pointOf[i]);
    if ((blockTris.get(r) ?? 0) < DOORWAY_CLEAVE_MIN_TRIANGLES) continue;
    let list = blockVerts.get(r);
    if (!list) {
      list = [];
      blockVerts.set(r, list);
    }
    list.push(i);
  }

  for (const verts of blockVerts.values()) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const i of verts) {
      cx += pos.getX(i);
      cy += pos.getY(i);
      cz += pos.getZ(i);
    }
    cx /= verts.length;
    cy /= verts.length;
    cz /= verts.length;
    // The box the block fills before it is broken: no point may leave it.
    let minX = Infinity;
    let minY = Infinity;
    let minZ = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let maxZ = -Infinity;
    for (const i of verts) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    // The seed comes from where the block lies in the file, so it is the same on every load.
    const seed = (Math.round(cx * 100) * 73856093) ^ (Math.round(cy * 100) * 19349663) ^ (Math.round(cz * 100) * 83492791);
    const rand = cleaveRandom(seed);
    for (let k = 0; k < DOORWAY_CLEAVE_PLANES; k++) {
      // A direction spread evenly over the ball; the first is tipped up so the top of a block is never left square.
      const u = k === 0 ? 0.55 + rand() * 0.35 : rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - u * u));
      const nx = Math.cos(theta) * r;
      const ny = u;
      const nz = Math.sin(theta) * r;
      let reach = 0;
      for (const i of verts) {
        const d = (pos.getX(i) - cx) * nx + (pos.getY(i) - cy) * ny + (pos.getZ(i) - cz) * nz;
        if (d > reach) reach = d;
      }
      if (reach <= 0) continue;
      const cut = reach * (0.52 + rand() * 0.26);
      for (const i of verts) {
        const d = (pos.getX(i) - cx) * nx + (pos.getY(i) - cy) * ny + (pos.getZ(i) - cz) * nz;
        if (d > cut) {
          const over = d - cut;
          pos.setXYZ(
            i,
            Math.min(maxX, Math.max(minX, pos.getX(i) - nx * over)),
            Math.min(maxY, Math.max(minY, pos.getY(i) - ny * over)),
            Math.min(maxZ, Math.max(minZ, pos.getZ(i) - nz * over)),
          );
        }
      }
    }
  }
  pos.needsUpdate = true;
  // The break faces need their own facing: work every point's facing out again from the triangles it belongs to.
  if (geom.getAttribute('normal')) geom.computeVertexNormals();
  geom.userData.doorwayMasonryCleaved = true;
}

/**
 * Softens the overly sharp rectangular silhouettes and harsh horizontal stripe
 * contrast on the exterior `doorway_masonry.glb` collapsed blocks in `escape.s13a`.
 * Operates strictly in escape-unit space with zero extra draw calls or textures.
 */
export function shapeDoorwayMasonry(geom: THREE.BufferGeometry): void {
  if (geom.userData.doorwayMasonryShaped) return;
  const pos = geom.getAttribute('position');
  if (!pos) return;
  cleaveDoorwayBlocks(geom);

  const vertCount = pos.count;
  const keyToBucket = new Map<string, number>();
  const vertBucket = new Int32Array(vertCount);
  const bx: number[] = [];
  const by: number[] = [];
  const bz: number[] = [];
  const bnx: number[] = [];
  const bny: number[] = [];
  const bnz: number[] = [];

  for (let i = 0; i < vertCount; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;
    let b = keyToBucket.get(key);
    if (b === undefined) {
      b = bx.length;
      keyToBucket.set(key, b);
      bx.push(x);
      by.push(y);
      bz.push(z);
      bnx.push(0);
      bny.push(0);
      bnz.push(0);
    }
    vertBucket[i] = b;
  }

  // Accumulate area-weighted face normals per welded vertex bucket so seams stay watertight
  const index = geom.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(vertCount / 3);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    v0.fromBufferAttribute(pos, i0);
    v1.fromBufferAttribute(pos, i1);
    v2.fromBufferAttribute(pos, i2);
    e1.subVectors(v1, v0);
    e2.subVectors(v2, v0);
    fn.crossVectors(e1, e2);

    const b0 = vertBucket[i0];
    const b1 = vertBucket[i1];
    const b2 = vertBucket[i2];
    bnx[b0] += fn.x; bny[b0] += fn.y; bnz[b0] += fn.z;
    bnx[b1] += fn.x; bny[b1] += fn.y; bnz[b1] += fn.z;
    bnx[b2] += fn.x; bny[b2] += fn.y; bnz[b2] += fn.z;
  }

  const bucketCount = bx.length;
  const dxArr = new Float32Array(bucketCount);
  const dyArr = new Float32Array(bucketCount);
  const dzArr = new Float32Array(bucketCount);

  for (let b = 0; b < bucketCount; b++) {
    const len = Math.hypot(bnx[b], bny[b], bnz[b]) || 1;
    bnx[b] /= len;
    bny[b] /= len;
    bnz[b] /= len;

    const x = bx[b];
    const y = by[b];
    const z = bz[b];
    // Deterministic multi-frequency stone erosion along welded normal so blocks
    // lose razor-straight rectangular silhouettes without opening any cracks.
    const w1 =
      Math.sin(x * 3.1 + z * 2.4 + y * 1.9) * 0.55 +
      Math.cos(x * 6.3 - z * 4.7 + y * 3.8) * 0.30 +
      Math.sin(x * 11.7 + y * 9.1 - z * 8.3) * 0.15;
    const isCourtBlock = z > 4.0;
    const amp = isCourtBlock ? 0.055 : 0.038;
    // Gently pull sharp upper corners inward on the two large court blocks
    const upperCornerPull =
      isCourtBlock && y > -0.45 ? -0.045 * THREE.MathUtils.smoothstep(y, -0.45, 0.0) : 0;
    const disp = w1 * amp + upperCornerPull;

    dxArr[b] = bnx[b] * disp;
    dyArr[b] = bny[b] * disp * 0.7;
    dzArr[b] = bnz[b] * disp;
  }

  const origNormal = geom.getAttribute('normal');
  for (let i = 0; i < vertCount; i++) {
    const b = vertBucket[i];
    pos.setXYZ(
      i,
      pos.getX(i) + dxArr[b],
      pos.getY(i) + dyArr[b],
      pos.getZ(i) + dzArr[b],
    );
    if (origNormal) {
      // Blend 38% toward welded smooth normal to soften crisp box edges while preserving chiseled rock faces
      const nx = origNormal.getX(i) * 0.62 + bnx[b] * 0.38;
      const ny = origNormal.getY(i) * 0.62 + bny[b] * 0.38;
      const nz = origNormal.getZ(i) * 0.62 + bnz[b] * 0.38;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      origNormal.setXYZ(i, nx / nLen, ny / nLen, nz / nLen);
    }
  }

  pos.needsUpdate = true;
  if (origNormal) origNormal.needsUpdate = true;
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  geom.userData.doorwayMasonryShaped = true;
}

/**
 * Replaces the bright pale horizontally-striped look of `doorway_masonry`
 * with cool moonlit weathered desert sandstone that matches the s13a guardians,
 * tomb facade, sand mound, and dark foreground boulders.
 */
export function finishDoorwayMasonry(m: THREE.MeshStandardMaterial): void {
  // Subdue baked horizontal stripe grooves in the normal map while retaining micro-roughness
  m.normalScale.set(0.42, 0.42);
  m.roughness = 0.96;
  m.metalness = 0.0;
  m.customProgramCacheKey = () => 'escape-doorway-masonry-v7';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMasonryPos;
varying vec3 vMasonryLocalNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMasonryPos = position;
vMasonryLocalNormal = normalize(normal);`,
      );

    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMasonryPos;
varying vec3 vMasonryLocalNormal;
float masonryHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float masonryNoise(vec2 p) {
  vec2 cell = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(masonryHash(cell), masonryHash(cell + vec2(1., 0.)), f.x),
    mix(masonryHash(cell + vec2(0., 1.)), masonryHash(cell + 1.), f.x),
    f.y
  );
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  // Compress baked pale horizontal stripe contrast while preserving subtle stone grain (linear space)
  float bakedLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  float flatStone = mix(0.32, bakedLuma, 0.16);

  // World-space weathered desert sandstone mottling, fine mineral grit, and hairline fissures (3-noise fast path)
  vec2 rockUV1 = vMasonryPos.xz * 2.1 + vec2(vMasonryPos.y * 1.45, -vMasonryPos.y * 0.95);
  vec2 rockUV2 = vMasonryPos.xy * 11.5 + vec2(vMasonryPos.z * 9.3, -vMasonryPos.z * 6.7);
  float mottle = masonryNoise(rockUV1);
  float grit = masonryNoise(rockUV2);
  float fineVein = abs(masonryNoise(rockUV1 * 5.6 + vec2(mottle * 1.6, grit * 1.1)) - 0.5) * 2.0;
  // Crisp hairline fissures broken by grit (replaces wide marbled bands);
  // slightly stronger fracture contrast on the broad flat fallen court slabs
  float isCourt = step(4.0, vMasonryPos.z);
  float crackFloor = mix(0.56, 0.44, isCourt);
  float crackDark = mix(crackFloor, 1.0, smoothstep(0.012, 0.078, fineVein + (grit - 0.5) * 0.04));
  float stoneVar = clamp(mottle * 0.58 + grit * 0.42, 0.0, 1.0);

  // Warm-neutral desert sandstone albedo so cool blue moonlight yields natural silver-taupe
  // limestone rubble matching the s13a guardians and tomb facade (SR4 13a Front Falls Take 2).
  // Doorway heap blocks (isCourt == 0) catch slightly brighter moonlit chalk-limestone fill
  // on their steep cleaved flanks so they tie into the guardian statues (Trial 127).
  vec3 deepStone = mix(vec3(0.038, 0.034, 0.030), vec3(0.026, 0.023, 0.020), isCourt);
  vec3 midStone = mix(vec3(0.168, 0.152, 0.132), vec3(0.132, 0.118, 0.100), isCourt);
  vec3 dustyTop = mix(vec3(0.315, 0.292, 0.262), vec3(0.285, 0.262, 0.232), isCourt);
  float topMask = smoothstep(0.22, 0.85, vMasonryLocalNormal.y);
  // Wind-blown silver-taupe sand drift patches across the flat upper face of fallen court slabs
  float courtDrift = smoothstep(0.40, 0.78, mottle * 0.72 + grit * 0.28);
  float dustAmt = topMask * mix(0.72 * (0.72 + 0.28 * grit), 0.16 + 0.46 * courtDrift, isCourt);
  vec3 stoneTint = mix(mix(deepStone, midStone, stoneVar), dustyTop, dustAmt);

  // Subtle sedimentary bedding ledges on steep cleaved flanks + cool moonlit upper-bevel rim catch
  float sideFace = 1.0 - topMask;
  float sideBed = 0.5 + 0.5 * sin(vMasonryPos.y * 19.5 + mottle * 2.6);
  float sideStep = mix(0.84, 1.12, sideBed);
  float upperBevel = smoothstep(0.18, 0.56, vMasonryLocalNormal.y) * (1.0 - smoothstep(0.68, 0.94, vMasonryLocalNormal.y));
  stoneTint *= mix(1.0, sideStep, sideFace * 0.78);
  stoneTint += vec3(0.036, 0.042, 0.054) * upperBevel * (0.55 + 0.45 * grit);

  // Ground lower block edges into moonlit court floor and doorway sand mound
  float courtGround = mix(0.24, 1.0, smoothstep(-1.20, -0.32, vMasonryPos.y));
  float heapGround = mix(0.56, 1.0, smoothstep(-0.72, 0.24, vMasonryPos.y));
  float groundAO = mix(heapGround, courtGround, isCourt);

  // Keep foreground court blocks grounded in value beside the dark foreground canyon boulders
  float courtDepthFade = mix(1.0, 0.52, isCourt);

  diffuseColor.rgb = stoneTint * (0.76 + 0.62 * flatStone) * crackDark * groundAO * courtDepthFade;
}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * 0.96, 0.86, 0.98);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
metalnessFactor = 0.0;`,
      );
  };
  m.needsUpdate = true;
}
