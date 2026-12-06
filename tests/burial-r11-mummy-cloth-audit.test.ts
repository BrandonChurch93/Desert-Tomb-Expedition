// Burial R11 branch-only diagnostic & contract test for the post-mask wrapped forehead/face cloth.
// Zero renders, zero bakes, zero browser — inspects public/assets/burial/mummy/mummy.glb and its
// baked 2048x2048 maps + createBurialPropMaterial('mummy', ...) directly.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  BURIAL_PROP_FILES,
  BURIAL_PROP_REPLACES,
  createBurialPropMaterial,
} from '../src/world/burial/mummyLoader';

const MUMMY_DIR = resolve(__dirname, '../public/assets/burial/mummy');

interface GlbParsed {
  json: {
    meshes: Array<{ name?: string; primitives: Array<{ attributes: Record<string, number>; indices: number }> }>;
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

function readFloatAccessor(glb: GlbParsed, accIdx: number, comps: number): Float32Array {
  const acc = glb.json.accessors[accIdx]!;
  const bv = glb.json.bufferViews[acc.bufferView]!;
  const off = (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
  const out = new Float32Array(acc.count * comps);
  for (let i = 0; i < out.length; i++) {
    out[i] = glb.bin.readFloatLE(off + i * 4);
  }
  return out;
}

describe('Burial R11: post-mask wrapped forehead/face production mesh, UV & material contract', () => {
  it('identifies production mesh burial_mummy with TANGENT/NORMAL/TEXCOORD_0 and head/face UV island', () => {
    const glb = parseGlb(resolve(MUMMY_DIR, BURIAL_PROP_FILES.mummy.model));
    expect(glb.json.meshes.length).toBe(1);
    expect(glb.json.meshes[0]?.name).toBe('burial_mummy');

    const prim = glb.json.meshes[0]!.primitives[0]!;
    expect(prim.attributes.POSITION).toBeDefined();
    expect(prim.attributes.NORMAL).toBeDefined();
    expect(prim.attributes.TEXCOORD_0).toBeDefined();
    expect(prim.attributes.TANGENT).toBeDefined();

    const pos = readFloatAccessor(glb, prim.attributes.POSITION!, 3);
    const uv = readFloatAccessor(glb, prim.attributes.TEXCOORD_0!, 2);
    const nVerts = pos.length / 3;

    let faceVerts = 0;
    let uMin = Infinity;
    let uMax = -Infinity;
    let vMin = Infinity;
    let vMax = -Infinity;

    for (let i = 0; i < nVerts; i++) {
      const y = pos[i * 3 + 1]!;
      const z = pos[i * 3 + 2]!;
      // Face/forehead region after mask removal: head end (-z < -0.76), upper face (+y > 0.34)
      if (z < -0.76 && y > 0.34) {
        faceVerts++;
        const u = uv[i * 2]!;
        const v = uv[i * 2 + 1]!;
        if (u < uMin) uMin = u;
        if (u > uMax) uMax = u;
        if (v < vMin) vMin = v;
        if (v > vMax) vMax = v;
      }
    }

    expect(faceVerts).toBeGreaterThan(500);
    // Forehead/face island occupies the left UV strip u in [0.01, 0.19], v in [0.005, 0.755]
    expect(uMin).toBeGreaterThanOrEqual(0.0);
    expect(uMax).toBeLessThan(0.22);
    expect(vMin).toBeGreaterThanOrEqual(0.0);
    expect(vMax).toBeLessThan(0.8);
  });

  it('verifies burial_mummy_mat replaces stand-in linen with single non-emissive PBR material', () => {
    expect(BURIAL_PROP_REPLACES.mummy).toEqual(['burial_wrapped_body', 'burial_body_garlands']);
    const maps = {
      albedo: new THREE.Texture(),
      normal: new THREE.Texture(),
      orm: new THREE.Texture(),
    };
    const mat = createBurialPropMaterial('mummy', maps);
    expect(mat.name).toBe('burial_mummy_mat');
    expect(mat.map).toBe(maps.albedo);
    expect(mat.normalMap).toBe(maps.normal);
    expect(mat.normalScale.x).toBe(1);
    expect(mat.normalScale.y).toBe(1);
    expect(mat.aoMap).toBe(maps.orm);
    expect(mat.roughnessMap).toBe(maps.orm);
    expect(mat.metalnessMap).toBe(maps.orm);
    expect(mat.emissiveIntensity).toBe(0);
    mat.dispose();
  });
});
