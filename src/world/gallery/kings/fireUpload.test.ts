import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  allowOneFireUploadThisFrame,
  enqueueFireTextureUpload,
  fireSheetUploadPriority,
  loadFireTexture,
  pendingFireUploadCount,
  pumpFireTextureUpload,
  resetFireUploadQueueForTests,
} from './fireUpload';

describe('Ruling 538hs fireUpload pre-decode & 1-per-frame GPU upload queue', () => {
  afterEach(() => {
    resetFireUploadQueueForTests();
    vi.restoreAllMocks();
  });

  it('orders first-lit wave sheets before second-lit wave and remaining sheets', () => {
    expect(fireSheetUploadPriority('king7/king7_fires_left2.webp', 0)).toBe(0);
    expect(fireSheetUploadPriority('king2/king2_fire_right3.webp', 9)).toBe(0);
    expect(fireSheetUploadPriority('king6/king6_fires_left3.webp', 1)).toBe(0);
    expect(fireSheetUploadPriority('king3/fires_left_3.webp', 1)).toBe(1);
    expect(fireSheetUploadPriority('king3/fires_right_4.webp', 10)).toBe(1);
    expect(fireSheetUploadPriority('king4/fires_left_5.webp', 3)).toBe(2);
  });

  it('uploads at most one fire picture per drawn frame across multiple calls', () => {
    const tLow = new THREE.Texture();
    const tHigh1 = new THREE.Texture();
    const tHigh2 = new THREE.Texture();
    enqueueFireTextureUpload(tLow, 2);
    enqueueFireTextureUpload(tHigh1, 0);
    enqueueFireTextureUpload(tHigh2, 1);

    const uploaded: THREE.Texture[] = [];
    const renderer = {
      info: { render: { frame: 10 } },
      initTexture: (tex: THREE.Texture) => {
        uploaded.push(tex);
      },
    } as unknown as THREE.WebGLRenderer;

    // Frame 10: multiple passes (renderer.info.render.frame advancing) and stereo eyes -> still only 1 upload!
    allowOneFireUploadThisFrame();
    allowOneFireUploadThisFrame(); // idempotent
    expect(pumpFireTextureUpload(renderer)).toBe(true);
    renderer.info.render.frame = 11; // e.g., second EffectComposer pass in same drawn frame
    expect(pumpFireTextureUpload(renderer)).toBe(false);
    expect(pumpFireTextureUpload(renderer)).toBe(false);
    expect(uploaded).toEqual([tHigh1]);
    expect(pendingFireUploadCount()).toBe(2);

    // Next drawn frame: next priority uploads
    allowOneFireUploadThisFrame();
    expect(pumpFireTextureUpload(renderer)).toBe(true);
    expect(uploaded).toEqual([tHigh1, tHigh2]);

    // Next drawn frame: last texture uploads
    allowOneFireUploadThisFrame();
    expect(pumpFireTextureUpload(renderer)).toBe(true);
    expect(uploaded).toEqual([tHigh1, tHigh2, tLow]);
    expect(pendingFireUploadCount()).toBe(0);

    tLow.dispose();
    tHigh1.dispose();
    tHigh2.dispose();
  });

  it('skips disposed textures without consuming the frame upload slot', () => {
    const tDisposed = new THREE.Texture();
    const tAlive = new THREE.Texture();
    enqueueFireTextureUpload(tDisposed, 0);
    enqueueFireTextureUpload(tAlive, 1);
    tDisposed.dispose();

    const uploaded: THREE.Texture[] = [];
    const renderer = {
      info: { render: { frame: 1 } },
      initTexture: (tex: THREE.Texture) => uploaded.push(tex),
    } as unknown as THREE.WebGLRenderer;

    expect(pumpFireTextureUpload(renderer)).toBe(true);
    expect(uploaded).toEqual([tAlive]);
    tAlive.dispose();
  });

  it('uses createImageBitmap with exact orientation/premultiply/colour flags when available', async () => {
    const fakeBlob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' });
    const closed = vi.fn();
    const fakeBitmap = { width: 1024, height: 1024, close: closed };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      blob: async () => fakeBlob,
    } as unknown as Response);
    const origCreate = globalThis.createImageBitmap;
    const createSpy = vi.fn().mockResolvedValue(fakeBitmap);
    (globalThis as unknown as { createImageBitmap: typeof createImageBitmap }).createImageBitmap =
      createSpy as unknown as typeof createImageBitmap;

    try {
      const loader = new THREE.TextureLoader();
      loader.manager.setURLModifier((u) => u.replace('assets/', 'assets-playable/'));
      const tex = await loadFireTexture(loader, 'assets/gallery/kings/king7/king7_fires_left2.webp', {
        priority: 0,
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledWith(expect.stringContaining('assets-playable/gallery/kings/king7/king7_fires_left2.webp'));
      loader.manager.setURLModifier((u) => u);
      expect(createSpy).toHaveBeenCalledWith(fakeBlob, {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      });
      expect(tex.image).toBe(fakeBitmap);
      expect(tex.flipY).toBe(false);
      expect(tex.premultiplyAlpha).toBe(false);
      expect(tex.colorSpace).toBe(THREE.NoColorSpace);
      expect(pendingFireUploadCount()).toBe(1);

      tex.dispose();
      expect(closed).toHaveBeenCalledTimes(1);
    } finally {
      (globalThis as unknown as { createImageBitmap?: typeof createImageBitmap }).createImageBitmap = origCreate;
    }
  });

  it('falls back to TextureLoader + img.decode() when createImageBitmap is unavailable', async () => {
    const origCreate = globalThis.createImageBitmap;
    (globalThis as unknown as { createImageBitmap?: typeof createImageBitmap }).createImageBitmap = undefined;
    try {
      const decode = vi.fn().mockResolvedValue(undefined);
      const fakeTex = new THREE.Texture({ width: 512, height: 512, decode } as unknown as HTMLImageElement);
      const loader = {
        loadAsync: vi.fn().mockResolvedValue(fakeTex),
      } as unknown as THREE.TextureLoader;

      const tex = await loadFireTexture(loader, 'assets/gallery/kings/king6/king6_fires_left2.webp', {
        priority: 0,
      });
      expect(loader.loadAsync).toHaveBeenCalledTimes(1);
      expect(decode).toHaveBeenCalledTimes(1);
      expect(tex.flipY).toBe(false);
      expect(tex.premultiplyAlpha).toBe(false);
      expect(tex.colorSpace).toBe(THREE.NoColorSpace);
      tex.dispose();
    } finally {
      (globalThis as unknown as { createImageBitmap?: typeof createImageBitmap }).createImageBitmap = origCreate;
    }
  });
});
