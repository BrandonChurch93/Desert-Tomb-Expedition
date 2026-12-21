import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, resolveObjectPartId } from '../../../parts/register';
import { buildBurialUnit } from '../index';
import {
  BURIAL_SAND_VENTS_URLS,
  applyBuiltBurialSandVents,
  createBuiltBurialSandVentsMaterial,
  loadBurialSandVentsAsset,
  type LoadedBurialSandVentsAsset,
} from './sandVentsAsset';

const REPO_ROOT = resolve(import.meta.dirname, '../../../../');

describe('burial.sand-vents-trickle built asset', () => {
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
    const row = partsRaw.units.burial.parts.find((p) => p.id === 'burial.sand-vents-trickle');
    expect(row).toBeDefined();
    expect(row?.state).toBe('built');
    expect(row?.files?.length).toBe(2);

    for (const file of row!.files!) {
      const buf = readFileSync(resolve(REPO_ROOT, file.path));
      expect(buf.byteLength).toBe(file.bytes);
      const digest = createHash('sha256').update(buf).digest('hex');
      expect(digest).toBe(file.sha256);
    }

    expect(BURIAL_SAND_VENTS_URLS.glb).toBe('/assets/burial/chamber/burial_sand_vents_trickle.glb');
    expect(BURIAL_SAND_VENTS_URLS.map).toBe('/assets/burial/chamber/burial_sand_vents_trickle.webp');
  });

  it('returns null safely in Node without window', async () => {
    await expect(loadBurialSandVentsAsset()).resolves.toBeNull();
  });

  it('replaces the stand-in geometry and material so isDrawnAsStandIn is false while preserving look invariants', () => {
    const unit = buildBurialUnit({ tier: 'film' });
    const trickle = unit.group.getObjectByName('burial_sand_vents_trickle') as THREE.Mesh | undefined;
    expect(trickle).toBeInstanceOf(THREE.Mesh);
    expect(resolveObjectPartId(trickle!)).toBe('burial.sand-vents-trickle');

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-3, -3.32, -106.1, -2.94, -3.32, -106.1, -3, -0.52, -106.1], 3),
    );
    geom.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
    geom.setIndex([0, 1, 2]);

    const tex = new THREE.Texture({
      width: 128,
      height: 256,
      src: BURIAL_SAND_VENTS_URLS.map,
    } as unknown as HTMLImageElement);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    const mat = createBuiltBurialSandVentsMaterial(tex);

    const loaded: LoadedBurialSandVentsAsset = {
      geometry: geom,
      map: tex,
      material: mat,
      dispose: () => {
        geom.dispose();
        mat.dispose();
        tex.dispose();
      },
    };

    applyBuiltBurialSandVents(trickle!, loaded);

    expect(trickle!.geometry).toBe(geom);
    expect(trickle!.geometry.type).toBe('BufferGeometry');
    expect(trickle!.material).toBe(mat);
    expect(mat.opacity).toBeCloseTo(0.22, 5);
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.roughness).toBeCloseTo(0.96, 5);
    expect(trickle!.renderOrder).toBe(4);
    expect(isDrawnAsStandIn(trickle!, 'burial.sand-vents-trickle')).toBe(false);

    loaded.dispose();
    unit.dispose();
  });
});
