// Phase 0 RGBM power 4 lightmap decoder & Three.js MeshStandardMaterial patch.
// Matches pipeline/blender/test/encode.py:
//   linear = (rgb / 255) * (alpha / 255)^4 * range
// Alpha is NOT premultiplied; texture is sampled in linear space on UV channel 1 (TEXCOORD_1).

import * as THREE from 'three';

export const RGBM_POWER = 4;

export interface LightmapMeta {
  readonly group: string;
  readonly fireId: string;
  readonly fireIndex: number;
  readonly firePosition: readonly [number, number, number];
  readonly encoding: 'rgbm_pow4';
  readonly power: number;
  readonly range: number;
  readonly premultiplyAlpha: boolean;
  readonly width: number;
  readonly height: number;
}

/** Pure CPU decoder matching the GPU shader formula, used for tests and verification. */
export function decodeRgbmPow4(
  r8: number,
  g8: number,
  b8: number,
  a8: number,
  range: number,
): [number, number, number] {
  const m = Math.pow(a8 / 255, RGBM_POWER) * range;
  return [(r8 / 255) * m, (g8 / 255) * m, (b8 / 255) * m];
}

/** Pure CPU encoder matching pipeline/blender/test/encode.py, used for round-trip unit tests. */
export function encodeRgbmPow4(
  r: number,
  g: number,
  b: number,
  range: number,
): [number, number, number, number] {
  if (range <= 0) return [0, 0, 0, 1];
  const maxC = Math.max(0, r, g, b);
  const m = Math.min(1, Math.max(0, maxC / range));
  const a8 = Math.min(255, Math.max(1, Math.ceil(Math.pow(m, 1 / RGBM_POWER) * 255 - 1e-9)));
  const scale = Math.pow(a8 / 255, RGBM_POWER) * range;
  const r8 = Math.min(255, Math.max(0, Math.round((Math.max(0, r) / scale) * 255)));
  const g8 = Math.min(255, Math.max(0, Math.round((Math.max(0, g) / scale) * 255)));
  const b8 = Math.min(255, Math.max(0, Math.round((Math.max(0, b) / scale) * 255)));
  return [r8, g8, b8, a8];
}

export interface Bay1LightmapUniforms {
  uBay1Lightmap: { value: THREE.Texture | null };
  uBay1Range: { value: number };
  uBay1Intensity: { value: number };
}

/**
 * Patches a MeshStandardMaterial so it samples the Phase 0 RGBM-power-4 lightmap on UV1
 * and adds its decoded linear irradiance into indirectDiffuse when the bay's fire is lit.
 */
export function applyRgbmPow4Lightmap(
  material: THREE.MeshStandardMaterial,
  uniforms: Bay1LightmapUniforms,
): void {
  material.customProgramCacheKey = () => 'bay1_rgbm_pow4_v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBay1Lightmap = uniforms.uBay1Lightmap;
    shader.uniforms.uBay1Range = uniforms.uBay1Range;
    shader.uniforms.uBay1Intensity = uniforms.uBay1Intensity;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 uv1;
        varying vec2 vBay1LmUv;`,
      )
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vBay1LmUv = uv1;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uBay1Lightmap;
        uniform float uBay1Range;
        uniform float uBay1Intensity;
        varying vec2 vBay1LmUv;`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        if (uBay1Intensity > 0.0001) {
          vec4 lmRgbm = texture2D(uBay1Lightmap, vBay1LmUv);
          float lmA2 = lmRgbm.a * lmRgbm.a;
          float lmM = lmA2 * lmA2 * uBay1Range;
          vec3 lmLinear = lmRgbm.rgb * lmM * uBay1Intensity;
          irradiance += lmLinear + vec3(0.055, 0.030, 0.010) * uBay1Intensity;
          // Feed path-traced warm torch bounce into indirect specular so metallic gold catches torchlight
          radiance += lmLinear * 0.62 + vec3(0.085, 0.048, 0.016) * uBay1Intensity;
        }`,
      );
  };
  material.needsUpdate = true;
}
