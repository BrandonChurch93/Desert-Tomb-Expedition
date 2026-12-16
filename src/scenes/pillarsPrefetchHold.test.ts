import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BlockoutScene } from './blockout';

describe('Ruling 538bc Cause 3: hold pillars_treasury prefetch out of the first 2.0 s of Dig Camp', () => {
  let hadWindow = false;
  let prevWindow: unknown;

  beforeEach(() => {
    vi.useFakeTimers();
    hadWindow = 'window' in globalThis;
    prevWindow = (globalThis as { window?: unknown }).window;
    if (typeof prevWindow === 'undefined') {
      (globalThis as { window?: unknown }).window = globalThis;
    }
  });

  afterEach(() => {
    vi.useRealTimers();
    if (hadWindow) {
      (globalThis as { window?: unknown }).window = prevWindow;
    } else {
      delete (globalThis as { window?: unknown }).window;
    }
  });

  it('starts ramp_corridors immediately but holds pillars_treasury past 2,000 ms even when ramp_corridors resolves instantly', async () => {
    const scene = new BlockoutScene(1, 'rough', true);
    const triggered: Array<{ id: string; atMs: number }> = [];
    const internal = scene as unknown as {
      triggerGroupById: (id: string, z: number | null) => Promise<void>;
    };
    const origTrigger = vi
      .spyOn(internal, 'triggerGroupById')
      .mockImplementation((id: string) => {
        triggered.push({ id, atMs: Date.now() });
        return Promise.resolve();
      });

    try {
      vi.setSystemTime(0);
      scene.startPrefetchChain();
      await vi.advanceTimersByTimeAsync(0);

      expect(triggered.map((t) => t.id)).toContain('ramp_corridors');
      expect(triggered.map((t) => t.id)).not.toContain('pillars_treasury');

      // At 2,000 ms after startPrefetchChain(), pillars_treasury must still not have started.
      await vi.advanceTimersByTimeAsync(2000);
      expect(triggered.map((t) => t.id)).not.toContain('pillars_treasury');

      // By 2,250 ms, pillars_treasury starts cleanly out of the first 2.0 s window.
      await vi.advanceTimersByTimeAsync(250);
      const pillarsHit = triggered.find((t) => t.id === 'pillars_treasury');
      expect(pillarsHit).toBeDefined();
      expect(pillarsHit!.atMs).toBeGreaterThan(2000);
    } finally {
      scene.dispose();
      origTrigger.mockRestore();
    }
  });

  it('does not add delay on slower links where ramp_corridors takes 6,000 ms or longer', async () => {
    const scene = new BlockoutScene(1, 'rough', true);
    const triggered: Array<{ id: string; atMs: number }> = [];
    const internal = scene as unknown as {
      triggerGroupById: (id: string, z: number | null) => Promise<void>;
    };
    let resolveRamp!: () => void;
    const rampPromise = new Promise<void>((resolve) => {
      resolveRamp = resolve;
    });
    const origTrigger = vi
      .spyOn(internal, 'triggerGroupById')
      .mockImplementation((id: string) => {
        triggered.push({ id, atMs: Date.now() });
        if (id === 'ramp_corridors') return rampPromise;
        return Promise.resolve();
      });

    try {
      vi.setSystemTime(0);
      scene.startPrefetchChain();
      await vi.advanceTimersByTimeAsync(5999);
      expect(triggered.map((t) => t.id)).not.toContain('pillars_treasury');

      // At 6,000 ms, waitUpTo(rampP, 6000) fires and pillars_treasury starts immediately (no 6000 + 2200 stacking).
      await vi.advanceTimersByTimeAsync(1);
      const pillarsHit = triggered.find((t) => t.id === 'pillars_treasury');
      expect(pillarsHit).toBeDefined();
      expect(pillarsHit!.atMs).toBe(6000);
      resolveRamp();
    } finally {
      scene.dispose();
      origTrigger.mockRestore();
    }
  });
});
