import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from './smallScorpionsAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeDummyTexture(): THREE.Texture {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeDummyRiggedGlb(): THREE.Object3D {
  const root = new THREE.Group();
  const bRoot = new THREE.Bone();
  bRoot.name = 'root';
  const bTail1 = new THREE.Bone();
  bTail1.name = 'tail_1';
  bRoot.add(bTail1);
  const bPincerL = new THREE.Bone();
  bPincerL.name = 'pincer_L';
  bRoot.add(bPincerL);
  root.add(bRoot);

  const geom = new THREE.BoxGeometry(0.05, 0.02, 0.1);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = 'treasury_small_scorpion';
  root.add(mesh);
  return root;
}

describe('treasury rigged small scorpions drop-in', () => {
  it('loads GLB + 3 maps, mounts 3 rigged instances, hides stand-in, animates deterministically, and restores on dispose', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_SMALL_SCORPION_GLB) return makeDummyRiggedGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        if (
          url === TREASURY_SMALL_SCORPION_ALBEDO ||
          url === TREASURY_SMALL_SCORPION_NORMAL ||
          url === TREASURY_SMALL_SCORPION_ORM
        ) {
          return makeDummyTexture();
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    // Rule 56 / Order 483: code stand-in is omitted from the runtime blender-asset build
    expect(unit.group.getObjectByName('treasury_small_scorpions')).toBeUndefined();

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_SMALL_SCORPION_GLB);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_NORMAL);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_ORM);

    const mounted = unit.group.getObjectByName('treasury_small_scorpions_blender');
    expect(mounted).toBeTruthy();
    expect(mounted?.children.length).toBe(3);
    expect(mounted?.userData.partId).toBe('treasury.small-scorpions');
    expect(mounted?.userData.isStandIn).toBe(false);
    expect(unit.group.getObjectByName('treasury_small_scorpions')).toBeUndefined();

    // Deterministic bone articulation via update(t)
    const first = mounted!.children[0]!;
    const tail = first.getObjectByName('tail_1')!;
    unit.update(0.5);
    const rx1 = tail.rotation.x;
    unit.update(1.2);
    const rx2 = tail.rotation.x;
    expect(rx2).not.toBeCloseTo(rx1, 5);
    unit.update(0.5);
    expect(tail.rotation.x).toBeCloseTo(rx1, 6);

    unit.dispose();
    expect(unit.group.getObjectByName('treasury_small_scorpions_blender')).toBeUndefined();
  });

  it('fails cleanly when a map fails to load without leaving hidden code duplicates', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_SMALL_SCORPION_GLB) return makeDummyRiggedGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async () => {
        throw new Error('missing map');
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;

    expect(unit.group.getObjectByName('treasury_small_scorpions_blender')).toBeUndefined();
    expect(unit.group.getObjectByName('treasury_small_scorpions')).toBeUndefined();
    unit.dispose();
  });
});
