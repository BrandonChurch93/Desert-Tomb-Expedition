// Branch-only Burial R13 prototype: modest local linen-relief & aged-flax tone/roughness
// adjustment for the post-mask wrapped forehead/face of burial_mummy (Area 8).
// Uses a feathered, seam-safe, mip-safe 3D object-space selection with zero changes to
// room lighting, cameras, input, baked PNGs, or mummy.glb.

import * as THREE from 'three';

export interface MummyLinenReliefParams {
  readonly zRange: readonly [number, number];
  readonly yRange: readonly [number, number];
  readonly nyRange: readonly [number, number];
  readonly metalRange: readonly [number, number];
  readonly normalBoost: number;
  readonly weaveFreq: number;
  readonly weaveAmp: number;
  /** Linear-light RGB multiplier applied to decoded sRGB albedo in ShaderChunk.map_fragment. */
  readonly albedoMulLinear: readonly [number, number, number];
  readonly roughnessLift: number;
  readonly roughnessMin: number;
  readonly roughnessMax: number;
}

export const MUMMY_LINEN_RELIEF_PARAMS: MummyLinenReliefParams = {
  // Object-space selection in mummy.glb local coordinates (origin [0, -2.86, -110.25])
  zRange: [-0.80, -0.73],
  yRange: [0.31, 0.36],
  nyRange: [0.05, 0.35],
  metalRange: [0.03, 0.08],
  // Modest local cloth adjustments targeting kit/sheets/burial.md (#826a4a, roughness 0.94)
  // and torso linen normal relief without overshooting or disturbing outside areas.
  // albedoMulLinear [0.606, 0.573, 0.528] equals ~[0.80, 0.78, 0.75] in sRGB on the forehead mean.
  normalBoost: 0.45,
  weaveFreq: 260.0,
  weaveAmp: 0.06,
  albedoMulLinear: [0.606, 0.573, 0.528],
  roughnessLift: 0.045,
  roughnessMin: 0.90,
  roughnessMax: 0.97,
};

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

