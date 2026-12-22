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
import { loadGalleryArchitecture, torchFlicker } from './architecture/loader';
import { loadGalleryBay1 } from './bay1/loader';
import { GALLERY_LIT_AIR_MAP, createGalleryLitAir, galleryLitAirMapTiles } from './fire/litAir';
import { loadFarKingsLightOnly, loadGalleryKings } from './kings/loader';
import { GALLERY_LIGHTING_CONFIG, createGalleryEnvCapture } from './lighting';
import {
  lateStepUpsWaiting,
  noteLateStepUpViewer,
  putOnLateStepUps,
  putOnLateStepUpsFromLastDraw,
  putOnWhenFartherThan,
} from './kings/lateStepUp';
import { buildGalleryLookSample } from './index';
import { LATE_ARRIVAL_FADE_S, arrivalFade, readOnTheSide } from './sideReads';
import { quietOneTryFallbacks } from './oneTry';

/**
 * Ruling 538pg, the follow-up to Ruling 538pa (./refusedDownload.test.ts).
 *
 * 1. A far king's step up to his full files: the lighter made model stays drawn, the section counts as ready, no
 *    door is held; in live play the full file is asked again without end and put on when it has come, where the
 *    usual switch between the two models allows it.
 * 2. One made file standing in for another inside a load (a king's lighter model, the first bay's lighter model,
 *    King 1's own sheets of light): a refused one is not passed over. The load fails as for any made file.
 * 3. Reads no section waits on (the four models of the lit air; the hall's sheets of light share their helper):
 *    asked again without end, the effect absent meanwhile, the section ready, and a short fade when it comes.
 *
 * Capture, the film and tests keep one try.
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

/**
 * As in a page: there is a `window`, addresses have a host, pictures decode (to a small blank one), and every
 * model and list is read from the repo's own `public/` folder through `fetch`, the central asking again around it
 * as the scene installs it. `refuse` picks the files the network refuses until it is set to answer again.
 */
let pages = 0;
function asInAPage(
  refuse: (path: string) => boolean,
  refusePicture: (path: string) => boolean = () => false,
): {
  askings: (ending: string) => number;
  serveAll: () => void;
  /** From here on a picture decodes to this size (8 by 8 until then). */
  picturesDecodeAs: (width: number, height: number) => void;
} {
  const asked: string[] = [];
  let refusing = true;
  let size = { width: 8, height: 8 };
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('Image', class {});
  vi.stubGlobal('ProgressEvent', class {});
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  // a host of its own for each page: three.js keeps one list of downloads under way by address, so a download
  // left unanswered by one test would otherwise be joined, and waited on, by the next
  pages += 1;
  const host = `http://tomb${pages}.test`;
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `${host}${url}` : url));
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(function (
    this: THREE.ImageLoader,
    url: string,
    onLoad?: (image: HTMLImageElement) => void,
    _onProgress?: (event: ProgressEvent) => void,
    onError?: (err: unknown) => void,
  ) {
    const picture = { ...size } as unknown as HTMLImageElement;
    const path = new URL(this.manager.resolveURL((this.path ?? '') + url), host).pathname;
    asked.push(path);
    if (refusing && refusePicture(path)) queueMicrotask(() => onError?.(new Error(`refused: ${path}`)));
    else queueMicrotask(() => onLoad?.(picture));
    return picture;
  });
  // the central asking again for pictures, around the page's picture loader as the page installs it; its short
  // waits between the first tries are not real time here
  installImageFetchRetry({ schedule: (fn) => queueMicrotask(fn), renderFailureBanner: () => undefined });
  const network = async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, host).pathname;
    asked.push(path);
    if (refusing && refuse(path)) throw new TypeError(`refused: ${path}`);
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
    serveAll: () => {
      refusing = false;
    },
    picturesDecodeAs: (width, height) => {
      size = { width, height };
    },
  };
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
      await settle();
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

