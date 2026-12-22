import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askMadeFilesAgain,
  forgetRefusedMadeFiles,
  noMadeFileRefused,
  refusedMadeFiles,
  setSectionLoadRetry,
} from '../../core/sectionLoadRetry';
import { installImageFetchRetry, uninstallImageFetchRetry } from '../../core/imageFetchRetry';
import { createGalleryLitAir } from './fire/litAir';
import { loadFarKingsLightOnly } from './kings/loader';
import { lateStepUpsWaiting, putOnLateStepUps } from './kings/lateStepUp';
import { buildGalleryLookSample } from './index';
import { readOnTheSide } from './sideReads';
import { quietOneTryFallbacks } from './oneTry';

/**
 * Ruling 538qg (an unreadable model file counts as a stand-in), on the reads of Ruling 538pg that no section waits
 * on: the four models of the lit air, and a far king's step up to his full model and his lists of fire.
 *
 * A made file can come from the network and still not be the made file: the download was cut short, or the host
 * answered with a page of text. In live play such a file is asked again on the central schedule without end, the
 * same as a refused one: meanwhile nothing made in code is drawn, the effect is absent (or the king keeps his
 * lighter made model), the section counts as ready and no door is held; when the file comes readable it is put in.
 *
 * Capture, the film and tests keep one try and what they did before.
 */
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const settle = async (n = 12): Promise<void> => {
  for (let i = 0; i < n; i++) await tick();
};

afterEach(() => {
  quietOneTryFallbacks(false);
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
 * it. `unreadable` picks the files the network answers with a page of text until `serveAll()`.
 */
let pages = 0;
function asInAPage(unreadable: (path: string) => boolean): {
  askings: (ending: string) => number;
  /** Every address asked for that `unreadable` picks, once each. */
  pickedFiles: () => string[];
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
  const host = `http://unreadable${pages}.test`;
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
    if (spoiling && unreadable(path)) return new Response(NOT_THE_FILE, { status: 200 });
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
    pickedFiles: () => [...new Set(asked.filter(unreadable))],
    serveAll: () => {
      spoiling = false;
    },
  };
}

/** Live play: the scene's rule is set. The waits between askings are let go by the test, no real time runs. */
function livePlay(): { nextAsking: () => Promise<void>; waits: number[] } {
  const sleepers: Array<() => void> = [];
  const waits: number[] = [];
  setSectionLoadRetry({
    sleep: (ms) =>
      new Promise<void>((r) => {
        waits.push(ms);
        sleepers.push(r);
      }),
    keepGoing: () => true,
  });
  return {
    waits,
    nextAsking: async () => {
      for (const wake of sleepers.splice(0)) wake();
      await settle(40);
    },
  };
}

const outcome = async (p: Promise<unknown>, turns = 40): Promise<'over' | 'failed' | 'still waiting'> => {
  let state: 'over' | 'failed' | 'still waiting' = 'still waiting';
  void p.then(
    () => (state = 'over'),
    () => (state = 'failed'),
  );
  for (let i = 0; i < turns && state === 'still waiting'; i++) await tick();
  return state;
};

const vertices = (root: THREE.Object3D, name: string): number => {
  const mesh = root.getObjectByName(name) as THREE.Mesh | undefined;
  return mesh?.geometry.getAttribute('position')?.count ?? 0;
};

/** Every mesh under `root` (shown or not): how many, their vertices in all, how many with a map, how many empty. */
const tally = (root: THREE.Object3D): { meshes: number; vertices: number; mapped: number; empty: number } => {
  const t = { meshes: 0, vertices: 0, mapped: 0, empty: 0 };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh && !(o as THREE.Points).isPoints) return;
    const n = m.geometry?.getAttribute('position')?.count ?? 0;
    t.meshes += 1;
    t.vertices += n;
    if (n === 0) t.empty += 1;
    const mat = m.material as THREE.MeshStandardMaterial | undefined;
    if (mat && mat.isMeshStandardMaterial && mat.map) t.mapped += 1;
  });
  return t;
};

const AIR = [
  ['/air/lit_air_mote_cards.glb', 'gallery_lit_air_motes'],
  ['/air/rolling_floor_dust.glb', 'gallery_rolling_floor_dust_0'],
  ['/air/shaped_haze_veil.glb', 'gallery_shaped_haze_veil_0'],
  ['/air/near_field_ember_cards.glb', 'gallery_near_field_embers'],
] as const;
const isAirModel = (path: string): boolean => AIR.some(([file]) => path.endsWith(file));
const FAR_KINGS = ['king6', 'king3', 'king8', 'king4', 'king5'] as const;
const isFullKingModel = (path: string): boolean => /\/kings\/king[34568]\/king\d\.glb$/.test(path);
const isFarKingFireList = (path: string): boolean => /\/kings\/king[34568]\/[a-z0-9_]*fires?_[a-z0-9_]+\.json$/.test(path);
const isSideRead = (path: string): boolean => isAirModel(path) || isFullKingModel(path) || isFarKingFireList(path);

