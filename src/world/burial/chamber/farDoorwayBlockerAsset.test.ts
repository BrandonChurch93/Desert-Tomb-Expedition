import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BURIAL_FAR_DOORWAY_BLOCKER_URLS,
  loadBurialFarDoorwayBlockerAsset,
} from './farDoorwayBlockerAsset';

const ROOT = resolve(import.meta.dirname, '../../../..');

describe('burial.far-doorway-blocker built asset (Ruling 538ra)', () => {
  it('points to public/assets/burial/chamber/burial_far_doorway_blocker.glb and holds a valid 1.6 x 2.6 m GLB', () => {
    expect(BURIAL_FAR_DOORWAY_BLOCKER_URLS.glb).toBe(
      '/assets/burial/chamber/burial_far_doorway_blocker.glb',
    );
    expect(BURIAL_FAR_DOORWAY_BLOCKER_URLS.map).toBe(
      '/assets/burial/chamber/burial_far_doorway_blocker.webp',
    );
    const webpPath = resolve(ROOT, 'public', BURIAL_FAR_DOORWAY_BLOCKER_URLS.map.slice(1));
    const webpBuf = readFileSync(webpPath);
    expect(webpBuf.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(webpBuf.subarray(8, 12).toString('ascii')).toBe('WEBP');
    const glbPath = resolve(ROOT, 'public', BURIAL_FAR_DOORWAY_BLOCKER_URLS.glb.slice(1));
    const buf = readFileSync(glbPath);
    // GLB magic 'glTF', version 2
    expect(buf.readUInt32LE(0)).toBe(0x46546c67);
    expect(buf.readUInt32LE(4)).toBe(2);
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.nodes?.[0]?.name).toBe('burial_far_doorway_blocker');
    expect(gltf.accessors?.[0]?.count).toBe(4);
    expect(gltf.accessors?.[0]?.min).toEqual([-0.8, -1.3, 0]);
    expect(gltf.accessors?.[0]?.max).toEqual([0.8, 1.3, 0]);
    expect(gltf.accessors?.[3]?.count).toBe(6);
  });

  it('registers burial.far-doorway-blocker as built in parts/PARTS.json with zero fallback rows remaining', () => {
    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const burialParts = partsDoc.units.burial.parts as Array<{
      id: string;
      state: string;
      files: Array<{ path: string; sha256?: string }>;
    }>;
    const row = burialParts.find((p) => p.id === 'burial.far-doorway-blocker');
    expect(row).toBeDefined();
    expect(row?.state).toBe('built');
    expect(row?.files[0]?.path).toBe('public/assets/burial/chamber/burial_far_doorway_blocker.glb');

    let fallbackCount = 0;
    for (const unit of Object.values(partsDoc.units) as Array<{ parts: Array<{ state: string }> }>) {
      for (const p of unit.parts) {
        if (p.state === 'fallback') fallbackCount += 1;
      }
    }
    expect(fallbackCount).toBe(0);
  });

  it('returns null cleanly in headless Node (typeof window === undefined)', async () => {
    await expect(loadBurialFarDoorwayBlockerAsset()).resolves.toBeNull();
  });
});
