import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 401: Tomb Front seal, open doorway, Entry Ramp, and through-doorway Pillars warm before seal opens', () => {
  it('uploads textures 1-per-slice and warms Area 2 hidden, Area 3 all, and Area 4 doorway-sightline meshes in 1x1 4x-MSAA XR target', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(0, 0.4, 50);

    const frontGroup = new THREE.Group();
    frontGroup.name = 'area_2_front';
    const rampGroup = new THREE.Group();
    rampGroup.name = 'area_3_ramp';
    const pillarsGroup = new THREE.Group();
    pillarsGroup.name = 'area_4_pillars';

    const texFrontHidden = new THREE.DataTexture(new Uint8Array([255, 220, 160, 255]), 1, 1);
    const texRamp = new THREE.DataTexture(new Uint8Array([180, 150, 120, 255]), 1, 1);
    const texPillarsDoorway = new THREE.DataTexture(new Uint8Array([120, 100, 90, 255]), 1, 1);
    const texPillarsOffAxis = new THREE.DataTexture(new Uint8Array([50, 50, 50, 255]), 1, 1);

    const frontVisible = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff }),
    );
    frontVisible.name = 'front_cliff_visible';
    frontVisible.visible = true;
    frontVisible.layers.mask = 1;

    const frontHidden = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: texFrontHidden }),
    );
    frontHidden.name = 'front_open_door_fx';
    frontHidden.visible = false;
    frontHidden.layers.mask = 1;
    frontGroup.add(frontVisible, frontHidden);

    const rampMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial({ map: texRamp }),
    );
    rampMesh.name = 'ramp_floor_slab';
    rampMesh.visible = true;
    rampMesh.layers.mask = 1; // AT_TOMB_DOOR already unmasks ramp
    rampGroup.add(rampMesh);

    const pillarsDoorway = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial({ map: texPillarsDoorway }),
    );
    pillarsDoorway.name = 'pillars_center_column';
    pillarsDoorway.position.set(1, -2, -25);
    pillarsDoorway.layers.mask = 0;

    const pillarsOffAxis = new THREE.Mesh(
      new THREE.BoxGeometry(2, 2, 2),
      new THREE.MeshStandardMaterial({ map: texPillarsOffAxis }),
    );
    pillarsOffAxis.name = 'pillars_far_side_prop';
    pillarsOffAxis.position.set(20, -2, -25);
    pillarsOffAxis.layers.mask = 0;
    pillarsGroup.add(pillarsDoorway, pillarsOffAxis);

    const root = new THREE.Group();
    root.add(frontGroup, rampGroup, pillarsGroup);
    scene.add(root);
    scene.updateMatrixWorld(true);

    const initTexCalls: THREE.Texture[] = [];
    const renderCalls: Array<{ camZ: number; rt: THREE.WebGLRenderTarget | null }> = [];
    let currentRt: THREE.WebGLRenderTarget | null = null;
    const viewport = new THREE.Vector4(0, 0, 100, 100);
    const scissor = new THREE.Vector4(0, 0, 100, 100);

    const fakeRenderer = {
      capabilities: { isWebGL2: true, maxSamples: 4 },
      outputColorSpace: THREE.SRGBColorSpace,
      toneMapping: THREE.CustomToneMapping,
      toneMappingExposure: 1,
      autoClear: true,
      shadowMap: { autoUpdate: true },
      xr: { enabled: true, isPresenting: true },
      getRenderTarget: () => currentRt,
      setRenderTarget: vi.fn((rt: THREE.WebGLRenderTarget | null) => {
        currentRt = rt;
      }),
      getViewport: (out: THREE.Vector4) => out.copy(viewport),
      setViewport: vi.fn(),
      getScissor: (out: THREE.Vector4) => out.copy(scissor),
      setScissor: vi.fn(),
      getScissorTest: () => false,
      setScissorTest: vi.fn(),
      clear: vi.fn(),
      clearDepth: vi.fn(),
      initTexture: vi.fn((tex: THREE.Texture) => {
        initTexCalls.push(tex);
      }),
      getContext: () => ({
        getContextAttributes: () => ({ antialias: true, depth: true, stencil: false }),
      }),
      render: vi.fn((_s: THREE.Scene, cam: THREE.Camera) => {
        renderCalls.push({ camZ: cam.position.z, rt: currentRt });
      }),
    };

    const engine = Object.create(Engine.prototype) as any;
    engine.scene = scene;
    engine.camera = camera;
    engine.renderer = fakeRenderer;
    engine.sampler = { exposure: 1 };
    engine.deferredEventTexQueue = [];
    engine.deferredEventTexIndex = 0;
    engine.deferredEventMeshQueue = [];
    engine.deferredEventMeshIndex = 0;
    engine.deferredGalleryEnvPending = false;
    engine.deferredGalleryLightSumPending = false;
    engine.deferredGalleryPostEnvPending = false;
    engine.deferredGalleryPostEnvQueue = [];
    engine.deferredGalleryPostEnvIndex = 0;
    engine.deferredEventCooldown = 0;
    engine.deferredGalleryWarmupCam = null;
    engine.deferredWarmedMeshes = new WeakSet<THREE.Object3D>();
    engine.deferredUploadedTextures = new WeakSet<THREE.Texture>();
    engine.tombSealWarmupQueued = false;
    engine.tombSealWarmupDone = false;
    engine.tombSealWarmupTexQueue = [];
    engine.tombSealWarmupTexIndex = 0;
    engine.tombSealWarmupMeshQueue = [];
    engine.tombSealWarmupMeshIndex = 0;
    engine.tombSealWarmupCam = null;
    engine.stereoWarmupRt = null;
    engine.headsetAllAreasWarmed = true;
    engine.pointLightPool = { restore: vi.fn() };
    engine.applyPointLightCullingFor = vi.fn();
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['camp'], visible: ['camp', 'front', 'ramp'] };
    engine.walkSim = { state: { walker: { z: 50 } } };
    engine.blockout = {
      root,
      areas: new Map([
        ['2', { group: frontGroup }],
        ['3', { group: rampGroup }],
        ['4', { group: pillarsGroup }],
      ]),
    };

    // 1. In Dig Camp (z = 50): tomb seal warm-up must NOT fire yet.
    engine.stepDeferredEventWarmup(camera);
    expect(initTexCalls).toHaveLength(0);
    expect(renderCalls).toHaveLength(0);
    expect(engine.tombSealWarmupQueued).toBe(false);

    // 2. Approaching Tomb Front (z = 14): warms Area 2 hidden + Area 3 all + Area 4 doorway-sightline.
    camera.position.set(0, 0.4, 14);
    engine.walkSim.state.walker.z = 14;
    engine.lastRoomVisibility = {
      zone: 'rooms',
      standingIn: ['front'],
      visible: ['camp', 'front', 'ramp'],
    };

    for (let i = 0; i < 20; i++) {
      engine.stepDeferredEventWarmup(camera);
    }

    expect(initTexCalls).toEqual([texFrontHidden, texRamp, texPillarsDoorway]);
    expect(renderCalls).toHaveLength(3); // 1 batch per area root (front, ramp, pillars)
    expect(renderCalls[0]!.camZ).toBeCloseTo(4.5, 3);
    expect(renderCalls[0]!.rt).not.toBeNull();
    expect(renderCalls[0]!.rt!.samples).toBe(4);
    expect((renderCalls[0]!.rt as { isXRRenderTarget?: boolean }).isXRRenderTarget).toBe(true);
    expect(frontHidden.visible).toBe(false);
    expect(engine.tombSealWarmupDone).toBe(true);
    expect(engine.deferredWarmedMeshes.has(frontHidden)).toBe(true);
    expect(engine.deferredWarmedMeshes.has(frontVisible)).toBe(false);
    expect(engine.deferredWarmedMeshes.has(rampMesh)).toBe(true);
    expect(engine.deferredWarmedMeshes.has(pillarsDoorway)).toBe(true);
    expect(engine.deferredWarmedMeshes.has(pillarsOffAxis)).toBe(false);

    // 3. Subsequent frames must not re-draw already-warmed meshes.
    for (let i = 0; i < 6; i++) {
      engine.stepDeferredEventWarmup(camera);
    }
    expect(renderCalls).toHaveLength(3);
  });
});
