import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from './lighting';

// Ruling 538hy, Candidate B: how the room capture uses the spread blur. The blur itself is checked against three's
// one call in blurSpread.test.ts; here it is stood in for by a blur of three frames so the order of the frames,
// the swap of the room light and the restart can be read. The first room light (none stands yet) is blurred in
// three's one call (Ruling 538li); `spread.oneCall` lists what that call gave.
const BLUR_FRAMES = 3;
const spread = vi.hoisted(() => ({
  can: true,
  made: [] as Array<{ steps: number; cancelled: boolean; out: unknown }>,
  oneCall: [] as unknown[],
}));

vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap() {
        const out = new real.WebGLRenderTarget(1, 1);
        spread.oneCall.push(out);
        return out;
      }
      dispose() {}
    },
  };
});

vi.mock('./blurSpread', async () => {
  const real = await vi.importActual<typeof import('three')>('three');
  return {
    canSpreadBlur: () => spread.can,
    createBlurSpread: () => {
      const entry = { steps: 0, cancelled: false, out: new real.WebGLRenderTarget(1, 1) as unknown };
      spread.made.push(entry);
      return {
        step: () => {
          entry.steps += 1;
          return entry.steps >= BLUR_FRAMES ? entry.out : null;
        },
        cancel: () => {
          entry.cancelled = true;
        },
        steps: () => entry.steps,
      };
    },
  };
});

const TORCHES: Array<readonly [number, number, number]> = [
  [-3, -2, -90],
  [3, -2, -90],
  [-3, -2, -100],
];

function stage() {
  const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 1, filmPerGoldCapture: true });
  gallery.setTier('rough');
  const mat = new THREE.MeshStandardMaterial();
  gallery.registerMaterial(mat);
  const faces: number[] = [];
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: (_target: unknown, activeCubeFace?: number) => {
      if (typeof activeCubeFace === 'number') faces.push(activeCubeFace);
    },
    render: () => {},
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
  const frames = async (n: number): Promise<void> => {
    for (let i = 0; i < n; i++) await frame();
  };
  const light = (flags: readonly boolean[]): void => {
    tick += 1;
    gallery.setLitFires(TORCHES, flags, tick, 7);
  };
  // As in play, the lit set is given before the first picture: no fire lit. The first room light is then kept under
  // that set (Ruling 538kq), not under the empty key of a capture that was never told its fires.
  light([false, false, false]);
  return { gallery, mat, faces, frame, frames, light };
}

