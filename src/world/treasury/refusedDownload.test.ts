import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore } from '../../scenes/blockoutCore';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import type { BlenderAssetIo } from '../pillarsTreasury/blenderAssets';
import { buildTreasuryUnit, TREASURY_SECTION } from './index';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Meshes, points and sprites under `root`: how many, how many are drawn, how many drawn are flagged. */
function count(root: THREE.Object3D): { total: number; drawn: number; flaggedDrawn: number } {
  let total = 0;
  let drawn = 0;
  let flaggedDrawn = 0;
  root.traverse((obj) => {
    const o = obj as THREE.Mesh;
    if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
    total += 1;
    for (let p: THREE.Object3D | null = obj; p; p = p.parent) if (!p.visible) return;
    drawn += 1;
    if (obj.userData?.isStandIn === true || obj.userData?.standin === true) flaggedDrawn += 1;
  });
  return { total, drawn, flaggedDrawn };
}

/**
 * Mock BlenderAssetIo that returns valid minimal meshes/textures for allowed URLs and rejects any URL
 * matched by `isRefused(url)`. Tracks every requested URL so tests can verify retry behavior.
 */
function makeMockIo(isRefused: (url: string) => boolean): {
  io: BlenderAssetIo;
  asked: string[];
  dispose: () => void;
} {
  const asked: string[] = [];
  const textures: THREE.Texture[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const io: BlenderAssetIo = {
    loadGlb: async (url) => {
      asked.push(url);
      if (isRefused(url)) throw new TypeError(`refused: ${url}`);
      const root = new THREE.Group();
      const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      const mat = new THREE.MeshStandardMaterial();
      geos.push(geo);
      mats.push(mat);
      if (url.includes('dust_mote_card')) {
        const g = new THREE.PlaneGeometry(0.02016, 0.02016);
        const m = new THREE.MeshBasicMaterial();
        geos.push(g);
        mats.push(m);
        const mesh = new THREE.Mesh(g, m);
        mesh.name = 'treasury_dust_mote_card';
        root.add(mesh);
      } else if (url.includes('hero_chest')) {
        for (const name of ['treasury_hero_chest_body', 'treasury_hero_chest_lid', 'treasury_hero_chest_rim_cloth']) {
          const g = new THREE.BoxGeometry(0.2, 0.2, 0.2);
          const m = new THREE.MeshStandardMaterial();
          geos.push(g);
          mats.push(m);
          const mesh = new THREE.Mesh(g, m);
          mesh.name = name;
          root.add(mesh);
        }
      } else if (url.includes('doorway_sconce')) {
        for (const name of ['treasury_doorway_reveal', 'treasury_doorway_threshold', 'treasury_sconce_wall_mount']) {
          const g = new THREE.BoxGeometry(0.2, 0.2, 0.2);
          const m = new THREE.MeshStandardMaterial();
          geos.push(g);
          mats.push(m);
          const mesh = new THREE.Mesh(g, m);
          mesh.name = name;
          root.add(mesh);
        }
      } else {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.name = 'mock_mesh';
        root.add(mesh);
      }
      return root;
    },
    loadTexture: async (url) => {
      asked.push(url);
      if (isRefused(url)) throw new TypeError(`refused: ${url}`);
      const tex = new THREE.Texture();
      tex.name = url;
      textures.push(tex);
      return tex;
    },
  };

  return {
    io,
    asked,
    dispose: () => {
      for (const t of textures) t.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

describe('Side Treasury — a refused download of made files (Ruling 538pa)', () => {
  it('with no rule set (capture, the film, tests) it is one try and the stand-ins stay visible, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mock = makeMockIo(() => true);
    const unit = buildTreasuryUnit({ seed: 1, tier: 'rough', blenderAssets: mock.io });
    try {
      await expect(unit.blenderReady).resolves.toBe(false);
      const cobwebAsks = mock.asked.filter((u) => u.includes('cobwebs.glb')).length;
      expect(cobwebAsks).toBe(1);
      expect(count(unit.group).drawn).toBeGreaterThan(10);
    } finally {
      unit.dispose();
      mock.dispose();
      warn.mockRestore();
    }
  });

  it.each([
    ['whole /assets/treasury/ folder', (u: string) => u.includes('assets/treasury/'), false],
    ['whole /assets/pillars_treasury/ folder', (u: string) => u.includes('assets/pillars_treasury/'), true],
    ['shell treasury.glb alone', (u: string) => u.includes('pillars_treasury/treasury.glb'), false],
    ['sconce flame plume in /assets/bridge_keyroom/', (u: string) => u.includes('bridge_flame_plume'), false],
    ['single doorway_sconce.glb file', (u: string) => u.includes('doorway_sconce.glb'), false],
  ] as const)(
    'in live play (%s refused) retries with lengthening waits, keeps blenderReady open, and recovers cleanly once unblocked',
    async (_label, predicate, alsoRefusesFallenFigure) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const waits: number[] = [];
      const failedTries: number[] = [];
      const sections = new Set<string>();
      const loadedAfterFails: number[] = [];
      const pending: Array<() => void> = [];
      const releaseAll = (): void => {
        const batch = pending.splice(0, pending.length);
        for (const r of batch) r();
      };
      let alive = true;
      let refusing = true;

      setSectionLoadRetry({
        sleep: (ms) => {
          waits.push(ms);
          if (!refusing) return Promise.resolve();
          return new Promise<void>((r) => {
            pending.push(r);
          });
        },
        keepGoing: () => alive,
        onFailed: (section, n) => {
          sections.add(section);
          failedTries.push(n);
        },
        onLoaded: (_section, failed) => {
          loadedAfterFails.push(failed);
        },
      });

      const mock = makeMockIo((url) => refusing && predicate(url));
      const unit = buildTreasuryUnit({ seed: 1, tier: 'rough', blenderAssets: mock.io });
      let settled: 'open' | 'done' = 'open';
      void unit.blenderReady.then(() => {
        settled = 'done';
      });

      try {
        // Advance through 6 failed tries (1 s, 2 s, 4 s, 8 s, 10 s, 10 s) while refused.
        for (let n = 1; n <= 6; n++) {
          await vi.waitFor(() => expect(pending.length).toBeGreaterThanOrEqual(1));
          await tick();
          expect(settled).toBe('open');
          expect(failedTries[n - 1]).toBe(n);
          if (n === 6) refusing = false;
          releaseAll();
        }

        // When the whole /assets/pillars_treasury/ folder was refused, fallen_figure may also have
        // parked on try 1 before refusing flipped false; drain any remaining waiter.
        if (alsoRefusesFallenFigure && pending.length > 0) {
          releaseAll();
        }

        // Once the refused files recover, blenderReady resolves true and onLoaded reports the prior failures.
        await expect(unit.blenderReady).resolves.toBe(true);
        expect(waits.slice(0, 6)).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
        expect([...sections]).toEqual([TREASURY_SECTION]);
        expect(loadedAfterFails).toContain(6);
      } finally {
        alive = false;
        releaseAll();
        unit.dispose();
        mock.dispose();
        warn.mockRestore();
      }
    },
  );

  it('in live play stops cleanly when keepGoing() turns false (scene disposed while refused)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const waits: number[] = [];
    const pending: Array<() => void> = [];
    const releaseAll = (): void => {
      const batch = pending.splice(0, pending.length);
      for (const r of batch) r();
    };
    let alive = true;

    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          pending.push(r);
        });
      },
      keepGoing: () => alive,
    });

    const mock = makeMockIo(() => true);
    const unit = buildTreasuryUnit({ seed: 1, tier: 'rough', blenderAssets: mock.io });
    try {
      await vi.waitFor(() => expect(pending.length).toBeGreaterThanOrEqual(1));
      alive = false;
      releaseAll();
      await expect(unit.blenderReady).resolves.toBe(false);
    } finally {
      alive = false;
      releaseAll();
      unit.dispose();
      mock.dispose();
      warn.mockRestore();
    }
  });

  it('in the live scene: 0 meshes of Treasury drawn, pillars_treasury not ready, Door 2 holds the walker at z >= -18.0', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mock = makeMockIo((url) => url.includes('assets/treasury/'));
    const waits: number[] = [];
    let release: (() => void) | null = null;
    const nextTry = (): void => {
      const r = release;
      release = null;
      r?.();
    };

    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      // As in live play (`src/core/engine.ts`): a section is built hidden and shown once it is ready.
      async () => {},
      undefined,
      {
        pillars: async () => ({
          buildPillarsUnit: () =>
            ({
              group: new THREE.Group(),
              meshes: [],
              lights: [],
              update: () => {},
              dispose: () => {},
              getBudgetStats: () => ({ drawCalls: 0, triangles: 0, dynamicLights: 0 }),
              setTorchLit: () => {},
              setMirrorAngle: () => {},
              setDoorOpen: () => {},
              setDoorWaiting: () => {},
              getMirrorAngles: () => [0, 0, 0, 0],
              blenderReady: Promise.resolve(true),
              texturesReady: Promise.resolve(),
            }) as never,
        }),
        treasury: async () => {
          const mod = await import('./index');
          return {
            buildTreasuryUnit: ((opts) =>
              mod.buildTreasuryUnit({
                ...opts,
                blenderAssets: mock.io,
              })) as typeof mod.buildTreasuryUnit,
          };
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );

    scene.sectionRetrySleep = (ms) => {
      waits.push(ms);
      return new Promise<void>((r) => {
        release = r;
      });
    };

    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === TREASURY_SECTION)!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };

    try {
      // Trigger pillars_treasury directly via the scene's internal group trigger (ramp_corridors not needed for Door 2 test).
      void (scene as unknown as { triggerGroupById: (id: string, z: number | null) => Promise<void> }).triggerGroupById(
        TREASURY_SECTION,
        -18,
      );

      for (let n = 1; n <= 4; n++) {
        await waitFor(() => waits.length === n);
        if (n < 4) nextTry();
      }

      expect(waits).toEqual([1000, 2000, 4000, 8000]);
      expect(status().ready).toBe(false);
      expect(status().failed).toBe(true);
      expect(status().failedTries).toBe(4);

      // Treasury is built hidden with all 27 dead-code fallbacks omitted (Ruling 538rp),
      // leaving only the minimal VFX/host meshes and 0 meshes drawn.
      const treasury = scene.treasuryUnit;
      expect(treasury).toBeTruthy();
      expect(treasury!.group.visible).toBe(false);
      const meshes = count(treasury!.group);
      expect(meshes.total).toBeGreaterThan(0);
      expect(meshes.total).toBeLessThanOrEqual(5);
      expect(meshes.drawn).toBe(0);
      expect(meshes.flaggedDrawn).toBe(0);

      // Door 2: a walker running north from z = -17.4 is held at z >= -18.0 and the hold cue shows.
      const live = liveNumbers(config);
      const TICK_MS = (2 / 60) * 1000;
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = 0;
      sim.state.walker.z = -17.4;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      for (let t = 0; t < 1500; t += TICK_MS) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, [], live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
      }
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(-18.0);
      expect((scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined)?.visible).toBe(true);
    } finally {
      scene.dispose();
      nextTry();
      mock.dispose();
      warn.mockRestore();
    }
  }, 60_000);
});
