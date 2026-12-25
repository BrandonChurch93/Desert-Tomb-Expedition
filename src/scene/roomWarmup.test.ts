import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  buildEscapeNightSkyWarmupProxies,
  buildOffscreenFirePointWarmupProxy,
  collectWarmupMeshesForAreas,
  EngineWarmupQueue,
  PILLARS_FAR_DOOR_HIDDEN_WARMUP_NAMES,
  programVariantKey,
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

  it('deduplicates meshes by full programVariantKey across distinct material instances (Order 495cy)', () => {
    const world = new THREE.Group();
    const area = new THREE.Group();
    area.userData = { areaId: '8' };
    const m1 = new THREE.MeshStandardMaterial({ color: 0x112233, roughness: 0.4 });
    const m2 = new THREE.MeshStandardMaterial({ color: 0xaabbcc, roughness: 0.9 });
    const mMap = new THREE.MeshStandardMaterial({ map: new THREE.Texture() });
    const mesh1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m1);
    const mesh2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m2);
    const mesh3 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mMap);
    mesh1.name = 'same_prog_1';
    mesh2.name = 'same_prog_2';
    mesh3.name = 'with_map';
    area.add(mesh1, mesh2, mesh3);
    world.add(area);

    const ctx = {
      fog: new THREE.Fog(0x000000, 1, 50),
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      offscreenTarget: false,
      lightSig: 'p2',
    };
    const collected = collectWarmupMeshesForAreas(world, ['8'], [], false, false, ctx);
    expect(collected.map((o) => o.name)).toEqual(['same_prog_1', 'with_map']);

    // Distinct keys for every program-changing dimension
    const baseKey = programVariantKey(mesh1, m1, ctx);
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m1, 2);
    expect(programVariantKey(inst, m1, ctx)).not.toBe(baseKey);

    const skinned = new THREE.SkinnedMesh(new THREE.BoxGeometry(1, 1, 1), m1);
    expect(programVariantKey(skinned, m1, ctx)).not.toBe(baseKey);

    const gColor = new THREE.BoxGeometry(1, 1, 1);
    gColor.setAttribute('color', new THREE.BufferAttribute(new Float32Array(72), 3));
    expect(programVariantKey(new THREE.Mesh(gColor, m1), m1, ctx)).not.toBe(baseKey);

    const gTan = new THREE.BoxGeometry(1, 1, 1);
    gTan.setAttribute('tangent', new THREE.BufferAttribute(new Float32Array(96), 4));
    expect(programVariantKey(new THREE.Mesh(gTan, m1), m1, ctx)).not.toBe(baseKey);

    const gUv1 = new THREE.BoxGeometry(1, 1, 1);
    gUv1.setAttribute('uv1', new THREE.BufferAttribute(new Float32Array(48), 2));
    expect(programVariantKey(new THREE.Mesh(gUv1, m1), m1, ctx)).not.toBe(baseKey);

    const gMorph = new THREE.BoxGeometry(1, 1, 1);
    gMorph.morphAttributes.position = [new THREE.BufferAttribute(new Float32Array(72), 3)];
    expect(programVariantKey(new THREE.Mesh(gMorph, m1), m1, ctx)).not.toBe(baseKey);

    const mRecv = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m1);
    mRecv.receiveShadow = true;
    expect(programVariantKey(mRecv, m1, ctx)).not.toBe(baseKey);

    expect(programVariantKey(mesh1, m1, { ...ctx, fog: new THREE.FogExp2(0x000000, 0.02) })).not.toBe(baseKey);
    expect(programVariantKey(mesh1, m1, { ...ctx, offscreenTarget: true })).not.toBe(baseKey);
    expect(programVariantKey(mesh1, m1, { ...ctx, toneMapping: THREE.NoToneMapping })).not.toBe(baseKey);
    expect(programVariantKey(mesh1, m1, { ...ctx, lightSig: 'p4' })).not.toBe(baseKey);

    const mAdditive = new THREE.MeshStandardMaterial({ blending: THREE.AdditiveBlending });
    expect(programVariantKey(mesh1, mAdditive, ctx)).not.toBe(baseKey);
    const mA2C = new THREE.MeshStandardMaterial({ alphaToCoverage: true });
    expect(programVariantKey(mesh1, mA2C, ctx)).not.toBe(baseKey);

    // Invisible materials must not steal a programVariantKey representative slot
    const wVis = new THREE.Group();
    const aVis = new THREE.Group();
    aVis.userData = { areaId: '7' };
    const mInvis = new THREE.MeshStandardMaterial({ visible: false });
    const mVis = new THREE.MeshStandardMaterial({ visible: true });
    const invisMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mInvis);
    invisMesh.name = 'invis_mat_mesh';
    const visMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mVis);
    visMesh.name = 'vis_mat_mesh';
    aVis.add(invisMesh, visMesh);
    wVis.add(aVis);
    const collectedVis = collectWarmupMeshesForAreas(wVis, ['7'], [], false, false, ctx);
    expect(collectedVis.map((o) => o.name)).toEqual(['vis_mat_mesh']);
  });

  it('builds detached fire-point and escape night-sky warmup proxies with 1x1 stand-in sky texture (Order 495cv-b)', () => {
    const fp = buildOffscreenFirePointWarmupProxy();
    expect(fp.objects.length).toBe(1);
    const fpMesh = fp.objects[0] as THREE.Mesh;
    expect(fpMesh.parent).toBeNull();
    expect((fpMesh.material as THREE.MeshBasicMaterial).toneMapped).toBe(false);
    fp.dispose();

    const ctx = {
      fog: new THREE.Fog(0x000000, 1, 50),
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      offscreenTarget: false,
      lightSig: 'p14',
    };
    const night = buildEscapeNightSkyWarmupProxies(ctx);
    expect(night.objects.length).toBeGreaterThanOrEqual(3);
    for (const obj of night.objects) {
      let root: THREE.Object3D = obj;
      while (root.parent) root = root.parent;
      expect(root instanceof THREE.Scene).toBe(false);
    }
    const skyProxy = night.objects.find((o) => o.name === 'escape_night_sky_dome') as THREE.Mesh | undefined;
    expect(skyProxy).toBeDefined();
    const skyMat = skyProxy!.material as THREE.MeshBasicMaterial;
    expect(skyMat.transparent).toBe(true);
    const skyImg = skyMat.map?.image as { width?: number; height?: number } | undefined;
    expect(skyImg?.width).toBe(1);
    expect(skyImg?.height).toBe(1);
    expect(skyMat.map?.colorSpace).toBe(THREE.SRGBColorSpace);
    night.dispose();
  });
});
