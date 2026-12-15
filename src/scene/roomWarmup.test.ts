import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  collectWarmupMeshesForAreas,
  RoomWarmupQueue,
  visibleLightSignature,
} from './roomWarmup';

function makeWorld() {
  const world = new THREE.Group();
  const makeArea = (id: string, mats: THREE.Material[], nestedAreaTag = false) => {
    const g = new THREE.Group();
    if (!nestedAreaTag) g.userData.areaId = id;
    mats.forEach((m, idx) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
      mesh.name = `area_${id}_mesh_${idx}`;
      if (nestedAreaTag) mesh.userData.areaId = id;
      // Simulate roomCulling.ts hiding behind-the-door rooms via layers.mask = 0
      mesh.layers.mask = 0;
      g.add(mesh);
    });
    world.add(g);
    return g;
  };

  const sharedMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const mat6 = new THREE.MeshStandardMaterial({ color: 0x6688aa });
  const mat7 = new THREE.MeshStandardMaterial({ color: 0x88aa66 });
  const mat8 = new THREE.MeshStandardMaterial({ color: 0xaa6688 });

  const g5 = makeArea('5', [sharedMat, sharedMat]);
  const g6 = makeArea('6', [mat6, sharedMat]);
  const g7 = makeArea('7', [mat7], true); // Nested userData.areaId (like Gallery)
  const g8 = makeArea('8', [mat8]);
  return { world, g5, g6, g7, g8 };
}

describe('RoomWarmupQueue (Ruling 529d Part A)', () => {
  it('collects one representative mesh per unique material across direct and nested areaIds', () => {
    const { world } = makeWorld();
    const collected = collectWarmupMeshesForAreas(world, ['5', '6', '7', '8']);
    expect(collected).toHaveLength(4);
    expect(collected.map((m) => m.name)).toEqual([
      'area_5_mesh_0',
      'area_6_mesh_0',
      'area_7_mesh_0',
      'area_8_mesh_0',
    ]);
  });

  it('temporarily matches camera.layers.mask during compileAsync and restores mask & visible identically', () => {
    const { world, g5, g6, g7, g8 } = makeWorld();
    const scene = new THREE.Scene();
    scene.add(world);
    scene.add(new THREE.PointLight(0xffffff, 1, 10));
    const camera = new THREE.PerspectiveCamera();

    const observedMasksDuringCompile: number[] = [];
    const compileAsync = vi.fn().mockImplementation((obj: THREE.Object3D) => {
      observedMasksDuringCompile.push(obj.layers.mask);
      return Promise.resolve(obj);
    });
    const compile = vi.fn();
    const renderer = { compile, compileAsync };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 2);

    const r1 = q.step(renderer, scene, camera, world);
    expect(r1).toEqual({ compiledThisFrame: 2, remaining: 2, done: false });
    expect(compileAsync).toHaveBeenCalledTimes(2);

    const r2 = q.step(renderer, scene, camera, world);
    expect(r2).toEqual({ compiledThisFrame: 2, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(4);

    // Every culled mesh had camera.layers.mask (1) during compileAsync
    expect(observedMasksDuringCompile).toEqual([1, 1, 1, 1]);

    // And every mesh's layer mask is restored to 0 afterwards, and no .visible was mutated
    for (const g of [g5, g6, g7, g8]) {
      expect(g.visible).toBe(true);
      for (const child of g.children) {
        expect(child.layers.mask).toBe(0);
        expect(child.visible).toBe(true);
      }
    }

    // Subsequent frame is a no-op once done
    const r3 = q.step(renderer, scene, camera, world);
    expect(r3).toEqual({ compiledThisFrame: 0, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(4);
  });

  it('re-queues if the visible light signature changes', () => {
    const { world } = makeWorld();
    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera();
    const compileAsync = vi.fn().mockResolvedValue(undefined);
    const renderer = { compile: vi.fn(), compileAsync };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 10);
    expect(q.step(renderer, scene, camera, world).done).toBe(true);
    expect(compileAsync).toHaveBeenCalledTimes(4);

    const beforeSig = visibleLightSignature(scene);
    scene.add(new THREE.PointLight(0xffaa44, 1, 10));
    expect(visibleLightSignature(scene)).not.toBe(beforeSig);

    const after = q.step(renderer, scene, camera, world);
    expect(after).toEqual({ compiledThisFrame: 4, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(8);
  });
});