/** Why a load failed (its error's words), or 'did not fail'. */
const failure = async (p: Promise<unknown>, turns = 400): Promise<string> => {
  let words: string | null = null;
  void p.then(
    () => (words = 'did not fail'),
    (err: unknown) => (words = err instanceof Error ? err.message : String(err)),
  );
  for (let i = 0; i < turns && words === null; i++) await tick();
  return words ?? 'still waiting';
};

const vertices = (root: THREE.Object3D, name: string): number => {
  const mesh = root.getObjectByName(name) as THREE.Mesh | undefined;
  return mesh?.geometry.getAttribute('position')?.count ?? 0;
};

const mapped = (root: THREE.Object3D): number => {
  let n = 0;
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if ((o as THREE.Mesh).isMesh && m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial && m.map) n += 1;
  });
  return n;
};

const FAR_KINGS = ['king6', 'king3', 'king8', 'king4', 'king5'] as const;
const isFullKingModel = (path: string): boolean => /\/kings\/king\d\/king\d\.glb$/.test(path);

describe('Ruling 538pg — the helper for a read no section waits on', () => {
  it('live play: over for the section at the first refusal, the file itself comes when it is served', async () => {
    const live = livePlay();
    let serve = false;
    const fetchFn = askMadeFilesAgain(async () => {
      if (!serve) throw new TypeError('refused');
      return new Response('made', { status: 200 });
    });
    const side = readOnTheSide(() => fetchFn('/assets/gallery/air/shaped_haze_veil.glb'));
    expect(await outcome(side.noLongerWaitedOn)).toBe('over');
    expect(side.cameLate()).toBe(true);
    expect(await outcome(side.arrived, 6)).toBe('still waiting');
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().map((f) => f.url)).toEqual(['/assets/gallery/air/shaped_haze_veil.glb']);
    serve = true;
    await live.nextAsking();
    expect(await outcome(side.arrived)).toBe('over');
    expect(refusedMadeFiles()).toEqual([]);
  });

  it('capture, the film and tests: one try, the refusal is handed on, and nothing is called late', async () => {
    let askings = 0;
    const fetchFn = askMadeFilesAgain(async () => {
      askings += 1;
      throw new TypeError('refused');
    });
    const side = readOnTheSide(() => fetchFn('/assets/gallery/air/shaped_haze_veil.glb'));
    expect(await outcome(side.noLongerWaitedOn)).toBe('over');
    expect(await outcome(side.arrived)).toBe('failed');
    expect(side.cameLate()).toBe(false);
    expect(askings).toBe(1);
  });

  it('a file in time is at full share from the start; a late one rises from 0 to 1 over the fade, by scene time', () => {
    const inTime = arrivalFade();
    inTime.arrive(false);
    expect(inTime.fading()).toBe(false);
    expect(inTime.at(3)).toBe(1);

    const late = arrivalFade();
    expect(late.fading()).toBe(false);
    late.arrive(true);
    expect(late.fading()).toBe(true);
    expect(late.at(10)).toBe(0);
    expect(late.at(10 + LATE_ARRIVAL_FADE_S / 2)).toBeCloseTo(0.5, 9);
    expect(late.fading()).toBe(true);
    expect(late.at(10 + LATE_ARRIVAL_FADE_S)).toBe(1);
    expect(late.fading()).toBe(false);
    expect(late.at(10)).toBe(1);
  });

  it('late full files are put on a king only while the viewer is beyond his switch distance', () => {
    const camera = new THREE.PerspectiveCamera();
    let putOn = 0;
    putOnWhenFartherThan([0, 0, -80], 11.5, () => (putOn += 1));
    expect(lateStepUpsWaiting()).toBe(1);
    camera.position.set(0, 0, -77);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
    expect(putOn).toBe(0);
    camera.position.set(0, 0, -68.6);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
    expect(putOn).toBe(0);
    camera.position.set(0, 0, -68.4);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
    expect(putOn).toBe(1);
    expect(lateStepUpsWaiting()).toBe(0);
    putOnLateStepUps(camera);
    expect(putOn).toBe(1);
    const drop = putOnWhenFartherThan([0, 0, -80], 11.5, () => (putOn += 1));
    drop();
    expect(lateStepUpsWaiting()).toBe(0);
  });
});

