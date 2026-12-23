// A refused download of the dig camp's made files and of the horizon, in live play (Ruling 538pa).
//
// The rule: in live play, while a made file is refused, nothing code-made is drawn in its place, the section stays
// hidden (on first load the loading screen stays up) and the game asks again without end. Capture, film and tests
// keep one try and their present behaviour.
//
// The loading screen waits for the scene's `firstCampReady` (src/scenes/blockoutCore.ts, not this unit's), which
// waits for the camp unit's `assetsReady` and for the horizon's mount. So what is under test here is those two:
// while any made file of the camp or the horizon is refused under the live rule, they stay open, nothing is put in
// the file's place, and every refused file is asked again; with no rule set it is one try and what is made in code
// stays, as before. The scene's own wait is not under test here: in node the other units' reads fail too.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sectionRetryWaitMs, setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { EXTERIOR_HORIZON_SPEC, mountExteriorHorizonInBrowser } from '../exterior/horizonLoader';
import { buildCampUnit, CAMP_DEFAULT_SEED } from './index';
import * as campLoader from './loader';
import { CAMP_GROUND_SHADOW_URLS } from './textures';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** The camp's 15 made models, each read by its own loader (src/world/camp/index.ts, the `assetsReady` list). */
const CAMP_LOADERS = [
  'loadCampMapStones',
  'loadCampSandDunes',
  'loadCampRedRockCliffs',
  'loadCampSunShape',
  'loadCampRolledMaps',
  'loadCampMetalCans',
  'loadCampTentBarrel',
  'loadCampCanvasTent',
  'loadCampClosedCrates',
  'loadCampMapTable',
  'loadCampOpenCrate',
  'loadCampFlatMap',
  'loadCampOilLamp',
  'loadCampShovel',
  'loadCampDesertPebbles',
] as const;
type CampLoaderName = (typeof CAMP_LOADERS)[number];

/** The camp's 5 made pictures, each read on its own (src/world/camp/materials.ts and textures.ts), rough tier. */
const CAMP_PICTURES = [
  { url: '/assets/camp/camp_sunset_sky.webp', mesh: 'camp_sunset_sky_backdrop' },
  { url: '/assets/camp/camp_sunset_sunbeam.webp', mesh: 'camp_sunset_sunbeams' },
  { url: '/assets/camp/camp_desert_haze_playable.webp', mesh: 'camp_desert_haze_wisps' },
  { url: '/assets/camp/camp_dust_mote.webp', mesh: 'camp_sunlit_dust_motes' },
  { url: CAMP_GROUND_SHADOW_URLS.playable, mesh: null },
] as const;

/** A rule as the scene sets it in live play, with waits the test lets go by hand. */
function liveRule() {
  const waits: number[] = [];
  const sections = new Set<string>();
  const sleepers: Array<() => void> = [];
  const state = { alive: true };
  setSectionLoadRetry({
    sleep: (ms) => {
      waits.push(ms);
      return new Promise<void>((r) => sleepers.push(r));
    },
    keepGoing: () => state.alive,
    onFailed: (section) => {
      sections.add(section);
    },
  });
  /** Runs until no new wait has begun for a while: every read that was going to fail has failed. */
  const quiet = async (): Promise<void> => {
    let seen = -1;
    while (seen !== waits.length) {
      seen = waits.length;
      for (let i = 0; i < 8; i++) await tick();
    }
  };
  const letGo = (): void => {
    for (const r of sleepers.splice(0)) r();
  };
  return { waits, sections, state, quiet, letGo, waiting: () => sleepers.length };
}

/** Whether `p` has settled once the page has gone quiet. */
async function settled(p: Promise<unknown>, quiet: () => Promise<void>): Promise<boolean> {
  let done = false;
  void p.then(
    () => {
      done = true;
    },
    () => {
      done = true;
    },
  );
  await quiet();
  return done;
}

const stubAsset = (name: string) => ({
  group: Object.assign(new THREE.Group(), { name }),
  meshes: [] as THREE.Mesh[],
  mesh: null,
  dispose: () => {},
});

/** The camp's model loaders stood in for: each counts how often it was asked and is refused while `refused` says so. */
function campModels(refused: (fn: CampLoaderName) => boolean) {
  const asked = new Map<CampLoaderName, number>(CAMP_LOADERS.map((fn) => [fn, 0]));
  for (const fn of CAMP_LOADERS) {
    vi.spyOn(campLoader, fn).mockImplementation((() => {
      asked.set(fn, (asked.get(fn) ?? 0) + 1);
      return refused(fn) ? Promise.reject(new TypeError(`refused: ${fn}`)) : Promise.resolve(stubAsset(`${fn}_stub`));
    }) as never);
  }
  return asked;
}

