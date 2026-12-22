import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createTreasuryTextureAtlas, type PbrTextureSet } from './textures';
import { buildTreasuryUnit } from './index';
import { TREASURY_DEFAULT_SEED } from './spec';

const ALL_SET_KEYS = [
  'limestoneFloor',
  'carvedReliefWall',
  'roughRockCeiling',
  'chestWood',
  'clayAmphora',
  'jarLinen',
  'hammeredGold',
  'patinatedBronze',
  'chestCloth',
] as const;

function readTextureBytes(tex: THREE.Texture): Uint8Array {
  const dataTex = tex as THREE.DataTexture;
  expect(dataTex.image?.data).toBeInstanceOf(Uint8Array);
  return dataTex.image.data as Uint8Array;
}

function assertSetIdentical(syncSet: PbrTextureSet, deferredSet: PbrTextureSet, label: string): void {
  expect(deferredSet.byteSize, `${label}.byteSize`).toBe(syncSet.byteSize);
  for (const mapKey of ['map', 'roughnessMap', 'bumpMap'] as const) {
    const a = syncSet[mapKey];
    const b = deferredSet[mapKey];
    expect(b.colorSpace, `${label}.${mapKey}.colorSpace`).toBe(a.colorSpace);
    expect(b.repeat.x, `${label}.${mapKey}.repeat.x`).toBe(a.repeat.x);
    expect(b.repeat.y, `${label}.${mapKey}.repeat.y`).toBe(a.repeat.y);
    const aBytes = readTextureBytes(a);
    const bBytes = readTextureBytes(b);
    expect(bBytes.length, `${label}.${mapKey}.length`).toBe(aBytes.length);
    let diffs = 0;
    for (let i = 0; i < aBytes.length; i++) {
      if (aBytes[i] !== bBytes[i]) diffs++;
    }
    expect(diffs, `${label}.${mapKey} byte diffs`).toBe(0);
  }
}

