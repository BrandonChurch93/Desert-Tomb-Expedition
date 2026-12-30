import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

interface RenderRecord {
  target: THREE.WebGLRenderTarget | null;
  camera: THREE.Camera;
  hiddenMatVisibleDuringDraw: boolean;
  culledLayerDuringDraw: number;
}

describe('Order 371: pre-Enter-VR two-eye 4x MSAA stereo warmup behind wait card', () => {
  it('completes all stereo 4x MSAA, hidden-material, culled-layer, and Gallery post-env draws before Enter VR and disposes stereoWarmupRt', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 200);
    camera.position.set(20, 0.4, 52);
    camera.updateMatrixWorld(true);

    const galleryGroup = new THREE.Group();
    galleryGroup.name = 'area_7_gallery';
    const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    const hiddenMat = new THREE.MeshStandardMaterial({ map: tex, visible: false });
    const galleryMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), hiddenMat);
    galleryMesh.visible = false;
    galleryMesh.layers.mask = 0;
    galleryGroup.add(galleryMesh);

    const root = new THREE.Group();
    root.add(galleryGroup);
    scene.add(root);

    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const viewport = new THREE.Vector4(0, 0, 1280, 720);
    const scissor = new THREE.Vector4(0, 0, 1280, 720);
    let scissorTest = false;
    const renders: RenderRecord[] = [];
    const initTextures: THREE.Texture[] = [];
    let zoneCaptureCount = 0;

    const fakeGl = {
      MAX_SAMPLES: 0x8d57,
      getContextAttributes: () => ({ antialias: true, depth: true, stencil: false }),
      getParameter: (p: number) => (p === 0x8d57 ? 4 : 0),
    };

    const fakeRenderer = {
      toneMapping: THREE.CustomToneMapping,
      toneMappingExposure: 1,
      outputColorSpace: THREE.SRGBColorSpace,
      autoClear: true,
      shadowMap: { enabled: false, autoUpdate: true },
      capabilities: { isWebGL2: true },
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t;
      },
      getViewport: (out: THREE.Vector4) => out.copy(viewport),
      setViewport: (x: number | THREE.Vector4, y?: number, w?: number, h?: number) => {
        if (x instanceof THREE.Vector4) viewport.copy(x);
        else viewport.set(x, y ?? 0, w ?? 0, h ?? 0);
      },
      getScissor: (out: THREE.Vector4) => out.copy(scissor),
      setScissor: (x: number | THREE.Vector4, y?: number, w?: number, h?: number) => {
        if (x instanceof THREE.Vector4) scissor.copy(x);
        else scissor.set(x, y ?? 0, w ?? 0, h ?? 0);
      },
      getScissorTest: () => scissorTest,
      setScissorTest: (b: boolean) => {
        scissorTest = b;
      },
      clear: vi.fn(),
      clearDepth: vi.fn(),
      initTexture: (t: THREE.Texture) => {
        initTextures.push(t);
      },
      getContext: () => fakeGl,
      compileAsync: vi.fn(async () => {}),
      compile: vi.fn(),
      render: vi.fn((_s: THREE.Scene, cam: THREE.Camera) => {
        renders.push({
          target: currentTarget,
          camera: cam,
          hiddenMatVisibleDuringDraw: hiddenMat.visible,
          culledLayerDuringDraw: galleryMesh.layers.mask,
        });
      }),
    };

    const fakeEngine: any = {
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
      stereoWarmupRt: null,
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
          warmupLightSum: vi.fn(),
          prepareEnvCapture: vi.fn(() => {
            zoneCaptureCount += 1;
          }),
          getEnvCaptureStats: () => ({ zoneCaptureCount }),
          markCubeMaterialsWarmed: vi.fn(),
          warmupFirePointProgram: vi.fn(),
        },
      },
    };

    await Engine.prototype.warmupHeadsetAllAreas.call(fakeEngine);

    // 1. Zero post-Enter-VR deferred warmup drain exists on Engine.prototype
    expect('stepDeferredEventWarmup' in Engine.prototype).toBe(false);

    // 2. Hidden material texture was uploaded before Enter VR
    expect(initTextures).toContain(tex);

    // 3. Stereo 4x MSAA offscreen RT (8x4) AND default null FBO draws both ran with 2-eye ArrayCamera
    const stereoRtDraws = renders.filter((rec) => rec.target !== null);
    const nullFboDraws = renders.filter((rec) => rec.target === null);
    expect(stereoRtDraws.length).toBeGreaterThan(0);
    expect(nullFboDraws.length).toBeGreaterThan(0);
    for (const rec of stereoRtDraws) {
      expect(rec.target!.width).toBe(8);
      expect(rec.target!.height).toBe(4);
      expect(rec.target!.samples).toBe(4);
      expect(rec.target!.depthBuffer).toBe(true);
      expect(rec.camera).toBeInstanceOf(THREE.ArrayCamera);
      expect((rec.camera as THREE.ArrayCamera).cameras.length).toBe(2);
    }

    // 4. Post-envCapture Gallery draw used doorway z = -70.5, revealed hidden material & culled layer, and restored them
    const galleryCamDraws = renders.filter((rec) => Math.abs(rec.camera.position.z - -70.5) < 1e-3);
    expect(galleryCamDraws.length).toBeGreaterThan(0);
    expect(galleryCamDraws.every((rec) => rec.hiddenMatVisibleDuringDraw)).toBe(true);
    expect(galleryCamDraws.every((rec) => rec.culledLayerDuringDraw === 1)).toBe(true);
    expect(hiddenMat.visible).toBe(false);
    expect(galleryMesh.visible).toBe(false);
    expect(galleryMesh.layers.mask).toBe(0);

    // 5. stereoWarmupRt is disposed before Enter VR
    expect(fakeEngine.stereoWarmupRt).toBeNull();
  });
});
