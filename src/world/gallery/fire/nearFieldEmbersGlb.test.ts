import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GALLERY_NEAR_FIELD_EMBERS_GLB } from './litAir';

const ROOT = process.cwd();
const GLB_PATH = join(ROOT, 'public', GALLERY_NEAR_FIELD_EMBERS_GLB.url);

function parseGlb(buf: Buffer) {
  expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  expect(buf.readUInt32LE(4)).toBe(2);
  expect(buf.readUInt32LE(8)).toBe(buf.length);
  const jsonLen = buf.readUInt32LE(12);
  expect(buf.readUInt32LE(16)).toBe(0x4e4f534a); // 'JSON'
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const binOff = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binOff);
  expect(buf.readUInt32LE(binOff + 4)).toBe(0x004e4942); // 'BIN\0'
  const bin = buf.subarray(binOff + 8, binOff + 8 + binLen);
  return { json, bin };
}

describe('gallery near-field embers: exported GLB point cloud', () => {
  it('matches GALLERY_NEAR_FIELD_EMBERS_GLB size and SHA-256 and stays compact', () => {
    const buf = readFileSync(GLB_PATH);
    expect(buf.length).toBe(GALLERY_NEAR_FIELD_EMBERS_GLB.bytes);
    expect(createHash('sha256').update(buf).digest('hex')).toBe(GALLERY_NEAR_FIELD_EMBERS_GLB.sha256);
    expect(buf.length).toBeLessThanOrEqual(20_000);
  });

  it('contains a single glTF 2.0 POINTS primitive with 230 finite in-bounds embers and all attributes', () => {
    const buf = readFileSync(GLB_PATH);
    const { json, bin } = parseGlb(buf);
    expect(json.meshes?.length).toBe(1);
    const prim = json.meshes[0].primitives[0];
    expect(prim.mode).toBe(0); // POINTS
    for (const attr of ['POSITION', '_A_SPEED', '_A_PHASE', '_A_SIZE', '_A_DRIFT_AMP']) {
      expect(typeof prim.attributes[attr]).toBe('number');
      const acc = json.accessors[prim.attributes[attr]];
      expect(acc.count).toBe(GALLERY_NEAR_FIELD_EMBERS_GLB.count);
      expect(acc.componentType).toBe(5126); // FLOAT
    }
    const posAcc = json.accessors[prim.attributes.POSITION];
    const posBv = json.bufferViews[posAcc.bufferView];
    const floats = new Float32Array(bin.buffer, bin.byteOffset + posBv.byteOffset, posAcc.count * 3);
    for (let i = 0; i < posAcc.count; i++) {
      const x = floats[i * 3 + 0];
      const y = floats[i * 3 + 1];
      const z = floats[i * 3 + 2];
      expect(Number.isFinite(x) && Math.abs(x) <= 3.76).toBe(true);
      expect(Number.isFinite(y) && y >= -3.45 && y <= -2.20).toBe(true);
      expect(Number.isFinite(z) && z >= -84.05 && z <= -71.15).toBe(true);
    }
  });

  it('keeps the generator script beside the repo and removes the inline ember coordinate loop from litAir.ts', () => {
    expect(GALLERY_NEAR_FIELD_EMBERS_GLB.script.endsWith('.py')).toBe(true);
    if (existsSync(join(ROOT, 'pipeline/gallery'))) {
      expect(existsSync(join(ROOT, GALLERY_NEAR_FIELD_EMBERS_GLB.script))).toBe(true);
    }
    const src = readFileSync(join(ROOT, 'src/world/gallery/fire/litAir.ts'), 'utf8');
    expect(src).not.toMatch(/NEAR_EMBER_COUNT/);
    expect(src).toContain(GALLERY_NEAR_FIELD_EMBERS_GLB.url);
  });
});
