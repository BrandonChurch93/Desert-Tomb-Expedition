import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  collectUniqueMaterialMeshes,
  createEscapeInPassWarmupDriver,
  ESCAPE_MAX_ACTIVE_POINT_LIGHTS,
  EscapePointLightBudgetController,
} from './escapePointLightBudget';

describe('EscapePointLightBudgetController (Ruling 538ax)', () => {
  it('caps active non-pad PointLights to 14 during escape by distance without mutating .visible, and restores cleanly when inactive', () => {
    const scene = new THREE.Scene();
    const root = new THREE.Group();
    scene.add(root);

    // 20 lit PointLights spaced from z = -110 to z = +80, plus 14 engine pads
    const lights: THREE.PointLight[] = [];
    for (let i = 0; i < 20; i++) {
      const l = new THREE.PointLight(0xffaa55, 2.5 + i * 0.1, 14, 2);
      l.position.set(0, 1, -110 + i * 10);
      l.name = `torch_${i}`;
      scene.add(l);
      lights.push(l);
    }
    const pads: THREE.PointLight[] = [];
    for (let i = 0; i < 14; i++) {
      const p = new THREE.PointLight(0x000000, 0, 1, 2);
      p.name = `engine_point_light_pad_${i + 1}`;
      scene.add(p);
      pads.push(p);
    }

    const ctrl = new EscapePointLightBudgetController();
    const stats = ctrl.apply(root, true, [0, 1, -110]);
    expect(stats.activeBefore).toBe(20);
    expect(stats.activeAfter).toBe(ESCAPE_MAX_ACTIVE_POINT_LIGHTS);
    expect(stats.suppressed).toBe(6);

    // Closest 14 lights stay on; farthest 6 are suppressed via intensity=0 (never .visible=false)
    for (let i = 0; i < 14; i++) {
      expect(lights[i]!.intensity).toBeGreaterThan(0);
      expect(lights[i]!.visible).toBe(true);
    }
    for (let i = 14; i < 20; i++) {
      expect(lights[i]!.intensity).toBe(0);
      expect(lights[i]!.visible).toBe(true);
    }

    // Moving the eye outside (z = +50) automatically restores far lights and suppresses Burial lights
    const statsOut = ctrl.apply(root, true, [0, 1, 50]);
    expect(statsOut.activeAfter).toBe(14);
    expect(lights[19]!.intensity).toBeCloseTo(2.5 + 19 * 0.1, 5);
    expect(lights[0]!.intensity).toBe(0);

    // Deactivating escape restores every single light to its exact original intensity
    ctrl.apply(root, false, [0, 1, 50]);
    for (let i = 0; i < 20; i++) {
      expect(lights[i]!.intensity).toBeCloseTo(2.5 + i * 0.1, 5);
      expect(lights[i]!.visible).toBe(true);
    }
    ctrl.dispose();
  });

  it('always preserves shadow-casting PointLights and is a no-op when <= 14 lights are active', () => {
    const scene = new THREE.Scene();
    const root = new THREE.Group();
    scene.add(root);

    const farShadow = new THREE.PointLight(0xffbb66, 5, 12, 2);
    farShadow.position.set(0, 1, 80);
    farShadow.castShadow = true;
    scene.add(farShadow);

    for (let i = 0; i < 16; i++) {
      const l = new THREE.PointLight(0xffaa55, 3, 14, 2);
      l.position.set(0, 1, -110 + i);
      scene.add(l);
    }

    const ctrl = new EscapePointLightBudgetController();
    const stats = ctrl.apply(root, true, [0, 1, -110]);
    expect(stats.activeAfter).toBe(14);
    expect(farShadow.intensity).toBe(5);
    ctrl.dispose();
  });

  it('createEscapeInPassWarmupDriver compiles 1 unique-material mesh per linear-RT frame inside [-109.5, -96.0] and detaches when done', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    const escapeRoot = new THREE.Group();
    escapeRoot.visible = false;
    scene.add(hostRoot, escapeRoot);

    const matA = new THREE.MeshStandardMaterial();
    const matB = new THREE.MeshBasicMaterial();
    const m1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matA);
    const m3 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), matB);
    escapeRoot.add(m1, m2, m3);

    expect(collectUniqueMaterialMeshes(escapeRoot)).toEqual([m1, m3]);

    const handle = createEscapeInPassWarmupDriver(escapeRoot);
    hostRoot.add(handle.driver);
    expect(handle.getRemaining()).toBe(2);
    expect(handle.driver.visible).toBe(true);

    const compiled: THREE.Object3D[] = [];
    let frameNum = 1;
    let rt: unknown = {};
    const fakeRenderer = {
      getRenderTarget: () => rt,
      info: { render: { get frame() { return frameNum; } } },
      compile: (obj: THREE.Object3D) => { compiled.push(obj); },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    const invoke = () => {
      cam.updateMatrixWorld(true);
      handle.driver.onBeforeRender(
        fakeRenderer,
        scene,
        cam,
        handle.driver.geometry,
        handle.driver.material as THREE.Material,
        null as unknown as THREE.Group,
      );
    };

    // Outside Gallery/Burial window (Gallery far-bay z=-92): no compile
    cam.position.set(0, 0, -92);
    invoke();
    expect(compiled).toEqual([]);

    // Outside window (Burial lid-slide z=-110.25): no compile
    cam.position.set(0, 0, -110.25);
    invoke();
    expect(compiled).toEqual([]);

    // Inside window but no offscreen render target: no compile
    cam.position.set(0, 0, -98);
    rt = null;
    invoke();
    expect(compiled).toEqual([]);

    // Inside window with offscreen RT: compiles 1 mesh per frame
    rt = {};
    invoke();
    expect(compiled).toEqual([m1]);
    expect(handle.getRemaining()).toBe(1);

    // Same frame (e.g. TAA sub-pass): does not compile a second mesh
    invoke();
    expect(compiled).toEqual([m1]);

    // Next frame: compiles second mesh and self-detaches
    frameNum = 2;
    invoke();
    expect(compiled).toEqual([m1, m3]);
    expect(handle.getRemaining()).toBe(0);
    expect(handle.driver.visible).toBe(false);
    expect(handle.driver.parent).toBeNull();
    expect(escapeRoot.visible).toBe(false);

    handle.dispose();
  });

  it('pre-compiles and offscreen-JIT-warms return-axis area meshes in priority order without mutating light .visible', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    const escapeRoot = new THREE.Group();
    escapeRoot.visible = false;
    const galleryGroup = new THREE.Group();
    galleryGroup.userData.areaId = '7';
    const rampGroup = new THREE.Group();
    rampGroup.userData.areaId = '3';
    const light = new THREE.PointLight(0xffaa55, 2.0, 14, 2);
    scene.add(hostRoot, escapeRoot, galleryGroup, rampGroup, light);

    const mEsc = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const mGal = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    const mRamp = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    mRamp.layers.mask = 0; // simulate room-culled mesh
    escapeRoot.add(mEsc);
    galleryGroup.add(mGal);
    rampGroup.add(mRamp);

    const handle = createEscapeInPassWarmupDriver(escapeRoot, {
      batchSize: 4,
      returnAxisAreaIds: ['7', '3'],
      jitOffscreen: true,
    });
    hostRoot.add(handle.driver);

    const compiled: THREE.Object3D[] = [];
    let currentRt: unknown = { id: 'mainLinear' };
    let offscreenRenders = 0;
    let readPixelsCalls = 0;
    const fakeRenderer = {
      getRenderTarget: () => currentRt,
      setRenderTarget: (rt: unknown) => { currentRt = rt; },
      render: () => { offscreenRenders += 1; },
      getContext: () => ({
        RGBA: 0x1908,
        FLOAT: 0x1406,
        readPixels: () => { readPixelsCalls += 1; },
      }),
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
      info: { render: { frame: 1 } },
      compile: (obj: THREE.Object3D) => { compiled.push(obj); },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    cam.position.set(0, 0, -100);
    cam.updateMatrixWorld(true);

    handle.driver.onBeforeRender(
      fakeRenderer,
      scene,
      cam,
      handle.driver.geometry,
      handle.driver.material as THREE.Material,
      null as unknown as THREE.Group,
    );

    expect(compiled).toEqual([mEsc, mGal, mRamp]);
    expect(offscreenRenders).toBe(1);
    expect(readPixelsCalls).toBe(0);
    expect(currentRt).toEqual({ id: 'mainLinear' });
    expect(mRamp.layers.mask).toBe(0);
    expect(escapeRoot.visible).toBe(false);
    expect(light.visible).toBe(true);
    expect(light.layers.mask).toBe(1);
    expect(handle.getRemaining()).toBe(0);
    expect(handle.driver.parent).toBeNull();

    handle.dispose();
  });

  it('warms escape-only programs strictly 1 per frame during standing lid-open frames after skipping the first 2 frames (Ruling 538eg)', () => {
    const scene = new THREE.Scene();
    const hostRoot = new THREE.Group();
    const escapeRoot = new THREE.Group();
    escapeRoot.visible = false;
    scene.add(hostRoot, escapeRoot);

    const mInitial = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    escapeRoot.add(mInitial);

    const mLid1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    const mLid2 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    const mLid3 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial());
    const fxGroup = new THREE.Group();
    fxGroup.visible = false;
    fxGroup.add(mLid1, mLid2, mLid3);
    scene.add(fxGroup);

    const handle = createEscapeInPassWarmupDriver(escapeRoot, {
      batchSize: 4,
      jitOffscreen: true,
      lidOpenMaxZ: -110.0,
      lidOpenSkipFrames: 2,
      collectLidOpenMeshes: () => [mLid1, mLid2, mLid3],
    });
    hostRoot.add(handle.driver);

    const compiledPerFrame: THREE.Object3D[][] = [];
    let currentRt: unknown = { id: 'mainLinear' };
    let offscreenRenders = 0;
    let readPixelsCalls = 0;
    let frameNum = 1;
    let frameCompiled: THREE.Object3D[] = [];
    const fakeRenderer = {
      getRenderTarget: () => currentRt,
      setRenderTarget: (rt: unknown) => { currentRt = rt; },
      render: () => { offscreenRenders += 1; },
      getContext: () => ({
        RGBA: 0x1908,
        FLOAT: 0x1406,
        readPixels: () => { readPixelsCalls += 1; },
      }),
      shadowMap: { autoUpdate: true },
      xr: { enabled: false },
      info: { render: { get frame() { return frameNum; } } },
      compile: (obj: THREE.Object3D) => { frameCompiled.push(obj); },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();
    const stepAtZ = (z: number) => {
      frameCompiled = [];
      cam.position.set(0, 1.6, z);
      cam.updateMatrixWorld(true);
      handle.driver.onBeforeRender(
        fakeRenderer,
        scene,
        cam,
        handle.driver.geometry,
        handle.driver.material as THREE.Material,
        null as unknown as THREE.Group,
      );
      compiledPerFrame.push([...frameCompiled]);
      frameNum += 1;
    };

    // Phase 1 (z = -100): single batched render, zero readPixels
    stepAtZ(-100);
    expect(compiledPerFrame[0]).toEqual([mInitial]);
    expect(offscreenRenders).toBe(1);
    expect(readPixelsCalls).toBe(0);
    expect(handle.driver.parent).toBe(hostRoot); // stays attached for Phase 2

    // First 2 frames at lid-open Z (-110.25, f0458..f0459): skipped with zero work
    stepAtZ(-110.25);
    stepAtZ(-110.25);
    expect(compiledPerFrame[1]).toEqual([]);
    expect(compiledPerFrame[2]).toEqual([]);
    expect(readPixelsCalls).toBe(0);

    // Standing lid-open frames (f0460..f0462): strictly 1 program + 1 readPixels per frame
    stepAtZ(-110.25);
    expect(compiledPerFrame[3]).toEqual([mLid1]);
    expect(readPixelsCalls).toBe(1);
    expect(fxGroup.visible).toBe(false);

    stepAtZ(-110.25);
    expect(compiledPerFrame[4]).toEqual([mLid2]);
    expect(readPixelsCalls).toBe(2);

    stepAtZ(-110.25);
    expect(compiledPerFrame[5]).toEqual([mLid3]);
    expect(readPixelsCalls).toBe(3);
    expect(fxGroup.visible).toBe(false);
    expect(handle.getRemaining()).toBe(0);
    expect(handle.driver.parent).toBeNull();

    handle.dispose();
  });
});
