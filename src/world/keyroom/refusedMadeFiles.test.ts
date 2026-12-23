// A refused download of the Key Room's own made files (Ruling 538ml item 2, Ruling 538ou item 2).
// In live play nothing made in code may be drawn in a refused file's place and the walker may not get past: the
// unit's `blenderReady` (what the scene waits for before it shows the room and lets the door go) must stay open
// while any made file of the room is refused, and every refused file must be asked again.
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { loadSection, sectionRetryWaitMs, setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore, DOOR_HOLD_SPECS } from '../../scenes/blockoutCore';
import { createInitialMechanismState } from '../../scenes/mechanisms';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { WalkSimulation } from '../../walk/simulation';
import { BK_SECTION } from '../bridge_keyroom/loader';
import { createExitSlab } from './exitSlab';
import { buildKeyroomUnit } from './index';
import { KEYROOM_SECTION, readMadeFile } from './madeFiles';

// The shared model of Blade Bridge and Key Room is taken as read (its own refusal is tested in
// ../bridge_keyroom/refusedDownload.test.ts): what is under test here is the Key Room's own files, read after it.
vi.mock('../bridge_keyroom/loader', async (importOriginal) => {
  const real = await importOriginal<typeof import('../bridge_keyroom/loader')>();
  const three = await import('three');
  return {
    ...real,
    loadBridgeKeyroom: () =>
      Promise.resolve({ keyroom: new three.Group(), material: () => new three.MeshBasicMaterial() }),
    applyKeyroomBlender: () => ({ hidden: [], swapped: [], added: [], undo: () => {} }),
  };
});

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** A rule as the scene sets it in live play, with waits the test lets go by hand. */
function liveRule() {
  const waits: number[] = [];
  const sections = new Set<string>();
  const sectionTries = new Map<string, number>();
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
      sectionTries.set(section, (sectionTries.get(section) ?? 0) + 1);
    },
  });
  /**
   * Runs until `ready()` holds (when given) and no new wait has begun across idle ticks:
   * every read that was going to fail has failed, even under full-suite scheduling load.
   */
  const quiet = async (ready: () => boolean = () => true): Promise<void> => {
    const deadline = Date.now() + 10_000;
    let seen = -1;
    while (seen !== waits.length || (!ready() && Date.now() < deadline)) {
      seen = waits.length;
      for (let i = 0; i < 8; i++) await tick();
    }
  };
  const letGo = (): void => {
    for (const r of sleepers.splice(0)) r();
  };
  return { waits, sections, sectionTries, state, quiet, letGo, waiting: () => sleepers.length };
}

describe('readMadeFile — one made file of the Key Room under the section rule', () => {
  it('is filed under the section the Key Room is downloaded with', () => {
    expect(KEYROOM_SECTION).toBe(BK_SECTION);
  });

  it('with no rule set (capture, the film, tests) it is one try: the value or the failure, as before', async () => {
    let tries = 0;
    await expect(readMadeFile(async () => (tries += 1), { wanted: () => true })).resolves.toBe(1);
    await expect(
      readMadeFile(async () => {
        tries += 1;
        throw new Error('refused');
      }, { wanted: () => true }),
    ).rejects.toThrow('refused');
    expect(tries).toBe(2);
    // With no page every made-file read answers null, and that is not a failure.
    await expect(
      readMadeFile(async () => null, { wanted: () => true, nullIsRefused: true, inPage: () => false }),
    ).resolves.toBeNull();
    await expect(
      readMadeFile(async () => null, { wanted: () => true, nullIsRefused: true, inPage: () => true }),
    ).rejects.toBeDefined();
  });

  it('in live play a refused file is asked again with waits that lengthen, stays open, and is taken when it comes', async () => {
    const rule = liveRule();
    let tries = 0;
    let settled: 'open' | 'read' | 'failed' = 'open';
    const p = readMadeFile(
      async () => {
        tries += 1;
        if (tries <= 7) throw new Error(`refused #${tries}`);
        return 'the made file';
      },
      { wanted: () => true },
    );
    p.then(
      () => (settled = 'read'),
      () => (settled = 'failed'),
    );
    for (let n = 1; n <= 7; n++) {
      await rule.quiet();
      expect(rule.waits.length).toBe(n);
      expect(settled).toBe('open');
      rule.letGo();
    }
    await expect(p).resolves.toBe('the made file');
    expect(rule.waits).toEqual([1, 2, 3, 4, 5, 6, 7].map(sectionRetryWaitMs));
    expect(rule.waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000]);
    expect([...rule.sections]).toEqual([BK_SECTION]);
  });

  it('in live play an answer of null counts as refused where the reader says so, and is asked again', async () => {
    const rule = liveRule();
    let tries = 0;
    const p = readMadeFile(async () => ((tries += 1) < 3 ? null : 'maps'), {
      wanted: () => true,
      nullIsRefused: true,
      inPage: () => true,
    });
    await rule.quiet();
    rule.letGo();
    await rule.quiet();
    rule.letGo();
    await expect(p).resolves.toBe('maps');
    expect(tries).toBe(3);
  });

  it('stops asking once the unit that asked is gone, and answers null', async () => {
    const rule = liveRule();
    let wanted = true;
    let tries = 0;
    const p = readMadeFile(
      async () => {
        tries += 1;
        throw new Error('refused');
      },
      { wanted: () => wanted },
    );
    await rule.quiet();
    expect(tries).toBe(1);
    wanted = false;
    rule.letGo();
    await expect(p).resolves.toBeNull();
    expect(tries).toBe(1);
    await rule.quiet();
    expect(rule.waiting()).toBe(0);
  });
});

