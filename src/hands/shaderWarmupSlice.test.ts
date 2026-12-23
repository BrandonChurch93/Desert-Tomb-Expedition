import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_MAX_HANDS_PROGRAMS_PER_FRAME,
  HandsShaderWarmupSlicer,
  getMaterialProgramBucketKey,
  handsShaderWarmupSlicer,
  type WarmupSliceEnvironment,
} from './shaderWarmupSlice';

function createFakeEnv(initial: { overlay?: boolean; live?: boolean } = {}) {
  let overlay = initial.overlay ?? true;
  let live = initial.live ?? true;
  let nextId = 1;
  const queued = new Map<number, () => void>();
  const env: WarmupSliceEnvironment = {
    isOverlayPresent: () => overlay,
    isLiveMode: () => live,
    scheduleFrame: (cb) => {
      const id = nextId++;
      queued.set(id, cb);
      return id;
    },
    cancelFrame: (id) => {
      queued.delete(id);
    },
  };
  return {
    env,
    setOverlay: (v: boolean) => {
      overlay = v;
    },
    setLive: (v: boolean) => {
      live = v;
    },
    tickFrame: () => {
      const entries = [...queued.entries()];
      queued.clear();
      for (const [, cb] of entries) cb();
    },
    queuedCount: () => queued.size,
  };
}

function makeTex(): THREE.DataTexture {
  return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
}

