// Focused unit tests for 360° Desert Valley Horizon & Distant Stratified Mesas (`desert_horizon.glb`).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { isPartStandIn } from '../../parts/register';
import {
  EXTERIOR_ATMOSPHERE_SPEC,
  EXTERIOR_HORIZON_BASE_URL,
  EXTERIOR_HORIZON_SPEC,
  applyExteriorAtmosphere,
  applyExteriorHorizonAsset,
  mountExteriorHorizonInBrowser,
  type ExteriorHorizonManifest,
  type LoadedExteriorHorizonAsset,
} from './horizonLoader';

const PUBLIC_EXTERIOR_DIR = resolve(process.cwd(), 'public/assets/exterior');

describe('src/world/exterior/horizonLoader.ts — 360° Desert Valley Horizon GLB & atmosphere', () => {
  it('verifies manifest.json, desert_horizon.glb, and 2048px PBR maps with zero emissive and within budgets', () => {
    expect(EXTERIOR_HORIZON_BASE_URL).toBe('/assets/exterior');

    const manifestPath = resolve(PUBLIC_EXTERIOR_DIR, 'manifest.json');
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as ExteriorHorizonManifest;
    expect(manifest.unit).toBe('exterior');
    expect(manifest.builtBy).toBe('blender');
    expect(manifest.asset.id).toBe(EXTERIOR_HORIZON_SPEC.id);
    expect(manifest.asset.metrics.emissive).toBe(false);
    expect(manifest.asset.metrics.drawCalls).toBe(1);
    expect(manifest.asset.metrics.triangles).toBeGreaterThan(2_000);
    expect(manifest.asset.metrics.triangles).toBeLessThanOrEqual(EXTERIOR_HORIZON_SPEC.maxTriangles);
    expect(manifest.asset.metrics.resolution).toBeGreaterThanOrEqual(EXTERIOR_HORIZON_SPEC.minMapResolution);
    expect(manifest.totals.emissive).toBe(false);
    expect(manifest.totals.drawCalls).toBe(1);

    for (const rel of [
      EXTERIOR_HORIZON_SPEC.glb,
      EXTERIOR_HORIZON_SPEC.albedo,
      EXTERIOR_HORIZON_SPEC.normal,
      EXTERIOR_HORIZON_SPEC.orm,
    ]) {
      const full = resolve(PUBLIC_EXTERIOR_DIR, rel);
      expect(existsSync(full), `Missing exterior horizon file: ${full}`).toBe(true);
      expect(statSync(full).size, `Empty exterior horizon file: ${full}`).toBeGreaterThan(0);
    }
  });

  it('mounts exterior_desert_horizon cleanly, applies warm desert atmosphere, and safely no-ops in headless Node', async () => {
    const parent = new THREE.Group();
    const noop = await mountExteriorHorizonInBrowser(parent);
    expect(noop).toBeNull();

    const geometry = new THREE.RingGeometry(68, 154, 16);
    const material = new THREE.MeshStandardMaterial({
      color: 0xd9a362,
      emissive: new THREE.Color(0x000000),
      emissiveIntensity: 0,
    });
    const fakeAsset: LoadedExteriorHorizonAsset = {
      geometry,
      material,
      dispose: () => {
        geometry.dispose();
        material.dispose();
      },
    };

    try {
      const mesh = applyExteriorHorizonAsset(parent, fakeAsset);
      expect(mesh.name).toBe('exterior_desert_horizon');
      expect(mesh.userData.blenderAsset).toBe(true);
      expect(mesh.userData.isStandIn).toBe(isPartStandIn('exterior.desert-horizon'));
      expect((mesh.material as THREE.MeshStandardMaterial).emissiveIntensity).toBe(0);

      const scene = new THREE.Scene();
      applyExteriorAtmosphere(scene);
      expect(scene.fog).toBeInstanceOf(THREE.Fog);
      expect((scene.fog as THREE.Fog).near).toBe(EXTERIOR_ATMOSPHERE_SPEC.fogNearM);
      expect((scene.fog as THREE.Fog).far).toBe(EXTERIOR_ATMOSPHERE_SPEC.fogFarM);
    } finally {
      fakeAsset.dispose();
    }
  });
});
