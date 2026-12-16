import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  KEYROOM_SLAB_MONOLITH_ALBEDO_PATH,
  KEYROOM_SLAB_MONOLITH_ASSET_PATH,
  KEYROOM_SLAB_MONOLITH_NORMAL_PATH,
} from './slabMonolithLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom slab monolith dress built asset', () => {
  it('ships valid deterministic slab_monolith_dress.glb and WebP maps matching parts/PARTS.json', () => {
    const glbPath = resolve(ROOT, 'public/assets/keyroom/slab_monolith_dress.glb');
    const albedoPath = resolve(ROOT, 'public/assets/keyroom/slab_monolith_albedo.webp');
    const normalPath = resolve(ROOT, 'public/assets/keyroom/slab_monolith_normal.webp');

    const glbBytes = readFileSync(glbPath);
    expect(glbBytes.readUInt32LE(0)).toBe(0x46546c67);
    expect(glbBytes.readUInt32LE(4)).toBe(2);

    const jsonLen = glbBytes.readUInt32LE(12);
    const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.meshes[0].name).toBe('keyroom_slab_monolith_dress');

    const albedoBytes = readFileSync(albedoPath);
    const normalBytes = readFileSync(normalPath);
    expect(albedoBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(albedoBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
    expect(normalBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(normalBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
    expect(glbBytes.length + albedoBytes.length + normalBytes.length).toBeLessThanOrEqual(300_000);

    expect(KEYROOM_SLAB_MONOLITH_ASSET_PATH).toBe('/assets/keyroom/slab_monolith_dress.glb');
    expect(KEYROOM_SLAB_MONOLITH_ALBEDO_PATH).toBe('/assets/keyroom/slab_monolith_albedo.webp');
    expect(KEYROOM_SLAB_MONOLITH_NORMAL_PATH).toBe('/assets/keyroom/slab_monolith_normal.webp');

    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find(
      (p: { id: string }) => p.id === 'keyroom.slab-monolith-dress',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    const byPath = new Map<string, { sha256: string; bytes: number }>(
      row.files.map((f: { path: string; sha256: string; bytes: number }) => [f.path, f]),
    );
    for (const [rel, buf] of [
      ['public/assets/keyroom/slab_monolith_dress.glb', glbBytes],
      ['public/assets/keyroom/slab_monolith_albedo.webp', albedoBytes],
      ['public/assets/keyroom/slab_monolith_normal.webp', normalBytes],
    ] as const) {
      const entry = byPath.get(rel);
      expect(entry).toBeDefined();
      expect(entry!.bytes).toBe(buf.length);
      expect(entry!.sha256).toBe(createHash('sha256').update(buf).digest('hex'));
    }
  });

  it('registers keyroom_slab_monolith_dress as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      const mesh = unit.group.getObjectByName('keyroom_slab_monolith_dress');
      expect(mesh).toBeDefined();
      const partId = resolveObjectPartId(mesh!);
      expect(partId).toBe('keyroom.slab-monolith-dress');
      expect(isPartStandIn(partId)).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