function srgbToLinear255(c255: number): number {
  const c = clamp(c255 / 255, 0, 1);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb255(cLin: number): number {
  const c = clamp(cLin, 0, 1);
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return s * 255;
}

/** Exact CPU reference evaluator for the feathered, seam-safe, mip-safe 3D object-space mask. */
export function evaluateMummyHeadWeight(
  localPos: readonly [number, number, number],
  localNormal: readonly [number, number, number],
  metalness: number,
  params: MummyLinenReliefParams = MUMMY_LINEN_RELIEF_PARAMS,
): number {
  const wz = 1 - smoothstep(params.zRange[0], params.zRange[1], localPos[2]);
  const wy = smoothstep(params.yRange[0], params.yRange[1], localPos[1]);
  const wny = smoothstep(params.nyRange[0], params.nyRange[1], localNormal[1]);
  const wnm = 1 - smoothstep(params.metalRange[0], params.metalRange[1], metalness);
  return wz * wy * wny * wnm;
}

export interface LinenReliefInputSample {
  readonly localPos: readonly [number, number, number];
  readonly localNormal: readonly [number, number, number];
  readonly albedoRgb: readonly [number, number, number];
  readonly normalXY: readonly [number, number];
  readonly roughness: number;
  readonly metalness: number;
  readonly uv: readonly [number, number];
  readonly uvFootprint?: number;
}

export interface LinenReliefOutputSample {
  readonly weight: number;
  readonly albedoRgb: readonly [number, number, number];
  readonly normalXYMag: number;
  readonly roughness: number;
}

/** Exact CPU reference evaluator matching applyMummyLinenReliefShader() for analytic testing. */
export function evaluateMummyLinenReliefSample(
  sample: LinenReliefInputSample,
  params: MummyLinenReliefParams = MUMMY_LINEN_RELIEF_PARAMS,
): LinenReliefOutputSample {
  const w = evaluateMummyHeadWeight(sample.localPos, sample.localNormal, sample.metalness, params);
  if (w <= 0) {
    return {
      weight: 0,
      albedoRgb: sample.albedoRgb,
      normalXYMag: Math.hypot(sample.normalXY[0], sample.normalXY[1]),
      roughness: sample.roughness,
    };
  }

  const r = linearToSrgb255(srgbToLinear255(sample.albedoRgb[0]) * (1 + (params.albedoMulLinear[0] - 1) * w));
  const g = linearToSrgb255(srgbToLinear255(sample.albedoRgb[1]) * (1 + (params.albedoMulLinear[1] - 1) * w));
  const b = linearToSrgb255(srgbToLinear255(sample.albedoRgb[2]) * (1 + (params.albedoMulLinear[2] - 1) * w));

  const footprint = sample.uvFootprint ?? 0;
  const mipAtten = 1 - smoothstep(0.22, 0.48, footprint * params.weaveFreq);
  const twoPiF = Math.PI * 2 * params.weaveFreq;
  const wx = Math.cos(sample.uv[0] * twoPiF) * Math.sin(sample.uv[1] * twoPiF * 0.5);
  const wy = Math.sin(sample.uv[0] * twoPiF * 0.5) * Math.cos(sample.uv[1] * twoPiF);

  const scale = 1 + params.normalBoost * w;
  const baseZ = Math.sqrt(Math.max(1e-4, 1 - sample.normalXY[0] ** 2 - sample.normalXY[1] ** 2));
  const nx = sample.normalXY[0] * scale + wx * params.weaveAmp * w * mipAtten;
  const ny = sample.normalXY[1] * scale + wy * params.weaveAmp * w * mipAtten;
  const normalXYMag = Math.hypot(nx, ny) / Math.hypot(nx, ny, baseZ);

  const targetRough = clamp(sample.roughness + params.roughnessLift, params.roughnessMin, params.roughnessMax);
  const roughness = sample.roughness + (targetRough - sample.roughness) * w;

  return {
    weight: w,
    albedoRgb: [r, g, b],
    normalXYMag,
    roughness,
  };
}

/**
 * Returns true unless `?mummyLinenRelief=0` (or `off`/`false`) is explicitly passed in the URL query string.
 * Enables matched A/B shader captures without altering scene defaults, lighting, or settings.
 */
export function isMummyLinenReliefEnabled(search?: string): boolean {
  const raw = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  if (!raw) return true;
  const val = new URLSearchParams(raw).get('mummyLinenRelief');
  if (val === null) return true;
  const norm = val.trim().toLowerCase();
  return norm !== '0' && norm !== 'false' && norm !== 'off';
}

/**
 * Attaches the R13 local linen-relief shader patch to burial_mummy_mat only.
 * Preserves single draw call, zero emissive, existing room lights, and outside-mask controls.
 */
export function applyMummyLinenReliefShader(
  material: THREE.MeshStandardMaterial,
  params: MummyLinenReliefParams = MUMMY_LINEN_RELIEF_PARAMS,
): void {
  const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${n}`);

  const cacheKey = `burial_mummy_linen_relief_r14:${JSON.stringify(params)}`;
  material.customProgramCacheKey = () => cacheKey;
  material.userData = {
    ...material.userData,
    linenRelief: { active: true, version: 'r14', params },
  };

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMummyLocalPos;
varying vec3 vMummyLocalNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vMummyLocalPos = position;
vMummyLocalNormal = normal;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vMummyLocalPos;
varying vec3 vMummyLocalNormal;
float mummyHeadMaskR13(float metalVal) {
  float wz = 1.0 - smoothstep(${f(params.zRange[0])}, ${f(params.zRange[1])}, vMummyLocalPos.z);
  float wy = smoothstep(${f(params.yRange[0])}, ${f(params.yRange[1])}, vMummyLocalPos.y);
  float wny = smoothstep(${f(params.nyRange[0])}, ${f(params.nyRange[1])}, normalize(vMummyLocalNormal).y);
  float wnm = 1.0 - smoothstep(${f(params.metalRange[0])}, ${f(params.metalRange[1])}, metalVal);
  return wz * wy * wny * wnm;
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float mummyMetalSampleR13 = 0.0;
#ifdef USE_METALNESSMAP
  mummyMetalSampleR13 = texture2D( metalnessMap, vMetalnessMapUv ).b;
#endif
float mummyHeadW = mummyHeadMaskR13(mummyMetalSampleR13);
diffuseColor.rgb *= mix(vec3(1.0), vec3(${f(params.albedoMulLinear[0])}, ${f(params.albedoMulLinear[1])}, ${f(params.albedoMulLinear[2])}), mummyHeadW);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor + ${f(params.roughnessLift)}, ${f(params.roughnessMin)}, ${f(params.roughnessMax)}), mummyHeadW);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
  vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
  vec2 mummyNormalScaleR13 = normalScale * (1.0 + ${f(params.normalBoost)} * mummyHeadW);
  mapN.xy *= mummyNormalScaleR13;
  if (mummyHeadW > 0.001) {
    vec2 uvDerivR13 = max(abs(dFdx(vNormalMapUv)), abs(dFdy(vNormalMapUv)));
    float uvFootR13 = max(uvDerivR13.x, uvDerivR13.y);
    float mipAttenR13 = 1.0 - smoothstep(0.22, 0.48, uvFootR13 * ${f(params.weaveFreq)});
    float twoPiFR13 = 6.2831853 * ${f(params.weaveFreq)};
    vec2 weaveR13 = vec2(
      cos(vNormalMapUv.x * twoPiFR13) * sin(vNormalMapUv.y * twoPiFR13 * 0.5),
      sin(vNormalMapUv.x * twoPiFR13 * 0.5) * cos(vNormalMapUv.y * twoPiFR13)
    );
    mapN.xy += weaveR13 * (${f(params.weaveAmp)} * mummyHeadW * mipAttenR13);
  }
  normal = normalize( tbn * mapN );
#else
  #include <normal_fragment_maps>
#endif`,
      );
  };
}
