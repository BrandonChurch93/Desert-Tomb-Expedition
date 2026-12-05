import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { applyClayOverrides, createClayMaterials, meshHasNormals } from './clayMode';

describe('src/core/clayMode.ts (Task 63 smooth grey clay view)', () => {
  it('routes normal-bearing meshes to smooth clay, normal-less meshes to flat clay, and hides point clouds regardless of order', () => {
    const mats = createClayMaterials();
    expect(mats.smooth.flatShading).toBe(false);
    expect(mats.flat.flatShading).toBe(true);
    expect(mats.smooth).not.toBe(mats.flat);

    const scene = new THREE.Scene();

    // Put a point cloud and a normal-less mesh FIRST in traversal order (worst-case compilation order)
    const ptsGeom = new THREE.BufferGeometry();
    ptsGeom.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 3));
    const pts = new THREE.Points(ptsGeom, new THREE.PointsMaterial());
    pts.name = 'test_point_cloud';
    scene.add(pts);

    const noNormGeom = new THREE.BufferGeometry();
    noNormGeom.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    const origFlatMat = new THREE.MeshStandardMaterial({ name: 'orig_flat' });
    const noNormMesh = new THREE.Mesh(noNormGeom, origFlatMat);
    noNormMesh.name = 'gallery_king3_rubble';
    scene.add(noNormMesh);

    const smoothGeom = new THREE.SphereGeometry(1, 16, 12);
    const origSmoothMat = new THREE.MeshStandardMaterial({ name: 'orig_smooth' });
    const smoothMesh = new THREE.Mesh(smoothGeom, origSmoothMat);
    smoothMesh.name = 'camp_cliff';
    scene.add(smoothMesh);

    const vfxGeom = new THREE.PlaneGeometry(1, 1);
    const vfxMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
    const vfxMesh = new THREE.Mesh(vfxGeom, vfxMat);
    vfxMesh.name = 'dust_sheet_vfx';
    scene.add(vfxMesh);

    expect(meshHasNormals(noNormMesh)).toBe(false);
    expect(meshHasNormals(smoothMesh)).toBe(true);

    const handle = applyClayOverrides(scene, mats);
    expect(scene.overrideMaterial).toBeNull();
    expect(pts.visible).toBe(false);
    expect(vfxMesh.visible).toBe(false);
    expect(noNormMesh.material).toBe(mats.flat);
    expect(smoothMesh.material).toBe(mats.smooth);
    expect(handle.stats.smoothMeshCount).toBe(1);
    expect(handle.stats.flatMeshCount).toBe(1);
    expect(handle.stats.hiddenNonMeshCount).toBe(2);
    expect(handle.stats.flatMeshNames).toEqual(['gallery_king3_rubble']);

    // Restores all materials and visibility cleanly
    handle.restore();
    expect(pts.visible).toBe(true);
    expect(vfxMesh.visible).toBe(true);
    expect(noNormMesh.material).toBe(origFlatMat);
    expect(smoothMesh.material).toBe(origSmoothMat);

    // Calling restore() twice is a safe no-op
    handle.restore();
    expect(smoothMesh.material).toBe(origSmoothMat);
  });
});
