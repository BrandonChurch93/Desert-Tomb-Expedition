import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isDrawnAsStandIn, isPartStandIn, resolveObjectPartId } from '../../../parts/register';
import { createBurialTrenchFire } from './fire';
import {
  BURIAL_SMOKE_VEIL_GLB_URL,
  BURIAL_SMOKE_VEIL_MAP_URL,
  type LoadedBurialSmokeVeilAsset,
} from './smokeVeilAsset';

const ROOT = resolve(import.meta.dirname, '../../../..');

describe('burial chamber smoke veil built asset', () => {
  it('ships valid deterministic burial_smoke_veil.glb and WebP map matching parts/PARTS.json', () => {
    const glbPath = resolve(ROOT, 'public/assets/burial/chamber/burial_smoke_veil.glb');
    const mapPath = resolve(ROOT, 'public/assets/burial/chamber/burial_smoke_veil.webp');

    const glbBytes = readFileSync(glbPath);
    expect(glbBytes.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
    expect(glbBytes.readUInt32LE(4)).toBe(2);

    const jsonLen = glbBytes.readUInt32LE(12);
    const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLen).toString('utf8'));
    expect(gltf.meshes[0].name).toBe('burial_chamber_smoke_veil');

    const mapBytes = readFileSync(mapPath);
    expect(mapBytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(mapBytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
    expect(glbBytes.length + mapBytes.length).toBeLessThanOrEqual(50_000);

    expect(BURIAL_SMOKE_VEIL_GLB_URL).toBe('/assets/burial/chamber/burial_smoke_veil.glb');
    expect(BURIAL_SMOKE_VEIL_MAP_URL).toBe('/assets/burial/chamber/burial_smoke_veil.webp');

    const partsDoc = JSON.parse(readFileSync(resolve(ROOT, 'parts/PARTS.json'), 'utf8'));
    const row = partsDoc.units.burial.parts.find(
      (p: { id: string }) => p.id === 'burial.chamber-smoke-veil',
    );
    expect(row).toBeDefined();
    expect(row.state).toBe('built');
    const byPath = new Map<string, { sha256: string; bytes: number }>(
      row.files.map((f: { path: string; sha256: string; bytes: number }) => [f.path, f]),
    );
    for (const [rel, buf] of [
      ['public/assets/burial/chamber/burial_smoke_veil.glb', glbBytes],
      ['public/assets/burial/chamber/burial_smoke_veil.webp', mapBytes],
    ] as const) {
      const entry = byPath.get(rel);
      expect(entry).toBeDefined();
      expect(entry!.bytes).toBe(buf.length);
      expect(entry!.sha256).toBe(createHash('sha256').update(buf).digest('hex'));
    }
  });

  it('draws no stand-in smoke veil without a made asset, and marks the made mesh as built under Rule 56', () => {
    const noAssetRig = createBurialTrenchFire(1922, null);
    try {
      expect(noAssetRig.group.getObjectByName('burial_chamber_smoke_veil')).toBeUndefined();
    } finally {
      noAssetRig.dispose();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [-3.0, 1.425, 0, 3.0, 1.425, 0, -3.0, -1.425, 0, 3.0, -1.425, 0],
        3,
      ),
    );
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
    geometry.setIndex([0, 2, 1, 2, 3, 1]);

    const fakeImg = { width: 512, height: 256, src: BURIAL_SMOKE_VEIL_MAP_URL };
    const map = new THREE.Texture(fakeImg as unknown as HTMLImageElement);
    const asset: LoadedBurialSmokeVeilAsset = {
      geometry,
      map,
      dispose: () => {
        geometry.dispose();
        map.dispose();
      },
    };

    const builtRig = createBurialTrenchFire(1922, asset);
    try {
      const mesh = builtRig.group.getObjectByName('burial_chamber_smoke_veil') as THREE.Mesh;
      expect(mesh).toBeDefined();
      const partId = resolveObjectPartId(mesh);
      expect(partId).toBe('burial.chamber-smoke-veil');
      expect(isPartStandIn(partId)).toBe(false);
      expect(isDrawnAsStandIn(mesh, partId)).toBe(false);

      const standInPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(6.0, 2.85),
        new THREE.MeshBasicMaterial(),
      );
      standInPlane.name = 'burial_chamber_smoke_veil';
      expect(isDrawnAsStandIn(standInPlane, partId)).toBe(true);
      standInPlane.geometry.dispose();
      standInPlane.material.dispose();
    } finally {
      builtRig.dispose();
    }
  });
});
