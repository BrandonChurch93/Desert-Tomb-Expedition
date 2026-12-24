/**
 * Job 494xl item 5 (Ruling 538vz): the Gallery's materials hold the room light from mount.
 *
 * Why: three.js writes into each shading program whether its material has a room light and how tall that
 * light's sheet is (USE_ENVMAP, ENVMAP_TYPE_CUBE_UV, CUBEUV_TEXEL_HEIGHT, CUBEUV_MAX_MIP). A Gallery material
 * had none until the first room capture was done, some frames after the walker passed z -53.5 on the Blade
 * Bridge; at that frame every Gallery material in view was built a second time inside the frame (8 programs
 * on the walk in, Job 494xl item 1). With a black sheet of the same kind and height from mount, the program
 * is built once, ahead of the picture, and the first capture changes a texture, not a program.
 *
 * The capture's blur is stood in for as in blurSpreadInLighting.test.ts: this file reads which light is on the
 * material and whether the material was marked to be built again, not the blur.
 */
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createGalleryEnvCapture,
  createRoomLightBeforeFirstCapture,
  GALLERY_LIGHTING_CONFIG,
  roomLightSheetHeight,
} from './lighting';

const SIZE = GALLERY_LIGHTING_CONFIG.filmPerGoldCaptureSize;

const made = vi.hoisted(() => ({ roomLights: [] as unknown[] }));

vi.mock('three', async (importOriginal) => {
  const real = await importOriginal<typeof import('three')>();
  return {
    ...real,
    PMREMGenerator: class {
      fromCubemap(cube: { image?: ReadonlyArray<{ width?: number }> }) {
        // What three's one call gives: a sheet of the PMREM kind, as tall as the capture's faces make it
        // (PMREMGenerator reads the width of the first face).
        const faces = cube?.image?.[0]?.width ?? 0;
        const lodMax = Math.floor(Math.log2(Math.max(1, faces)));
        const cubeSize = 2 ** lodMax;
        const out = new real.WebGLRenderTarget(3 * Math.max(cubeSize, 16 * 7), 4 * cubeSize);
        out.texture.mapping = real.CubeUVReflectionMapping;
        made.roomLights.push(out);
        return out;
      }
      dispose() {}
    },
  };
});

vi.mock('./blurSpread', () => ({
  canSpreadBlur: () => false,
  createBlurSpread: () => {
    throw new Error('the first room light is blurred in the one call');
  },
}));

const TORCHES: Array<readonly [number, number, number]> = [
  [-3, -2, -90],
  [3, -2, -90],
];

function stage(fromMount: boolean | undefined) {
  const look = { ...GALLERY_LIGHTING_CONFIG, mirror: 1 };
  const gallery =
    fromMount === undefined ? createGalleryEnvCapture(look) : createGalleryEnvCapture(look, { roomLightFromMount: fromMount });
  gallery.setTier('rough');
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: () => {},
    render: () => {},
  } as unknown as THREE.WebGLRenderer;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  cam.position.set(0, -3.5, -95);
  cam.updateMatrixWorld(true);
  const frame = async (): Promise<void> => {
    for (let mesh = 0; mesh < 10; mesh++) gallery.update(renderer, scene, cam);
    await Promise.resolve();
  };
  /** Frames until the first room light stands, at most `limit`. */
  const untilFirstRoomLight = async (limit = 40): Promise<number> => {
    for (let i = 1; i <= limit; i++) {
      await frame();
      if (gallery.getStats().zoneCaptureCount > 0) return i;
    }
    return -1;
  };
  gallery.setLitFires(TORCHES, [false, false], 1, 7);
  return { gallery, frame, untilFirstRoomLight };
}