/** The page's picture loader stood in for: counts each address asked and refuses while `refused` says so. */
function pictures(refused: (url: string) => boolean) {
  const asked = new Map<string, number>();
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(((
    url: string,
    onLoad?: (tex: THREE.Texture) => void,
    _onProgress?: unknown,
    onError?: (err: unknown) => void,
  ) => {
    asked.set(url, (asked.get(url) ?? 0) + 1);
    const tex = new THREE.Texture();
    tex.name = url;
    void Promise.resolve().then(() => {
      if (refused(url)) onError?.(new TypeError(`refused: ${url}`));
      else {
        tex.image = { width: 2, height: 2 };
        onLoad?.(tex);
      }
    });
    return tex;
  }) as never);
  return asked;
}

const flagged = (root: THREE.Object3D, name: string): boolean => root.getObjectByName(name)?.userData?.isStandIn === true;

describe('the dig camp: a refused made model (Ruling 538pa)', () => {
  it('with no rule set (capture, the film, tests) it is one try each, and the camp is ready with what is made in code, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', { location: { search: '' } });
    const asked = campModels(() => true);
    const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    try {
      await expect(unit.assetsReady).resolves.toBeNull();
      for (const fn of CAMP_LOADERS) expect(asked.get(fn), fn).toBe(1);
      expect(warn.mock.calls.filter((c) => String(c[0]).startsWith('[camp.assets]')).length).toBe(15);
      expect(unit.isOpenCrateLoaded()).toBe(true);
      expect(unit.group.getObjectByName('camp_ground_shadows')?.visible).toBe(false);
      for (const fn of CAMP_LOADERS) expect(unit.group.getObjectByName(`${fn}_stub`), fn).toBeUndefined();
    } finally {
      unit.dispose();
    }
  });

  it('in live play, each of the 15 models refused in turn: the camp is not ready, the model is asked again after 1 s, 2 s, 4 s, nothing is mounted and no fallback is reported; once it comes the camp is ready with all 15', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', { location: { search: '' } });
    const lines: string[] = [];
    for (const one of CAMP_LOADERS) {
      const rule = liveRule();
      let refusing = true;
      const asked = campModels((fn) => refusing && fn === one);
      const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      try {
        expect(await settled(unit.assetsReady, rule.quiet), `${one} refused: the camp must not be ready`).toBe(false);
        expect(asked.get(one), `${one} asked once so far`).toBe(1);
        expect(rule.waits).toEqual([sectionRetryWaitMs(1)]);
        rule.letGo();
        await rule.quiet();
        rule.letGo();
        await rule.quiet();
        expect(asked.get(one), `${one} asked again after each wait`).toBe(3);
        expect(rule.waits).toEqual([1000, 2000, 4000]);
        expect([...rule.sections]).toEqual(['camp']);
        // Nothing of the camp's made models is put up while one is refused, and the crate's tools are not let go.
        for (const fn of CAMP_LOADERS) expect(unit.group.getObjectByName(`${fn}_stub`), `${fn} while ${one} is refused`).toBeUndefined();
        expect(unit.isOpenCrateLoaded(), `${one} refused: the open crate is not counted as read`).toBe(false);
        expect(unit.group.getObjectByName('camp_ground_shadows')?.visible).toBe(false);
        // No other model is asked twice.
        for (const fn of CAMP_LOADERS) if (fn !== one) expect(asked.get(fn), `${fn} while ${one} is refused`).toBe(1);

        refusing = false;
        rule.letGo();
        await expect(unit.assetsReady).resolves.toBeNull();
        expect(asked.get(one)).toBe(4);
        for (const fn of CAMP_LOADERS) expect(unit.group.getObjectByName(`${fn}_stub`), `${fn} once ${one} has come`).toBeDefined();
        expect(unit.isOpenCrateLoaded()).toBe(true);
        expect(unit.group.getObjectByName('camp_ground_shadows')?.visible).toBe(true);
        expect(rule.waiting()).toBe(0);
        lines.push(`${one} ${asked.get(one)}`);
      } finally {
        rule.state.alive = false;
        rule.letGo();
        unit.dispose();
        setSectionLoadRetry(null);
        vi.restoreAllMocks();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
      }
    }
    // A model that fell back would have been reported with this line: none was.
    expect(warn.mock.calls.filter((c) => /load failed/.test(String(c[0]))).length).toBe(0);
    console.log(`CAMPREFUSED models, each refused 3 times then let through (times asked): ${lines.join(', ')}`);
  });

  it('in live play, the whole of the camp\'s models refused: 15 waits are going at once, none has fallen back, and all 15 come once let through', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', { location: { search: '' } });
    const rule = liveRule();
    let refusing = true;
    const asked = campModels(() => refusing);
    const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    try {
      expect(await settled(unit.assetsReady, rule.quiet)).toBe(false);
      expect(rule.waiting()).toBe(15);
      for (let round = 2; round <= 7; round++) {
        rule.letGo();
        await rule.quiet();
        for (const fn of CAMP_LOADERS) expect(asked.get(fn), `${fn}, round ${round}`).toBe(round);
      }
      // 1 s, 2 s, 4 s, 8 s, then 10 s each time (the cap on the gap, Rulings 538pf and 538pz): the rule's own waits, 15 of each.
      expect([...new Set(rule.waits)]).toEqual([1000, 2000, 4000, 8000, 10000]);
      expect(rule.waits.length).toBe(15 * 7);
      expect(warn.mock.calls.filter((c) => /load failed/.test(String(c[0]))).length).toBe(0);
      expect(unit.isOpenCrateLoaded()).toBe(false);

      refusing = false;
      rule.letGo();
      await expect(unit.assetsReady).resolves.toBeNull();
      for (const fn of CAMP_LOADERS) expect(unit.group.getObjectByName(`${fn}_stub`), fn).toBeDefined();
      console.log(`CAMPREFUSED all 15 models refused 7 times: waits ${[...new Set(rule.waits)].join(', ')} ms; then all 15 mounted`);
    } finally {
      rule.state.alive = false;
      rule.letGo();
      unit.dispose();
    }
  });

  it('in live play, the camp taken down while a model is refused: the asking stops', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('window', { location: { search: '' } });
    const rule = liveRule();
    const asked = campModels((fn) => fn === 'loadCampOilLamp');
    const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    expect(await settled(unit.assetsReady, rule.quiet)).toBe(false);
    unit.dispose();
    rule.letGo();
    await expect(unit.assetsReady).resolves.toBeNull();
    rule.letGo();
    await rule.quiet();
    expect(asked.get('loadCampOilLamp')).toBeLessThanOrEqual(2);
    expect(rule.waiting()).toBe(0);
    expect(unit.group.getObjectByName('loadCampMapTable_stub')).toBeUndefined();
  });
});

