import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore, DOOR_HOLD_SPECS } from '../../scenes/blockoutCore';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildGalleryLookSample } from './index';
import { quietOneTryFallbacks } from './oneTry';

/**
 * Ruling 538pa: in live play, while a made file of the Gallery is refused, nothing made in code is drawn in its
 * place, the section stays hidden, the door before it stays shut, and the game asks again without end. Capture,
 * the film and tests keep one try and what they did before.
 *
 * The names of the sections are the scene's own names for the groups the Gallery's south door waits on.
 */
const HALL = 'gallery_hall';
const KINGS_NEAR = 'gallery_kings_near';
const KINGS_FAR = 'gallery_kings_far';

/** The first files the made hall and the first bay ask for. */
const HALL_FILE = 'gallery/architecture/placement.json';
const BAY1_FILE = 'gallery/bay1/fires_left2_king1.json';

/** One of the hall's shell meshes made in code: it stands in for the made hall where that could not be read. */
const HALL_IN_CODE = 'gallery_floor_sandstone';

afterEach(() => {
  quietOneTryFallbacks(false);
  setSectionLoadRetry(null);
  THREE.DefaultLoadingManager.setURLModifier(undefined);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const settle = async (): Promise<void> => {
  for (let i = 0; i < 6; i++) await tick();
};

/**
 * The Gallery asks for its made files only where there is a `window`, and it looks each time it starts a download.
 * This test run has none, so one stands in for the whole of each test. Every download is refused.
 *
 * A page gives each file's address a host; this test run has no page, so the models' addresses are given one here
 * and their loader asks `fetch` for them as it does in a page, and is refused there.
 */
function asInAPageWithEveryDownloadRefused(): { askings: (file: string) => number } {
  const asked: string[] = [];
  vi.stubGlobal('window', { location: { search: '' } });
  THREE.DefaultLoadingManager.setURLModifier((url) => (url.startsWith('/') ? `http://tomb.test${url}` : url));
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    throw new TypeError(`refused: ${url}`);
  });
  return { askings: (file) => asked.filter((u) => u.endsWith(file)).length };
}

/** Meshes, points and sprites under `root`: how many there are and how many are drawn. */
function count(root: THREE.Object3D): { total: number; drawn: number } {
  let total = 0;
  let drawn = 0;
  root.traverse((obj) => {
    const o = obj as THREE.Mesh;
    if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
    total += 1;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) if (!p.visible) return;
    drawn += 1;
  });
  return { total, drawn };
}

interface Failure {
  readonly section: string;
  readonly failedTries: number;
  readonly waitMs: number;
  readonly what: string;
}

