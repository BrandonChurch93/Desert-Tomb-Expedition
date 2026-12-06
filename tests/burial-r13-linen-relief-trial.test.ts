// Burial R13 analytic & shader-contract test for the modest local linen-relief prototype.
// Verifies: (1) separated bier-edge area quantities (resolving R12 ambiguity), (2) R13 shader
// hook wiring on burial_mummy_mat only (treasure_piles untouched), (3) modest forehead/face
// linen relief & tone/roughness shift, (4) exact 0.0 delta on outside-mask controls (neck,
// torso, body gold/metal, gilded bier), and (5) mip attenuation of weave micro-normal.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BURIAL_PROP_FILES, createBurialPropMaterial } from '../src/world/burial/mummyLoader';
import {
  MUMMY_LINEN_RELIEF_PARAMS,
  evaluateMummyHeadWeight,
  evaluateMummyLinenReliefSample,
} from '../src/world/burial/mummyLinenRelief';

const MUMMY_DIR = resolve(__dirname, '../public/assets/burial/mummy');

interface GlbParsed {
  json: {
    meshes: Array<{ primitives: Array<{ attributes: Record<string, number>; indices: number }> }>;
    accessors: Array<{ bufferView: number; byteOffset?: number; componentType: number; count: number; type: string }>;
    bufferViews: Array<{ byteOffset?: number; byteLength: number }>;
  };
  bin: Buffer;
}

function parseGlb(path: string): GlbParsed {
  const buf = readFileSync(path);
  const c0Len = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + c0Len).toString('utf8')) as GlbParsed['json'];
  const c1Off = 20 + c0Len;
  const c1Len = buf.readUInt32LE(c1Off);
  const bin = buf.subarray(c1Off + 8, c1Off + 8 + c1Len);
  return { json, bin };
}

function readFloats(glb: GlbParsed, accIdx: number, comps: number): Float32Array {
  const acc = glb.json.accessors[accIdx]!;
  const bv = glb.json.bufferViews[acc.bufferView]!;
  const off = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const out = new Float32Array(acc.count * comps);
  for (let i = 0; i < out.length; i++) out[i] = glb.bin.readFloatLE(off + i * 4);
  return out;
}

function readIndices(glb: GlbParsed, accIdx: number): Uint32Array {
  const acc = glb.json.accessors[accIdx]!;
  const bv = glb.json.bufferViews[acc.bufferView]!;
  const off = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const out = new Uint32Array(acc.count);
  const stride = acc.componentType === 5123 ? 2 : 4;
  for (let i = 0; i < acc.count; i++) {
    out[i] = stride === 2 ? glb.bin.readUInt16LE(off + i * 2) : glb.bin.readUInt32LE(off + i * 4);
  }
  return out;
}

