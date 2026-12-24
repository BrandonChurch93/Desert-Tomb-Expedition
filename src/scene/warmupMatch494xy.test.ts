import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  EngineWarmupQueue,
  RoomWarmupQueue,
  runWarmupJitDraw,
  type WarmupRendererLike,
} from './roomWarmup';

type XrAwareRenderTarget = THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean };

/**
 * Mirrors Three.js 0.185 WebGLPrograms.getParameters() target-dependent program key fields
 * (`three.module.js` lines 7698-7708 and 7735): `toneMapping` and `outputColorSpace`.
 */
function threeProgramKeyForTarget(
  renderer: { toneMapping: THREE.ToneMapping; outputColorSpace: string },
  target: XrAwareRenderTarget | null,
  material: THREE.Material,
): { toneMapping: THREE.ToneMapping; outputColorSpace: string } {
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
  return { toneMapping, outputColorSpace };
}

function makeTestScene() {
  const scene = new THREE.Scene();
  const world = new THREE.Group();
  const area = new THREE.Group();
  area.userData.areaId = 'pillars';
  const mat = new THREE.MeshStandardMaterial({ color: 0xb09060 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  mesh.name = 'pillars_warmup_match_mesh';
  mesh.layers.mask = 0;
  area.add(mesh);
  world.add(area);
  scene.add(world);
  scene.add(new THREE.PointLight(0xffffff, 1, 10));
  const camera = new THREE.PerspectiveCamera();
  return { scene, world, mesh, mat, camera };
}

describe('Job 494xy / Ruling 538vl: warm-up draw matches live picture program key', () => {
  it('runWarmupJitDraw in XR binds an offscreen 4x4 target that yields the live XR picture program key (TONE_MAPPING + SRGB)', () => {
    const { scene, mesh, mat, camera } = makeTestScene();
    let currentTarget: XrAwareRenderTarget | null = null;
    let targetDuringDraw: XrAwareRenderTarget | null | undefined;
    let xrEnabledDuringDraw: boolean | undefined;

    const renderer: WarmupRendererLike & {
      toneMapping: THREE.ToneMapping;
      outputColorSpace: string;
    } = {
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      xr: { enabled: true, isPresenting: true },
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => Promise.resolve(obj)),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(() => {
        targetDuringDraw = currentTarget;
        xrEnabledDuringDraw = renderer.xr?.enabled;
      }),
    };

    runWarmupJitDraw(renderer, scene, camera, [mesh]);

    expect(renderer.render).toHaveBeenCalledTimes(1);
    // Must still draw offscreen (never into the live framebuffer) with XR stereo disabled.
    expect(targetDuringDraw).not.toBeNull();
    expect(targetDuringDraw).toBeDefined();
    expect(xrEnabledDuringDraw).toBe(false);
    // Renderer state restored after draw.
    expect(renderer.getRenderTarget!()).toBeNull();
    expect(renderer.xr!.enabled).toBe(true);

    // Three.js program key during warm-up draw must match the live XR picture (target === null).
    const liveXrKey = threeProgramKeyForTarget(renderer, null, mat);
    const warmupKey = threeProgramKeyForTarget(renderer, targetDuringDraw ?? null, mat);
    expect(warmupKey).toEqual(liveXrKey);
    expect(warmupKey).toEqual({
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
    });
  });

  it('RoomWarmupQueue.step in XR yields the live XR picture program key for both compileAsync and the 4x4 JIT draw', () => {
    const { scene, world, mat, camera } = makeTestScene();
    let currentTarget: XrAwareRenderTarget | null = null;
    const compileKeys: Array<{ toneMapping: THREE.ToneMapping; outputColorSpace: string }> = [];
    const drawKeys: Array<{ toneMapping: THREE.ToneMapping; outputColorSpace: string }> = [];
    const programs: unknown[] = [];

    const renderer: WarmupRendererLike & {
      toneMapping: THREE.ToneMapping;
      outputColorSpace: string;
    } = {
      toneMapping: THREE.CustomToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      xr: { enabled: true, isPresenting: true },
      info: { programs },
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        const key = threeProgramKeyForTarget(renderer, currentTarget, mat);
        compileKeys.push(key);
        programs.push(key);
        return Promise.resolve(obj);
      }),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(() => {
        drawKeys.push(threeProgramKeyForTarget(renderer, currentTarget, mat));
      }),
    };

    const queue = new RoomWarmupQueue(['pillars'], 2);
    const res = queue.step(renderer, scene, camera, world);
    expect(res.compiledThisFrame).toBe(1);
    expect(compileKeys).toHaveLength(1);
    expect(drawKeys).toHaveLength(1);

    const liveXrKey = threeProgramKeyForTarget(renderer, null, mat);
    expect(compileKeys[0]).toEqual(liveXrKey);
    expect(drawKeys[0]).toEqual(liveXrKey);
  });

  it('RoomWarmupQueue.step on desktop yields the Sampler offscreen program key for both compileAsync and the 4x4 JIT draw', () => {
    const { scene, world, mat, camera } = makeTestScene();
    let currentTarget: XrAwareRenderTarget | null = null;
    const compileKeys: Array<{ toneMapping: THREE.ToneMapping; outputColorSpace: string }> = [];
    const drawKeys: Array<{ toneMapping: THREE.ToneMapping; outputColorSpace: string }> = [];
    const programs: unknown[] = [];

    const renderer: WarmupRendererLike & {
      toneMapping: THREE.ToneMapping;
      outputColorSpace: string;
    } = {
      toneMapping: THREE.NoToneMapping,
      outputColorSpace: THREE.SRGBColorSpace,
      xr: { enabled: false, isPresenting: false },
      info: { programs },
      compile: vi.fn(),
      compileAsync: vi.fn((obj: THREE.Object3D) => {
        const key = threeProgramKeyForTarget(renderer, currentTarget, mat);
        compileKeys.push(key);
        programs.push(key);
        return Promise.resolve(obj);
      }),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(() => {
        drawKeys.push(threeProgramKeyForTarget(renderer, currentTarget, mat));
      }),
    };

    const samplerTarget = new THREE.WebGLRenderTarget(320, 180, { type: THREE.HalfFloatType });
    const liveDesktopKey = threeProgramKeyForTarget(renderer, samplerTarget, mat);

    const queue = new RoomWarmupQueue(['pillars'], 2);
    const res = queue.step(renderer, scene, camera, world);
    expect(res.compiledThisFrame).toBe(1);
    expect(compileKeys).toHaveLength(1);
    expect(drawKeys).toHaveLength(1);
    expect(compileKeys[0]).toEqual(liveDesktopKey);
    expect(drawKeys[0]).toEqual(liveDesktopKey);
    expect(renderer.getRenderTarget!()).toBeNull();
    samplerTarget.dispose();
  });

  it('EngineWarmupQueue in XR still yields the live XR picture program key even if a non-XR offscreen target was bound', () => {
    const { scene, world, mat, camera } = makeTestScene();
    const strayOffscreenTarget = new THREE.WebGLRenderTarget(64, 64);
    let currentTarget: XrAwareRenderTarget | null = strayOffscreenTarget;
    const compileKeys: Array<{ toneMapping: THREE.ToneMapping; outputColorSpace: string }> = [];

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
        compileKeys.push(threeProgramKeyForTarget(renderer, currentTarget, mat));
        return Promise.resolve(obj);
      }),
      getRenderTarget: () => currentTarget,
      setRenderTarget: (t: THREE.WebGLRenderTarget | null) => {
        currentTarget = t as XrAwareRenderTarget | null;
      },
      render: vi.fn(),
    };

    const queue = new EngineWarmupQueue();
    queue.stepFrame({
      frameToken: 1,
      renderer,
      scene,
      camera,
      worldRoot: world,
      activeRoomSlots: [{ id: 'pillars', areaIds: ['pillars'], batchSize: 1 }],
    });

    const liveXrKey = threeProgramKeyForTarget(renderer, null, mat);
    expect(compileKeys).toHaveLength(1);
    expect(compileKeys[0]).toEqual(liveXrKey);
    expect(renderer.getRenderTarget!()).toBe(strayOffscreenTarget);
    strayOffscreenTarget.dispose();
  });
});
