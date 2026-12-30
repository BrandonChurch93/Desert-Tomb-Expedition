import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  XR_ENTER_LABEL,
  XR_ENTER_STILL_PREPARING_LABEL,
  XR_PREPARE_TIMEOUT_MS,
  createPrepareCardController,
  formatPrepareStatus,
  type PrepareCardUiState,
} from './xr-prepare-card';
import {
  allowEarlyEnterVr,
  isEarlyEnterVrAllowed,
  isEnterVrAllowed,
  isPrepared,
  onEnterVrAllowed,
  onPrepareProgress,
  prepareAllAreas,
  registerAreaPreparer,
  resetAreaPreparerForTests,
} from '../core/prepare';

afterEach(() => {
  vi.useRealTimers();
});

function makeDeferredPrepare() {
  let prepared = false;
  let progress = 0;
  const listeners = new Set<(f: number) => void>();
  let resolveFn!: () => void;
  let rejectFn!: (err: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolveFn = res;
    rejectFn = rej;
  });
  return {
    api: {
      prepareAllAreas: vi.fn(() => promise),
      onPrepareProgress: (cb: (f: number) => void) => {
        listeners.add(cb);
        cb(progress);
        return () => { listeners.delete(cb); };
      },
      isPrepared: () => prepared,
    },
    setProgress(f: number) {
      progress = f;
      for (const cb of listeners) cb(f);
    },
    finish() {
      prepared = true;
      progress = 1;
      for (const cb of listeners) cb(1);
      resolveFn();
    },
    fail(err: unknown) {
      rejectFn(err);
    },
  };
}

