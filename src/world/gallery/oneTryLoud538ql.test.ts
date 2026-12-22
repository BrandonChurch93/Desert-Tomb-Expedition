import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askMadeFilesAgain,
  forgetRefusedMadeFiles,
  refusedMadeFiles,
  setSectionLoadRetry,
} from '../../core/sectionLoadRetry';
import { installImageFetchRetry, uninstallImageFetchRetry } from '../../core/imageFetchRetry';
import { createGalleryLitAir } from './fire/litAir';
import { buildGalleryLookSample } from './index';

/**
 * Ruling 538ql: where a made file is tried once (capture, the film, tests), a made model or list of the Gallery
 * that cannot be read is a loud failure. The load is rejected with the file's address and the reason; the page
 * that waits on it never comes ready, so no picture is written. No code-made hall in its place, no part quietly
 * left out, no lighter model left standing for it, no console warning only.
 *
 * A test that needs the quiet path asks for it by name (`quietOneTryFallbacks(true)` in ./oneTry).
 * Live play is unchanged: the section is held (or the lighter made model stays) and the file is asked again.
 */
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const settle = async (n = 12): Promise<void> => {
  for (let i = 0; i < n; i++) await tick();
};

/** The module of this ruling, read by name so that this file runs where the tree does not have it yet. */
const ONE_TRY = './oneTry';

/** The named flag, where the tree has it (it is the subject of this ruling). */
const quietFlag = async (on: boolean): Promise<void> => {
  const mod = (await import(/* @vite-ignore */ ONE_TRY).catch(() => null)) as { quietOneTryFallbacks?: (on: boolean) => void } | null;
  expect(typeof mod?.quietOneTryFallbacks).toBe('function');
  mod!.quietOneTryFallbacks!(on);
};

afterEach(async () => {
  const mod = (await import(/* @vite-ignore */ ONE_TRY).catch(() => null)) as { quietOneTryFallbacks?: (on: boolean) => void } | null;
  mod?.quietOneTryFallbacks?.(false);
  uninstallImageFetchRetry();
  setSectionLoadRetry(null);
  forgetRefusedMadeFiles();
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** What the network sends in place of a made file that cannot be read: an answer that is "ok", and not the file. */
const NOT_THE_FILE = '<!doctype html><html><body>not the file</body></html>';

/**
 * As in a page: there is a `window`, addresses have a host, pictures decode, and every model and list is read
 * from the repo's own `public/` folder through `fetch`, the central asking again around it as the scene installs
 * it. `spoiled` picks the files the network does not hand over until `serveAll()`: with `refuse` they are
 * answered 404, otherwise with a page of text under an "ok".
 */
let pages = 0;
function asInAPage(
  spoiled: (path: string) => boolean,
  refuse = false,
): {
  askings: (ending: string) => number;
  /** Every model and list asked for, once each. */
  modelsAndLists: () => string[];
  serveAll: () => void;
} {
  const asked: string[] = [];
  let spoiling = true;
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('ProgressEvent', class {});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  // a host of its own for each page (three.js keeps one list of downloads under way by address)
  pages += 1;
  const host = `http://onetry${pages}.test`;
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `${host}${url}` : url));
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(function (
    this: THREE.ImageLoader,
    _url: string,
    onLoad?: (image: HTMLImageElement) => void,
  ) {
    const picture = { width: 8, height: 8 } as unknown as HTMLImageElement;
    queueMicrotask(() => onLoad?.(picture));
    return picture;
  });
  installImageFetchRetry({ schedule: (fn) => queueMicrotask(fn), renderFailureBanner: () => undefined });
  const network = async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, host).pathname;
    asked.push(path);
    if (spoiling && spoiled(path)) {
      return refuse ? new Response('', { status: 404 }) : new Response(NOT_THE_FILE, { status: 200 });
    }
    let bytes: Buffer;
    try {
      bytes = readFileSync(`public${path}`);
    } catch {
      return new Response('', { status: 404 });
    }
    return new Response(new Uint8Array(bytes), { status: 200 });
  };
  vi.stubGlobal('fetch', askMadeFilesAgain(network));
  return {
    askings: (ending) => asked.filter((p) => p.endsWith(ending)).length,
    modelsAndLists: () => [...new Set(asked.filter((p) => /\.(glb|json)$/.test(p)))].sort(),
    serveAll: () => {
      spoiling = false;
    },
  };
}

function leaveThePage(): void {
  uninstallImageFetchRetry();
  setSectionLoadRetry(null);
  forgetRefusedMadeFiles();
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
}

