import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

function makeFakeRenderer(opts: {
  initTextures?: THREE.Texture[];
  onRender?: () => void;
}) {
  const viewport = new THREE.Vector4(0, 0, 100, 100);
  const scissor = new THREE.Vector4(0, 0, 100, 100);
  return {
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
    initTexture: vi.fn((tex: THREE.Texture) => {
      opts.initTextures?.push(tex);
    }),
    compileAsync: vi.fn(async () => {}),
    compile: vi.fn(),
    render: vi.fn(() => {
      opts.onRender?.();
    }),
  };
}

describe('Order 390: camp-first early Enter VR + post-entry sliced interior warmup', () => {
  it('warmupHeadsetCamp warms camp + tools + tomb front and skips interior areas 3..9', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);

    const campGroup = new THREE.Group();
    campGroup.name = 'area_1_camp';
    const campTex = new THREE.DataTexture(new Uint8Array([200, 160, 100, 255]), 1, 1);
    const campMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: campTex }),
    );
    campGroup.add(campMesh);

    const frontGroup = new THREE.Group();
    frontGroup.name = 'area_2_front';
    const frontTex = new THREE.DataTexture(new Uint8Array([180, 150, 90, 255]), 1, 1);
    const frontMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: frontTex }),
    );
    frontGroup.add(frontMesh);

    const toolsGroup = new THREE.Group();
    toolsGroup.name = 'tools';
    const flameGroup = new THREE.Group();
    flameGroup.visible = false;
    const flameTex = new THREE.DataTexture(new Uint8Array([255, 190, 40, 255]), 1, 1);
    const flameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.2),
      new THREE.MeshBasicMaterial({ map: flameTex }),
    );
    flameMesh.visible = false;
    flameGroup.add(flameMesh);
    toolsGroup.add(flameGroup);

    const interiorGroup = new THREE.Group();
    interiorGroup.name = 'area_5_chasm';
    const interiorTex = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1);
    const interiorMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: interiorTex }),
    );
    interiorGroup.add(interiorMesh);

    const root = new THREE.Group();
    root.add(campGroup, frontGroup, toolsGroup, interiorGroup);
    scene.add(root);

    const initTextures: THREE.Texture[] = [];
    const fakeRenderer = makeFakeRenderer({ initTextures });

    const fakeEngine = {
      mode: 'live',
      inSession: false,
      renderer: fakeRenderer,
      scene,
      camera,
      sampler: { exposure: 1.0 },
      headsetWarmedObjects: new Set<THREE.Object3D>(),
      builtDuringPrewarm: [] as THREE.Object3D[],
      headsetAllAreasWarmed: false,
      headsetCampWarmed: false,
      postEntryEnqueuedMeshes: new WeakSet<THREE.Object3D>(),
      postEntryEnqueuedTextures: new WeakSet<THREE.Texture>(),
      stereoWarmupRt: null,
      blockout: {
        root,
        areas: new Map([
          ['1', { group: campGroup }],
          ['2', { group: frontGroup }],
          ['5', { group: interiorGroup }],
        ]),
        toolsGroup,
        waistGearGroup: new THREE.Group(),
        handsPair: { root: new THREE.Group() },
        torchAsset: {
          setFlameVisible: vi.fn(),
        },
        galleryUnit: {
          group: new THREE.Group(),
        },
      },
      ensureStereoWarmupRt: (Engine.prototype as unknown as Record<string, unknown>).ensureStereoWarmupRt,
      collectTargetPreuploadMeshes: (Engine.prototype as unknown as Record<string, unknown>).collectTargetPreuploadMeshes,
      preuploadMeshSlice: (Engine.prototype as unknown as Record<string, unknown>).preuploadMeshSlice,
      preuploadTargetBuffers: (Engine.prototype as unknown as Record<string, unknown>).preuploadTargetBuffers,
      warmupHeadsetCamp: Engine.prototype.warmupHeadsetCamp,
    };

    await fakeEngine.warmupHeadsetCamp();

    expect(fakeEngine.headsetAllAreasWarmed).toBe(false);
    expect(initTextures).toContain(campTex);
    expect(initTextures).toContain(frontTex);
    expect(initTextures).toContain(flameTex);
    expect(initTextures).not.toContain(interiorTex);
    expect(fakeEngine.headsetWarmedObjects.has(campGroup)).toBe(true);
    expect(fakeEngine.headsetWarmedObjects.has(frontGroup)).toBe(true);
    expect(fakeEngine.headsetWarmedObjects.has(interiorGroup)).toBe(false);
  });

  it('enqueuePostEntryEventWarmup feeds room textures/meshes and Gallery phases, and stepDeferredEventWarmup drains across multiple arrivals', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);

    const roomA = new THREE.Group();
    roomA.name = 'area_3_descent';
    const texA = new THREE.DataTexture(new Uint8Array([100, 100, 100, 255]), 1, 1);
    const meshA = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: texA }),
    );
    roomA.add(meshA);

    const galleryGroup = new THREE.Group();
    galleryGroup.name = 'area_7_gallery';
    const texG = new THREE.DataTexture(new Uint8Array([220, 200, 120, 255]), 1, 1);
    const meshG = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: texG }),
    );
    galleryGroup.add(meshG);

    scene.add(roomA, galleryGroup);

    const initTextures: THREE.Texture[] = [];
    let renderCalls = 0;
    const fakeRenderer = makeFakeRenderer({
      initTextures,
      onRender: () => {
        renderCalls += 1;
      },
    });

    const fakeEngine = {
      mode: 'live',
      inSession: true,
      renderer: fakeRenderer,
      scene,
      camera,
      sampler: { exposure: 1.0 },
      engineWarmup: { status: 'idle' },
      headsetAllAreasWarmed: false,
      galleryLightSumWarmed: false,
      deferredEventTexQueue: [] as THREE.Texture[],
      deferredEventTexIndex: 0,
      deferredEventMeshQueue: [] as Array<{ root: THREE.Object3D; mesh: THREE.Object3D; force?: boolean }>,
      deferredEventMeshIndex: 0,
      deferredGalleryScheduled: false,
      deferredGalleryEnvPending: false,
      deferredGalleryLightSumPending: false,
      deferredGalleryPostEnvPending: false,
      deferredGalleryPostEnvQueue: [] as THREE.Object3D[],
      deferredGalleryPostEnvIndex: 0,
      deferredEventCooldown: 0,
      postEntryEnqueuedMeshes: new WeakSet<THREE.Object3D>(),
      postEntryEnqueuedTextures: new WeakSet<THREE.Texture>(),
      stereoWarmupRt: { dispose: vi.fn() },
      blockout: {
        areas: new Map([
          ['3', { group: roomA }],
          ['7', { group: galleryGroup }],
        ]),
        galleryUnit: {
          group: galleryGroup,
          getEnvCaptureStats: vi.fn(() => ({ zoneCaptureCount: 1 })),
          prepareEnvCapture: vi.fn(),
          stepWarmupLightSum: vi.fn(() => false),
          goldMaterials: [],
        },
      },
      applyPointLightCullingFor: vi.fn(),
      pointLightPool: { restore: vi.fn() },
      ensureStereoWarmupRt: vi.fn(() => ({ dispose: vi.fn() })),
      collectTargetPreuploadMeshes: (Engine.prototype as unknown as Record<string, unknown>).collectTargetPreuploadMeshes,
      preuploadMeshSlice: (Engine.prototype as unknown as Record<string, unknown>).preuploadMeshSlice,
      enqueuePostEntryEventWarmup: (Engine.prototype as unknown as Record<string, unknown>).enqueuePostEntryEventWarmup as (obj: THREE.Object3D) => void,
      stepDeferredEventWarmup: (Engine.prototype as unknown as Record<string, unknown>).stepDeferredEventWarmup as () => void,
    };

    // Room A arrives first and drains completely.
    fakeEngine.enqueuePostEntryEventWarmup(roomA);
    expect(fakeEngine.deferredEventTexQueue).toContain(texA);
    expect(fakeEngine.deferredEventMeshQueue.length).toBe(1);

    for (let i = 0; i < 12; i++) {
      fakeEngine.stepDeferredEventWarmup();
      await Promise.resolve();
      await Promise.resolve();
    }
    expect(initTextures).toContain(texA);
    expect(fakeEngine.deferredEventTexQueue.length).toBe(0);
    expect(fakeEngine.deferredEventTexIndex).toBe(0);
    expect(fakeEngine.deferredEventMeshQueue.length).toBe(0);
    expect(fakeEngine.deferredEventMeshIndex).toBe(0);
    // stereoWarmupRt must not be prematurely disposed while interior rooms still arrive.
    expect(fakeEngine.stereoWarmupRt.dispose).not.toHaveBeenCalled();

    // Gallery arrives later: indices were reset so texG + meshG + Gallery phases all run.
    const rendersBeforeGallery = renderCalls;
    fakeEngine.enqueuePostEntryEventWarmup(galleryGroup);
    expect(fakeEngine.deferredGalleryScheduled).toBe(true);
    expect(fakeEngine.deferredGalleryEnvPending).toBe(true);
    expect(fakeEngine.deferredGalleryLightSumPending).toBe(true);
    expect(fakeEngine.deferredGalleryPostEnvPending).toBe(true);

    for (let i = 0; i < 300; i++) {
      fakeEngine.stepDeferredEventWarmup();
      await Promise.resolve();
      await Promise.resolve();
    }
    expect(initTextures).toContain(texG);
    expect(renderCalls).toBeGreaterThan(rendersBeforeGallery);
    expect(fakeEngine.deferredGalleryEnvPending).toBe(false);
    expect(fakeEngine.deferredGalleryLightSumPending).toBe(false);
    expect(fakeEngine.deferredGalleryPostEnvPending).toBe(false);
    expect(fakeEngine.blockout.galleryUnit.stepWarmupLightSum).toHaveBeenCalled();
  });
});
