import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../../parts/register';
import { BlockoutScene } from '../../../scenes/blockoutCore';
import {
  BURIAL_FAR_DOORWAY_BLOCKER_URLS,
  applyBuiltBurialFarDoorwayBlocker,
  createBuiltBurialFarDoorwayBlockerMaterial,
  loadBurialFarDoorwayBlockerAsset,
  type LoadedBurialFarDoorwayBlockerAsset,
} from './farDoorwayBlockerAsset';

const REPO_ROOT = resolve(import.meta.dirname, '../../../../');

describe('burial.far-doorway-blocker built asset (Ruling 538mu)', () => {
  it('ships deterministic GLB and WebP matching parts/PARTS.json', () => {
    const partsRaw = JSON.parse(readFileSync(resolve(REPO_ROOT, 'parts/PARTS.json'), 'utf8')) as {
      units: Record<
        string,
        {
          parts: Array<{
            id: string;
            state: string;
            files?: Array<{ path: string; sha256: string; bytes: number }>;
          }>;
        }
      >;
    };
    const row = partsRaw.units.burial.parts.find((p) => p.id === 'burial.far-doorway-blocker');
    expect(row).toBeDefined();
    expect(row?.state).toBe('built');
    expect(row?.files?.length).toBe(2);

    for (const file of row!.files!) {
      const buf = readFileSync(resolve(REPO_ROOT, file.path));
      expect(buf.byteLength).toBe(file.bytes);
      const digest = createHash('sha256').update(buf).digest('hex');
      expect(digest).toBe(file.sha256);
    }

    expect(BURIAL_FAR_DOORWAY_BLOCKER_URLS.glb).toBe('/assets/burial/chamber/burial_far_doorway_blocker.glb');
    expect(BURIAL_FAR_DOORWAY_BLOCKER_URLS.map).toBe('/assets/burial/chamber/burial_far_doorway_blocker.webp');
  });

  it('returns null safely in Node without window', async () => {
    await expect(loadBurialFarDoorwayBlockerAsset()).resolves.toBeNull();
  });

  it('replaces the stand-in geometry and material so isDrawnAsStandIn is false while preserving unlit opaque invariants', () => {
    const scene = new BlockoutScene(1);
    const blocker = scene.farDoorwayBlocker;
    expect(blocker.name).toBe('burial_far_doorway_blocker');
    expect(resolveObjectPartId(blocker)).toBe('burial.far-doorway-blocker');
    expect(blocker.visible).toBe(false);

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-0.8, 1.3, 0, 0.8, 1.3, 0, -0.8, -1.3, 0, 0.8, -1.3, 0], 3),
    );
    geom.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geom.setIndex([0, 2, 1, 2, 3, 1]);

    const tex = new THREE.Texture({
      width: 64,
      height: 64,
      src: BURIAL_FAR_DOORWAY_BLOCKER_URLS.map,
    } as unknown as HTMLImageElement);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    const mat = createBuiltBurialFarDoorwayBlockerMaterial(tex);

    const loaded: LoadedBurialFarDoorwayBlockerAsset = {
      geometry: geom,
      map: tex,
      material: mat,
      dispose: () => {
        geom.dispose();
        mat.dispose();
        tex.dispose();
      },
    };

    applyBuiltBurialFarDoorwayBlocker(blocker, loaded);

    expect(blocker.geometry).toBe(geom);
    expect(blocker.geometry.type).toBe('BufferGeometry');
    expect(blocker.material).toBe(mat);
    expect(mat.fog).toBe(false);
    expect(mat.toneMapped).toBe(false);
    expect(mat.side).toBe(THREE.FrontSide);
    expect(blocker.visible).toBe(false);
    expect(isDrawnAsStandIn(blocker, 'burial.far-doorway-blocker')).toBe(false);

    loaded.dispose();
    scene.dispose();
  });
});