describe('Ruling 538pg item 1 — a far king steps up to his full files', () => {
  it('live play: full models refused, the lighter kings stay, the load is over, and the full files come in later from afar', async () => {
    const page = asInAPage(isFullKingModel);
    const live = livePlay();
    const far = await loadFarKingsLightOnly({ kingIds: FAR_KINGS, lit: [] });
    const lighter = far.kings.length;
    expect(lighter).toBeGreaterThan(0);
    expect(mapped(far.group)).toBe(0);

    // the section's wait on the step up is over at the first refusal: no door is held for it
    expect(await outcome(far.upgradeWithFullAssets(), 200)).toBe('over');
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().length).toBe(FAR_KINGS.length);
    // nothing has changed on the kings, and nothing made in code has been added
    expect(far.kings.length).toBe(lighter);
    expect(mapped(far.group)).toBe(0);
    expect(lateStepUpsWaiting()).toBe(0);

    // asked again, still refused
    const before = page.askings('/king6/king6.glb');
    await live.nextAsking();
    expect(page.askings('/king6/king6.glb')).toBe(before + 1);
    expect(mapped(far.group)).toBe(0);

    // served: the files have come, and wait for the viewer to be beyond each king's switch distance
    page.serveAll();
    await live.nextAsking();
    await settle(200);
    expect(refusedMadeFiles()).toEqual([]);
    expect(lateStepUpsWaiting()).toBeGreaterThan(0);
    expect(mapped(far.group)).toBe(0);

    const camera = new THREE.PerspectiveCamera();
    const first = far.kings[0]!.spec.captureCenter;
    camera.position.set(first[0], first[1], first[2] + 3);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
    expect(lateStepUpsWaiting()).toBeGreaterThan(0);
    camera.position.set(0, 0, 60);
    camera.updateMatrixWorld(true);
    putOnLateStepUps(camera);
    expect(lateStepUpsWaiting()).toBe(0);
    expect(mapped(far.group)).toBeGreaterThan(0);
    far.dispose();
  }, 120000);

  it('capture, the film and tests: one try, and the maps go on at once as before', async () => {
    // Ruling 538ql item 2: one try is loud by default; this test is of the quiet path and asks for it by name
    quietOneTryFallbacks(true);
    const page = asInAPage(isFullKingModel);
    const far = await loadFarKingsLightOnly({ kingIds: FAR_KINGS, lit: [] });
    expect(await outcome(far.upgradeWithFullAssets(), 200)).toBe('over');
    expect(page.askings('/king6/king6.glb')).toBe(1);
    expect(lateStepUpsWaiting()).toBe(0);
    expect(mapped(far.group)).toBeGreaterThan(0);
    far.dispose();
  }, 120000);
});

