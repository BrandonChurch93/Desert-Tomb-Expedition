import { describe, expect, it } from 'vitest';
import { createLiveScheduler, LIVE_FRAME_BUDGET_MS } from './deferUpload';

describe('live-mode time-budgeted scheduler (deferUpload)', () => {
  it('uses an 8 ms per-frame time budget', () => {
    expect(LIVE_FRAME_BUDGET_MS).toBe(8);
  });

  it('packs multiple fast tasks into one frame slice and yields once the 8 ms budget is reached', async () => {
    let clockMs = 0;
    let yieldCount = 0;
    const frameOfTask: number[] = [];

    const sched = createLiveScheduler({
      now: () => clockMs,
      yieldFrame: async () => {
        yieldCount += 1;
        clockMs += 16;
      },
      budgetMs: LIVE_FRAME_BUDGET_MS,
    });

    const done = new Promise<void>((resolve) => {
      // 4 tasks taking 3 ms each:
      // frame 0: task 0 (0->3), task 1 (3->6), task 2 (6->9 >= 8 -> yield)
      // frame 1: task 3 (25->28)
      for (let i = 0; i < 4; i++) {
        sched.enqueueHigh(() => {
          frameOfTask.push(yieldCount);
          clockMs += 3;
          if (i === 3) resolve();
        });
      }
    });

    await done;
    expect(frameOfTask).toEqual([0, 0, 0, 1]);
    expect(yieldCount).toBe(1);
  });

  it('always drains high-priority parses/builds ahead of low-priority texture/shader warmup', async () => {
    let clockMs = 0;
    const order: string[] = [];

    const sched = createLiveScheduler({
      now: () => clockMs,
      yieldFrame: async () => {
        clockMs += 16;
      },
      budgetMs: LIVE_FRAME_BUDGET_MS,
    });

    const done = new Promise<void>((resolve) => {
      // First high task exceeds 8 ms so scheduler yields before running the rest
      sched.enqueueHigh(() => {
        order.push('high-1');
        clockMs += 10;
      });
      sched.enqueueLow(() => {
        order.push('low-1');
        clockMs += 2;
        resolve();
      });
      sched.enqueueHigh(() => {
        order.push('high-2');
        clockMs += 2;
      });
    });

    await done;
    expect(order).toEqual(['high-1', 'high-2', 'low-1']);
  });

  it('pauses and resumes queued background tasks without dropping work', async () => {
    let clockMs = 0;
    const ran: string[] = [];
    const sched = createLiveScheduler({
      now: () => clockMs,
      yieldFrame: async () => {
        clockMs += 16;
      },
      budgetMs: LIVE_FRAME_BUDGET_MS,
    });

    sched.setPaused(true);
    expect(sched.isPaused()).toBe(true);

    let resolveDone!: () => void;
    const done = new Promise<void>((r) => { resolveDone = r; });
    sched.enqueueLow(() => {
      ran.push('low-a');
      clockMs += 1;
    });
    sched.enqueueLow(() => {
      ran.push('low-b');
      clockMs += 1;
      resolveDone();
    });

    // While paused, queued tasks do not run.
    await Promise.resolve();
    await Promise.resolve();
    expect(ran).toEqual([]);
    expect(sched.pendingCounts().low).toBe(2);

    // Resuming drains all queued tasks in order.
    sched.setPaused(false);
    expect(sched.isPaused()).toBe(false);
    await done;
    expect(ran).toEqual(['low-a', 'low-b']);
  });
});