/** Live play: the scene's rule is set. The waits between askings are let go by the test, no real time runs. */
function livePlay(): { nextAsking: () => Promise<void> } {
  const sleepers: Array<() => void> = [];
  setSectionLoadRetry({
    sleep: () =>
      new Promise<void>((r) => {
        sleepers.push(r);
      }),
    keepGoing: () => true,
  });
  return {
    nextAsking: async () => {
      for (const wake of sleepers.splice(0)) wake();
      await settle(40);
    },
  };
}

type Outcome = { state: 'over' | 'still waiting' } | { state: 'failed'; words: string };
const outcome = async (p: Promise<unknown>, turns = 600): Promise<Outcome> => {
  let seen: Outcome = { state: 'still waiting' };
  void p.then(
    () => (seen = { state: 'over' }),
    (err: unknown) => (seen = { state: 'failed', words: err instanceof Error ? err.message : String(err) }),
  );
  for (let i = 0; i < turns && seen.state === 'still waiting'; i++) await tick();
  return seen;
};

/** The first of `loads` to fail, or how they all ended. */
const outcomeOfAll = (loads: Promise<unknown>[]): Promise<Outcome> => outcome(Promise.all(loads));

const vertices = (root: THREE.Object3D, name: string): number => {
  const mesh = root.getObjectByName(name) as THREE.Mesh | undefined;
  return mesh?.geometry.getAttribute('position')?.count ?? 0;
};

/** The code-made floor of the hall: in the scene only where the made hall could not be loaded. */
const CODE_HALL = 'gallery_floor_sandstone';

/** As capture and the film build the Gallery: all of it at once; the page waits on `bay1Ready` (src/main.ts). */
const asCaptureBuilds = () => {
  const unit = buildGalleryLookSample({ seed: 1, onPrepareGroup: async () => {} });
  return { unit, loads: [unit.bay1Ready as Promise<unknown>] };
};
/** As a test builds it section by section. */
const sectionBySection = () => {
  const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
  return { unit, loads: [unit.loadHallAndBay1(), unit.loadNearKings(), unit.loadFarKings()] };
};

/** `made file cannot be read: <address ending in the file> (<a reason>)` */
const namesTheFile = (words: string, path: string): boolean => {
  const at = words.indexOf('made file cannot be read: ');
  if (at < 0) return false;
  const rest = words.slice(at);
  const open = rest.indexOf(' (');
  return open > 0 && rest.slice(0, open).endsWith(path) && rest.length > open + 3 && rest.endsWith(')');
};

describe('Ruling 538ql — one try: an unreadable made model or list of the Gallery fails loudly', () => {
  for (const [shape, build, only] of [
    ['as capture and the film build it', asCaptureBuilds, (_p: string) => true],
    ['section by section', sectionBySection, (p: string) => p.includes('/kings/')],
  ] as const) {
    it(`${shape}: each file in turn, the load fails and names the file and the reason; no code-made hall`, async () => {
      // the files this build reads, from a first build with everything served
      const first = asInAPage(() => false);
      const served = build();
      expect((await outcomeOfAll(served.loads)).state).toBe('over');
      await settle(200);
      const files = first.modelsAndLists().filter(only);
      served.unit.dispose();
      leaveThePage();
      expect(files.length).toBeGreaterThanOrEqual(shape === 'section by section' ? 30 : 60);

      const quiet: string[] = [];
      for (const file of files) {
        asInAPage((path) => path === file);
        const { unit, loads } = build();
        const end = await outcomeOfAll(loads);
        await settle(60);
        const loud = end.state === 'failed' && namesTheFile(end.words, file);
        const codeHall = unit.group.getObjectByName(CODE_HALL) !== undefined;
        if (!loud || codeHall) quiet.push(`${file}: ${end.state}${end.state === 'failed' ? ` "${end.words}"` : ''}${codeHall ? ', code-made hall drawn' : ''}`);
        unit.dispose();
        leaveThePage();
      }
      expect(quiet).toEqual([]);
    }, 900000);
  }

  it('a refused file (404) is as loud as one that came and cannot be read', async () => {
    for (const file of ['/assets/gallery/architecture/placement.json', '/assets/gallery/air/rolling_floor_dust.glb']) {
      asInAPage((path) => path === file, true);
      const { unit, loads } = asCaptureBuilds();
      const end = await outcomeOfAll(loads);
      expect(end.state).toBe('failed');
      expect(namesTheFile((end as { words: string }).words, file)).toBe(true);
      expect(unit.group.getObjectByName(CODE_HALL)).toBeUndefined();
      unit.dispose();
      leaveThePage();
    }
  }, 240000);

  it('the lit air on its own: an unreadable model fails what the hall waits on, with its name', async () => {
    const file = '/assets/gallery/air/near_field_ember_cards.glb';
    asInAPage((path) => path === file);
    const air = createGalleryLitAir(7);
    const end = await outcome(air.mapsReady);
    expect(end.state).toBe('failed');
    expect(namesTheFile((end as { words: string }).words, file)).toBe(true);
    air.dispose();
  }, 120000);
});

