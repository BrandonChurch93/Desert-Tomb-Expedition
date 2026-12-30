import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Engine } from './engine';
import { createInitialMechanismState } from '../scenes/mechanisms';
import { ALL_TOOL_IDS } from '../hands/tools';

function makeRenderer(onRender?: (scene: THREE.Scene, cam: THREE.Camera) => void) {
  const viewport = new THREE.Vector4(0, 0, 100, 100);
  const scissor = new THREE.Vector4(0, 0, 100, 100);
  return {
    xr: { enabled: false, isPresenting: true },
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
    clear: vi.fn(),
    initTexture: vi.fn(),
    render: vi.fn((scene: THREE.Scene, cam: THREE.Camera) => {
      onRender?.(scene, cam);
    }),
  };
}

describe('Order 402 + 395: event-paused isolated warm-up + hands-only warm-up & culling', () => {
  it('isWarmupPausedForEvent pauses during active events, after transitions, and on over-budget frames', () => {
    const m = createInitialMechanismState(42);
    const fake: any = {
      walkSim: {
        state: {
          elapsedSeconds: 20,
          walker: { x: 0, y: 0, z: 40, yaw: 0 },
          mechanisms: m,
        },
      },
      lastWarmupEventSig: '',
      warmupEventHoldFrames: 0,
      lastSessionRenderMs: 8,
    };
    const isPaused = () => (Engine.prototype as any).isWarmupPausedForEvent.call(fake);

    // Quiet camp stretch
    expect(isPaused()).toBe(false);

    // Active front door opening
    m.tombDoorOpenProgress = 0.4;
    expect(isPaused()).toBe(true);
    m.tombDoorOpenProgress = 1;
    // Post-event quiet hold stays active
    expect(isPaused()).toBe(true);
    fake.warmupEventHoldFrames = 0;
    expect(isPaused()).toBe(false);

    // Discrete transition (pillarsOilLit) arms hold
    m.pillarsOilLit = true;
    expect(isPaused()).toBe(true);
    fake.warmupEventHoldFrames = 0;
    expect(isPaused()).toBe(false);

    // Blade bridge crossing zone (-55.8..-63.2) pauses, quiet approach (-52) does not
    fake.walkSim.state.walker.z = -52;
    expect(isPaused()).toBe(false);
    fake.walkSim.state.walker.z = -58;
    expect(isPaused()).toBe(true);
    fake.walkSim.state.walker.z = -52;
    fake.warmupEventHoldFrames = 0;
    expect(isPaused()).toBe(false);

    // Escape run keeps warm-up enabled so stepEscapeNightCanyonWarmup finishes before canyon mouth
    m.escapeActive = true;
    expect(isPaused()).toBe(true);
    fake.warmupEventHoldFrames = 0;
    expect(isPaused()).toBe(false);
    m.escapeActive = false;
    isPaused();
    fake.warmupEventHoldFrames = 0;
    expect(isPaused()).toBe(false);

    // Normal T4 XR stereo frame (22 ms) does not starve warm-up; over-budget (> 40 ms) pauses
    fake.lastSessionRenderMs = 22;
    expect(isPaused()).toBe(false);
    fake.lastSessionRenderMs = 45;
    expect(isPaused()).toBe(true);
    fake.lastSessionRenderMs = 10;
    expect(isPaused()).toBe(false);
  });

  it('preuploadMeshSlice isolates only the target mesh and active lights via WARMUP_LAYER', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    const root = new THREE.Group();
    const targetMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const bystanderMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const siblingRoom = new THREE.Group();
    const siblingLight = new THREE.PointLight(0xffffff, 1, 10);
    const siblingMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    siblingRoom.add(siblingLight, siblingMesh);
    root.add(targetMesh, bystanderMesh);
    scene.add(root, siblingRoom);

    let targetRendered = false;
    let bystanderRendered = false;
    let siblingMeshRendered = false;
    let lightRendered = false;

    const renderer = makeRenderer((_sc, cam) => {
      targetRendered = targetMesh.layers.test(cam.layers);
      bystanderRendered = bystanderMesh.layers.test(cam.layers);
      siblingMeshRendered = siblingMesh.layers.test(cam.layers);
      lightRendered = siblingLight.layers.test(cam.layers);
    });

    const fake: any = {
      renderer,
      scene,
      camera,
      sampler: { exposure: 1 },
      stereoWarmupRt: null,
      deferredWarmedMeshes: new WeakSet<THREE.Object3D>(),
      applyPointLightCullingFor: vi.fn(),
    };

    (Engine.prototype as any).preuploadMeshSlice.call(fake, root, [targetMesh], camera);

    expect(targetRendered).toBe(true);
    expect(lightRendered).toBe(true);
    expect(bystanderRendered).toBe(false);
    expect(siblingMeshRendered).toBe(false);
    // Layers restored after slice
    expect(camera.layers.mask).toBe(1);
    expect(targetMesh.layers.mask).toBe(1);
    expect(siblingLight.layers.mask).toBe(1);
    expect(fake.deferredWarmedMeshes.has(targetMesh)).toBe(true);
  });

  it('enqueuePostEntryEventWarmup puts hidden/flame/oil meshes ahead of static stone meshes', () => {
    const group = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    stone.name = 'pillars_stone_wall';
    const flame = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    flame.name = 'pillars_oil_flame';
    flame.visible = false;
    group.add(stone, flame);

    const fake: any = {
      blockout: { areas: new Map(), galleryUnit: null },
      deferredEventTexQueue: [],
      deferredEventMeshQueue: [],
      postEntryEnqueuedMeshes: new WeakSet(),
      postEntryEnqueuedTextures: new WeakSet(),
      deferredWarmedMeshes: new WeakSet(),
      deferredUploadedTextures: new WeakSet(),
      deferredGalleryScheduled: false,
    };

    (Engine.prototype as any).enqueuePostEntryEventWarmup.call(fake, group);
    expect(fake.deferredEventMeshQueue.map((e: any) => e.mesh.name)).toEqual([
      'pillars_oil_flame',
      'pillars_stone_wall',
    ]);
  });

  it('warmupHandsAndToolsInHand warms prompt sprites, torch/prybar grips, and restores state', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    const handsRoot = new THREE.Group();
    handsRoot.visible = false;
    const leftRoot = new THREE.Group();
    const leftMount = new THREE.Group();
    leftRoot.add(leftMount);
    const rightRoot = new THREE.Group();
    const rightMount = new THREE.Group();
    rightRoot.add(rightMount);
    handsRoot.add(leftRoot, rightRoot);

    const toolsGroup = new THREE.Group();
    const torchObj = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.1), new THREE.MeshBasicMaterial());
    torchObj.position.set(1, 2, 3);
    const pryObj = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), new THREE.MeshBasicMaterial());
    pryObj.position.set(4, 5, 6);
    toolsGroup.add(torchObj, pryObj);
    scene.add(handsRoot, toolsGroup);

    let leftGrip = 'relaxed';
    let rightGrip = 'relaxed';
    const startMpfbLoad = vi.fn(async () => {});
    const prewarmPrompts = vi.fn(() => true);
    const preuploadMeshSlice = vi.fn();

    const fake: any = {
      inSession: false,
      scene,
      camera,
      preuploadMeshSlice,
      blockout: {
        handsPair: {
          root: handsRoot,
          startMpfbLoad,
          left: {
            root: leftRoot,
            toolMount: leftMount,
            get grip() { return leftGrip; },
            setGrip: vi.fn((p: string) => { leftGrip = p; }),
          },
          right: {
            root: rightRoot,
            toolMount: rightMount,
            get grip() { return rightGrip; },
            setGrip: vi.fn((p: string) => { rightGrip = p; }),
          },
        },
        toolMeshes: new Map<string, THREE.Object3D>([
          ['torch', torchObj],
          ['prybar', pryObj],
        ]),
        prewarmHandTrackingPromptSprites: prewarmPrompts,
      },
    };

    const renderer = makeRenderer();
    await (Engine.prototype as any).warmupHandsAndToolsInHand.call(fake, renderer);

    expect(startMpfbLoad).toHaveBeenCalledTimes(1);
    expect(prewarmPrompts).toHaveBeenCalledWith(renderer);
    expect(preuploadMeshSlice).toHaveBeenCalledTimes(1);
    // Original state restored
    expect(leftGrip).toBe('relaxed');
    expect(rightGrip).toBe('relaxed');
    expect(handsRoot.visible).toBe(false);
    expect(torchObj.parent).toBe(toolsGroup);
    expect(pryObj.parent).toBe(toolsGroup);
    expect(torchObj.position.x).toBe(1);
    expect(pryObj.position.x).toBe(4);
  });

  it('placeSessionHands hides forearm for out-of-view hand behind head while keeping held torch lit', () => {
    const handsRoot = new THREE.Group();
    const leftRoot = new THREE.Group();
    const leftForearm = new THREE.Group();
    const leftMount = new THREE.Group();
    leftRoot.add(leftForearm, leftMount);
    const rightRoot = new THREE.Group();
    const rightForearm = new THREE.Group();
    const rightMount = new THREE.Group();
    rightRoot.add(rightForearm, rightMount);
    handsRoot.add(leftRoot, rightRoot);

    const toolsGroup = new THREE.Group();
    const torchObj = new THREE.Group();
    toolsGroup.add(torchObj);

    const inventory: Record<string, { location: string }> = {};
    const positions: Record<string, [number, number, number]> = {};
    for (const id of ALL_TOOL_IDS) {
      inventory[id] = { location: id === 'torch' ? 'other_hand' : 'world' };
      positions[id] = [0, 0, 0];
    }

    const fake: any = {
      handCullHeadFwd: new THREE.Vector3(),
      handCullDelta: new THREE.Vector3(),
      handCullHeadQuat: new THREE.Quaternion(),
      walkSim: {
        state: {
          mechanisms: { treasuryJewelTaken: false },
          tools: {
            inventory,
            positions,
          },
        },
      },
      blockout: {
        handsPair: {
          root: handsRoot,
          left: { root: leftRoot, forearm: leftForearm, toolMount: leftMount, setGrip: vi.fn() },
          right: { root: rightRoot, forearm: rightForearm, toolMount: rightMount, setGrip: vi.fn() },
        },
        toolMeshes: new Map([['torch', torchObj]]),
        toolsGroup,
        jewelMesh: null,
      },
    };

    // Head looking toward -Z; right hand empty & well behind head (+Z), left hand holding torch behind head (+Z)
    (Engine.prototype as any).placeSessionHands.call(
      fake,
      { x: 0, y: 0, z: 50, yaw: 0 },
      {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        right: { position: [0.2, 1.3, 0.55], quaternion: [0, 0, 0, 1] },
        left: { position: [-0.2, 1.3, 0.55], quaternion: [0, 0, 0, 1] },
      },
    );

    // Empty off-screen right hand hides its forearm
    expect(rightForearm.visible).toBe(false);
    // Left hand holds the torch: forearm stays visible so palm->toolMount->torch_point_light stay lit
    expect(leftForearm.visible).toBe(true);
    expect(leftRoot.visible).toBe(true);
    expect(torchObj.parent).toBe(leftMount);
    expect(torchObj.visible).toBe(true);
  });

  it('preuploadMeshSlice uses non-blocking 2-stage compileAsync -> 4x-MSAA draw gate during inSession', async () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    const root = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    mesh.visible = false;
    root.add(mesh);
    scene.add(root);

    let resolveCompile!: () => void;
    const compileAsync = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveCompile = resolve;
        }),
    );
    const render = vi.fn();
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const rt = new THREE.WebGLRenderTarget(1, 1);
    (rt as { isXRRenderTarget?: boolean }).isXRRenderTarget = true;

    const fake: any = {
      inSession: true,
      scene,
      camera: cam,
      sampler: { exposure: 1.0 },
      stereoWarmupRt: rt,
      deferredWarmedMeshes: new WeakSet<THREE.Object3D>(),
      deferredUploadedTextures: new WeakSet<THREE.Texture>(),
      deferredEventCooldown: 0,
      deferredEventTexQueue: [],
      deferredEventTexIndex: 0,
      deferredEventMeshQueue: [{ root, mesh, force: true }],
      deferredEventMeshIndex: 0,
      pendingSliceCompile: null,
      blockout: { areas: new Map(), galleryUnit: null },
      pointLightPool: { restore: vi.fn() },
      applyPointLightCullingFor: vi.fn(),
      preuploadMeshSlice: (Engine.prototype as any).preuploadMeshSlice,
      renderer: {
        xr: { enabled: true },
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        autoClear: true,
        shadowMap: { autoUpdate: true },
        getRenderTarget: () => currentTarget,
        setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
          currentTarget = t;
        },
        getViewport: (v: THREE.Vector4) => v.set(0, 0, 100, 100),
        setViewport: vi.fn(),
        getScissor: (v: THREE.Vector4) => v.set(0, 0, 100, 100),
        setScissor: vi.fn(),
        getScissorTest: () => false,
        setScissorTest: vi.fn(),
        clear: vi.fn(),
        compileAsync,
        render,
      },
    };

    // Frame 1: dispatches compileAsync without synchronous render
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(compileAsync).toHaveBeenCalledTimes(1);
    expect(render).toHaveBeenCalledTimes(0);
    expect(fake.pendingSliceCompile).not.toBeNull();

    // Frame 2 (still compiling): 0 ms no-op, still no synchronous render
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(render).toHaveBeenCalledTimes(0);

    // Background KHR_parallel_shader_compile finishes
    resolveCompile();
    await new Promise((r) => setTimeout(r, 0));

    // Frame 3: completes fast 4x-MSAA draw against already-linked program
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(render).toHaveBeenCalledTimes(1);
    expect(fake.pendingSliceCompile).toBeNull();
    expect(fake.deferredWarmedMeshes.has(mesh)).toBe(true);
  });

  it('Order 424: preuploadMeshSlice prefers r.compile() + 24-frame waitFrames, pre-compiles DoubleSide BackSide pass, and skips waitFrames for shared materials', () => {
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    const root = new THREE.Group();
    const sharedMat = new THREE.MeshStandardMaterial({ transparent: true, side: THREE.DoubleSide });
    const meshA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    const meshB = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    root.add(meshA, meshB);
    scene.add(root);

    const compiledSides: THREE.Side[] = [];
    const compile = vi.fn(() => {
      compiledSides.push(sharedMat.side);
    });
    const compileAsync = vi.fn();
    const render = vi.fn();
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const fake: any = {
      scene,
      inSession: true,
      blockout: { areas: new Map() },
      sampler: { exposure: 1 },
      stereoWarmupRt: new THREE.WebGLRenderTarget(1, 1),
      deferredEventTexQueue: [],
      deferredEventTexIndex: 0,
      deferredEventMeshQueue: [
        { root, mesh: meshA, force: true },
        { root, mesh: meshB, force: true },
      ],
      deferredEventMeshIndex: 0,
      deferredEventCooldown: 0,
      pendingSliceCompile: null,
      deferredUploadedTextures: new WeakSet(),
      deferredWarmedMeshes: new WeakSet(),
      deferredCompiledMaterials: new WeakMap(),
      escapeNightCanyonWarmedMeshes: new WeakSet(),
      applyPointLightCullingFor: vi.fn(),
      preuploadMeshSlice: (Engine.prototype as any).preuploadMeshSlice,
      renderer: {
        xr: { enabled: true },
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1,
        autoClear: true,
        shadowMap: { autoUpdate: true },
        getRenderTarget: () => currentTarget,
        setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
          currentTarget = t;
        },
        getViewport: (v: THREE.Vector4) => v.set(0, 0, 100, 100),
        setViewport: vi.fn(),
        getScissor: (v: THREE.Vector4) => v.set(0, 0, 100, 100),
        setScissor: vi.fn(),
        getScissorTest: () => false,
        setScissorTest: vi.fn(),
        clear: vi.fn(),
        compile,
        compileAsync,
        render,
      },
    };

    // Frame 1: dispatches r.compile() for BOTH BackSide (FLIP_SIDED) and DoubleSide, never compileAsync
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(compile).toHaveBeenCalledTimes(2);
    expect(compiledSides).toEqual([THREE.BackSide, THREE.DoubleSide]);
    expect(sharedMat.side).toBe(THREE.DoubleSide);
    expect(compileAsync).toHaveBeenCalledTimes(0);
    expect(render).toHaveBeenCalledTimes(0);
    expect(fake.pendingSliceCompile?.waitFrames).toBe(24);

    // Next 24 frames decrement waitFrames with 0 renders
    for (let i = 0; i < 24; i++) {
      (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    }
    expect(render).toHaveBeenCalledTimes(0);

    // Simulate >= 450 ms wall-clock GPU link completion, then Frame 26 draws meshA
    fake.pendingSliceCompile.compiledAtMs -= 500;
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(render).toHaveBeenCalledTimes(1);
    expect(fake.deferredWarmedMeshes.has(meshA)).toBe(true);

    // Cooldown frame
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(render).toHaveBeenCalledTimes(1);

    // Next frame: meshB shares already-compiled sharedMat -> draws immediately without another compile/wait
    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(compile).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(2);
    expect(fake.deferredWarmedMeshes.has(meshB)).toBe(true);
  });

  it('Order 424: stepDeferredEventWarmup drains deferredGalleryLightSumPending ahead of deferredEventMeshQueue only after deferredGalleryEnvPending finishes', () => {
    const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    const root = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    root.add(mesh);

    const stepWarmupLightSum = vi.fn(() => false);
    const preuploadMeshSlice = vi.fn();
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const fake: any = {
      blockout: { areas: new Map(), galleryUnit: { stepWarmupLightSum } },
      deferredGalleryEnvPending: false,
      deferredGalleryLightSumPending: true,
      deferredEventTexQueue: [],
      deferredEventTexIndex: 0,
      deferredEventMeshQueue: [{ root, mesh, force: true }],
      deferredEventMeshIndex: 0,
      deferredEventCooldown: 0,
      pendingSliceCompile: null,
      deferredUploadedTextures: new WeakSet(),
      deferredWarmedMeshes: new WeakSet(),
      escapeNightCanyonWarmedMeshes: new WeakSet(),
      preuploadMeshSlice,
      renderer: {
        xr: { enabled: true },
        getRenderTarget: () => currentTarget,
        setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
          currentTarget = t;
        },
        getViewport: (v: THREE.Vector4) => v.set(0, 0, 100, 100),
      },
    };

    (Engine.prototype as any).stepDeferredEventWarmup.call(fake, cam);
    expect(stepWarmupLightSum).toHaveBeenCalledTimes(1);
    expect(fake.deferredGalleryLightSumPending).toBe(false);
    expect(preuploadMeshSlice).toHaveBeenCalledTimes(0);
  });
});
