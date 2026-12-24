import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  EngineWarmupQueue,
  selectPreDoorWarmupSlot,
  type WarmupRendererLike,
} from './roomWarmup';

function makeAreaGroup(areaId: string, visibleCount: number): THREE.Group {
  const g = new THREE.Group();
  g.name = `area_${areaId}`;
  g.userData = { areaId };
  for (let i = 0; i < visibleCount; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: `mat_${areaId}_${i}` }),
    );
    m.name = `area_${areaId}_mesh_${i}`;
    m.visible = true;
    g.add(m);
  }
  return g;
}

function makeMockRenderer() {
  const compiled: string[] = [];
  let currentTarget: THREE.WebGLRenderTarget | null = null;
  const renderer: WarmupRendererLike = {
    info: { programs: [] },
    xr: { enabled: true, isPresenting: true },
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

describe('Job 494xv / Ruling 538vg — Treasury (4a) K=14 pre-sight sliced warm-up', () => {
  it('warms Treasury (4a) under the K=14 constant light pool from ramp AND from pillars entry', () => {
    const fromRamp = selectPreDoorWarmupSlot(['ramp']);
    expect(fromRamp).not.toBeNull();
    expect(fromRamp!.areaIds).toContain('4a');
    expect(fromRamp!.useConstantLightPool).toBe(true);

    const fromPillars = selectPreDoorWarmupSlot(['pillars']);
    expect(fromPillars).not.toBeNull();
    expect(fromPillars!.areaIds).toContain('4a');
    expect(fromPillars!.useConstantLightPool).toBe(true);
  });

  it('compiles Treasury (4a) meshes in 1-mesh slices ahead of Bridge/Keyroom (5, 6) even when 5/6 come earlier in worldRoot', async () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const worldRoot = new THREE.Group();
    // Deliberately put areas 5 & 6 BEFORE 4a in worldRoot to verify nearer-first ordering
    worldRoot.add(makeAreaGroup('5', 2), makeAreaGroup('6', 1), makeAreaGroup('4a', 3));
    scene.add(worldRoot);

    const { renderer, compiled } = makeMockRenderer();
    const queue = new EngineWarmupQueue();
    let preBridgeCalls = 0;
    let k14Calls = 0;
    let frame = 0;

    const req = queue.createPreDoorSlotRequest(
      ['pillars'],
      1,
      () => {
        preBridgeCalls += 1;
      },
      () => {
        k14Calls += 1;
      },
      () => {},
    );
    expect(req).not.toBeNull();

    for (let i = 0; i < 30; i++) {
      frame += 1;
      const res = queue.stepFrame({
        frameToken: frame,
        renderer,
        scene,
        camera,
        worldRoot,
        warmupTarget: null,
        activeRoomSlots: [req!],
      });
      await Promise.resolve();
      await Promise.resolve();
      if (res.phase === 'idle') break;
    }

    expect(k14Calls).toBeGreaterThan(0);
    expect(preBridgeCalls).toBe(0);
    // All 3 Treasury (4a) meshes must be compiled FIRST, before any 5 or 6 mesh
    expect(compiled.slice(0, 3)).toEqual([
      'area_4a_mesh_0',
      'area_4a_mesh_1',
      'area_4a_mesh_2',
    ]);
    expect(compiled).toHaveLength(6);
  });
});