describe('createPrepareCardController', () => {
  it('shows Preparing the tomb, NN% while preparing and enables Enter VR once done', async () => {
    const d = makeDeferredPrepare();
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: d.api,
      loadingUp: false,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    expect(d.api.prepareAllAreas).toHaveBeenCalledTimes(1);
    expect(latest.disabled).toBe(true);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    expect(latest.statusText).toBe('Preparing the tomb, 0%');

    d.setProgress(0.42);
    expect(latest.statusText).toBe('Preparing the tomb, 42%');
    expect(latest.disabled).toBe(true);

    d.finish();
    await Promise.resolve();
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    expect(latest.statusText).toBe('');
    ctrl.dispose();
  });

  it('enables Enter VR (still preparing) after 90 s and restores Enter VR when preparation later finishes', async () => {
    vi.useFakeTimers();
    const d = makeDeferredPrepare();
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: d.api,
      loadingUp: false,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    d.setProgress(0.65);
    expect(latest.disabled).toBe(true);
    expect(latest.statusText).toBe('Preparing the tomb, 65%');

    vi.advanceTimersByTime(XR_PREPARE_TIMEOUT_MS);
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_STILL_PREPARING_LABEL);
    expect(latest.statusText).toBe('Preparing the tomb, 65%');

    d.finish();
    await Promise.resolve();
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    expect(latest.statusText).toBe('');
    ctrl.dispose();
  });

  it('never deadlocks under webdriver even if prepareAllAreas does not resolve', () => {
    const d = makeDeferredPrepare();
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: d.api,
      loadingUp: true,
      webdriver: true,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    expect(d.api.prepareAllAreas).toHaveBeenCalledTimes(1);
    // Still disabled while loading screen is up
    expect(latest.disabled).toBe(true);
    // Enabled immediately once loading screen clears under webdriver
    ctrl.setLoadingUp(false);
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    ctrl.dispose();
  });

  it('keeps button disabled while loading screen is up even when already prepared, and recovers on failure', async () => {
    const d = makeDeferredPrepare();
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: d.api,
      loadingUp: true,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    d.fail(new Error('network error'));
    await Promise.resolve();
    await Promise.resolve();
    expect(latest.disabled).toBe(true);

    ctrl.setLoadingUp(false);
    expect(latest.disabled).toBe(false);
    expect(latest.statusText).toBe('');
    expect(formatPrepareStatus(0.996)).toBe('Preparing the tomb, 100%');
    ctrl.dispose();
  });

  it('unlocks Enter VR via onEnterVrAllowed on forced prepare error while keeping isPrepared false', async () => {
    resetAreaPreparerForTests();
    registerAreaPreparer(async (report) => {
      report(0.35);
      throw new Error('forced prepare failure');
    });
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: { prepareAllAreas, onPrepareProgress, isPrepared, isEnterVrAllowed, onEnterVrAllowed },
      loadingUp: false,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(isPrepared()).toBe(false);
    expect(isEnterVrAllowed()).toBe(true);
    expect(latest.disabled).toBe(false);
    expect(latest.prepared).toBe(false);
    ctrl.dispose();
    resetAreaPreparerForTests();
  });

  it('unlocks Enter VR (still preparing) via prepare stall watchdog while keeping isPrepared false and progress truthful', () => {
    vi.useFakeTimers();
    resetAreaPreparerForTests();
    let reportFn!: (f: number) => void;
    registerAreaPreparer((report) => {
      reportFn = report;
      return new Promise<void>(() => {});
    });
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: { prepareAllAreas, onPrepareProgress, isPrepared, isEnterVrAllowed, onEnterVrAllowed },
      loadingUp: false,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    reportFn(0.40);
    vi.advanceTimersByTime(50_000);
    expect(latest.disabled).toBe(true);
    reportFn(0.72);
    // 100 s elapsed total, but progress advanced 50 s ago -> must stay inactive
    vi.advanceTimersByTime(50_000);
    expect(isPrepared()).toBe(false);
    expect(isEnterVrAllowed()).toBe(false);
    expect(latest.disabled).toBe(true);
    expect(latest.statusText).toBe('Preparing the tomb, 72%');

    // 40 s more without progress (90 s total since last progress) -> true stall unlocks
    vi.advanceTimersByTime(40_000);
    expect(isPrepared()).toBe(false);
    expect(isEnterVrAllowed()).toBe(true);
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_STILL_PREPARING_LABEL);
    expect(latest.statusText).toBe('Preparing the tomb, 72%');
    ctrl.dispose();
    resetAreaPreparerForTests();
  });

  it('Order 215: enables Enter VR with standard label as soon as allowEarlyEnterVr fires while keeping progress line until full prep completes', async () => {
    resetAreaPreparerForTests();
    let release!: () => void;
    let reportFn!: (f: number) => void;
    registerAreaPreparer((report) => {
      reportFn = report;
      return new Promise<void>((res) => { release = res; });
    });
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: {
        prepareAllAreas,
        onPrepareProgress,
        isPrepared,
        isEnterVrAllowed,
        isEarlyEnterVrAllowed,
        onEnterVrAllowed,
      },
      loadingUp: true,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    expect(latest.disabled).toBe(true);

    // Boot finishes: #loading clears and early Enter VR is allowed
    ctrl.setLoadingUp(false);
    allowEarlyEnterVr();
    reportFn(0.15);
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    expect(latest.statusText).toBe('Preparing the tomb, 15%');
    expect(latest.prepared).toBe(false);

    release();
    await Promise.resolve();
    await Promise.resolve();
    expect(latest.disabled).toBe(false);
    expect(latest.buttonLabel).toBe(XR_ENTER_LABEL);
    expect(latest.statusText).toBe('');
    expect(latest.prepared).toBe(true);
    ctrl.dispose();
    resetAreaPreparerForTests();
  });

  it('Order 331: never shows 100% while Enter VR is disabled during tail warm-up steps', async () => {
    resetAreaPreparerForTests();
    let release!: () => void;
    let reportFn!: (f: number) => void;
    registerAreaPreparer((report) => {
      reportFn = report;
      return new Promise<void>((res) => { release = res; });
    });
    let latest!: PrepareCardUiState;
    const ctrl = createPrepareCardController({
      prepare: {
        prepareAllAreas,
        onPrepareProgress,
        isPrepared,
        isEnterVrAllowed,
        isEarlyEnterVrAllowed,
        onEnterVrAllowed,
      },
      loadingUp: false,
      webdriver: false,
      onUpdate: (s) => { latest = s; },
    });

    ctrl.start();
    for (const f of [0.995, 0.996, 1.0]) {
      reportFn(f);
      expect(latest.disabled).toBe(true);
      expect(latest.prepared).toBe(false);
      const match = latest.statusText.match(/(\d+)%/);
      expect(match).not.toBeNull();
      expect(Number(match![1])).toBeLessThan(100);
      expect(latest.statusText).toBe('Preparing the tomb, 99%');
    }

    release();
    await Promise.resolve();
    await Promise.resolve();
    expect(latest.disabled).toBe(false);
    expect(latest.prepared).toBe(true);
    expect(latest.statusText).toBe('');
    ctrl.dispose();
    resetAreaPreparerForTests();
  });
});
