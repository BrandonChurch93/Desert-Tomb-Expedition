import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { spreadGroupWarmup } from '../core/deferUpload';
import { BlockoutScene } from './blockout';

describe('Ruling 498k — compile deferred units via compileAsync while hidden before showing', () => {
  it('calls renderer.compileAsync(root, camera, scene) and awaits it instead of synchronous renderer.compile', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {};
    try {
      const root = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: 0x886644 }),
      );
      root.add(mesh);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera();

      let resolveCompile!: () => void;
      const compileAsync = vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveCompile = resolve;
          }),
      );
      const compile = vi.fn();
      const initTexture = vi.fn();
      const renderer = { compileAsync, compile, initTexture } as unknown as THREE.WebGLRenderer;

      let settled = false;
      const p = spreadGroupWarmup(renderer, scene, camera, root).then(() => {
        settled = true;
      });

      expect(compileAsync).toHaveBeenCalledTimes(1);
      expect(compileAsync).toHaveBeenCalledWith(root, camera, scene);
      expect(compile).not.toHaveBeenCalled();
      expect(settled).toBe(false);

      resolveCompile();
      await p;
      expect(settled).toBe(true);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });

  it('keeps newly loaded deferred unit roots hidden during prepareDeferredObject and shows them only after it resolves', async () => {
    const observed: Array<{ obj: THREE.Object3D; visibleDuringCompile: boolean; release: () => void }> = [];
    const prepareDeferredObject = vi.fn(
      (obj: THREE.Object3D) =>
        new Promise<void>((resolve) => {
          observed.push({ obj, visibleDuringCompile: obj.visible, release: resolve });
        }),
    );

    const blockout = new BlockoutScene(1, 'rough', true, prepareDeferredObject);
    try {
      // Trigger ramp_corridors deferred group
      blockout.ensureUnitsForZ(20);
      // Let microtasks run until prepareDeferredObject is invoked for rampUnit.group
      for (let i = 0; i < 10 && !observed.some((e) => e.obj === blockout.rampUnit?.group); i++) {
        await Promise.resolve();
      }
      const rampEntry = observed.find((e) => e.obj === blockout.rampUnit?.group);
      expect(rampEntry).toBeDefined();
      expect(rampEntry!.visibleDuringCompile).toBe(false);
      expect(blockout.rampUnit!.group.visible).toBe(false);

      // Resolve compileAsync — unit must become visible immediately after
      rampEntry!.release();
      for (let i = 0; i < 10 && !blockout.rampUnit!.group.visible; i++) {
        await Promise.resolve();
      }
      expect(blockout.rampUnit!.group.visible).toBe(true);

      // Release any other observed callbacks so dispose is clean
      for (const e of observed) e.release();
    } finally {
      blockout.dispose();
    }
  });
});
