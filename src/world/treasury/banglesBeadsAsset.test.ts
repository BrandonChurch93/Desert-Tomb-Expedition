import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_BANGLES_ALBEDO,
  TREASURY_BANGLES_GLB,
  TREASURY_BANGLES_NORMAL,
  TREASURY_BANGLES_ORM,
} from './banglesBeadsAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeDummyTexture(): THREE.Texture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeDummyGlb(name: string): THREE.Object3D {
  const g = new THREE.Group();
  const geom = new THREE.TorusGeometry(0.05, 0.01, 4, 8);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = name;
  g.add(mesh);
  return g;
}

describe('treasury bangles and bead strings drop-in', () => {
  it('loads GLB + 3 maps, strips code bangles from gold offerings, hides lapis bead stand-in, and restores on dispose', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_BANGLES_GLB) return makeDummyGlb('treasury_bangles_beads');
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        if (
          url === TREASURY_BANGLES_ALBEDO ||
          url === TREASURY_BANGLES_NORMAL ||
          url === TREASURY_BANGLES_ORM
        ) {
          return makeDummyTexture();
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    const goldBefore = unit.group.getObjectByName('treasury_gold_offerings') as THREE.Mesh;
    const lapisBefore = unit.group.getObjectByName('treasury_lapis_inlays') as THREE.Mesh;
    const origGoldCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;
    expect(lapisBefore.visible).toBe(true);

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_BANGLES_GLB);
    expect(requestedTextures).toContain(TREASURY_BANGLES_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_BANGLES_NORMAL);
    expect(requestedTextures).toContain(TREASURY_BANGLES_ORM);

    const mounted = unit.group.getObjectByName('treasury_bangles_beads_blender');
    expect(mounted).toBeTruthy();
    expect(mounted?.userData.partId).toBe('treasury.bangles-and-strings-of-beads');
    expect(mounted?.userData.isStandIn).toBe(false);

    // Code bangles stripped from gold offerings, while bowls/ewers/goblets/coins remain
    const afterGoldCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;
    expect(afterGoldCount).toBeLessThan(origGoldCount);
    expect(afterGoldCount).toBeGreaterThan(origGoldCount * 0.5);

    // Code lapis bead stand-in hidden
    expect(lapisBefore.visible).toBe(false);

    unit.dispose();

    // Restored cleanly on dispose
    expect(unit.group.getObjectByName('treasury_bangles_beads_blender')).toBeUndefined();
    const restoredCount = goldBefore.geometry.getIndex()?.count ?? goldBefore.geometry.getAttribute('position').count;
    expect(restoredCount).toBe(origGoldCount);
    expect(lapisBefore.visible).toBe(true);
  });

  it('falls back safely when a map fails to load', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_BANGLES_GLB) return makeDummyGlb('treasury_bangles_beads');
        throw new Error(`skip ${url}`);
      },
      loadTexture: async () => {
        throw new Error('missing map');
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    const lapisBefore = unit.group.getObjectByName('treasury_lapis_inlays') as THREE.Mesh;
    await unit.blenderReady;

    expect(unit.group.getObjectByName('treasury_bangles_beads_blender')).toBeUndefined();
    expect(lapisBefore.visible).toBe(true);
    unit.dispose();
  });
});
