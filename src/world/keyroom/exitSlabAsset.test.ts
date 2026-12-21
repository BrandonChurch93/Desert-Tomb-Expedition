import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  KEYROOM_EXIT_SLAB_ALBEDO_PATH,
  KEYROOM_EXIT_SLAB_ASSET_PATH,
  KEYROOM_EXIT_SLAB_NORMAL_PATH,
  KEYROOM_EXIT_SLAB_ROUGHNESS_PATH,
} from './exitSlabLoader';

describe('keyroom carved exit drop-slab static GLB + WebP assets (Ruling 538bg)', () => {
  it('ships valid GLB 2.0 and WebP relief maps on disk under public/assets/keyroom/', () => {
    const glbPath = resolve(process.cwd(), `public${KEYROOM_EXIT_SLAB_ASSET_PATH}`);
    expect(existsSync(glbPath)).toBe(true);
    const glb = readFileSync(glbPath);
    expect(glb.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(glb.readUInt32LE(4)).toBe(2);

    const webps = [
      KEYROOM_EXIT_SLAB_ALBEDO_PATH,
      KEYROOM_EXIT_SLAB_NORMAL_PATH,
      KEYROOM_EXIT_SLAB_ROUGHNESS_PATH,
    ];
    let total = glb.byteLength;
    for (const rel of webps) {
      const full = resolve(process.cwd(), `public${rel}`);
      expect(existsSync(full), rel).toBe(true);
      const buf = readFileSync(full);
      expect(buf.subarray(0, 4).toString('ascii'), rel).toBe('RIFF');
      expect(buf.subarray(8, 12).toString('ascii'), rel).toBe('WEBP');
      total += statSync(full).size;
    }
    expect(total).toBeLessThan(200_000);
  });
});
