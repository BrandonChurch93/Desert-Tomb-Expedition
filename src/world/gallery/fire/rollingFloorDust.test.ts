import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_LIT_AIR_MAP } from './litAir';
import { GALLERY_BOUNDS } from '../spec';

const GLB_REL = 'public/assets/gallery/air/rolling_floor_dust.glb';
const GLB_PATH = resolve(process.cwd(), GLB_REL);
const EXPECTED_SHA256 = '2bcc5fce624ffac80067969df40cec6e317ca4ea33ab0b7c2fb23d4f99e92694';

function parseGlb(buf: Buffer) {
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binLen = buf.readUInt32LE(20 + jsonLen);
  const bin = buf.subarray(28 + jsonLen, 28 + jsonLen + binLen);
  return { json, bin };
}

describe('gallery.rolling-floor-dust Blender model', () => {
  it('matches the deterministic SHA-256 and contains 3 named horizontal sheets at exact gallery bounds', () => {
    const buf = readFileSync(GLB_PATH);
    const sha = createHash('sha256').update(buf).digest('hex');
    expect(sha).toBe(EXPECTED_SHA256);

    const { json, bin } = parseGlb(buf);
    const expectedHeights = [0.06, 0.24, 0.46];
    expect(json.nodes).toHaveLength(3);

    const [sizeX, sizeZ] = GALLERY_LIT_AIR_MAP.kinds.sheet.size;
    for (let i = 0; i < 3; i++) {
      const node = json.nodes[i];
      expect(node.name).toBe(`gallery_rolling_floor_dust_${i}`);
      expect(node.translation[0]).toBeCloseTo(0, 5);
      expect(node.translation[1]).toBeCloseTo(GALLERY_BOUNDS.floorLevel + expectedHeights[i], 4);
      expect(node.translation[2]).toBeCloseTo(-81.5, 5);

      const mesh = json.meshes[node.mesh];
      const prim = mesh.primitives[0];
      const posAcc = json.accessors[prim.attributes.POSITION];
      expect(posAcc.count).toBe(4);
      expect(posAcc.min[0]).toBeCloseTo(-sizeX * 0.5, 4);
      expect(posAcc.max[0]).toBeCloseTo(sizeX * 0.5, 4);
      expect(posAcc.min[2]).toBeCloseTo(-sizeZ * 0.5, 4);
      expect(posAcc.max[2]).toBeCloseTo(sizeZ * 0.5, 4);

      const idxAcc = json.accessors[prim.indices];
      expect(idxAcc.count).toBe(6);

      const uvAcc = json.accessors[prim.attributes.TEXCOORD_0];
      const uvBv = json.bufferViews[uvAcc.bufferView];
      const uvOff = (uvBv.byteOffset ?? 0) + (uvAcc.byteOffset ?? 0);
      const uvs: Array<[number, number]> = [];
      for (let k = 0; k < uvAcc.count; k++) {
        uvs.push([bin.readFloatLE(uvOff + k * 8), bin.readFloatLE(uvOff + k * 8 + 4)]);
      }
      expect(uvs).toEqual([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]);
    }
  });
});
