import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PREPARE_STALL_TIMEOUT_MS,
  isEnterVrAllowed,
  isPrepared,
  onEnterVrAllowed,
  onPrepareProgress,
  prepareAllAreas,
  registerAreaPreparer,
  resetAreaPreparerForTests,
} from './prepare';

afterEach(() => {
  vi.useRealTimers();
  resetAreaPreparerForTests();
});

describe('src/core/prepare', () => {
  it('resolves immediately by default when no preparer is registered', async () => {
    const seen: number[] = [];
    const unsub = onPrepareProgress((f) => seen.push(f));
    expect(isPrepared()).toBe(true);
    expect(seen).toEqual([1]);
    await prepareAllAreas();
    expect(isPrepared()).toBe(true);
    unsub();
  });

  it('tracks monotonic progress, deduplicates concurrent calls, and marks prepared on completion', async () => {
    let release!: () => void;
    let report!: (f: number) => void;
    const runner = vi.fn(
      (cb: (f: number) => void) =>
        new Promise<void>((resolve) => {
          report = cb;
          release = resolve;
        }),
    );

    registerAreaPreparer(runner);
    expect(isPrepared()).toBe(false);

    const seen: number[] = [];
    const unsub = onPrepareProgress((f) => seen.push(f));
    expect(seen).toEqual([0]);

    const p1 = prepareAllAreas();
    const p2 = prepareAllAreas();
    expect(runner).toHaveBeenCalledTimes(1);

    report(0.25);
    report(0.1); // non-monotonic ignored
    report(0.75);
    expect(seen).toEqual([0, 0.25, 0.75]);
    expect(isPrepared()).toBe(false);

    release();
    await Promise.all([p1, p2]);

    expect(isPrepared()).toBe(true);
    expect(seen[seen.length - 1]).toBe(1);
    unsub();
  });

  it('unlocks Enter VR after 90 s with no progress change while keeping isPrepared() truthful', () => {
    vi.useFakeTimers();
    let report!: (f: number) => void;
    registerAreaPreparer(
      (cb) =>
        new Promise<void>(() => {
          report = cb;
        }),
    );

    const allowedStates: boolean[] = [];
    const unsub = onEnterVrAllowed((ok) => allowedStates.push(ok));
    expect(isPrepared()).toBe(false);
    expect(isEnterVrAllowed()).toBe(false);

    void prepareAllAreas();
    vi.advanceTimersByTime(60_000);
    report(0.4); // resets the 90 s stall watchdog
    vi.advanceTimersByTime(60_000);
    expect(isEnterVrAllowed()).toBe(false);

    vi.advanceTimersByTime(PREPARE_STALL_TIMEOUT_MS - 60_000);
    expect(isEnterVrAllowed()).toBe(true);
    expect(isPrepared()).toBe(false); // stays truthful
    expect(allowedStates).toEqual([false, true]);
    unsub();
  });

  it('unlocks Enter VR immediately if preparation throws while keeping isPrepared() false', async () => {
    registerAreaPreparer(() => Promise.reject(new Error('network down')));
    expect(isEnterVrAllowed()).toBe(false);
    await expect(prepareAllAreas()).rejects.toThrow('network down');
    expect(isEnterVrAllowed()).toBe(true);
    expect(isPrepared()).toBe(false);
  });
});
