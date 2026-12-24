import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  EngineWarmupQueue,
  RoomWarmupQueue,
  type WarmupRendererLike,
} from './roomWarmup';

type XrAwareRenderTarget = THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };

interface ProgramFormKey {
  toneMapping: THREE.ToneMapping;
  outputColorSpace: string;
  flipSided: boolean;
  doubleSided: boolean;
  instancing: boolean;
  skinning: boolean;
  receiveShadow: boolean;
  envMapUuid: string;
}

/**
 * Mirrors Three.js 0.185 WebGLPrograms.getParameters() + prepareMaterial/renderObject two-pass
 * rules (`three.module.js` lines 7698-7736, 7892-7893, 17770-17786, 18565-18581).
 */
function threeProgramFormsForObject(
  renderer: { toneMapping: THREE.ToneMapping; outputColorSpace: string },
  target: XrAwareRenderTarget | null,
  obj: THREE.Object3D,
  material: THREE.Material,
): ProgramFormKey[] {
  const isDirectOrXr = target === null || target.isXRRenderTarget === true;
  const toneMapping = material.toneMapped
    ? isDirectOrXr
      ? renderer.toneMapping
      : THREE.NoToneMapping
    : THREE.NoToneMapping;
  const outputColorSpace =
    target === null
      ? renderer.outputColorSpace
      : target.isXRRenderTarget === true
        ? target.texture.colorSpace
        : THREE.ColorManagement.workingColorSpace;
  const meshLike = obj as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };
  const envMap = (material as THREE.MeshStandardMaterial).envMap;
  const base = {
    toneMapping,
    outputColorSpace,
    instancing: Boolean(meshLike.isInstancedMesh),
    skinning: Boolean(meshLike.isSkinnedMesh),
    receiveShadow: Boolean(obj.receiveShadow),
    envMapUuid: envMap ? envMap.uuid : '',
  };
  if (
    material.transparent === true &&
    material.side === THREE.DoubleSide &&
    material.forceSinglePass === false
  ) {
    return [
      { ...base, flipSided: true, doubleSided: false },
      { ...base, flipSided: false, doubleSided: false },
    ];
  }
  return [
    {
      ...base,
      flipSided: material.side === THREE.BackSide,
      doubleSided: material.side === THREE.DoubleSide,
    },
  ];
}

function serializeFormKey(k: ProgramFormKey): string {
  return JSON.stringify(k);
}

describe('Job 494xz / Ruling 538vs: warm-up builds the exact program forms the live draw path asks for', () => {
  it('EngineWarmupQueue.enqueueDeferredObject warms distinct instancing/receiveShadow variants sharing one material plus Points/Sprites', async () => {
    const scene = new THREE.Scene();
    const root = new THREE.Group();
    root.userData.areaId = '4a';
    const sharedMat = new THREE.MeshStandardMaterial({ color: 0xc8a464 });

    const staticMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    staticMesh.name = 'treasury_static_noshadow';
    staticMesh.receiveShadow = false;

    const shadowMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sharedMat);
    shadowMesh.name = 'treasury_static_shadow';
    shadowMesh.receiveShadow = true;

    const instancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), sharedMat, 4);
    instancedMesh.name = 'treasury_instanced_shadow';
    instancedMesh.receiveShadow = true;

    const moteMat = new THREE.PointsMaterial({ color: 0xffdd99, transparent: true });
    const motes = new THREE.Points(new THREE.BufferGeometry(), moteMat);
    motes.name = 'treasury_motes';

    root.add(staticMesh, shadowMesh, instancedMesh, motes);
    scene.add(root);
    scene.add(new THREE.PointLight(0xffffff, 1, 10));
    const camera = new THREE.PerspectiveCamera();

    let currentTarget: XrAwareRenderTarget | null = null;
    const warmedForms = new Set<string>();
    const renderer: WarmupRendererLike & {
      toneMapping: THREE.ToneMapping;
      outputColorSpace: string;
    } = {
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      xr: { enabled: true, isPresenting: true },
      info: { programs: [] },
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        const mat = (obj as THREE.Mesh).material as THREE.Material;
        for (const form of threeProgramFormsForObject(renderer, currentTarget, obj, mat)) {
          warmedForms.add(serializeFormKey(form));
        }
        return Promise.resolve(obj);
      }),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(),
    };

    const queue = new EngineWarmupQueue();
    const done = queue.enqueueDeferredObject(root, { passes: [{ batchSize: 4 }] });
    for (let f = 1; f <= 20 && !queue.getStats().idle; f++) {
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
    await done;

    for (const [obj, mat] of [
      [staticMesh, sharedMat],
      [shadowMesh, sharedMat],
      [instancedMesh, sharedMat],
      [motes, moteMat],
    ] as const) {
      for (const liveForm of threeProgramFormsForObject(renderer, null, obj, mat)) {
        expect(warmedForms.has(serializeFormKey(liveForm))).toBe(true);
      }
    }
  });

  it('RoomWarmupQueue re-warms when material side/transparent (FLIP_SIDED) or envMap changes without bumping material.version', () => {
    const scene = new THREE.Scene();
    const world = new THREE.Group();
    const area = new THREE.Group();
    area.userData.areaId = '3';
    const mat = new THREE.MeshStandardMaterial({
      color: 0xd0b080,
      side: THREE.DoubleSide,
      transparent: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.name = 'ramp_seal_veil';
    mesh.layers.mask = 0;
    area.add(mesh);
    world.add(area);
    scene.add(world);
    scene.add(new THREE.PointLight(0xffffff, 1, 10));
    const camera = new THREE.PerspectiveCamera();

    let currentTarget: XrAwareRenderTarget | null = null;
    const warmedForms = new Set<string>();
    const renderer: WarmupRendererLike & {
      toneMapping: THREE.ToneMapping;
      outputColorSpace: string;
    } = {
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      xr: { enabled: true, isPresenting: true },
      info: { programs: [] },
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        const m = (obj as THREE.Mesh).material as THREE.Material;
        for (const form of threeProgramFormsForObject(renderer, currentTarget, obj, m)) {
          warmedForms.add(serializeFormKey(form));
        }
        return Promise.resolve(obj);
      }),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(),
    };

    const queue = new RoomWarmupQueue(['3'], 2);
    // Initial warm-up: opaque DoubleSide (no FLIP_SIDED).
    const r1 = queue.step(renderer, scene, camera, world);
    expect(r1.compiledThisFrame).toBe(1);

    // Live state switches to transparent DoubleSide (two-pass: BackSide/FLIP_SIDED + FrontSide)
    // WITHOUT bumping mat.version.
    mat.transparent = true;
    const r2 = queue.step(renderer, scene, camera, world);
    expect(r2.compiledThisFrame).toBe(1);

    const liveTwoPassForms = threeProgramFormsForObject(renderer, null, mesh, mat);
    expect(liveTwoPassForms.some((f) => f.flipSided === true)).toBe(true);
    for (const form of liveTwoPassForms) {
      expect(warmedForms.has(serializeFormKey(form))).toBe(true);
    }

    // Live state later attaches an envMap WITHOUT bumping mat.version.
    const envTex = new THREE.Texture();
    mat.envMap = envTex;
    const r3 = queue.step(renderer, scene, camera, world);
    expect(r3.compiledThisFrame).toBe(1);
    for (const form of threeProgramFormsForObject(renderer, null, mesh, mat)) {
      expect(warmedForms.has(serializeFormKey(form))).toBe(true);
    }
    envTex.dispose();
  });
});
