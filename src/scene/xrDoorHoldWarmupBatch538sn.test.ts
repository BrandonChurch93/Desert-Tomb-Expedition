import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EngineWarmupQueue, type WarmupRendererLike } from './roomWarmup';
import { BlockoutScene } from '../scenes/blockout';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

function makeMesh(name: string): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({ color: 0xc29a65 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.name = name;
  return mesh;
}

function makeXrRenderer(): { renderer: WarmupRendererLike; compiledNames: string[] } {
  const compiledNames: string[] = [];
  const renderer: WarmupRendererLike = {
    xr: { enabled: true, isPresenting: true },
    compile() {
      return new Set();
    },
    async compileAsync(obj: THREE.Object3D) {
      obj.traverse((n) => {
        if ((n as THREE.Mesh).isMesh && n.visible) compiledNames.push(n.name);
      });
      return obj;
    },
    initTexture() {},
    getRenderTarget() {
      return null;
    },
    setRenderTarget() {},
    render() {},
  };
  return { renderer, compiledNames };
}

describe('Ruling 538sn (Job 494tu) — XR warm-up batch lifts to 4 while held at a closed door and returns to 1 when moving', () => {
  it('uses batch 1 while walking in XR, lifts to 4 while held at a closed door, and returns to 1 immediately when moving again', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();

    const keyroom = new THREE.Group();
    keyroom.name = 'area_6_keyroom';
    keyroom.userData.areaId = '6';
    keyroom.visible = false;
    for (let i = 0; i < 6; i++) {
      keyroom.add(makeMesh(`kr_${i}`));
    }
    scene.add(keyroom);

    const { renderer, compiledNames } = makeXrRenderer();
    const done = queue.enqueueDeferredObject(keyroom, { passes: [{ batchSize: 4 }] });

    // Frame 1: walking in XR (not held) -> clamped to 1 mesh.
    const f1 = queue.stepFrame({
      frameToken: 1,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: false,
    });
    expect(f1.phase).toBe('compile');
    expect(f1.compiledThisFrame).toBe(1);
    expect(compiledNames).toEqual(['kr_0']);
    await Promise.resolve();
    await Promise.resolve();
    expect(
      queue.stepFrame({ frameToken: 2, renderer, scene, camera, worldRoot: scene, allowXrDoorHoldBatch: false }).phase,
    ).toBe('jit');

    // Frame 3: held at closed door -> lifts to desktop batchSize (4 meshes).
    const f3 = queue.stepFrame({
      frameToken: 3,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: true,
    });
    expect(f3.phase).toBe('compile');
    expect(f3.compiledThisFrame).toBe(4);
    expect(compiledNames).toEqual(['kr_0', 'kr_1', 'kr_2', 'kr_3', 'kr_4']);
    await Promise.resolve();
    await Promise.resolve();
    expect(
      queue.stepFrame({ frameToken: 4, renderer, scene, camera, worldRoot: scene, allowXrDoorHoldBatch: true }).phase,
    ).toBe('jit');

    // Frame 5: walker moves away from door -> drops back to 1 mesh on the very next compile frame.
    const f5 = queue.stepFrame({
      frameToken: 5,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: false,
    });
    expect(f5.phase).toBe('compile');
    expect(f5.compiledThisFrame).toBe(1);
    expect(compiledNames).toEqual(['kr_0', 'kr_1', 'kr_2', 'kr_3', 'kr_4', 'kr_5']);
    await Promise.resolve();
    await Promise.resolve();

    // Frame 6: completes final slice and resolves job.
    expect(
      queue.stepFrame({ frameToken: 6, renderer, scene, camera, worldRoot: scene, allowXrDoorHoldBatch: false }).phase,
    ).toBe('jit');
    await done;
  });

  it('BlockoutScene.isDoorHeld() is true only while held at a closed door and false again once the walker moves away or the door opens', () => {
    const blockout = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = blockout as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; triggered: boolean } }>;
        triggerGroupById: (id: string, z: number | null) => Promise<void>;
        pillarsFarDoorWaiting: boolean;
      };
      internal.triggerGroupById = () => Promise.resolve();
      internal.deferredGroups.get('bridge_keyroom')!.status.ready = false;
      internal.pillarsFarDoorWaiting = true;

      // Walking in the aisle (before PILLARS_FAR_DOOR_CUE_NEAR_Z = -48.0): not held.
      blockout.clampWalkerZForDoorHolds(-40.0, -42.0, 16.67);
      expect(blockout.isDoorHeld()).toBe(false);

      // Held at the Hall of Pillars far door: held === true.
      blockout.clampWalkerZForDoorHolds(-52.4, -52.8, 16.67);
      expect(blockout.isDoorHeld()).toBe(true);

      // Walker moves back away from the far door: held returns to false immediately.
      blockout.clampWalkerZForDoorHolds(-52.8, -45.0, 16.67);
      expect(blockout.isDoorHeld()).toBe(false);

      // Held again, then bridge_keyroom becomes ready -> held returns to false.
      blockout.clampWalkerZForDoorHolds(-52.4, -52.8, 16.67);
      expect(blockout.isDoorHeld()).toBe(true);
      internal.pillarsFarDoorWaiting = false;
      internal.deferredGroups.get('bridge_keyroom')!.status.ready = true;
      blockout.clampWalkerZForDoorHolds(-52.8, -54.0, 16.67);
      expect(blockout.isDoorHeld()).toBe(false);
    } finally {
      blockout.dispose();
    }
  });
});
