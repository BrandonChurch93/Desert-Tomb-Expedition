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

  it('transitions cleanly through two-tier LOD0 <-> LOD1 <-> LOD2 with hysteresis and restores LOD0 on film', () => {
    const sharedGeom = new THREE.SphereGeometry(0.5, 32, 24);
    const mat = new THREE.MeshBasicMaterial();
    const bay4Root = new THREE.Group();
    bay4Root.add(new THREE.Mesh(sharedGeom, mat));
    const bay6Root = new THREE.Group();
    bay6Root.add(new THREE.Mesh(sharedGeom, mat));

    const ctrl = createRoughKingLodController(
      [
        { id: 'king8', slot: 'left_4', root: bay4Root, centerXZ: [-3.7, -85.9] },
        { id: 'king5_left6', slot: 'left_6', root: bay6Root, centerXZ: [-3.7, -92.9] },
      ],
      {
        cellSizeM: 0.1,
        farSwitchM: 14.2,
        nearSwitchM: 12.8,
        deepCellSizeM: 0.22,
        deepFarSwitchM: 17.8,
        deepNearSwitchM: 16.2,
      },
    );

    // At entry_walk (z = -71.2): Bay 4 (~15.1m) -> LOD1, Bay 6 (~22.0m) -> LOD2
    ctrl.update(new THREE.Vector3(0, -1.85, -71.2), 'rough');
    expect(ctrl.getStats().lod1Kings).toBe(1);
    expect(ctrl.getStats().lod2Kings).toBe(1);

    // Walk forward to z = -76.5: Bay 4 (~10.1m) -> LOD0, Bay 6 (~16.8m, inside LOD2 hysteresis) -> stays LOD2
    ctrl.update(new THREE.Vector3(0, -1.85, -76.5), 'rough');
    expect(ctrl.getStats().lod1Kings).toBe(0);
    expect(ctrl.getStats().lod2Kings).toBe(1);

    // Walk forward to z = -78.0: Bay 6 (~15.3m <= 16.2m) -> upgrades to LOD1
    ctrl.update(new THREE.Vector3(0, -1.85, -78.0), 'rough');
    expect(ctrl.getStats().lod1Kings).toBe(1);
    expect(ctrl.getStats().lod2Kings).toBe(0);

    // Film tier always restores full LOD0
    ctrl.update(new THREE.Vector3(0, -1.85, -71.2), 'film');
    expect(ctrl.getStats().lodKings).toBe(0);

    ctrl.dispose();
    sharedGeom.dispose();
    mat.dispose();
  });
});
