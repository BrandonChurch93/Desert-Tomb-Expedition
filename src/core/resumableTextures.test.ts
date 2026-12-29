import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PRESENTING_FRAME_BUDGET_MS,
  createLiveScheduler,
  flushPendingResumableTasks,
  setForceResumableForTests,
  setSchedulerPresenting,
  waitResumableTasksIdle,
} from './deferUpload';
import { createBridgeTextureAtlas } from '../world/bridge/textures';
import { createGalleryTextureAtlas } from '../world/gallery/textures';
import { createEscapeTextureAtlas } from '../world/escape/textures';
import { createScorpionMaterials } from '../creatures/scorpionMaterials';
import { createExteriorNightFraming } from '../world/escape/exteriorNightFraming';

function extractTextureBytes(tex: THREE.Texture): Uint8Array {
  const img = tex.image as { data?: ArrayBufferView } | undefined;
  if (!img?.data) {
    throw new Error(`Expected DataTexture image.data on texture "${tex.name}"`);
  }
  return new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength).slice();
}

function assertIdenticalBytes(label: string, a: Uint8Array, b: Uint8Array): void {
  expect(a.byteLength, `${label} byteLength`).toBe(b.byteLength);
  let mismatch = -1;
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) {
      mismatch = i;
      break;
    }
  }
  expect(mismatch, `${label} first byte mismatch`).toBe(-1);
}

afterEach(() => {
  setForceResumableForTests(false);
  setSchedulerPresenting(false);
});