describe('Ruling 538qg — a read no section waits on, when the file came but cannot be read', () => {
  const FILE = '/assets/gallery/air/shaped_haze_veil.glb';

  it('live play: asked again on the central schedule without end, nothing held, and put in when it comes readable', async () => {
    const live = livePlay();
    let readable = false;
    let askings = 0;
    const fetchFn = askMadeFilesAgain(async () => {
      askings += 1;
      return new Response(readable ? '{"made":true}' : NOT_THE_FILE, { status: 200 });
    });
    const side = readOnTheSide(async () => (await (await fetchFn(FILE)).json()) as { made: boolean }, FILE);
    // the section's wait is over at the first unreadable answer, and the file is listed as still being fetched
    expect(await outcome(side.noLongerWaitedOn)).toBe('over');
    expect(side.cameLate()).toBe(true);
    expect(await outcome(side.arrived, 6)).toBe('still waiting');
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().map((f) => f.url)).toEqual([FILE]);
    expect(askings).toBe(1);
    // the central schedule: 1 s, 2 s, then 4 s each time
    for (let n = 2; n <= 5; n++) {
      await live.nextAsking();
      expect(askings).toBe(n);
      expect(await outcome(side.arrived, 6)).toBe('still waiting');
    }
    expect(live.waits).toEqual([1000, 2000, 4000, 4000, 4000]);
    expect(noMadeFileRefused()).toBe(true);
    readable = true;
    await live.nextAsking();
    expect(await outcome(side.arrived)).toBe('over');
    expect(await side.arrived).toEqual({ made: true });
    expect(askings).toBe(6);
    expect(refusedMadeFiles()).toEqual([]);
  });

  it('capture, the film and tests: one try, the failure is handed on, and nothing is called late', async () => {
    let askings = 0;
    const fetchFn = askMadeFilesAgain(async () => {
      askings += 1;
      return new Response(NOT_THE_FILE, { status: 200 });
    });
    const side = readOnTheSide(async () => (await (await fetchFn(FILE)).json()) as unknown, FILE);
    expect(await outcome(side.noLongerWaitedOn)).toBe('over');
    expect(await outcome(side.arrived)).toBe('failed');
    expect(side.cameLate()).toBe(false);
    expect(askings).toBe(1);
    expect(refusedMadeFiles()).toEqual([]);
  });
});

