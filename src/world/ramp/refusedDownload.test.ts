import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore } from '../../scenes/blockoutCore';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import { buildRampUnit, RAMP_SECTION, type RampBuildOptions, type RampUnitResult } from './index';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Every download is refused; the askings for the made ramp's manifest are counted. */
function refuseEveryDownload(): { manifestAskings: () => number } {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    throw new TypeError(`refused: ${url}`);
  });
  return { manifestAskings: () => asked.filter((u) => u.endsWith('/assets/ramp/manifest.json')).length };
}

/**
 * Builds the ramp as a page does. The unit asks for the made ramp only where there is a `window`; this test run
 * has none, so one stands in while the unit is built (the unit reads it once, as it starts its downloads).
 */
function buildRampAsInAPage(opts: RampBuildOptions = {}): RampUnitResult {
  vi.stubGlobal('window', {});
  try {
    return buildRampUnit(opts);
  } finally {
    vi.unstubAllGlobals();
  }
}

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

describe('Entry Ramp — a refused download of the made ramp (Ruling 538ml item 2, Ruling 538oo item 3)', () => {
  it('with no rule set (capture, the film, tests) it is one try, loud, and no ramp in code stands in its place', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchStub = refuseEveryDownload();
    const unit = buildRampAsInAPage({ seed: 1 });
    try {
      await expect(unit.bakedReady).resolves.toBeNull();
      expect(fetchStub.manifestAskings()).toBe(1);
      // Ruling 538rp (494rz): the ramp in code that stood here is gone. Loud once; only the dust is still drawn.
      expect(error.mock.calls.filter((c) => String(c[0]).startsWith('[ramp.architecture]'))).toHaveLength(1);
      expect(count(unit.group).drawn).toBe(1);
      expect(unit.group.getObjectByName('ramp_dust_motes')?.visible).toBe(true);
    } finally {
      unit.dispose();
      warn.mockRestore();
      error.mockRestore();
    }
  });

  it('in live play it is tried again with waits that lengthen and stays open, until the scene goes away', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const waits: number[] = [];
    const failedTries: number[] = [];
    const sections = new Set<string>();
    let release: (() => void) | null = null;
    let alive = true;
    setSectionLoadRetry({
      sleep: (ms) => {
        waits.push(ms);
        return new Promise<void>((r) => {
          release = r;
        });
      },
      keepGoing: () => alive,
      onFailed: (section, n) => {
        sections.add(section);
        failedTries.push(n);
      },
    });
    const fetchStub = refuseEveryDownload();
    const unit = buildRampAsInAPage({ seed: 1 });
    // `buildRampAsInAPage` cleared every stand-in global; the refusing `fetch` goes back for the tries to come.
    const again = refuseEveryDownload();
    let settled: 'open' | 'done' = 'open';
    void unit.bakedReady.then(() => {
      settled = 'done';
    });
    try {
      for (let n = 1; n <= 8; n++) {
        await vi.waitFor(() => expect(waits.length).toBe(n));
        await tick();
        expect(settled).toBe('open');
        expect(failedTries[n - 1]).toBe(n);
        const r = release as (() => void) | null;
        release = null;
        r?.();
      }
      await vi.waitFor(() => expect(waits.length).toBe(9));
      expect(waits).toEqual([1000, 2000, 4000, 8000, 10000, 10000, 10000, 10000, 10000]);
      expect(settled).toBe('open');
      // The first try asked while the unit was built, the eight after it later: nine askings for the manifest.
      expect(fetchStub.manifestAskings() + again.manifestAskings()).toBe(9);
      // The name the unit gives is the scene's own name for the group the tomb's door waits on.
      expect([...sections]).toEqual([RAMP_SECTION]);
      expect(RAMP_SECTION).toBe('ramp_corridors');

      // The scene going away is the only thing that ends it.
      alive = false;
      (release as (() => void) | null)?.();
      await expect(unit.bakedReady).resolves.toBeNull();
    } finally {
      alive = false;
      (release as (() => void) | null)?.();
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in the live scene: 0 meshes of the ramp drawn, the section not ready, the tomb door hold stops the walker', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    refuseEveryDownload();
    const refusing = globalThis.fetch;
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
        ramp: async () => {
          const mod = await import('./index');
          return {
            buildRampUnit: ((opts) => {
              const unit = buildRampAsInAPage(opts);
              vi.stubGlobal('fetch', refusing);
              return unit;
            }) as typeof mod.buildRampUnit,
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
    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === RAMP_SECTION)!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        if (!status().triggered) scene.ensureUnitsForZ(13);
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };
    try {
      scene.ensureUnitsForZ(13);
      for (let n = 1; n <= 4; n++) {
        await waitFor(() => waits.length === n);
        if (n < 4) nextTry();
      }
      expect(waits).toEqual([1000, 2000, 4000, 8000]);
      expect(status().ready).toBe(false);
      expect(status().failed).toBe(true);
      expect(status().failedTries).toBe(4);

      // The ramp is built and none of it is drawn: the staging in code does not stand in for the made ramp.
      const ramp = scene.rampUnit;
      expect(ramp).toBeTruthy();
      expect(ramp.group.visible).toBe(false);
      const meshes = count(ramp.group);
      // the one mesh the unit still makes in code is its dust (Rulings 538rp, 538rz); it is not drawn either
      expect(meshes.total).toBe(1);
      expect(meshes.drawn).toBe(0);
      expect(meshes.flaggedDrawn).toBe(0);

      // The tomb's door: a walker running at it from 0.6 m is held at z 12, and the hold cue shows.
      const live = liveNumbers(config);
      const TICK_MS = (2 / 60) * 1000;
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = 0;
      sim.state.walker.z = 12.6;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      for (let t = 0; t < 1500; t += TICK_MS) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, [], live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
      }
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(12.0);
      expect((scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined)?.visible).toBe(true);
    } finally {
      scene.dispose();
      nextTry();
      warn.mockRestore();
    }
  }, 60_000);
});
