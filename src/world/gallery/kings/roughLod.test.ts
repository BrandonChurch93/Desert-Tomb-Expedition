import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { buildClusteredLodGeometry, createRoughKingLodController } from './roughLod';

describe('roughLod (gallery-local playable king distance LOD)', () => {
  it('reduces triangle count cleanly while preserving normals, uv, and uv1', () => {
    const geom = new THREE.SphereGeometry(0.5, 32, 24);
    geom.setAttribute('uv1', geom.getAttribute('uv').clone());
    const origTris = geom.getIndex()!.count / 3;

    const lod = buildClusteredLodGeometry(geom, 0.14);
    const lodTris = lod.getIndex()!.count / 3;

    expect(lod).not.toBe(geom);
    expect(lodTris).toBeGreaterThan(20);
    expect(lodTris).toBeLessThan(origTris * 0.5);
    expect(lod.getAttribute('normal')).toBeDefined();
    expect(lod.getAttribute('uv')).toBeDefined();
    expect(lod.getAttribute('uv1')).toBeDefined();

    lod.dispose();
    geom.dispose();
  });

  it('switches only distant non-Bay1 kings in rough tier with hysteresis and restores full in film tier', () => {
    const sharedGeom = new THREE.SphereGeometry(0.5, 32, 24);
    const mat = new THREE.MeshBasicMaterial();
    const nearRoot = new THREE.Group();
    nearRoot.add(new THREE.Mesh(sharedGeom, mat));
    const farRoot = new THREE.Group();
    farRoot.add(new THREE.Mesh(sharedGeom, mat));

    const ctrl = createRoughKingLodController(
      [
        { id: 'king7', slot: 'right_1', root: nearRoot, centerXZ: [3.7, -75.4] },
        { id: 'king7_right5', slot: 'right_5', root: farRoot, centerXZ: [3.7, -89.4] },
      ],
      { cellSizeM: 0.14, farSwitchM: 15.5, nearSwitchM: 14.0 },
    );

    // At gallery.look (z = -71.9): right_5 is ~17.9m away -> LOD in rough; right_1 is pinned full
    ctrl.update(new THREE.Vector3(0, -1.85, -71.9), 'rough');
    expect(ctrl.getStats().lodKings).toBe(1);
    expect((nearRoot.children[0] as THREE.Mesh).geometry).toBe(sharedGeom);
    expect((farRoot.children[0] as THREE.Mesh).geometry).not.toBe(sharedGeom);

    // Inside hysteresis band (dist ~14.7m): stays LOD
    ctrl.update(new THREE.Vector3(0, -1.85, -75.1), 'rough');
    expect(ctrl.getStats().lodKings).toBe(1);

    // Closer than nearSwitchM (dist ~13.0m): upgrades to full sculpt
    ctrl.update(new THREE.Vector3(0, -1.85, -77.0), 'rough');
    expect(ctrl.getStats().lodKings).toBe(0);
    expect((farRoot.children[0] as THREE.Mesh).geometry).toBe(sharedGeom);

    // Film tier always restores full geometry even at 30m away
    ctrl.update(new THREE.Vector3(0, -1.85, -60.0), 'rough');
    expect(ctrl.getStats().lodKings).toBe(1);
    ctrl.update(new THREE.Vector3(0, -1.85, -60.0), 'film');
    expect(ctrl.getStats().lodKings).toBe(0);

    ctrl.dispose();
    sharedGeom.dispose();
    mat.dispose();
  });
});
