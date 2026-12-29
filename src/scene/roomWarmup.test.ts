import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  buildEscapeHeroBootWarmupProxies,
  collectWarmupMeshesForAreas,
  EngineWarmupQueue,
  ESCAPE_K14_WARMUP_AREAS,
  initializeObjectTextures,
  isTextureReadyForUpload,
  PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
  RoomWarmupQueue,
  visibleLightSignature,
  type WarmupRendererLike,
} from './roomWarmup';
import { ScorpionRig } from '../creatures/scorpion';

function makeWorld() {
  const world = new THREE.Group();
  const makeArea = (id: string, mats: THREE.Material[], nestedAreaTag = false) => {
    const g = new THREE.Group();
    if (!nestedAreaTag) g.userData.areaId = id;
    mats.forEach((m, idx) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);
      mesh.name = `area_${id}_mesh_${idx}`;
      if (nestedAreaTag) mesh.userData.areaId = id;
      // Simulate roomCulling.ts hiding behind-the-door rooms via layers.mask = 0
      mesh.layers.mask = 0;
      g.add(mesh);
    });
    world.add(g);
    return g;
  };

  const sharedMat = new THREE.MeshStandardMaterial({ color: 0xaa8866 });
  const mat6 = new THREE.MeshStandardMaterial({ color: 0x6688aa });
  const mat7 = new THREE.MeshStandardMaterial({ color: 0x88aa66 });
  const mat8 = new THREE.MeshStandardMaterial({ color: 0xaa6688 });

  const g5 = makeArea('5', [sharedMat, sharedMat]);
  const g6 = makeArea('6', [mat6, sharedMat]);
  const g7 = makeArea('7', [mat7], true); // Nested userData.areaId (like Gallery)
  const g8 = makeArea('8', [mat8]);
  return { world, g5, g6, g7, g8 };
}