describe('Gallery of Kings: a refused download of a made file (Ruling 538pa)', () => {
  it('with no rule set (capture, the film, tests) it is one try and the hall in code stands, as before', async () => {
    // Ruling 538ql item 2: one try is loud by default; this test is of the quiet path and asks for it by name
    quietOneTryFallbacks(true);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = asInAPageWithEveryDownloadRefused();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    try {
      expect(unit.group.getObjectByName(HALL_IN_CODE)).toBeUndefined();
      await expect(unit.loadHallAndBay1()).resolves.toBeUndefined();
      expect(page.askings(HALL_FILE)).toBe(1);
      expect(page.askings(BAY1_FILE)).toBe(1);
      expect(unit.group.getObjectByName(HALL_IN_CODE)).toBeTruthy();
      await expect(unit.loadNearKings()).resolves.toBeUndefined();
      await expect(unit.loadFarKings()).resolves.toBeUndefined();
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play each is asked for again with waits that lengthen and stays open, and nothing in code stands in', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const failures: Failure[] = [];
    let sleepers: Array<() => void> = [];
    const nextTry = (): void => {
      const go = sleepers;
      sleepers = [];
      for (const r of go) r();
    };
    let alive = true;
    setSectionLoadRetry({
      sleep: () =>
        new Promise<void>((r) => {
          sleepers.push(r);
        }),
      keepGoing: () => alive,
      onFailed: (section, failedTries, waitMs, err) => {
        failures.push({ section, failedTries, waitMs, what: String((err as Error)?.message ?? err) });
      },
    });
    const of = (section: string, file?: string): Failure[] =>
      failures.filter((f) => f.section === section && (file === undefined || f.what.endsWith(file)));
    const tries = (section: string, file?: string): number =>
      of(section, file).reduce((most, f) => Math.max(most, f.failedTries), 0);

    const page = asInAPageWithEveryDownloadRefused();
    const unit = buildGalleryLookSample({ seed: 1, deferSubgroups: true, onPrepareGroup: async () => {} });
    const childrenAsBuilt = unit.group.children.length;
    const open = { hall: true, near: true, far: true };
    const hall = unit.loadHallAndBay1().then(() => {
      open.hall = false;
    });
    try {
      // The hall: the made hall and the first bay, nine tries each.
      for (let n = 1; n <= 8; n++) {
        await vi.waitFor(() => {
          expect(tries(HALL, HALL_FILE)).toBe(n);
          expect(tries(HALL, BAY1_FILE)).toBe(n);
        });
        await settle();
        expect(open.hall).toBe(true);
        expect(unit.group.getObjectByName(HALL_IN_CODE)).toBeUndefined();
        nextTry();
      }
      await vi.waitFor(() => {
        expect(tries(HALL, HALL_FILE)).toBe(9);
        expect(tries(HALL, BAY1_FILE)).toBe(9);
      });
      const lengthening = [1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000];
      expect(of(HALL, HALL_FILE).map((f) => f.waitMs)).toEqual(lengthening);
      expect(of(HALL, BAY1_FILE).map((f) => f.waitMs)).toEqual(lengthening);
      expect(page.askings(HALL_FILE)).toBe(9);
      expect(page.askings(BAY1_FILE)).toBe(9);
      await settle();
      expect(open.hall).toBe(true);

      // The near kings and the far kings: three tries each here, and no end to them either.
      const near = unit.loadNearKings().then(() => {
        open.near = false;
      });
      const far = unit.loadFarKings().then(() => {
        open.far = false;
      });
      for (let n = 1; n <= 3; n++) {
        await vi.waitFor(() => {
          expect(tries(KINGS_NEAR)).toBe(n);
          expect(tries(KINGS_FAR)).toBe(n);
        });
        await settle();
        expect(open.near).toBe(true);
        expect(open.far).toBe(true);
        if (n < 3) nextTry();
      }
      expect([...new Set(of(KINGS_NEAR).map((f) => f.waitMs))]).toEqual([1000, 2000, 4000]);
      expect([...new Set(of(KINGS_FAR).map((f) => f.waitMs))]).toEqual([1000, 2000, 4000]);
      expect(new Set(failures.map((f) => f.section))).toEqual(new Set([HALL, KINGS_NEAR, KINGS_FAR]));

      // Nothing was put in the Gallery meanwhile: no hall in code, no empty set of kings.
      expect(unit.group.getObjectByName(HALL_IN_CODE)).toBeUndefined();
      expect(unit.group.children.length).toBe(childrenAsBuilt);

      // The scene going away is the only thing that ends it; the hall in code does not come then either.
      alive = false;
      unit.dispose();
      nextTry();
      await Promise.all([hall, near, far]);
      expect(open).toEqual({ hall: false, near: false, far: false });
      expect(unit.group.getObjectByName(HALL_IN_CODE)).toBeUndefined();
    } finally {
      alive = false;
      unit.dispose();
      nextTry();
      warn.mockRestore();
    }
  }, 60_000);

  it('in the live scene: the three sections not ready, 0 meshes of the Gallery drawn, the south door hold stops the walker', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    asInAPageWithEveryDownloadRefused();
    let sleepers: Array<() => void> = [];
    const nextTry = (): void => {
      const go = sleepers;
      sleepers = [];
      for (const r of go) r();
    };
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      // As in live play (`src/core/engine.ts`): a section is built hidden and shown once it is ready.
      async () => {},
      undefined,
      undefined,
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    scene.sectionRetrySleep = () =>
      new Promise<void>((r) => {
        sleepers.push(r);
      });
    const status = (id: string) => scene.getDeferredLoadStatus().find((g) => g.id === id)!;
    const door = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south')!;
    try {
      expect(door.requiredGroups).toEqual([HALL, KINGS_NEAR, KINGS_FAR]);

      // The Gallery's south door: a walker running at it from 0.6 m is held at the door, and the hold cue shows.
      // Being held there is what asks for the three sections.
      const live = liveNumbers(config);
      const TICK_MS = (2 / 60) * 1000;
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      const run = (ms: number): void => {
        for (let t = 0; t < ms; t += TICK_MS) {
          const prevZ = sim.state.walker.z;
          stepLiveTicks(sim, [], live, { forward: 1, right: 0, turn: 0, run: true }, 2);
          sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
        }
      };
      sim.state.walker.x = 0;
      sim.state.walker.z = door.gateZ + 0.6;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      run(1500);
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(door.gateZ);

      // Each of the three sections is asked for, refused, and asked for again: four tries here.
      const refused = (n: number): boolean =>
        [HALL, KINGS_NEAR, KINGS_FAR].every((id) => status(id).failed === true && (status(id).failedTries ?? 0) >= n);
      for (let n = 1; n <= 4; n++) {
        for (let i = 0; i < 1200 && !refused(n); i++) {
          await new Promise((r) => setTimeout(r, 5));
          // With the central asking again (Ruling 538pa, src/core/sectionLoadRetry.ts) a section's own count can
          // stand one behind the count of the files: the waiting tries are let go on until all three are there.
          if (i % 20 === 19) nextTry();
        }
        expect(refused(n)).toBe(true);
        await settle();
        if (n < 4) nextTry();
      }
      for (const id of [HALL, KINGS_NEAR, KINGS_FAR]) {
        expect(status(id).triggered).toBe(true);
        expect(status(id).ready).toBe(false);
        expect(status(id).failed).toBe(true);
      }

      // The Gallery is built and none of it is drawn; the hall in code does not stand in for the made hall.
      // The count above is driven by any refused made file, so it can be reached before the Gallery's own module
      // has been read: wait for the Gallery to be built.
      for (let i = 0; i < 2000 && !scene.galleryUnit; i++) await new Promise((r) => setTimeout(r, 5));
      const gallery = scene.galleryUnit;
      expect(gallery).toBeTruthy();
      expect(gallery.group.visible).toBe(false);
      expect(gallery.group.getObjectByName(HALL_IN_CODE)).toBeUndefined();
      const meshes = count(gallery.group);
      expect(meshes.total).toBeGreaterThan(0);
      expect(meshes.drawn).toBe(0);

      // The door is still shut: the walker runs at it again and is held, and the cue shows.
      run(1500);
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(door.gateZ);
      expect((scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined)?.visible).toBe(true);
    } finally {
      scene.dispose();
      nextTry();
      warn.mockRestore();
    }
  }, 60_000);
});
