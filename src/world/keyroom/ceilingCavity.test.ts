import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPartStandIn, PARTS_REGISTER, resolveObjectPartId } from '../../parts/register';
import { KEYROOM_CEILING_CAVITY_ASSET_PATH } from './ceilingCavityLoader';
import { buildKeyroomUnit } from './index';

const ROOT = resolve(__dirname, '../../..');
const GLB_PATH = resolve(ROOT, 'public/assets/keyroom/ceiling_cavity.glb');

describe('keyroom.ceiling-cavity built asset (Ruling 512k)', () => {
  it('registers keyroom.ceiling-cavity as built in parts/PARTS.json and tags userData.partId', () => {
    const entry = PARTS_REGISTER.get('keyroom.ceiling-cavity');
    expect(entry).toBeDefined();
    expect(entry?.state).toBe('built');
    expect(isPartStandIn('keyroom.ceiling-cavity')).toBe(false);
    expect(KEYROOM_CEILING_CAVITY_ASSET_PATH).toBe('/assets/keyroom/ceiling_cavity.glb');

    const unit = buildKeyroomUnit();
    try {
      const cavityMesh = unit.group.getObjectByName('keyroom_ceiling_cavity');
      expect(cavityMesh).toBeDefined();
      expect(cavityMesh?.userData?.partId).toBe('keyroom.ceiling-cavity');
      expect(resolveObjectPartId(cavityMesh!)).toBe('keyroom.ceiling-cavity');
    } finally {
      unit.dispose();
    }
  });

  it('ships a valid GLB 2.0 mesh with POSITION, NORMAL, TEXCOORD_0, COLOR_0, and Area 6 bounds', () => {
    const buf = readFileSync(GLB_PATH);
    expect(buf.length).toBeGreaterThan(2000);
    expect(buf.length).toBeLessThan(100_000);
    expect(buf.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(buf.readUInt32LE(4)).toBe(2);

    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.nodes?.[0]?.name).toBe('keyroom_ceiling_cavity');
    const prim = gltf.meshes?.[0]?.primitives?.[0];
    expect(prim?.attributes?.POSITION).toBe(0);
    expect(prim?.attributes?.NORMAL).toBe(1);
    expect(prim?.attributes?.TEXCOORD_0).toBe(2);
    expect(prim?.attributes?.COLOR_0).toBe(3);

    const posAcc = gltf.accessors[0];
    const idxAcc = gltf.accessors[4];
    expect(posAcc.count).toBe(528);
    expect(idxAcc.count / 3).toBe(264);
    expect(posAcc.min[0]).toBeGreaterThanOrEqual(-3.35);
    expect(posAcc.max[0]).toBeLessThanOrEqual(1.62);
    expect(posAcc.min[1]).toBeGreaterThanOrEqual(-3.75);
    expect(posAcc.max[1]).toBeLessThanOrEqual(0.30);
    expect(posAcc.min[2]).toBeGreaterThanOrEqual(-70.20);
    expect(posAcc.max[2]).toBeLessThanOrEqual(-65.95);
  });
});
