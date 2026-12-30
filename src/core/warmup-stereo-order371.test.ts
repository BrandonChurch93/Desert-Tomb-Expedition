import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 371: post-Enter-VR Dig Camp drain warms Front, Gallery (incl. hidden materials), and night-escape outdoor targets into a two-eye 4x MSAA stereo target', () => {
  it('draws every deferred slice with a 2-eye ArrayCamera into a 4x MSAA WebGLRenderTarget and disposes it when done', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(20, 0.4, 52);

    const makeAreaGroup = (name: string, hiddenMat = false) => {
      const g = new THREE.Group();
      g.name = name;
      const mat = new THREE.MeshStandardMaterial({ color: 0xc8a46e });
      if (hiddenMat) mat.visible = false;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
      mesh.name = `${name}_mesh`;
      g.add(mesh);
      return { g, mat, mesh };
    };

    const camp = makeAreaGroup('area_1_camp');
    const front = makeAreaGroup('area_2_front');
    const ramp = makeAreaGroup('area_3_ramp');
    ramp.mesh.layers.mask = 0;
    const gallery = makeAreaGroup('area_7_gallery', true);
    const escapeObj = makeAreaGroup('escape_unit');

    const root = new THREE.Group();
    root.add(camp.g, front.g, ramp.g, gallery.g, escapeObj.g);
    scene.add(root);

    let escapeActive = false;
    let escapeProgress = 0;
    let zoneCaptureCount = 0;
    let currentTarget: THREE.WebGLRenderTarget | null = null;

    const events: Array<{
      inSession: boolean;
      samples: number | null;
      isArrayCamera: boolean;
      eyes: number;
      nightEscape: boolean;
      frontVisible: boolean;
      campVisible: boolean;
      galleryMatVisible: boolean;
      camZ: number;
    }> = [];

    const fakeGl = {
      MAX_SAMPLES: 0x8d57,
      getContextAttributes: () => ({ antialias: true, depth: true, stencil: false }),
      getParameter: (pname: number) => (pname === 0x8d57 ? 4 : null),
    };

    const viewport = new THREE.Vector4(0, 0, 100, 100);
    const scissor = new THREE.Vector4(0, 0, 100, 100);
    const fakeRenderer = {
      toneMapping: THREE.CustomToneMapping,
      toneMappingExposure: 1,
      outputColorSpace: THREE.SRGBColorSpace,
      autoClear: true,
      capabilities: { isWebGL2: true },
      shadowMap: { autoUpdate: true },
      xr: { enabled: false, isPresenting: false },
      getRenderTarget: () => currentTarget,
      setRenderTarget: vi.fn((rt: THREE.WebGLRenderTarget | null) => {
        currentTarget = rt;
      }),
      getViewport: (out: THREE.Vector4) => out.copy(viewport),
      setViewport: vi.fn(),
      getScissor: (out: THREE.Vector4) => out.copy(scissor),
      setScissor: vi.fn(),
      getScissorTest: () => false,
      setScissorTest: vi.fn(),
      clear: vi.fn(),
      clearDepth: vi.fn(),
      initTexture: vi.fn(),
      getContext: () => fakeGl,
      compileAsync: vi.fn(async () => {}),
      compile: vi.fn(),
      render: vi.fn((_s: THREE.Scene, cam: THREE.Camera) => {
        const isArrayCamera = Boolean((cam as THREE.ArrayCamera).isArrayCamera);
        events.push({
          inSession: fakeEngine.inSession,
          samples: currentTarget ? currentTarget.samples : null,
          isArrayCamera,
          eyes: isArrayCamera ? (cam as THREE.ArrayCamera).cameras.length : 1,
          nightEscape: escapeActive,
          frontVisible: front.g.visible,
          campVisible: camp.g.visible,
          galleryMatVisible: gallery.mat.visible,
          camZ: cam.position.z,
        });
      }),
    };

    const fakeEngine = {
      mode: 'live',
      inSession: false,
      renderer: fakeRenderer,
      scene,
      camera,
      sampler: { exposure: 1.0 },
      walkSim: null,
      headsetWarmedObjects: new Set<THREE.Object3D>(),
      builtDuringPrewarm: [],
      headsetAllAreasWarmed: false,
      galleryLightSumWarmed: false,
      deferredEventMeshQueue: [] as Array<{ root: THREE.Object3D; mesh: THREE.Object3D; force?: boolean }>,
      deferredEventMeshIndex: 0,
      deferredGalleryEnvPending: false,
      deferredGalleryLightSumPending: false,
      deferredGalleryPostEnvPending: false,
      deferredGalleryPostEnvQueue: [] as THREE.Object3D[],
      deferredGalleryPostEnvIndex: 0,
      deferredNightEscapePending: false,
      deferredNightEscapeQueue: [] as Array<{ root: THREE.Object3D; mesh: THREE.Object3D }>,
      deferredNightEscapeIndex: 0,
      deferredEventCooldown: 0,
      deferredGalleryWarmupCam: null as THREE.Camera | null,
      stereoWarmupRt: null as THREE.WebGLRenderTarget | null,
      preuploadMeshSlice: (
        Engine.prototype as unknown as { preuploadMeshSlice: (...args: unknown[]) => void }
      ).preuploadMeshSlice,
      engineWarmup: { markPrewarmed: vi.fn() },
      pointLightPool: { restore: vi.fn() },
      applyPointLightCullingFor: vi.fn(),
      blockout: {
        root,
        areas: new Map([
          ['1', { group: camp.g }],
          ['2', { group: front.g }],
          ['3', { group: ramp.g }],
          ['7', { group: gallery.g }],
        ]),
        toolsGroup: new THREE.Group(),
        waistGearGroup: new THREE.Group(),
        handsPair: { root: new THREE.Group() },
        escapeUnit: {
          group: escapeObj.g,
          isActive: () => escapeActive,
          getEscapeProgress: () => escapeProgress,
          setActive: (v: boolean) => { escapeActive = v; },
          setEscapeProgress: (v: number) => { escapeProgress = v; },
          update: () => {},
        },
        galleryUnit: {
          warmupLightSum: vi.fn(),
          stepWarmupLightSum: vi.fn(() => false),
          prepareEnvCapture: vi.fn(() => { zoneCaptureCount += 1; }),
          getEnvCaptureStats: () => ({ zoneCaptureCount }),
          markCubeMaterialsWarmed: vi.fn(),
          warmupFirePointProgram: vi.fn(),
        },
      },
    };

    await Engine.prototype.warmupHeadsetAllAreas.call(fakeEngine);

    // Run post-Enter-VR Dig Camp drain until all phases finish.
    fakeEngine.inSession = true;
    fakeRenderer.xr.enabled = true;
    fakeRenderer.xr.isPresenting = true;
    const stepDeferred = (
      Engine.prototype as unknown as { stepDeferredEventWarmup: (cam: THREE.Camera) => void }
    ).stepDeferredEventWarmup;
    for (let i = 0; i < 64; i++) {
      stepDeferred.call(fakeEngine, camera);
    }

    const postEvents = events.filter((e) => e.inSession);
    expect(postEvents.length).toBeGreaterThan(0);

    // 1. Every post-Enter-VR warmup draw uses a 2-eye ArrayCamera
    expect(postEvents.every((e) => e.isArrayCamera && e.eyes === 2)).toBe(true);

    // 2. Drawn into a 4x MSAA stereo WebGLRenderTarget
    const msaaPost = postEvents.filter((e) => e.samples === 4);
    expect(msaaPost.length).toBeGreaterThan(0);

    // 3. Area 2 (front) was drawn in the post-Enter-VR drain even though visible: true
    expect(msaaPost.some((e) => !e.nightEscape && e.frontVisible)).toBe(true);

    // 4. Hidden Gallery material was revealed during Phase 4 stereo draw and restored afterward
    expect(msaaPost.some((e) => e.camZ < -70 && e.galleryMatVisible)).toBe(true);
    expect(gallery.mat.visible).toBe(false);

    // 5. Phase 5 warmed camp and front under nightEscape into the 4x MSAA stereo target and restored state
    expect(msaaPost.some((e) => e.nightEscape && e.campVisible)).toBe(true);
    expect(msaaPost.some((e) => e.nightEscape && e.frontVisible)).toBe(true);
    expect(escapeActive).toBe(false);

    // 6. stereoWarmupRt is disposed once all phases finish and currentTarget restored
    expect(fakeEngine.stereoWarmupRt).toBeNull();
    expect(currentTarget).toBeNull();
  });
});
