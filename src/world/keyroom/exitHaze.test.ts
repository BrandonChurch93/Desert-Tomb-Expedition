import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  KEYROOM_EXIT_HAZE_ASSET_PATH,
  KEYROOM_EXIT_HAZE_MAP_PATH,
} from './exitHazeLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom exit haze built asset', () => {
  it('ships valid deterministic exit_haze.glb and WebP map matching parts/PARTS.json', () => {
    const glbPath = resolve(ROOT, 'public/assets/keyroom/exit_haze.glb');
    const mapPath = resolve(ROOT, 'public/assets/keyroom/exit_haze.webp');

    const glbBytes = readFileSync(glbPath);
    expect(glbBytes.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(glbBytes.readUInt32LE(4)).toBe(2);

    const jsonLen = glbBytes.readUInt32LE(12);
    const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.meshes[0].name).toBe('keyroom_exit_haze');

    const mapBytes = readFileSync(mapPath);
    expect(mapBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(mapBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
    expect(glbBytes.length + mapBytes.length).toBeLessThanOrEqual(50_000);

    expect(KEYROOM_EXIT_HAZE_ASSET_PATH).toBe('/assets/keyroom/exit_haze.glb');
    expect(KEYROOM_EXIT_HAZE_MAP_PATH).toBe('/assets/keyroom/exit_haze.webp');

    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find(
      (p: { id: string }) => p.id === 'keyroom.exit-haze',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    const byPath = new Map<string, { sha256: string; bytes: number }>(
      row.files.map((f: { path: string; sha256: string; bytes: number }) => [f.path, f]),
    );
    for (const [rel, buf] of [
      ['public/assets/keyroom/exit_haze.glb', glbBytes],
      ['public/assets/keyroom/exit_haze.webp', mapBytes],
    ] as const) {
      const entry = byPath.get(rel);
      expect(entry).toBeDefined();
      expect(entry!.bytes).toBe(buf.length);
      expect(entry!.sha256).toBe(createHash('sha256').update(buf).digest('hex'));
    }
  });

  it('registers keyroom_exit_haze as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      const mesh = unit.group.getObjectByName('keyroom_exit_haze');
      expect(mesh).toBeDefined();
      const partId = resolveObjectPartId(mesh!);
      expect(partId).toBe('keyroom.exit-haze');
      expect(isPartStandIn(partId)).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
