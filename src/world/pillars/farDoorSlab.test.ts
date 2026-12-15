import { performance } from 'node:perf_hooks';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPillarsDoorLeaf } from './farDoorSlab';
import { isDrawnAsStandIn, syncStandInFlags } from '../../parts/register';

describe('pillars farDoorSlab (Ruling 504w P1)', () => {
  it('builds both 256x512 sandstone door leaves synchronously under 50 ms cold with identical formats and non-blank maps', () => {
    // Warm shared THREE.js classes as already initialized at browser boot before mountGildedDoors
    const warmGeo = new THREE.BoxGeometry(1, 1, 1);
    const warmTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const warmMat = new THREE.MeshStandardMaterial({ map: warmTex });
    warmGeo.dispose();
    warmTex.dispose();
    warmMat.dispose();

    const t0 = performance.now();
    const left = createPillarsDoorLeaf(1.4, 4.9, 0.25, -0.6, 0.925);
    const t1 = performance.now();
    const right = createPillarsDoorLeaf(1.4, 4.9, 0.25, -0.6, 0.925);
    const t2 = performance.now();

    const leftMs = t1 - t0;
    const rightMs = t2 - t1;
    const totalMs = t2 - t0;

    // Ruling 504w P1: no single main-thread task over 50 ms for the pair
    expect(leftMs).toBeLessThan(50);
    expect(rightMs).toBeLessThan(50);
    expect(totalMs).toBeLessThan(50);

    // Contract & GPU texture format invariants (must not grow GPU memory)
    const mesh = left.group.getObjectByName('gilded_tomb_door_mesh') as THREE.Mesh;
    expect(mesh).toBeDefined();
    const mat = mesh.material as THREE.MeshStandardMaterial;
    expect(mat.name).toBe('pillars_far_door_sandstone_mat');

    const map = mat.map as THREE.DataTexture;
    const bumpMap = mat.bumpMap as THREE.DataTexture;
    expect(map).toBeInstanceOf(THREE.DataTexture);
    expect(bumpMap).toBeInstanceOf(THREE.DataTexture);
    expect(map.name).toBe('pillars_far_door_sandstone_albedo');
    expect(bumpMap.name).toBe('pillars_far_door_sandstone_bump');
    expect(map.image.width).toBe(256);
    expect(map.image.height).toBe(512);
    expect(bumpMap.image.width).toBe(256);
    expect(bumpMap.image.height).toBe(512);
    expect(map.format).toBe(THREE.RGBAFormat);
    expect(bumpMap.format).toBe(THREE.RGBAFormat);
    expect(map.type).toBe(THREE.UnsignedByteType);
    expect(bumpMap.type).toBe(THREE.UnsignedByteType);
    expect(map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(bumpMap.colorSpace).toBe(THREE.NoColorSpace);

    const colorData = map.image.data as Uint8Array;
    const bumpData = bumpMap.image.data as Uint8Array;
    expect(colorData.byteLength).toBe(256 * 512 * 4);
    expect(bumpData.byteLength).toBe(256 * 512 * 4);

    // Maps are populated synchronously (never blank): warm pale-tan centre, darker vertical meeting seam at u -> 1
    const centerOff = (256 * 256 + 128) * 4;
    const seamOff = (256 * 256 + 255) * 4;
    expect(colorData[centerOff]).toBeGreaterThan(150);
    expect(colorData[centerOff]).toBeGreaterThan(colorData[centerOff + 2]); // warm tan (R > B)
    expect(colorData[centerOff + 3]).toBe(255);
    expect(colorData[seamOff]).toBeLessThan(colorData[centerOff]); // darkened centre seam bevel

    // Bump map has non-trivial relief
    let minBump = 255;
    let maxBump = 0;
    for (let i = 0; i < bumpData.length; i += 64) {
      const v = bumpData[i];
      if (v < minBump) minBump = v;
      if (v > maxBump) maxBump = v;
    }
    expect(maxBump - minBump).toBeGreaterThan(40);

    // Both leaves share identical byte output
    const rightMesh = right.group.getObjectByName('gilded_tomb_door_mesh') as THREE.Mesh;
    const rightColor = ((rightMesh.material as THREE.MeshStandardMaterial).map as THREE.DataTexture)
      .image.data as Uint8Array;
    expect(rightColor[centerOff]).toBe(colorData[centerOff]);
    expect(rightColor[seamOff]).toBe(colorData[seamOff]);

    left.dispose();
    right.dispose();
  });

  it('tags gilded_tomb_door_mesh with its parts row and stays counted as a stand-in under Rule 56 (Ruling 511i)', () => {
    const leaf = createPillarsDoorLeaf(1.4, 4.9, 0.25, -0.6, 0.925);
    const mesh = leaf.group.getObjectByName('gilded_tomb_door_mesh') as THREE.Mesh;
    expect(mesh.userData.unit).toBe('pillars');
    expect(mesh.userData.areaId).toBe('4');
    expect(mesh.userData.partId).toBe('pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame');
    expect(mesh.userData.isStandIn).toBe(true);
    expect(mesh.userData.standin).toBe(true);

    syncStandInFlags(leaf.group);
    expect(mesh.userData.partId).toBe('pillars.far-door-of-the-hall-two-stone-leaves-in-a-frame');
    expect(isDrawnAsStandIn(mesh, mesh.userData.partId)).toBe(true);
    expect(mesh.userData.isStandIn).toBe(true);

    leaf.dispose();
  });
});
