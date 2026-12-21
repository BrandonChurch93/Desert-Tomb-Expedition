import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import {
  EngineWarmupQueue,
  type EngineRoomWarmupSlotRequest,
  type WarmupRendererLike,
} from './roomWarmup';

function makeMockRenderer(asyncCompile = false) {
  const events: string[] = [];
  const pendingResolvers: Array<() => void> = [];
  let currentTarget: THREE.WebGLRenderTarget | null = null;
  const renderer: WarmupRendererLike = {
    compile: vi.fn(() => new Set<THREE.Material>()),
    compileAsync: vi.fn((obj: THREE.Object3D) => {
      events.push(`compile:${obj.name}`);
      if (!asyncCompile) return Promise.resolve(obj);
      return new Promise<THREE.Object3D>((resolve) => {
        pendingResolvers.push(() => resolve(obj));
      });
    }),
    initTexture: vi.fn((tex: THREE.Texture) => {
      events.push(`initTex:${tex.name || 'tex'}`);
    }),
    getRenderTarget: () => currentTarget,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      currentTarget = t;
    },
    render: vi.fn(() => {
      events.push('jitDraw');
    }),
    shadowMap: { autoUpdate: true },
    xr: { enabled: true },
    info: { programs: [] },
  };
  return { renderer, events, pendingResolvers };
}

function makeTexturedMesh(name: string, texName: string): THREE.Mesh {
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  tex.name = texName;
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.name = name;
  return mesh;
}

