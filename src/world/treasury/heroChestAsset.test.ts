import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_HERO_CHEST_ALBEDO,
  TREASURY_HERO_CHEST_GLB,
  TREASURY_HERO_CHEST_NORMAL,
  TREASURY_HERO_CHEST_ORM,
  TREASURY_HERO_CHEST_PART_ID,
} from './heroChestAsset';

function makeDummyHeroChestGlb(): THREE.Group {
  const root = new THREE.Group();
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 1.07), new THREE.MeshStandardMaterial());
  lid.name = 'treasury_hero_chest_lid';
  const rimCloth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 1.05), new THREE.MeshStandardMaterial());
  rimCloth.name = 'treasury_hero_chest_rim_cloth';
  root.add(lid, rimCloth);
  return root;
}

describe('treasury hero chest drop-in', () => {
  it('loads GLB + 3 maps, mounts lid on hinge pivot and rim/cloth on group with zero hidden code duplicates', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];
    const maps: THREE.Texture[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_HERO_CHEST_GLB) return makeDummyHeroChestGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        const t = new THREE.Texture();
        if (url.startsWith('/assets/treasury/hero_chest')) {
          vi.spyOn(t, 'dispose');
          maps.push(t);
        }
        return t;
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    // Rule 56: no code chest duplicates built when blenderAssets is active
    for (const dup of [
      'treasury_hero_chest_lid_wood',
      'treasury_hero_chest_lid_bronze',
      'treasury_hero_chest_rim_wood',
      'treasury_chest_lining_cloth',
      'treasury_chests_wood',
      'treasury_chests_bronze',
      'treasury_chests_iron',
    ]) {
      expect(unit.group.getObjectByName(dup)).toBeUndefined();
    }

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_HERO_CHEST_GLB);
    expect(requestedTextures).toContain(TREASURY_HERO_CHEST_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_HERO_CHEST_NORMAL);
    expect(requestedTextures).toContain(TREASURY_HERO_CHEST_ORM);

    const pivot = unit.group.getObjectByName('treasury_hero_chest_lid_pivot');
    const lid = unit.group.getObjectByName('treasury_hero_chest_lid');
    const rimCloth = unit.group.getObjectByName('treasury_hero_chest_rim_cloth');
    expect(pivot).toBeTruthy();
    expect(lid).toBeTruthy();
    expect(rimCloth).toBeTruthy();
    expect(lid?.parent).toBe(pivot);
    expect(rimCloth?.parent).toBe(unit.group);
    expect(lid?.userData.partId).toBe(TREASURY_HERO_CHEST_PART_ID);
    expect(rimCloth?.userData.partId).toBe(TREASURY_HERO_CHEST_PART_ID);

    // Interactive opening still rotates the hinge pivot cleanly
    unit.setChestOpen(0);
    const closedRot = pivot!.rotation.z;
    unit.setChestOpen(1);
    expect(pivot!.rotation.z).not.toBeCloseTo(closedRot, 3);

    unit.dispose();
    unit.dispose();
    expect(unit.group.getObjectByName('treasury_hero_chest_lid')).toBeUndefined();
    expect(unit.group.getObjectByName('treasury_hero_chest_rim_cloth')).toBeUndefined();
    for (const t of maps) expect(t.dispose).toHaveBeenCalledTimes(1);
  });

  it('fails cleanly when a map fails to load without leaving hidden code duplicates', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_HERO_CHEST_GLB) return makeDummyHeroChestGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async () => {
        throw new Error('missing map');
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;

    expect(unit.group.getObjectByName('treasury_hero_chest_lid')).toBeUndefined();
    expect(unit.group.getObjectByName('treasury_hero_chest_lid_wood')).toBeUndefined();
    unit.dispose();
  });
});
