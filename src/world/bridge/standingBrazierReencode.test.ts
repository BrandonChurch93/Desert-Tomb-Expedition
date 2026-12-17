import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const GLB_PATH = resolve(process.cwd(), 'public/assets/mechanisms/standing_brazier.glb');
const SCRIPT_PATH = resolve(process.cwd(), 'pipeline/bridge/reencode_standing_brazier.py');

const ORIG_BYTES = 1_890_020;
const EXPECTED_WEBP_BYTES = 1_129_400;
const EXPECTED_WEBP_SHA256 = '995d6dea8a1b1104fe323db4f9a44f7bfc8cf8bacd791cb633329f8482c448a3';

function parseGlb(buf: Buffer) {
  expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
  const version = buf.readUInt32LE(4);
  const totalLen = buf.readUInt32LE(8);
  expect(version).toBe(2);
  expect(totalLen).toBe(buf.length);

  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // JSON
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));

  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  expect(buf.readUInt32LE(binOff + 4)).toBe(0x004e4942); // BIN\0
  const bin = buf.subarray(binOff + 8, binOff + 8 + binLen);
  return { json, bin };
}

function parseWebpDimensions(payload: Buffer): { width: number; height: number; chunk: string } {
  expect(payload.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(payload.subarray(8, 12).toString('ascii')).toBe('WEBP');
  const chunk = payload.subarray(12, 16).toString('ascii');
  if (chunk === 'VP8L') {
    expect(payload[20]).toBe(0x2f); // VP8L signature byte
    const bits = payload.readUInt32LE(21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { width, height, chunk };
  }
  throw new Error(`Unexpected WebP chunk type: ${chunk}`);
}

describe('standing_brazier.glb lossless WebP re-encode (Ruling 538gq)', () => {
  it('cuts file size by at least 40% and matches the recorded deterministic SHA-256', () => {
    const buf = readFileSync(GLB_PATH);
    expect(buf.length).toBe(EXPECTED_WEBP_BYTES);
    expect(buf.length).toBeLessThanOrEqual(Math.floor(ORIG_BYTES * 0.6));
    const reductionPct = ((ORIG_BYTES - buf.length) / ORIG_BYTES) * 100;
    expect(reductionPct).toBeGreaterThanOrEqual(40.0);

    const sha = createHash('sha256').update(buf).digest('hex');
    expect(sha).toBe(EXPECTED_WEBP_SHA256);
  });

  it('uses only native EXT_texture_webp with three 1024x1024 lossless VP8L maps and zero decoder extensions', () => {
    const buf = readFileSync(GLB_PATH);
    const { json, bin } = parseGlb(buf);

    expect(json.extensionsUsed).toEqual(['EXT_texture_webp']);
    expect(json.extensionsRequired ?? []).toEqual([]);

    expect(json.meshes).toHaveLength(1);
    expect(json.materials).toHaveLength(1);
    expect(json.animations ?? []).toHaveLength(0);
    expect(json.images).toHaveLength(3);
    expect(json.textures).toHaveLength(3);

    for (let i = 0; i < 3; i++) {
      const img = json.images[i];
      expect(img.mimeType).toBe('image/webp');
      const bv = json.bufferViews[img.bufferView];
      const payload = bin.subarray(bv.byteOffset ?? 0, (bv.byteOffset ?? 0) + bv.byteLength);
      const dims = parseWebpDimensions(payload);
      expect(dims).toEqual({ width: 1024, height: 1024, chunk: 'VP8L' });

      const tex = json.textures[i];
      expect(tex.extensions?.EXT_texture_webp?.source).toBe(tex.source);
    }
  });

  it('keeps the reproducible re-encode script with recorded input and output hashes', () => {
    const src = readFileSync(SCRIPT_PATH, 'utf8');
    expect(src).toContain('792edfa6734119fa9f94b0b6f238a98bb1d995cc8a280aa156538bdc0aa4135a');
    expect(src).toContain(EXPECTED_WEBP_SHA256);
  });
});