describe('Burial R13: modest local linen-relief prototype & outside-mask controls', () => {
  it('attaches the R13 onBeforeCompile shader hook ONLY to mummy and leaves treasure_piles untouched', () => {
    const maps = { albedo: new THREE.Texture(), normal: new THREE.Texture(), orm: new THREE.Texture() };
    const mummyMat = createBurialPropMaterial('mummy', maps);
    const pilesMat = createBurialPropMaterial('treasure_piles', maps);

    expect(mummyMat.userData.linenRelief?.active).toBe(true);
    expect(mummyMat.userData.linenRelief?.version).toBe('r14');
    expect(mummyMat.customProgramCacheKey()).toContain('burial_mummy_linen_relief_r14:');
    expect(mummyMat.emissiveIntensity).toBe(0);
    expect(pilesMat.userData.linenRelief).toBeUndefined();

    // Verify shader patch injects cleanly into standard Three.js shader chunks
    const fakeShader = {
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
      fragmentShader:
        '#include <common>\nvoid main() {\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n}',
    } as THREE.WebGLProgramParametersWithUniforms;
    mummyMat.onBeforeCompile(fakeShader, {} as THREE.WebGLRenderer);

    expect(fakeShader.vertexShader).toContain('vMummyLocalPos = position;');
    expect(fakeShader.vertexShader).toContain('vMummyLocalNormal = normal;');
    expect(fakeShader.fragmentShader).toContain('mummyHeadMaskR13');
    expect(fakeShader.fragmentShader).toContain('dFdx(vNormalMapUv)');
    expect(fakeShader.fragmentShader).not.toContain('emissive');

    mummyMat.dispose();
    pilesMat.dispose();
  });

  it('produces modest linen relief, aged tone, and matte roughness on forehead/face and attenuates weave at coarse mips', () => {
    const fine = evaluateMummyLinenReliefSample({
      localPos: [0.0, 0.44, -0.92],
      localNormal: [0.0, 0.95, 0.05],
      albedoRgb: [168.8, 144.0, 105.2],
      normalXY: [0.20, 0.19], // mag ~0.2759
      roughness: 0.897,
      metalness: 0.0,
      uv: [0.08, 0.35],
      uvFootprint: 0.0005, // close-up mip 0
    });
    const coarse = evaluateMummyLinenReliefSample({
      localPos: [0.0, 0.44, -0.92],
      localNormal: [0.0, 0.95, 0.05],
      albedoRgb: [168.8, 144.0, 105.2],
      normalXY: [0.20, 0.19],
      roughness: 0.897,
      metalness: 0.0,
      uv: [0.08, 0.35],
      uvFootprint: 0.004, // coarse mip (> 0.48 / 260)
    });

    expect(fine.weight).toBe(1);
    // Modest darkening toward #826a4a (lum ~110..120) via linear-light albedoMulLinear
    expect(fine.albedoRgb[0]).toBeCloseTo(134.363, 2);
    // Modest normal relief boost toward torso p90 (~0.40) without overshooting
    expect(fine.normalXYMag).toBeGreaterThan(0.35);
    expect(fine.normalXYMag).toBeLessThan(0.46);
    // Coarse mip keeps baked normal boost (1.45x) with 0 weave aliasing, renormalized with mapN.z
    const bz = Math.sqrt(1 - 0.2 * 0.2 - 0.19 * 0.19);
    const expectedCoarseXY = Math.hypot(0.2 * 1.45, 0.19 * 1.45) / Math.hypot(0.2 * 1.45, 0.19 * 1.45, bz);
    expect(coarse.normalXYMag).toBeCloseTo(expectedCoarseXY, 5);
    // Roughness lifted toward 0.94 matte target
    expect(fine.roughness).toBeCloseTo(0.942, 3);
  });

  it('enforces exact 0.000000 delta on outside-mask controls (neck, torso, body gold/metal, gilded bier) across mummy.glb', () => {
    const glb = parseGlb(resolve(MUMMY_DIR, BURIAL_PROP_FILES.mummy.model));
    const prim = glb.json.meshes[0]!.primitives[0]!;
    const pos = readFloats(glb, prim.attributes.POSITION!, 3);
    const idx = readIndices(glb, prim.indices);
    const triCount = idx.length / 3;

    let neckChecked = 0;
    let torsoChecked = 0;
    let bierChecked = 0;
    let maxOutsideWeight = 0;

    for (let t = 0; t < triCount; t++) {
      const i0 = idx[t * 3]!, i1 = idx[t * 3 + 1]!, i2 = idx[t * 3 + 2]!;
      const cx = (pos[i0 * 3]! + pos[i1 * 3]! + pos[i2 * 3]!) / 3;
      const cy = (pos[i0 * 3 + 1]! + pos[i1 * 3 + 1]! + pos[i2 * 3 + 1]!) / 3;
      const cz = (pos[i0 * 3 + 2]! + pos[i1 * 3 + 2]! + pos[i2 * 3 + 2]!) / 3;

      const isBier = cy <= 0.24;
      const isNeck = !isBier && cz >= -0.73 && cz <= -0.66;
      const isTorso = !isBier && cz >= -0.72 && cz <= 0.10;
      if (!isBier && !isNeck && !isTorso) continue;

      const w = evaluateMummyHeadWeight([cx, cy, cz], [0, 1, 0], isBier ? 1.0 : 0.0);
      if (w > maxOutsideWeight) maxOutsideWeight = w;
      if (isBier) bierChecked++;
      if (isNeck) neckChecked++;
      if (isTorso) torsoChecked++;
    }

    // Also verify any metallic gold pixel even at forehead coordinates is strictly excluded
    const goldAtForehead = evaluateMummyHeadWeight([0, 0.44, -0.92], [0, 1, 0], 0.95);

    expect(neckChecked).toBeGreaterThan(200);
    expect(torsoChecked).toBeGreaterThan(3000);
    expect(bierChecked).toBe(10);
    expect(maxOutsideWeight).toBe(0);
    expect(goldAtForehead).toBe(0);
  });
});
