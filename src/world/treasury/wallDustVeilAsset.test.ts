import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { isDrawnAsStandIn, isPartStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_WALL_DUST_VEIL_ALBEDO,
  TREASURY_WALL_DUST_VEIL_GLB,
  TREASURY_WALL_DUST_VEIL_MESH_NAME,
  TREASURY_WALL_DUST_VEIL_PART_ID,
  attachTreasuryWallDustVeil,
} from './wallDustVeilAsset';

function makeStubGlbRoot(): THREE.Group {
  const root = new THREE.Group();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  mesh.name = TREASURY_WALL_DUST_VEIL_MESH_NAME;
  root.add(mesh);
  return root;
}

function makeStubTexture(): THREE.Texture {
  return new THREE.Texture({
    width: 256,
    height: 128,
    src: TREASURY_WALL_DUST_VEIL_ALBEDO,
  } as unknown as HTMLImageElement);
}

describe('treasury wallDustVeilAsset (treasury.wall-dust-veil)', () => {
  it('replaces the code PlaneGeometry stand-in with a non-stand-in BufferGeometry + image map and preserves visibility & dispose', async () => {
    expect(isPartStandIn(TREASURY_WALL_DUST_VEIL_PART_ID)).toBe(false);

    const group = new THREE.Group();
    const fallback = new THREE.Mesh(
      new THREE.PlaneGeometry(4.7, 1.94),
      new THREE.MeshLambertMaterial({ color: 0x6b665f, transparent: true, opacity: 0.22 }),
    );
    fallback.name = TREASURY_WALL_DUST_VEIL_MESH_NAME;
    fallback.position.set(8.6, -2.2, -42.195);
    group.add(fallback);

    const seenUrls: string[] = [];
    const io: BlenderAssetIo = {
      async loadGlb(url: string) {
        seenUrls.push(url);
        return makeStubGlbRoot();
      },
      async loadTexture(url: string) {
        seenUrls.push(url);
        return makeStubTexture();
      },
    };

    const handle = await attachTreasuryWallDustVeil(group, fallback, 'rough', io, () => true);
    expect(handle).not.toBeNull();
    expect(seenUrls).toEqual([TREASURY_WALL_DUST_VEIL_GLB, TREASURY_WALL_DUST_VEIL_ALBEDO]);

    // Fallback plane removed; GLB mesh installed under canonical name
    expect(fallback.parent).toBeNull();
    const installed = group.getObjectByName(TREASURY_WALL_DUST_VEIL_MESH_NAME) as THREE.Mesh;
    expect(installed).toBeInstanceOf(THREE.Mesh);
    expect(installed).not.toBe(fallback);
    expect(installed.geometry.type).toBe('BufferGeometry');
    expect(isDrawnAsStandIn(installed, TREASURY_WALL_DUST_VEIL_PART_ID)).toBe(false);

    // Visibility toggling preserves SP8 brush-clearing contract
    expect(installed.visible).toBe(true);
    handle!.setVisible(false);
    expect(installed.visible).toBe(false);
    expect(handle!.object.visible).toBe(false);
    handle!.setVisible(true);
    expect(installed.visible).toBe(true);

    // Clean disposal restores fallback
    handle!.dispose();
    expect(handle!.object.parent).toBeNull();
    expect(fallback.parent).toBe(group);
  });

  it('keeps fallback intact if asset load rejects', async () => {
    const group = new THREE.Group();
    const fallback = new THREE.Mesh(
      new THREE.PlaneGeometry(4.7, 1.94),
      new THREE.MeshLambertMaterial({ color: 0x6b665f }),
    );
    fallback.name = TREASURY_WALL_DUST_VEIL_MESH_NAME;
    group.add(fallback);

    const io: BlenderAssetIo = {
      async loadGlb() {
        throw new Error('simulated network failure');
      },
      async loadTexture() {
        throw new Error('simulated network failure');
      },
    };

    const handle = await attachTreasuryWallDustVeil(group, fallback, 'rough', io, () => true);
    expect(handle).toBeNull();
    expect(fallback.parent).toBe(group);
  });
});