describe('the dig camp: a refused made picture (Ruling 538pa)', () => {
  const page = (): void => {
    vi.stubGlobal('window', { location: { search: '' } });
    vi.stubGlobal('document', {});
    vi.stubGlobal('Image', class {});
  };

  it('with no rule set it is one try each, and the camp is ready with the pictures made in code still flagged, as before', async () => {
    page();
    campModels(() => false);
    const asked = pictures((url) => url.startsWith('/assets/camp/'));
    const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
    try {
      await expect(unit.assetsReady).resolves.toBeNull();
      for (const pic of CAMP_PICTURES) {
        expect(asked.get(pic.url), pic.url).toBe(1);
        if (pic.mesh) expect(flagged(unit.group, pic.mesh), pic.mesh).toBe(true);
      }
    } finally {
      unit.dispose();
    }
  });

  it('in live play, each of the 5 pictures refused in turn: the camp is not ready and the picture is asked again; once it comes the camp is ready and no picture made in code is left flagged', async () => {
    page();
    const lines: string[] = [];
    for (const one of CAMP_PICTURES) {
      const rule = liveRule();
      let refusing = true;
      campModels(() => false);
      const asked = pictures((url) => refusing && url === one.url);
      const unit = buildCampUnit({ seed: CAMP_DEFAULT_SEED, tier: 'rough' });
      try {
        expect(await settled(unit.assetsReady, rule.quiet), `${one.url} refused: the camp must not be ready`).toBe(false);
        expect(asked.get(one.url)).toBe(1);
        rule.letGo();
        await rule.quiet();
        rule.letGo();
        await rule.quiet();
        expect(asked.get(one.url), `${one.url} asked again after each wait`).toBe(3);
        expect(rule.waits).toEqual([1000, 2000, 4000]);
        expect([...rule.sections]).toEqual(['camp']);
        for (const pic of CAMP_PICTURES) if (pic.url !== one.url) expect(asked.get(pic.url), pic.url).toBe(1);

        refusing = false;
        rule.letGo();
        await expect(unit.assetsReady).resolves.toBeNull();
        expect(asked.get(one.url)).toBe(4);
        for (const pic of CAMP_PICTURES) if (pic.mesh) expect(flagged(unit.group, pic.mesh), `${pic.mesh} once ${one.url} has come`).toBe(false);
        if (one.url === CAMP_GROUND_SHADOW_URLS.playable) {
          const shadows = unit.group.getObjectByName('camp_ground_shadows') as THREE.Mesh;
          const map = (shadows.material as THREE.MeshBasicMaterial).map;
          expect(Boolean(map?.image), 'the ground shadow picture is on the ground shadow').toBe(true);
          expect(shadows.visible).toBe(true);
        }
        lines.push(`${one.url.replace('/assets/camp/', '')} ${asked.get(one.url)}`);
      } finally {
        rule.state.alive = false;
        rule.letGo();
        unit.dispose();
        setSectionLoadRetry(null);
        vi.restoreAllMocks();
      }
    }
    console.log(`CAMPREFUSED pictures, each refused 3 times then let through (times asked): ${lines.join(', ')}`);
  });
});

