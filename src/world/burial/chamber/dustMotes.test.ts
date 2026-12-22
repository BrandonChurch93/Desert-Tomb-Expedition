import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../../parts/register';
import { buildBurialUnit } from '../index';
import {
  BURIAL_DUST_MOTES_URLS,
  applyBuiltBurialDustMotes,
  createBuiltBurialDustMoteMaterial,
  loadBurialDustMotesAsset,
  type LoadedBurialDustMotesAsset,
} from './dustMotesAsset';

const REPO_ROOT = resolve(import.meta.dirname, '../../../../');

describe('burial.dust-motes built asset', () => {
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
    const row = partsRaw.units.burial.parts.find((p) => p.id === 'burial.dust-motes');
    expect(row).toBeDefined();
    expect(row?.state).toBe('built');
    expect(row?.files?.length).toBe(2);

    for (const file of row!.files!) {
      const buf = readFileSync(resolve(REPO_ROOT, file.path));
      expect(buf.byteLength).toBe(file.bytes);
      const digest = createHash('sha256').update(buf).digest('hex');
      expect(digest).toBe(file.sha256);
    }

    expect(BURIAL_DUST_MOTES_URLS.glb).toBe('/assets/burial/chamber/burial_dust_motes.glb');
    expect(BURIAL_DUST_MOTES_URLS.map).toBe('/assets/burial/chamber/burial_dust_motes.webp');
  });

  it('returns null safely in Node without window', async () => {
    await expect(loadBurialDustMotesAsset()).resolves.toBeNull();
  });

  it('replaces the stand-in geometry and material so isDrawnAsStandIn is false while preserving look invariants', () => {
    const unit = buildBurialUnit({ tier: 'film' });
    const motes = unit.group.getObjectByName('burial_dust_motes') as THREE.InstancedMesh | undefined;
    expect(motes).toBeInstanceOf(THREE.InstancedMesh);
    expect(resolveObjectPartId(motes!)).toBe('burial.dust-motes');

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-2.4, 2.4, 0, 2.4, 2.4, 0, -2.4, -2.4, 0, 2.4, -2.4, 0], 3),
    );
    geom.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
    geom.setIndex([0, 2, 1, 2, 3, 1]);

    const tex = new THREE.Texture({ width: 64, height: 64, src: BURIAL_DUST_MOTES_URLS.map } as unknown as HTMLImageElement);
    tex.colorSpace = THREE.NoColorSpace;
    tex.flipY = false;
    const mat = createBuiltBurialDustMoteMaterial(tex);

    const loaded: LoadedBurialDustMotesAsset = {
      geometry: geom,
      map: tex,
      material: mat,
      dispose: () => {
        geom.dispose();
        mat.dispose();
        tex.dispose();
      },
    };

    applyBuiltBurialDustMotes(motes!, loaded);

    expect(motes!.geometry).toBe(geom);
    expect(motes!.geometry.type).toBe('BufferGeometry');
    expect(motes!.material).toBe(mat);
    expect(mat.opacity).toBeCloseTo(0.24, 5);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.userData.softMote).toBe(true);
    expect(motes!.renderOrder).toBe(6);
    expect(isDrawnAsStandIn(motes!, 'burial.dust-motes')).toBe(false);

    loaded.dispose();
    unit.dispose();
  });
});