describe('hands shader warm-up slicer', () => {
  it('is a no-op in Node/Vitest (default browser environment)', async () => {
    expect(handsShaderWarmupSlicer.isActive()).toBe(false);
    const root = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
    root.add(mesh);
    handsShaderWarmupSlicer.registerMeshes(root, [mesh]);
    expect(mesh.visible).toBe(true);
    expect(handsShaderWarmupSlicer.pendingCount).toBe(0);
    await handsShaderWarmupSlicer.waitUntilComplete();
  });

  it('groups materials by shader program feature signature', () => {
    const tex = makeTex();
    const wood = new THREE.MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex });
    const leather = new THREE.MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex });
    const iron = new THREE.MeshStandardMaterial({
      map: tex,
      normalMap: tex,
      roughnessMap: tex,
      metalnessMap: tex,
    });
    const steel = new THREE.MeshStandardMaterial({ normalMap: tex });
    const brass = new THREE.MeshStandardMaterial({ normalMap: tex, roughnessMap: tex });
    const inlay = new THREE.MeshStandardMaterial({});

    expect(getMaterialProgramBucketKey(wood)).toBe(getMaterialProgramBucketKey(leather));
    const distinct = new Set([
      getMaterialProgramBucketKey(wood),
      getMaterialProgramBucketKey(iron),
      getMaterialProgramBucketKey(steel),
      getMaterialProgramBucketKey(brass),
      getMaterialProgramBucketKey(inlay),
    ]);
    expect(distinct.size).toBe(5);
  });

  it('reveals at most 1 distinct program bucket per frame once root becomes visible and waits 1 frame to render', async () => {
    const fake = createFakeEnv({ overlay: true, live: true });
    const slicer = new HandsShaderWarmupSlicer(fake.env, 1, 0, 0);
    expect(DEFAULT_MAX_HANDS_PROGRAMS_PER_FRAME).toBeLessThanOrEqual(2);

    const tex = makeTex();
    const root = new THREE.Group();
    root.visible = false;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const mWood = new THREE.Mesh(
      geom,
      new THREE.MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex }),
    );
    const mLeather = new THREE.Mesh(
      geom,
      new THREE.MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex }),
    );
    const mIron = new THREE.Mesh(
      geom,
      new THREE.MeshStandardMaterial({ map: tex, normalMap: tex, roughnessMap: tex, metalnessMap: tex }),
    );
    const mInlay = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    root.add(mWood, mLeather, mIron, mInlay);

    slicer.registerMeshes(root, [mWood, mLeather, mIron, mInlay]);
    expect([mWood.visible, mLeather.visible, mIron.visible, mInlay.visible]).toEqual([
      false,
      false,
      false,
      false,
    ]);

    // While root is still hidden by crate gate, no meshes reveal yet.
    fake.tickFrame();
    expect([mWood.visible, mLeather.visible, mIron.visible, mInlay.visible]).toEqual([
      false,
      false,
      false,
      false,
    ]);

    // Crate gate opens: 3 distinct buckets should reveal across 3 frames (wood+leather share 1 bucket).
    root.visible = true;
    let done = false;
    const waitPromise = slicer.waitUntilComplete().then(() => {
      done = true;
    });

    // Frame 1: bucket 1 (wood + leather)
    fake.tickFrame();
    expect([mWood.visible, mLeather.visible, mIron.visible, mInlay.visible]).toEqual([
      true,
      true,
      false,
      false,
    ]);
    await Promise.resolve();
    expect(done).toBe(false);

    // Frame 2: bucket 2 (iron)
    fake.tickFrame();
    expect([mWood.visible, mLeather.visible, mIron.visible, mInlay.visible]).toEqual([
      true,
      true,
      true,
      false,
    ]);
    await Promise.resolve();
    expect(done).toBe(false);

    // Frame 3: bucket 3 (inlay) — still needs 1 post-reveal frame before resolving
    fake.tickFrame();
    expect([mWood.visible, mLeather.visible, mIron.visible, mInlay.visible]).toEqual([
      true,
      true,
      true,
      true,
    ]);
    await Promise.resolve();
    expect(done).toBe(false);

    // Frame 4: post-reveal render frame completes -> waitUntilComplete resolves
    fake.tickFrame();
    await waitPromise;
    expect(done).toBe(true);
    expect(slicer.pendingCount).toBe(0);
  });

  it('skips detached stand-in meshes replaced by hero GLBs and flushes safely if overlay clears', () => {
    const fake = createFakeEnv({ overlay: true, live: true });
    const slicer = new HandsShaderWarmupSlicer(fake.env, 1, 0, 0);
    const root = new THREE.Group();
    root.visible = true;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const replaced = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    const kept = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ normalMap: makeTex() }));
    root.add(replaced, kept);

    slicer.registerMeshes(root, [replaced, kept]);
    // Simulate upgradeToolRootWithHero detaching the stand-in before its slice runs.
    root.remove(replaced);

    fake.tickFrame();
    expect(replaced.visible).toBe(false);
    expect(kept.visible).toBe(true);
    expect(slicer.pendingCount).toBe(0);

    // If overlay disappears while meshes are still queued, flushAll restores visibility immediately.
    const extra = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    root.add(extra);
    slicer.registerMeshes(root, [extra]);
    expect(extra.visible).toBe(false);
    fake.setOverlay(false);
    fake.tickFrame();
    expect(extra.visible).toBe(true);
    expect(slicer.pendingCount).toBe(0);
  });

  it('respects initialDelayFrames and skips revealing a procedural slice on the same frame as noteMountedProgram()', () => {
    const fake = createFakeEnv({ overlay: true, live: true });
    const slicer = new HandsShaderWarmupSlicer(fake.env, 1, 2, 0);
    const root = new THREE.Group();
    root.visible = true;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const m1 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    const m2 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ normalMap: makeTex() }));
    root.add(m1, m2);
    slicer.registerMeshes(root, [m1, m2]);

    // First 2 frames are delayed.
    fake.tickFrame();
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([false, false]);

    // Frame 3 reveals m1.
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, false]);

    // Hero tool mounts -> next frame skips revealing m2 so hero compile gets its own frame.
    slicer.noteMountedProgram();
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, false]);

    // Following frame reveals m2.
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, true]);
  });

  it('holds the next slice until onBeforeRender fires on the previous slice (prevents coalescing behind crate gate)', () => {
    const fake = createFakeEnv({ overlay: true, live: true });
    const slicer = new HandsShaderWarmupSlicer(fake.env, 1, 0, 8);
    const root = new THREE.Group();
    root.visible = true;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const m1 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    const m2 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ normalMap: makeTex() }));
    root.add(m1, m2);
    slicer.registerMeshes(root, [m1, m2]);

    // Frame 1 reveals m1 and arms its render fence.
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, false]);

    // Upstream crate gate hasn't drawn m1 yet -> m2 MUST stay hidden across subsequent rAFs.
    fake.tickFrame();
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, false]);

    // Crate gate opens and WebGL renders m1 -> onBeforeRender fires.
    m1.onBeforeRender(
      {} as THREE.WebGLRenderer,
      {} as THREE.Scene,
      {} as THREE.Camera,
      geom,
      m1.material as THREE.Material,
      {} as THREE.Group,
    );

    // Next rAF sees m1 rendered -> clears fence and reveals m2.
    fake.tickFrame();
    expect([m1.visible, m2.visible]).toEqual([true, true]);
  });

  it('494tb: never flips __heroRetryHidden stand-in meshes back to visible in stepFrame() or flushAll()', () => {
    const fake = createFakeEnv({ overlay: true, live: true });
    const slicer = new HandsShaderWarmupSlicer(fake.env, 2, 0, 8);
    const root = new THREE.Group();
    root.visible = true;
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const m1 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({}));
    const m2 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ normalMap: makeTex() }));
    const m3 = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({ roughnessMap: makeTex() }));
    root.add(m1, m2, m3);

    // Simulate buildPitchTorch/buildPryBar/buildSunDisc order: registerMeshes runs BEFORE hideStandInMeshesForLivePlay.
    slicer.registerMeshes(root, [m1, m2]);
    for (const m of [m1, m2]) {
      m.userData.__heroRetryHidden = true;
      m.visible = false;
    }
    // Also simulate registering an already-hidden stand-in.
    m3.userData.__heroRetryHidden = true;
    m3.visible = false;
    slicer.registerMeshes(root, [m3]);

    // Step several frames while #loading overlay is up -> none may flip back to visible.
    fake.tickFrame();
    fake.tickFrame();
    expect([m1.visible, m2.visible, m3.visible]).toEqual([false, false, false]);

    // Overlay disappears / flushAll runs -> still hidden.
    slicer.flushAll();
    expect([m1.visible, m2.visible, m3.visible]).toEqual([false, false, false]);
  });
});
