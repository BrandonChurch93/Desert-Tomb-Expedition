import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { applyClayOverrides, createClayMaterials, meshHasNormals } from './clayMode';
import { buildGalleryLookSample, LOOK_SAMPLE_TORCHES_LIT } from '../world/gallery';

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

  it('resyncs gallery torch lights and clayDraw state after a clay pass (Task 86)', () => {
    const gallery = buildGalleryLookSample({ seed: 1, initialTorchesLit: LOOK_SAMPLE_TORCHES_LIT });
    const fresh = buildGalleryLookSample({ seed: 1, initialTorchesLit: LOOK_SAMPLE_TORCHES_LIT });
    try {
      gallery.setLitTorches(LOOK_SAMPLE_TORCHES_LIT, 2.0);
      fresh.setLitTorches(LOOK_SAMPLE_TORCHES_LIT, 2.0);

      // Simulate a clay pass zeroing/hiding torch lights while rendering
      for (const l of gallery.lights) {
        l.intensity = 0;
        l.visible = false;
      }

      // Gallery exposes resyncTorches() and restores every torch light to match a fresh build
      expect(typeof (gallery as { resyncTorches?: unknown }).resyncTorches).toBe('function');
      (gallery as { resyncTorches: () => void }).resyncTorches();

      for (let i = 0; i < gallery.lights.length; i++) {
        expect(gallery.lights[i].visible).toBe(fresh.lights[i].visible);
        expect(gallery.lights[i].intensity).toBe(fresh.lights[i].intensity);
      }

      // Engine clay pass marks scene.userData.clayDraw during render and calls resyncTorches() on restore
      const engineSrc = readFileSync(resolve(process.cwd(), 'src/core/engine.ts'), 'utf8');
      expect(engineSrc).toContain('this.scene.userData.clayDraw = true');
      expect(engineSrc).toContain('this.blockout?.galleryUnit?.resyncTorches()');
    } finally {
      gallery.dispose();
      fresh.dispose();
    }
  });
});