describe('Ruling 538ql — the quiet path, asked for by name', () => {
  it('quietOneTryFallbacks(true): the load is over, the code-made hall stands in, as before the ruling', async () => {
    const file = '/assets/gallery/architecture/placement.json';
    asInAPage((path) => path === file);
    await quietFlag(true);
    const { unit, loads } = asCaptureBuilds();
    expect((await outcomeOfAll(loads)).state).toBe('over');
    await settle(60);
    expect(unit.group.getObjectByName(CODE_HALL)).toBeDefined();
    unit.dispose();
  }, 120000);

  it('quietOneTryFallbacks(true): a model of the lit air is left out, as before the ruling', async () => {
    const file = '/assets/gallery/air/rolling_floor_dust.glb';
    const page = asInAPage((path) => path === file);
    await quietFlag(true);
    const air = createGalleryLitAir(7);
    expect((await outcome(air.mapsReady)).state).toBe('over');
    await settle(100);
    expect(page.askings(file)).toBe(1);
    expect(vertices(air.group, 'gallery_rolling_floor_dust_0')).toBe(0);
    air.dispose();
  }, 120000);

  it('the flag is put back: loud again', async () => {
    const file = '/assets/gallery/air/rolling_floor_dust.glb';
    asInAPage((path) => path === file);
    await quietFlag(true);
    await quietFlag(false);
    const air = createGalleryLitAir(7);
    expect((await outcome(air.mapsReady)).state).toBe('failed');
    air.dispose();
  }, 120000);
});

describe('Ruling 538ql — live play is unchanged', () => {
  it('a file of the hall that cannot be read: nothing fails, the hall is held and the file asked again, then all is as made', async () => {
    const file = '/assets/gallery/architecture/placement.json';
    const page = asInAPage((path) => path === file);
    const live = livePlay();
    const { unit, loads } = sectionBySection();
    expect((await outcome(loads[0]!, 300)).state).toBe('still waiting');
    expect(unit.group.getObjectByName(CODE_HALL)).toBeUndefined();
    const before = page.askings(file);
    await live.nextAsking();
    expect(page.askings(file)).toBe(before + 1);
    expect((await outcome(loads[0]!, 100)).state).toBe('still waiting');
    page.serveAll();
    await live.nextAsking();
    expect((await outcomeOfAll(loads)).state).toBe('over');
    expect(unit.group.getObjectByName(CODE_HALL)).toBeUndefined();
    expect(refusedMadeFiles()).toEqual([]);
    unit.dispose();
  }, 240000);

  it('a model of the lit air that cannot be read: nothing fails and nothing is held; the quiet flag has no say', async () => {
    const file = '/assets/gallery/air/rolling_floor_dust.glb';
    const page = asInAPage((path) => path === file);
    const live = livePlay();
    const air = createGalleryLitAir(7);
    expect((await outcome(air.mapsReady)).state).toBe('over');
    await settle(60);
    expect(page.askings(file)).toBe(1);
    await live.nextAsking();
    expect(page.askings(file)).toBe(2);
    expect(vertices(air.group, 'gallery_rolling_floor_dust_0')).toBe(0);
    air.dispose();
  }, 120000);

  it('the helpers hand back what they are given while the rule for asking again is set', async () => {
    const mod = (await import(/* @vite-ignore */ ONE_TRY).catch(() => null)) as {
      readMadeFile?: <T>(file: string, read: Promise<T>) => Promise<T>;
      loudInOneTry?: (err: unknown, file?: string) => void;
      oneTryIsLoud?: () => boolean;
    } | null;
    expect(typeof mod?.readMadeFile).toBe('function');
    asInAPage(() => false);
    expect(mod!.oneTryIsLoud!()).toBe(true);
    livePlay();
    expect(mod!.oneTryIsLoud!()).toBe(false);
    const read = Promise.reject(new Error('cut short'));
    read.catch(() => undefined);
    expect(mod!.readMadeFile!('/assets/gallery/x.glb', read)).toBe(read);
    expect(() => mod!.loudInOneTry!(new Error('cut short'), '/assets/gallery/x.glb')).not.toThrow();
  });

  it('outside a page nothing is loud (no made file is read there)', async () => {
    const mod = (await import(/* @vite-ignore */ ONE_TRY).catch(() => null)) as { oneTryIsLoud?: () => boolean } | null;
    expect(typeof mod?.oneTryIsLoud).toBe('function');
    expect(mod!.oneTryIsLoud!()).toBe(false);
  });
});
