import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { KEYROOM_BUILT_ASSETS } from './assetManifest';
import {
  KEYROOM_RUBBLE_AND_SAND_GLB,
  KEYROOM_RUBBLE_SANDSTONE_ALBEDO,
  KEYROOM_RUBBLE_SANDSTONE_BUMP,
  loadKeyroomRubbleSandAsset,
} from './rubbleSandLoader';

const PUBLIC_DIR = join(process.cwd(), 'public');

describe('Key Room rubble & sand built asset (Ruling 538ci)', () => {
  it('registers all rubble & sand built files in KEYROOM_BUILT_ASSETS and on disk', () => {
    const listed = KEYROOM_BUILT_ASSETS['keyroom.rubble-and-sand'];
    expect(listed).toEqual([
      KEYROOM_RUBBLE_AND_SAND_GLB,
      KEYROOM_RUBBLE_SANDSTONE_ALBEDO,
      KEYROOM_RUBBLE_SANDSTONE_BUMP,
    ]);
    for (const rel of listed) {
      const full = join(PUBLIC_DIR, rel.replace(/^\//, ''));
      expect(existsSync(full), `missing ${full}`).toBe(true);
      const buf = readFileSync(full);
      expect(buf.byteLength).toBeGreaterThan(100);
    }
  });

  it('has a valid glTF 2.0 binary header and keyroom_rubble_and_sand mesh name', () => {
    const buf = readFileSync(join(PUBLIC_DIR, 'assets/keyroom/rubble_and_sand.glb'));
    expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
    expect(buf.readUInt32LE(4)).toBe(2);
    const jsonLen = buf.readUInt32LE(12);
    const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(json.meshes?.[0]?.name).toBe('keyroom_rubble_and_sand');
    const acc = json.accessors?.[0];
    expect(acc?.min?.[0]).toBeGreaterThan(-2.6);
    expect(acc?.max?.[0]).toBeLessThan(1.4);
    expect(acc?.min?.[1]).toBeGreaterThanOrEqual(-3.515);
    expect(acc?.max?.[1]).toBeLessThan(-3.35);
    expect(acc?.min?.[2]).toBeGreaterThan(-70.0);
    expect(acc?.max?.[2]).toBeLessThan(-66.0);
  });

  it('returns null gracefully in Node headless test environment', async () => {
    await expect(loadKeyroomRubbleSandAsset()).resolves.toBeNull();
  });
});
