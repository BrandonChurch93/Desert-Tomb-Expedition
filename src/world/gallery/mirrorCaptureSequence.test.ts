import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

// Keep the real registration, eligibility, capture and reset paths. Stand in
// only for the two WebGL operations so file completion can be reordered at will.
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

function trace(arrivals: readonly string[], tier: string) {
  const gallery = createGalleryEnvCapture({
    ...GALLERY_LIGHTING_CONFIG, mirror: 1, filmPerGoldCapture: true, filmPerGoldCaptureNearM: 10,
  });
  gallery.setTier(tier);
  const objects = new Map<string, THREE.Object3D>();
  const materials: THREE.MeshStandardMaterial[] = [];
  const seen: string[] = [];
  for (const id of arrivals) {
    const object = new THREE.Object3D();
    const mat = new THREE.MeshStandardMaterial();
    materials.push(mat);
    objects.set(id, object);
    gallery.registerGoldTarget({ id, object, materials: [mat], position: [0, 0, id === 'far' ? 100 : 2] });
  }
  const cube = vi.spyOn(THREE.CubeCamera.prototype, 'update').mockImplementation(() => {
    const hidden = [...objects].filter(([, object]) => !object.visible).map(([id]) => id);
    seen.push(hidden.length === 0 ? 'room' : hidden.join('+'));
  });
  const renderer = {
    xr: { enabled: true }, shadowMap: { autoUpdate: true },
    getRenderTarget: () => null, setRenderTarget: () => {},
  } as unknown as THREE.WebGLRenderer;
  try {
    gallery.update(renderer, new THREE.Scene(), new THREE.PerspectiveCamera());
    expect([...objects.values()].every(o => o.visible)).toBe(true);
    expect(renderer.xr.enabled && renderer.shadowMap.autoUpdate).toBe(true);
    return { seen, local: gallery.getStats().perGoldTargetsCaptured };
  } finally {
    cube.mockRestore();
    gallery.dispose();
    materials.forEach(m => m.dispose());
  }
}

describe('gallery: actual sequence of room and nearby gold captures', () => {
  const arrivals = ['king7', 'king2', 'king_left1', 'far'];
  it('captures the same nearby statues in the same order with reversed file arrival', () => {
    const expected = { seen: ['room', 'king7', 'king2', 'king_left1'], local: 3 };
    expect(trace(arrivals, 'film')).toEqual(expected);
    expect(trace([...arrivals].reverse(), 'film')).toEqual(expected);
  });
  it('still makes only the room capture for ordinary play', () => {
    expect(trace([...arrivals].reverse(), 'rough')).toEqual({ seen: ['room'], local: 0 });
  });

  it('spreads live room-mirror re-capture to at most one cube face per outer frame across multiple mesh hooks', async () => {
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&scene=blockout&play=1' } };
    const gallery = createGalleryEnvCapture({
      ...GALLERY_LIGHTING_CONFIG,
      mirror: 1,
      filmPerGoldCapture: true,
    });
    gallery.setTier('rough');
    const mat = new THREE.MeshStandardMaterial();
    gallery.registerMaterial(mat);
    const facesRendered: number[] = [];
    const renderer = {
      coordinateSystem: THREE.WebGLCoordinateSystem,
      xr: { enabled: true },
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => null,
      setRenderTarget: (_target: unknown, activeCubeFace?: number) => {
        if (typeof activeCubeFace === 'number') facesRendered.push(activeCubeFace);
      },
      render: () => {},
    } as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, -3.5, -104);
    cam.updateMatrixWorld(true);
    try {
      // Simulate 7 outer frames where 10 gallery arch meshes each invoke update() synchronously in one render pass.
      for (let frame = 0; frame < 6; frame++) {
        const before = facesRendered.length;
        for (let meshIdx = 0; meshIdx < 10; meshIdx++) {
          gallery.update(renderer, scene, cam);
        }
        expect(facesRendered.length - before).toBe(1);
        expect(facesRendered[facesRendered.length - 1]).toBe(frame);
        expect(gallery.getStats().zoneCaptureCount).toBe(0);
        await Promise.resolve();
      }
      // 7th frame runs PMREM and commits the completed cubemap.
      const beforePmrem = facesRendered.length;
      for (let meshIdx = 0; meshIdx < 10; meshIdx++) {
        gallery.update(renderer, scene, cam);
      }
      expect(facesRendered.length).toBe(beforePmrem);
      expect(gallery.getStats().zoneCaptureCount).toBe(1);
      expect(facesRendered).toEqual([0, 1, 2, 3, 4, 5]);
      // 8th frame is a clean no-op.
      await Promise.resolve();
      gallery.update(renderer, scene, cam);
      expect(facesRendered.length).toBe(6);
      expect(gallery.getStats().zoneCaptureCount).toBe(1);
    } finally {
      gallery.dispose();
      mat.dispose();
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });
});
