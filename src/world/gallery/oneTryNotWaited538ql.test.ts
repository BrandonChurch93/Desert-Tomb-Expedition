import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetRefusedMadeFiles, setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { buildGalleryLookSample } from './index';

/**
 * Ruling 538ql, second part. In one try an unreadable made file fails the Gallery's load, loudly, for whoever
 * waits on that load: the stills do (src/main.ts), so the page does not come ready and no picture is written.
 *
 * A run that builds the Gallery and never waits on its load (a test of another room that only needs the scene)
 * must not be failed by a rejection nobody was given the chance to look after. The failure stays on the load's
 * own promise, in full, for the one who does wait.
 */
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const settle = async (n = 40): Promise<void> => {
  for (let i = 0; i < n; i++) await tick();
};

afterEach(() => {
  setSectionLoadRetry(null);
  forgetRefusedMadeFiles();
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** As in a page with one try, and nothing on the network can be read. */
function aPageWhereNothingCanBeRead(): void {
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('ProgressEvent', class {});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `http://notwaited.test${url}` : url));
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(function (
    this: THREE.ImageLoader,
    _url: string,
    onLoad?: (image: HTMLImageElement) => void,
  ) {
    const picture = { width: 8, height: 8 } as unknown as HTMLImageElement;
    queueMicrotask(() => onLoad?.(picture));
    return picture;
  });
  vi.stubGlobal('fetch', async (): Promise<Response> => new Response('', { status: 404 }));
}

/** Runs `job` and hands back every rejection that nobody looked after while it ran. */
async function rejectionsNobodyLookedAfter(job: () => Promise<void>): Promise<string[]> {
  const seen: string[] = [];
  const others = process.listeners('unhandledRejection');
  const mine = (reason: unknown): void => {
    seen.push(reason instanceof Error ? reason.message : String(reason));
  };
  process.removeAllListeners('unhandledRejection');
  process.on('unhandledRejection', mine);
  try {
    await job();
  } finally {
    process.off('unhandledRejection', mine);
    for (const other of others) process.on('unhandledRejection', other);
  }
  return seen;
}

describe('Ruling 538ql — a loud failure nobody waited on', () => {
  it('a run that builds the Gallery and never waits on its load is not failed by it', async () => {
    aPageWhereNothingCanBeRead();
    let unit: ReturnType<typeof buildGalleryLookSample> | null = null;
    const seen = await rejectionsNobodyLookedAfter(async () => {
      unit = buildGalleryLookSample({ seed: 1, onPrepareGroup: async () => {} });
      await settle();
    });
    expect(seen).toEqual([]);
    unit!.dispose();
  });

  it('and the one who does wait on the load is still told, with the file by name', async () => {
    aPageWhereNothingCanBeRead();
    const unit = buildGalleryLookSample({ seed: 1, onPrepareGroup: async () => {} });
    let words = '';
    await unit.bay1Ready.then(
      () => undefined,
      (err: unknown) => {
        words = err instanceof Error ? err.message : String(err);
      },
    );
    expect(words).toMatch(/^made file cannot be read: \S+\.(glb|json) \(.+\)$/);
    unit.dispose();
  });
});