describe('Job 494xl item 5: the Gallery materials hold the room light from mount', () => {
  let prevWindow: unknown;
  beforeEach(() => {
    prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = { location: { search: '?tier=rough&scene=blockout&play=1' } };
    made.roomLights.length = 0;
  });
  afterEach(() => {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  });

  it("the sheet height is the one three's own room-light maker gives for the capture's faces", async () => {
    const real = await vi.importActual<typeof import('three')>('three');
    for (const faces of [SIZE, 16, 64, 100, 128, 256]) {
      const maker = new real.PMREMGenerator({} as THREE.WebGLRenderer) as unknown as {
        _setSize: (n: number) => void;
        _allocateTargets: () => THREE.WebGLRenderTarget;
      };
      maker._setSize(faces);
      const sheet = maker._allocateTargets();
      expect(roomLightSheetHeight(faces), `faces ${faces}`).toBe(sheet.height);
      sheet.dispose();
    }
  });

  it('before the first capture the sheet is black, of the room-light kind, and as tall as a captured one', () => {
    const sheet = createRoomLightBeforeFirstCapture(SIZE);
    try {
      expect(sheet.mapping).toBe(THREE.CubeUVReflectionMapping);
      expect(sheet.image.height).toBe(roomLightSheetHeight(SIZE));
      const data = sheet.image.data as Uint8Array;
      expect(data.length).toBe(4 * sheet.image.width * sheet.image.height);
      expect(data.every((v) => v === 0)).toBe(true);
      expect(sheet.generateMipmaps).toBe(false);
    } finally {
      sheet.dispose();
    }
  });

  it('a material registered at mount holds the room light at once, and the first capture does not mark it to be built again', async () => {
    const s = stage(true);
    const mat = new THREE.MeshStandardMaterial();
    try {
      s.gallery.registerMaterial(mat);
      const atMount = mat.envMap;
      expect(atMount).not.toBeNull();
      expect(atMount!.mapping).toBe(THREE.CubeUVReflectionMapping);
      expect((atMount!.image as { height: number }).height).toBe(roomLightSheetHeight(SIZE));
      const versionAtMount = mat.version;

      expect(await s.untilFirstRoomLight()).toBeGreaterThan(0);
      const first = (made.roomLights[0] as THREE.WebGLRenderTarget).texture;
      expect(mat.envMap).toBe(first);
      // The two things three writes into the program are the same before and after: kind and height.
      expect(first.mapping).toBe(atMount!.mapping);
      expect((first.image as { height: number }).height).toBe((atMount!.image as { height: number }).height);
      // ... and the material was not marked for a new program.
      expect(mat.version).toBe(versionAtMount);
      expect(mat.envMapIntensity).toBe(1);
    } finally {
      s.gallery.dispose();
      mat.dispose();
    }
  });

  it('the materials of a gold thing registered at mount hold it too', async () => {
    const s = stage(true);
    const gold = [new THREE.MeshStandardMaterial(), new THREE.MeshStandardMaterial()];
    try {
      s.gallery.registerGoldTarget({ id: 'king_1', object: new THREE.Object3D(), position: [0, -3, -90], materials: gold });
      for (const mat of gold) expect(mat.envMap?.mapping).toBe(THREE.CubeUVReflectionMapping);
      const versions = gold.map((m) => m.version);
      expect(await s.untilFirstRoomLight()).toBeGreaterThan(0);
      expect(gold.map((m) => m.version)).toEqual(versions);
      for (const mat of gold) expect(mat.envMap).toBe((made.roomLights[0] as THREE.WebGLRenderTarget).texture);
    } finally {
      s.gallery.dispose();
      for (const m of gold) m.dispose();
    }
  });

  it('a material that brings its own room light keeps it', () => {
    const s = stage(true);
    const own = new THREE.Texture();
    const mat = new THREE.MeshStandardMaterial({ envMap: own });
    try {
      s.gallery.registerMaterial(mat);
      expect(mat.envMap).toBe(own);
    } finally {
      s.gallery.dispose();
      mat.dispose();
      own.dispose();
    }
  });

  it('no mirror, no sheet: a Gallery set to mirror nothing leaves its materials as they are', () => {
    const gallery = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 0 }, { roomLightFromMount: true });
    const mat = new THREE.MeshStandardMaterial();
    try {
      gallery.registerMaterial(mat);
      expect(mat.envMap).toBeNull();
    } finally {
      gallery.dispose();
      mat.dispose();
    }
  });

  it('the sheet is let go with the capture', () => {
    const s = stage(true);
    const mat = new THREE.MeshStandardMaterial();
    s.gallery.registerMaterial(mat);
    const sheet = mat.envMap!;
    let gone = 0;
    sheet.addEventListener('dispose', () => {
      gone += 1;
    });
    s.gallery.dispose();
    mat.dispose();
    expect(gone).toBe(1);
  });

  it('not asked for, it is as before: no room light until the first capture, and that capture marks the material', async () => {
    const s = stage(undefined);
    const mat = new THREE.MeshStandardMaterial();
    try {
      s.gallery.registerMaterial(mat);
      expect(mat.envMap).toBeNull();
      const versionAtMount = mat.version;
      expect(await s.untilFirstRoomLight()).toBeGreaterThan(0);
      expect(mat.envMap).toBe((made.roomLights[0] as THREE.WebGLRenderTarget).texture);
      expect(mat.version).toBeGreaterThan(versionAtMount);
    } finally {
      s.gallery.dispose();
      mat.dispose();
    }
  });

  it("the game's own capture asks for it", async () => {
    const { readFileSync } = await import('node:fs');
    const { fileURLToPath } = await import('node:url');
    const src = readFileSync(fileURLToPath(new URL('./index.ts', import.meta.url)), 'utf8');
    expect(src).toMatch(/createGalleryEnvCapture\(undefined, \{ roomLightFromMount: true \}\)/);
  });
});