describe('Ruling 538pg item 2 — one made file is not passed over for another inside a load', () => {
  it('a king whose lighter model is refused is not loaded with his full model at every distance (one try: loud)', async () => {
    // Ruling 538ql item 2: one try is loud by default; this test is of the quiet path and asks for it by name
    quietOneTryFallbacks(true);
    asInAPage((path) => path.endsWith('/king7/king7_rough.glb'));
    const kings = await loadGalleryKings({ kingIds: ['king7'], lit: [] });
    expect(kings.kings.length).toBe(0);
    kings.dispose();
  }, 120000);

  it('live play: the king is not there while his lighter model is refused, and that file holds the section', async () => {
    const page = asInAPage((path) => path.endsWith('/king7/king7_rough.glb'));
    const live = livePlay();
    const load = loadGalleryKings({ kingIds: ['king7'], lit: [] });
    expect(await outcome(load, 200)).toBe('still waiting');
    expect(noMadeFileRefused()).toBe(false);
    expect(refusedMadeFiles().map((f) => f.url.replace(/^.*\/kings\//, ''))).toEqual(['king7/king7_rough.glb']);
    page.serveAll();
    await live.nextAsking();
    expect(await outcome(load, 400)).toBe('over');
    const kings = await load;
    expect(kings.kings.length).toBeGreaterThan(0);
    expect(noMadeFileRefused()).toBe(true);
    kings.dispose();
  }, 120000);

  it('the first bay does not load without its lighter model (one try: loud)', async () => {
    asInAPage((path) => path.endsWith('/bay1/king_left1_light.glb'));
    expect(await failure(loadGalleryBay1({ seed: 1 }))).toContain('/bay1/king_left1_light.glb');
  }, 120000);

  it("the first bay does not load without King 1's own sheets of light (one try: loud)", async () => {
    asInAPage((path) => path.endsWith('/bay1/sheets.json'));
    expect(await failure(loadGalleryBay1({ seed: 1 }))).toContain('/bay1/sheets.json');
  }, 120000);
});

describe('Ruling 538pg item 3 — the models of the lit air are reads no section waits on', () => {
  const AIR = [
    ['/air/lit_air_mote_cards.glb', 'gallery_lit_air_motes'],
    ['/air/rolling_floor_dust.glb', 'gallery_rolling_floor_dust_0'],
    ['/air/shaped_haze_veil.glb', 'gallery_shaped_haze_veil_0'],
    ['/air/near_field_ember_cards.glb', 'gallery_near_field_embers'],
  ] as const;
  const isAirModel = (path: string): boolean => AIR.some(([file]) => path.endsWith(file));
  const opacity = (root: THREE.Object3D, name: string): number =>
    ((root.getObjectByName(name) as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uOpacity!.value as number;
  const burning = Array.from({ length: 16 }, () => ({ flicker: 1 })) as never;

  it('live play: refused, each is asked again; that part of the air is absent; nothing is held; then it fades in', async () => {
    const page = asInAPage(isAirModel);
    const live = livePlay();
    const air = createGalleryLitAir(7);
    // what the hall waits on is over although the four models are refused
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().length).toBe(4);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBe(0);
    const sheetFull = opacity(air.group, 'gallery_rolling_floor_dust_0');
    const veilFull = opacity(air.group, 'gallery_shaped_haze_veil_0');

    await live.nextAsking();
    for (const [file] of AIR) expect(page.askings(file)).toBe(2);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBe(0);

    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(refusedMadeFiles()).toEqual([]);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBeGreaterThan(0);

    // the scene's own time: at the first tick after they came they are at nothing, half way in at half the fade
    const embers = (air.group.getObjectByName('gallery_near_field_embers') as THREE.Mesh).material as THREE.ShaderMaterial;
    const motes = (air.group.getObjectByName('gallery_lit_air_motes') as THREE.Mesh).material as THREE.ShaderMaterial;
    const fadeTicks = Math.round(LATE_ARRIVAL_FADE_S * 60);
    air.update(burning, 600);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBe(0);
    expect(opacity(air.group, 'gallery_shaped_haze_veil_0')).toBe(0);
    expect(embers.uniforms.uFireGain!.value).toBe(0);
    expect((motes.uniforms.uFlicker!.value as number[])[0]).toBe(0);
    air.update(burning, 600 + fadeTicks / 2);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBeCloseTo(sheetFull / 2, 9);
    expect(opacity(air.group, 'gallery_shaped_haze_veil_0')).toBeCloseTo(veilFull / 2, 9);
    expect(embers.uniforms.uFireGain!.value).toBeCloseTo(0.5, 9);
    expect((motes.uniforms.uFlicker!.value as number[])[0]).toBeCloseTo(0.5, 9);
    air.update(burning, 600 + fadeTicks);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBe(sheetFull);
    expect(opacity(air.group, 'gallery_shaped_haze_veil_0')).toBe(veilFull);
    expect(embers.uniforms.uFireGain!.value).toBe(1);
    expect((motes.uniforms.uFlicker!.value as number[])[0]).toBe(1);
    air.dispose();
  }, 120000);

  it('capture, the film and tests: one try each; served in time they are at full strength at once', async () => {
    const page = asInAPage(() => false);
    const air = createGalleryLitAir(7);
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    await settle(60);
    for (const [file] of AIR) expect(page.askings(file)).toBe(1);
    for (const [, mesh] of AIR) expect(vertices(air.group, mesh)).toBeGreaterThan(0);
    const sheetFull = opacity(air.group, 'gallery_rolling_floor_dust_0');
    air.update(burning, 600);
    expect(opacity(air.group, 'gallery_rolling_floor_dust_0')).toBe(sheetFull);
    const embers = (air.group.getObjectByName('gallery_near_field_embers') as THREE.Mesh).material as THREE.ShaderMaterial;
    expect(embers.uniforms.uFireGain!.value).toBe(1);
    air.dispose();
  }, 120000);
});

describe("Ruling 538pg item 3 — the hall's sheets of light are reads the hall does not wait on", () => {
  const isSheet = (path: string): boolean => /\/architecture\/lightmaps\/pack_\d\.webp$/.test(path);
  const allLit = Array.from({ length: 16 }, () => true);

  it('live play: refused, each is asked again; the hall has loaded without that light; then it fades in', async () => {
    const page = asInAPage(() => false, isSheet);
    const live = livePlay();
    const load = loadGalleryArchitecture({ lit: [] });
    // the hall's load is over although every sheet of light is refused: it is ready and no door is held
    expect(await outcome(load, 400)).toBe('over');
    const hall = await load;
    expect(noMadeFileRefused()).toBe(true);
    expect(refusedMadeFiles().length).toBe(4);
    // every torch burning: the light of none is summed, and nothing stands in for it
    hall.setLitTorches(allLit, 10);
    expect(hall.lightLayerScales().length).toBe(16);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);

    const before = page.askings('/lightmaps/pack_0.webp');
    await live.nextAsking();
    expect(page.askings('/lightmaps/pack_0.webp')).toBe(before + 1);
    hall.setLitTorches(allLit, 11);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);

    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(refusedMadeFiles()).toEqual([]);

    // the scene's own time: as they came the sheets were summed at nothing, at the time the hall was last given
    // (11 s); half at half the fade from there, then all
    const full = (timeS: number): number[] => hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, timeS));
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);
    hall.setLitTorches(allLit, 11);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);
    const half = 11 + LATE_ARRIVAL_FADE_S / 2;
    hall.setLitTorches(allLit, half);
    hall.lightLayerScales().forEach((scale, i) => expect(scale).toBeCloseTo(full(half)[i]! / 2, 9));
    const end = 11 + LATE_ARRIVAL_FADE_S;
    hall.setLitTorches(allLit, end);
    expect([...hall.lightLayerScales()]).toEqual(full(end));
    expect(full(end).every((v) => v > 0)).toBe(true);
    hall.dispose();
  }, 120000);

  it('capture, the film and tests: served in time the sheets are summed in full at once, as before', async () => {
    const page = asInAPage(() => false);
    const hall = await loadGalleryArchitecture({ lit: [] });
    expect(page.askings('/lightmaps/pack_0.webp')).toBe(1);
    hall.setLitTorches(allLit, 20);
    expect([...hall.lightLayerScales()]).toEqual(hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, 20)));
    hall.dispose();
  }, 120000);

  it('capture, the film and tests: a refused sheet is not asked without end, and its light is absent', async () => {
    const page = asInAPage(() => false, isSheet);
    const hall = await loadGalleryArchitecture({ lit: [] });
    expect(page.askings('/lightmaps/pack_0.webp')).toBe(3);
    hall.setLitTorches(allLit, 20);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);
    hall.dispose();
  }, 120000);

  it("live play holds the made light's time still (Ruling 538nr): a late sheet still comes in, over the scene's own time", async () => {
    const page = asInAPage(() => false, isSheet);
    const live = livePlay();
    const capture = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG });
    const marks = vi.spyOn(capture, 'markDirty');
    const hall = await loadGalleryArchitecture({ lit: [], envCapture: capture });
    // live play: the made light's time stands at 0 while the scene's own time runs on
    const HELD = 0;
    hall.setLitTorches(allLit, HELD, 30);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);

    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(refusedMadeFiles()).toEqual([]);

    // as they came the sheets were summed at nothing, at the scene time the hall was last given (30 s); half at
    // half the fade from there, then all, and the made light's time has not moved
    const full = hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, HELD));
    expect(full.every((v) => v > 0)).toBe(true);
    hall.setLitTorches(allLit, HELD, 30);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);
    hall.setLitTorches(allLit, HELD, 30 + LATE_ARRIVAL_FADE_S / 2);
    hall.lightLayerScales().forEach((scale, i) => expect(scale).toBeCloseTo(full[i]! / 2, 9));
    const before = marks.mock.calls.length;
    hall.setLitTorches(allLit, HELD, 30 + LATE_ARRIVAL_FADE_S);
    expect([...hall.lightLayerScales()]).toEqual(full);
    // the room's picture of itself is asked for once more, now that the light is all there
    expect(marks.mock.calls.length).toBe(before + 1);
    // from then on the held time alone decides, as for a sheet that came in time
    hall.setLitTorches(allLit, HELD, 99);
    expect([...hall.lightLayerScales()]).toEqual(full);
    expect(marks.mock.calls.length).toBe(before + 1);
    hall.dispose();
    capture.dispose();
  }, 120000);

  it('a sheet that came late for a torch not burning: lit afterwards, its light is there at once, as before', async () => {
    const page = asInAPage(() => false, isSheet);
    const live = livePlay();
    const hall = await loadGalleryArchitecture({ lit: [] });
    const noneLit = Array.from({ length: 16 }, () => false);
    hall.setLitTorches(noneLit, 0, 30);
    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(refusedMadeFiles()).toEqual([]);
    hall.setLitTorches(noneLit, 0, 31);
    for (const scale of hall.lightLayerScales()) expect(scale).toBe(0);
    // the torches are lit later: there is nothing left to come in slowly
    hall.setLitTorches(allLit, 0, 40);
    expect([...hall.lightLayerScales()]).toEqual(hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, 0)));
    hall.dispose();
  }, 120000);
});

