import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  EngineWarmupQueue,
  selectPreDoorWarmupSlot,
  type WarmupRendererLike,
} from './roomWarmup';

function makeAreaGroup(areaId: string, visibleMatCount: number, hiddenMatCount = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = `area_${areaId}_group`;
  g.userData.areaId = areaId;
  for (let i = 0; i < visibleMatCount; i += 1) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: `area_${areaId}_vis_${i}` }));
    m.name = `area_${areaId}_mesh_${i}`;
    m.layers.mask = 0; // culled behind closed door
    g.add(m);
  }
  for (let i = 0; i < hiddenMatCount; i += 1) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: `area_${areaId}_hid_${i}` }));
    h.name = `area_${areaId}_hidden_${i}`;
    h.visible = false;
    h.layers.mask = 0;
    g.add(h);
  }
  return g;
}

function makeMockRenderer(inXr: boolean) {
  const compiled: string[] = [];
  let currentTarget: THREE.WebGLRenderTarget | null = null;
  const renderer: WarmupRendererLike = {
    info: { programs: [] },
    xr: { enabled: inXr, isPresenting: inXr },
    getRenderTarget: () => currentTarget,
    setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
      currentTarget = t;
    },
    compile: vi.fn(),
    compileAsync: vi.fn((obj: THREE.Object3D) => {
      compiled.push(obj.name);
      return Promise.resolve(obj);
    }),
    initTexture: vi.fn(),
    render: vi.fn(),
  };
  return { renderer, compiled };
}

describe('Job 494xo / Ruling 538uy — pre-door next-area warm-up slot', () => {
  it('selects the immediate next area behind the next door with matching light-pool policy', () => {
    expect(selectPreDoorWarmupSlot(['camp'])).toEqual({
      id: 'preDoorRamp',
      areaIds: ['3'],
      useConstantLightPool: false,
    });
    expect(selectPreDoorWarmupSlot(['front'])).toEqual({
      id: 'preDoorRamp',
      areaIds: ['3'],
      useConstantLightPool: false,
    });
    expect(selectPreDoorWarmupSlot(['ramp'])).toEqual({
      id: 'preDoorPillars',
      areaIds: ['4', '4a'],
      useConstantLightPool: true,
    });
    expect(selectPreDoorWarmupSlot(['pillars'])).toEqual({
      id: 'preDoorBridgeKeyroom',
      areaIds: ['4a', '5', '6'],
      useConstantLightPool: true,
    });
    expect(selectPreDoorWarmupSlot(['bridge'])).toEqual({
      id: 'preDoorGallery',
      areaIds: ['7'],
      useConstantLightPool: true,
    });
    expect(selectPreDoorWarmupSlot(['keyroom'])).toEqual({
      id: 'preDoorGallery',
      areaIds: ['7'],
      useConstantLightPool: true,
    });
    expect(selectPreDoorWarmupSlot(['gallery'])).toBeNull();
    expect(selectPreDoorWarmupSlot(['burial'])).toBeNull();
  });

  it('compiles exact visible behind-door meshes per area (0 hidden, 0 distant) and drains to 0', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const worldRoot = new THREE.Group();
    worldRoot.add(
      makeAreaGroup('3', 2, 2),
      makeAreaGroup('4', 3, 1),
      makeAreaGroup('4a', 1, 1),
      makeAreaGroup('5', 2, 1),
      makeAreaGroup('6', 1, 1),
      makeAreaGroup('7', 2, 1),
    );
    scene.add(worldRoot);

    const queue = new EngineWarmupQueue();
    const { renderer, compiled } = makeMockRenderer(true);
    let preBridgeCalls = 0;
    let deepK14Calls = 0;
    let restoreCalls = 0;

    let token = 1;
    const drainFor = async (standing: string[]) => {
      const slot = queue.createPreDoorSlotRequest(
        standing,
        2,
        () => { preBridgeCalls += 1; },
        () => { deepK14Calls += 1; },
        () => { restoreCalls += 1; },
      );
      expect(slot).not.toBeNull();
      for (let i = 0; i < 20; i += 1) {
        const res = queue.stepFrame({
          frameToken: token++,
          renderer,
          scene,
          camera,
          worldRoot,
          warmupTarget: null,
          activeRoomSlots: [slot!],
        });
        await Promise.resolve();
        await Promise.resolve();
        if (res.phase === 'idle') break;
      }
    };

    // 1. Standing in camp: warms ONLY area 3 visible meshes (2), leaves out hidden & areas 4..7.
    await drainFor(['camp']);
    expect(compiled).toEqual(['area_3_mesh_0', 'area_3_mesh_1']);
    expect(preBridgeCalls).toBeGreaterThan(0);
    expect(deepK14Calls).toBe(0);
    expect(restoreCalls).toBe(preBridgeCalls);

    // 2. Standing in ramp: warms areas 4 + 4a visible meshes (4 total), 0 hidden.
    compiled.length = 0;
    await drainFor(['ramp']);
    expect(compiled).toEqual([
      'area_4_mesh_0',
      'area_4_mesh_1',
      'area_4_mesh_2',
      'area_4a_mesh_0',
    ]);

    // 3. Standing in pillars: warms Treasury (4a) first, then areas 5 + 6 under K=14 (4 total), 0 hidden.
    compiled.length = 0;
    await drainFor(['pillars']);
    expect(compiled).toEqual([
      'area_4a_mesh_0',
      'area_5_mesh_0',
      'area_5_mesh_1',
      'area_6_mesh_0',
    ]);
    expect(deepK14Calls).toBeGreaterThan(0);

    // 4. Standing in bridge: warms area 7 under K=14 (2 total), 0 hidden.
    compiled.length = 0;
    await drainFor(['bridge']);
    expect(compiled).toEqual(['area_7_mesh_0', 'area_7_mesh_1']);

    // 5. Re-draining bridge compiles 0 additional meshes.
    compiled.length = 0;
    await drainFor(['bridge']);
    expect(compiled).toEqual([]);
  });

  it('engine.ts feeds createPreDoorSlotRequest inside stepEngineWarmup', () => {
    const engineSrc = readFileSync(resolve(__dirname, '../core/engine.ts'), 'utf8');
    expect(engineSrc).toContain('this.engineWarmup.createPreDoorSlotRequest(');
  });
});
