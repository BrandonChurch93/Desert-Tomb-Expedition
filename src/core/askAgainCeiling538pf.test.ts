import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { installImageFetchRetry, uninstallImageFetchRetry } from './imageFetchRetry';
import * as retry from './sectionLoadRetry';
import {
  askMadeFilesAgain,
  forgetRefusedMadeFiles,
  madeFileRetryWaitMs,
  setSectionLoadRetry,
} from './sectionLoadRetry';

const MAX_GAP_MS = 10_000;

describe('Ruling 538pf — in live play the gap between two asks for a refused made file never exceeds 10 s', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
  });

  it('names the one ceiling', () => {
    expect((retry as unknown as { ASK_AGAIN_MAX_GAP_MS?: number }).ASK_AGAIN_MAX_GAP_MS).toBe(MAX_GAP_MS);
    expect(retry.MADE_FILE_RETRY_CEILING_MS).toBeLessThanOrEqual(MAX_GAP_MS);
  });

  it('one made file: the waits grow, stop growing at or below 10 s, and never shrink', () => {
    for (let n = 1; n <= 5000; n++) {
      const wait = madeFileRetryWaitMs(n);
      expect(wait).toBeLessThanOrEqual(MAX_GAP_MS);
      expect(wait).toBeGreaterThanOrEqual(madeFileRetryWaitMs(Math.max(1, n - 1)));
    }
  });

  it('the download itself asks 300 times without a wait over 10 s and without giving up', async () => {
    const waits: number[] = [];
    let asks = 0;
    setSectionLoadRetry({ sleep: async (ms) => void waits.push(ms), keepGoing: () => true });
    const wrapped = askMadeFilesAgain((async () => {
      asks += 1;
      return new Response(asks <= 300 ? 'no' : 'made', { status: asks <= 300 ? 503 : 200 });
    }) as typeof fetch);
    const answer = await wrapped('/assets/keyroom/keyroom.glb');
    expect(answer.ok).toBe(true);
    expect(asks).toBe(301);
    expect(waits).toHaveLength(300);
    expect(Math.max(...waits)).toBeLessThanOrEqual(MAX_GAP_MS);
  });

  it('a picture is asked 300 times without a wait over 10 s and without giving up', async () => {
    const fakeImage = { width: 8, height: 8 } as HTMLImageElement;
    let calls = 0;
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, onLoad, _onProgress, onError) {
      calls += 1;
      if (calls <= 300) onError?.(new Error(`refused #${calls}`));
      else onLoad?.(fakeImage);
      return fakeImage;
    };
    const gaps: number[] = [];
    installImageFetchRetry({
      schedule: (fn, delayMs) => {
        gaps.push(delayMs);
        fn();
      },
      renderFailureBanner: () => {},
    });
    setSectionLoadRetry({ sleep: async (ms) => void gaps.push(ms), keepGoing: () => true });

    let loaded = false;
    let errors = 0;
    new THREE.TextureLoader().load(
      '/assets-playable/keyroom/keyroom_wall_albedo.webp',
      () => (loaded = true),
      undefined,
      () => (errors += 1),
    );
    for (let i = 0; i < 20_000 && !loaded; i++) await Promise.resolve();

    expect(loaded).toBe(true);
    expect(errors).toBe(0);
    expect(calls).toBe(301);
    expect(gaps).toHaveLength(300);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(MAX_GAP_MS);
  });
});
