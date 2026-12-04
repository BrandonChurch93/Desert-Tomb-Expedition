// Focused unit tests for Area 9 Escape Sequence & Tomb Collapse Blender hero assets & loader.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  ESCAPE_HERO_BASE_URL,
  ESCAPE_HERO_SPECS,
  applyEscapeHeroAsset,
  stripStretchedTriangles,
  upgradeEscapeUnitInBrowser,
  type EscapeHeroManifest,
  type LoadedEscapeHeroAsset,
} from './heroLoader';
import { buildEscapeUnit, ESCAPE_BUDGET } from './index';

const PUBLIC_ESCAPE_DIR = resolve(process.cwd(), 'public/assets/escape');

describe('src/world/escape/heroLoader.ts — Escape Sequence Blender hero GLBs & manifest', () => {
  it('verifies manifest.json and all 7 on-disk GLBs + 1024px PBR maps with zero emissive and within budgets', () => {
    expect(ESCAPE_HERO_BASE_URL).toBe('/assets/escape');
    expect(ESCAPE_HERO_SPECS.map((s) => s.id)).toEqual([
      'fractured_lintels',
      'falling_blocks',
      'broken_pillar_drums',
      'doorway_masonry',
      'sand_mounds',
      'doorway_frame',
      'toppling_column',
    ]);

    const manifestPath = resolve(PUBLIC_ESCAPE_DIR, 'manifest.json');
    expect(existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as EscapeHeroManifest;
    expect(manifest.unit).toBe('escape');
    expect(manifest.areaId).toBe('9');
    expect(manifest.builtBy).toBe('blender');
    expect(manifest.totals.assets).toBe(7);
    expect(manifest.totals.emissive).toBe(false);
    expect(manifest.totals.triangles).toBeGreaterThan(2_000);
    expect(manifest.totals.triangles).toBeLessThanOrEqual(ESCAPE_BUDGET.maxTriangles);
    expect(manifest.totals.drawCalls).toBeLessThanOrEqual(ESCAPE_BUDGET.maxDrawCalls);
    expect(manifest.totals.textureMb).toBeLessThanOrEqual(ESCAPE_BUDGET.maxTextureMb);

    for (const spec of ESCAPE_HERO_SPECS) {
      const entry = manifest.assets.find((a) => a.id === spec.id);
      expect(entry, `Missing manifest entry for ${spec.id}`).toBeDefined();
      expect(entry!.metrics.emissive).toBe(false);
      expect(entry!.metrics.drawCalls).toBe(1);
      expect(entry!.maps.resolution).toBeGreaterThanOrEqual(1024);

      for (const rel of [spec.glb, spec.albedo, spec.normal, spec.orm]) {
        const full = resolve(PUBLIC_ESCAPE_DIR, rel);
        expect(existsSync(full), `Missing escape hero file: ${full}`).toBe(true);
        expect(statSync(full).size, `Empty escape hero file: ${full}`).toBeGreaterThan(0);
      }
    }
  });

  it('upgrades target meshes while preserving setEscapeProgress(0..1) animation and headless Node safety', async () => {
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough' });
    try {
      // Headless Node no-op
      const autoLoaded = await unit.escapeReady;
      expect(autoLoaded).toEqual([]);

      const brokenLintelsMesh = unit.group.getObjectByName('escape_broken_lintels') as THREE.Mesh;
      const ceilingChunksMesh = unit.group.getObjectByName('escape_falling_ceiling_chunks') as THREE.InstancedMesh;
      const rubbleBlocksMesh = unit.group.getObjectByName('escape_falling_rubble_blocks') as THREE.InstancedMesh;
      const sandConesMesh = unit.group.getObjectByName('escape_sand_cones') as THREE.Mesh;
      const fallingKingMesh = unit.group.getObjectByName('escape_falling_king') as THREE.Mesh;
      const fallenKingMesh = unit.group.getObjectByName('escape_fallen_king') as THREE.Mesh;

      const targets = {
        group: unit.group,
        brokenLintelsMesh,
        ceilingChunksMesh,
        rubbleBlocksMesh,
        doorwayHeapMesh: unit.doorwayHeapMesh,
        sandConesMesh,
        fallingKingMesh,
        fallenKingMesh,
      };

      const fakeAssets: LoadedEscapeHeroAsset[] = [];
      for (const spec of ESCAPE_HERO_SPECS) {
        const geometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
        const material = new THREE.MeshStandardMaterial({ color: 0xccbbaa });
        const asset: LoadedEscapeHeroAsset = {
          spec,
          geometry,
          material,
          dispose: () => {
            geometry.dispose();
            material.dispose();
          },
        };
        fakeAssets.push(asset);
        applyEscapeHeroAsset(targets, asset);
      }

      // Verify added hero meshes mounted and setEscapeProgress(0..1) still animates smoothly
      expect(unit.group.getObjectByName('escape_hero_broken_pillar_drums')).toBeDefined();
      expect(unit.group.getObjectByName('escape_hero_doorway_frame')).toBeDefined();

      unit.setEscapeProgress(0.2);
      const yLow = unit.doorwayHeapMesh.position.y;
      unit.setEscapeProgress(0.95);
      const yHigh = unit.doorwayHeapMesh.position.y;
      expect(yHigh).toBeGreaterThan(yLow);

      for (const a of fakeAssets) a.dispose();
      const noop = await upgradeEscapeUnitInBrowser(targets);
      expect(noop).toEqual([]);
    } finally {
      unit.dispose();
    }
  });

  it('loads every escape hero GLB with 0 stretched triangles (>12 m)', () => {
    for (const spec of ESCAPE_HERO_SPECS) {
      const full = resolve(PUBLIC_ESCAPE_DIR, spec.glb);
      const buf = readFileSync(full);
      const jLen = buf.readUInt32LE(12);
      const gltf = JSON.parse(buf.subarray(20, 20 + jLen).toString('utf8'));
      const bin = buf.subarray(20 + jLen + 8);
      for (const mesh of gltf.meshes ?? []) {
        for (const prim of mesh.primitives ?? []) {
          const posAcc = gltf.accessors[prim.attributes.POSITION];
          const posBv = gltf.bufferViews[posAcc.bufferView];
          const posOff = (posBv.byteOffset || 0) + (posAcc.byteOffset || 0);
          const posArr = new Float32Array(posAcc.count * 3);
          for (let i = 0; i < posAcc.count * 3; i++) {
            posArr[i] = bin.readFloatLE(posOff + i * 4);
          }
          const geom = new THREE.BufferGeometry();
          geom.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
          if (prim.indices !== undefined) {
            const idxAcc = gltf.accessors[prim.indices];
            const idxBv = gltf.bufferViews[idxAcc.bufferView];
            const idxOff = (idxBv.byteOffset || 0) + (idxAcc.byteOffset || 0);
            const idxArr = new Uint32Array(idxAcc.count);
            for (let i = 0; i < idxAcc.count; i++) {
              idxArr[i] = idxAcc.componentType === 5125
                ? bin.readUInt32LE(idxOff + i * 4)
                : bin.readUInt16LE(idxOff + i * 2);
            }
            geom.setIndex(new THREE.BufferAttribute(idxArr, 1));
          }
          const stripped = stripStretchedTriangles(geom, 12);
          geom.dispose();
          expect(stripped, `${spec.glb} (${mesh.name}) must have 0 stretched triangles`).toBe(0);
        }
      }
    }
  });
});
