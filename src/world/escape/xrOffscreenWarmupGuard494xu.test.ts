import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createEscapeInPassWarmupDriver } from './escapePointLightBudget';
import { buildEscapeUnit } from './index';

function makeMockRenderer(xrPresenting: boolean) {
  const xrTarget = { isXRRenderTarget: xrPresenting } as unknown as THREE.WebGLRenderTarget;
  const compile = vi.fn();
  const setRenderTarget = vi.fn();
  const render = vi.fn();
  const renderer = {
    info: { render: { frame: 0 } },
    xr: { enabled: xrPresenting, isPresenting: xrPresenting },
    getRenderTarget: () => xrTarget,
    setRenderTarget,
    compile,
    render,
    autoClear: true,
    shadowMap: { enabled: false, autoUpdate: false },
  } as unknown as THREE.WebGLRenderer;
  return { renderer, compile, setRenderTarget, render };
}

describe('Job 494xu (Ruling 538ve): skip off-screen 4x4 warmup renders while WebXR headset is presenting', () => {
  it('calls renderer.compile but skips off-screen 4x4 render() for both Phase 1 and Phase 2 when renderer.xr is presenting', () => {
    const scene = new THREE.Scene();
    const escapeGroup = new THREE.Group();
    const mPhase1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'esc_p1' }));
    escapeGroup.add(mPhase1);
    scene.add(escapeGroup);

    const mLid1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ name: 'esc_lid1' }));
    scene.add(mLid1);

    const handle = createEscapeInPassWarmupDriver(escapeGroup, {
      minZ: -109.5,
      maxZ: -97.5,
      batchSize: 1,
      jitOffscreen: true,
      lidOpenSarcophagusCenter: [0, -2.625, -110.25],
      lidOpenSarcophagusRadiusM: 3.0,
      lidOpenSkipFrames: 0,
      collectLidOpenMeshes: () => [mLid1],
    });

    const { renderer, compile, setRenderTarget, render } = makeMockRenderer(true);
    const cam = new THREE.PerspectiveCamera();

    // Phase 1 frame inside Gallery warmup band (z = -101)
    cam.position.set(0, 1.6, -101);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 1;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    // Phase 2 frame inside Burial sarcophagus radius (z = -110.5)
    cam.position.set(0, 1.6, -110.5);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 2;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    expect(compile).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(0);
    expect(setRenderTarget).toHaveBeenCalledTimes(0);

    handle.dispose();
  });

  it('keeps off-screen 4x4 warmup render() active on desktop (renderer.xr not presenting)', () => {
    const scene = new THREE.Scene();
    const escapeGroup = new THREE.Group();
    const mPhase1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'esc_p1_desk' }));
    escapeGroup.add(mPhase1);
    scene.add(escapeGroup);

    const mLid1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ name: 'esc_lid1_desk' }));
    scene.add(mLid1);

    const handle = createEscapeInPassWarmupDriver(escapeGroup, {
      minZ: -109.5,
      maxZ: -97.5,
      batchSize: 1,
      jitOffscreen: true,
      lidOpenSarcophagusCenter: [0, -2.625, -110.25],
      lidOpenSarcophagusRadiusM: 3.0,
      lidOpenSkipFrames: 0,
      collectLidOpenMeshes: () => [mLid1],
    });

    const { renderer, compile, render } = makeMockRenderer(false);
    const cam = new THREE.PerspectiveCamera();

    cam.position.set(0, 1.6, -101);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 1;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    cam.position.set(0, 1.6, -110.5);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 2;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    expect(compile).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(2);

    handle.dispose();
  });

  it('still compiles Phase 1 and Phase 2 when WebXR presents to the default framebuffer (getRenderTarget() === null)', () => {
    const scene = new THREE.Scene();
    const escapeGroup = new THREE.Group();
    const mPhase1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: 'esc_p1_xr_null' }));
    escapeGroup.add(mPhase1);
    scene.add(escapeGroup);

    const mLid1 = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ name: 'esc_lid1_xr_null' }));
    scene.add(mLid1);

    const handle = createEscapeInPassWarmupDriver(escapeGroup, {
      minZ: -109.5,
      maxZ: -97.5,
      batchSize: 1,
      jitOffscreen: true,
      lidOpenSarcophagusCenter: [0, -2.625, -110.25],
      lidOpenSarcophagusRadiusM: 3.0,
      lidOpenSkipFrames: 0,
      collectLidOpenMeshes: () => [mLid1],
    });

    const compile = vi.fn();
    const setRenderTarget = vi.fn();
    const render = vi.fn();
    const renderer = {
      info: { render: { frame: 0 } },
      xr: { enabled: true, isPresenting: true },
      getRenderTarget: () => null,
      setRenderTarget,
      compile,
      render,
      autoClear: true,
      shadowMap: { enabled: false, autoUpdate: false },
    } as unknown as THREE.WebGLRenderer;

    const cam = new THREE.PerspectiveCamera();

    cam.position.set(0, 1.6, -101);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 1;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    cam.position.set(0, 1.6, -110.5);
    cam.updateMatrixWorld(true);
    (renderer.info.render as { frame: number }).frame = 2;
    handle.driver.onBeforeRender(renderer, scene, cam, handle.driver.geometry, handle.driver.material as THREE.Material, null as never);

    expect(compile).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenCalledTimes(0);
    expect(setRenderTarget).toHaveBeenCalledTimes(0);

    handle.dispose();
  });

  it('prebuilds escape_gallery_collapse_fx hidden under escapeUnit.group with warmupWhenHidden=true on attachInPassWarmup', () => {
    const scene = new THREE.Scene();
    const unit = buildEscapeUnit({ seed: 42, tier: 'rough' });
    scene.add(unit.group);
    unit.attachInPassWarmup?.(scene);

    const fx = unit.group.getObjectByName('escape_gallery_collapse_fx');
    expect(fx).toBeDefined();
    expect(fx?.visible).toBe(false);
    expect(fx?.userData.warmupWhenHidden).toBe(true);

    for (const name of [
      'escape_torch_flames',
      'escape_torch_wall_glow',
      'escape_foreground_dust_falloff',
      'escape_foreground_flagstones',
      'escape_fallen_statue_shards',
      'escape_ceiling_collapse_depth',
    ]) {
      const m = fx?.getObjectByName(name);
      expect(m, `missing prebuilt collapse mesh ${name}`).toBeDefined();
      expect(m?.userData.warmupWhenHidden).toBe(true);
    }

    unit.dispose();
  });
});
