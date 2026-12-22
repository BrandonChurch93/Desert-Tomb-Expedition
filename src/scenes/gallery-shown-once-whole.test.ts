import type * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BlockoutSceneCore } from './blockoutCore';

const TICK_MS = (2 / 60) * 1000;
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

type Internal = {
  triggerGroupById: (id: string, z: number | null) => Promise<void>;
};

const group = (scene: BlockoutSceneCore, id: string) => scene.getDeferredLoadStatus().find((g) => g.id === id)!;

async function waitFor(scene: BlockoutSceneCore, z: number, check: () => boolean): Promise<void> {
  for (let i = 0; i < 12000 && !check(); i++) {
    scene.ensureUnitsForZ(z);
    await pause(5);
  }
  expect(check()).toBe(true);
}

describe('Ruling 538qd item 2 — the gallery is not drawn while its far kings stand in their light form', () => {
  it('stays hidden with the hall and the near kings ready, behind a shut Door 4, and is shown once the far kings are on', async () => {
    // What the engine is asked to prepare (shaders and pictures, before a section is shown), in order.
    const prepared: THREE.Object3D[] = [];
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      async (obj) => {
        prepared.push(obj);
      },
      undefined,
      undefined,
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    try {
      // The far kings' files are late: their asking is kept back until `late` is lifted.
      const internal = scene as unknown as Internal;
      const ask = internal.triggerGroupById.bind(scene);
      let late = true;
      let askedWhileLate = 0;
      internal.triggerGroupById = (id, z) => {
        if (id === 'gallery_kings_far' && late) {
          askedWhileLate += 1;
          return Promise.resolve();
        }
        return ask(id, z);
      };

      await waitFor(scene, -51, () => group(scene, 'gallery_hall').ready && group(scene, 'gallery_kings_near').ready);
      await waitFor(scene, -51, () => askedWhileLate > 0);
      await pause(250);
      expect(scene.galleryUnit).toBeTruthy();
      expect(group(scene, 'gallery_kings_far').ready).toBe(false);
      // Nothing of the gallery is drawn, so no light king is; the door before it is shut.
      expect(scene.galleryUnit!.group.visible).toBe(false);
      expect(scene.clampWalkerZForDoorHolds(-69.3, -69.9, TICK_MS)).toBe(-69.6);

      late = false;
      // Door 4 waits for the scorpion too (Ruling 538py).
      await waitFor(scene, -51, () => group(scene, 'gallery_kings_far').ready && group(scene, 'gallery_scorpion').ready);
      expect(scene.galleryUnit!.group.visible).toBe(true);
      expect(scene.clampWalkerZForDoorHolds(-69.3, -69.9, TICK_MS)).toBe(-69.9);
      // The hall is prepared once, not once more when the far kings come: a second preparing made the hall
      // ready later and showed nothing new.
      expect(prepared.filter((obj) => obj === scene.galleryUnit!.group)).toHaveLength(1);
    } finally {
      scene.dispose();
    }
  }, 240_000);
});
