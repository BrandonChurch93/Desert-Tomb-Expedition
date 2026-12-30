import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 392: Key Room (Area 6) warms on blade-bridge approach before crossing ends', () => {
  it('uploads Area 6 textures 1-per-slice and warms visible+hidden Area 6 meshes in 1x1 4x-MSAA XR target', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(0, -2.0, 50);

    const krGroup = new THREE.Group();
    krGroup.name = 'area_6_keyroom';

    const texA = new THREE.DataTexture(new Uint8Array([255, 200, 150, 255]), 1, 1);
    const texB = new THREE.DataTexture(new Uint8Array([120, 110, 100, 255]), 1, 1);

    // Visible mesh with layers.mask === 1 (ROOM_VISIBILITY.bridge already unmasks keyroom)
    const visibleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: texA }),
    );
    visibleMesh.name = 'keyroom_pedestal_stone';
    visibleMesh.visible = true;
    visibleMesh.layers.mask = 1;

    // Hidden mesh (e.g. keyroom_dust_sheets starts visible = false until torches lit)
    const hiddenMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: texB }),
    );
    hiddenMesh.name = 'keyroom_dust_sheets';
    hiddenMesh.visible = false;
    hiddenMesh.layers.mask = 1;

    krGroup.add(visibleMesh, hiddenMesh);
    const root = new THREE.Group();
    root.add(krGroup);
    scene.add(root);

    const initTexCalls: THREE.Texture[] = [];
    const renderCalls: Array<{ camZ: number; rt: THREE.WebGLRenderTarget | null; hiddenVisAtDraw: boolean }> = [];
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
        renderCalls.push({
          camZ: cam.position.z,
          rt: currentRt,
          hiddenVisAtDraw: hiddenMesh.visible,
        });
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
    engine.keyroomBridgeWarmupQueued = false;
    engine.keyroomBridgeWarmupDone = false;
    engine.keyroomWarmupTexQueue = [];
    engine.keyroomWarmupTexIndex = 0;
    engine.keyroomWarmupMeshQueue = [];
    engine.keyroomWarmupMeshIndex = 0;
    engine.keyroomWarmupCam = null;
    engine.stereoWarmupRt = null;
    engine.pointLightPool = { restore: vi.fn() };
    engine.applyPointLightCullingFor = vi.fn();
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['camp'], visible: ['camp', 'front', 'ramp'] };
    engine.walkSim = { state: { walker: { z: 50 } } };
    engine.blockout = {
      root,
      areas: new Map([['6', { group: krGroup }]]),
    };

    // 1. In Camp (z = 50): Key Room pre-approach warm-up must NOT fire.
    engine.stepDeferredEventWarmup(camera);
    expect(initTexCalls).toHaveLength(0);
    expect(renderCalls).toHaveLength(0);
    expect(engine.keyroomBridgeWarmupQueued).toBe(false);

    // 2. Enter Blade Bridge (standingIn: ['bridge'], z = -56): must upload 2 textures (1 per slice)
    //    and draw both visible (layers.mask=1) and hidden Area 6 meshes in 1x1 4x-MSAA XR target.
    camera.position.set(0, -2.0, -56);
    engine.walkSim.state.walker.z = -56;
    engine.lastRoomVisibility = {
      zone: 'rooms',
      standingIn: ['bridge'],
      visible: ['ramp', 'pillars', 'bridge', 'keyroom'],
    };

    for (let i = 0; i < 12; i++) {
      engine.stepDeferredEventWarmup(camera);
    }

    expect(initTexCalls).toEqual([texA, texB]);
    // Order 402: SLICE_SIZE = 1 warms 1 isolated mesh per slice (2 draws for 2 Area 6 meshes).
    expect(renderCalls).toHaveLength(2);
    expect(renderCalls.every((c) => Math.abs(c.camZ - -64.5) < 1e-3)).toBe(true);
    expect(renderCalls.some((c) => c.hiddenVisAtDraw)).toBe(true);
    expect(renderCalls.every((c) => c.rt !== null && c.rt.samples === 4)).toBe(true);
    expect(renderCalls.every((c) => (c.rt as { isXRRenderTarget?: boolean }).isXRRenderTarget === true)).toBe(true);
    // Hidden mesh visibility restored after warm-up draw
    expect(hiddenMesh.visible).toBe(false);
    expect(engine.keyroomBridgeWarmupDone).toBe(true);
    expect(engine.deferredWarmedMeshes.has(visibleMesh)).toBe(true);
    expect(engine.deferredWarmedMeshes.has(hiddenMesh)).toBe(true);

    // 3. Subsequent frames must not re-draw already warmed Area 6 meshes.
    for (let i = 0; i < 6; i++) {
      engine.stepDeferredEventWarmup(camera);
    }
    expect(renderCalls).toHaveLength(2);
  });
});