/**
 * A page that refuses downloads. The unit reads its made files only where there is a `window` and a `document`;
 * this test run has neither, so two stand in. Models are asked through `fetch`, maps through the image loader;
 * both are counted by file name. `give` names the files that are let through (maps only: a model cannot be read
 * with no page).
 */
function refusingPage() {
  const asked = new Map<string, number>();
  const give = { maps: (_name: string): boolean => false };
  const count = (url: string): string => {
    const name = url.split('?')[0].split('/').slice(-2).join('/');
    asked.set(name, (asked.get(name) ?? 0) + 1);
    return name;
  };
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', {});
  vi.stubGlobal(
    'Request',
    class {
      readonly url: string;
      constructor(url: string) {
        this.url = url;
      }
    },
  );
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    count(url);
    throw new TypeError(`refused: ${url}`);
  });
  vi.spyOn(THREE.ImageLoader.prototype, 'load').mockImplementation(function (
    url: string,
    onLoad?: (image: HTMLImageElement) => void,
    _onProgress?: unknown,
    onError?: (err: unknown) => void,
  ) {
    const name = count(url);
    const image = { width: 4, height: 4 } as unknown as HTMLImageElement;
    if (give.maps(name)) onLoad?.(image);
    else onError?.(new Error(`refused: ${url}`));
    return image;
  });
  return { asked, give, times: (name: string) => asked.get(name) ?? 0 };
}

/** The six wall maps the room's texture atlas reads first (./textures.ts). */
const ATLAS_MAPS = [
  'keyroom/shell_ashlar_albedo.webp',
  'keyroom/shell_ashlar_normal.webp',
  'keyroom/frame_stone_albedo.webp',
  'keyroom/frame_stone_normal.webp',
  'keyroom/monolith_stone_albedo.webp',
  'keyroom/monolith_stone_normal.webp',
];
/** Every made file in the Key Room's folder. */
const KEYROOM_FILES = readdirSync(resolve(process.cwd(), 'public/assets/keyroom')).map((f) => `keyroom/${f}`);

