import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import { KEYROOM_SAND_CURTAINS_ASSET_PATH } from './sandCurtainsLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom pouring sand curtains built asset', () => {
  it('ships valid deterministic sand_curtains.glb matching parts/PARTS.json', () => {
    const glbPath = resolve(ROOT, 'public/assets/keyroom/sand_curtains.glb');
    const bytes = readFileSync(glbPath);
    expect(bytes.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(bytes.readUInt32LE(4)).toBe(2);
    expect(bytes.length).toBeLessThanOrEqual(20_000);

    const jsonLen = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.meshes[0].name).toBe('keyroom_sand_curtains');
    expect(gltf.accessors[0].count).toBe(182);
    expect(gltf.accessors[3].count).toBe(288 * 3);

    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find(
      (p: { id: string }) => p.id === 'keyroom.pouring-sand-curtains',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    expect(row.files[0].path).toBe('public/assets/keyroom/sand_curtains.glb');
    expect(row.files[0].sha256).toBe(sha256);
    expect(row.files[0].bytes).toBe(bytes.length);
    expect(KEYROOM_SAND_CURTAINS_ASSET_PATH).toBe('/assets/keyroom/sand_curtains.glb');
  });

  it('registers keyroom_sand_curtains as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      const mesh = unit.group.getObjectByName('keyroom_sand_curtains');
      expect(mesh).toBeDefined();
      const partId = resolveObjectPartId(mesh!);
      expect(partId).toBe('keyroom.pouring-sand-curtains');
      expect(isPartStandIn(partId)).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