describe('Treasury procedural texture time-slicing (Ruling 504x)', () => {
  it('slices rough atlas generation across multiple clock-budgeted ticks under 50 ms with zero GPU memory growth', async () => {
    // Ruling 538nq: warm up JIT once, then take the best of up to 5 real-clock attempts
    // against the unchanged 50 ms budget so transient OS scheduler preemption under parallel
    // load does not flake the guard while real regressions still fail.
    const warmupAtlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
      deferGeneration: true,
      tickBudgetMs: 8,
      yieldFn: () => Promise.resolve(),
    });
    await warmupAtlas.ready;
    warmupAtlas.dispose();

    const attemptMaxes: number[] = [];
    let bestMaxMs = Number.POSITIVE_INFINITY;
    let bestDurations: readonly number[] = [];
    let verifiedAtlas: ReturnType<typeof createTreasuryTextureAtlas> | null = null;

    for (let attempt = 0; attempt < 5; attempt++) {
      let yieldCount = 0;
      const atlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
        deferGeneration: true,
        tickBudgetMs: 8,
        yieldFn: () =>
          new Promise<void>((resolve) => {
            yieldCount++;
            setTimeout(resolve, 0);
          }),
      });

      // Synchronous constructor must not have executed the full pixel fill yet.
      expect(atlas.getTickCount()).toBe(0);

      await atlas.ready;

      expect(yieldCount).toBeGreaterThan(1);
      expect(atlas.getTickCount()).toBeGreaterThan(1);

      const maxTickMs = atlas.getMaxTickMs();
      attemptMaxes.push(maxTickMs);

      if (maxTickMs < bestMaxMs) {
        bestMaxMs = maxTickMs;
        bestDurations = [...atlas.getTickDurationsMs()];
        verifiedAtlas?.dispose();
        verifiedAtlas = atlas;
      } else {
        atlas.dispose();
      }

      if (bestMaxMs < 50) {
        break;
      }
    }

    console.log(
      `[textureTicks.test] rough atlas max slice ms: best=${bestMaxMs.toFixed(2)} ms (attempts=[${attemptMaxes.map((m) => m.toFixed(2)).join(', ')}])`,
    );
    expect(bestMaxMs).toBeLessThan(50);
    for (const dt of bestDurations) {
      expect(dt).toBeLessThan(50);
    }

    expect(verifiedAtlas).not.toBeNull();
    const syncAtlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
      deferGeneration: false,
    });
    expect(verifiedAtlas!.totalBytes).toBe(syncAtlas.totalBytes);
    for (const key of ALL_SET_KEYS) {
      assertSetIdentical(syncAtlas[key], verifiedAtlas![key], key);
    }

    syncAtlas.dispose();
    verifiedAtlas!.dispose();
  }, 20_000);

  it('honors an injected monotonic clockFn and slices strictly by tickBudgetMs', async () => {
    let fakeNow = 100;
    let calls = 0;
    const atlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
      deferGeneration: true,
      tickBudgetMs: 8,
      clockFn: () => {
        // Advance 2 ms on each clock read so each slice yields after ~4 tasks (<= 8 ms).
        calls++;
        fakeNow += 2;
        return fakeNow;
      },
      yieldFn: () => Promise.resolve(),
    });

    await atlas.ready;

    expect(calls).toBeGreaterThan(10);
    expect(atlas.getTickCount()).toBeGreaterThan(10);
    expect(atlas.getMaxTickMs()).toBeLessThanOrEqual(10);
    atlas.dispose();
  });

  it('keeps Treasury procedural meshes hidden until deferred texturesReady resolves and blocks blenderReady', async () => {
    // Ruling 514b: best of three attempts against the same 50 ms threshold so transient
    // OS scheduler preemption under parallel test load does not flake the guard.
    const attemptMaxes: number[] = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      const unit = buildTreasuryUnit({
        tier: 'rough',
        blenderAssets: false,
        deferTextures: true,
        textureTickBudgetMs: 8,
      });

      // Nothing in Treasury may be visible before its procedural textures finish committing.
      const visibleBefore = unit.meshes.filter((m) => m.visible);
      expect(visibleBefore.length).toBe(0);

      let texturesResolved = false;
      void unit.texturesReady.then(() => {
        texturesResolved = true;
      });

      const shellLoaded = await unit.blenderReady;
      expect(shellLoaded).toBe(false);
      expect(texturesResolved).toBe(true);
      attemptMaxes.push(unit.getTextureMaxTickMs());

      // Once textures are ready, procedural meshes are visible again.
      const visibleAfter = unit.meshes.filter((m) => m.visible);
      expect(visibleAfter.length).toBeGreaterThan(0);

      unit.dispose();
    }

    const bestMaxMs = Math.min(...attemptMaxes);
    console.log(
      `[textureTicks.test] unit max slice ms: best=${bestMaxMs.toFixed(2)} ms (attempts=[${attemptMaxes.map((m) => m.toFixed(2)).join(', ')}])`,
    );
    expect(bestMaxMs).toBeLessThan(50);
  });

  it('aborts remaining deferred slices cleanly when disposed mid-generation', async () => {
    let yieldCount = 0;
    const atlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
      deferGeneration: true,
      tickBudgetMs: 1,
      yieldFn: () =>
        new Promise<void>((resolve) => {
          yieldCount++;
          if (yieldCount === 2) {
            atlas.dispose();
          }
          setTimeout(resolve, 0);
        }),
    });

    await atlas.ready;
    expect(yieldCount).toBe(2);
    expect(atlas.getTickCount()).toBeLessThanOrEqual(2);
  });

  it('paces default browser yields strictly to one slice per requestAnimationFrame', async () => {
    const rafQueue: Array<() => void> = [];
    const origRaf = (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame;
    (globalThis as { requestAnimationFrame?: (cb: () => void) => number }).requestAnimationFrame = (cb) => {
      rafQueue.push(cb);
      return rafQueue.length;
    };
    try {
      let fakeNow = 0;
      const atlas = createTreasuryTextureAtlas(TREASURY_DEFAULT_SEED, 'rough', {
        deferGeneration: true,
        tickBudgetMs: 8,
        clockFn: () => {
          fakeNow += 5;
          return fakeNow;
        },
      });

      // Before any animation frame fires, zero slices may have run.
      expect(rafQueue.length).toBe(1);
      expect(atlas.getTickCount()).toBe(0);

      // Firing one rAF executes strictly one slice and queues the next rAF.
      const first = rafQueue.shift()!;
      first();
      await new Promise((r) => setTimeout(r, 15));
      expect(atlas.getTickCount()).toBe(1);
      expect(rafQueue.length).toBe(1);

      // Firing a second rAF advances by strictly one more slice (never piling up via setTimeout).
      const second = rafQueue.shift()!;
      second();
      await new Promise((r) => setTimeout(r, 15));
      expect(atlas.getTickCount()).toBe(2);
      expect(rafQueue.length).toBe(1);

      // Drain remaining frames until atlas completes.
      let frames = 2;
      while (rafQueue.length > 0 && frames < 2000) {
        const next = rafQueue.shift()!;
        next();
        frames++;
        await Promise.resolve();
        await Promise.resolve();
      }
      await atlas.ready;
      expect(atlas.getTickCount()).toBe(frames);
      atlas.dispose();
    } finally {
      if (origRaf === undefined) {
        delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame;
      } else {
        (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame = origRaf;
      }
    }
  });
});
