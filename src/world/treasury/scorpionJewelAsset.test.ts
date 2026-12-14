import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_SCORPION_JEWEL_GLB,
  TREASURY_SCORPION_JEWEL_ALBEDO,
  TREASURY_SCORPION_JEWEL_NORMAL,
  TREASURY_SCORPION_JEWEL_ORM,
  TREASURY_SCORPION_JEWEL_PART_ID,
} from './scorpionJewelAsset';

function makeJewelFixture(opts: { failJewel?: boolean } = {}) {
  const glbUrls: string[] = [];
  const texUrls: string[] = [];
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const io: BlenderAssetIo = {
    loadGlb: async (url) => {
      glbUrls.push(url);
      if (opts.failJewel && url === TREASURY_SCORPION_JEWEL_GLB) {
        throw new Error('simulated jewel load failure');
      }
      if (url === TREASURY_SCORPION_JEWEL_GLB) {
        const g = new THREE.BoxGeometry(0.18, 0.06, 0.24);
        geometries.push(g);
        vi.spyOn(g, 'dispose');
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
        m.name = 'treasury_gold_scorpion_jewel';
        return m;
      }
      throw new Error(`not mocked: ${url}`);
    },
    loadTexture: async (url) => {
      texUrls.push(url);
      if (url.startsWith('/assets/treasury/scorpion_jewel_')) {
        const tex = new THREE.Texture();
        tex.name = url;
        textures.push(tex);
        vi.spyOn(tex, 'dispose');
        return tex;
      }
      throw new Error(`not mocked: ${url}`);
    },
  };

  return { io, glbUrls, texUrls, textures, geometries };
}

describe('treasury gold scorpion jewel Blender asset', () => {
  it('replaces both code jewel meshes, honors setJewelTaken & setChestOpen, and disposes cleanly', async () => {
    const { io, glbUrls, texUrls, textures, geometries } = makeJewelFixture();
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });

    await unit.blenderReady;

    expect(glbUrls).toContain(TREASURY_SCORPION_JEWEL_GLB);
    expect(texUrls).toContain(TREASURY_SCORPION_JEWEL_ALBEDO);
    expect(texUrls).toContain(TREASURY_SCORPION_JEWEL_NORMAL);
    expect(texUrls).toContain(TREASURY_SCORPION_JEWEL_ORM);

    const loaded = unit.getScorpionJewelAsset();
    expect(loaded).not.toBeNull();
    expect(loaded!.drawCalls).toBe(1);
    expect(loaded!.triangles).toBeGreaterThan(0);
    expect(loaded!.mesh.userData.partId).toBe(TREASURY_SCORPION_JEWEL_PART_ID);
    expect(loaded!.material.map?.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(loaded!.material.normalMap?.colorSpace).toBe(THREE.NoColorSpace);
    expect(loaded!.material.aoMap).toBe(loaded!.material.roughnessMap);

    // Code-built inlay removed and only 1 jewel mesh remains (Rule 56)
    expect(unit.group.getObjectByName('treasury_gold_scorpion_jewel_inlay')).toBeUndefined();
    expect(unit.group.getObjectByName('treasury_gold_scorpion_jewel')).toBe(loaded!.mesh);

    // Interactive chest open & pickup controls toggle visibility cleanly
    expect(loaded!.mesh.visible).toBe(true);
    unit.setChestOpen(0);
    expect(loaded!.mesh.visible).toBe(false);
    unit.setChestOpen(1);
    expect(loaded!.mesh.visible).toBe(true);
    unit.setJewelTaken(true);
    expect(loaded!.mesh.visible).toBe(false);
    unit.setJewelTaken(false);
    expect(loaded!.mesh.visible).toBe(true);

    unit.dispose();
    unit.dispose();
    for (const t of textures) expect(t.dispose).toHaveBeenCalledTimes(1);
    for (const g of geometries) expect(g.dispose).toHaveBeenCalledTimes(1);
  });

  it('keeps the fallback jewel meshes when scorpion_jewel fails to load', async () => {
    const { io } = makeJewelFixture({ failJewel: true });
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;
    expect(unit.getScorpionJewelAsset()).toBeNull();
    expect(unit.group.getObjectByName('treasury_gold_scorpion_jewel')).toBeDefined();
    expect(unit.group.getObjectByName('treasury_gold_scorpion_jewel_inlay')).toBeDefined();
    unit.dispose();
  });
});