describe('gallery room light: the blur spread across drawn frames (Ruling 538hy)', () => {
  let prevWindow: unknown;
  beforeEach(() => {
    prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&scene=blockout&play=1' } };
    spread.can = true;
    spread.made.length = 0;
    spread.oneCall.length = 0;
  });
  afterEach(() => {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  });

  it("blurs the first room light in three's one call: it is on the materials in the seventh frame", async () => {
    const s = stage();
    try {
      await s.frames(6);
      expect(s.faces).toEqual([0, 1, 2, 3, 4, 5]);
      expect(s.mat.envMap).toBeNull();
      expect(s.gallery.getStats().zoneCaptureCount).toBe(0);
      await s.frame();
      expect(spread.oneCall.length).toBe(1);
      expect(spread.made.length).toBe(0);
      expect(s.mat.envMap).toBe((spread.oneCall[0] as THREE.WebGLRenderTarget).texture);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
      await s.frames(3);
      expect(s.faces.length).toBe(6);
      expect(spread.oneCall.length).toBe(1);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('blurs the first room light in the one call also when the lit set changes under its faces', async () => {
    const s = stage();
    try {
      await s.frames(3); // three faces of the first capture
      s.light([true, false, false]);
      // the change starts the faces again (Ruling 538kq); no room light stands yet, so the blur is the one call
      await s.frames(6);
      expect(s.faces).toEqual([0, 1, 2, 0, 1, 2, 3, 4, 5]);
      expect(s.mat.envMap).toBeNull();
      await s.frame();
      expect(spread.oneCall.length).toBe(1);
      expect(spread.made.length).toBe(0);
      expect(s.mat.envMap).toBe((spread.oneCall[0] as THREE.WebGLRenderTarget).texture);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('keeps the old room light on every material until the last blur frame, then swaps it once', async () => {
    const s = stage();
    try {
      // the first capture of the room: six faces, then the one call
      await s.frames(7);
      const first = spread.oneCall[0] as THREE.WebGLRenderTarget;
      expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
      const oldLight = s.mat.envMap;
      expect(oldLight).toBe(first.texture);
      const oldGone = vi.spyOn(first, 'dispose');

      s.light([true, false, false]);
      // six frames of faces, one each, the first in the frame of the change itself (as before the spread: moved a
      // frame later, the first face left the fires burning for two drawn frames before their light reached the room)
      for (let f = 0; f < 6; f++) {
        await s.frame();
        expect(s.faces.length).toBe(7 + f);
        expect(s.faces[s.faces.length - 1]).toBe(f);
        expect(s.mat.envMap).toBe(oldLight);
      }
      // the blur: the old light stays through every frame but the last
      for (let b = 1; b < BLUR_FRAMES; b++) {
        await s.frame();
        expect(spread.made.length).toBe(1);
        expect(spread.made[0]!.steps).toBe(b);
        expect(s.mat.envMap).toBe(oldLight);
        expect(oldGone).not.toHaveBeenCalled();
        expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
      }
      await s.frame();
      const second = spread.made[0]!;
      expect(second.steps).toBe(BLUR_FRAMES);
      expect(s.mat.envMap).toBe((second.out as THREE.WebGLRenderTarget).texture);
      // the old room light is off every material now; it is kept for its lit set (Ruling 538kq), not freed
      expect(oldGone).not.toHaveBeenCalled();
      expect(s.gallery.getStats().zoneCaptureCount).toBe(2);
      // settled: nothing more is drawn
      await s.frames(3);
      expect(s.faces.length).toBe(12);
      expect(second.steps).toBe(BLUR_FRAMES);
      expect(spread.made.length).toBe(1);
      expect(spread.oneCall.length).toBe(1);
      expect(second.cancelled).toBe(false);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('starts again from the first face when the lit set changes during the blur', async () => {
    const s = stage();
    try {
      await s.frames(7);
      const oldLight = s.mat.envMap;
      s.light([true, false, false]);
      await s.frames(6 + 1); // six faces, the first blur frame
      const dropped = spread.made[0]!;
      expect(dropped.steps).toBe(1);
      expect(s.faces.length).toBe(12);

      s.light([true, true, false]);
      // the frame of the second change drops the blur under way and draws the first face again
      for (let f = 0; f < 6; f++) {
        await s.frame();
        expect(dropped.cancelled).toBe(true);
        expect(dropped.steps).toBe(1);
        expect(s.faces.length).toBe(13 + f);
        expect(s.faces[s.faces.length - 1]).toBe(f);
        expect(s.mat.envMap).toBe(oldLight);
      }
      expect(s.faces.slice(12)).toEqual([0, 1, 2, 3, 4, 5]);
      await s.frames(BLUR_FRAMES - 1);
      expect(s.mat.envMap).toBe(oldLight);
      await s.frame();
      const kept = spread.made[1]!;
      expect(spread.made.length).toBe(2);
      expect(kept.cancelled).toBe(false);
      expect(s.mat.envMap).toBe((kept.out as THREE.WebGLRenderTarget).texture);
      expect(s.mat.envMap).not.toBe((dropped.out as THREE.WebGLRenderTarget).texture);
      // one swap for the two changes
      expect(s.gallery.getStats().zoneCaptureCount).toBe(2);
      await s.frames(3);
      expect(s.faces.length).toBe(18);
      expect(spread.made.length).toBe(2);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('starts again from the first face when the lit set changes while the faces are drawn', async () => {
    const s = stage();
    try {
      await s.frames(7);
      const oldLight = s.mat.envMap;
      s.light([true, false, false]);
      await s.frames(3); // three faces
      expect(s.faces.slice(6)).toEqual([0, 1, 2]);
      s.light([true, true, false]);
      await s.frames(6);
      expect(s.faces.slice(9)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(spread.made.length).toBe(0);
      await s.frames(BLUR_FRAMES - 1);
      expect(s.mat.envMap).toBe(oldLight);
      await s.frame();
      expect(spread.made.length).toBe(1);
      expect(s.mat.envMap).toBe((spread.made[0]!.out as THREE.WebGLRenderTarget).texture);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(2);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('drops a blur that is under way when the capture is disposed', async () => {
    const s = stage();
    await s.frames(7); // the first room light, by the one call
    s.light([true, false, false]);
    await s.frames(6 + 1); // six faces, the first blur frame
    expect(spread.made[0]!.steps).toBe(1);
    s.gallery.dispose();
    s.mat.dispose();
    expect(spread.made[0]!.cancelled).toBe(true);
  });

  it("blurs with three's own one call where the generator cannot be stepped", async () => {
    spread.can = false;
    const s = stage();
    try {
      await s.frames(6);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(0);
      await s.frame();
      expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
      expect(spread.made.length).toBe(0);
      expect(s.mat.envMap).not.toBeNull();
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });

  it('drops a blur that is under way when the lit set goes back to one whose room light is kept (Ruling 538kq)', async () => {
    const s = stage();
    try {
      await s.frames(7);
      const firstLight = s.mat.envMap;
      s.light([true, false, false]);
      await s.frames(6 + 1); // six faces, the first blur frame
      const dropped = spread.made[0]!;
      expect(dropped.steps).toBe(1);
      expect(s.mat.envMap).toBe(firstLight);

      // back to no fire lit: the kept room light of that set is used at once, nothing is drawn for it
      s.light([false, false, false]);
      expect(s.mat.envMap).toBe(firstLight);
      await s.frame();
      expect(dropped.cancelled).toBe(true);
      expect(dropped.steps).toBe(1);
      await s.frames(3);
      expect(s.faces.length).toBe(12);
      expect(spread.made.length).toBe(1);
      expect(s.mat.envMap).toBe(firstLight);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(1);
      expect(s.gallery.getStats().zoneCacheHits).toBe(1);

      // the set that was dropped is captured in full when it comes again: the dropped blur is not carried on
      s.light([true, false, false]);
      await s.frames(6 + BLUR_FRAMES);
      expect(s.faces.slice(12)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(spread.made.length).toBe(2);
      expect(spread.made[1]!.steps).toBe(BLUR_FRAMES);
      expect(s.mat.envMap).toBe((spread.made[1]!.out as THREE.WebGLRenderTarget).texture);
      expect(s.gallery.getStats().zoneCaptureCount).toBe(2);
    } finally {
      s.gallery.dispose();
      s.mat.dispose();
    }
  });
});
