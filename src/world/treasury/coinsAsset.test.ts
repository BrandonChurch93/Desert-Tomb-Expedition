import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_COINS_ALBEDO,
  TREASURY_COINS_GLB,
  TREASURY_COINS_NORMAL,
  TREASURY_COINS_ORM,
} from './coinsAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeDummyTexture(): THREE.Texture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeDummyGlb(name: string): THREE.Object3D {
  const g = new THREE.Group();
  const geom = new THREE.CylinderGeometry(0.022, 0.022, 0.005, 8);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = name;
  g.add(mesh);
  return g;
}

describe('treasury gold coins drop-in', () => {
  it('loads GLB + 3 maps, strips only code coins from gold offerings, tags partId, and restores on dispose', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_COINS_GLB) return makeDummyGlb('treasury_coins');
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        if (
          url === TREASURY_COINS_ALBEDO ||
          url === TREASURY_COINS_NORMAL ||
          url === TREASURY_COINS_ORM
        ) {
          return makeDummyTexture();
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    const goldBefore = unit.group.getObjectByName('treasury_gold_offerings') as THREE.Mesh;
    const origGoldCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_COINS_GLB);
    expect(requestedTextures).toContain(TREASURY_COINS_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_COINS_NORMAL);
    expect(requestedTextures).toContain(TREASURY_COINS_ORM);

    const mounted = unit.group.getObjectByName('treasury_coins_blender');
    expect(mounted).toBeTruthy();
    expect(mounted?.userData.partId).toBe('treasury.coins');
    expect(mounted?.userData.isStandIn).toBe(false);

    const afterGoldCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;
    expect(afterGoldCount).toBeLessThan(origGoldCount);
    expect(afterGoldCount).toBeGreaterThan(origGoldCount * 0.5);

    unit.dispose();

    expect(unit.group.getObjectByName('treasury_coins_blender')).toBeUndefined();
    const restoredCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;
    expect(restoredCount).toBe(origGoldCount);
  });

  it('falls back safely when a map fails to load', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_COINS_GLB) return makeDummyGlb('treasury_coins');
        throw new Error(`skip ${url}`);
      },
      loadTexture: async () => {
        throw new Error('missing map');
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;
    expect(unit.group.getObjectByName('treasury_coins_blender')).toBeUndefined();
    unit.dispose();
  });
});