describe('EngineWarmupQueue (Ruling 538js single serialized engine-loop warm-up)', () => {
  it('awaits compileAsync across frames before running initTexture and JIT draw on a later frame', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const group = new THREE.Group();
    group.name = 'deferred_group';
    group.visible = false;
    const m1 = makeTexturedMesh('mesh_a', 'tex_a');
    const m2 = makeTexturedMesh('mesh_b', 'tex_b');
    group.add(m1, m2);
    scene.add(group);

    const { renderer, events, pendingResolvers } = makeMockRenderer(true);
    let resolved = false;
    const jobPromise = queue.enqueueDeferredObject(group, { passes: [{ batchSize: 1 }] }).then(() => {
      resolved = true;
    });

    // Frame 1: Phase A dispatches compileAsync for mesh_a ONLY — no initTexture or jitDraw yet.
    const r1 = queue.stepFrame({ frameToken: 1, renderer, scene, camera, worldRoot: scene });
    expect(r1.phase).toBe('compile');
    expect(r1.compiledThisFrame).toBe(1);
    expect(r1.jitThisFrame).toBe(0);
    expect(events).toEqual(['compile:mesh_a']);
    expect(group.visible).toBe(false);

    // Calling stepFrame again with the SAME frameToken is strictly skipped (at most 1 slice/frame).
    const r1Dup = queue.stepFrame({ frameToken: 1, renderer, scene, camera, worldRoot: scene });
    expect(r1Dup.phase).toBe('skipped');
    expect(events).toEqual(['compile:mesh_a']);

    // Frame 2: compileAsync for mesh_a is STILL pending -> queue waits, does not JIT early.
    const r2 = queue.stepFrame({ frameToken: 2, renderer, scene, camera, worldRoot: scene });
    expect(r2.phase).toBe('waiting');
    expect(events).toEqual(['compile:mesh_a']);

    // Resolve compileAsync for mesh_a; flush microtasks.
    pendingResolvers.shift()!();
    await Promise.resolve();
    await Promise.resolve();

    // Frame 3: Phase B runs initTexture + jitDraw for mesh_a ONLY on this later frame.
    const r3 = queue.stepFrame({ frameToken: 3, renderer, scene, camera, worldRoot: scene });
    expect(r3.phase).toBe('jit');
    expect(r3.jitThisFrame).toBe(1);
    expect(events).toEqual(['compile:mesh_a', 'initTex:tex_a', 'jitDraw']);
    expect(group.visible).toBe(false);
    expect(resolved).toBe(false);

    // Frame 4: Phase A for mesh_b.
    const r4 = queue.stepFrame({ frameToken: 4, renderer, scene, camera, worldRoot: scene });
    expect(r4.phase).toBe('compile');
    expect(events).toEqual(['compile:mesh_a', 'initTex:tex_a', 'jitDraw', 'compile:mesh_b']);

    pendingResolvers.shift()!();
    await Promise.resolve();
    await Promise.resolve();

    // Frame 5: Phase B for mesh_b completes the deferred job and resolves its Promise.
    const r5 = queue.stepFrame({ frameToken: 5, renderer, scene, camera, worldRoot: scene });
    expect(r5.phase).toBe('jit');
    await jobPromise;
    expect(resolved).toBe(true);
    expect(queue.getStats().idle).toBe(true);
    expect(group.visible).toBe(false);
  });

  it('drains deferred jobs and room slots strictly from stepFrame without any window or rAF', async () => {
    // Confirm Node environment has no window.requestAnimationFrame — queue runs purely on stepFrame.
    expect(typeof (globalThis as { window?: unknown }).window).toBe('undefined');

    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();

    const deferred = new THREE.Group();
    deferred.visible = false;
    deferred.add(makeTexturedMesh('def_1', 'def_tex_1'));
    scene.add(deferred);

    const roomRoot = new THREE.Group();
    roomRoot.userData.areaId = 'bridge';
    roomRoot.add(makeTexturedMesh('bridge_1', 'bridge_tex_1'));
    scene.add(roomRoot);

    const slots: EngineRoomWarmupSlotRequest[] = [
      { id: 'bridgeSlot', areaIds: ['bridge'], batchSize: 1 },
    ];
    const { renderer } = makeMockRenderer(false);
    const done = queue.enqueueDeferredObject(deferred);

    // Frame 1: deferred compile; Frame 2: deferred JIT (priority over room slots).
    expect(queue.stepFrame({ frameToken: 1, renderer, scene, camera, worldRoot: scene, activeRoomSlots: slots }).phase).toBe('compile');
    await Promise.resolve();
    await Promise.resolve();
    expect(queue.stepFrame({ frameToken: 2, renderer, scene, camera, worldRoot: scene, activeRoomSlots: slots }).phase).toBe('jit');
    await done;

    // Frame 3: room slot compile; Frame 4: room slot JIT; Frame 5: idle.
    expect(queue.stepFrame({ frameToken: 3, renderer, scene, camera, worldRoot: scene, activeRoomSlots: slots }).phase).toBe('compile');
    await Promise.resolve();
    await Promise.resolve();
    expect(queue.stepFrame({ frameToken: 4, renderer, scene, camera, worldRoot: scene, activeRoomSlots: slots }).phase).toBe('jit');
    expect(queue.stepFrame({ frameToken: 5, renderer, scene, camera, worldRoot: scene, activeRoomSlots: slots }).phase).toBe('idle');
  });

  it('Ruling 538js 5e: fails if a second independent warm-up loop or window-paced wait is added back', () => {
    const repoRoot = path.resolve(__dirname, '../..');
    const engineSrc = fs.readFileSync(path.join(repoRoot, 'src/core/engine.ts'), 'utf8');
    const roomWarmupSrc = fs.readFileSync(path.join(repoRoot, 'src/scene/roomWarmup.ts'), 'utf8');
    const deferUploadSrc = fs.readFileSync(path.join(repoRoot, 'src/core/deferUpload.ts'), 'utf8');

    // 1. Engine must construct exactly ONE EngineWarmupQueue and zero RoomWarmupQueue / side-loop warmups.
    const engineQueueMatches = engineSrc.match(/new\s+EngineWarmupQueue\s*\(/g) ?? [];
    expect(engineQueueMatches).toHaveLength(1);
    expect(engineSrc).not.toMatch(/new\s+RoomWarmupQueue\s*\(/);
    expect(engineSrc).not.toMatch(/\bspreadGroupWarmup\b/);
    expect(engineSrc).not.toMatch(/\bspreadGroupWarmupSliced\b/);
    expect(engineSrc).not.toMatch(/\bspreadTextureUploads\b/);

    // 2. Engine must step its single warm-up queue from BOTH drawSession (XR) and drawBlockoutFrame (desktop).
    expect(engineSrc).toMatch(/drawSession[\s\S]*?this\.stepEngineWarmup\(/);
    expect(engineSrc).toMatch(/drawBlockoutFrame[\s\S]*?this\.stepEngineWarmup\(/);

    // 3. src/scene/roomWarmup.ts must contain ZERO window-paced waits (no rAF, idle callback, or timers).
    expect(roomWarmupSrc).not.toMatch(/\brequestAnimationFrame\b/);
    expect(roomWarmupSrc).not.toMatch(/\brequestIdleCallback\b/);
    expect(roomWarmupSrc).not.toMatch(/\bsetTimeout\b/);
    expect(roomWarmupSrc).not.toMatch(/\bsetInterval\b/);
    expect(roomWarmupSrc).not.toMatch(/\byieldAnimationFrame\b/);

    // 4. src/core/deferUpload.ts must not re-introduce spreadGroupWarmupSliced or any window-paced wait
    //    or secondary upload loop inside spreadGroupWarmup.
    expect(deferUploadSrc).not.toMatch(/\bspreadGroupWarmupSliced\b/);
    const spreadWarmupMatch = deferUploadSrc.match(
      /export\s+async\s+function\s+spreadGroupWarmup[\s\S]*?\n\}/,
    );
    expect(spreadWarmupMatch).not.toBeNull();
    const spreadWarmupBody = spreadWarmupMatch![0];
    expect(spreadWarmupBody).not.toMatch(/\bspreadTextureUploads\b/);
    expect(spreadWarmupBody).not.toMatch(/\byieldAnimationFrame\b/);
    expect(spreadWarmupBody).not.toMatch(/\brequestAnimationFrame\b/);
    expect(spreadWarmupBody).not.toMatch(/\brequestIdleCallback\b/);
    expect(spreadWarmupBody).not.toMatch(/\bsetTimeout\b/);
  });

  it('Ruling 538lq Item 2: skips hidden fallback descendants and orders queued deferred jobs by walk priority while clamping XR batchSize to 1', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();

    const pillars = new THREE.Group();
    pillars.name = 'area_4_pillars';
    pillars.userData.areaId = '4';
    pillars.visible = false;
    pillars.add(makeTexturedMesh('pillars_a', 'p_tex_a'));
    pillars.add(makeTexturedMesh('pillars_b', 'p_tex_b'));
    scene.add(pillars);

    const ramp = new THREE.Group();
    ramp.name = 'area_3_ramp';
    ramp.userData.areaId = '3';
    ramp.visible = false;
    const rampVis = makeTexturedMesh('ramp_visible', 'r_tex_vis');
    const rampHidden = makeTexturedMesh('ramp_hidden_fallback', 'r_tex_hid');
    rampHidden.visible = false;
    ramp.add(rampVis, rampHidden);
    scene.add(ramp);

    const { renderer, events } = makeMockRenderer(false);
    // Enqueue pillars first, then ramp before stepping — ramp (priority 1) must run ahead of pillars (priority 2).
    const pPillars = queue.enqueueDeferredObject(pillars, { passes: [{ batchSize: 4 }] });
    const pRamp = queue.enqueueDeferredObject(ramp, { passes: [{ batchSize: 4 }] });

    // Step 1 (desktop): ramp compiles ONLY ramp_visible (hidden fallback skipped).
    const r1 = queue.stepFrame({ frameToken: 1, renderer, scene, camera, worldRoot: scene });
    expect(r1.phase).toBe('compile');
    expect(r1.compiledThisFrame).toBe(1);
    expect(events).toEqual(['compile:ramp_visible']);
    await Promise.resolve();
    await Promise.resolve();

    // Step 2: ramp finishes JIT and resolves before pillars starts.
    const r2 = queue.stepFrame({ frameToken: 2, renderer, scene, camera, worldRoot: scene });
    expect(r2.phase).toBe('jit');
    await pRamp;

    // Step 3 (XR presenting): even though pillars requested batchSize 4, XR clamps it to 1 mesh.
    renderer.xr!.isPresenting = true;
    const r3 = queue.stepFrame({ frameToken: 3, renderer, scene, camera, worldRoot: scene });
    expect(r3.phase).toBe('compile');
    expect(r3.compiledThisFrame).toBe(1);
    expect(events).toContain('compile:pillars_a');
    expect(events).not.toContain('compile:pillars_b');
    await Promise.resolve();
    await Promise.resolve();
    queue.stepFrame({ frameToken: 4, renderer, scene, camera, worldRoot: scene });
    queue.stepFrame({ frameToken: 5, renderer, scene, camera, worldRoot: scene });
    await Promise.resolve();
    await Promise.resolve();
    queue.stepFrame({ frameToken: 6, renderer, scene, camera, worldRoot: scene });
    await pPillars;
  });

  it('Ruling 538lu Item 3: warms shown-later Area 7 Kings and Scorpion subtrees marked warmupShownLater while keeping hidden fallbacks skipped', async () => {
    const queue = new EngineWarmupQueue();
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();

    const gallery = new THREE.Group();
    gallery.name = 'area_7_gallery';
    gallery.userData.areaId = '7';
    gallery.visible = false;

    const stagingFallback = makeTexturedMesh('gallery_kings_staging_fallback', 'staging_tex');
    stagingFallback.visible = false;
    gallery.add(stagingFallback);

    const scorpionRoot = new THREE.Group();
    scorpionRoot.name = 'scorpion_root';
    scorpionRoot.visible = false;
    scorpionRoot.userData.warmupShownLater = true;
    const carapace = makeTexturedMesh('scorpion_carapace', 'scorp_tex');
    scorpionRoot.add(carapace);
    gallery.add(scorpionRoot);

    const kingsGroup = new THREE.Group();
    kingsGroup.name = 'gallery_in_work_kings';
    kingsGroup.visible = false;
    kingsGroup.userData.warmupShownLater = true;
    const king7 = makeTexturedMesh('king7', 'king7_tex');
    const king2 = makeTexturedMesh('king_right2', 'king2_tex');
    const footAo = makeTexturedMesh('gallery_kings_foot_contact_ao', 'foot_ao_tex');
    kingsGroup.add(king7, king2, footAo);
    gallery.add(kingsGroup);

    scene.add(gallery);

    const { renderer, events } = makeMockRenderer(false);
    const pGallery = queue.enqueueDeferredObject(gallery, { passes: [{ batchSize: 4 }] });

    const r1 = queue.stepFrame({ frameToken: 1, renderer, scene, camera, worldRoot: scene });
    expect(r1.phase).toBe('compile');
    expect(r1.compiledThisFrame).toBe(4);
    expect(events).toEqual([
      'compile:scorpion_carapace',
      'compile:king7',
      'compile:king_right2',
      'compile:gallery_kings_foot_contact_ao',
    ]);
    // Permanently hidden staging fallback must never be compiled.
    expect(events).not.toContain('compile:gallery_kings_staging_fallback');
    // Hidden subtrees must be restored to visible = false after compileAsync.
    expect(scorpionRoot.visible).toBe(false);
    expect(kingsGroup.visible).toBe(false);

    await Promise.resolve();
    await Promise.resolve();

    const r2 = queue.stepFrame({ frameToken: 2, renderer, scene, camera, worldRoot: scene });
    expect(r2.phase).toBe('jit');
    expect(r2.jitThisFrame).toBe(4);
    expect(scorpionRoot.visible).toBe(false);
    expect(kingsGroup.visible).toBe(false);
    await pGallery;
  });
});
