import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import config from '../../../config/showcase.json';
import { setSectionLoadRetry } from '../../core/sectionLoadRetry';
import { BlockoutSceneCore } from '../../scenes/blockoutCore';
import { WalkSimulation } from '../../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../../walk/live-step';
import {
  buildBurialUnit,
  BURIAL_SECTION,
  type BurialBuildOptions,
  type BurialUnitResult,
} from './index';

afterEach(() => {
  setSectionLoadRetry(null);
  vi.unstubAllGlobals();
});

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

/** Every download is refused; askings for the made burial chamber manifest are counted. */
function refuseEveryDownload(): { manifestAskings: () => number; burialAskings: () => number } {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = typeof input === 'string' ? input : ((input as { url?: string }).url ?? String(input));
    asked.push(url);
    throw new TypeError(`refused: ${url}`);
  });
  return {
    manifestAskings: () => asked.filter((u) => u.endsWith('/assets/burial/chamber/manifest.json')).length,
    burialAskings: () => asked.filter((u) => u.includes('/assets/burial/')).length,
  };
}

/**
 * Builds the burial unit as a browser page does. The unit asks for made assets only where `window` is defined;
 * Node tests have no `window`, so one stands in while `buildBurialUnit` kicks off its downloads.
 */
function buildBurialAsInAPage(opts: BurialBuildOptions = {}): BurialUnitResult {
  vi.stubGlobal('window', {});
  try {
    return buildBurialUnit(opts);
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

describe('Burial Chamber — a refused download of made burial files (Ruling 538ou item 2, Ruling 538pa)', () => {
  it('with no rule set (capture, the film, tests) it is one try and the staging in code stands, as before', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchStub = refuseEveryDownload();
    const unit = buildBurialAsInAPage({ seed: 1 });
    try {
      await expect(unit.chamberReady).resolves.toBeNull();
      await expect(unit.maskReady).resolves.toBeNull();
      await expect(unit.mummyReady).resolves.toBeNull();
      await expect(unit.scarabsReady).resolves.toBeNull();
      expect(fetchStub.manifestAskings()).toBe(1);
      expect(count(unit.group).drawn).toBeGreaterThan(10);
    } finally {
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in live play refused burial downloads retry with lengthening waits and stay open until the scene goes away', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const roundWaits: number[] = [];
    const sections = new Set<string>();
    const pending: Array<() => void> = [];
    const maxFailedTry = { n: 0 };
    let alive = true;
    setSectionLoadRetry({
      sleep: (ms) =>
        new Promise<void>((r) => {
          pending.push(r);
          if (pending.length === 1) roundWaits.push(ms);
        }),
      keepGoing: () => alive,
      onFailed: (section, n) => {
        sections.add(section);
        if (n > maxFailedTry.n) maxFailedTry.n = n;
      },
    });
    const fetchStub = refuseEveryDownload();
    const unit = buildBurialAsInAPage({ seed: 1 });
    const again = refuseEveryDownload();
    let chamberSettled: 'open' | 'done' = 'open';
    let maskSettled: 'open' | 'done' = 'open';
    let mummySettled: 'open' | 'done' = 'open';
    void unit.chamberReady.then(() => {
      chamberSettled = 'done';
    });
    void unit.maskReady.then(() => {
      maskSettled = 'done';
    });
    void unit.mummyReady.then(() => {
      mummySettled = 'done';
    });

    const releaseAll = (): void => {
      const batch = pending.splice(0);
      for (const r of batch) r();
    };

    try {
      for (let n = 1; n <= 8; n++) {
        await vi.waitFor(() => expect(maxFailedTry.n).toBe(n));
        await tick();
        expect(chamberSettled).toBe('open');
        expect(maskSettled).toBe('open');
        expect(mummySettled).toBe('open');
        releaseAll();
      }
      await vi.waitFor(() => expect(maxFailedTry.n).toBe(9));
      expect(roundWaits).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000]);
      expect(chamberSettled).toBe('open');
      expect(maskSettled).toBe('open');
      expect(mummySettled).toBe('open');
      // The first try asked while the unit was built, the eight after it later: nine askings for the manifest.
      expect(fetchStub.manifestAskings() + again.manifestAskings()).toBe(9);
      expect([...sections]).toEqual([BURIAL_SECTION]);

      // The scene going away is the only thing that ends it.
      alive = false;
      releaseAll();
      await expect(unit.chamberReady).resolves.toBeNull();
      await expect(unit.maskReady).resolves.toBeNull();
      await expect(unit.mummyReady).resolves.toBeNull();
    } finally {
      alive = false;
      releaseAll();
      unit.dispose();
      warn.mockRestore();
    }
  });

  it('in the live scene: 0 meshes of burial drawn, section not ready, and Door 5 holds the walker at z >= -103.5', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    refuseEveryDownload();
    const refusing = globalThis.fetch;
    const roundWaits: number[] = [];
    const pending: Array<() => void> = [];
    const releaseAll = (): void => {
      const batch = pending.splice(0);
      for (const r of batch) r();
    };
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      async () => {},
      undefined,
      {
        burial: async () => {
          const mod = await import('./index');
          return {
            buildBurialUnit: ((opts) => {
              const unit = buildBurialAsInAPage(opts);
              vi.stubGlobal('fetch', refusing);
              return unit;
            }) as typeof mod.buildBurialUnit,
          };
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    scene.sectionRetrySleep = (ms) =>
      new Promise<void>((r) => {
        if (pending.length === 0) roundWaits.push(ms);
        pending.push(r);
      });

    // Mark gallery_scorpion ready so Door 5's hold depends solely on `burial`.
    const groups = (scene as unknown as { deferredGroups: Map<string, { status: { ready: boolean } }> }).deferredGroups;
    const scorpionEntry = groups.get('gallery_scorpion');
    if (scorpionEntry) scorpionEntry.status.ready = true;

    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === BURIAL_SECTION)!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };
    try {
      // Trigger the burial group directly (as happens once earlier rooms are ready at z <= -50).
      void (scene as unknown as { triggerGroupById: (id: string, z: number) => Promise<void> }).triggerGroupById(
        BURIAL_SECTION,
        -102.9,
      );
      for (let n = 1; n <= 4; n++) {
        await waitFor(() => (status().failedTries ?? 0) >= n && pending.length > 0);
        if (n < 4) releaseAll();
      }
      expect(roundWaits.slice(0, 4)).toEqual([1000, 2000, 4000, 8000]);
      expect(status().ready).toBe(false);
      expect(status().failed).toBe(true);
      expect(status().failedTries).toBeGreaterThanOrEqual(4);

      // Burial is built and none of it is drawn: no code-made staging stands in for the made burial files.
      const burial = scene.burialUnit;
      expect(burial).toBeTruthy();
      expect(burial.group.visible).toBe(false);
      const meshes = count(burial.group);
      expect(meshes.total).toBeGreaterThan(10);
      expect(meshes.drawn).toBe(0);
      expect(meshes.flaggedDrawn).toBe(0);

      // Door 5 (Burial Chamber Seal, gateZ = -103.5): a walker running from -102.9 is held at z >= -103.5 with hold cue.
      const live = liveNumbers(config);
      const TICK_MS = (2 / 60) * 1000;
      const sim = new WalkSimulation(config.seed, config.clock.tickHz);
      sim.state.walker.x = 0;
      sim.state.walker.z = -102.9;
      sim.state.walker.yaw = 0;
      sim.state.walker.pitch = 0;
      for (let t = 0; t < 1500; t += TICK_MS) {
        const prevZ = sim.state.walker.z;
        stepLiveTicks(sim, [], live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
      }
      expect(sim.state.walker.z).toBeGreaterThanOrEqual(-103.5);
      expect((scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined)?.visible).toBe(true);
    } finally {
      scene.dispose();
      releaseAll();
      warn.mockRestore();
    }
  }, 60_000);
});