describe("Ruling 538pg item 1 — in the headset, where the session draws the scene itself", () => {
  // The headset's draw (core/engine.ts drawSession) does not ask the Gallery for the room's picture of itself, so
  // nothing there hands the Gallery a camera. The hall's stone notes where the viewer is at each draw of the view;
  // the full files that came late go on at the next step of the scene, from that place.
  const eyeAt = (x: number, y: number, z: number): THREE.PerspectiveCamera => {
    // as the session's eyes: placed in the world by the session alone, never asked to place themselves
    const eye = new THREE.PerspectiveCamera();
    eye.matrixWorldAutoUpdate = false;
    eye.matrixWorld.makeTranslation(x, y, z);
    return eye;
  };
  const noneLit = Array.from({ length: 16 }, () => false);

  it('late full files go on at a step of the scene, from where the viewer was last drawn, and only from afar', () => {
    const unit = buildGalleryLookSample({ seed: 1 });
    let putOn = 0;
    putOnWhenFartherThan([0, 0, -80], 11.5, () => (putOn += 1));
    // no draw yet since the files came: nothing is known of the viewer, nothing goes on
    unit.setLitTorches(noneLit, 1 / 60, 0);
    expect(putOn).toBe(0);
    // drawn from 3 m: he keeps his lighter model
    const eye = eyeAt(0, 0, -77);
    noteLateStepUpViewer(eye);
    unit.setLitTorches(noneLit, 2 / 60, 0);
    expect(putOn).toBe(0);
    // drawn from 11.6 m: nothing changes in the middle of a draw; the files go on at the next step
    eye.matrixWorld.makeTranslation(0, 0, -68.4);
    const placed = eye.matrixWorld.toArray();
    noteLateStepUpViewer(eye);
    expect(putOn).toBe(0);
    unit.setLitTorches(noneLit, 3 / 60, 0);
    expect(putOn).toBe(1);
    expect(lateStepUpsWaiting()).toBe(0);
    // the session's eye is left exactly as the session placed it
    expect(eye.matrixWorld.toArray()).toEqual(placed);
    expect(eye.position.toArray()).toEqual([0, 0, 0]);
    // a place seen before other files came does not count for them: they wait for a draw of their own
    putOnWhenFartherThan([0, 0, -80], 11.5, () => (putOn += 1));
    unit.setLitTorches(noneLit, 4 / 60, 0);
    expect(putOn).toBe(1);
    noteLateStepUpViewer(eye);
    putOnLateStepUpsFromLastDraw();
    expect(putOn).toBe(2);
    unit.dispose();
  });

  it("the hall's stone notes the viewer at a draw of the view, and not at a draw for the room's picture of itself", async () => {
    asInAPage(() => false, () => false);
    const capture = createGalleryEnvCapture({ ...GALLERY_LIGHTING_CONFIG });
    let capturing = false;
    vi.spyOn(capture, 'isCapturing').mockImplementation(() => capturing);
    vi.spyOn(capture, 'update').mockImplementation(() => undefined as never);
    const hall = await loadGalleryArchitecture({ lit: [], envCapture: capture });
    const stone = hall.meshes.find((mesh) => mesh.name === 'arch_floor')!;
    const scene = new THREE.Scene();
    const draw = (camera: THREE.Camera): void =>
      stone.onBeforeRender(drawsNothing(), scene, camera, stone.geometry, stone.material as THREE.Material, null as unknown as THREE.Group);
    let putOn = 0;
    putOnWhenFartherThan([0, 0, -80], 11.5, () => (putOn += 1));
    // a draw for the room's picture of itself, from the middle of the hall, far from him: not the viewer
    capturing = true;
    draw(eyeAt(0, 0, -95));
    putOnLateStepUpsFromLastDraw();
    expect(putOn).toBe(0);
    // a draw of the view from 3 m: he keeps his lighter model
    capturing = false;
    draw(eyeAt(0, 0, -77));
    putOnLateStepUpsFromLastDraw();
    expect(putOn).toBe(0);
    // a draw of the view from 11.6 m
    draw(eyeAt(0, 0, -68.4));
    putOnLateStepUpsFromLastDraw();
    expect(putOn).toBe(1);
    hall.dispose();
    capture.dispose();
  }, 120000);
});

