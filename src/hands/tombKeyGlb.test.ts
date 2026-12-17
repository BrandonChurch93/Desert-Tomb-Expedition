import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const TOMB_KEY_GLB = resolve(process.cwd(), 'public/assets/mechanisms/tomb_key.glb');
const ORIG_BYTES = 1_488_348;
const EXPECTED_BYTES = 854_504;
const EXPECTED_SHA256 = 'fde63a2c5a2529e1114f2fe7436b62b4b79e56b55c99e0af68ad61047789f6af';

interface GlbJson {
  images?: Array<{ name?: string; mimeType?: string; bufferView?: number }>;
  textures?: Array<{ sampler?: number; source?: number }>;
  materials?: Array<{ name?: string }>;
  meshes?: Array<{ name?: string }>;
  nodes?: Array<{ name?: string }>;
  bufferViews?: Array<{ buffer: number; byteOffset?: number; byteLength: number }>;
}

function parseGlbJson(buf: Buffer): GlbJson {
  const magic = buf.readUInt32LE(0);
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  expect(magic).toBe(0x46546c67);
  expect(version).toBe(2);
  expect(totalLen).toBe(buf.byteLength);
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.readUInt32LE(16);
  expect(jsonType).toBe(0x4e4f534a);
  return JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as GlbJson;
}

describe('Ruling 538gq — tomb_key.glb lossless WebP re-encode', () => {
  it('shrinks tomb_key.glb by >= 40% with three embedded image/webp maps and matches recorded SHA-256', () => {
    const buf = readFileSync(TOMB_KEY_GLB);
    expect(buf.byteLength).toBe(EXPECTED_BYTES);
    const reductionPct = 100 * (1 - buf.byteLength / ORIG_BYTES);
    expect(reductionPct).toBeGreaterThanOrEqual(40);

    const sha256 = createHash('sha256').update(buf).digest('hex');
    expect(sha256).toBe(EXPECTED_SHA256);

    const gltf = parseGlbJson(buf);
    expect(gltf.images).toHaveLength(3);
    for (const img of gltf.images ?? []) {
      expect(img.mimeType).toBe('image/webp');
      expect(typeof img.bufferView).toBe('number');
    }
    expect(gltf.images?.map((i) => i.name)).toEqual([
      'tomb_key_normal',
      'tomb_key_orm',
      'tomb_key_albedo',
    ]);
    expect(gltf.textures).toHaveLength(3);
    expect(gltf.materials).toHaveLength(1);
    expect(gltf.meshes).toHaveLength(1);
  });
});
