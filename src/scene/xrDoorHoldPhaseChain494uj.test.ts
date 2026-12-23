import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EngineWarmupQueue, type WarmupRendererLike } from './roomWarmup';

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

describe('Job 494uj — XR door-hold Phase B->A chaining and batch 16 while held, back to 1 when moving', () => {
  it('chains Phase B into Phase A and uses batch 16 while held in XR, and drops back to batch 1 + separate jit frame when moving', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();

    const keyroom = new THREE.Group();
    keyroom.name = 'area_6_keyroom';
    keyroom.userData.areaId = '6';
    keyroom.visible = false;
    for (let i = 0; i < 20; i++) {
      keyroom.add(makeMesh(`kr_${i}`));
    }
    scene.add(keyroom);

    const { renderer, compiledNames } = makeXrRenderer();
    const done = queue.enqueueDeferredObject(keyroom, { passes: [{ batchSize: 4 }] });

    // Frame 1 (walking in XR): clamped to 1 mesh.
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

    // Frame 2 (held at closed door): finishes Phase B AND chains straight into Phase A with batch 16!
    const f2 = queue.stepFrame({
      frameToken: 2,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: true,
      xrDoorHoldChainPhaseB: true,
      xrDoorHoldBatchSize: 16,
    });
    expect(f2.phase).toBe('compile');
    expect(f2.compiledThisFrame).toBe(16);
    expect(compiledNames).toHaveLength(17);
    await Promise.resolve();
    await Promise.resolve();

    // Frame 3 (walker moves away from door): separate Phase B jit frame (no chaining).
    const f3 = queue.stepFrame({
      frameToken: 3,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: false,
    });
    expect(f3.phase).toBe('jit');
    expect(compiledNames).toHaveLength(17);

    // Frame 4 (still walking): drops back to batch 1.
    const f4 = queue.stepFrame({
      frameToken: 4,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: false,
    });
    expect(f4.phase).toBe('compile');
    expect(f4.compiledThisFrame).toBe(1);
    expect(compiledNames).toHaveLength(18);
    await Promise.resolve();
    await Promise.resolve();

    // Drain remaining 2 meshes while held (chained in 1 frame + final ack).
    const f5 = queue.stepFrame({
      frameToken: 5,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: true,
      xrDoorHoldChainPhaseB: true,
      xrDoorHoldBatchSize: 16,
    });
    expect(f5.phase).toBe('compile');
    expect(f5.compiledThisFrame).toBe(2);
    await Promise.resolve();
    await Promise.resolve();
    const f6 = queue.stepFrame({
      frameToken: 6,
      renderer,
      scene,
      camera,
      worldRoot: scene,
      allowXrDoorHoldBatch: true,
      xrDoorHoldChainPhaseB: true,
      xrDoorHoldBatchSize: 16,
    });
    expect(f6.phase).toBe('idle');
    await done;
  });
});