describe("Ruling 538qb item 2 — the made dust map of the lit air (lit_air_dust.png)", () => {
  const isDustMap = (path: string): boolean => path.endsWith('/air/maps/lit_air_dust.png');
  /** The size the dust map was made at (the page of these tests decodes a picture to 8 by 8 until told). */
  const MADE = [GALLERY_LIT_AIR_MAP.width, galleryLitAirMapTiles().height] as const;

  it('capture, the film and tests: one try; refused, the air fails loudly, naming the file, and is not drawn', async () => {
    asInAPage(() => false, isDustMap);
    const air = createGalleryLitAir(7);
    expect(await failure(air.mapsReady)).toContain('/assets/gallery/air/maps/lit_air_dust.png');
    expect(air.group.visible).toBe(false);
    air.dispose();
  }, 120000);

  it("capture, the film and tests: one try; refused, the hall's load fails naming the file, as for the two models of the air", async () => {
    asInAPage(() => false, isDustMap);
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    expect(await failure(unit.loadHallAndBay1(), 20000)).toContain('/assets/gallery/air/maps/lit_air_dust.png');
    expect(unit.group.getObjectByName('gallery_lit_air_and_dust')!.visible).toBe(false);
    unit.dispose();
  }, 240000);

  it('live play: refused, the map is asked again without end, the air waits for it and is not drawn meanwhile', async () => {
    const page = asInAPage(() => false, isDustMap);
    const live = livePlay();
    const air = createGalleryLitAir(7);
    expect(await outcome(air.mapsReady, 200)).toBe('still waiting');
    expect(air.group.visible).toBe(false);
    const asked = page.askings('/air/maps/lit_air_dust.png');
    await live.nextAsking();
    await settle(60);
    expect(page.askings('/air/maps/lit_air_dust.png')).toBeGreaterThan(asked);
    expect(await outcome(air.mapsReady, 200)).toBe('still waiting');
    expect(air.group.visible).toBe(false);
    // served, as it was made: the wait is over and the air is drawn
    page.picturesDecodeAs(MADE[0], MADE[1]);
    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    expect(air.group.visible).toBe(true);
    air.dispose();
  }, 120000);

  it('the air is not drawn before its map has come, and is drawn from the moment it has', async () => {
    asInAPage(() => false).picturesDecodeAs(MADE[0], MADE[1]);
    const air = createGalleryLitAir(7);
    expect(air.group.visible).toBe(false);
    expect(await outcome(air.mapsReady, 200)).toBe('over');
    expect(air.group.visible).toBe(true);
    air.dispose();
  }, 120000);
});

