// Frame-yield helper for live play that never stalls if a headset browser pauses
// `window.requestAnimationFrame` during an immersive WebXR session (Ruling 538jw).
//
// Each scheduled callback / promise resolves on whichever fires first:
//   (a) the page frame callback (`window.requestAnimationFrame`), unless disabled via the test seam;
//   (b) a session frame signal (`notifySessionFrame()`) raised once per XR frame from `src/main.ts`;
//   (c) a safety timer (`DEFAULT_FRAME_YIELD_SAFETY_MS = 50` ms) so waits still progress if both pause.

/** Safety timer fallback (ms) when neither page rAF nor an XR session frame arrives first. */
export const DEFAULT_FRAME_YIELD_SAFETY_MS = 50;

interface PendingFrameWait {
  readonly id: number;
  readonly cb: () => void;
  rafId: number | null;
  timerId: ReturnType<typeof setTimeout> | null;
  settled: boolean;
}

let nextWaitId = 1;
let pageFrameCallbackDisabled = false;
const pendingWaits = new Map<number, PendingFrameWait>();
const sessionWaiters = new Set<PendingFrameWait>();

const stats = {
  resolvedByPageRaf: 0,
  resolvedBySessionFrame: 0,
  resolvedBySafetyTimer: 0,
  sessionFramesNotified: 0,
};

function cleanupWait(wait: PendingFrameWait): void {
  pendingWaits.delete(wait.id);
  sessionWaiters.delete(wait);
  if (wait.rafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(wait.rafId);
    wait.rafId = null;
  }
  if (wait.timerId !== null) {
    clearTimeout(wait.timerId);
    wait.timerId = null;
  }
}

function settleWait(wait: PendingFrameWait, source: 'pageRaf' | 'sessionFrame' | 'safetyTimer'): void {
  if (wait.settled) return;
  wait.settled = true;
  cleanupWait(wait);
  if (source === 'pageRaf') stats.resolvedByPageRaf += 1;
  else if (source === 'sessionFrame') stats.resolvedBySessionFrame += 1;
  else stats.resolvedBySafetyTimer += 1;
  wait.cb();
}

/**
 * Test seam: disables branch (a) (`window.requestAnimationFrame`) so unit tests and
 * software-headset proofs can emulate a headset browser that pauses page rAF during XR.
 */
export function setPageFrameCallbackDisabled(disabled: boolean): void {
  pageFrameCallbackDisabled = Boolean(disabled);
}

/** Returns whether branch (a) (`window.requestAnimationFrame`) is currently disabled. */
export function isPageFrameCallbackDisabled(): boolean {
  return pageFrameCallbackDisabled;
}

/** Returns cumulative resolution counters for diagnostics and tests. */
export function getFrameYieldStats(): Readonly<typeof stats> {
  return { ...stats };
}

/** Resets cumulative resolution counters (for tests). */
export function resetFrameYieldStats(): void {
  stats.resolvedByPageRaf = 0;
  stats.resolvedBySessionFrame = 0;
  stats.resolvedBySafetyTimer = 0;
  stats.sessionFramesNotified = 0;
}

/**
 * Raised once per immersive XR session frame from `renderer.setAnimationLoop` in `src/main.ts`.
 * Resolves every wait registered before this call; waits registered during callbacks defer to
 * the next frame.
 */
export function notifySessionFrame(): void {
  stats.sessionFramesNotified += 1;
  if (sessionWaiters.size === 0) return;
  const snapshot = Array.from(sessionWaiters);
  sessionWaiters.clear();
  for (const wait of snapshot) {
    settleWait(wait, 'sessionFrame');
  }
}

/**
 * Schedules `cb` to run once on whichever comes first:
 * (a) page `requestAnimationFrame` (when enabled),
 * (b) the next `notifySessionFrame()` from the XR session loop, or
 * (c) a safety `setTimeout` (`safetyMs`, default 50 ms).
 * Returns a handle accepted by `cancelScheduledFrame`.
 */
export function scheduleNextFrame(
  cb: () => void,
  safetyMs: number = DEFAULT_FRAME_YIELD_SAFETY_MS,
): number {
  const id = nextWaitId++;
  const wait: PendingFrameWait = {
    id,
    cb,
    rafId: null,
    timerId: null,
    settled: false,
  };
  pendingWaits.set(id, wait);
  sessionWaiters.add(wait);

  if (!pageFrameCallbackDisabled && typeof requestAnimationFrame === 'function') {
    wait.rafId = requestAnimationFrame(() => {
      wait.rafId = null;
      settleWait(wait, 'pageRaf');
    });
  }

  const delayMs = Math.max(0, safetyMs);
  wait.timerId = setTimeout(() => {
    wait.timerId = null;
    settleWait(wait, 'safetyTimer');
  }, delayMs);
  if (typeof wait.timerId === 'object' && wait.timerId !== null && 'unref' in wait.timerId) {
    (wait.timerId as { unref?: () => void }).unref?.();
  }

  return id;
}

/** Cancels a pending handle returned by `scheduleNextFrame`. */
export function cancelScheduledFrame(id: number): void {
  const wait = pendingWaits.get(id);
  if (!wait || wait.settled) return;
  wait.settled = true;
  cleanupWait(wait);
}

/**
 * Promise wrapper over `scheduleNextFrame`. In non-browser environments (Node/Vitest without
 * `window`), resolves immediately on a microtask so unit tests stay synchronous-fast.
 */
export function yieldNextFrame(safetyMs: number = DEFAULT_FRAME_YIELD_SAFETY_MS): Promise<void> {
  if (typeof window === 'undefined' && typeof requestAnimationFrame !== 'function') {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) => {
    scheduleNextFrame(resolve, safetyMs);
  });
}

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__DTE_FRAME_YIELD__ = {
    setPageFrameCallbackDisabled,
    isPageFrameCallbackDisabled,
    notifySessionFrame,
    getStats: getFrameYieldStats,
    resetStats: resetFrameYieldStats,
  };
}