describe('the horizon: a refused made file (Ruling 538pa)', () => {
  const HORIZON_FILES = [
    EXTERIOR_HORIZON_SPEC.glb,
    EXTERIOR_HORIZON_SPEC.albedo,
    EXTERIOR_HORIZON_SPEC.normal,
    EXTERIOR_HORIZON_SPEC.orm,
  ] as const;

  /** The page's model loader stood in for the horizon's one model. */
  function horizonModel(refused: (url: string) => boolean, asked: Map<string, number>): void {
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockImplementation(((url: string) => {
      asked.set(url, (asked.get(url) ?? 0) + 1);
      if (refused(url)) return Promise.reject(new TypeError(`refused: ${url}`));
      const scene = new THREE.Group();
      scene.add(new THREE.Mesh(new THREE.RingGeometry(68, 154, 16).rotateX(-Math.PI / 2).translate(0, 4, 0), new THREE.MeshBasicMaterial()));
      return Promise.resolve({ scene });
    }) as never);
  }
  const page = (): void => {
    vi.stubGlobal('window', { location: { search: '' } });
    vi.stubGlobal('document', {});
  };

  it('with no rule set it is one try, and the mount answers that nothing was read, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    page();
    const asked = pictures(() => false);
    horizonModel(() => true, asked);
    const parent = new THREE.Group();
    await expect(mountExteriorHorizonInBrowser(parent)).resolves.toBeNull();
    expect(asked.get(`/assets/exterior/${EXTERIOR_HORIZON_SPEC.glb}`)).toBe(1);
    expect(parent.children.length).toBe(0);
    expect(warn.mock.calls.filter((c) => String(c[0]).startsWith('[exterior]')).length).toBe(1);
  });

  it('in live play, each of the horizon\'s 4 files refused in turn: the mount stays open, nothing is put up, the file is asked again; once it comes the horizon is mounted', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    page();
    const lines: string[] = [];
    for (const file of HORIZON_FILES) {
      const url = `/assets/exterior/${file}`;
      const rule = liveRule();
      let refusing = true;
      const asked = pictures((u) => refusing && u === url);
      horizonModel((u) => refusing && u === url, asked);
      const parent = new THREE.Group();
      const mount = mountExteriorHorizonInBrowser(parent);
      try {
        expect(await settled(mount, rule.quiet), `${file} refused: the horizon's mount must stay open`).toBe(false);
        expect(parent.children.length).toBe(0);
        const first = asked.get(url) ?? 0;
        expect(first).toBe(1);
        rule.letGo();
        await rule.quiet();
        rule.letGo();
        await rule.quiet();
        expect(asked.get(url), `${file} asked again after each wait`).toBe(3);
        expect(rule.waits).toEqual([1000, 2000, 4000]);
        expect(rule.sections.size).toBe(1);
        expect(parent.children.length).toBe(0);

        refusing = false;
        rule.letGo();
        const loaded = await mount;
        expect(loaded).not.toBeNull();
        expect(parent.children.length).toBe(1);
        expect(parent.children[0].userData.partId).toBe('exterior.desert-horizon');
        lines.push(`${file} ${asked.get(url)}`);
        loaded?.dispose();
      } finally {
        rule.state.alive = false;
        rule.letGo();
        setSectionLoadRetry(null);
        vi.restoreAllMocks();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
      }
    }
    expect(warn.mock.calls.filter((c) => String(c[0]).startsWith('[exterior]')).length).toBe(0);
    console.log(`CAMPREFUSED horizon files, each refused 3 times then let through (times asked): ${lines.join(', ')}`);
  });
});
