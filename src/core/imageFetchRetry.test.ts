import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import {
  IMAGE_FETCH_BACKOFF_MS,
  IMAGE_FETCH_MAX_ATTEMPTS,
  getImageFetchRetryState,
  installImageFetchRetry,
  uninstallImageFetchRetry,
  type ImageFetchFailureRecord,
} from './imageFetchRetry';

describe('imageFetchRetry', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;
  const origBitmapLoad = THREE.ImageBitmapLoader.prototype.load;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    THREE.ImageBitmapLoader.prototype.load = origBitmapLoad;
  });

  it('succeeds on attempt 1 with zero retries and no failure banner', () => {
    const fakeImage = { width: 16, height: 16 } as HTMLImageElement;
    let calls = 0;
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, onLoad) {
      calls += 1;
      onLoad?.(fakeImage);
      return fakeImage;
    };

    const bannerCalls: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({
      renderFailureBanner: (f) => bannerCalls.push(f),
    });

    const tex = new THREE.TextureLoader().load('/assets/ramp/wall_albedo.webp');
    expect(calls).toBe(1);
    expect(tex.image).toBe(fakeImage);
    expect(bannerCalls.length).toBe(0);
    const state = getImageFetchRetryState();
    expect(state.totalRetries).toBe(0);
    expect(state.recoveredUrls).toEqual([]);
    expect(state.failedUrls).toEqual([]);
    expect(state.bannerVisible).toBe(false);
  });

  it('retries TextureLoader/ImageLoader up to 3 attempts with deterministic backoff and recovers on attempt 3', () => {
    const fakeImage = { width: 32, height: 32 } as HTMLImageElement;
    let calls = 0;
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, onLoad, _onProgress, onError) {
      calls += 1;
      if (calls < 3) {
        onError?.(new Error(`transient fail ${calls}`));
      } else {
        onLoad?.(fakeImage);
      }
      return fakeImage;
    };

    const delays: number[] = [];
    const scheduled: Array<() => void> = [];
    const bannerCalls: Array<readonly ImageFetchFailureRecord[]> = [];

    installImageFetchRetry({
      schedule: (fn, delayMs) => {
        delays.push(delayMs);
        scheduled.push(fn);
      },
      renderFailureBanner: (f) => bannerCalls.push(f),
    });

    let loadedTex: THREE.Texture | null = null;
    let errorCalled = false;
    new THREE.TextureLoader().load(
      '/assets-playable/gallery/maps/wall_albedo.webp',
      (t) => { loadedTex = t; },
      undefined,
      () => { errorCalled = true; },
    );

    expect(calls).toBe(1);
    expect(delays).toEqual([IMAGE_FETCH_BACKOFF_MS[0]]);
    expect(loadedTex).toBeNull();
    expect(errorCalled).toBe(false);

    // Run retry #1 (attempt 2) -> fails again, schedules retry #2
    scheduled.shift()!();
    expect(calls).toBe(2);
    expect(delays).toEqual([IMAGE_FETCH_BACKOFF_MS[0], IMAGE_FETCH_BACKOFF_MS[1]]);
    expect(errorCalled).toBe(false);

    // Run retry #2 (attempt 3) -> succeeds
    scheduled.shift()!();
    expect(calls).toBe(3);
    expect(loadedTex).not.toBeNull();
    expect(loadedTex!.image).toBe(fakeImage);
    expect(errorCalled).toBe(false);
    expect(bannerCalls.length).toBe(0);

    const state = getImageFetchRetryState();
    expect(state.totalRetries).toBe(2);
    expect(state.recoveredUrls).toEqual(['/assets-playable/gallery/maps/wall_albedo.webp']);
    expect(state.failedUrls).toEqual([]);
  });

  it('stops after 3 attempts and triggers a visible failure state when all attempts fail', () => {
    let calls = 0;
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, _onLoad, _onProgress, onError) {
      calls += 1;
      onError?.(new Error(`permanent fail ${calls}`));
      return {} as HTMLImageElement;
    };

    const scheduled: Array<() => void> = [];
    let latestBanner: readonly ImageFetchFailureRecord[] = [];

    installImageFetchRetry({
      schedule: (fn) => { scheduled.push(fn); },
      renderFailureBanner: (f) => { latestBanner = f; },
    });

    let errorCalls = 0;
    new THREE.TextureLoader().load(
      '/assets-playable/ramp/missing_albedo.webp',
      undefined,
      undefined,
      () => { errorCalls += 1; },
    );

    while (scheduled.length > 0) {
      scheduled.shift()!();
    }

    expect(calls).toBe(IMAGE_FETCH_MAX_ATTEMPTS);
    expect(errorCalls).toBe(1);
    expect(latestBanner).toEqual([
      { url: '/assets-playable/ramp/missing_albedo.webp', attempts: IMAGE_FETCH_MAX_ATTEMPTS },
    ]);
    const state = getImageFetchRetryState();
    expect(state.failedUrls).toEqual([
      { url: '/assets-playable/ramp/missing_albedo.webp', attempts: IMAGE_FETCH_MAX_ATTEMPTS },
    ]);
  });

  it('covers ImageBitmapLoader used by GLTFLoader with the same 3-attempt retry wrapper', () => {
    const fakeBitmap = { width: 64, height: 64 } as ImageBitmap;
    let calls = 0;
    THREE.ImageBitmapLoader.prototype.load = function fakeLoad(_url, onLoad, _onProgress, onError) {
      calls += 1;
      if (calls === 1) {
        onError?.(new Error('bitmap transient'));
      } else {
        onLoad?.(fakeBitmap);
      }
      return undefined;
    };

    const scheduled: Array<() => void> = [];
    installImageFetchRetry({
      schedule: (fn) => { scheduled.push(fn); },
      renderFailureBanner: () => {},
    });

    let received: ImageBitmap | null = null;
    new THREE.ImageBitmapLoader().load('/assets/pillars_treasury/bronze_albedo.webp', (bmp) => {
      received = bmp;
    });

    expect(calls).toBe(1);
    expect(received).toBeNull();
    scheduled.shift()!();
    expect(calls).toBe(2);
    expect(received).toBe(fakeBitmap);
    expect(getImageFetchRetryState().recoveredUrls).toEqual(['/assets/pillars_treasury/bronze_albedo.webp']);
  });

  it('does not retry data: or blob: URIs', () => {
    let calls = 0;
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, _onLoad, _onProgress, onError) {
      calls += 1;
      onError?.(new Error('bad data uri'));
      return {} as HTMLImageElement;
    };

    const scheduled: Array<() => void> = [];
    installImageFetchRetry({
      schedule: (fn) => { scheduled.push(fn); },
      renderFailureBanner: () => {},
    });

    let errorCalls = 0;
    new THREE.TextureLoader().load('data:image/png;base64,AAAA', undefined, undefined, () => { errorCalls += 1; });
    expect(calls).toBe(1);
    expect(scheduled.length).toBe(0);
    expect(errorCalls).toBe(1);
  });
});