describe('Step B: 4 ms presenting resumable scheduler & byte-identical procedural maps', () => {
  it('slices resumable generator tasks to PRESENTING_FRAME_BUDGET_MS (4 ms) and yields between frames', async () => {
    expect(PRESENTING_FRAME_BUDGET_MS).toBe(4);
    let fakeTime = 0;
    let yields = 0;
    const stepsPerFrame: number[] = [];
    let currentFrameSteps = 0;

    setSchedulerPresenting(true);
    const sched = createLiveScheduler({
      now: () => fakeTime,
      yieldFrame: async () => {
        yields += 1;
        stepsPerFrame.push(currentFrameSteps);
        currentFrameSteps = 0;
        await Promise.resolve();
      },
    });

    let completed = 0;
    await sched.enqueueResumableHigh(function* () {
      for (let i = 0; i < 10; i++) {
        fakeTime += 2; // 2 ms per step -> 2 steps fill the 4 ms presenting budget
        currentFrameSteps += 1;
        completed += 1;
        yield;
      }
    });
    if (currentFrameSteps > 0) stepsPerFrame.push(currentFrameSteps);

    expect(completed).toBe(10);
    expect(yields).toBeGreaterThanOrEqual(4);
    for (const s of stepsPerFrame) {
      expect(s).toBeLessThanOrEqual(2);
    }
  });

  it('flushResumable() finishes queued resumable work synchronously on door hold', () => {
    let fakeTime = 0;
    const sched = createLiveScheduler({
      now: () => fakeTime,
      yieldFrame: () => new Promise<void>(() => {}), // never resolves on its own
      budgetMs: 4,
    });

    let rowsDone = 0;
    void sched.enqueueResumableHigh(function* () {
      for (let y = 0; y < 32; y++) {
        fakeTime += 5;
        rowsDone += 1;
        yield;
      }
    });

    // Only 1 step ran before hitting the 4 ms budget
    expect(rowsDone).toBe(1);
    sched.flushResumable();
    expect(rowsDone).toBe(32);
  });

  it('produces byte-identical Bridge textures synchronously vs resumable row-sliced', async () => {
    setForceResumableForTests(false);
    const syncAtlas = createBridgeTextureAtlas(42, 'rough');
    const syncMaps = [
      syncAtlas.chasmWall.map,
      syncAtlas.chasmWall.roughnessMap,
      syncAtlas.chasmWall.bumpMap,
      syncAtlas.bridgeDeck.map,
      syncAtlas.bridgeDeck.roughnessMap,
      syncAtlas.bridgeDeck.bumpMap,
      syncAtlas.bladeBronze.map,
      syncAtlas.bladeBronze.roughnessMap,
      syncAtlas.bladeBronze.bumpMap,
    ].map(extractTextureBytes);

    setForceResumableForTests(true);
    const slicedAtlas = createBridgeTextureAtlas(42, 'rough');
    await waitResumableTasksIdle();
    const slicedMaps = [
      slicedAtlas.chasmWall.map,
      slicedAtlas.chasmWall.roughnessMap,
      slicedAtlas.chasmWall.bumpMap,
      slicedAtlas.bridgeDeck.map,
      slicedAtlas.bridgeDeck.roughnessMap,
      slicedAtlas.bridgeDeck.bumpMap,
      slicedAtlas.bladeBronze.map,
      slicedAtlas.bladeBronze.roughnessMap,
      slicedAtlas.bladeBronze.bumpMap,
    ].map(extractTextureBytes);

    syncMaps.forEach((bytes, idx) => assertIdenticalBytes(`bridge[${idx}]`, bytes, slicedMaps[idx]));
    syncAtlas.dispose();
    slicedAtlas.dispose();
  });

  it('produces byte-identical Gallery textures synchronously vs resumable row-sliced', async () => {
    setForceResumableForTests(false);
    const syncAtlas = createGalleryTextureAtlas(42);
    const syncMaps = [
      syncAtlas.sandstoneFloor.map,
      syncAtlas.sandstoneFloor.roughnessMap,
      syncAtlas.sandstoneFloor.bumpMap,
      syncAtlas.paintedWall.map,
      syncAtlas.paintedWall.roughnessMap,
      syncAtlas.paintedWall.bumpMap,
      syncAtlas.carvedStone.map,
      syncAtlas.carvedStone.roughnessMap,
      syncAtlas.carvedStone.bumpMap,
    ].map(extractTextureBytes);

    setForceResumableForTests(true);
    const slicedAtlas = createGalleryTextureAtlas(42);
    await waitResumableTasksIdle();
    const slicedMaps = [
      slicedAtlas.sandstoneFloor.map,
      slicedAtlas.sandstoneFloor.roughnessMap,
      slicedAtlas.sandstoneFloor.bumpMap,
      slicedAtlas.paintedWall.map,
      slicedAtlas.paintedWall.roughnessMap,
      slicedAtlas.paintedWall.bumpMap,
      slicedAtlas.carvedStone.map,
      slicedAtlas.carvedStone.roughnessMap,
      slicedAtlas.carvedStone.bumpMap,
    ].map(extractTextureBytes);

    syncMaps.forEach((bytes, idx) => assertIdenticalBytes(`gallery[${idx}]`, bytes, slicedMaps[idx]));
    syncAtlas.dispose();
    slicedAtlas.dispose();
  });

  it('produces byte-identical Escape textures synchronously vs resumable row-sliced', async () => {
    setForceResumableForTests(false);
    const syncAtlas = createEscapeTextureAtlas(42, 'rough');
    const syncMaps = [
      syncAtlas.desertSand.map,
      syncAtlas.desertSand.roughnessMap,
      syncAtlas.desertSand.bumpMap,
      syncAtlas.sandCurtain,
      syncAtlas.dustHaze,
      syncAtlas.daylightShaft,
    ].map(extractTextureBytes);

    setForceResumableForTests(true);
    const slicedAtlas = createEscapeTextureAtlas(42, 'rough');
    await waitResumableTasksIdle();
    const slicedMaps = [
      slicedAtlas.desertSand.map,
      slicedAtlas.desertSand.roughnessMap,
      slicedAtlas.desertSand.bumpMap,
      slicedAtlas.sandCurtain,
      slicedAtlas.dustHaze,
      slicedAtlas.daylightShaft,
    ].map(extractTextureBytes);

    syncMaps.forEach((bytes, idx) => assertIdenticalBytes(`escape[${idx}]`, bytes, slicedMaps[idx]));
    syncAtlas.dispose();
    slicedAtlas.dispose();
  });

  it('produces byte-identical Scorpion chitin albedo, roughness, and Sobel normal maps synchronously vs resumable row-sliced (and on urgent flush)', async () => {
    setForceResumableForTests(false);
    const syncMats = createScorpionMaterials(42);
    const syncAlbedo = extractTextureBytes(syncMats.albedoMap);
    const syncRough = extractTextureBytes(syncMats.roughnessMap);
    const syncNormal = extractTextureBytes(syncMats.normalMap);

    setForceResumableForTests(true);
    const slicedMats = createScorpionMaterials(42);
    await waitResumableTasksIdle();
    assertIdenticalBytes('scorpion.albedo', syncAlbedo, extractTextureBytes(slicedMats.albedoMap));
    assertIdenticalBytes('scorpion.roughness', syncRough, extractTextureBytes(slicedMats.roughnessMap));
    assertIdenticalBytes('scorpion.normal', syncNormal, extractTextureBytes(slicedMats.normalMap));

    // Also verify urgent door-hold flush produces identical pixels synchronously
    const flushedMats = createScorpionMaterials(42);
    flushPendingResumableTasks();
    assertIdenticalBytes('scorpion.flushed.albedo', syncAlbedo, extractTextureBytes(flushedMats.albedoMap));
    assertIdenticalBytes('scorpion.flushed.roughness', syncRough, extractTextureBytes(flushedMats.roughnessMap));
    assertIdenticalBytes('scorpion.flushed.normal', syncNormal, extractTextureBytes(flushedMats.normalMap));

    syncMats.dispose();
    slicedMats.dispose();
    flushedMats.dispose();
  });

  it('produces byte-identical exteriorNightFraming CanvasTexture maps synchronously vs resumable row-sliced', async () => {
    const prevDoc = (globalThis as { document?: unknown }).document;
    const capturePass = async (resumable: boolean): Promise<Uint8Array[]> => {
      const captured: Uint8Array[] = [];
      (globalThis as { document?: unknown }).document = {
        createElement: (tag: string) => {
          if (tag !== 'canvas') return {};
          return {
            width: 0,
            height: 0,
            getContext: () => ({
              createImageData: (w: number, h: number) => ({
                width: w,
                height: h,
                data: new Uint8ClampedArray(w * h * 4),
              }),
              putImageData: (img: { data: Uint8ClampedArray }) => {
                captured.push(new Uint8Array(img.data.buffer, img.data.byteOffset, img.data.byteLength).slice());
              },
              createLinearGradient: () => ({ addColorStop: () => {} }),
              createRadialGradient: () => ({ addColorStop: () => {} }),
              clearRect: () => {},
              fillRect: () => {},
              beginPath: () => {},
              arc: () => {},
              fill: () => {},
              stroke: () => {},
              moveTo: () => {},
              lineTo: () => {},
              closePath: () => {},
              save: () => {},
              restore: () => {},
              translate: () => {},
              rotate: () => {},
              scale: () => {},
            }),
          };
        },
      };
      setForceResumableForTests(resumable);
      const bundle = createExteriorNightFraming(42);
      if (resumable) await waitResumableTasksIdle();
      bundle.dispose();
      return captured;
    };

    try {
      const syncMaps = await capturePass(false);
      const slicedMaps = await capturePass(true);
      expect(syncMaps.length).toBeGreaterThanOrEqual(4);
      expect(slicedMaps.length).toBe(syncMaps.length);
      syncMaps.forEach((bytes, idx) =>
        assertIdenticalBytes(`exteriorNightFraming[${idx}]`, bytes, slicedMaps[idx]),
      );
    } finally {
      if (prevDoc === undefined) {
        delete (globalThis as { document?: unknown }).document;
      } else {
        (globalThis as { document?: unknown }).document = prevDoc;
      }
    }
  });
});
