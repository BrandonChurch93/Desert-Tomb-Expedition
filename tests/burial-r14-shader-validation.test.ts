// Burial R14 code-only validation against pinned Three.js 0.185.0 shader chunks.
// Tests: (1) linear vs sRGB colour space in ShaderChunk.map_fragment, (2) tangent-space
// normal renormalization matching ShaderChunk.normal_fragment_maps normalize(tbn * mapN),
// (3) pinned ShaderLib.standard chunk order & mummy.glb identity node transform, and
// (4) WebGLPrograms customProgramCacheKey isolation across materials and param sets.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BURIAL_PROP_FILES, createBurialPropMaterial } from '../src/world/burial/mummyLoader';
import {
  MUMMY_LINEN_RELIEF_PARAMS,
  applyMummyLinenReliefShader,
  evaluateMummyLinenReliefSample,
} from '../src/world/burial/mummyLinenRelief';

function srgbToLinear(c255: number): number {
  const c = c255 / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(cLin: number): number {
  const c = Math.max(0, Math.min(1, cLin));
  const s = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return s * 255;
}

describe('Burial R14: pinned Three.js 0.185.0 shader chunk & colour-space validation', () => {
  it('GPU diffuseColor.rgb multiplier operates in linear light and matches CPU sRGB prediction', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mat = createBurialPropMaterial('mummy', maps);
    const shader = {
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    } as THREE.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(shader, {} as THREE.WebGLRenderer);

    // Extract the vec3(r, g, b) multiplier injected into diffuseColor.rgb *= mix(vec3(1.0), vec3(...), mummyHeadW)
    const m = shader.fragmentShader.match(
      /diffuseColor\.rgb\s*\*=\s*mix\(vec3\(1\.0\),\s*vec3\(([\d.]+),\s*([\d.]+),\s*([\d.]+)\),\s*mummyHeadW\)/,
    );
    expect(m).not.toBeNull();
    const gpuLinMul: [number, number, number] = [Number(m![1]), Number(m![2]), Number(m![3])];

    // Apply GPU linear multiply to a typical forehead sRGB texel [168.8, 144.0, 105.2]
    const baseSrgb: [number, number, number] = [168.8, 144.0, 105.2];
    const gpuResultSrgb = baseSrgb.map((c, i) => linearToSrgb(srgbToLinear(c) * gpuLinMul[i]!));

    // Must match CPU reference evaluator AND target ~0.80x sRGB darkening (lum ~117, not ~132)
    const cpu = evaluateMummyLinenReliefSample({
      localPos: [0, 0.44, -0.92],
      localNormal: [0, 0.95, 0.05],
      albedoRgb: baseSrgb,
      normalXY: [0.2, 0.19],
      roughness: 0.897,
      metalness: 0,
      uv: [0.08, 0.35],
      uvFootprint: 0.004,
    });

    for (let i = 0; i < 3; i++) {
      expect(Math.abs(gpuResultSrgb[i]! - cpu.albedoRgb[i]!)).toBeLessThan(0.5);
    }
    const gpuLum = 0.2126 * gpuResultSrgb[0]! + 0.7152 * gpuResultSrgb[1]! + 0.0722 * gpuResultSrgb[2]!;
    expect(gpuLum).toBeLessThan(122);
    mat.dispose();
  });

  it('CPU tangent-normal evaluator includes mapN.z renormalization matching ShaderChunk.normal_fragment_maps', () => {
    const bx = 0.2;
    const by = 0.19;
    const bz = Math.sqrt(1 - bx * bx - by * by);
    const sx = bx * (1 + MUMMY_LINEN_RELIEF_PARAMS.normalBoost);
    const sy = by * (1 + MUMMY_LINEN_RELIEF_PARAMS.normalBoost);
    const expectedNormalizedXY = Math.hypot(sx, sy) / Math.hypot(sx, sy, bz);

    const cpu = evaluateMummyLinenReliefSample({
      localPos: [0, 0.44, -0.92],
      localNormal: [0, 0.95, 0.05],
      albedoRgb: [168.8, 144.0, 105.2],
      normalXY: [bx, by],
      roughness: 0.897,
      metalness: 0,
      uv: [0.08, 0.35],
      uvFootprint: 0.004, // coarse mip so weaveAmp=0, isolating pure normalBoost + normalize()
    });

    expect(cpu.normalXYMag).toBeCloseTo(expectedNormalizedXY, 5);
  });

  it('isolates WebGL program cache keys across other materials and differing param sets', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mummyMat = createBurialPropMaterial('mummy', maps);
    const pilesMat = createBurialPropMaterial('treasure_piles', maps);
    const altMat = new THREE.MeshStandardMaterial();
    applyMummyLinenReliefShader(altMat, { ...MUMMY_LINEN_RELIEF_PARAMS, normalBoost: 0.25 });

    expect(mummyMat.customProgramCacheKey()).not.toBe(pilesMat.customProgramCacheKey());
    expect(mummyMat.customProgramCacheKey()).not.toBe(altMat.customProgramCacheKey());

    mummyMat.dispose();
    pilesMat.dispose();
    altMat.dispose();
  });

  it('confirms mummy.glb node has identity transform and pinned ShaderLib.standard chunk order is valid', () => {
    const buf = readFileSync(resolve(__dirname, '../public/assets/burial/mummy', BURIAL_PROP_FILES.mummy.model));
    const gltf = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8')) as {
      nodes: Array<{ translation?: number[]; rotation?: number[]; scale?: number[]; matrix?: number[] }>;
    };
    expect(gltf.nodes.length).toBe(1);
    expect(gltf.nodes[0]?.translation).toBeUndefined();
    expect(gltf.nodes[0]?.rotation).toBeUndefined();
    expect(gltf.nodes[0]?.scale).toBeUndefined();
    expect(gltf.nodes[0]?.matrix).toBeUndefined();

    const frag = THREE.ShaderLib.standard.fragmentShader;
    expect(frag.indexOf('#include <map_fragment>')).toBeLessThan(frag.indexOf('#include <roughnessmap_fragment>'));
    expect(frag.indexOf('#include <roughnessmap_fragment>')).toBeLessThan(
      frag.indexOf('#include <normal_fragment_maps>'),
    );
  });
});
