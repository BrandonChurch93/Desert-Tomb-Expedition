import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';

describe('Order 400: Night escape warms start-of-escape and night canyon mouth before they trigger', () => {
  it('warms Area 9 escape collapse rubble/dust/sky before lift_mask and warms night canyon mouth under night fog on run-out', () => {
    const scene = new THREE.Scene();
    scene.fog = null;
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(0, -1.5, -96.0);

    const escapeGroup = new THREE.Group();
    escapeGroup.name = 'area_9_escape';

    const rubbleTex = new THREE.DataTexture(new Uint8Array([180, 150, 110, 255]), 1, 1);
    const dustTex = new THREE.DataTexture(new Uint8Array([210, 190, 160, 255]), 1, 1);
    const skyTex = new THREE.DataTexture(new Uint8Array([12, 20, 42, 255]), 1, 1);
    const canyonWallTex = new THREE.DataTexture(new Uint8Array([165, 132, 96, 255]), 1, 1);

    // Falling rubble InstancedMesh (Order 394 instanceFrustumCull handles it; count must stay intact)
    const fallingRubble = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: rubbleTex }),
      6,
    );
    fallingRubble.name = 'escape_falling_rubble_blocks';
    fallingRubble.visible = false;

    const dustSheets = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshStandardMaterial({ map: dustTex, transparent: true }),
    );
    dustSheets.name = 'escape_dust_sheets';
    dustSheets.visible = false;

    const nightSkyDome = new THREE.Mesh(
      new THREE.SphereGeometry(50, 8, 8),
      new THREE.MeshBasicMaterial({ map: skyTex }),
    );
    nightSkyDome.name = 'escape_night_sky_dome';
    nightSkyDome.visible = false;

    const starfieldGeom = new THREE.BufferGeometry();
    starfieldGeom.setAttribute('position', new THREE.Float32BufferAttribute([0, 10, 20], 3));
    const starfield = new THREE.Points(
      starfieldGeom,
      new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(0.0);}', fragmentShader: 'void main(){gl_FragColor=vec4(1.0);}' }),
    );
    starfield.name = 'escape_night_starfield';
    starfield.visible = false;

    escapeGroup.add(fallingRubble, dustSheets, nightSkyDome, starfield);

    const area2Group = new THREE.Group();
    area2Group.name = 'area_2_front';
    const frontCanyonWall = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 1),
      new THREE.MeshStandardMaterial({ map: canyonWallTex }),
    );
    frontCanyonWall.name = 'front_slot_canyon_walls';
    area2Group.add(frontCanyonWall);

    const area1Group = new THREE.Group();
    area1Group.name = 'area_1_camp';
    const campCanyonWall = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 1),
      new THREE.MeshStandardMaterial(),
    );
    campCanyonWall.name = 'camp_cliff_ridge';
    area1Group.add(campCanyonWall);

    const root = new THREE.Group();
    root.add(escapeGroup, area2Group, area1Group);
    scene.add(root);

    const initTexCalls: THREE.Texture[] = [];
    const renderCalls: Array<{
      camZ: number;
      rt: THREE.WebGLRenderTarget | null;
      fogHex: number | null;
      rubbleVisAtDraw: boolean;
      skyVisAtDraw: boolean;
    }> = [];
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
      render: vi.fn((s: THREE.Scene, cam: THREE.Camera) => {
        renderCalls.push({
          camZ: cam.position.z,
          rt: currentRt,
          fogHex: s.fog instanceof THREE.Fog ? s.fog.color.getHex() : null,
          rubbleVisAtDraw: fallingRubble.visible,
          skyVisAtDraw: nightSkyDome.visible,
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
    engine.escapeStartWarmupQueued = false;
    engine.escapeStartWarmupDone = false;
    engine.escapeStartWarmupTexQueue = [];
    engine.escapeStartWarmupTexIndex = 0;
    engine.escapeStartWarmupMeshQueue = [];
    engine.escapeStartWarmupMeshIndex = 0;
    engine.escapeStartWarmupCam = null;
    engine.escapeNightCanyonWarmedMeshes = new WeakSet<THREE.Object3D>();
    engine.escapeNightCanyonWarmupQueued = false;
    engine.escapeNightCanyonWarmupDone = false;
    engine.escapeNightCanyonTexQueue = [];
    engine.escapeNightCanyonTexIndex = 0;
    engine.escapeNightCanyonMeshQueue = [];
    engine.escapeNightCanyonMeshIndex = 0;
    engine.escapeNightCanyonWarmupCam = null;
    engine.escapeNightCanyonWarmupFog = null;
    engine.stereoWarmupRt = null;
    engine.pointLightPool = { restore: vi.fn() };
    engine.applyPointLightCullingFor = vi.fn();
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['gallery'], visible: ['gallery'] };
    engine.walkSim = { state: { walker: { z: -96.0 }, mechanisms: { escapeActive: false } } };
    engine.blockout = {
      root,
      escapeUnit: { group: escapeGroup },
      areas: new Map([
        ['1', { group: area1Group }],
        ['2', { group: area2Group }],
        ['9', { group: escapeGroup }],
      ]),
    };

    // 1. During Gallery scorpion fight (z = -96.0, not in burial, escapeActive = false): must NOT fire.
    engine.stepDeferredEventWarmup(camera);
    expect(initTexCalls).toHaveLength(0);
    expect(renderCalls).toHaveLength(0);
    expect(engine.escapeStartWarmupQueued).toBe(false);

    // 2. Past scorpion fight / approaching Burial (z = -100, before lift_mask): Phase A must upload
    //    escape textures 1-per-slice and draw hidden rubble/dust/sky/starfield in 4x-MSAA slices.
    camera.position.set(0, -1.5, -100.0);
    engine.walkSim.state.walker.z = -100.0;
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['burial'], visible: ['gallery', 'burial'] };

    for (let i = 0; i < 20; i++) {
      engine.stepDeferredEventWarmup(camera);
    }

    expect(initTexCalls).toEqual([rubbleTex, dustTex, skyTex]);
    expect(renderCalls).toHaveLength(4); // 4 meshes, 1 mesh per slice (never stacking 2 program links)
    expect(renderCalls[0]!.camZ).toBeCloseTo(-104.0, 3);
    expect(renderCalls[0]!.rubbleVisAtDraw).toBe(true);
    expect(renderCalls[2]!.skyVisAtDraw).toBe(true);
    expect(renderCalls[0]!.rt).not.toBeNull();
    expect(renderCalls[0]!.rt!.samples).toBe(4);
    expect((renderCalls[0]!.rt as { isXRRenderTarget?: boolean }).isXRRenderTarget).toBe(true);
    // Visibility & InstancedMesh.count (Order 394 compatibility) remain intact after warm-up
    expect(fallingRubble.visible).toBe(false);
    expect(fallingRubble.count).toBe(6);
    expect(dustSheets.visible).toBe(false);
    expect(nightSkyDome.visible).toBe(false);
    expect(engine.escapeStartWarmupDone).toBe(true);
    expect(engine.escapeNightCanyonWarmupQueued).toBe(false);

    // 3. During escape run-out (escapeActive = true, approaching Key Room / Bridge at z = -75):
    //    Phase B must upload canyonWallTex and draw escape + named night-hooked canyon walls under
    //    night fog (0x091120) with the canyon-mouth camera (z = 16.98), restoring scene.fog after.
    const lateNightTex = new THREE.DataTexture(new Uint8Array([20, 30, 60, 255]), 1, 1);
    (nightSkyDome.material as THREE.MeshBasicMaterial).map = lateNightTex;

    engine.walkSim.state.mechanisms.escapeActive = true;
    engine.walkSim.state.walker.z = -75.0;
    camera.position.set(0, -1.5, -75.0);
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['keyroom'], visible: ['keyroom', 'bridge'] };

    for (let i = 0; i < 32; i++) {
      engine.stepDeferredEventWarmup(camera);
    }

    expect(initTexCalls).toEqual([rubbleTex, dustTex, skyTex, lateNightTex, canyonWallTex]);
    // 4 slices for escapeGroup + 1 slice for front_slot_canyon_walls + 1 slice for camp_cliff_ridge = 6
    expect(renderCalls).toHaveLength(10);
    for (const call of renderCalls.slice(4)) {
      expect(call.camZ).toBeCloseTo(16.98, 2);
      expect(call.fogHex).toBe(0x091120);
    }
    expect(scene.fog).toBeNull(); // restored cleanly
    expect(engine.escapeNightCanyonWarmupDone).toBe(true);
    expect(engine.escapeNightCanyonWarmedMeshes.has(nightSkyDome)).toBe(true);
    expect(engine.escapeNightCanyonWarmedMeshes.has(frontCanyonWall)).toBe(true);
    expect(engine.escapeNightCanyonWarmedMeshes.has(campCanyonWall)).toBe(true);
  });

  it('Order 412: waits for isEscapeReady, drains staged maps 1-per-slice before compiling, and warms post-map material versions', async () => {
    const { Engine } = await import('./engine');
    const proto = Engine.prototype as unknown as {
      stepDeferredEventWarmup: (cam: THREE.Camera) => void;
      stepEscapeStartWarmup: (cam: THREE.Camera, sliceSize: number) => boolean;
      stepEscapeNightCanyonWarmup: (cam: THREE.Camera, sliceSize: number) => boolean;
      preuploadMeshSlice: (
        root: THREE.Object3D,
        meshes: readonly THREE.Object3D[],
        cam: THREE.Camera,
        overrideFog?: THREE.Fog | null,
      ) => void;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);
    camera.position.set(0, -1.5, -80.0);

    const escapeGroup = new THREE.Group();
    escapeGroup.name = 'escape_area';
    escapeGroup.visible = false;
    scene.add(escapeGroup);

    const fallingBlocksMat = new THREE.MeshStandardMaterial({ color: 0xbba07a });
    const fallingBlocksMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), fallingBlocksMat);
    fallingBlocksMesh.name = 'falling_blocks_hero';

    const stagedTexA = new THREE.Texture({ width: 16, height: 16 } as HTMLImageElement);
    const stagedTexB = new THREE.Texture({ width: 16, height: 16 } as HTMLImageElement);
    let ready = false;
    const pendingMaps: Array<() => void> = [
      () => {
        fallingBlocksMat.map = stagedTexA;
        fallingBlocksMat.needsUpdate = true;
      },
      () => {
        fallingBlocksMat.roughnessMap = stagedTexB;
        fallingBlocksMat.needsUpdate = true;
      },
    ];
    let stepMapCalls = 0;
    const renderedMatVersions: number[] = [];

    const renderer = {
      initTexture: () => {},
      getViewport: () => new THREE.Vector4(0, 0, 1, 1),
      setViewport: () => {},
      getScissor: () => new THREE.Vector4(0, 0, 1, 1),
      setScissor: () => {},
      getScissorTest: () => false,
      setScissorTest: () => {},
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      clear: () => {},
      clearDepth: () => {},
      getContext: () => ({
        getContextAttributes: () => ({ antialias: true, depth: true, stencil: false }),
      }),
      render: () => {
        renderedMatVersions.push(fallingBlocksMat.version);
      },
      xr: { enabled: false },
      toneMapping: THREE.NoToneMapping,
      capabilities: { isWebGL2: true, maxSamples: 4 },
    } as unknown as THREE.WebGLRenderer;

    const engine = Object.create(proto);
    engine.scene = scene;
    engine.camera = camera;
    engine.renderer = renderer;
    engine.sampler = { exposure: 1 };
    engine.deferredEventCooldown = 0;
    engine.deferredEventTexQueue = [];
    engine.deferredEventTexIndex = 0;
    engine.deferredEventMeshQueue = [];
    engine.deferredEventMeshIndex = 0;
    engine.deferredUploadedTextures = new WeakSet<THREE.Texture>();
    // Simulate mesh having already been warmed in an earlier phase BEFORE staged maps mutated its material.
    engine.deferredWarmedMeshes = new WeakSet<THREE.Object3D>([fallingBlocksMesh]);
    engine.deferredGalleryEnvPending = false;
    engine.deferredGalleryPostEnvPending = false;
    engine.deferredGalleryPostEnvQueue = [];
    engine.deferredGalleryPostEnvIndex = 0;
    engine.tombSealWarmupDone = true;
    engine.keyroomBridgeWarmupDone = true;
    engine.escapeStartWarmupQueued = false;
    engine.escapeStartWarmupDone = false;
    engine.escapeStartWarmupTexQueue = [];
    engine.escapeStartWarmupTexIndex = 0;
    engine.escapeStartWarmupMeshQueue = [];
    engine.escapeStartWarmupMeshIndex = 0;
    engine.escapeStartWarmupCam = null;
    engine.escapeStartWarmedKeys = new Set<string>();
    engine.escapeNightCanyonWarmupQueued = false;
    engine.escapeNightCanyonWarmupDone = false;
    engine.escapeNightCanyonTexQueue = [];
    engine.escapeNightCanyonTexIndex = 0;
    engine.escapeNightCanyonMeshQueue = [];
    engine.escapeNightCanyonMeshIndex = 0;
    engine.escapeNightCanyonWarmupCam = null;
    engine.escapeNightCanyonWarmedMeshes = new WeakSet<THREE.Object3D>();
    engine.headsetAllAreasWarmed = false;
    engine.stereoWarmupRt = null;
    engine.applyPointLightCullingFor = () => {};
    engine.pointLightPool = { restore: () => {} };
    engine.lastRoomVisibility = { zone: 'rooms', standingIn: ['gallery'], visible: ['gallery'] };
    engine.walkSim = {
      state: {
        walker: { z: -80.0 },
        mechanisms: { escapeActive: false, pillarsOilLit: true, sarcophagusLidOpenProgress: 1 },
      },
    };
    engine.blockout = {
      areas: new Map(),
      escapeUnit: {
        group: escapeGroup,
        isEscapeReady: () => ready,
        isMapUploadQueueEmpty: () => pendingMaps.length === 0,
        stepMapUpload: () => {
          const next = pendingMaps.shift();
          if (!next) return false;
          stepMapCalls += 1;
          next();
          return true;
        },
      },
    };

    // Before isEscapeReady() resolves, Phase 6 must wait without marking warmup done.
    for (let i = 0; i < 6; i++) {
      engine.stepDeferredEventWarmup(camera);
    }
    expect(engine.escapeStartWarmupQueued).toBe(false);
    expect(engine.escapeStartWarmupDone).toBe(false);
    expect(stepMapCalls).toBe(0);
    expect(renderedMatVersions).toEqual([]);

    // Now async escapeReady finishes and attaches the real falling_blocks hero mesh.
    escapeGroup.add(fallingBlocksMesh);
    ready = true;
    const preMapVersion = fallingBlocksMat.version;

    // Step slices: 2 staged map slices (1 per slice), then textures, then 1 mesh compile slice.
    for (let i = 0; i < 16; i++) {
      engine.stepDeferredEventWarmup(camera);
    }

    expect(stepMapCalls).toBe(2);
    expect(pendingMaps).toHaveLength(0);
    expect(engine.escapeStartWarmupDone).toBe(true);
    // Mesh MUST be rendered AFTER both staged maps incremented material.version, even though it was in deferredWarmedMeshes!
    expect(renderedMatVersions).toEqual([preMapVersion + 2]);
  });
});
