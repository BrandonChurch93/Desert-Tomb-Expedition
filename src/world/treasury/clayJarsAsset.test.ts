import { describe, expect, it, vi } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import {
  TREASURY_CLAY_JARS_ID,
  TREASURY_CLAY_JARS_PART_ID,
  TREASURY_CLAY_JARS_REPLACES,
  TREASURY_CLAY_JARS_URLS,
} from './clayJarsAsset';
import { isPartStandIn } from '../../parts/register';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeIo(failUrl?: string): {
  io: BlenderAssetIo;
  glbs: string[];
  textures: string[];
  geos: THREE.BufferGeometry[];
  maps: THREE.Texture[];
} {
  const glbs: string[] = [];
  const textures: string[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const maps: THREE.Texture[] = [];
  const io: BlenderAssetIo = {
    async loadGlb(url) {
      glbs.push(url);
      if (url === failUrl) throw new Error(`missing ${url}`);
      const g = new THREE.BoxGeometry(0.5, 0.9, 0.5);
      geos.push(g);
      vi.spyOn(g, 'dispose');
      const root = new THREE.Group();
      root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial()));
      return root;
    },
    async loadTexture(url) {
      textures.push(url);
      if (url === failUrl) throw new Error(`missing ${url}`);
      const t = new THREE.Texture();
      t.name = url;
      maps.push(t);
      vi.spyOn(t, 'dispose');
      return t;
    },
  };
  return { io, glbs, textures, geos, maps };
}

describe('treasury clay jars drop-in', () => {
  it('ships all 4 asset files in public/assets/treasury/', () => {
    for (const url of Object.values(TREASURY_CLAY_JARS_URLS)) {
      const p = resolve(process.cwd(), 'public', url.slice(1));
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(0);
    }
  });

  it('loads GLB + 3 maps, replaces only amphorae & cloths, tags partId, and disposes cleanly', async () => {
    const f = makeIo();
    const u = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    const jars = u.getClayJarsAsset();
    expect(jars).not.toBeNull();
    expect(jars!.id).toBe(TREASURY_CLAY_JARS_ID);
    expect(jars!.drawCalls).toBe(1);
    expect(jars!.triangles).toBeGreaterThan(0);
    expect(jars!.object.userData.partId).toBe(TREASURY_CLAY_JARS_PART_ID);
    expect(jars!.object.userData.standin).toBe(isPartStandIn(TREASURY_CLAY_JARS_PART_ID));
    expect(jars!.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    const filmMat = jars!.material as THREE.MeshStandardMaterial;
    expect(filmMat.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(filmMat.normalMap!.colorSpace).toBe(THREE.NoColorSpace);
    expect(filmMat.aoMap).toBe(filmMat.roughnessMap);
    expect(filmMat.map!.flipY).toBe(false);

    // Rule 56 / Order 483: code stand-ins are not built in the runtime blender-asset path
    for (const name of TREASURY_CLAY_JARS_REPLACES) {
      expect(u.group.getObjectByName(name)).toBeUndefined();
    }
    expect(u.group.getObjectByName('treasury_amphora_dust_drifts')!.visible).toBe(true);

    u.dispose();
    u.dispose();
    for (const m of f.maps) expect(m.dispose).toHaveBeenCalledTimes(1);
  });

  it('fails cleanly when a jar map fails to load without leaving hidden code duplicates', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const f = makeIo(TREASURY_CLAY_JARS_URLS.orm);
    const u = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    expect(u.getClayJarsAsset()).toBeNull();
    for (const name of TREASURY_CLAY_JARS_REPLACES) {
      expect(u.group.getObjectByName(name)).toBeUndefined();
    }
    u.dispose();
    warn.mockRestore();
  });

  it('uses MeshLambertMaterial with albedo at rough tier while keeping film tier PBR', async () => {
    const f = makeIo();
    const u = buildTreasuryUnit({ seed: 404, tier: 'rough', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    const jars = u.getClayJarsAsset();
    expect(jars).not.toBeNull();
    expect(jars!.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    expect(jars!.material.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(jars!.material.map!.flipY).toBe(false);

    u.dispose();
    for (const m of f.maps) expect(m.dispose).toHaveBeenCalledTimes(1);
  });
});
