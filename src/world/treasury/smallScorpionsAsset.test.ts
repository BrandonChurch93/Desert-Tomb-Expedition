import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import {
  TREASURY_SMALL_SCORPION_ALBEDO,
  TREASURY_SMALL_SCORPION_GLB,
  TREASURY_SMALL_SCORPION_NORMAL,
  TREASURY_SMALL_SCORPION_ORM,
} from './smallScorpionsAsset';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function loadGlbMeshFromDisk(relUrl: string): THREE.Object3D {
  const buf = readFileSync(resolve(process.cwd(), 'public', relUrl));
  expect(buf.toString('ascii', 0, 4)).toBe('glTF');
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    meshes?: Array<{ name?: string; primitives?: Array<{ attributes?: Record<string, number>; indices?: number }> }>;
    accessors?: Array<{ count: number }>;
  };
  const prim = gltf.meshes?.[0]?.primitives?.[0];
  expect(prim).toBeDefined();
  const posCount = gltf.accessors?.[prim!.attributes!.POSITION!]?.count ?? 0;
  expect(posCount).toBeGreaterThan(20);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posCount * 3), 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posCount * 2), 2));
  const mesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  mesh.name = gltf.meshes?.[0]?.name ?? 'treasury_small_scorpion';
  const root = new THREE.Group();
  root.add(mesh);
  return root;
}

function loadPngTextureFromDisk(relUrl: string): THREE.Texture {
  const buf = readFileSync(resolve(process.cwd(), 'public', relUrl));
  expect(buf.readUInt32BE(0)).toBe(0x89504e47);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  expect(w).toBeGreaterThanOrEqual(128);
  expect(h).toBeGreaterThanOrEqual(128);
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.name = relUrl;
  tex.needsUpdate = true;
  return tex;
}

describe('treasury instanced small scorpions drop-in', () => {
  it('reads actual GLB + 3 PNG maps from disk, mounts 1 InstancedMesh (3 scorpions), animates deterministically, and disposes cleanly', async () => {
    const requestedGlbs: string[] = [];
    const requestedTextures: string[] = [];

    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requestedGlbs.push(url);
        if (url === TREASURY_SMALL_SCORPION_GLB) return loadGlbMeshFromDisk(url);
        throw new Error(`skip ${url}`);
      },
      loadTexture: async (url) => {
        requestedTextures.push(url);
        if (
          url === TREASURY_SMALL_SCORPION_ALBEDO ||
          url === TREASURY_SMALL_SCORPION_NORMAL ||
          url === TREASURY_SMALL_SCORPION_ORM
        ) {
          return loadPngTextureFromDisk(url);
        }
        throw new Error(`skip ${url}`);
      },
    };

    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    expect(unit.group.getObjectByName('treasury_small_scorpions')).toBeUndefined();

    await unit.blenderReady;

    expect(requestedGlbs).toContain(TREASURY_SMALL_SCORPION_GLB);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_ALBEDO);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_NORMAL);
    expect(requestedTextures).toContain(TREASURY_SMALL_SCORPION_ORM);

    const mounted = unit.group.getObjectByName('treasury_small_scorpions_blender');
    expect(mounted).toBeTruthy();
    const inst = mounted!.getObjectByName('treasury_small_scorpions_instanced') as THREE.InstancedMesh;
    expect(inst).toBeInstanceOf(THREE.InstancedMesh);
    expect(inst.count).toBe(3);
    expect(mounted?.userData.partId).toBe('treasury.small-scorpions');
    expect(mounted?.userData.isStandIn).toBe(false);

    const m1 = new THREE.Matrix4();
    const m2 = new THREE.Matrix4();
    const m3 = new THREE.Matrix4();
    unit.update(0.5);
    inst.getMatrixAt(0, m1);
    unit.update(1.2);
    inst.getMatrixAt(0, m2);
    expect(m2.elements[12]).not.toBeCloseTo(m1.elements[12]!, 5);
    unit.update(0.5);
    inst.getMatrixAt(0, m3);
    expect(m3.elements[12]).toBeCloseTo(m1.elements[12]!, 6);

    unit.dispose();
    expect(unit.group.getObjectByName('treasury_small_scorpions_blender')).toBeUndefined();
  });

  it('fails cleanly when a map fails to load without leaving hidden code duplicates', async () => {
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        if (url === TREASURY_SMALL_SCORPION_GLB) return loadGlbMeshFromDisk(url);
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
