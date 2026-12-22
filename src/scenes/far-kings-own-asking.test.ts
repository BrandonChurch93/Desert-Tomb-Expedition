import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BlockoutSceneCore } from './blockoutCore';
import {
  forgetRefusedMadeFiles,
  noteMadeFileAnswered,
  noteMadeFileRefused,
  openMadeFileAsking,
} from '../core/sectionLoadRetry';

const TICK_MS = (2 / 60) * 1000;
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const never = new Promise<void>(() => {});

type Internal = {
  deferredGroups: Map<string, { status: { ready: boolean; triggered: boolean } }>;
  triggerGroupById: (id: string, z: number | null) => Promise<void>;
};

/** A live scene as `src/core/engine.ts` makes it: a section is built hidden and shown once it is prepared. */
function liveScene(): BlockoutSceneCore {
  return new BlockoutSceneCore(1, 'rough', true, async () => {}, undefined, undefined, {
    maxRetries: 0,
    baseDelayMs: 0,
    sleep: async () => {},
  });
}

const group = (scene: BlockoutSceneCore, id: string) => scene.getDeferredLoadStatus().find((g) => g.id === id)!;

async function waitFor(scene: BlockoutSceneCore, z: number, check: () => boolean): Promise<void> {
  for (let i = 0; i < 12000 && !check(); i++) {
    scene.ensureUnitsForZ(z);
    await pause(5);
  }
  expect(check()).toBe(true);
}

describe('Ruling 538qd item 2 — the far kings are asked for on their own, not behind the burial chamber', () => {
  describe('the walk-order asking after the first frame', () => {
    let hadWindow = false;
    let prevWindow: unknown;

    beforeEach(() => {
      vi.useFakeTimers();
      hadWindow = 'window' in globalThis;
      prevWindow = (globalThis as { window?: unknown }).window;
      if (typeof prevWindow === 'undefined') (globalThis as { window?: unknown }).window = globalThis;
    });

    afterEach(() => {
      vi.useRealTimers();
      if (hadWindow) (globalThis as { window?: unknown }).window = prevWindow;
      else delete (globalThis as { window?: unknown }).window;
    });

    for (const stuck of ['burial', 'gallery_scorpion'] as const) {
      it(`asks for gallery_kings_far while "${stuck}" is refused or late and never ends`, async () => {
        const scene = new BlockoutSceneCore(1, 'rough', true);
        const asked: string[] = [];
        const internal = scene as unknown as Internal;
        const spy = vi.spyOn(internal, 'triggerGroupById').mockImplementation((id: string) => {
          asked.push(id);
          return id === stuck ? never : Promise.resolve();
        });
        try {
          scene.startPrefetchChain();
          await vi.advanceTimersByTimeAsync(20_000);
          expect(asked).toContain(stuck);
          expect(asked).toContain('gallery_kings_far');
          // In the walk's order: the far kings stand before Door 4, so they are asked once the near kings are.
          expect(asked.indexOf('gallery_kings_far')).toBeGreaterThan(asked.indexOf('gallery_kings_near'));
        } finally {
          scene.dispose();
          spy.mockRestore();
        }
      });
    }

    it('does not ask for gallery_kings_far before the near kings have come (the pipe stays with Doors 1 to 4)', async () => {
      const scene = new BlockoutSceneCore(1, 'rough', true);
      const asked: string[] = [];
      const internal = scene as unknown as Internal;
      const spy = vi.spyOn(internal, 'triggerGroupById').mockImplementation((id: string) => {
        asked.push(id);
        return id === 'gallery_kings_near' ? never : Promise.resolve();
      });
      try {
        scene.startPrefetchChain();
        await vi.advanceTimersByTimeAsync(20_000);
        expect(asked).toContain('gallery_kings_near');
        expect(asked).not.toContain('gallery_kings_far');
      } finally {
        scene.dispose();
        spy.mockRestore();
      }
    });
  });

  it('the walker in the Pillars Hall or further sets the far kings going once the near kings are ready, with the burial chamber and the escape not ready', () => {
    const scene = new BlockoutSceneCore(1, 'rough', true);
    try {
      const internal = scene as unknown as Internal;
      const asked: string[] = [];
      internal.triggerGroupById = (id: string) => {
        asked.push(id);
        return Promise.resolve();
      };
      for (const id of ['ramp_corridors', 'pillars_treasury', 'bridge_keyroom', 'gallery_hall']) {
        internal.deferredGroups.get(id)!.status.ready = true;
      }
      // The near kings are not in yet: the far kings wait their turn.
      scene.ensureUnitsForZ(-51);
      expect(asked).not.toContain('gallery_kings_far');

      internal.deferredGroups.get('gallery_kings_near')!.status.ready = true;
      // Before the Pillars Hall the far kings are not asked for.
      asked.length = 0;
      scene.ensureUnitsForZ(-17.9);
      expect(asked).not.toContain('gallery_kings_far');

      asked.length = 0;
      scene.ensureUnitsForZ(-51);
      expect(internal.deferredGroups.get('burial')!.status.ready).toBe(false);
      expect(internal.deferredGroups.get('escape')!.status.ready).toBe(false);
      expect(asked).toContain('gallery_kings_far');
    } finally {
      scene.dispose();
    }
  });

  describe('with a made file of the burial chamber refused, in live play', () => {
    afterEach(() => {
      forgetRefusedMadeFiles();
    });

    it('the far kings are asked for all the same, Doors 4 and 5 stay shut, and both open once the file has come', async () => {
      const scene = liveScene();
      try {
        await waitFor(scene, -51, () => group(scene, 'gallery_kings_near').ready && group(scene, 'gallery_hall').ready);
        expect(group(scene, 'gallery_kings_far').triggered).toBe(false);

        // One read of a burial made file is refused and is being asked again (`askMadeFilesAgain` in the page).
        const asking = openMadeFileAsking();
        noteMadeFileRefused(asking, '/assets/burial/chamber/manifest.json', 1);
        for (let i = 0; i < 400 && !group(scene, 'gallery_kings_far').triggered; i++) {
          scene.ensureUnitsForZ(-51);
          await pause(5);
        }
        await pause(250);

        expect(group(scene, 'gallery_kings_far').triggered).toBe(true);
        expect(group(scene, 'burial').ready).toBe(false);
        expect(group(scene, 'gallery_kings_far').ready).toBe(false);
        // Door 4 (z -69.6) and Door 5 (z -103.5): a step through is put back at the door.
        expect(scene.clampWalkerZForDoorHolds(-69.3, -69.9, TICK_MS)).toBe(-69.6);
        expect(scene.clampWalkerZForDoorHolds(-103.2, -103.9, TICK_MS)).toBe(-103.5);

        // The file has come.
        noteMadeFileAnswered(asking);
        await waitFor(
          scene,
          -51,
          () =>
            group(scene, 'gallery_kings_far').ready && group(scene, 'burial').ready && group(scene, 'gallery_scorpion').ready,
        );
        expect(scene.clampWalkerZForDoorHolds(-69.3, -69.9, TICK_MS)).toBe(-69.9);
        expect(scene.clampWalkerZForDoorHolds(-103.2, -103.9, TICK_MS)).toBe(-103.9);
      } finally {
        scene.dispose();
      }
    }, 240_000);
  });
});
