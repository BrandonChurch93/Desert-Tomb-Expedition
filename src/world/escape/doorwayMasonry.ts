import * as THREE from 'three';

/**
 * Softens the overly sharp rectangular silhouettes and harsh horizontal stripe
 * contrast on the exterior `doorway_masonry.glb` collapsed blocks in `escape.s13a`.
 * Operates strictly in escape-unit space with zero extra draw calls or textures.
 */
export function shapeDoorwayMasonry(geom: THREE.BufferGeometry): void {
  if (geom.userData.doorwayMasonryShaped) return;
  const pos = geom.getAttribute('position');
  if (!pos) return;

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
  m.customProgramCacheKey = () => 'escape-doorway-masonry-v2';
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
  float flatStone = mix(0.32, bakedLuma, 0.18);

  // World-space isotropic weathered sandstone mottling, pitting, and dark fracture veins
  vec2 rockUV1 = vMasonryPos.xz * 1.85 + vec2(vMasonryPos.y * 1.15, -vMasonryPos.y * 0.85);
  vec2 rockUV2 = vMasonryPos.xy * 7.5 + vec2(vMasonryPos.z * 6.1, -vMasonryPos.z * 3.7);
  vec2 rockUV3 = vMasonryPos.xz * 15.0 + vec2(vMasonryPos.y * 11.0, vMasonryPos.z * 9.0);
  float mottle = masonryNoise(rockUV1);
  float grit = masonryNoise(rockUV2);
  float finePits = masonryNoise(rockUV3);
  float veinField = abs(masonryNoise(rockUV1 * 3.2 + vec2(mottle * 2.1, grit * 0.9)) - 0.5) * 2.0;
  float crackDark = mix(0.45, 1.0, smoothstep(0.05, 0.24, veinField));
  float stoneVar = clamp(mottle * 0.48 + grit * 0.34 + finePits * 0.18, 0.0, 1.0);

  // Linear-space weathered desert sandstone palette: neutral-warm dark stone that reads
  // naturally cool-lit under s13a moonlight (matches guardians, tomb facade, and canyon boulders)
  vec3 deepStone = vec3(0.028, 0.026, 0.024);
  vec3 midStone = vec3(0.115, 0.104, 0.088);
  vec3 dustyTop = vec3(0.155, 0.140, 0.118);
  float topMask = smoothstep(0.25, 0.88, vMasonryLocalNormal.y);
  vec3 stoneTint = mix(mix(deepStone, midStone, stoneVar), dustyTop, topMask * 0.38);

  // Ground lower block edges into moonlit court floor and doorway sand mound
  float isCourt = step(4.0, vMasonryPos.z);
  float courtGround = mix(0.34, 1.0, smoothstep(-1.20, -0.45, vMasonryPos.y));
  float heapGround = mix(0.46, 1.0, smoothstep(-0.72, 0.22, vMasonryPos.y));
  float groundAO = mix(heapGround, courtGround, isCourt);

  // Keep foreground court blocks slightly darker so they sit naturally beside dark canyon boulders
  float courtDepthFade = mix(1.0, 0.72, isCourt);

  diffuseColor.rgb = stoneTint * (0.78 + 0.65 * flatStone) * crackDark * groundAO * courtDepthFade;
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
