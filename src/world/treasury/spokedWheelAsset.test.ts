import { describe, expect, it, vi } from 'vitest';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import {
  TREASURY_SPOKED_WHEEL_ID,
  TREASURY_SPOKED_WHEEL_PART_ID,
  TREASURY_SPOKED_WHEEL_URLS,
} from './spokedWheelAsset';
import { isPartStandIn } from '../../parts/register';
import { buildTreasuryUnit } from './index';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeIo(failUrl?: string): {
  io: BlenderAssetIo;
  maps: THREE.Texture[];
} {
  const maps: THREE.Texture[] = [];
  const io: BlenderAssetIo = {
    async loadGlb(url) {
      if (url === failUrl) throw new Error(`missing ${url}`);
      const g = new THREE.BoxGeometry(1, 1, 0.1);
      const root = new THREE.Group();
      root.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial()));
      return root;
    },
    async loadTexture(url) {
      if (url === failUrl) throw new Error(`missing ${url}`);
      const t = new THREE.Texture();
      t.name = url;
      maps.push(t);
      vi.spyOn(t, 'dispose');
      return t;
    },
  };
  return { io, maps };
}

describe('treasury spoked wheel drop-in', () => {
  it('ships all 4 asset files in public/assets/treasury/', () => {
    for (const url of Object.values(TREASURY_SPOKED_WHEEL_URLS)) {
      const p = resolve(process.cwd(), 'public', url.slice(1));
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(0);
    }
  });

  it('loads GLB + 3 maps, strips code wheel triangles from bronze artifacts, tags partId, and restores on dispose', async () => {
    const f = makeIo();
    const u = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    const wheel = u.getSpokedWheelAsset();
    expect(wheel).not.toBeNull();
    expect(wheel!.id).toBe(TREASURY_SPOKED_WHEEL_ID);
    expect(wheel!.drawCalls).toBe(1);
    expect(wheel!.strippedTriangles).toBeGreaterThan(50);
    expect(wheel!.object.userData.partId).toBe(TREASURY_SPOKED_WHEEL_PART_ID);
    expect(wheel!.object.userData.standin).toBe(isPartStandIn(TREASURY_SPOKED_WHEEL_PART_ID));

    const bronze = u.group.getObjectByName('treasury_bronze_artifacts') as THREE.Mesh;
    const strippedCount = bronze.geometry.getIndex()!.count;

    u.dispose();
    u.dispose();
    const restoredCount = bronze.geometry.getIndex()?.count ?? bronze.geometry.getAttribute('position').count;
    expect(restoredCount).toBeGreaterThan(strippedCount);
    for (const m of f.maps) expect(m.dispose).toHaveBeenCalledTimes(1);
  });

  it('falls back safely when a wheel map fails to load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const f = makeIo(TREASURY_SPOKED_WHEEL_URLS.normal);
    const u = buildTreasuryUnit({ seed: 404, tier: 'film', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    expect(u.getSpokedWheelAsset()).toBeNull();
    u.dispose();
    warn.mockRestore();
  });
});