describe('Key Room — its own made files refused (Ruling 538ou item 2)', () => {
  it('holds a folder of made files to test against', () => {
    expect(KEYROOM_FILES.length).toBeGreaterThanOrEqual(46);
    for (const m of ATLAS_MAPS) expect(KEYROOM_FILES).toContain(m);
  });

  it('with no rule set it is one try for each file and the unit comes ready on its fallback, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = refusingPage();
    const unit = buildKeyroomUnit({ seed: 1 });
    try {
      await expect(unit.blenderReady).resolves.toBeDefined();
      for (const f of KEYROOM_FILES) expect(page.times(f), f).toBeLessThanOrEqual(1);
      const asked = KEYROOM_FILES.filter((f) => page.times(f) === 1);
      expect(asked.length).toBeGreaterThanOrEqual(30);
      expect(warn.mock.calls.filter((c) => String(c[0]).includes('keeping fallback')).length).toBeGreaterThanOrEqual(12);
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play the unit stays not ready while any made file is refused, and every refused file is asked again', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = refusingPage();
    const rule = liveRule();
    const unit = buildKeyroomUnit({ seed: 1 });
    let settled: 'open' | 'ready' | 'failed' = 'open';
    unit.blenderReady.then(
      () => (settled = 'ready'),
      () => (settled = 'failed'),
    );
    try {
      // First the wall maps and the small scorpions are asked; all are refused.
      await rule.quiet();
      expect(settled).toBe('open');
      for (const m of ATLAS_MAPS) expect(page.times(m), m).toBe(1);
      expect(page.times('treasury/small_scorpion.glb')).toBe(1);
      expect(page.times('keyroom/pedestal.glb')).toBe(0);
      expect(new Set(rule.waits)).toEqual(new Set([1000]));

      // Asked again after the wait; still refused; still open.
      const firstWave = rule.waiting();
      rule.letGo();
      await rule.quiet(() => rule.waiting() >= firstWave);
      expect(settled).toBe('open');
      for (const m of ATLAS_MAPS) expect(page.times(m), m).toBe(2);
      expect(page.times('treasury/small_scorpion.glb')).toBe(2);
      expect(Math.max(...rule.waits)).toBe(2000);

      // The wall maps come. Now the room's other made files are asked; all are refused; still open.
      page.give.maps = (name) => ATLAS_MAPS.includes(name);
      rule.letGo();
      await rule.quiet(
        () =>
          KEYROOM_FILES.filter((f) => f.endsWith('.glb') && !f.startsWith('keyroom/exit_slab') && page.times(f) >= 1)
            .length >= 15 && page.times('falling_sand/curtain_rgba.png') >= 1,
      );
      expect(settled).toBe('open');
      for (const m of ATLAS_MAPS) expect(page.times(m), m).toBe(3);
      // (The exit slab is put in by the mechanisms, not by this unit: it has its own test below.)
      const once = KEYROOM_FILES.filter((f) => !ATLAS_MAPS.includes(f) && !f.startsWith('keyroom/exit_slab'))
        .map((f) => [f, page.times(f)] as const);
      const models = once.filter(([f]) => f.endsWith('.glb'));
      expect(models.length).toBeGreaterThanOrEqual(15);
      for (const [f, n] of models) expect(n, f).toBeGreaterThanOrEqual(1);
      expect(page.times('falling_sand/curtain_rgba.png')).toBeGreaterThanOrEqual(1);

      // And again after the next wait: every model of the folder has been asked once more.
      const before = new Map(page.asked);
      const secondWave = rule.waiting();
      rule.letGo();
      await rule.quiet(() => rule.waiting() >= secondWave);
      expect(settled).toBe('open');
      for (const [f] of models) expect(page.times(f), f).toBe((before.get(f) ?? 0) + 1);
      for (const m of ATLAS_MAPS) expect(page.times(m), m).toBe(3);
      // Assert 'bridge_keyroom' is among the groups registered by the room's downloads, and every
      // group the head registers is asked for again without fixing a closed list of group names.
      expect(rule.sections.has(BK_SECTION)).toBe(true);
      for (const section of rule.sections) {
        expect(rule.sectionTries.get(section), section).toBeGreaterThanOrEqual(2);
      }

      // Only the scene going away ends it.
      rule.state.alive = false;
      rule.letGo();
      await vi.waitFor(() => expect(settled).not.toBe('open'));
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('at Door 3, bridge_keyroom is among the required groups and every registered group holds the room hidden, the door shut and solid, and asks again', async () => {
    const door3 = DOOR_HOLD_SPECS.find((s) => s.id === 'door3_bridge_keyroom');
    expect(door3).toBeDefined();
    expect(door3!.requiredGroups).toContain(BK_SECTION);

    const live = liveNumbers(config);
    const tickMs = (2 / 60) * 1000;
    const walkerAt = (z: number): WalkSimulation => {
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = 0;
      sim.state.walker.y = -3.4;
      sim.state.walker.z = z;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      return sim;
    };
    const pushTowardDoor = (scene: BlockoutSceneCore, sim: WalkSimulation, ms: number): void => {
      for (let t = 0; t < ms; t += tickMs) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, tickMs);
      }
    };
    const keyroomDrawnMeshes = (scene: BlockoutSceneCore): number => {
      let drawn = 0;
      scene.keyroomUnit?.group.traverse((obj) => {
        const o = obj as THREE.Mesh;
        if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
        for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
          if (!p.visible) return;
        }
        drawn += 1;
      });
      return drawn;
    };

    for (const groupId of door3!.requiredGroups) {
      let refused = true;
      let tries = 0;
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
        async () => {},
        undefined,
        {
          keyroom: async () => {
            const mod = await import('./index');
            return {
              buildKeyroomUnit: ((opts) => {
                const unit = mod.buildKeyroomUnit(opts);
                const pending =
                  groupId === BK_SECTION
                    ? readMadeFile(
                        async () => {
                          tries += 1;
                          if (refused) throw new Error(`refused made file for ${groupId}`);
                          return unit;
                        },
                        { wanted: () => !unit.group.userData.disposed },
                      )
                    : loadSection(groupId, async () => {
                        tries += 1;
                        if (refused) throw new Error(`refused section ${groupId}`);
                        return unit;
                      });
                Object.defineProperty(unit, 'blenderReady', { value: pending });
                return unit;
              }) as typeof mod.buildKeyroomUnit,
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
      const status = () => scene.getDeferredLoadStatus().find((g) => g.id === groupId)!;
      const waitFor = async (check: () => boolean): Promise<void> => {
        for (let i = 0; i < 4000 && !check(); i++) {
          if (!status().triggered) scene.ensureUnitsForZ(-52.8);
          await new Promise((r) => setTimeout(r, 5));
        }
        expect(check()).toBe(true);
      };

      try {
        const mech = createInitialMechanismState(1);
        mech.pillarsFarDoorOpenProgress = 1;
        scene.ensureUnitsForZ(-52.8);

        for (let n = 1; n <= 3; n++) {
          await waitFor(() => waits.length === n);
          if (n < 3) nextTry();
        }
        scene.syncFromMechanisms(mech);

        // Asked for again with lengthening waits while not ready.
        expect(status().ready).toBe(false);
        expect(status().failed).toBe(true);
        expect(status().failedTries).toBe(3);
        expect(tries).toBe(3);
        expect(waits).toEqual([1000, 2000, 4000]);

        // Room stays hidden: 0 Key Room meshes drawn.
        expect(scene.keyroomUnit).not.toBeNull();
        expect(scene.keyroomUnit!.group.visible).toBe(false);
        expect(keyroomDrawnMeshes(scene)).toBe(0);

        // Door stays shut and solid even though the mirrors opened it.
        const farLeaves = scene.colliders.filter((c) => c.areaId === '4' && /^Far door leaf/i.test(c.name));
        expect(farLeaves.length).toBeGreaterThanOrEqual(2);
        for (const leaf of farLeaves) expect(leaf.active).toBe(true);
        const atDoor = walkerAt(-52.2);
        pushTowardDoor(scene, atDoor, 1500);
        expect(atDoor.state.walker.z).toBeGreaterThan(-53.0);
        expect(scene.clampWalkerZForDoorHolds(door3!.gateZ + 0.1, door3!.gateZ - 0.3, tickMs)).toBe(door3!.gateZ);
        const cue = scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined;
        expect(cue?.visible).toBe(true);

        // Once the refused file arrives, the group becomes ready, the room is shown, and the door lets the walker through.
        refused = false;
        nextTry();
        await waitFor(() => status().ready === true);
        expect(status().failed).toBe(false);
        expect(tries).toBe(4);
        expect(scene.keyroomUnit!.group.visible).toBe(true);
        scene.syncFromMechanisms(mech);
        const through = walkerAt(-52.2);
        pushTowardDoor(scene, through, 2500);
        expect(through.state.walker.z).toBeLessThan(-53.5);
      } finally {
        nextTry();
        scene.dispose();
      }
    }
  }, 60_000);
});

describe('Key Room exit slab — its made model and maps refused (Ruling 538ou item 2)', () => {
  const SLAB_FILES = [
    'keyroom/exit_slab.glb',
    'keyroom/exit_slab_albedo.webp',
    'keyroom/exit_slab_normal.webp',
    'keyroom/exit_slab_roughness.webp',
  ];

  it('in live play the slab stays hidden and not ready, and its files are asked again; with no rule it falls back', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const page = refusingPage();
    const rule = liveRule();
    const slab = createExitSlab(1.8, 3.0, 0.3);
    let settled: 'open' | 'ready' | 'failed' = 'open';
    slab.ready.then(
      () => (settled = 'ready'),
      () => (settled = 'failed'),
    );
    try {
      for (let n = 1; n <= 3; n++) {
        await rule.quiet();
        expect(settled).toBe('open');
        expect(slab.mesh.visible).toBe(false);
        for (const f of SLAB_FILES) expect(page.times(f), f).toBe(n);
        rule.letGo();
      }
      await rule.quiet();
      expect(rule.waits.slice(0, 4)).toEqual([1000, 2000, 4000, 8000]);
      expect(settled).toBe('open');
      expect(slab.mesh.visible).toBe(false);

      // The scene goes away: only then does the read end, and the slab made in code is the fallback.
      rule.state.alive = false;
      rule.letGo();
      await vi.waitFor(() => expect(settled).toBe('ready'), { timeout: 20000 });
      expect(slab.mesh.userData.blenderMade).not.toBe(true);
    } finally {
      slab.dispose();
    }

    // No rule set (capture, the film, tests): one try, then the slab made in code, shown, as before.
    setSectionLoadRetry(null);
    const before = SLAB_FILES.map((f) => page.times(f));
    const plain = createExitSlab(1.8, 3.0, 0.3);
    try {
      await plain.ready;
      expect(plain.mesh.visible).toBe(true);
      expect(plain.mesh.userData.blenderMade).not.toBe(true);
      expect(SLAB_FILES.map((f) => page.times(f))).toEqual(before.map((n) => n + 1));
    } finally {
      plain.dispose();
      warn.mockRestore();
    }
  }, 60000);
});
