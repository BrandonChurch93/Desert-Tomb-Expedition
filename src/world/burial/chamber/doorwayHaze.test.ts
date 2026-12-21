import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { createBurialTrenchFire } from './fire';
import { BURIAL_DOORWAY_HAZE_URLS, type LoadedBurialDoorwayHazeAsset } from './doorwayHazeAsset';

describe('burial.doorway-haze built asset', () => {
  it('ships non-empty GLB and WebP files under public/assets/burial/chamber/', () => {
    for (const url of Object.values(BURIAL_DOORWAY_HAZE_URLS)) {
      const fullPath = join(process.cwd(), 'public', url.replace(/^\//, ''));
      expect(existsSync(fullPath)).toBe(true);
      expect(statSync(fullPath).size).toBeGreaterThan(200);
    }
  });

  it('uses built GLB geometry + MeshBasicMaterial when doorwayHazeAsset is provided', () => {
    const geom = new THREE.PlaneGeometry(2.16, 2.54);
    const tex = new THREE.DataTexture(new Uint8Array([82, 43, 17, 48]), 1, 1, THREE.RGBAFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;

    let disposed = false;
    const asset: LoadedBurialDoorwayHazeAsset = {
      geometry: geom,
      map: tex,
      dispose() {
        disposed = true;
        geom.dispose();
        tex.dispose();
      },
    };

    const rig = createBurialTrenchFire(1922, null, null, asset);
    const mesh = rig.group.children.find((c) => c.name === 'burial_chamber_doorway_haze') as THREE.Mesh;
    expect(mesh).toBeDefined();
    expect(mesh.geometry).toBe(geom);
    expect(mesh.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect((mesh.material as THREE.MeshBasicMaterial).map).toBe(tex);
    expect(mesh.userData.partId).toBe('burial.doorway-haze');
    expect(mesh.userData.isStandIn).toBe(false);

    rig.setLit(false);
    expect(rig.group.scale.x).toBe(0);
    rig.setLit(true, 1.0);
    rig.update(1.5);
    expect(rig.group.scale.x).toBe(1);
    rig.dispose();
    asset.dispose();
    expect(disposed).toBe(true);
  });
});
