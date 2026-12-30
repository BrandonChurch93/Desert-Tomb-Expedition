import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 369: warmupHeadsetAllAreas keeps real color/depth PSO masks and re-warms Gallery after prepareEnvCapture', () => {
  it('never disables colorMask/depthMask during 1x1 warmup renders and re-warms Gallery after env capture', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(20, 0.4, 52);

    const galleryGroup = new THREE.Group();
    galleryGroup.name = 'area_7_gallery';
    const galleryMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xc8a46e }),
    );
    galleryGroup.add(galleryMesh);

    const root = new THREE.Group();
    root.add(galleryGroup);
    scene.add(root);

    const callOrder: string[] = [];
    let zoneCaptureCount = 0;
    const colorMaskCalls: Array<readonly boolean[]> = [];
    const depthMaskCalls: boolean[] = [];

    const fakeGl = {
      COLOR_WRITEMASK: 0x0c23,
      DEPTH_WRITEMASK: 0x0b72,
      getParameter: () => [true, true, true, true],
      colorMask: (r: boolean, g: boolean, b: boolean, a: boolean) => {
        colorMaskCalls.push([r, g, b, a]);
      },
      depthMask: (flag: boolean) => {
        depthMaskCalls.push(flag);
      },
    };

    const viewport = new THREE.Vector4(0, 0, 100, 100);
    const scissor = new THREE.Vector4(0, 0, 100, 100);
    const fakeRenderer = {
      toneMapping: THREE.CustomToneMapping,
      toneMappingExposure: 1,
      autoClear: true,
      shadowMap: { autoUpdate: true },
      getRenderTarget: () => null,
      setRenderTarget: vi.fn(),
      getViewport: (out: THREE.Vector4) => out.copy(viewport),
      setViewport: vi.fn(),
      getScissor: (out: THREE.Vector4) => out.copy(scissor),
      setScissor: vi.fn(),
      getScissorTest: () => false,
      setScissorTest: vi.fn(),
      clearDepth: vi.fn(),
      initTexture: vi.fn(),
      getContext: () => fakeGl,
      compileAsync: vi.fn(async (obj: THREE.Object3D) => {
        if (obj === galleryGroup) callOrder.push('compile:gallery');
      }),
      compile: vi.fn((obj: THREE.Object3D) => {
        if (obj === galleryGroup) callOrder.push('compile:gallery');
      }),
      render: vi.fn((_s: THREE.Scene, cam: THREE.Camera) => {
        if (cam.position.z < -70) {
          callOrder.push('render:galleryWarmupCam');
        } else {
          callOrder.push('render:defaultCam');
        }
      }),
    };

    const fakeEngine = {
      mode: 'live',
      inSession: false,
      renderer: fakeRenderer,
      scene,
      camera,
      sampler: { exposure: 1.0 },
      headsetWarmedObjects: new Set<THREE.Object3D>(),
      builtDuringPrewarm: [],
      headsetAllAreasWarmed: false,
      galleryLightSumWarmed: false,
      deferredEventMeshQueue: [] as Array<{ root: THREE.Object3D; mesh: THREE.Object3D }>,
      deferredEventMeshIndex: 0,
      deferredGalleryEnvPending: false,
      deferredGalleryLightSumPending: false,
      deferredGalleryPostEnvPending: false,
      deferredGalleryPostEnvQueue: [] as THREE.Object3D[],
      deferredGalleryPostEnvIndex: 0,
      deferredEventCooldown: 0,
      deferredGalleryWarmupCam: null as THREE.Camera | null,
      preuploadMeshSlice: (
        Engine.prototype as unknown as { preuploadMeshSlice: (...args: unknown[]) => void }
      ).preuploadMeshSlice,
      engineWarmup: { markPrewarmed: vi.fn() },
      pointLightPool: { restore: vi.fn() },
      applyPointLightCullingFor: vi.fn(),
      blockout: {
        root,
        areas: new Map([['7', { group: galleryGroup }]]),
        toolsGroup: new THREE.Group(),
        waistGearGroup: new THREE.Group(),
        handsPair: { root: new THREE.Group() },
        escapeUnit: null,
        galleryUnit: {
          warmupLightSum: vi.fn(() => {
            callOrder.push('warmupLightSum');
          }),
          prepareEnvCapture: vi.fn(() => {
            zoneCaptureCount += 1;
            callOrder.push('prepareEnvCapture');
          }),
          getEnvCaptureStats: () => ({ zoneCaptureCount }),
          markCubeMaterialsWarmed: vi.fn(),
          warmupFirePointProgram: vi.fn(),
        },
      },
    };

    await Engine.prototype.warmupHeadsetAllAreas.call(fakeEngine);

    // Order 368: prepareEnvCapture is deferred out of pre-Enter-VR warmupHeadsetAllAreas
    // into post-Enter-VR slices so start wait stays fast.
    expect(callOrder.includes('prepareEnvCapture')).toBe(false);

    // Step post-Enter-VR slices until all deferred phases finish.
    fakeEngine.inSession = true;
    const stepDeferred = (
      Engine.prototype as unknown as { stepDeferredEventWarmup: (cam: THREE.Camera) => void }
    ).stepDeferredEventWarmup;
    for (let i = 0; i < 160; i++) {
      stepDeferred.call(fakeEngine, camera);
      await Promise.resolve();
      await Promise.resolve();
    }

    // 1. Never disabled colorMask/depthMask behind Three.js WebGLState
    expect(colorMaskCalls.some((c) => c.every((v) => v === false))).toBe(false);
    expect(depthMaskCalls.some((v) => v === false)).toBe(false);

    // 2. Gallery is 1x1-drawn from galleryWarmupCam AFTER prepareEnvCapture + warmupLightSum
    const envIdx = callOrder.lastIndexOf('prepareEnvCapture');
    const sumIdx = callOrder.lastIndexOf('warmupLightSum');
    const postRenderIdx = callOrder.lastIndexOf('render:galleryWarmupCam');
    expect(envIdx).toBeGreaterThanOrEqual(0);
    expect(sumIdx).toBeGreaterThan(envIdx);
    expect(postRenderIdx).toBeGreaterThan(sumIdx);
  });
});