describe('RoomWarmupQueue (Ruling 529d Part A)', () => {
  it('collects one representative mesh per unique material across direct and nested areaIds', () => {
    const { world } = makeWorld();
    const collected = collectWarmupMeshesForAreas(world, ['5', '6', '7', '8']);
    expect(collected).toHaveLength(4);
    expect(collected.map((m) => m.name)).toEqual([
      'area_5_mesh_0',
      'area_6_mesh_0',
      'area_7_mesh_0',
      'area_8_mesh_0',
    ]);
  });

  it('temporarily matches camera.layers.mask during compileAsync and restores mask & visible identically', () => {
    const { world, g5, g6, g7, g8 } = makeWorld();
    const scene = new THREE.Scene();
    scene.add(world);
    scene.add(new THREE.PointLight(0xffffff, 1, 10));
    const camera = new THREE.PerspectiveCamera();

    const observedMasksDuringCompile: number[] = [];
    const compileAsync = vi.fn().mockImplementation((obj: THREE.Object3D) => {
      observedMasksDuringCompile.push(obj.layers.mask);
      return Promise.resolve(obj);
    });
    const compile = vi.fn();
    const renderer = { compile, compileAsync };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 2);

    const r1 = q.step(renderer, scene, camera, world);
    expect(r1).toEqual({ compiledThisFrame: 2, remaining: 2, done: false });
    expect(compileAsync).toHaveBeenCalledTimes(2);

    const r2 = q.step(renderer, scene, camera, world);
    expect(r2).toEqual({ compiledThisFrame: 2, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(4);

    // Every culled mesh had camera.layers.mask (1) during compileAsync
    expect(observedMasksDuringCompile).toEqual([1, 1, 1, 1]);

    // And every mesh's layer mask is restored to 0 afterwards, and no .visible was mutated
    for (const g of [g5, g6, g7, g8]) {
      expect(g.visible).toBe(true);
      for (const child of g.children) {
        expect(child.layers.mask).toBe(0);
        expect(child.visible).toBe(true);
      }
    }

    // Subsequent frame is a no-op once done
    const r3 = q.step(renderer, scene, camera, world);
    expect(r3).toEqual({ compiledThisFrame: 0, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(4);
  });

  it('re-queues if the visible light signature changes', () => {
    const { world } = makeWorld();
    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera();
    const compileAsync = vi.fn().mockResolvedValue(undefined);
    const renderer = { compile: vi.fn(), compileAsync };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 10);
    expect(q.step(renderer, scene, camera, world).done).toBe(true);
    expect(compileAsync).toHaveBeenCalledTimes(4);

    const beforeSig = visibleLightSignature(scene);
    scene.add(new THREE.PointLight(0xffaa44, 1, 10));
    expect(visibleLightSignature(scene)).not.toBe(beforeSig);

    const after = q.step(renderer, scene, camera, world);
    expect(after).toEqual({ compiledThisFrame: 4, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(8);
  });

  it('picks up newly mounted deferred meshes once the initial queue finishes without recompiling prior meshes', () => {
    const { world } = makeWorld();
    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera();
    const compileAsync = vi.fn().mockResolvedValue(undefined);
    const renderer = { compile: vi.fn(), compileAsync };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 10);
    expect(q.step(renderer, scene, camera, world)).toEqual({ compiledThisFrame: 4, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(4);

    // Mount a deferred Burial mesh after the initial queue completed
    const lateGroup = new THREE.Group();
    lateGroup.userData.areaId = '8';
    const lateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xddbb66 }),
    );
    lateMesh.name = 'burial_late_mesh';
    lateMesh.layers.mask = 0;
    lateGroup.add(lateMesh);
    world.add(lateGroup);

    const rLate = q.step(renderer, scene, camera, world);
    expect(rLate).toEqual({ compiledThisFrame: 1, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(5);
    expect(compileAsync).toHaveBeenLastCalledWith(lateMesh, camera, scene);
    expect(lateMesh.layers.mask).toBe(0);

    // Subsequent step is a no-op
    expect(q.step(renderer, scene, camera, world)).toEqual({ compiledThisFrame: 0, remaining: 0, done: true });
    expect(compileAsync).toHaveBeenCalledTimes(5);
  });

  it('initializes textures and runs 4x4 offscreen JIT draw for newly compiled programs without toggling light or mesh visibility', () => {
    const { world, g5 } = makeWorld();
    const m5 = g5.children[0] as THREE.Mesh;
    const tex = new THREE.Texture();
    tex.image = { width: 4, height: 4 };
    (m5.material as THREE.MeshStandardMaterial).map = tex;

    const scene = new THREE.Scene();
    const pt = new THREE.PointLight(0xffffff, 1);
    pt.layers.mask = 1;
    scene.add(pt);
    scene.add(world);
    const origOnBefore = vi.fn();
    const origOnAfter = vi.fn();
    scene.onBeforeRender = origOnBefore;
    scene.onAfterRender = origOnAfter;

    const camera = new THREE.PerspectiveCamera();
    camera.layers.mask = 1;
    const programs: unknown[] = [];
    const initTexture = vi.fn();
    let activeTarget: THREE.WebGLRenderTarget | null = null;
    const renderCalls: Array<{ target: THREE.WebGLRenderTarget | null; camMask: number; lightMask: number; objMask: number }> = [];
    const renderer = {
      info: { programs },
      compile: vi.fn(),
      compileAsync: vi.fn().mockImplementation(async () => {
        programs.push({});
      }),
      initTexture,
      getRenderTarget: () => activeTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        activeTarget = t;
      },
      render: vi.fn().mockImplementation((_s: THREE.Object3D, c: THREE.Camera) => {
        renderCalls.push({
          target: activeTarget,
          camMask: c.layers.mask,
          lightMask: pt.layers.mask,
          objMask: m5.layers.mask,
        });
      }),
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
    };

    const q = new RoomWarmupQueue(['5'], 2);
    q.step(renderer, scene, camera, world);

    expect(initTexture).toHaveBeenCalledWith(tex);
    expect(renderCalls).toHaveLength(1);
    expect(renderCalls[0].target).not.toBeNull();
    expect(renderCalls[0].target!.width).toBe(4);
    expect(renderCalls[0].target!.height).toBe(4);
    expect((renderCalls[0].lightMask & renderCalls[0].camMask) !== 0).toBe(true);
    expect((renderCalls[0].objMask & renderCalls[0].camMask) !== 0).toBe(true);
    // Everything restored cleanly
    expect(activeTarget).toBeNull();
    expect(pt.layers.mask).toBe(1);
    expect(pt.visible).toBe(true);
    expect(m5.layers.mask).toBe(0);
    expect(m5.visible).toBe(true);
    expect(m5.frustumCulled).toBe(true);
    expect(scene.onBeforeRender).toBe(origOnBefore);
    expect(scene.onAfterRender).toBe(origOnAfter);
  });

  it('re-queues warmed objects when async textures finish loading or material version changes, and pre-warms named hidden meshes', () => {
    const { world, g5 } = makeWorld();
    const m5 = g5.children[0] as THREE.Mesh;
    const mat5 = m5.material as THREE.MeshStandardMaterial;
    const asyncTex = new THREE.Texture();
    // Image not ready yet on first step
    mat5.map = asyncTex;

    const beamGroup = new THREE.Group();
    beamGroup.userData.areaId = '4';
    const hiddenBeam = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffdd88 }),
    );
    hiddenBeam.name = 'pillars_mirror_beams';
    hiddenBeam.visible = false;
    beamGroup.add(hiddenBeam);
    world.add(beamGroup);

    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera();
    const initTexture = vi.fn();
    const compileAsync = vi.fn().mockResolvedValue(undefined);
    let activeTarget: THREE.WebGLRenderTarget | null = null;
    const render = vi.fn();
    const renderer = {
      info: { programs: [{}] }, // already populated -> progsAfter === progsBefore
      compile: vi.fn(),
      compileAsync,
      initTexture,
      getRenderTarget: () => activeTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        activeTarget = t;
      },
      render,
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
    };

    const q = new RoomWarmupQueue(['5', '6', '7', '8'], 6, ['pillars_mirror_beams']);
    const r1 = q.step(renderer, scene, camera, world);
    expect(r1.compiledThisFrame).toBe(5);
    expect(initTexture).not.toHaveBeenCalled();
    // Even though progsAfter === progsBefore, jitWarmedKeys still triggered the 4x4 PSO JIT draw
    expect(render).toHaveBeenCalledTimes(1);
    // Named hidden mesh visibility is restored identically
    expect(hiddenBeam.visible).toBe(false);

    // Async texture finishes loading later -> queue re-warms m5 and initializes asyncTex
    asyncTex.image = { width: 8, height: 8 };
    const r2 = q.step(renderer, scene, camera, world);
    expect(r2.compiledThisFrame).toBe(1);
    expect(initTexture).toHaveBeenCalledWith(asyncTex);

    // Subsequent step is a no-op once texture is initialized
    const r3 = q.step(renderer, scene, camera, world);
    expect(r3).toEqual({ compiledThisFrame: 0, remaining: 0, done: true });
  });

  it('envMapOnly mode skips non-envMap meshes so Gallery USE_ENVMAP materials finish immediately', () => {
    const world = new THREE.Group();
    const gallery = new THREE.Group();
    gallery.userData.areaId = '7';
    world.add(gallery);

    const envTex = new THREE.Texture();
    const plain = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'plain_mat' }));
    const king = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ name: 'bay1_king_left1_mat', envMap: envTex }),
    );
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ name: 'arch_plinth_broken_mat', envMap: envTex }),
    );
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(),
      new THREE.MeshStandardMaterial({ name: 'arch_end_wall_south_mat', envMap: envTex }),
    );
    gallery.add(plain, king, plinth, wall);

    const collected = collectWarmupMeshesForAreas(world, ['7'], [], true);
    expect(collected).toEqual([king, plinth, wall]);

    const compiled: THREE.Object3D[] = [];
    const renderer = {
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        compiled.push(obj);
        return Promise.resolve(obj);
      }),
      info: { programs: [] },
    };
    const scene = new THREE.Scene();
    scene.add(world);
    const camera = new THREE.PerspectiveCamera();

    const q = new RoomWarmupQueue(['7'], 4, [], true);
    const res = q.step(renderer, scene, camera, world);
    expect(res).toEqual({ compiledThisFrame: 3, remaining: 0, done: true });
    expect(compiled).toEqual([king, plinth, wall]);
  });

  it('prewarms hidden scorpion_contact_shadow_mat at load and keeps it visible during JIT draw while restoring hidden at rest', async () => {
    expect(PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES).toContain('scorpion_contact_shadow');

    const rig = new ScorpionRig(12345);
    const shadow = rig.root.getObjectByName('scorpion_contact_shadow') as THREE.Mesh;
    expect(shadow).toBeDefined();
    expect((shadow.material as THREE.Material).name).toBe('scorpion_contact_shadow_mat');
    expect(shadow.visible).toBe(false);
    expect(shadow.userData.warmupWhenHidden).toBe(true);

    const scene = new THREE.Scene();
    scene.add(rig.root);
    const camera = new THREE.PerspectiveCamera();

    const compiledNames: string[] = [];
    let shadowVisibleDuringJitDraw = false;
    let currentTarget: THREE.WebGLRenderTarget | null = null;
    const renderer = {
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        compiledNames.push(obj.name);
        return Promise.resolve(obj);
      }),
      getRenderTarget: vi.fn(() => currentTarget),
      setRenderTarget: vi.fn((t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t;
      }),
      render: vi.fn((s: THREE.Object3D) => {
        // Simulate Three.js WebGLRenderer.render updating world matrices (invoking bodyGroup.updateMatrix)
        s.updateMatrixWorld(true);
        if ((shadow.layers.mask & (1 << 30)) !== 0 && shadow.visible) {
          shadowVisibleDuringJitDraw = true;
        }
      }),
      info: { programs: [] },
    };

    const queue = new EngineWarmupQueue();
    const doneP = queue.enqueueDeferredObject(rig.root, { passes: [{ batchSize: 16 }] });
    for (let f = 1; f <= 30 && !queue.getStats().idle; f++) {
      queue.stepFrame({
        frameToken: f,
        renderer,
        scene,
        camera,
        worldRoot: scene,
        activeRoomSlots: [],
      });
      await Promise.resolve();
      await Promise.resolve();
    }
    await doneP;

    expect(compiledNames).toContain('scorpion_contact_shadow');
    expect(shadowVisibleDuringJitDraw).toBe(true);
    expect(shadow.visible).toBe(false);
    rig.dispose();
  });

  it('warms FogExp2 and direct-framebuffer CustomToneMapping variants for scorpion_root and restores state', async () => {
    const scene = new THREE.Scene();
    const origFog = new THREE.Fog(0x111111, 1, 50);
    scene.fog = origFog;
    const camera = new THREE.PerspectiveCamera();
    const root = new THREE.Group();
    root.name = 'scorpion_root';
    const mat = new THREE.MeshPhysicalMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.name = 'scorpion_claw_test';
    root.add(mesh);
    scene.add(root);

    const prevTarget = new THREE.WebGLRenderTarget(16, 16);
    let currentTarget: THREE.WebGLRenderTarget | null = prevTarget;
    const compileStates: Array<{ isExp2: boolean; targetIsNull: boolean; toneMapping: THREE.ToneMapping | undefined }> = [];
    let renderCalls = 0;

    const renderer: WarmupRendererLike = {
      toneMapping: THREE.NoToneMapping,
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        compileStates.push({
          isExp2: scene.fog instanceof THREE.FogExp2,
          targetIsNull: currentTarget === null,
          toneMapping: renderer.toneMapping,
        });
        return Promise.resolve(obj);
      }),
      getRenderTarget: vi.fn(() => currentTarget),
      setRenderTarget: vi.fn((t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t;
      }),
      render: vi.fn(() => {
        renderCalls += 1;
      }),
      info: { programs: [] },
    };

    const queue = new EngineWarmupQueue();
    const doneP = queue.enqueueDeferredObject(root, { passes: [{ batchSize: 4 }] });
    for (let f = 1; f <= 30 && !queue.getStats().idle; f++) {
      queue.stepFrame({
        frameToken: f,
        renderer,
        scene,
        camera,
        worldRoot: scene,
        activeRoomSlots: [],
      });
      await Promise.resolve();
      await Promise.resolve();
    }
    await doneP;

    expect(compileStates).toEqual([
      { isExp2: false, targetIsNull: false, toneMapping: THREE.NoToneMapping },
      { isExp2: true, targetIsNull: false, toneMapping: THREE.NoToneMapping },
      { isExp2: true, targetIsNull: true, toneMapping: THREE.CustomToneMapping },
      { isExp2: false, targetIsNull: true, toneMapping: THREE.CustomToneMapping },
    ]);
    // Direct-framebuffer passes skip offscreen JIT draw (passes 1 and 2 draw once each).
    expect(renderCalls).toBe(2);
    // Renderer and scene state restored in finally.
    expect(scene.fog).toBe(origFog);
    expect(currentTarget).toBe(prevTarget);
    expect(renderer.toneMapping).toBe(THREE.NoToneMapping);
    prevTarget.dispose();
    mesh.geometry.dispose();
    mat.dispose();
  });

  it('compiles detached doorway-masonry proxy in burialK14 without attaching to scene or worldRoot', () => {
    const q = new EngineWarmupQueue();
    const worldRoot = new THREE.Group();
    const compiled: THREE.Object3D[] = [];
    const renderer: WarmupRendererLike = {
      compile: vi.fn(),
      compileAsync: (obj) => { compiled.push(obj); return Promise.resolve(obj); },
    };
    const res = q.stepFrame({
      frameToken: 1, renderer, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), worldRoot,
      allowMainTargetFallback: true, activeRoomSlots: [{ id: 'burialK14', areaIds: ['8'], batchSize: 4 }],
    });
    expect(res.phase).toBe('compile');
    expect(compiled).toHaveLength(1);
    const proxy = compiled[0] as THREE.Mesh;
    expect(proxy.parent).toBeNull();
    expect(worldRoot.children).toHaveLength(0);
    expect((proxy.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('escape-doorway-masonry-v7');
    expect(proxy.geometry.attributes.uv1).toBeDefined();
    q.reset();
  });

  it('pre-links crossing offscreen K14 materials with NoToneMapping and restores state in finally', () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const hidden = new THREE.Group();
    hidden.visible = false;
    const mat = new THREE.MeshStandardMaterial({ name: 'escape_hero_toppling_column_pbr' });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    hidden.add(mesh);
    scene.add(hidden);
    let curTarget: THREE.WebGLRenderTarget | null = null;
    const seen: Array<{ name: string; tm: THREE.ToneMapping | undefined; rt: boolean }> = [];
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.ACESFilmicToneMapping,
      getRenderTarget: () => curTarget,
      setRenderTarget: (t) => { curTarget = t; },
      compile: (obj) => { seen.push({ name: ((obj as THREE.Mesh).material as THREE.Material).name, tm: renderer.toneMapping, rt: curTarget !== null }); return new Set(); },
      compileAsync: (obj) => Promise.resolve(obj),
    };
    q.stepFrame({
      frameToken: 1, renderer, scene, camera: new THREE.PerspectiveCamera(), worldRoot: new THREE.Group(),
      allowMainTargetFallback: true, activeRoomSlots: [{ id: 'pillarsBridgeK14', areaIds: ['5'], batchSize: 2 }],
    });
    expect(seen).toEqual([{ name: 'escape_hero_toppling_column_pbr', tm: THREE.NoToneMapping, rt: true }]);
    expect(hidden.visible).toBe(false);
    expect(curTarget).toBeNull();
    expect(renderer.toneMapping).toBe(THREE.ACESFilmicToneMapping);
    q.reset(); mesh.geometry.dispose(); mat.dispose();
  });

  it('Order 495dq: pillarsBridgeK14 prioritizes Areas 6-8 ahead of 4-5 and drains in batches of at least 8', () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);
    const makeAreaMesh = (areaId: string, matName: string) => {
      const g = new THREE.Group();
      g.userData.areaId = areaId;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: matName }));
      g.add(mesh);
      worldRoot.add(g);
      return mesh;
    };
    const m4 = makeAreaMesh('4', 'pillars_a4_mat');
    const m5 = makeAreaMesh('5', 'bridge_a5_mat');
    const m6 = makeAreaMesh('6', 'keyroom_a6_mat');
    const m7 = makeAreaMesh('7', 'gallery_a7_mat');
    const m8 = makeAreaMesh('8', 'burial_a8_mat');
    const compiled: string[] = [];
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.ACESFilmicToneMapping,
      compile: () => new Set(),
      compileAsync: (obj) => {
        const mat = (obj as THREE.Mesh).material as THREE.Material;
        compiled.push(mat.name);
        return Promise.resolve(obj);
      },
    };
    q.stepFrame({
      frameToken: 1, renderer, scene, camera: new THREE.PerspectiveCamera(), worldRoot,
      allowMainTargetFallback: true,
      activeRoomSlots: [{ id: 'pillarsBridgeK14', areaIds: ['4', '5', '6', '7', '8'], batchSize: 1 }],
    });
    // Proxy + all 5 meshes fit in the >=8 batch on frame 1, with Areas 6-8 before 4-5
    expect(compiled.length).toBe(6);
    expect(compiled.indexOf('keyroom_a6_mat')).toBeLessThan(compiled.indexOf('pillars_a4_mat'));
    expect(compiled.indexOf('gallery_a7_mat')).toBeLessThan(compiled.indexOf('pillars_a4_mat'));
    expect(compiled.indexOf('burial_a8_mat')).toBeLessThan(compiled.indexOf('bridge_a5_mat'));
    q.reset();
    for (const m of [m4, m5, m6, m7, m8]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  });

  it('Order 495dq: burialK14 reveals hidden Escape/Burial materials during compileAsync and restores visibility in finally', () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    const hiddenParent = new THREE.Group();
    hiddenParent.visible = false;
    const mat = new THREE.MeshStandardMaterial({ name: 'escape_hero_sand_mounds_pbr' });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    mesh.visible = false;
    hiddenParent.add(mesh);
    worldRoot.add(hiddenParent);
    scene.add(worldRoot);
    const seen: Array<{ name: string; parentVis: boolean; meshVis: boolean }> = [];
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.ACESFilmicToneMapping,
      compile: () => new Set(),
      compileAsync: (obj) => {
        const m = (obj as THREE.Mesh).material as THREE.Material;
        seen.push({ name: m.name, parentVis: hiddenParent.visible, meshVis: mesh.visible });
        return Promise.resolve(obj);
      },
    };
    // Frame 1 compiles proxy + hidden mesh (batchSize 2)
    q.stepFrame({
      frameToken: 1, renderer, scene, camera: new THREE.PerspectiveCamera(), worldRoot,
      allowMainTargetFallback: true,
      activeRoomSlots: [{ id: 'burialK14', areaIds: ['8'], batchSize: 2 }],
    });
    expect(seen).toContainEqual({ name: 'escape_hero_sand_mounds_pbr', parentVis: true, meshVis: true });
    expect(hiddenParent.visible).toBe(false);
    expect(mesh.visible).toBe(false);
    q.reset(); mesh.geometry.dispose(); mat.dispose();
  });

  it('Order 495dq/251: prelinkCrossingOffscreenK14 disables xr.enabled, prelinks distinct material variants via compileAsync in XR, and restores xr.enabled in finally', async () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const g2 = new THREE.Group(); g2.userData.areaId = '2';
    const holderEarly = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'hands_forged_iron_holder_glb' }));
    holderEarly.name = 'holder_early';
    g2.add(holderEarly); scene.add(g2);
    const g7 = new THREE.Group(); g7.userData.areaId = '7';
    const holderGallery = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'hands_forged_iron_holder_glb', vertexColors: true }));
    holderGallery.name = 'holder_gallery';
    g7.add(holderGallery); scene.add(g7);
    const handsMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'explorer_hands_mpfb_pbr' }));
    handsMesh.name = 'hands_mesh';
    scene.add(handsMesh);

    let curTarget: THREE.WebGLRenderTarget | null = null;
    const xr = { enabled: true, isPresenting: true };
    let syncCompileCalls = 0;
    const seen: Array<{ objName: string; xrEnabled: boolean; colorSpace: string | undefined }> = [];
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.ACESFilmicToneMapping,
      xr,
      getRenderTarget: () => curTarget,
      setRenderTarget: (t) => { curTarget = t; },
      compile: () => {
        syncCompileCalls += 1;
        return new Set();
      },
      compileAsync: (obj) => {
        seen.push({ objName: obj.name, xrEnabled: xr.enabled, colorSpace: curTarget?.texture.colorSpace });
        return Promise.resolve(obj);
      },
    };
    // Order 240/251: in XR (isPresenting === true), prelinkCrossingOffscreenK14 drains at most
    // 1 target per frame using compileAsync (0 synchronous compile() calls) on a persistent RT.
    for (let frameToken = 1; frameToken <= 8 && seen.length < 3; frameToken++) {
      const before = seen.length;
      q.stepFrame({
        frameToken, renderer, scene, camera: new THREE.PerspectiveCamera(), worldRoot: new THREE.Group(),
        allowMainTargetFallback: true, activeRoomSlots: [{ id: 'pillarsBridgeK14', areaIds: ['5'], batchSize: 1 }],
      });
      await Promise.resolve();
      await Promise.resolve();
      expect(seen.length - before).toBeLessThanOrEqual(1);
      expect(xr.enabled).toBe(true);
      expect(curTarget).toBeNull();
    }
    expect(syncCompileCalls).toBe(0);
    expect(seen).toContainEqual({ objName: 'holder_early', xrEnabled: false, colorSpace: THREE.LinearSRGBColorSpace });
    expect(seen).toContainEqual({ objName: 'holder_gallery', xrEnabled: false, colorSpace: THREE.LinearSRGBColorSpace });
    expect(seen).toContainEqual({ objName: 'hands_mesh', xrEnabled: false, colorSpace: THREE.LinearSRGBColorSpace });
    expect(xr.enabled).toBe(true);
    expect(curTarget).toBeNull();
    q.reset();
    for (const m of [holderEarly, holderGallery, handsMesh]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }
  });

  it('Order 240: isTextureReadyForUpload rejects empty KTX2 CompressedTexture placeholders and accepts transcoded mipmaps', () => {
    const emptyKtx2 = new THREE.CompressedTexture([], 1, 1);
    expect(isTextureReadyForUpload(emptyKtx2)).toBe(false);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ map: emptyKtx2 }),
    );
    const uploaded: THREE.Texture[] = [];
    const renderer: WarmupRendererLike = {
      compile: () => new Set(),
      compileAsync: (obj) => Promise.resolve(obj),
      initTexture: (t) => { uploaded.push(t); },
    };
    // Empty KTX2 placeholder must not be marked initialized or uploaded yet.
    expect(initializeObjectTextures(renderer, mesh)).toBe(0);
    expect(uploaded).toHaveLength(0);

    // Once worker transcoding populates mipmaps, it uploads cleanly once.
    emptyKtx2.mipmaps = [{ data: new Uint8Array(16), width: 4, height: 4 }];
    expect(isTextureReadyForUpload(emptyKtx2)).toBe(true);
    expect(initializeObjectTextures(renderer, mesh)).toBe(1);
    expect(uploaded).toEqual([emptyKtx2]);
    // Second call is a no-op (already uploaded).
    expect(initializeObjectTextures(renderer, mesh)).toBe(0);

    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    emptyKtx2.dispose();
  });

  it('Order 240: EngineWarmupQueue spreads XR texture uploads across frames with per-frame cap', async () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    const group = new THREE.Group();
    group.userData.areaId = '6';
    const textures = Array.from({ length: 5 }, (_, i) => {
      const t = new THREE.DataTexture(new Uint8Array(16), 2, 2);
      t.name = `tex_${i}`;
      return t;
    });
    const mat = new THREE.MeshStandardMaterial({
      map: textures[0],
      normalMap: textures[1],
      roughnessMap: textures[2],
      metalnessMap: textures[3],
      aoMap: textures[4],
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    group.add(mesh);
    worldRoot.add(group);
    scene.add(worldRoot);

    const uploadedPerFrame: number[] = [];
    let currentFrameCount = 0;
    const renderer: WarmupRendererLike = {
      xr: { enabled: true, isPresenting: true },
      compile: () => new Set(),
      compileAsync: (obj) => Promise.resolve(obj),
      initTexture: () => { currentFrameCount += 1; },
    };
    const cam = new THREE.PerspectiveCamera();

    // Frame 1: Phase A compileAsync.
    currentFrameCount = 0;
    q.stepFrame({
      frameToken: 1, renderer, scene, camera: cam, worldRoot,
      activeRoomSlots: [{ id: 'pillarsFarDoor', areaIds: ['6'], batchSize: 1 }],
    });
    uploadedPerFrame.push(currentFrameCount);
    await new Promise((r) => setTimeout(r, 0));

    // Frame 2: Phase B in XR enqueues the 5 textures (0 uploads on the jit frame).
    currentFrameCount = 0;
    q.stepFrame({
      frameToken: 2, renderer, scene, camera: cam, worldRoot,
      activeRoomSlots: [{ id: 'pillarsFarDoor', areaIds: ['6'], batchSize: 1 }],
    });
    uploadedPerFrame.push(currentFrameCount);
    expect(currentFrameCount).toBe(0);

    // Frames 3-7: idle frames pump at most 1 texture per frame until all 5 are uploaded.
    for (let f = 3; f <= 7; f++) {
      currentFrameCount = 0;
      q.stepFrame({
        frameToken: f, renderer, scene, camera: cam, worldRoot,
        activeRoomSlots: [{ id: 'pillarsFarDoor', areaIds: ['6'], batchSize: 1 }],
      });
      uploadedPerFrame.push(currentFrameCount);
      expect(currentFrameCount).toBeLessThanOrEqual(1);
    }
    expect(uploadedPerFrame).toEqual([0, 0, 1, 1, 1, 1, 1]);
    const totalUploaded = uploadedPerFrame.reduce((a, b) => a + b, 0);
    expect(totalUploaded).toBe(5);

    q.reset();
    mesh.geometry.dispose();
    mat.dispose();
    for (const t of textures) t.dispose();
  });

  it('Order 240: xrCompileCooldownFrames paces XR compileAsync launches and ESCAPE_K14_WARMUP_AREAS covers exterior areas 1 & 2', async () => {
    expect(ESCAPE_K14_WARMUP_AREAS).toEqual(expect.arrayContaining(['9', '2', '1']));

    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    const group = new THREE.Group();
    group.userData.areaId = '6';
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'scorpion_tail_chitin_pbr' }));
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'scorpion_claw_chitin_pbr' }));
    group.add(m1, m2);
    worldRoot.add(group);
    scene.add(worldRoot);

    const compileFrames: number[] = [];
    const renderer: WarmupRendererLike = {
      xr: { enabled: true, isPresenting: true },
      compile: () => new Set(),
      compileAsync: (obj) => Promise.resolve(obj),
    };
    const cam = new THREE.PerspectiveCamera();

    for (let f = 1; f <= 8; f++) {
      const res = q.stepFrame({
        frameToken: f,
        renderer,
        scene,
        camera: cam,
        worldRoot,
        xrCompileCooldownFrames: 5,
        activeRoomSlots: [{ id: 'pillarsFarDoor', areaIds: ['6'], batchSize: 1 }],
      });
      if (res.phase === 'compile') compileFrames.push(f);
      await new Promise((r) => setTimeout(r, 0));
    }
    expect(compileFrames).toEqual([1, 7]);

    q.reset();
    m1.geometry.dispose(); (m1.material as THREE.Material).dispose();
    m2.geometry.dispose(); (m2.material as THREE.Material).dispose();
  });

  it('escapeK14 with includeHidden compiles all hidden Area 9 escape meshes in XR and restores visibility in finally', async () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    const escapeGroup = new THREE.Group();
    escapeGroup.name = 'area_9_escape';
    escapeGroup.userData.areaId = '9';
    escapeGroup.visible = false;

    const sandFlood = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshStandardMaterial({ name: 'escape_sand_flood_mat' }),
    );
    sandFlood.name = 'escape_sand_flood_interior';
    sandFlood.visible = true;

    const collapseFx = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ name: 'escape_collapse_fx_mat' }),
    );
    collapseFx.name = 'escape_torch_flames';
    collapseFx.visible = false;
    collapseFx.userData.warmupWhenHidden = true;

    const carriedMaskRoot = new THREE.Group();
    carriedMaskRoot.name = 'tool_mask';
    carriedMaskRoot.userData.areaId = '8';
    carriedMaskRoot.userData.warmupShownLater = true;
    carriedMaskRoot.visible = false;
    const carriedMaskMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.2),
      new THREE.MeshStandardMaterial({ name: 'hero_mask_gold_mat', metalness: 0.9 }),
    );
    carriedMaskMesh.name = 'tool_mask_mesh';
    carriedMaskRoot.add(carriedMaskMesh);

    escapeGroup.add(sandFlood, collapseFx);
    worldRoot.add(escapeGroup, carriedMaskRoot);

    const seen: Array<{ name: string; groupVis: boolean; objVis: boolean; targetWasNull: boolean }> = [];
    let curTarget: THREE.WebGLRenderTarget | null = null;
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.CustomToneMapping,
      xr: { enabled: true, isPresenting: true },
      getRenderTarget: () => curTarget,
      setRenderTarget: (t) => { curTarget = t; },
      compile: () => new Set(),
      compileAsync: (obj) => {
        const parentVis = obj === carriedMaskMesh ? carriedMaskRoot.visible : escapeGroup.visible;
        seen.push({ name: obj.name, groupVis: parentVis, objVis: obj.visible, targetWasNull: curTarget === null });
        return Promise.resolve(obj);
      },
    };

    q.stepFrame({
      frameToken: 1,
      renderer,
      scene,
      camera: new THREE.PerspectiveCamera(),
      worldRoot,
      allowMainTargetFallback: true,
      activeRoomSlots: [{ id: 'escapeK14', areaIds: ['9'], batchSize: 4, includeHidden: true }],
    });
    expect(seen).toContainEqual({
      name: 'escape_sand_flood_interior',
      groupVis: true,
      objVis: true,
      targetWasNull: true,
    });
    expect(seen).toContainEqual({
      name: 'escape_torch_flames',
      groupVis: true,
      objVis: true,
      targetWasNull: true,
    });
    expect(escapeGroup.visible).toBe(false);
    expect(collapseFx.visible).toBe(false);

    await Promise.resolve();
    await Promise.resolve();
    q.stepFrame({
      frameToken: 2,
      renderer,
      scene,
      camera: new THREE.PerspectiveCamera(),
      worldRoot,
      allowMainTargetFallback: true,
      activeRoomSlots: [{ id: 'burialK14', areaIds: ['8'], batchSize: 4 }],
    });
    q.stepFrame({
      frameToken: 3,
      renderer,
      scene,
      camera: new THREE.PerspectiveCamera(),
      worldRoot,
      allowMainTargetFallback: true,
      activeRoomSlots: [{ id: 'burialK14', areaIds: ['8'], batchSize: 4 }],
    });
    expect(seen).toContainEqual({
      name: 'tool_mask_mesh',
      groupVis: true,
      objVis: true,
      targetWasNull: true,
    });
    expect(carriedMaskRoot.visible).toBe(false);

    q.reset();
    for (const m of [sandFlood, collapseFx, carriedMaskMesh]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });

  it('Order 250: buildEscapeHeroBootWarmupProxies builds exact custom shader proxies and prelinkBootOffscreenTargets compiles them once', () => {
    const proxies = buildEscapeHeroBootWarmupProxies();
    const byMatName = new Map<string, THREE.Object3D>();
    for (const obj of proxies.meshes) {
      const mat = (obj as THREE.Mesh).material as THREE.Material;
      byMatName.set(mat.name, obj);
    }
    expect(byMatName.has('escape_hero_sand_mounds_pbr')).toBe(true);
    expect(byMatName.has('escape_hero_falling_blocks_pbr')).toBe(true);
    expect(byMatName.has('escape_hero_toppling_column_pbr')).toBe(true);
    expect(byMatName.has('escape_hero_doorway_masonry_pbr')).toBe(true);
    expect(byMatName.has('escape_fallen_king2_phong')).toBe(true);
    expect(byMatName.has('tomb_prop_offering_bowl_pbr')).toBe(true);
    expect(byMatName.has('hands_forged_iron_holder_glb')).toBe(true);
    expect(byMatName.has('burial_mummy_mat')).toBe(true);
    expect(byMatName.has('escape_desert_sand_flood')).toBe(true);
    expect(byMatName.has('escape_sand_curtain')).toBe(true);
    for (const obj of proxies.meshes) {
      expect(obj.receiveShadow).toBe(true);
    }
    expect(byMatName.has('burial_granite')).toBe(false);
    expect(byMatName.has('escape_foreground_flagstones')).toBe(false);
    const curtain = byMatName.get('escape_sand_curtain') as THREE.Mesh;
    expect((curtain.material as THREE.MeshLambertMaterial).customProgramCacheKey()).toBe(
      'MeshLambertMaterial_escape_sand_curtain_camfade_v4',
    );
    const bowlRimProxy = proxies.meshes.find((o) => o.name === 'tomb_prop_offering_bowl_pbr_vessel_rim_warmup_proxy') as THREE.Mesh | undefined;
    const holderRimProxy = proxies.meshes.find((o) => o.name === 'hands_forged_iron_holder_glb_torch_rim_warmup_proxy') as THREE.Mesh | undefined;
    const canopicProxy = proxies.meshes.find((o) => o.name === 'tomb_prop_canopic_jar_pbr_alabaster_warmup_proxy') as THREE.Mesh | undefined;
    expect(bowlRimProxy).toBeDefined();
    expect(holderRimProxy).toBeDefined();
    expect(canopicProxy).toBeDefined();
    expect((bowlRimProxy!.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('burial.dais.vesselFireRim.v2');
    expect((holderRimProxy!.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('burial.dais.torchStandRim.v2');
    expect((canopicProxy!.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('burial.canopic.alabasterVeins.v3');
    expect((bowlRimProxy!.material as THREE.MeshStandardMaterial).envMap).toBeNull();
    expect((holderRimProxy!.material as THREE.MeshStandardMaterial).envMap).toBeNull();
    expect(bowlRimProxy!.receiveShadow).toBe(true);
    expect(holderRimProxy!.receiveShadow).toBe(true);
    expect(canopicProxy!.receiveShadow).toBe(true);
    expect(byMatName.has('escape_fallen_king2_phong')).toBe(true);

    const sand = byMatName.get('escape_hero_sand_mounds_pbr') as THREE.Mesh;
    expect(sand.geometry.getAttribute('galleryDrift')).toBeDefined();
    expect(sand.geometry.morphAttributes.position?.length).toBe(2);
    expect((sand.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('escape-interior-drift-v12');

    const fb = byMatName.get('escape_hero_falling_blocks_pbr') as THREE.InstancedMesh;
    expect(fb.isInstancedMesh).toBe(true);
    expect((fb.material as THREE.MeshStandardMaterial).customProgramCacheKey()).toBe('escape-falling-blocks-rim-v9');

    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const holder = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: 'hands_forged_iron_holder_glb' }),
    );
    scene.add(holder);
    const compiledNames: string[] = [];
    let currentRt: THREE.WebGLRenderTarget | null = null;
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.CustomToneMapping,
      getRenderTarget: () => currentRt,
      setRenderTarget: (rt) => { currentRt = rt; },
      compile: (obj) => {
        const m = (obj as THREE.Mesh).material as THREE.Material | undefined;
        if (m) compiledNames.push(m.name);
        return new Set();
      },
      compileAsync: (obj) => Promise.resolve(obj),
    };
    const count = q.prelinkBootOffscreenTargets(renderer, scene, new THREE.PerspectiveCamera(), proxies.meshes);
    expect(count).toBe(proxies.meshes.length + 1);
    expect(compiledNames).toContain('hands_forged_iron_holder_glb');
    expect(compiledNames).toContain('escape_hero_sand_mounds_pbr');
    expect(compiledNames).toContain('escape_hero_falling_blocks_pbr');
    expect(renderer.toneMapping).toBe(THREE.CustomToneMapping);
    expect(currentRt).toBeNull();

    // Second call skips already-prelinked scene targets.
    const count2 = q.prelinkBootOffscreenTargets(renderer, scene, new THREE.PerspectiveCamera());
    expect(count2).toBe(0);

    proxies.dispose();
    holder.geometry.dispose();
    (holder.material as THREE.Material).dispose();
  });

  it('Order 268: prewarms hidden Burial sarcophagus-interior materials (necklaces, garlands, mask) in burialK14 before scorpion defeat', async () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    const burialGroup = new THREE.Group();
    burialGroup.userData.areaId = '8';
    const hiddenInterior = new THREE.Group();
    hiddenInterior.visible = false;
    const geom = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    const matNames = [
      'burial_mummy_necklaces_pbr',
      'burial_dried_flower_garlands_mat',
      'burial_mask_mat',
    ] as const;
    const mats = matNames.map((name) => new THREE.MeshStandardMaterial({ name }));
    for (const mat of mats) {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.name = `${mat.name}_mesh`;
      hiddenInterior.add(mesh);
    }
    burialGroup.add(hiddenInterior);
    worldRoot.add(burialGroup);
    scene.add(worldRoot);

    const compiled: string[] = [];
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.CustomToneMapping,
      xr: { enabled: true, isPresenting: true },
      getRenderTarget: () => null,
      setRenderTarget: () => {},
      compile: () => new Set(),
      compileAsync: (obj) => {
        compiled.push(obj.name);
        return Promise.resolve(obj);
      },
    };
    const cam = new THREE.PerspectiveCamera();
    const req = {
      id: 'burialK14',
      areaIds: ['8'],
      batchSize: 1,
      directFramebuffer: true,
    };

    for (let i = 1; i <= 25; i++) {
      q.stepFrame({
        frameToken: i,
        renderer,
        scene,
        camera: cam,
        worldRoot,
        allowMainTargetFallback: true,
        activeRoomSlots: [req],
      });
      await Promise.resolve();
      await Promise.resolve();
    }

    for (const name of matNames) {
      expect(compiled).toContain(`${name}_mesh`);
    }
    expect(hiddenInterior.visible).toBe(false);
    geom.dispose();
    for (const mat of mats) mat.dispose();
  });

  it('Order 310: XR Phase B JIT draws each slice into an isXRRenderTarget offscreen FBO with matching outputColorSpace and restores XR state', async () => {
    const q = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const worldRoot = new THREE.Group();
    const group = new THREE.Group();
    group.userData.areaId = '6';
    const mat = new THREE.MeshStandardMaterial({ name: 'keyroom_wall_pbr' });
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = 'keyroom_wall_mesh';
    group.add(mesh);
    worldRoot.add(group);
    scene.add(worldRoot);

    let curTarget: THREE.WebGLRenderTarget | null = null;
    const jitDraws: Array<{
      isXrTarget: boolean;
      colorSpace: string;
      xrEnabledDuringDraw: boolean;
    }> = [];
    const xr = { enabled: true, isPresenting: true };
    const renderer: WarmupRendererLike = {
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      capabilities: { maxSamples: 4 },
      xr,
      getRenderTarget: () => curTarget,
      setRenderTarget: (t) => { curTarget = t; },
      render: () => {
        jitDraws.push({
          isXrTarget: Boolean((curTarget as (THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }) | null)?.isXRRenderTarget),
          colorSpace: curTarget?.texture.colorSpace ?? '',
          xrEnabledDuringDraw: xr.enabled,
        });
      },
      compile: () => new Set(),
      compileAsync: (obj) => Promise.resolve(obj),
    };
    const cam = new THREE.PerspectiveCamera();

    // Frame 1: Phase A compileAsync
    const r1 = q.stepFrame({
      frameToken: 1,
      renderer,
      scene,
      camera: cam,
      worldRoot,
      activeRoomSlots: [{ id: 'pillarsBridgeK14', areaIds: ['6'], batchSize: 1 }],
    });
    expect(r1.phase).toBe('compile');
    await Promise.resolve();
    await Promise.resolve();

    // Frame 2: Phase B JIT draw into isXRRenderTarget offscreen FBO
    const r2 = q.stepFrame({
      frameToken: 2,
      renderer,
      scene,
      camera: cam,
      worldRoot,
      activeRoomSlots: [{ id: 'pillarsBridgeK14', areaIds: ['6'], batchSize: 1 }],
    });
    expect(r2.phase).toBe('jit');
    expect(jitDraws).toHaveLength(1);
    expect(jitDraws[0]).toEqual({
      isXrTarget: true,
      colorSpace: THREE.SRGBColorSpace,
      xrEnabledDuringDraw: false,
    });
    expect(xr.enabled).toBe(true);
    expect(curTarget).toBeNull();

    q.reset();
    geom.dispose();
    mat.dispose();
  });
});
