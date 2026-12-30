import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 377: warmupHeadsetAllAreas pre-uploads hidden unlit camp torch flame meshes even when re-hidden during async compile', () => {
  it('uploads hidden torch flame textures and draws flame meshes during 1x1 preupload while keeping culled interior rooms deferred', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(24, 0.4, 53);

    const toolsGroup = new THREE.Group();
    toolsGroup.name = 'tools';
    const flameGroup = new THREE.Group();
    flameGroup.name = 'torch_flame_group';
    flameGroup.visible = false;

    const flameTex = new THREE.DataTexture(new Uint8Array([255, 180, 40, 255]), 1, 1);
    const flameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.2),
      new THREE.MeshBasicMaterial({ map: flameTex }),
    );
    flameMesh.name = 'torch_outer_flame';
    flameMesh.visible = false;
    flameGroup.add(flameMesh);
    toolsGroup.add(flameGroup);

    // Culled interior room (Area 4 Pillars, layers.mask === 0) should stay deferred.
    const pillarsGroup = new THREE.Group();
    pillarsGroup.name = 'area_4_pillars';
    const pillarsTex = new THREE.DataTexture(new Uint8Array([120, 100, 80, 255]), 1, 1);
    const pillarsMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: pillarsTex }),
    );
    pillarsMesh.layers.mask = 0;
    pillarsGroup.add(pillarsMesh);

    const root = new THREE.Group();
    root.add(toolsGroup, pillarsGroup);
    scene.add(root);

    const initTextures: THREE.Texture[] = [];
    let flameVisibleDuringRender = false;
    let pillarsLayerDuringRender = 0;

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
      initTexture: vi.fn((tex: THREE.Texture) => {
        initTextures.push(tex);
      }),
      compileAsync: vi.fn(async () => {
        // Simulate live desktop loop calling syncTools() -> torchAsset.update(t, false)
        // during async compileAsync, flipping the unlit torch flame meshes back to visible=false.
        flameGroup.visible = false;
        flameMesh.visible = false;
      }),
      compile: vi.fn(),
      render: vi.fn(() => {
        if (toolsGroup.visible && flameGroup.visible && flameMesh.visible) {
          flameVisibleDuringRender = true;
        }
        if (pillarsGroup.visible && pillarsMesh.layers.mask !== 0) {
          pillarsLayerDuringRender = pillarsMesh.layers.mask;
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
      galleryLightSumWarmed: true,
      deferredEventMeshQueue: [] as Array<{ root: THREE.Object3D; mesh: THREE.Object3D }>,
      deferredEventMeshIndex: 0,
      deferredGalleryEnvPending: false,
      deferredGalleryLightSumPending: false,
      deferredGalleryPostEnvPending: false,
      deferredGalleryPostEnvQueue: [] as THREE.Object3D[],
      deferredGalleryPostEnvIndex: 0,
      deferredEventCooldown: 0,
      deferredGalleryWarmupCam: null as THREE.Camera | null,
      engineWarmup: { markPrewarmed: vi.fn() },
      pointLightPool: { restore: vi.fn() },
      applyPointLightCullingFor: vi.fn(),
      blockout: {
        root,
        areas: new Map([['4', { group: pillarsGroup }]]),
        toolsGroup,
        waistGearGroup: new THREE.Group(),
        handsPair: { root: new THREE.Group() },
        escapeUnit: null,
        galleryUnit: null,
      },
    };

    await Engine.prototype.warmupHeadsetAllAreas.call(fakeEngine);

    // Unlit camp torch flame texture and VBO/PSO must be pre-uploaded before Enter VR.
    expect(initTextures).toContain(flameTex);
    expect(flameVisibleDuringRender).toBe(true);
    // Visibility must be restored to hidden after warm-up so the unlit torch stays unlit.
    expect(flameGroup.visible).toBe(false);
    expect(flameMesh.visible).toBe(false);

    // Order 402: Culled Area 4 Pillars mesh is also pre-drawn once into the 4x-MSAA headset
    // warmup target via WARMUP_LAYER (1 << 30) to eliminate first-draw driver PSO stalls at
    // Hall of Pillars / Key Room / Gallery entry, and its culled layers.mask === 0 is restored.
    expect(pillarsLayerDuringRender).toBe(1 << 30);
    expect(pillarsMesh.layers.mask).toBe(0);
  });
});
