import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  getImageFetchRetryState,
  installImageFetchRetry,
  uninstallImageFetchRetry,
  type ImageFetchFailureRecord,
} from './imageFetchRetry';
import { forgetRefusedMadeFiles, noMadeFileRefused, refusedMadeFiles, setSectionLoadRetry } from './sectionLoadRetry';

const URL_ = '/assets-playable/pillars_treasury/treasury_rough_albedo.webp';
const turns = async (n = 10): Promise<void> => {
  for (let i = 0; i < n; i++) await Promise.resolve();
};

describe('Ruling 538pa — a refused picture is asked again without end in live play', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
  });

  /** The picture is refused `refusedTries` times, then comes. */
  function refuse(refusedTries: number) {
    const fakeImage = { width: 8, height: 8 } as HTMLImageElement;
    const net = { calls: 0, fakeImage };
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, onLoad, _onProgress, onError) {
      net.calls += 1;
      if (net.calls <= refusedTries) onError?.(new Error(`refused #${net.calls}`));
      else onLoad?.(fakeImage);
      return fakeImage;
    };
    return net;
  }

  it('after the 3 quick tries it waits 1 s, 2 s, then 4 s each time; the reader is never told of a failure', async () => {
    const net = refuse(7);
    const quick: number[] = [];
    const scheduled: Array<() => void> = [];
    const banner: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({
      schedule: (fn, delayMs) => {
        quick.push(delayMs);
        scheduled.push(fn);
      },
      renderFailureBanner: (f) => banner.push(f),
    });
    const waits: number[] = [];
    let release: (() => void) | null = null;
    const told: Array<[string, number, number]> = [];
    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => true,
      onFileRefused: (url, failedTries, waitMs) => told.push([url, failedTries, waitMs]),
    });

    let loaded: THREE.Texture | null = null;
    let errors = 0;
    new THREE.TextureLoader().load(URL_, (t) => (loaded = t), undefined, () => (errors += 1));

    // Refused from the first failed try on: nothing may be shown in its place.
    expect(net.calls).toBe(1);
    expect(refusedMadeFiles()).toEqual([{ url: URL_, failedTries: 1 }]);
    scheduled.shift()!();
    scheduled.shift()!();
    expect(net.calls).toBe(3);
    expect(quick).toEqual([150, 300]);
    expect(errors).toBe(0);
    // The notice is up, and the picture is asked again all the same.
    expect(banner[banner.length - 1]).toEqual([{ url: URL_, attempts: 3, stillAsking: true }]);

    for (let n = 1; n <= 4; n++) {
      await turns();
      expect(waits.length).toBe(n);
      expect(net.calls).toBe(2 + n);
      expect(errors).toBe(0);
      expect(loaded).toBeNull();
      expect(noMadeFileRefused()).toBe(false);
      release!();
    }
    await turns();

    // Tries 3 to 6 were each followed by a wait; try 7 is refused too and waits 4 s, the file's ceiling.
    expect(waits).toEqual([1000, 2000, 4000, 4000, 4000]);
    expect(told).toEqual([
      [URL_, 3, 1000],
      [URL_, 4, 2000],
      [URL_, 5, 4000],
      [URL_, 6, 4000],
      [URL_, 7, 4000],
    ]);
    expect(net.calls).toBe(7);
    expect(errors).toBe(0);
    release!();
    await turns();
    expect(net.calls).toBe(8);
    expect(loaded!.image).toBe(net.fakeImage);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('comes on the try after 60 refused ones; then nothing is refused and the notice goes', async () => {
    const net = refuse(60);
    const banner: Array<readonly ImageFetchFailureRecord[]> = [];
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: (f) => banner.push(f) });
    const waits: number[] = [];
    setSectionLoadRetry({
      sleep: async (ms) => {
        waits.push(ms);
      },
      keepGoing: () => true,
    });

    let loaded: THREE.Texture | null = null;
    let errors = 0;
    new THREE.TextureLoader().load(URL_, (t) => (loaded = t), undefined, () => (errors += 1));
    for (let i = 0; i < 400 && !loaded; i++) await turns();

    expect(net.calls).toBe(61);
    expect(errors).toBe(0);
    expect(loaded!.image).toBe(net.fakeImage);
    expect(waits.length).toBe(58);
    expect(waits.slice(0, 5)).toEqual([1000, 2000, 4000, 4000, 4000]);
    expect(Math.max(...waits)).toBe(4000);
    expect(noMadeFileRefused()).toBe(true);
    expect(banner[banner.length - 1]).toEqual([]);
    expect(getImageFetchRetryState().failedUrls).toEqual([]);
  });

  it('where no rule is set (capture, the film, tests) it is 3 tries and then the failure is told, as before', () => {
    const net = refuse(99);
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: () => {} });
    let errors = 0;
    new THREE.TextureLoader().load(URL_, undefined, undefined, () => (errors += 1));
    expect(net.calls).toBe(3);
    expect(errors).toBe(1);
    expect(noMadeFileRefused()).toBe(true);
  });

  it('stops when the scene is gone, and then tells the failure', async () => {
    const net = refuse(99);
    installImageFetchRetry({ schedule: (fn) => fn(), renderFailureBanner: () => {} });
    let alive = true;
    setSectionLoadRetry({
      sleep: async () => {
        if (net.calls === 5) alive = false;
      },
      keepGoing: () => alive,
    });
    let errors = 0;
    new THREE.TextureLoader().load(URL_, undefined, undefined, () => (errors += 1));
    for (let i = 0; i < 50 && errors === 0; i++) await turns();
    expect(net.calls).toBe(5);
    expect(errors).toBe(1);
    expect(noMadeFileRefused()).toBe(true);
  });
});

