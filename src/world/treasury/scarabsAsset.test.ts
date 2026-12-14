import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_SCARAB_ALBEDO,
  TREASURY_SCARAB_GLB,
  TREASURY_SCARAB_NORMAL,
  TREASURY_SCARAB_ORM,
} from './scarabsAsset';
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
  const bHead = new THREE.Bone();
  bHead.name = 'head';
  bRoot.add(bHead);
  const bEl = new THREE.Bone();
  bEl.name = 'elytron_L';
  bRoot.add(bEl);
  root.add(bRoot);

  const geom = new THREE.SphereGeometry(0.02, 6, 5);
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = 'treasury_scarab';
  root.add(mesh);
  return root;
}

describe('treasury rigged scarabs drop-in', () => {
  it('loads GLB + 3 maps, mounts 5 rigged instances, hides stand-in, animates deterministically, and restores on dispose', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_SCARAB_GLB) return makeDummyRiggedGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        if (
          url === TREASURY_SCARAB_ALBEDO ||
          url === TREASURY_SCARAB_NORMAL ||
          url === TREASURY_SCARAB_ORM
        ) {
          return makeDummyTexture();
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    // Rule 56 / Order 483: code stand-in is omitted from the runtime blender-asset build
    expect(unit.group.getObjectByName('treasury_scarabs')).toBeUndefined();

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_SCARAB_GLB);
    expect(requestedTextures).toContain(TREASURY_SCARAB_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_SCARAB_NORMAL);
    expect(requestedTextures).toContain(TREASURY_SCARAB_ORM);

    const mounted = unit.group.getObjectByName('treasury_scarabs_blender');
    expect(mounted).toBeTruthy();
    expect(mounted?.children.length).toBe(5);
    expect(mounted?.userData.partId).toBe('treasury.scarabs');
    expect(mounted?.userData.isStandIn).toBe(false);
    expect(unit.group.getObjectByName('treasury_scarabs')).toBeUndefined();

    // Deterministic head articulation via update(t)
    const first = mounted!.children[0]!;
    const head = first.getObjectByName('head')!;
    unit.update(0.4);
    const ry1 = head.rotation.y;
    unit.update(1.1);
    const ry2 = head.rotation.y;
    expect(ry2).not.toBeCloseTo(ry1, 5);
    unit.update(0.4);
    expect(head.rotation.y).toBeCloseTo(ry1, 6);

    unit.dispose();
    expect(unit.group.getObjectByName('treasury_scarabs_blender')).toBeUndefined();
  });

  it('fails cleanly when a map fails to load without leaving hidden code duplicates', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_SCARAB_GLB) return makeDummyRiggedGlb();
        throw new Error(`skip ${url}`);
      },
      loadTexture: async () => {
        throw new Error('missing map');
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;

    expect(unit.group.getObjectByName('treasury_scarabs_blender')).toBeUndefined();
    expect(unit.group.getObjectByName('treasury_scarabs')).toBeUndefined();
    unit.dispose();
  });
});
