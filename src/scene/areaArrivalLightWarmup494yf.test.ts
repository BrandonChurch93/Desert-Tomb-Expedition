import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  AREA_ARRIVAL_POINT_LIGHT_COUNTS,
  arrivalPointLightCountForObject,
  collectWarmupMeshesForAreas,
  EngineWarmupQueue,
  TREASURY_APPROACH_HIDDEN_WARMUP_NAMES,
  TREASURY_APPROACH_WARMUP_AREAS,
  type WarmupRendererLike,
} from './roomWarmup';

describe('Job 494yf / Ruling 538vy — per-area arrival light-count warm-up', () => {
  it('maps each area to its measured live arrival point-light count', () => {
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['1']).toBe(6);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['2']).toBe(6);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['3']).toBe(6);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['4']).toBe(14);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['4a']).toBe(10);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['5']).toBe(14);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['6']).toBe(14);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['7']).toBe(14);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['8']).toBe(14);
    expect(AREA_ARRIVAL_POINT_LIGHT_COUNTS['9']).toBe(14);
  });

  it('resolves arrival point-light count from own/ancestor areaId or object name', () => {
    const treasuryRoot = new THREE.Group();
    treasuryRoot.userData.areaId = '4a';
    const child = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    treasuryRoot.add(child);
    expect(arrivalPointLightCountForObject(child)).toBe(10);

    const jewelRoot = new THREE.Group();
    jewelRoot.name = 'tool_jewel';
    expect(arrivalPointLightCountForObject(jewelRoot)).toBe(10);

    const veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial());
    veil.name = 'treasury_wall_dust_veil';
    expect(arrivalPointLightCountForObject(veil)).toBe(10);

    const pillars = new THREE.Group();
    pillars.name = 'pillars_room';
    expect(arrivalPointLightCountForObject(pillars)).toBe(14);

    const front = new THREE.Group();
    front.name = 'front_arch';
    expect(arrivalPointLightCountForObject(front)).toBe(6);
  });

  it('collects hidden hero_tool_jewel_pbr, treasury_wall_dust_veil, hands, corridors, and 4a/4/5/untagged meshes for Treasury K=10 warm-up', () => {
    const root = new THREE.Group();

    const jewelGroup = new THREE.Group();
    jewelGroup.name = 'tool_jewel';
    jewelGroup.visible = false;
    jewelGroup.userData.warmupShownLater = true;
    const jewelMat = new THREE.MeshStandardMaterial({ name: 'hero_tool_jewel_pbr' });
    const jewelMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), jewelMat);
    jewelMesh.name = 'hero_tool_jewel_pbr_mesh';
    jewelGroup.add(jewelMesh);
    root.add(jewelGroup);

    const veilGroup = new THREE.Group();
    veilGroup.name = 'treasury_wall_dust_veil_asset';
    veilGroup.userData.areaId = '4a';
    const veilMat = new THREE.MeshStandardMaterial({ name: 'treasury_wall_dust_veil', transparent: true });
    const veilMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), veilMat);
    veilMesh.name = 'treasury_wall_dust_veil';
    veilGroup.add(veilMesh);
    root.add(veilGroup);

    const handsGroup = new THREE.Group();
    handsGroup.name = 'explorer-hands';
    handsGroup.visible = false;
    const handMat = new THREE.MeshStandardMaterial({ name: 'explorer_hand_mat' });
    const handMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), handMat);
    handsGroup.add(handMesh);
    root.add(handsGroup);

    const bridgeGroup = new THREE.Group();
    bridgeGroup.userData.areaId = '5';
    const bridgeMat = new THREE.MeshStandardMaterial({ name: 'bridge_brink_mat' });
    const bridgeMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), bridgeMat);
    bridgeGroup.add(bridgeMesh);
    root.add(bridgeGroup);

    const untaggedMat = new THREE.MeshStandardMaterial({ name: 'shared_wall_torch_mat' });
    const untaggedMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), untaggedMat);
    root.add(untaggedMesh);

    const collected = collectWarmupMeshesForAreas(
      root,
      TREASURY_APPROACH_WARMUP_AREAS,
      TREASURY_APPROACH_HIDDEN_WARMUP_NAMES,
      false,
      true,
    );

    expect(collected).toContain(jewelMesh);
    expect(collected).toContain(veilMesh);
    expect(collected).toContain(handMesh);
    expect(collected).toContain(bridgeMesh);
    expect(collected).toContain(untaggedMesh);
  });

  it('compiles the treasuryApproachK10 slot with its K=10 light-pool hook active', () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const lights: THREE.PointLight[] = [];
    for (let i = 0; i < 14; i++) {
      const l = new THREE.PointLight(0xffaa66, 1, 10);
      lights.push(l);
      scene.add(l);
    }

    const worldRoot = new THREE.Group();
    worldRoot.userData.areaId = '4a';
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ name: 'treasury_stone' }),
    );
    worldRoot.add(mesh);
    scene.add(worldRoot);

    const observedLightCounts: number[] = [];
    const renderer: WarmupRendererLike = {
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        const visibleCount = lights.filter((l) => l.visible).length;
        observedLightCounts.push(visibleCount);
        return Promise.resolve(obj);
      }),
      render: vi.fn(),
      getRenderTarget: vi.fn(() => null),
      setRenderTarget: vi.fn(),
    };

    const queue = new EngineWarmupQueue();
    const res = queue.stepFrame({
      frameToken: 1,
      renderer,
      scene,
      camera,
      worldRoot,
      warmupTarget: null,
      activeRoomSlots: [
        {
          id: 'treasuryApproachK10',
          areaIds: TREASURY_APPROACH_WARMUP_AREAS,
          batchSize: 4,
          hiddenNames: TREASURY_APPROACH_HIDDEN_WARMUP_NAMES,
          includeUntagged: true,
          onBeforeSlice: () => {
            for (let i = 0; i < lights.length; i++) {
              lights[i]!.visible = i < AREA_ARRIVAL_POINT_LIGHT_COUNTS['4a']!;
            }
          },
          onAfterSlice: () => {
            for (const l of lights) l.visible = true;
          },
        },
      ],
    });

    expect(res.phase).toBe('compile');
    expect(observedLightCounts).toEqual([10]);
    expect(lights.every((l) => l.visible)).toBe(true);
  });
});
