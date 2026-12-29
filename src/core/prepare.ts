/**
 * Pre-headset full-area preparation coordinator.
 *
 * When a headset-capable page shows the Enter VR card, `main.ts` registers the
 * real area preparer and starts `prepareAllAreas()` at full speed behind the
 * card. Desktop play without a headset leaves the existing walk-order prefetch
 * untouched.
 */

export type PrepareProgressListener = (fraction: number) => void;
export type EnterVrAllowedListener = (allowed: boolean) => void;
export type AreaPreparerRunner = (
  reportProgress: (fraction: number) => void,
) => Promise<void>;

/** Unlock Enter VR after 90 s with no preparation progress so a stall never traps a player. */
export const PREPARE_STALL_TIMEOUT_MS = 90_000;

const listeners = new Set<PrepareProgressListener>();
const allowedListeners = new Set<EnterVrAllowedListener>();
let runner: AreaPreparerRunner | null = null;
let prepared = true;
let earlyAllowed = false;
let fallbackUnlocked = false;
let progress = 1;
let activePromise: Promise<void> | null = null;
let stallTimer: ReturnType<typeof setTimeout> | null = null;

function setWindowFlags(): void {
  if (typeof window !== 'undefined') {
    const w = window as unknown as { __areasPrepared?: boolean; __enterVrAllowed?: boolean };
    w.__areasPrepared = prepared;
    w.__enterVrAllowed = prepared || earlyAllowed || fallbackUnlocked;
  }
}

function clearStallTimer(): void {
  if (stallTimer !== null) {
    clearTimeout(stallTimer);
    stallTimer = null;
  }
}

/**
 * Order 215: allow Enter VR as soon as Dig Camp, the canyon, and the Tomb Front
 * are loaded and headset-boot-warmed, while later rooms continue preparing in
 * sliced background passes before their doorways. Keeps `isPrepared()` truthful.
 */
export function allowEarlyEnterVr(): void {
  if (prepared || earlyAllowed) return;
  earlyAllowed = true;
  clearStallTimer();
  setWindowFlags();
  if (typeof document !== 'undefined') {
    const btn = document.getElementById('xr-enter') as HTMLButtonElement | null;
    const loading = document.getElementById('loading');
    const loadingUp = Boolean(loading && !loading.classList.contains('gone'));
    if (btn && !loadingUp) {
      btn.disabled = false;
    }
  }
  for (const cb of allowedListeners) {
    cb(true);
  }
}

export function isEarlyEnterVrAllowed(): boolean {
  return earlyAllowed;
}

function unlockEnterVrFallback(): void {
  if (prepared || fallbackUnlocked) return;
  fallbackUnlocked = true;
  clearStallTimer();
  setWindowFlags();
  if (typeof document !== 'undefined') {
    const btn = document.getElementById('xr-enter') as HTMLButtonElement | null;
    const loading = document.getElementById('loading');
    const loadingUp = Boolean(loading && !loading.classList.contains('gone'));
    if (btn && !loadingUp) {
      btn.disabled = false;
    }
  }
  for (const cb of allowedListeners) {
    cb(true);
  }
}

function armStallTimer(forRunner: AreaPreparerRunner): void {
  clearStallTimer();
  stallTimer = setTimeout(() => {
    if (runner !== forRunner || prepared) return;
    unlockEnterVrFallback();
  }, PREPARE_STALL_TIMEOUT_MS);
  if (typeof stallTimer === 'object' && stallTimer !== null && 'unref' in stallTimer) {
    (stallTimer as { unref?: () => void }).unref?.();
  }
}

function emitProgress(next: number): void {
  const clamped = Number.isFinite(next) ? Math.max(0, Math.min(1, next)) : 0;
  if (clamped < progress && !prepared) return;
  const advanced = clamped > progress;
  progress = clamped;
  if (advanced && runner && !prepared && !fallbackUnlocked) {
    armStallTimer(runner);
  }
  for (const cb of listeners) {
    cb(progress);
  }
}

/**
 * Registers the live-mode area preparer (called once from `src/main.ts`).
 * Resets prepared state to `false` (progress `0`) until `prepareAllAreas()` completes.
 */
export function registerAreaPreparer(fn: AreaPreparerRunner): void {
  clearStallTimer();
  runner = fn;
  prepared = false;
  earlyAllowed = false;
  fallbackUnlocked = false;
  progress = 0;
  activePromise = null;
  setWindowFlags();
  for (const cb of listeners) {
    cb(progress);
  }
  for (const cb of allowedListeners) {
    cb(false);
  }
}

/** Starts (or joins) full-area preparation. Resolves when all areas are ready. */
export function prepareAllAreas(): Promise<void> {
  if (prepared) {
    setWindowFlags();
    return Promise.resolve();
  }
  if (!runner) {
    prepared = true;
    fallbackUnlocked = false;
    progress = 1;
    setWindowFlags();
    for (const cb of listeners) {
      cb(1);
    }
    for (const cb of allowedListeners) {
      cb(true);
    }
    return Promise.resolve();
  }
  if (activePromise) return activePromise;

  const currentRunner = runner;
  armStallTimer(currentRunner);
  activePromise = currentRunner((fraction) => {
    if (runner !== currentRunner) return;
    emitProgress(fraction);
  }).then(
    () => {
      if (runner !== currentRunner) return;
      clearStallTimer();
      prepared = true;
      progress = 1;
      setWindowFlags();
      for (const cb of listeners) {
        cb(1);
      }
      for (const cb of allowedListeners) {
        cb(true);
      }
    },
    (err) => {
      if (runner === currentRunner) {
        activePromise = null;
        unlockEnterVrFallback();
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

/**
 * Subscribes to whether Enter VR is allowed (true once prepared, or after a prepare error
 * or 90 s stall fallback). Keeps `isPrepared()` / `window.__areasPrepared` truthful.
 */
export function onEnterVrAllowed(cb: EnterVrAllowedListener): () => void {
  allowedListeners.add(cb);
  cb(prepared || earlyAllowed || fallbackUnlocked);
  return () => {
    allowedListeners.delete(cb);
  };
}

/** True once all areas have finished pre-headset preparation. */
export function isPrepared(): boolean {
  return prepared;
}

/** True when Enter VR can be activated (prepared, early-allowed after boot warm, or error/stall fallback). */
export function isEnterVrAllowed(): boolean {
  return prepared || earlyAllowed || fallbackUnlocked;
}

/** Test-only helper to restore default no-op state between unit tests. */
export function resetAreaPreparerForTests(): void {
  clearStallTimer();
  runner = null;
  prepared = true;
  earlyAllowed = false;
  fallbackUnlocked = false;
  progress = 1;
  activePromise = null;
  listeners.clear();
  allowedListeners.clear();
  setWindowFlags();
}
