import { describe, expect, it } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { BURIAL_HAZE_LEVELS, createBurialTrenchFire } from './fire';
import { BURIAL_CHAMBER_HAZE_URLS, type LoadedBurialChamberHazeAsset } from './chamberHazeAsset';

describe('burial.chamber-haze built asset', () => {
  it('ships non-empty GLB and WebP files under public/assets/burial/chamber/', () => {
    for (const url of Object.values(BURIAL_CHAMBER_HAZE_URLS)) {
      const fullPath = join(process.cwd(), 'public', url.replace(/^\//, ''));
      expect(existsSync(fullPath)).toBe(true);
      expect(statSync(fullPath).size).toBeGreaterThan(200);
    }
  });

  it('uses built GLB geometry + MeshBasicMaterial when chamberHazeAsset is provided', () => {
    const geom = new THREE.PlaneGeometry(5.2, 5.8, 4, 4);
    geom.rotateX(Math.PI / 2);
    const tex = new THREE.DataTexture(new Uint8Array([41, 36, 33, 36]), 1, 1, THREE.RGBAFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.needsUpdate = true;

    let disposed = false;
    const asset: LoadedBurialChamberHazeAsset = {
      geometry: geom,
      map: tex,
      dispose() {
        disposed = true;
        geom.dispose();
        tex.dispose();
      },
    };

    const rig = createBurialTrenchFire(1922, null, asset);
    const hazeMeshes = rig.group.children.filter((c) => c.name === 'burial_chamber_haze') as THREE.Mesh[];
    expect(hazeMeshes).toHaveLength(BURIAL_HAZE_LEVELS.length);
    for (const h of hazeMeshes) {
      expect(h.geometry).toBe(geom);
      expect(h.material).toBeInstanceOf(THREE.MeshBasicMaterial);
      expect((h.material as THREE.MeshBasicMaterial).map).toBe(tex);
      expect(h.userData.partId).toBe('burial.chamber-haze');
      expect(h.userData.isStandIn).toBe(false);
    }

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