describe('Ruling 538qg — the four models of the lit air', () => {
  const opacity = (root: THREE.Object3D, name: string): number =>
    ((root.getObjectByName(name) as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uOpacity!.value as number;
  const burning = Array.from({ length: 16 }, () => ({ flicker: 1 })) as never;

  it('live play: unreadable, each is asked again; that part of the air is absent; nothing is held; then it fades in', async () => {
    const page = asInAPage(isAirModel);
    const live = livePlay();
    const air = createGalleryLitAir(7);
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    await settle(60);
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().length).toBe(4);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBe(0);
    for (const [file] of AIR) expect(page.askings(file)).toBe(1);

    await live.nextAsking();
    for (const [file] of AIR) expect(page.askings(file)).toBe(2);
    await live.nextAsking();
    for (const [file] of AIR) expect(page.askings(file)).toBe(3);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBe(0);

    page.serveAll();
    await live.nextAsking();
    await settle(60);
    for (const [file] of AIR) expect(page.askings(file)).toBe(4);
    expect(refusedMadeFiles()).toEqual([]);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBeGreaterThan(0);
    // a file that came late comes in from nothing, by the scene's own time
    air.update(burning, 600);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBe(0);
    expect(opacity(air.group, 'gallery_shaped_haze_veil_0')).toBe(0);
    air.update(burning, 600 + 60);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBeGreaterThan(0);
    expect(opacity(air.group, 'gallery_shaped_haze_veil_0')).toBeGreaterThan(0);
    air.dispose();
  }, 120000);

  it('capture, the film and tests: one try each, as before', async () => {
    // Ruling 538ql item 2: one try is loud by default; this test is of the quiet path and asks for it by name
    quietOneTryFallbacks(true);
    const page = asInAPage(isAirModel);
    const air = createGalleryLitAir(7);
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    await settle(100);
    for (const [file] of AIR) expect(page.askings(file)).toBe(1);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBe(0);
    expect(refusedMadeFiles()).toEqual([]);
    air.dispose();
  }, 120000);
});

describe('Ruling 538qg — a far king steps up to his full files', () => {
  /** The far kings as they stand once every file has come at the first try and the viewer has been far away. */
  const servedAtOnce = async (): Promise<ReturnType<typeof tally>> => {
    asInAPage(() => false);
    livePlay();
    const far = await loadFarKingsLightOnly({ kingIds: FAR_KINGS, lit: [] });
    expect(await outcome(far.upgradeWithFullAssets(), 400)).toBe('over');
    const t = tally(far.group);
    far.dispose();
    uninstallImageFetchRetry();
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    return t;
  };
  const fromAfar = (): void => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 60);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
  };

  for (const [what, pick, files] of [
    ['full models', isFullKingModel, 5],
    ['lists of fire', isFarKingFireList, 18],
  ] as const) {
    it(`live play: ${what} unreadable, the lighter kings stay, the load is over, they are asked again and put on later from afar`, async () => {
      const whole = await servedAtOnce();
      expect(whole.mapped).toBeGreaterThan(0);

      const page = asInAPage(pick);
      const live = livePlay();
      const far = await loadFarKingsLightOnly({ kingIds: FAR_KINGS, lit: [] });
      const lighter = tally(far.group);
      expect(lighter.mapped).toBe(0);

      // the section's wait on the step up is over: no door is held for it, and no king has been changed
      expect(await outcome(far.upgradeWithFullAssets(), 400)).toBe('over');
      expect(page.pickedFiles().length).toBe(files);
      expect(noMadeFileRefused()).toBe(true);
      expect(refusedMadeFiles().length).toBe(files);
      // (the rubble at King 3's feet is hung in the same step; it is not one of these files)
      const meanwhile = tally(far.group);
      expect(meanwhile.mapped).toBe(0);
      expect(meanwhile.vertices).toBeGreaterThanOrEqual(lighter.vertices);
      expect(lateStepUpsWaiting()).toBe(0);

      // asked again, still unreadable
      await live.nextAsking();
      for (const f of page.pickedFiles()) expect(page.askings(f)).toBe(2);
      await live.nextAsking();
      for (const f of page.pickedFiles()) expect(page.askings(f)).toBe(3);
      expect(tally(far.group)).toEqual(meanwhile);

      // served readable: the files have come, and wait for the viewer to be beyond each king's switch distance
      page.serveAll();
      await live.nextAsking();
      await settle(200);
      for (const f of page.pickedFiles()) expect(page.askings(f)).toBe(4);
      expect(refusedMadeFiles()).toEqual([]);
      expect(lateStepUpsWaiting()).toBe(FAR_KINGS.length + 6);
      expect(tally(far.group)).toEqual(meanwhile);
      fromAfar();
      expect(lateStepUpsWaiting()).toBe(0);
      // every king now stands as he would had his files come at the first try
      expect(tally(far.group)).toEqual(whole);
      far.dispose();
    }, 120000);
  }

  it('capture, the film and tests: one try, as before', async () => {
    // Ruling 538ql item 2: one try is loud by default; this test is of the quiet path and asks for it by name
    quietOneTryFallbacks(true);
    const page = asInAPage(isFullKingModel);
    const far = await loadFarKingsLightOnly({ kingIds: FAR_KINGS, lit: [] });
    expect(await outcome(far.upgradeWithFullAssets(), 400)).toBe('over');
    for (const f of page.pickedFiles()) expect(page.askings(f)).toBe(1);
    expect(lateStepUpsWaiting()).toBe(0);
    expect(tally(far.group).mapped).toBeGreaterThan(0);
    expect(refusedMadeFiles()).toEqual([]);
    far.dispose();
  }, 120000);
});

describe('Ruling 538qg — the whole Gallery in live play, every read on the side unreadable at once', () => {
  const build = async (pick: (path: string) => boolean) => {
    const page = asInAPage(pick);
    const live = livePlay();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    const loads = [unit.loadHallAndBay1(), unit.loadNearKings(), unit.loadFarKings()];
    return { page, live, unit, loads };
  };
  const fromAfar = (): void => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 60);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
  };

  it('27 files: the three sections are ready, each file is asked again, and all is as made once they come readable', async () => {
    const made = await build(() => false);
    for (const load of made.loads) expect(await outcome(load, 600)).toBe('over');
    await settle(200);
    const whole = tally(made.unit.group);
    expect(whole.empty).toBe(0);
    made.unit.dispose();
    uninstallImageFetchRetry();
    setSectionLoadRetry(null);
    forgetRefusedMadeFiles();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();

    const { page, live, unit, loads } = await build(isSideRead);
    for (const load of loads) expect(await outcome(load, 600)).toBe('over');
    await settle(200);
    const files = page.pickedFiles();
    expect(files.length).toBe(27);
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().length).toBe(27);
    expect(unit.group.getObjectByName('gallery_floor_sandstone')).toBeUndefined();
    const meanwhile = tally(unit.group);
    expect(meanwhile.meshes).toBe(whole.meshes);
    expect(meanwhile.empty).toBeGreaterThan(0);

    await live.nextAsking();
    for (const f of files) expect(page.askings(f)).toBe(2);
    expect(tally(unit.group)).toEqual(meanwhile);

    page.serveAll();
    await live.nextAsking();
    await settle(300);
    for (const f of files) expect(page.askings(f)).toBe(3);
    expect(refusedMadeFiles()).toEqual([]);
    fromAfar();
    await settle(50);
    expect(tally(unit.group)).toEqual(whole);
    unit.dispose();
  }, 240000);
});
