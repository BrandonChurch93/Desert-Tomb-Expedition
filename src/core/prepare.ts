/**
 * Pre-headset full-area preparation coordinator.
 *
 * When a headset-capable page shows the Enter VR card, `main.ts` registers the
 * real area preparer and starts `prepareAllAreas()` at full speed behind the
 * card. Desktop play without a headset leaves the existing walk-order prefetch
 * untouched.
 */

export type PrepareProgressListener = (fraction: number) => void;
export type AreaPreparerRunner = (
  reportProgress: (fraction: number) => void,
) => Promise<void>;

const listeners = new Set<PrepareProgressListener>();
let runner: AreaPreparerRunner | null = null;
let prepared = true;
let progress = 1;
let activePromise: Promise<void> | null = null;

function setWindowPreparedFlag(value: boolean): void {
  if (typeof window !== 'undefined') {
    (window as unknown as { __areasPrepared?: boolean }).__areasPrepared = value;
  }
}

function emitProgress(next: number): void {
  const clamped = Number.isFinite(next) ? Math.max(0, Math.min(1, next)) : 0;
  if (clamped < progress && !prepared) return;
  progress = clamped;
  for (const cb of listeners) {
    cb(progress);
  }
}

/**
 * Registers the live-mode area preparer (called once from `src/main.ts`).
 * Resets prepared state to `false` (progress `0`) until `prepareAllAreas()` completes.
 */
export function registerAreaPreparer(fn: AreaPreparerRunner): void {
  runner = fn;
  prepared = false;
  progress = 0;
  activePromise = null;
  setWindowPreparedFlag(false);
  for (const cb of listeners) {
    cb(progress);
  }
}

/** Starts (or joins) full-area preparation. Resolves when all areas are ready. */
export function prepareAllAreas(): Promise<void> {
  if (prepared) {
    setWindowPreparedFlag(true);
    return Promise.resolve();
  }
  if (!runner) {
    prepared = true;
    progress = 1;
    setWindowPreparedFlag(true);
    for (const cb of listeners) {
      cb(1);
    }
    return Promise.resolve();
  }
  if (activePromise) return activePromise;

  const currentRunner = runner;
  activePromise = currentRunner((fraction) => {
    if (runner !== currentRunner) return;
    emitProgress(fraction);
  }).then(
    () => {
      if (runner !== currentRunner) return;
      prepared = true;
      progress = 1;
      setWindowPreparedFlag(true);
      for (const cb of listeners) {
        cb(1);
      }
    },
    (err) => {
      if (runner === currentRunner) {
        activePromise = null;
      }
      throw err;
    },
  );
  return activePromise;
}

/**
 * Subscribes to preparation progress in `[0, 1]`.
 * Invokes `cb` immediately with the current fraction and returns an unsubscribe function.
 */
export function onPrepareProgress(cb: PrepareProgressListener): () => void {
  listeners.add(cb);
  cb(progress);
  return () => {
    listeners.delete(cb);
  };
}

/** True once all areas have finished pre-headset preparation. */
export function isPrepared(): boolean {
  return prepared;
}

/** Test-only helper to restore default no-op state between unit tests. */
export function resetAreaPreparerForTests(): void {
  runner = null;
  prepared = true;
  progress = 1;
  activePromise = null;
  listeners.clear();
  setWindowPreparedFlag(true);
}
