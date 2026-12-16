import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  attachTreasuryCobwebs,
  TREASURY_COBWEBS_ALBEDO,
  TREASURY_COBWEBS_GLB,
  TREASURY_COBWEBS_PART_ID,
} from './cobwebsAsset';
import { isDrawnAsStandIn } from '../../parts/register';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';

function makeFakeGlb(): THREE.Group {
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const uv = new Float32Array([0, 0, 1, 0, 0, 1]);
  const col = new Float32Array([0.9, 0.85, 0.8, 0.9, 0.85, 0.8, 0.9, 0.85, 0.8]);
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geom.setIndex([0, 1, 2]);
  const mesh = new THREE.Mesh(geom, new THREE.MeshBasicMaterial());
  mesh.name = 'treasury_cobwebs_built';
  const root = new THREE.Group();
  root.add(mesh);
  return root;
}

function makeFakeImageTexture(): THREE.Texture {
  const tex = new THREE.Texture({ width: 384, height: 384, src: TREASURY_COBWEBS_ALBEDO } as unknown as HTMLImageElement);
  return tex;
}

describe('treasury cobwebsAsset', () => {
  it('mounts built GLB mesh with loaded image map, vertexColors, softWeb tag, and removes stand-in', async () => {
    const group = new THREE.Group();
    const standIn = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), new THREE.MeshBasicMaterial());
    standIn.name = 'treasury_cobwebs';
    group.add(standIn);

    const requested: string[] = [];
    const io: BlenderAssetIo = {
      loadGlb: async (url) => {
        requested.push(url);
        return makeFakeGlb();
      },
      loadTexture: async (url) => {
        requested.push(url);
        return makeFakeImageTexture();
      },
    };

    const handle = await attachTreasuryCobwebs(group, io, () => true);
    expect(handle).not.toBeNull();
    expect(requested).toEqual([TREASURY_COBWEBS_GLB, TREASURY_COBWEBS_ALBEDO]);
    expect(group.getObjectByName('treasury_cobwebs')).toBeUndefined();
    expect(group.getObjectByName('treasury_cobwebs_built')).toBe(handle!.mesh);
    expect(handle!.mesh.userData.partId).toBe(TREASURY_COBWEBS_PART_ID);
    expect(handle!.material.userData.softWeb).toBe(true);
    expect(handle!.material.vertexColors).toBe(true);
    expect(handle!.material.transparent).toBe(true);
    expect(handle!.material.depthWrite).toBe(false);
    expect(handle!.triangles).toBe(1);
    expect(handle!.drawCalls).toBe(1);
    expect(isDrawnAsStandIn(handle!.mesh, TREASURY_COBWEBS_PART_ID)).toBe(false);

    handle!.dispose();
    expect(group.getObjectByName('treasury_cobwebs_built')).toBeUndefined();
  });

  it('keeps stand-in visible when asset load fails', async () => {
    const group = new THREE.Group();
    const standIn = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), new THREE.MeshBasicMaterial());
    standIn.name = 'treasury_cobwebs';
    group.add(standIn);

    const io: BlenderAssetIo = {
      loadGlb: async () => {
        throw new Error('offline');
      },
      loadTexture: async () => makeFakeImageTexture(),
    };

    const handle = await attachTreasuryCobwebs(group, io, () => true);
    expect(handle).toBeNull();
    expect(group.getObjectByName('treasury_cobwebs')).toBe(standIn);
    expect(standIn.visible).toBe(true);
  });
});
