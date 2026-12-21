import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { TREASURY_ASSET, type BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  attachTreasuryRockCeiling,
  stripShellCeilingFromTreasury,
  TREASURY_ROCK_CEILING_ID,
} from './rockCeilingAsset';

function makeMockShellGroup(): { group: THREE.Group; shellMesh: THREE.Mesh } {
  const group = new THREE.Group();
  // Build a minimal shell with 2 downward-facing ceiling tris at y = -0.90 and 2 vertical wall tris
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array([
    // Ceiling quad at y = -0.90 (downward -Y normal: (6,0,0) x (0,0,5) = (0,-30,0))
    5.6, -0.9, -42.25,
    11.6, -0.9, -42.25,
    11.6, -0.9, -37.25,
    5.6, -0.9, -37.25,
    // Wall quad at x = 5.6 (side-facing +X normal)
    5.6, -3.5, -42.25,
    5.6, -0.9, -42.25,
    5.6, -0.9, -37.25,
    5.6, -3.5, -37.25,
  ]);
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const shellMesh = new THREE.Mesh(geom, new THREE.MeshStandardMaterial());
  shellMesh.name = TREASURY_ASSET.id;
  group.add(shellMesh);
  return { group, shellMesh };
}

function makeFakeIo(opts?: { failGlb?: boolean; failMap?: boolean }): BlenderAssetIo {
  return {
    loadGlb: async () => {
      if (opts?.failGlb) throw new Error('glb missing');
      const g = new THREE.PlaneGeometry(6, 5, 2, 2);
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
      const root = new THREE.Group();
      root.add(m);
      return root;
    },
    loadTexture: async () => {
      if (opts?.failMap) throw new Error('map missing');
      return new THREE.Texture();
    },
  };
}

describe('treasury rockCeilingAsset', () => {
  it('strips only the downward-facing shell ceiling triangles and restores them on dispose', async () => {
    const { group, shellMesh } = makeMockShellGroup();
    const loaded = await attachTreasuryRockCeiling(group, makeFakeIo(), 'film');
    expect(loaded).not.toBeNull();
    expect(loaded!.id).toBe(TREASURY_ROCK_CEILING_ID);
    expect(loaded!.strippedShellTriangles).toBe(2);
    // Wall triangles (2) remain intact
    expect(shellMesh.geometry.getIndex()!.count / 3).toBe(2);
    expect(group.getObjectByName(TREASURY_ROCK_CEILING_ID)).toBe(loaded!.object);
    // Zero custom shaders: stock MeshStandardMaterial
    expect(loaded!.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(loaded!.material.onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);

    loaded!.dispose();
    expect(group.getObjectByName(TREASURY_ROCK_CEILING_ID)).toBeUndefined();
    expect(shellMesh.geometry.getIndex()!.count / 3).toBe(4);
  });

  it('leaves the shell ceiling untouched on load failure', async () => {
    const { group, shellMesh } = makeMockShellGroup();
    const loaded = await attachTreasuryRockCeiling(group, makeFakeIo({ failMap: true }), 'film');
    expect(loaded).toBeNull();
    expect(shellMesh.geometry.getIndex()!.count / 3).toBe(4);
  });

  it('aborts cleanly if superseded before attaching', async () => {
    const { group, shellMesh } = makeMockShellGroup();
    const loaded = await attachTreasuryRockCeiling(group, makeFakeIo(), 'film', () => false);
    expect(loaded).toBeNull();
    expect(shellMesh.geometry.getIndex()!.count / 3).toBe(4);
    expect(group.getObjectByName(TREASURY_ROCK_CEILING_ID)).toBeUndefined();
  });

  it('stripShellCeilingFromTreasury is a safe no-op when shell is absent', () => {
    const empty = new THREE.Group();
    const res = stripShellCeilingFromTreasury(empty);
    expect(res.strippedTriangles).toBe(0);
    expect(() => res.restore()).not.toThrow();
  });

  it('keeps treasury_rock_ceiling.glb sealed at all four wall tops with strictly downward vertex normals', () => {
    const glbPath = resolve(process.cwd(), 'public/assets/pillars_treasury/treasury_rock_ceiling.glb');
    const buf = readFileSync(glbPath);
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
    const binStart = 20 + jsonLen + 8;
    const prim = gltf.meshes[0].primitives[0];

    const readVec3 = (accIdx: number): Float32Array => {
      const acc = gltf.accessors[accIdx];
      const bv = gltf.bufferViews[acc.bufferView];
      const off = binStart + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
      return new Float32Array(buf.buffer, buf.byteOffset + off, acc.count * 3);
    };

    const pos = readVec3(prim.attributes.POSITION);
    const nrm = readVec3(prim.attributes.NORMAL);
    let minSkirtY = Infinity;
    let maxWallLineY = -Infinity;
    let maxNormalY = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
      const ny = nrm[i + 1]!;
      if (ny > maxNormalY) maxNormalY = ny;
      const outside = x < 5.59 || x > 11.61 || z < -42.26 || z > -37.24;
      const onWallLine =
        !outside &&
        (Math.abs(x - 5.6) < 0.005 ||
          Math.abs(x - 11.6) < 0.005 ||
          Math.abs(z + 42.25) < 0.005 ||
          Math.abs(z + 37.25) < 0.005);
      if (outside && y < minSkirtY) minSkirtY = y;
      if (onWallLine && y > maxWallLineY) maxWallLineY = y;
    }
    // Buried perimeter skirt drops below wall tops (-0.900); wall-line ring never rises above -0.900
    expect(minSkirtY).toBeLessThanOrEqual(-0.96);
    expect(maxWallLineY).toBeLessThanOrEqual(-0.900);
    // All vertex normals stay strictly downward (< 18 deg tilt) so overhead sun never leaks
    expect(maxNormalY).toBeLessThanOrEqual(-0.95);
  });
});
