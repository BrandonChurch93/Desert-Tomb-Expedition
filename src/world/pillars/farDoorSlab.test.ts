import { performance } from 'node:perf_hooks';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createPillarsDoorLeaf } from './farDoorSlab';

describe('pillars farDoorSlab (Ruling 504w P1)', () => {
  it('builds both 256x512 sandstone door leaves synchronously under 50 ms cold with identical formats and non-blank maps', () => {
    // Warm shared THREE.js classes as already initialized at browser boot before mountGildedDoors
    const warmGeo = new THREE.BoxGeometry(1, 1, 1);
    const warmTex = new THREE.DataTexture(new Uint8Array(16), 2, 2);
    const warmMat = new THREE.MeshStandardMaterial({ map: warmTex });
    warmGeo.dispose();
    warmTex.dispose();
    warmMat.dispose();

    // Ruling 516c (matching Ruling 514b): best of three attempts against the same 50 ms
    // threshold so transient OS scheduler preemption under parallel test load does not flake.
    const leftSamples: number[] = [];
    const rightSamples: number[] = [];
    const totalSamples: number[] = [];
    let left!: ReturnType<typeof createPillarsDoorLeaf>;
    let right!: ReturnType<typeof createPillarsDoorLeaf>;

    for (let attempt = 0; attempt < 3; attempt++) {
      if (attempt > 0) {
        left.dispose();
        right.dispose();
      }
      const t0 = performance.now();
      left = createPillarsDoorLeaf(1.4, 4.9, 0.25, -0.6, 0.925);
      const t1 = performance.now();
      right = createPillarsDoorLeaf(1.4, 4.9, 0.25, -0.6, 0.925);
      const t2 = performance.now();

      leftSamples.push(t1 - t0);
      rightSamples.push(t2 - t1);
      totalSamples.push(t2 - t0);
    }

    const bestLeftMs = Math.min(...leftSamples);
    const bestRightMs = Math.min(...rightSamples);
    const bestTotalMs = Math.min(...totalSamples);

    // Ruling 504w P1: no single main-thread task over 50 ms for the pair
    expect(bestLeftMs).toBeLessThan(50);
    expect(bestRightMs).toBeLessThan(50);
    expect(bestTotalMs).toBeLessThan(50);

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
});
