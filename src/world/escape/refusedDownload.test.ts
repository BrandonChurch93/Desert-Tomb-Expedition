import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSectionLoadRetry, type SectionLoadRetry } from '../../core/sectionLoadRetry';
import { buildEscapeUnit } from './index';
import { ESCAPE_HERO_SPECS } from './heroLoader';
import {
  acquireSharedFallingSandMaps,
  loadSharedFallingSandMaps,
  SHARED_FALLING_SAND_FILES,
} from '../shared/fallingSandMaps';
import { loadEscapeNightSkyDomeTexture } from './nightSky';
import { loadEscapeSandFloodMaps } from './sandFloodMaps';
import { loadEscapeCollapseAssets } from './collapseAssets';
import { loadEscapeDebrisSparksAsset } from './debrisSparksAsset';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Stubs browser globals (`window`, `document`, `Image`, `Request`, `fetch`) so browser-only loaders run and fail cleanly. */
function stubRefusedBrowserDownloads(): { asked: string[] } {
  const asked: string[] = [];
  vi.stubGlobal('window', {});
  vi.stubGlobal(
    'Request',
    class FakeRequest {
      readonly url: string;
      constructor(input: string | { url: string }) {
        this.url = typeof input === 'string' ? input : input.url;
      }
    },
  );
  vi.stubGlobal('document', {
    createElementNS: (_ns: string, tag: string) => {
      if (tag === 'img') {
        const listeners = new Map<string, Array<(e: unknown) => void>>();
        const img: Record<string, unknown> = {
          crossOrigin: '',
          addEventListener(type: string, cb: (e: unknown) => void) {
            const list = listeners.get(type) ?? [];
            list.push(cb);
            listeners.set(type, list);
          },
          removeEventListener(type: string, cb: (e: unknown) => void) {
            const list = listeners.get(type);
            if (!list) return;
            const idx = list.indexOf(cb);
            if (idx >= 0) list.splice(idx, 1);
          },
        };
        Object.defineProperty(img, 'src', {
          set(url: string) {
            asked.push(url);
            queueMicrotask(() => {
              const errs = [...(listeners.get('error') ?? [])];
              for (const cb of errs) cb(new Error(`refused image: ${url}`));
            });
          },
        });
        return img;
      }
      return {};
    },
  });
  vi.stubGlobal('Image', class FakeImage {});
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    throw new TypeError(`refused: ${url}`);
  });
  return { asked };
}

function makeControlledRetryRule(): {
  rule: SectionLoadRetry;
  waits: number[];
  failedSections: string[];
  releaseNextWait: () => void;
  stop: () => void;
} {
  let alive = true;
  const waits: number[] = [];
  const failedSections: string[] = [];
  const waiters: Array<() => void> = [];
  const rule: SectionLoadRetry = {
    sleep: (ms: number) => {
      waits.push(ms);
      return new Promise<void>((resolve) => {
        waiters.push(resolve);
      });
    },
    keepGoing: () => alive,
    onFailed: (section) => {
      failedSections.push(section);
    },
  };
  return {
    rule,
    waits,
    failedSections,
    releaseNextWait: () => {
      const pending = waiters.splice(0, waiters.length);
      for (const fn of pending) fn();
    },
    stop: () => {
      alive = false;
      const pending = waiters.splice(0, waiters.length);
      for (const fn of pending) fn();
    },
  };
}

