import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  KEYROOM_EXIT_HAZE_ASSET_PATH,
  KEYROOM_EXIT_HAZE_MAP_PATH,
  loadKeyroomExitHazeAsset,
} from './exitHazeLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom exit haze built asset (Ruling 510k)', () => {
  it('ships valid deterministic exit_haze.glb and exit_haze_rgba.png matching parts/PARTS.json', async () => {
    const glbBytes = readFileSync(resolve(ROOT, 'public/assets/keyroom/exit_haze.glb'));
    const pngBytes = readFileSync(resolve(ROOT, 'public/assets/keyroom/exit_haze_rgba.png'));
    expect(glbBytes.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(glbBytes.readUInt32LE(4)).toBe(2);
    expect(pngBytes[0]).toBe(137);
    expect(pngBytes[1]).toBe(80); // 'P'
    expect(pngBytes[2]).toBe(78); // 'N'
    expect(pngBytes[3]).toBe(71); // 'G'

    const glbSha = createHash('sha256').update(glbBytes).digest('hex');
    const pngSha = createHash('sha256').update(pngBytes).digest('hex');
    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find(
      (p: { id: string }) => p.id === 'keyroom.exit-haze',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    expect(row.files[0].sha256).toBe(glbSha);
    expect(row.files[1].sha256).toBe(pngSha);
    expect(KEYROOM_EXIT_HAZE_ASSET_PATH).toBe('/assets/keyroom/exit_haze.glb');
    expect(KEYROOM_EXIT_HAZE_MAP_PATH).toBe('/assets/keyroom/exit_haze_rgba.png');
    expect(await loadKeyroomExitHazeAsset()).toBeNull();
  });

  it('registers keyroom_exit_haze as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      const mesh = unit.group.getObjectByName('keyroom_exit_haze');
      expect(mesh).toBeDefined();
      expect(resolveObjectPartId(mesh!)).toBe('keyroom.exit-haze');
      expect(isPartStandIn('keyroom.exit-haze')).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
