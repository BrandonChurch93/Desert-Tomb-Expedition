/**
 * Pre-headset full-area preparation contract.
 *
 * Step 0 skeleton: resolves immediately so UI wiring (Enter VR card progress and
 * button enablement) can proceed in parallel while Step A wires real background
 * download/build of all areas before headset presentation.
 */

export type PrepareProgressListener = (fraction: number) => void;

const listeners = new Set<PrepareProgressListener>();
let prepared = true;
let progress = 1;

/** Starts (or joins) full-area preparation. Resolves when all areas are ready. */
export function prepareAllAreas(): Promise<void> {
  prepared = true;
  progress = 1;
  for (const cb of listeners) {
    cb(progress);
  }
  return Promise.resolve();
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
