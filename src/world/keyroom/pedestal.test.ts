import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, resolveObjectPartId } from '../../parts/register';
import {
  KEYROOM_PEDESTAL_ALBEDO_PATH,
  KEYROOM_PEDESTAL_ASSET_PATH,
  KEYROOM_PEDESTAL_NORMAL_PATH,
} from './pedestalLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(import.meta.dirname, '../../..');

describe('keyroom pedestal built asset', () => {
  it('ships valid deterministic pedestal.glb and WebP sandstone maps matching parts/PARTS.json', () => {
    const glbPath = resolve(ROOT, 'public/assets/keyroom/pedestal.glb');
    const albedoPath = resolve(ROOT, 'public/assets/keyroom/pedestal_albedo.webp');
    const normalPath = resolve(ROOT, 'public/assets/keyroom/pedestal_normal.webp');

    const glbBytes = readFileSync(glbPath);
    expect(glbBytes.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(glbBytes.readUInt32LE(4)).toBe(2);

    const jsonLen = glbBytes.readUInt32LE(12);
    const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLen).toString('utf8'));
    const meshNames = gltf.meshes.map((m: { name: string }) => m.name);
    expect(meshNames).toEqual(['keyroom_pedestal_stone', 'keyroom_pedestal_mechanism']);

    const albedoBytes = readFileSync(albedoPath);
    const normalBytes = readFileSync(normalPath);
    expect(albedoBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(albedoBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
    expect(normalBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(normalBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');

    expect(glbBytes.length + albedoBytes.length + normalBytes.length).toBeLessThanOrEqual(300_000);

    expect(KEYROOM_PEDESTAL_ASSET_PATH).toBe('/assets/keyroom/pedestal.glb');
    expect(KEYROOM_PEDESTAL_ALBEDO_PATH).toBe('/assets/keyroom/pedestal_albedo.webp');
    expect(KEYROOM_PEDESTAL_NORMAL_PATH).toBe('/assets/keyroom/pedestal_normal.webp');

    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.keyroom.parts.find(
      (p: { id: string }) => p.id === 'keyroom.pedestal',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    const byPath = new Map<string, { sha256: string; bytes: number }>(
      row.files.map((f: { path: string; sha256: string; bytes: number }) => [f.path, f]),
    );
    for (const [rel, buf] of [
      ['public/assets/keyroom/pedestal.glb', glbBytes],
      ['public/assets/keyroom/pedestal_albedo.webp', albedoBytes],
      ['public/assets/keyroom/pedestal_normal.webp', normalBytes],
    ] as const) {
      const entry = byPath.get(rel);
      expect(entry).toBeDefined();
      expect(entry!.bytes).toBe(buf.length);
      expect(entry!.sha256).toBe(createHash('sha256').update(buf).digest('hex'));
    }
  });

  it('registers keyroom_pedestal_stone and keyroom_pedestal_mechanism as built (not stand-ins)', () => {
    const unit = buildKeyroomUnit({ seed: 1, tier: 'rough' });
    try {
      for (const name of ['keyroom_pedestal_stone', 'keyroom_pedestal_mechanism']) {
        const mesh = unit.group.getObjectByName(name);
        expect(mesh).toBeDefined();
        const partId = resolveObjectPartId(mesh!);
        expect(partId).toBe('keyroom.pedestal');
        expect(isPartStandIn(partId)).toBe(false);
      }
    } finally {
      unit.dispose();
    }
  });
});