describe('Area 9 Escape & shared falling-sand maps — refused downloads (Ruling 538pa)', () => {
  it('with no retry rule set (capture, film, tests), escapeReady and shared falling-sand maps try once and settle as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { asked } = stubRefusedBrowserDownloads();
    const unit = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false });
    try {
      await expect(unit.escapeReady).resolves.toEqual([]);
      // Every hero GLB was attempted once (no endless retry loop without a retry rule).
      const firstHeroGlb = ESCAPE_HERO_SPECS[0]!.glb;
      const firstHeroAttempts = asked.filter((u) => u.endsWith(firstHeroGlb)).length;
      expect(firstHeroAttempts).toBe(1);

      // Shared falling-sand maps also settle to null after one try when no retry rule is set.
      const maps = await acquireSharedFallingSandMaps();
      expect(maps).toBeNull();
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play (sectionLoadRetry set), refused escape made files hold escapeReady open, retry without end, and draw no escape meshes', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { asked } = stubRefusedBrowserDownloads();
    const ctl = makeControlledRetryRule();
    setSectionLoadRetry(ctl.rule);

    const unit = buildEscapeUnit({ seed: 1, tier: 'rough', initialActive: false });
    let settled = false;
    let rejected = false;
    unit.escapeReady.then(
      () => {
        settled = true;
      },
      () => {
        rejected = true;
      },
    );

    try {
      await tick();
      await tick();

      // Today (before fix), escapeReady resolves immediately despite every file being refused.
      // Under Ruling 538pa, it MUST stay pending and schedule retries with lengthening waits.
      expect(settled).toBe(false);
      expect(rejected).toBe(false);
      expect(ctl.failedSections).toContain('escape');
      expect(ctl.waits).toContain(1000);
      // Escape group stays hidden while unready: zero escape meshes drawn.
      expect(unit.group.visible).toBe(false);

      // Release the first backoff wait -> a second attempt must fire and schedule 2000 ms.
      const firstHeroGlb = ESCAPE_HERO_SPECS[0]!.glb;
      const countBefore = asked.filter((u) => u.endsWith(firstHeroGlb)).length;
      expect(countBefore).toBeGreaterThanOrEqual(1);

      ctl.releaseNextWait();
      await tick();
      await tick();

      const countAfter = asked.filter((u) => u.endsWith(firstHeroGlb)).length;
      expect(countAfter).toBeGreaterThan(countBefore);
      expect(ctl.waits).toContain(2000);
      expect(settled).toBe(false);
    } finally {
      ctl.stop();
      await tick();
      await tick();
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play (sectionLoadRetry set), refused shared falling-sand maps stay pending and retry without end instead of returning null', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { asked } = stubRefusedBrowserDownloads();
    const ctl = makeControlledRetryRule();
    setSectionLoadRetry(ctl.rule);

    let resolved: unknown = 'PENDING';
    let rejected = false;
    const p = loadSharedFallingSandMaps().then(
      (v) => {
        resolved = v;
      },
      () => {
        rejected = true;
      },
    );

    try {
      await tick();
      await tick();

      expect(resolved).toBe('PENDING');
      expect(rejected).toBe(false);
      expect(ctl.waits).toContain(1000);
      const firstCount = asked.filter((u) => u === SHARED_FALLING_SAND_FILES.curtain).length;
      expect(firstCount).toBe(1);

      ctl.releaseNextWait();
      await tick();
      await tick();

      const secondCount = asked.filter((u) => u === SHARED_FALLING_SAND_FILES.curtain).length;
      expect(secondCount).toBe(2);
      expect(ctl.waits).toContain(2000);
      expect(resolved).toBe('PENDING');
    } finally {
      ctl.stop();
      await p;
      warn.mockRestore();
    }
  });

  it('in live play (sectionLoadRetry set), refused escape sky, sand-flood, collapse, and debris-sparks files stay pending and retry', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubRefusedBrowserDownloads();
    const ctl = makeControlledRetryRule();
    setSectionLoadRetry(ctl.rule);

    const states = [false, false, false, false];
    const promises = [
      loadEscapeNightSkyDomeTexture(),
      loadEscapeSandFloodMaps(),
      loadEscapeCollapseAssets(),
      loadEscapeDebrisSparksAsset(),
    ].map((p, idx) =>
      p.then(
        () => {
          states[idx] = true;
        },
        () => {
          // Expected only after ctl.stop() sets keepGoing() -> false
        },
      ),
    );

    try {
      await tick();
      await tick();

      expect(states).toEqual([false, false, false, false]);
      expect(ctl.failedSections.filter((s) => s === 'escape').length).toBeGreaterThanOrEqual(4);
      expect(ctl.waits).toContain(1000);
    } finally {
      ctl.stop();
      await Promise.all(promises);
      warn.mockRestore();
    }
  });
});