describe('Ruling 538pa item 3 — the failed-picture notice never reaches the headset button', () => {
  const origImageLoad = THREE.ImageLoader.prototype.load;
  const hadDocument = 'document' in globalThis;
  const docBefore = (globalThis as { document?: unknown }).document;

  afterEach(() => {
    uninstallImageFetchRetry();
    THREE.ImageLoader.prototype.load = origImageLoad;
    if (hadDocument) (globalThis as { document?: unknown }).document = docBefore;
    else delete (globalThis as { document?: unknown }).document;
  });

  it('its box ends 72 px above the bottom of the window at the lowest and scrolls inside itself', async () => {
    const { IMAGE_FAILURE_BANNER_ID, IMAGE_FAILURE_BANNER_KEEP_CLEAR_BELOW_PX, IMAGE_FAILURE_BANNER_TOP_PX } =
      await import('./imageFetchRetry');
    // A page of the fewest parts the notice needs: this test run has none of its own.
    const made: Array<{ id: string; style: Record<string, string> }> = [];
    const element = () => {
      const el = {
        id: '',
        style: {} as Record<string, string>,
        textContent: '',
        type: '',
        parentNode: null as unknown,
        setAttribute: () => {},
        appendChild: () => {},
        addEventListener: () => {},
      };
      made.push(el);
      return el;
    };
    (globalThis as { document?: unknown }).document = {
      body: { appendChild: () => {} },
      getElementById: () => null,
      createElement: element,
    };
    THREE.ImageLoader.prototype.load = function fakeLoad(_url, _onLoad, _onProgress, onError) {
      onError?.(new Error('refused'));
      return {} as HTMLImageElement;
    };
    installImageFetchRetry({ schedule: (fn) => fn() });
    new THREE.TextureLoader().load(URL_, undefined, undefined, () => {});

    const notice = made.find((el) => el.id === IMAGE_FAILURE_BANNER_ID)!;
    expect(notice).toBeDefined();
    // The button: 14 px above the bottom edge, 34 px tall (MEASURED in the page at four window sizes).
    const buttonTopAboveBottomPx = 14 + 34;
    expect(IMAGE_FAILURE_BANNER_KEEP_CLEAR_BELOW_PX).toBeGreaterThanOrEqual(buttonTopAboveBottomPx + 20);
    expect(notice.style.position).toBe('fixed');
    expect(notice.style.top).toBe(`${IMAGE_FAILURE_BANNER_TOP_PX}px`);
    expect(notice.style.maxHeight).toBe(
      `calc(100vh - ${IMAGE_FAILURE_BANNER_TOP_PX + IMAGE_FAILURE_BANNER_KEEP_CLEAR_BELOW_PX}px)`,
    );
    expect(notice.style.boxSizing).toBe('border-box');
    expect(notice.style.overflowY).toBe('auto');
  });
});
