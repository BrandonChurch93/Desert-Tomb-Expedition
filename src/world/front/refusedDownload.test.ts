import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { buildFrontUnit, FRONT_DEFERRED_FALLBACK_NAMES, FRONT_SECTION, type FrontUnitResult } from './index';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Refuses every fetch and records all requested URLs. */
function refuseEveryDownload(): { asked: string[]; frontGlbAskings: () => number } {
  const asked: string[] = [];
  vi.stubGlobal(
    'Request',
    class FakeRequest {
      readonly url: string;
      constructor(input: unknown) {
        this.url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
      }
    },
  );
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    throw new TypeError(`refused: ${url}`);
  });
  return {
    asked,
    frontGlbAskings: () => asked.filter((u) => u.includes('/assets/front/') && u.endsWith('.glb')).length,
  };
}

/** Builds Front as a browser page does (with `window` present while keeping the refusing `fetch`). */
function buildFrontAsInAPage(seed = 1): FrontUnitResult {
  const prevFetch = globalThis.fetch;
  const prevRequest = globalThis.Request;
  vi.stubGlobal('window', {});
  if (prevRequest) vi.stubGlobal('Request', prevRequest);
  if (prevFetch) vi.stubGlobal('fetch', prevFetch);
  return buildFrontUnit({ seed });
}

/** Counts how many of the 11 deferred fallback meshes are currently drawn (visible along their ancestor chain). */
function countDrawnFallbacks(root: THREE.Object3D): string[] {
  const target = new Set<string>(FRONT_DEFERRED_FALLBACK_NAMES);
  const drawn: string[] = [];
  root.traverse((obj) => {
    if (!target.has(obj.name)) return;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (!p.visible) return;
    }
    drawn.push(obj.name);
  });
  return drawn;
}

/** Counts any mesh under `root` that is currently drawn AND flagged as a stand-in. */
function countDrawnStandIns(root: THREE.Object3D): string[] {
  const drawn: string[] = [];
  root.traverse((obj) => {
    const o = obj as THREE.Mesh;
    if (!o.isMesh) return;
    if (obj.userData?.isStandIn !== true && obj.userData?.standin !== true) return;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
      if (!p.visible) return;
    }
    drawn.push(obj.name || '(unnamed)');
  });
  return drawn;
}

describe('Tomb Front — refused download hold (Ruling 538pa)', () => {
  it('with no rule set (capture, film, tests), keeps one try and present fallback behaviour', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchStub = refuseEveryDownload();
    const unit = buildFrontAsInAPage(1);
    try {
      await expect(unit.assetsReady).resolves.toBeUndefined();
      // 7 standalone front GLB loaders tried once each (plus fallback hero attempt for tomb door).
      expect(fetchStub.frontGlbAskings()).toBeGreaterThanOrEqual(7);
      // Present capture/test behaviour: deferred fallback meshes are restored after the single try.
      expect(countDrawnFallbacks(unit.group).length).toBe(FRONT_DEFERRED_FALLBACK_NAMES.length);
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play, holds assetsReady open, draws 0 of the 11 fallback meshes, and retries without end', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const waits: number[] = [];
    const failedTries: number[] = [];
    const sections = new Set<string>();
    let release: (() => void) | null = null;
    let alive = true;
    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => alive,
      onFailed: (section, n) => {
        sections.add(section);
        failedTries.push(n);
      },
    });

    const fetchStub = refuseEveryDownload();
    const unit = buildFrontAsInAPage(1);
    let settled: 'open' | 'done' | 'rejected' = 'open';
    unit.assetsReady.then(
      () => {
        settled = 'done';
      },
      () => {
        settled = 'rejected';
      },
    );

    try {
      for (let n = 1; n <= 8; n++) {
        await vi.waitFor(() => expect(waits.length).toBe(n));
        await tick();
        expect(settled).toBe('open');
        expect(failedTries[n - 1]).toBe(n);
        expect(countDrawnFallbacks(unit.group)).toEqual([]);
        expect(countDrawnStandIns(unit.group)).toEqual([]);
        const r = release as (() => void) | null;
        release = null;
        r?.();
      }
      await vi.waitFor(() => expect(waits.length).toBe(9));
      expect(waits).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000]);
      expect(settled).toBe('open');
      expect(countDrawnFallbacks(unit.group)).toEqual([]);
      expect([...sections]).toEqual([FRONT_SECTION]);
      expect(fetchStub.frontGlbAskings()).toBeGreaterThanOrEqual(9);

      // Only scene disposal ends the retry loop, and fallbacks stay hidden even after disposal.
      alive = false;
      (release as (() => void) | null)?.();
      await vi.waitFor(() => expect(settled).toBe('done'));
      expect(countDrawnFallbacks(unit.group)).toEqual([]);
    } finally {
      alive = false;
      (release as (() => void) | null)?.();
      unit.dispose();
      warn.mockRestore();
    }
  });
});
