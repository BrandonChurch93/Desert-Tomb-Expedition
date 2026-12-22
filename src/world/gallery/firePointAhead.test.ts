import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

// Mail 672 point 3 (Ruling 538lu item 3, play defect): the room capture's fire points are hidden while their torch
// is out, so three made their program in the frame the first torch was lit. The first capture with every fire out
// now draws one point with no size, which makes the program and covers no pixel.

vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap() {
        return new real.WebGLRenderTarget(1, 1);
      }
      dispose() {}
    },
  };
});

vi.mock('./blurSpread', async () => {
  const real = await vi.importActual<typeof import('three')>('three');
  return {
    canSpreadBlur: () => true,
    createBlurSpread: () => {
      let steps = 0;
      const out = new real.WebGLRenderTarget(1, 1);
      return {
        step: () => {
          steps += 1;
          return steps >= 3 ? out : null;
        },
        cancel: () => {},
        steps: () => steps,
      };
    },
  };
});

const TORCHES: Array<readonly [number, number, number]> = [
  [-3, -2, -90],
  [3, -2, -90],
  [-3, -2, -100],
];

/** What one draw of the room into the capture had of the fire points: the size of each one shown. */
type Draw = { group: boolean; sizes: number[] };

function stage(play: boolean) {
  (globalThis as { window?: unknown }).window = {
    location: { search: play ? '?tier=rough&scene=blockout&play=1' : '?tier=rough&scene=blockout&mode=capture' },
  };
  const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1, filmPerGoldCapture: false });
  gallery.setTier('rough');
  const mat = new THREE.MeshStandardMaterial();
  gallery.registerMaterial(mat);
  const group = gallery.firePointsGroup;
  const draws: Draw[] = [];
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: () => {},
    render: () => {
      draws.push({
        group: group.visible,
        sizes: group.children.filter((c) => c.visible).map((c) => c.scale.x),
      });
    },
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, -3.5, -95);
  cam.updateMatrixWorld(true);
  let tick = 0;
  /** One drawn frame: ten Hall shapes each call the capture from inside the one picture. */
  const frame = async (): Promise<void> => {
    for (let mesh = 0; mesh < 10; mesh++) gallery.update(renderer, scene, cam);
    await Promise.resolve();
  };
  const light = (flags: readonly boolean[]): void => {
    tick += 1;
    gallery.setLitFires(TORCHES, flags, tick, 7);
  };
  const shownNow = (): number[] => group.children.filter((c) => c.visible).map((c) => c.scale.x);
  const end = (): void => {
    gallery.dispose();
    mat.dispose();
  };
  return { gallery, group, draws, frame, light, shownNow, end };
}

describe('gallery room capture: the fire points are made ready by the first capture (Mail 672 point 3)', () => {
  let prevWindow: unknown;
  beforeEach(() => {
    prevWindow = (globalThis as { window?: unknown }).window;
  });
  afterEach(() => {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  });

  it('in play, every fire out: the first drawn face has one point of no size; later faces have none', async () => {
    const s = stage(true);
    try {
      s.light([false, false, false]);
      await s.frame();
      expect(s.draws).toEqual([{ group: true, sizes: [0] }]);
      // Put back: hidden and at its own size, the group hidden as in every drawn picture.
      expect(s.group.visible).toBe(false);
      expect(s.shownNow()).toEqual([]);
      expect(s.group.children.map((c) => c.scale.x)).toEqual([1, 1, 1]);
      for (let i = 0; i < 5; i++) await s.frame();
      expect(s.draws.length).toBe(6);
      expect(s.draws.slice(1)).toEqual(Array.from({ length: 5 }, () => ({ group: true, sizes: [] })));
    } finally {
      s.end();
    }
  });

  it('in play, a fire lit at the first capture: nothing is borrowed, the lit point is drawn at its own size', async () => {
    const s = stage(true);
    try {
      s.light([false, true, false]);
      await s.frame();
      expect(s.draws).toEqual([{ group: true, sizes: [1] }]);
      expect(s.shownNow()).toEqual([1]);
      expect(s.group.children.map((c) => c.visible)).toEqual([false, true, false]);
    } finally {
      s.end();
    }
  });

  it('in play, a capture before the fires are told: one point is made and borrowed, then serves as the first fire', async () => {
    const s = stage(true);
    try {
      await s.frame();
      expect(s.draws).toEqual([{ group: true, sizes: [0] }]);
      expect(s.group.children.length).toBe(1);
      expect(s.shownNow()).toEqual([]);
      const first = s.group.children[0];
      s.light([true, false, false]);
      expect(s.group.children.length).toBe(3);
      expect(s.group.children[0]).toBe(first);
      expect(s.shownNow()).toEqual([1]);
    } finally {
      s.end();
    }
  });

  it('in one go (film and stills), every fire out: each face of the first capture has the point of no size', async () => {
    const s = stage(false);
    try {
      s.light([false, false, false]);
      await s.frame();
      expect(s.draws.length).toBeGreaterThanOrEqual(6);
      expect(s.draws.slice(0, 6)).toEqual(Array.from({ length: 6 }, () => ({ group: true, sizes: [0] })));
      expect(s.group.visible).toBe(false);
      expect(s.shownNow()).toEqual([]);
      expect(s.group.children.map((c) => c.scale.x)).toEqual([1, 1, 1]);
      const before = s.draws.length;
      // The lit set changes: the next capture borrows nothing.
      s.light([false, false, false]);
      s.gallery.markDirty();
      await s.frame();
      expect(s.draws.slice(before).every((d) => d.sizes.length === 0)).toBe(true);
    } finally {
      s.end();
    }
  });
});
