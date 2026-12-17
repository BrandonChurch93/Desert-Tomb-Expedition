import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  ESCAPE_MAP_UPLOAD_FRAME_STRIDE,
  createEscapeStagedMapUploadDriver,
  createEscapeStagedMapUploadQueue,
  measureTexturePixelArea,
} from './stagedMapUpload';

function makeTex(width: number, height: number, name: string): THREE.Texture {
  const tex = new THREE.Texture();
  tex.name = name;
  (tex as { image: unknown }).image = { width, height };
  return tex;
}

describe('escape staged map upload queue (Ruling 538jo Item 3.1)', () => {
  it('uploads largest pixel area first, strictly 1 map per 4 frames, ignoring duplicate frameIds', () => {
    const queue = createEscapeStagedMapUploadQueue();
    expect(ESCAPE_MAP_UPLOAD_FRAME_STRIDE).toBe(4);

    const t128 = makeTex(128, 128, 'm128');
    const t512 = makeTex(512, 512, 'm512');
    const t1024 = makeTex(1024, 1024, 'm1024');
    const t256 = makeTex(256, 256, 'm256');

    expect(measureTexturePixelArea(t1024)).toBe(1024 * 1024);

    const oldMap = makeTex(1, 1, 'old_map');
    const mat = new THREE.MeshStandardMaterial({ map: oldMap });
    const events: string[] = [];

    const renderer = {
      info: { render: { frame: 0 } },
      initTexture: vi.fn((tex: THREE.Texture) => {
        events.push(`init:${tex.name}`);
      }),
    } as unknown as THREE.WebGLRenderer;

    queue.enqueue({
      id: 'm128',
      texture: t128,
      apply: () => {
        events.push('apply:m128');
        mat.map = t128;
      },
    });
    queue.enqueue({
      id: 'm512',
      texture: t512,
      apply: () => {
        events.push('apply:m512');
        mat.map = t512;
      },
    });
    queue.enqueue({
      id: 'm1024',
      texture: t1024,
      apply: () => {
        events.push('apply:m1024');
        mat.map = t1024;
      },
    });
    queue.enqueue({
      id: 'm256',
      texture: t256,
      apply: () => {
        events.push('apply:m256');
        mat.map = t256;
      },
    });

    // Sorted largest-first before any pump
    expect(queue.getPendingIds()).toEqual(['m1024', 'm512', 'm256', 'm128']);
    expect(queue.isEmpty()).toBe(false);
    // Old map stays bound before first upload
    expect(mat.map).toBe(oldMap);

    // Frame 10: first upload (m1024), initTexture runs strictly before apply
    const u0 = queue.pump(renderer, 10);
    expect(u0?.id).toBe('m1024');
    expect(mat.map).toBe(t1024);
    expect(events).toEqual(['init:m1024', 'apply:m1024']);

    // Duplicate call on same frame 10 (e.g. right eye in stereo) is ignored
    expect(queue.pump(renderer, 10)).toBeNull();

    // Frames 11, 12, 13: waiting for 4-frame stride -> no uploads, old/previous map remains non-null
    expect(queue.pump(renderer, 11)).toBeNull();
    expect(queue.pump(renderer, 12)).toBeNull();
    expect(queue.pump(renderer, 13)).toBeNull();
    expect(mat.map).toBe(t1024);

    // Frame 14 (4 frames later): second upload (m512)
    const u1 = queue.pump(renderer, 14);
    expect(u1?.id).toBe('m512');
    expect(mat.map).toBe(t512);

    // Frames 15..17: no uploads; Frame 18: m256
    expect(queue.pump(renderer, 15)).toBeNull();
    expect(queue.pump(renderer, 16)).toBeNull();
    expect(queue.pump(renderer, 17)).toBeNull();
    expect(queue.pump(renderer, 18)?.id).toBe('m256');

    // Frames 19..21: no uploads; Frame 22: m128 -> queue empty
    expect(queue.pump(renderer, 19)).toBeNull();
    expect(queue.pump(renderer, 20)).toBeNull();
    expect(queue.pump(renderer, 21)).toBeNull();
    expect(queue.pump(renderer, 22)?.id).toBe('m128');

    expect(queue.isEmpty()).toBe(true);
    expect(queue.getPendingCount()).toBe(0);
    expect(queue.getUploadedCount()).toBe(4);
    expect(queue.getUploadedIds()).toEqual(['m1024', 'm512', 'm256', 'm128']);

    queue.dispose();
    mat.dispose();
    oldMap.dispose();
    t128.dispose();
    t256.dispose();
    t512.dispose();
    t1024.dispose();
  });

  it('driver skips CubeCamera passes and pumps main-pass frames only', () => {
    const queue = createEscapeStagedMapUploadQueue(4);
    const tex = makeTex(1024, 1024, 'hero_albedo');
    let applied = false;
    queue.enqueue({
      id: 'hero_albedo',
      texture: tex,
      apply: () => {
        applied = true;
      },
    });

    const handle = createEscapeStagedMapUploadDriver(queue);
    const initTexture = vi.fn();
    const renderer = {
      info: { render: { frame: 1 } },
      initTexture,
    } as unknown as THREE.WebGLRenderer;
    const scene = new THREE.Scene();
    const cubeCam = new THREE.PerspectiveCamera();
    (cubeCam as unknown as { isCubeCamera: boolean }).isCubeCamera = true;

    // CubeCamera pass must NOT pump
    handle.driver.onBeforeRender(
      renderer,
      scene,
      cubeCam,
      handle.driver.geometry,
      handle.driver.material as THREE.Material,
      null as unknown as THREE.Group,
    );
    expect(applied).toBe(false);
    expect(queue.isEmpty()).toBe(false);

    // Main camera pass pumps
    const mainCam = new THREE.PerspectiveCamera();
    handle.driver.onBeforeRender(
      renderer,
      scene,
      mainCam,
      handle.driver.geometry,
      handle.driver.material as THREE.Material,
      null as unknown as THREE.Group,
    );
    expect(applied).toBe(true);
    expect(initTexture).toHaveBeenCalledTimes(1);
    expect(queue.isEmpty()).toBe(true);

    handle.dispose();
    queue.dispose();
    tex.dispose();
  });

  it('provides non-null 1x1 neutral fallback textures so hero materials never have a missing map', () => {
    const queue = createEscapeStagedMapUploadQueue();
    const fb = queue.getFallbackTextures();
    expect(fb.albedo).toBeInstanceOf(THREE.DataTexture);
    expect(fb.normal).toBeInstanceOf(THREE.DataTexture);
    expect(fb.orm).toBeInstanceOf(THREE.DataTexture);
    expect(fb.albedo.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(fb.normal.colorSpace).toBe(THREE.NoColorSpace);
    expect(fb.orm.colorSpace).toBe(THREE.NoColorSpace);
    queue.dispose();
  });
});
