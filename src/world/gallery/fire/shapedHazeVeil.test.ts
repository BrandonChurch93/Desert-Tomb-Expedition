import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_LIT_AIR_MAP } from './litAir';
import { GALLERY_BOUNDS } from '../spec';

const GLB_REL = 'public/assets/gallery/air/shaped_haze_veil.glb';
const GLB_PATH = resolve(process.cwd(), GLB_REL);
const EXPECTED_SHA256 = 'c7f067506a6dcdaedc8eabd68516ba2698ad0c93d706fbdefc3a95185839ac1d';

function parseGlb(buf: Buffer) {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binLen = buf.readUInt32LE(20 + jsonLen);
  const bin = buf.subarray(28 + jsonLen, 28 + jsonLen + binLen);
  return { json, bin };
}

describe('gallery.shaped-haze-veil Blender model', () => {
  it('matches the deterministic SHA-256 and contains 5 named vertical sheets with PlaneGeometry vertex order and UVs', () => {
    const buf = readFileSync(GLB_PATH);
    const sha = createHash('sha256').update(buf).digest('hex');
    expect(sha).toBe(EXPECTED_SHA256);

    const { json, bin } = parseGlb(buf);
    const expectedZs = [-78.5, -80.5, -82.5, -84.5, -86.5];
    expect(json.nodes).toHaveLength(5);

    const [sizeX, sizeY] = GALLERY_LIT_AIR_MAP.kinds.veil.size;
    for (let i = 0; i < 5; i++) {
      const node = json.nodes[i];
      expect(node.name).toBe(`gallery_shaped_haze_veil_${i}`);
      expect(node.translation[0]).toBeCloseTo(0, 5);
      expect(node.translation[1]).toBeCloseTo(GALLERY_BOUNDS.floorLevel + sizeY / 2, 4);
      expect(node.translation[2]).toBeCloseTo(expectedZs[i], 5);

      const mesh = json.meshes[node.mesh];
      const prim = mesh.primitives[0];
      const posAcc = json.accessors[prim.attributes.POSITION];
      expect(posAcc.count).toBe(4);
      expect(posAcc.min[0]).toBeCloseTo(-sizeX * 0.5, 4);
      expect(posAcc.max[0]).toBeCloseTo(sizeX * 0.5, 4);
      expect(posAcc.min[1]).toBeCloseTo(-sizeY * 0.5, 4);
      expect(posAcc.max[1]).toBeCloseTo(sizeY * 0.5, 4);

      const idxAcc = json.accessors[prim.indices];
      expect(idxAcc.count).toBe(6);

      const uvAcc = json.accessors[prim.attributes.TEXCOORD_0];
      const uvBv = json.bufferViews[uvAcc.bufferView];
      const uvOff = (uvBv.byteOffset ?? 0) + (uvAcc.byteOffset ?? 0);
      const uvs: Array<[number, number]> = [];
      for (let k = 0; k < uvAcc.count; k++) {
        uvs.push([bin.readFloatLE(uvOff + k * 8), bin.readFloatLE(uvOff + k * 8 + 4)]);
      }
      // Exact PlaneGeometry(7.4, 1.46, 1, 1) vertex order: 0=TL, 1=TR, 2=BL, 3=BR
      expect(uvs).toEqual([
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 0],
      ]);
    }
  });
});
