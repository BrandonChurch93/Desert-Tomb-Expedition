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
});
