import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createEscapeInPassWarmupDriver } from './escapePointLightBudget';
import { createEscapeStagedMapUploadQueue } from './stagedMapUpload';
import { createGalleryEnvCapture, GALLERY_LIGHTING_CONFIG } from '../gallery/lighting';

describe('Order 302: sliced XR warmup for Gallery light sums and Escape textures', () => {
  it('Part 1: GalleryEnvCapture.stepFlushSum runs at most one flush per call and re-arms on resetFlushCursor', () => {
    const cap = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG, mirror: 0 });
    const order: string[] = [];
    cap.registerFlush(() => order.push('arch'));
    cap.registerFlush(() => order.push('king_near'));
    cap.registerFlush(() => order.push('king_far'));

    const renderer = {} as THREE.WebGLRenderer;
    expect(cap.stepFlushSum(renderer)).toBe(true);
    expect(order).toEqual(['arch']);
    expect(cap.stepFlushSum(renderer)).toBe(true);
    expect(order).toEqual(['arch', 'king_near']);
    expect(cap.stepFlushSum(renderer)).toBe(true);
    expect(order).toEqual(['arch', 'king_near', 'king_far']);
    expect(cap.stepFlushSum(renderer)).toBe(false);

    // Re-arm after gallery_kings_near / gallery_kings_far finishes loading
    cap.resetFlushCursor();
    expect(cap.stepFlushSum(renderer)).toBe(true);
    expect(order).toEqual(['arch', 'king_near', 'king_far', 'arch']);

    cap.dispose();
  });

  it('Part 2: Escape in-pass XR warmup queues textures in onBeforeRender without calling initTexture, then uploads 1/frame via pumpXrTextureUpload', () => {
    const scene = new THREE.Scene();
    const escapeGroup = new THREE.Group();
    const texA = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
    const texB = new THREE.DataTexture(new Uint8Array([0, 255, 0, 255]), 1, 1, THREE.RGBAFormat);
    const mat = new THREE.MeshStandardMaterial({ name: 'esc_xr_tex', map: texA, roughnessMap: texB });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    escapeGroup.add(mesh);
    scene.add(escapeGroup);

    const handle = createEscapeInPassWarmupDriver(escapeGroup, {
      minZ: -109.5,
      maxZ: -97.5,
      batchSize: 1,
      jitOffscreen: true,
    });

    const initTexture = vi.fn();
    const compileAsync = vi.fn().mockResolvedValue(undefined);
    const renderer = {
      info: { render: { frame: 1 } },
      xr: { enabled: true, isPresenting: true },
      getRenderTarget: () => null,
      setRenderTarget: vi.fn(),
      compile: vi.fn(),
      compileAsync,
      initTexture,
      render: vi.fn(),
      autoClear: true,
      shadowMap: { enabled: false, autoUpdate: false },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 1.6, -101);
    cam.updateMatrixWorld(true);

    // onBeforeRender compiles async and queues textures, doing 0 sync initTexture calls
    handle.driver.onBeforeRender(
      renderer,
      scene,
      cam,
      handle.driver.geometry,
      handle.driver.material as THREE.Material,
      null as never,
    );
    expect(compileAsync).toHaveBeenCalledTimes(1);
    expect(initTexture).toHaveBeenCalledTimes(0);
    expect(handle.getPendingXrTextureCount()).toBe(2);

    // Post-render pump uploads strictly 1 texture per frame
    expect(handle.pumpXrTextureUpload(renderer)).toBe(true);
    expect(initTexture).toHaveBeenCalledTimes(1);
    expect(initTexture).toHaveBeenNthCalledWith(1, texA);

    expect(handle.pumpXrTextureUpload(renderer)).toBe(true);
    expect(initTexture).toHaveBeenCalledTimes(2);
    expect(initTexture).toHaveBeenNthCalledWith(2, texB);

    expect(handle.pumpXrTextureUpload(renderer)).toBe(false);
    expect(handle.getPendingXrTextureCount()).toBe(0);

    handle.dispose();
    texA.dispose();
    texB.dispose();
    mat.dispose();
  });

  it('Part 3: EscapeStagedMapUploadQueue.pumpNow uploads and applies 1 map immediately with initTexture', () => {
    const queue = createEscapeStagedMapUploadQueue();
    const tex1 = new THREE.DataTexture(new Uint8Array([1, 2, 3, 255]), 1, 1, THREE.RGBAFormat);
    const tex2 = new THREE.DataTexture(new Uint8Array([4, 5, 6, 255]), 1, 1, THREE.RGBAFormat);
    const applied: string[] = [];
    queue.enqueue({ id: 'small', texture: tex1, pixelArea: 256, apply: () => applied.push('small') });
    queue.enqueue({ id: 'large', texture: tex2, pixelArea: 1024, apply: () => applied.push('large') });

    const initTexture = vi.fn();
    const renderer = { initTexture } as unknown as THREE.WebGLRenderer;

    expect(queue.pumpNow(renderer)?.id).toBe('large');
    expect(initTexture).toHaveBeenCalledTimes(1);
    expect(initTexture).toHaveBeenCalledWith(tex2);
    expect(applied).toEqual(['large']);

    expect(queue.pumpNow(renderer)?.id).toBe('small');
    expect(initTexture).toHaveBeenCalledTimes(2);
    expect(initTexture).toHaveBeenCalledWith(tex1);
    expect(applied).toEqual(['large', 'small']);
    expect(queue.isEmpty()).toBe(true);

    queue.dispose();
    tex1.dispose();
    tex2.dispose();
  });
});