describe('Ruling 538qb item 1 — sixteen of sixteen sheets of light shine, counted in ticks', () => {
  const isSheet = (path: string): boolean => /\/architecture\/lightmaps\/pack_\d\.webp$/.test(path);
  const allLit = Array.from({ length: 16 }, () => true);
  const shining = (hall: { lightLayerScales: () => readonly number[] }): number =>
    hall.lightLayerScales().filter((scale) => scale > 0).length;
  // live play: the made light's time is held at 0; the scene's own time runs, one tick is 1/60 s
  const HELD = 0;

  it('live play, served at the first try: 16 of 16 at full strength at the first step', async () => {
    asInAPage(() => false);
    livePlay();
    const hall = await loadGalleryArchitecture({ lit: [] });
    expect(hall.layers.length).toBe(16);
    hall.setLitTorches(allLit, HELD, 30);
    expect(shining(hall)).toBe(16);
    expect([...hall.lightLayerScales()]).toEqual(hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, HELD)));
    hall.dispose();
  }, 120000);

  it('one try, served at the first try: 16 of 16 at full strength at the first step', async () => {
    asInAPage(() => false);
    const hall = await loadGalleryArchitecture({ lit: [] });
    hall.setLitTorches(allLit, 20);
    expect(shining(hall)).toBe(16);
    expect([...hall.lightLayerScales()]).toEqual(hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, 20)));
    hall.dispose();
  }, 120000);

  it('live play, refused then served: 16 of 16 shine 1 tick after they came, at full strength 30 ticks after', async () => {
    const page = asInAPage(() => false, isSheet);
    const live = livePlay();
    const hall = await loadGalleryArchitecture({ lit: [] });
    hall.setLitTorches(allLit, HELD, 30);
    expect(shining(hall)).toBe(0);
    page.serveAll();
    await live.nextAsking();
    await settle(60);
    expect(refusedMadeFiles()).toEqual([]);
    const full = hall.layers.map((l) => l.range * torchFlicker(l.torchIndex, HELD));
    let allShineAt = -1;
    let allFullAt = -1;
    for (let k = 0; k <= 40; k++) {
      hall.setLitTorches(allLit, HELD, 30 + k / 60);
      const scales = hall.lightLayerScales();
      if (allShineAt < 0 && shining(hall) === 16) allShineAt = k;
      if (allFullAt < 0 && scales.every((scale, i) => scale === full[i])) allFullAt = k;
    }
    expect(allShineAt).toBe(1);
    expect(allFullAt).toBe(Math.round(LATE_ARRIVAL_FADE_S * 60));
    hall.dispose();
  }, 120000);

  it('one try, refused: the sheets are not asked again, 0 of 16 shine, and nothing stands in for them', async () => {
    asInAPage(() => false, isSheet);
    const hall = await loadGalleryArchitecture({ lit: [] });
    for (let k = 0; k <= 40; k++) hall.setLitTorches(allLit, 20 + k / 60);
    expect(shining(hall)).toBe(0);
    hall.dispose();
  }, 120000);
});

/** A renderer that draws nothing and answers anything: enough for a part's own work before a draw. */
function drawsNothing(): THREE.WebGLRenderer {
  const answer = (): unknown => any;
  const any: unknown = new Proxy(answer, {
    get: (_target, key) => (key === Symbol.toPrimitive ? () => 0 : any),
    set: () => true,
    apply: () => any,
  });
  return any as THREE.WebGLRenderer;
}
