import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cancelScheduledFrame,
  DEFAULT_FRAME_YIELD_SAFETY_MS,
  getFrameYieldStats,
  isPageFrameCallbackDisabled,
  notifySessionFrame,
  resetFrameYieldStats,
  scheduleNextFrame,
  setPageFrameCallbackDisabled,
  yieldNextFrame,
} from './frameYield';
import { yieldAnimationFrame } from './deferUpload';

describe('frameYield (Ruling 538jw)', () => {
  const origRaf = globalThis.requestAnimationFrame;
  const origCancelRaf = globalThis.cancelAnimationFrame;
  const origWindow = globalThis.window;

  beforeEach(() => {
    vi.useFakeTimers();
    setPageFrameCallbackDisabled(false);
    resetFrameYieldStats();
  });

  afterEach(() => {
    vi.useRealTimers();
    setPageFrameCallbackDisabled(false);
    resetFrameYieldStats();
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancelRaf;
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      globalThis.window = origWindow;
    }
  });

  it('resolves via branch (a) page requestAnimationFrame first when enabled', () => {
    const rafQueue = new Map<number, FrameRequestCallback>();
    let rafSeq = 1;
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      const id = rafSeq++;
      rafQueue.set(id, cb);
      return id;
    });
    globalThis.cancelAnimationFrame = vi.fn((id: number) => {
      rafQueue.delete(id);
    });

    let calls = 0;
    scheduleNextFrame(() => {
      calls += 1;
    });

    expect(rafQueue.size).toBe(1);
    for (const cb of rafQueue.values()) cb(16);
    expect(calls).toBe(1);
    expect(getFrameYieldStats().resolvedByPageRaf).toBe(1);

    // Neither a later session frame nor the safety timer fires a second time.
    notifySessionFrame();
    vi.advanceTimersByTime(DEFAULT_FRAME_YIELD_SAFETY_MS * 2);
    expect(calls).toBe(1);
  });

  it('resolves via branch (b) notifySessionFrame when branch (a) is disabled via test seam', () => {
    const rafSpy = vi.fn(() => 99);
    globalThis.requestAnimationFrame = rafSpy;
    globalThis.cancelAnimationFrame = vi.fn();

    setPageFrameCallbackDisabled(true);
    expect(isPageFrameCallbackDisabled()).toBe(true);

    const order: string[] = [];
    scheduleNextFrame(() => {
      order.push('first');
      // A wait registered inside a session-frame callback must wait for the NEXT session frame.
      scheduleNextFrame(() => {
        order.push('second');
      });
    });

    expect(rafSpy).not.toHaveBeenCalled();
    expect(order).toEqual([]);

    notifySessionFrame();
    expect(order).toEqual(['first']);
    expect(getFrameYieldStats().resolvedBySessionFrame).toBe(1);

    notifySessionFrame();
    expect(order).toEqual(['first', 'second']);
    expect(getFrameYieldStats().resolvedBySessionFrame).toBe(2);
  });

  it('resolves via branch (c) safety timer when branch (a) is disabled and no session frame arrives', () => {
    globalThis.requestAnimationFrame = vi.fn(() => 1);
    globalThis.cancelAnimationFrame = vi.fn();
    setPageFrameCallbackDisabled(true);

    let fired = false;
    scheduleNextFrame(() => {
      fired = true;
    });

    vi.advanceTimersByTime(DEFAULT_FRAME_YIELD_SAFETY_MS - 1);
    expect(fired).toBe(false);

    vi.advanceTimersByTime(1);
    expect(fired).toBe(true);
    expect(getFrameYieldStats().resolvedBySafetyTimer).toBe(1);
  });

  it('cancels all branches cleanly via cancelScheduledFrame', () => {
    const cancelSpy = vi.fn();
    globalThis.requestAnimationFrame = vi.fn(() => 42);
    globalThis.cancelAnimationFrame = cancelSpy;

    let fired = false;
    const id = scheduleNextFrame(() => {
      fired = true;
    });
    cancelScheduledFrame(id);

    expect(cancelSpy).toHaveBeenCalledWith(42);
    notifySessionFrame();
    vi.advanceTimersByTime(DEFAULT_FRAME_YIELD_SAFETY_MS * 2);
    expect(fired).toBe(false);
  });

  it('yieldNextFrame and deferUpload.yieldAnimationFrame resolve on session frame when page rAF is disabled', async () => {
    (globalThis as { window?: unknown }).window = {};
    globalThis.requestAnimationFrame = vi.fn(() => 1);
    globalThis.cancelAnimationFrame = vi.fn();
    setPageFrameCallbackDisabled(true);

    let done1 = false;
    let done2 = false;
    const p1 = yieldNextFrame().then(() => {
      done1 = true;
    });
    const p2 = yieldAnimationFrame().then(() => {
      done2 = true;
    });

    await Promise.resolve();
    expect(done1).toBe(false);
    expect(done2).toBe(false);

    notifySessionFrame();
    await Promise.all([p1, p2]);
    expect(done1).toBe(true);
    expect(done2).toBe(true);
    expect(getFrameYieldStats().resolvedBySessionFrame).toBe(2);
    expect(getFrameYieldStats().resolvedByPageRaf).toBe(0);
  });
});
