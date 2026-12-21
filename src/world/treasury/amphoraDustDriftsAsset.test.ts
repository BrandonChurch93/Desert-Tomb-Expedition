import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { isPartStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildTreasuryUnit } from './index';
import {
  attachTreasuryAmphoraDustDrifts,
  TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME,
  TREASURY_AMPHORA_DUST_DRIFTS_PART_ID,
  TREASURY_AMPHORA_DUST_DRIFTS_URLS,
} from './amphoraDustDriftsAsset';

function makeFakeIo(failUrl?: string): { io: BlenderAssetIo; maps: THREE.Texture[] } {
  const maps: THREE.Texture[] = [];
  const io: BlenderAssetIo = {
    async loadGlb(url) {
      if (url === failUrl) throw new Error('boom');
      const g = new THREE.Group();
      const geo = new THREE.RingGeometry(0.12, 0.22, 16);
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
      g.add(m);
      return g;
    },
    async loadTexture(url) {
      if (url === failUrl) throw new Error('boom');
      const t = new THREE.Texture();
      vi.spyOn(t, 'dispose');
      maps.push(t);
      return t;
    },
  };
  return { io, maps };
}

describe('treasury amphora dust-drift collars GLB + baked PBR maps (Ruling 538as)', () => {
  it('replaces the code-built LatheGeometry fallback on film tier with baked albedo/normal/ORM maps and disposes cleanly', async () => {
    const f = makeFakeIo();
    const u = buildTreasuryUnit({ seed: 7, tier: 'film', blenderAssets: f.io });
    expect(await u.blenderReady).toBe(true);

    const handle = u.getAmphoraDustDriftsAsset();
    expect(handle).not.toBeNull();
    expect(handle!.triangles).toBeGreaterThan(0);
    expect(handle!.object.userData.partId).toBe(TREASURY_AMPHORA_DUST_DRIFTS_PART_ID);
    expect(handle!.object.userData.standin).toBe(isPartStandIn(TREASURY_AMPHORA_DUST_DRIFTS_PART_ID));
    expect(handle!.object.userData.standin).toBe(false);

    const mat = handle!.material as THREE.MeshStandardMaterial;
    expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(mat.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(mat.normalMap!.colorSpace).toBe(THREE.NoColorSpace);
    expect(mat.aoMap).toBe(mat.roughnessMap);
    expect(mat.map!.flipY).toBe(false);

    const active = u.group.getObjectByName(TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME);
    expect(active).toBeDefined();
    expect(active!.visible).toBe(true);

    u.dispose();
    u.dispose();
    for (const m of f.maps) expect(m.dispose).toHaveBeenCalledTimes(1);
  });

  it('keeps the code fallback cleanly when asset loading fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const group = new THREE.Group();
    const fallback = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.1), new THREE.MeshStandardMaterial());
    fallback.name = TREASURY_AMPHORA_DUST_DRIFTS_MESH_NAME;
    group.add(fallback);

    const f = makeFakeIo(TREASURY_AMPHORA_DUST_DRIFTS_URLS.orm);
    const handle = await attachTreasuryAmphoraDustDrifts(group, fallback, 'film', f.io, () => true);
    expect(handle).toBeNull();
    expect(fallback.parent).toBe(group);
    expect(fallback.visible).toBe(true);
    warn.mockRestore();
  });

  it('verifies the shipped amphora_dust_drifts.glb sits cleanly on floorLevel=-3.50 with upward normals', () => {
    const glbPath = resolve(process.cwd(), 'public/assets/treasury/amphora_dust_drifts.glb');
    const buf = readFileSync(glbPath);
    expect(buf.toString('ascii', 0, 4)).toBe('glTF');
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
      accessors: Array<{ bufferView: number; byteOffset?: number; count: number; min?: number[]; max?: number[] }>;
      bufferViews: Array<{ byteOffset?: number; byteLength: number }>;
    };
    const posAcc = gltf.accessors[0]!;
    expect(posAcc.min![1]).toBeGreaterThanOrEqual(-3.501);
    expect(posAcc.max![1]).toBeLessThanOrEqual(-3.46);
    const binStart = 20 + jsonLen + 8;
    const nrmAcc = gltf.accessors[1]!;
    const nrmBv = gltf.bufferViews[nrmAcc.bufferView]!;
    const off = binStart + (nrmBv.byteOffset ?? 0) + (nrmAcc.byteOffset ?? 0);
    const nrm = new Float32Array(buf.buffer, buf.byteOffset + off, nrmAcc.count * 3);
    for (let i = 0; i < nrmAcc.count; i++) {
      expect(nrm[i * 3 + 1]!).toBeGreaterThan(0.5);
    }
    const posBv = gltf.bufferViews[posAcc.bufferView]!;
    const posOff = binStart + (posBv.byteOffset ?? 0) + (posAcc.byteOffset ?? 0);
    const pos = new Float32Array(buf.buffer, buf.byteOffset + posOff, posAcc.count * 3);
    const idxAcc = gltf.accessors[3]!;
    const idxBv = gltf.bufferViews[idxAcc.bufferView]!;
    const idxOff = binStart + (idxBv.byteOffset ?? 0) + (idxAcc.byteOffset ?? 0);
    const idx = new Uint16Array(buf.buffer, buf.byteOffset + idxOff, idxAcc.count);
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t]! * 3;
      const ib = idx[t + 1]! * 3;
      const ic = idx[t + 2]! * 3;
      const ux = pos[ib]! - pos[ia]!;
      const uz = pos[ib + 2]! - pos[ia + 2]!;
      const vx = pos[ic]! - pos[ia]!;
      const vz = pos[ic + 2]! - pos[ia + 2]!;
      expect(uz * vx - ux * vz).toBeGreaterThan(0);
    }
  });
});
