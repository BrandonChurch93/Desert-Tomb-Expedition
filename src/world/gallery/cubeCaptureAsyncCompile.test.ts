import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap() { return new real.WebGLRenderTarget(1, 1); }
      dispose() {}
    },
  };
});

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('gallery cube capture: async shader pre-compile before face draws', () => {
  it('batches compileAsync with cube target bound and waits for resolution before drawing faces', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&scene=blockout&play=1' } };

    const gallery = createGalleryEnvCapture({
      ...GALLERY_LIGHTING_CONFIG,
      mirror: 1,
      filmPerGoldCapture: false,
    });
    gallery.setTier('rough');

    const scene = new THREE.Scene();
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const mats: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < 7; i++) {
      const m = new THREE.MeshStandardMaterial({ name: `gallery_mat_${i}` });
      mats.push(m);
      gallery.registerMaterial(m);
      const mesh = new THREE.Mesh(geom, m);
      mesh.name = `gallery_mesh_${i}`;
      scene.add(mesh);
    }
    const culledMat = new THREE.MeshStandardMaterial({ name: 'culled_room_mat' });
    const culledMesh = new THREE.Mesh(geom, culledMat);
    culledMesh.name = 'culled_room_mesh';
    culledMesh.layers.mask = 0;
    scene.add(culledMesh);

    let onBeforeCount = 0;
    let onAfterCount = 0;
    scene.onBeforeRender = () => { onBeforeCount += 1; };
    scene.onAfterRender = () => { onAfterCount += 1; };

    const prevTarget = new THREE.WebGLRenderTarget(4, 4);
    let currentTarget: THREE.WebGLRenderTarget | null = prevTarget;
    let currentCubeFace: number | undefined;
    const events: string[] = [];
    const pendingResolvers: Array<() => void> = [];
    const compiledNames: string[] = [];

    const renderer = {
      coordinateSystem: THREE.WebGLCoordinateSystem,
      xr: { enabled: true },
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => currentTarget,
      setRenderTarget: (target: THREE.WebGLRenderTarget | null, activeCubeFace?: number) => {
        currentTarget = target;
        currentCubeFace = activeCubeFace;
      },
      compileAsync: (obj: THREE.Object3D) => {
        expect(currentTarget).not.toBe(prevTarget);
        expect(currentCubeFace).toBe(0);
        expect(renderer.xr.enabled).toBe(false);
        expect(renderer.shadowMap.autoUpdate).toBe(false);
        compiledNames.push(obj.name);
        events.push(`compile:${obj.name}`);
        return new Promise<THREE.Object3D>((resolve) => {
          pendingResolvers.push(() => resolve(obj));
        });
      },
      render: () => {
        events.push(`face:${currentCubeFace}`);
      },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, -3.5, -58);
    cam.updateMatrixWorld(true);

    try {
      // On the pendulum blade span (z = -58 > -63.5): zero compileAsync calls and zero face draws.
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames.length).toBe(0);
      expect(events).toEqual([]);

      // Move onto the far ledge past Blade 4 (z = -64 <= -63.5): compile starts cleanly.
      cam.position.set(0, -3.5, -64);
      cam.updateMatrixWorld(true);

      // Frame 1: first batch of 3 meshes submitted, render target & hooks restored immediately, 0 faces drawn.
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames.length).toBe(3);
      expect(events.filter((e) => e.startsWith('face:'))).toEqual([]);
      expect(currentTarget).toBe(prevTarget);
      expect(renderer.xr.enabled).toBe(true);
      expect(renderer.shadowMap.autoUpdate).toBe(true);
      expect(onBeforeCount).toBe(1);
      expect(onAfterCount).toBe(1);

      // Frame 2 while batch 1 is still pending: no new compileAsync calls, no face draws.
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames.length).toBe(3);
      expect(events.filter((e) => e.startsWith('face:'))).toEqual([]);

      // Resolve batch 1 -> Frame 3 submits batch 2 (next 3 meshes).
      while (pendingResolvers.length > 0) pendingResolvers.shift()!();
      await flushMicrotasks();
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames.length).toBe(6);
      expect(events.filter((e) => e.startsWith('face:'))).toEqual([]);

      // Resolve batch 2 -> Frame 4 submits final mesh (1 mesh).
      while (pendingResolvers.length > 0) pendingResolvers.shift()!();
      await flushMicrotasks();
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames.length).toBe(7);
      expect(compiledNames).not.toContain('culled_room_mesh');
      expect(events.filter((e) => e.startsWith('face:'))).toEqual([]);

      // Resolve final batch -> next 6 frames draw faces 0..5 in order.
      while (pendingResolvers.length > 0) pendingResolvers.shift()!();
      await flushMicrotasks();
      for (let f = 0; f < 6; f++) {
        gallery.update(renderer, scene, cam);
        await flushMicrotasks();
      }
      expect(events.filter((e) => e.startsWith('face:'))).toEqual([
        'face:0',
        'face:1',
        'face:2',
        'face:3',
        'face:4',
        'face:5',
      ]);

      // Second capture (e.g. Burial escape mask-lift re-capture) with 2 newly visible materials:
      // only the 2 new materials are compiled via compileAsync; the 7 already-compiled ones are skipped.
      const escapeMats = [
        new THREE.MeshStandardMaterial({ name: 'escape_mat_0' }),
        new THREE.MeshStandardMaterial({ name: 'escape_mat_1' }),
      ];
      escapeMats.forEach((m, idx) => {
        const mesh = new THREE.Mesh(geom, m);
        mesh.name = `escape_mesh_${idx}`;
        scene.add(mesh);
      });
      gallery.setLitFires([[0, 0, -80], [0, 0, -82]], [true, true], 10, 1);
      compiledNames.length = 0;
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(compiledNames).toEqual(['escape_mesh_0', 'escape_mesh_1']);
      while (pendingResolvers.length > 0) pendingResolvers.shift()!();
      await flushMicrotasks();

      // Next frame starts drawing Face 0 of the second capture.
      const facesBefore = events.filter((e) => e.startsWith('face:')).length;
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events.filter((e) => e.startsWith('face:')).length).toBe(facesBefore + 1);
      expect(events[events.length - 1]).toBe('face:0');

      escapeMats.forEach((m) => m.dispose());
    } finally {
      gallery.dispose();
      prevTarget.dispose();
      geom.dispose();
      mats.forEach((m) => m.dispose());
      culledMat.dispose();
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });

  it('skips culled-layer meshes and pre-compiles newly visible materials when resuming a paused mid-flight capture', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&scene=blockout&play=1' } };

    const gallery = createGalleryEnvCapture({
      ...GALLERY_LIGHTING_CONFIG,
      mirror: 1,
      filmPerGoldCapture: false,
    });
    gallery.setTier('rough');

    const scene = new THREE.Scene();
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const activeMat = new THREE.MeshStandardMaterial({ name: 'active_mat' });
    const culledMat = new THREE.MeshStandardMaterial({ name: 'culled_mat' });
    const lateEscapeMat = new THREE.MeshStandardMaterial({ name: 'late_escape_mat' });
    gallery.registerMaterial(activeMat);

    const activeMesh = new THREE.Mesh(geom, activeMat);
    activeMesh.name = 'active_mesh';
    const culledMesh = new THREE.Mesh(geom, culledMat);
    culledMesh.name = 'culled_mesh';
    culledMesh.layers.set(2); // not on faceCam default layer 0
    const lateEscapeMesh = new THREE.Mesh(geom, lateEscapeMat);
    lateEscapeMesh.name = 'late_escape_mesh';
    lateEscapeMesh.visible = false;
    scene.add(activeMesh, culledMesh, lateEscapeMesh);

    const prevTarget = new THREE.WebGLRenderTarget(4, 4);
    let currentTarget: THREE.WebGLRenderTarget | null = prevTarget;
    let currentCubeFace: number | undefined;
    const events: string[] = [];

    const renderer = {
      coordinateSystem: THREE.WebGLCoordinateSystem,
      xr: { enabled: true },
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => currentTarget,
      setRenderTarget: (target: THREE.WebGLRenderTarget | null, activeCubeFace?: number) => {
        currentTarget = target;
        currentCubeFace = activeCubeFace;
      },
      compileAsync: (obj: THREE.Object3D) => {
        events.push(`compile:${obj.name}`);
        return Promise.resolve(obj);
      },
      render: () => {
        events.push(`face:${currentCubeFace}`);
      },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, -3.5, -80);
    cam.updateMatrixWorld(true);

    try {
      // Frame 1: only active_mesh is on layer 0 & visible; culled_mesh is skipped (and NOT marked compiled).
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events).toEqual(['compile:active_mesh']);

      // Frame 2: draws Face 0 (now zoneFaceStep === 1, capture is mid-flight).
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events).toEqual(['compile:active_mesh', 'face:0']);

      // Simulate player entering Burial (z < -105.0, capture pauses mid-flight), lifting the mask
      // (late_escape_mesh becomes visible, culled_mesh moves back to layer 0), then returning to Gallery.
      cam.position.set(0, -3.5, -110);
      cam.updateMatrixWorld(true);
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events).toEqual(['compile:active_mesh', 'face:0']);

      culledMesh.layers.set(0);
      lateEscapeMesh.visible = true;
      cam.position.set(0, -3.5, -80);
      cam.updateMatrixWorld(true);

      // Resuming mid-flight must compile both newly active/visible meshes BEFORE drawing Face 1.
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events).toEqual([
        'compile:active_mesh',
        'face:0',
        'compile:culled_mesh',
        'compile:late_escape_mesh',
      ]);

      // Next frame resumes cleanly at Face 1 (not Face 0).
      gallery.update(renderer, scene, cam);
      await flushMicrotasks();
      expect(events[events.length - 1]).toBe('face:1');
    } finally {
      gallery.dispose();
      prevTarget.dispose();
      geom.dispose();
      activeMat.dispose();
      culledMat.dispose();
      lateEscapeMat.dispose();
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  });
});
