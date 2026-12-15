import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  KEYROOM_PEDESTAL_ALBEDO_PATH,
  KEYROOM_PEDESTAL_ASSET_PATH,
  KEYROOM_PEDESTAL_NORMAL_PATH,
  KEYROOM_PEDESTAL_ORM_PATH,
} from './pedestalLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom dressed sandstone pedestal built asset', () => {
  it('ships deterministic pedestal.glb + 3 WebP PBR maps matching parts/PARTS.json and SL byte cap', () => {
    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find((p: { id: string }) => p.id === 'keyroom.pedestal');
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    expect(row.files).toHaveLength(4);

    let totalBytes = 0;
    for (const f of row.files) {
      const buf = readFileSync(resolve(ROOT, f.path));
      const sha = createHash('sha256').update(buf).digest('hex');
      expect(sha).toBe(f.sha256);
      expect(buf.length).toBe(f.bytes);
      totalBytes += buf.length;
    }
    expect(totalBytes).toBeLessThanOrEqual(270_000);

    const glb = readFileSync(resolve(ROOT, 'public/assets/keyroom/pedestal.glb'));
    expect(glb.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(glb.readUInt32LE(4)).toBe(2);
    const jsonLen = glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8'));
    const posAcc = gltf.accessors[gltf.meshes[0].primitives[0].attributes.POSITION];
    expect(posAcc.min[0]).toBeGreaterThanOrEqual(-0.405);
    expect(posAcc.max[0]).toBeLessThanOrEqual(0.405);
    expect(posAcc.min[1]).toBeGreaterThanOrEqual(-0.005);
    expect(posAcc.max[1]).toBeLessThanOrEqual(1.015);
    expect(posAcc.min[2]).toBeGreaterThanOrEqual(-0.405);
    expect(posAcc.max[2]).toBeLessThanOrEqual(0.405);

    expect(KEYROOM_PEDESTAL_ASSET_PATH).toBe('/assets/keyroom/pedestal.glb');
    expect(KEYROOM_PEDESTAL_ALBEDO_PATH).toBe('/assets/keyroom/maps/pedestal_albedo.webp');
    expect(KEYROOM_PEDESTAL_NORMAL_PATH).toBe('/assets/keyroom/maps/pedestal_normal.webp');
    expect(KEYROOM_PEDESTAL_ORM_PATH).toBe('/assets/keyroom/maps/pedestal_orm.webp');
  });

  it('registers keyroom_pedestal_stone as built (not a stand-in)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      const mesh = unit.group.getObjectByName('keyroom_pedestal_stone');
      expect(mesh).toBeDefined();
      const partId = resolveObjectPartId(mesh!);
      expect(partId).toBe('keyroom.pedestal');
      expect(isPartStandIn(partId)).toBe(false);
    } finally {
      unit.dispose();
    }
  });
});
