import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import {
  TREASURY_BRONZE_ARTIFACTS_GLB,
  TREASURY_BRONZE_ARTIFACTS_ALBEDO,
  TREASURY_BRONZE_ARTIFACTS_NORMAL,
  TREASURY_BRONZE_ARTIFACTS_ORM,
  TREASURY_BRONZE_ARTIFACTS_PART_ID,
} from './bronzeArtifactsAsset';

function makeBronzeFixture(opts: { failBronze?: boolean } = {}) {
  const glbUrls: string[] = [];
  const texUrls: string[] = [];
  const textures: THREE.Texture[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const io: BlenderAssetIo = {
    loadGlb: async (url) => {
      glbUrls.push(url);
      if (opts.failBronze && url === TREASURY_BRONZE_ARTIFACTS_GLB) {
        throw new Error('simulated bronze load failure');
      }
      if (url === TREASURY_BRONZE_ARTIFACTS_GLB) {
        const g = new THREE.BoxGeometry(0.4, 0.4, 0.4);
        geometries.push(g);
        vi.spyOn(g, 'dispose');
        const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
        m.name = 'treasury_bronze_artifacts';
        return m;
      }
      throw new Error(`not mocked: ${url}`);
    },
    loadTexture: async (url) => {
      texUrls.push(url);
      if (url.startsWith('/assets/treasury/bronze_artifacts_')) {
        const tex = new THREE.Texture();
        tex.name = url;
        textures.push(tex);
        vi.spyOn(tex, 'dispose');
        return tex;
      }
      throw new Error(`not mocked: ${url}`);
    },
  };

  return { io, glbUrls, texUrls, textures, geometries };
}

describe('treasury bronze artifacts Blender asset', () => {
  it('replaces code-built treasury_bronze_artifacts with the Blender PBR mesh and disposes cleanly', async () => {
    const { io, glbUrls, texUrls, textures, geometries } = makeBronzeFixture();
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });

    await unit.blenderReady;

    expect(glbUrls).toContain(TREASURY_BRONZE_ARTIFACTS_GLB);
    expect(texUrls).toContain(TREASURY_BRONZE_ARTIFACTS_ALBEDO);
    expect(texUrls).toContain(TREASURY_BRONZE_ARTIFACTS_NORMAL);
    expect(texUrls).toContain(TREASURY_BRONZE_ARTIFACTS_ORM);

    const loaded = unit.getBronzeArtifactsAsset();
    expect(loaded).not.toBeNull();
    expect(loaded!.drawCalls).toBe(1);
    expect(loaded!.triangles).toBeGreaterThan(0);
    expect(loaded!.mesh.userData.partId).toBe(TREASURY_BRONZE_ARTIFACTS_PART_ID);
    expect(loaded!.material.map?.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(loaded!.material.normalMap?.colorSpace).toBe(THREE.NoColorSpace);
    expect(loaded!.material.aoMap).toBe(loaded!.material.roughnessMap);

    // Exactly one treasury_bronze_artifacts in the scene graph (no hidden duplicate)
    let count = 0;
    unit.group.traverse((o) => {
      if (o.name === 'treasury_bronze_artifacts') count++;
    });
    expect(count).toBe(1);
    expect(unit.group.getObjectByName('treasury_bronze_artifacts')).toBe(loaded!.mesh);

    unit.dispose();
    unit.dispose();
    for (const t of textures) expect(t.dispose).toHaveBeenCalledTimes(1);
    for (const g of geometries) expect(g.dispose).toHaveBeenCalledTimes(1);
  });

  it('keeps the fallback mesh when bronze_artifacts fails to load', async () => {
    const { io } = makeBronzeFixture({ failBronze: true });
    const unit = buildTreasuryUnit({ tier: 'rough', blenderAssets: io });
    await unit.blenderReady;
    expect(unit.getBronzeArtifactsAsset()).toBeNull();
    expect(unit.group.getObjectByName('treasury_bronze_artifacts')).toBeDefined();
    unit.dispose();
  });
});
