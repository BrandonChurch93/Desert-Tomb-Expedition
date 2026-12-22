import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BK_SECTION, loadBridgeKeyroom } from './loader';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/**
 * Serves `manifest.json` from the repo and refuses every other file. In this test run there is no page, so the
 * two models cannot be read in any case; what is under test is what the loader does when they are refused.
 */
function refuseTheModels(): { asked: string[] } {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    if (url.endsWith('/manifest.json')) {
      const text = readFileSync(resolve(process.cwd(), 'public/assets/bridge_keyroom/manifest.json'), 'utf8');
      return new Response(text, { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new TypeError(`refused: ${url}`);
  });
  return { asked };
}

describe('Ruling 538ml item 2 — refused bridge.glb / keyroom.glb, the shared download of Blade Bridge and Key Room', () => {
  it('with no rule set (not live play) the download fails once, as before', async () => {
    const { asked } = refuseTheModels();
    await expect(loadBridgeKeyroom('/assets/bk_refused_once')).rejects.toBeDefined();
    expect(asked.filter((u) => u.endsWith('/manifest.json')).length).toBe(1);
  });

  it('in live play it never fails: it is tried again with waits that lengthen and stays open, so neither room falls back', async () => {
    const { asked } = refuseTheModels();
    const waits: number[] = [];
    const failedTries: number[] = [];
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
        expect(section).toBe(BK_SECTION);
        failedTries.push(n);
      },
    });

    let settled: 'open' | 'loaded' | 'failed' = 'open';
    const p = loadBridgeKeyroom('/assets/bk_refused_live');
    p.then(
      () => {
        settled = 'loaded';
      },
      () => {
        settled = 'failed';
      },
    );
    // Both rooms ask for the same download and get the same open promise.
    expect(loadBridgeKeyroom('/assets/bk_refused_live')).toBe(p);

    for (let n = 1; n <= 8; n++) {
      await vi.waitFor(() => expect(waits.length).toBe(n));
      await tick();
      expect(settled).toBe('open');
      expect(failedTries[n - 1]).toBe(n);
      const r = release as (() => void) | null;
      release = null;
      r?.();
    }
    await vi.waitFor(() => expect(waits.length).toBe(9));
    expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000, 10000]);
    expect(settled).toBe('open');
    // Each try asked for the manifest again, then for the models.
    expect(asked.filter((u) => u.endsWith('/manifest.json')).length).toBe(9);

    // The scene going away is the only thing that ends it.
    alive = false;
    (release as (() => void) | null)?.();
    await expect(p).rejects.toBeDefined();
  });
});
