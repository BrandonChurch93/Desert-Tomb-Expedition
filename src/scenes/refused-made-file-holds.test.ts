import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { BlockoutSceneCore } from './blockoutCore';
import {
  forgetRefusedMadeFiles,
  noteMadeFileAnswered,
  noteMadeFileRefused,
  openMadeFileAsking,
  sectionLoadRetry,
} from '../core/sectionLoadRetry';

const TICK_MS = (2 / 60) * 1000;
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** A live scene as `src/core/engine.ts` makes it: a section is built hidden and shown once it is prepared. */
function liveScene(prepared: THREE.Object3D[]): BlockoutSceneCore {
  return new BlockoutSceneCore(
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
}

const group = (scene: BlockoutSceneCore, id: string) => scene.getDeferredLoadStatus().find((g) => g.id === id)!;

/** Asks for the sections up to `z` until `check` holds; the sections load in walk order, one after the other. */
async function waitFor(scene: BlockoutSceneCore, z: number, check: () => boolean): Promise<void> {
  for (let i = 0; i < 6000 && !check(); i++) {
    scene.ensureUnitsForZ(z);
    await pause(5);
  }
  expect(check()).toBe(true);
}

describe('Ruling 538pa — while a made file is refused, in live play', () => {
  afterEach(() => {
    forgetRefusedMadeFiles();
  });

  it('the section being loaded is not shown and does not count as ready, its door stays shut, and all of it follows once the file has come', async () => {
    const prepared: THREE.Object3D[] = [];
    const scene = liveScene(prepared);
    // One read of a made file is refused and is being asked again (`askMadeFilesAgain` in the page).
    const asking = openMadeFileAsking();
    noteMadeFileRefused(asking, '/assets/corridors/corridors_kit.glb', 1);
    try {
      // The ramp is built and prepared, which is the last step before it is shown.
      await waitFor(scene, 40, () => !!scene.rampUnit && prepared.includes(scene.rampUnit.group));
      noteMadeFileRefused(asking, '/assets/corridors/corridors_kit.glb', 5);
      // Ruling 538pg: told of a refused read no section waits on, the scene fails no section.
      sectionLoadRetry()!.onFileRefused!('/assets/gallery/air/shaped_haze_veil.glb', 1, 1000, new Error('refused'), false);
      expect(group(scene, 'ramp_corridors').failed).not.toBe(true);
      // The scene is told of each refused try (in the page by `askMadeFilesAgain`): the section counts as failed.
      sectionLoadRetry()!.onFileRefused!('/assets/corridors/corridors_kit.glb', 5, 4000, new Error('refused'), true);
      await pause(250);

      expect(group(scene, 'ramp_corridors').triggered).toBe(true);
      expect(group(scene, 'ramp_corridors').ready).toBe(false);
      expect(group(scene, 'ramp_corridors').failed).toBe(true);
      expect(group(scene, 'ramp_corridors').failedTries).toBe(5);
      // A section nobody has asked for is not marked.
      expect(group(scene, 'burial').failed ?? false).toBe(false);
      expect(scene.rampUnit!.group.visible).toBe(false);
      // Door 1 (z 12.0): a step through is put back at the door.
      expect(scene.clampWalkerZForDoorHolds(12.2, 11.5, TICK_MS)).toBe(12.0);

      // The file has come.
      noteMadeFileAnswered(asking);
      await waitFor(scene, 40, () => group(scene, 'ramp_corridors').ready);
      expect(group(scene, 'ramp_corridors').failed).toBe(false);
      expect(scene.rampUnit!.group.visible).toBe(true);
      expect(scene.clampWalkerZForDoorHolds(12.2, 11.5, TICK_MS)).toBe(11.5);
    } finally {
      scene.dispose();
    }
  }, 120_000);

  it('a section that was ready before stays as it is; the next one holds its own door', async () => {
    const prepared: THREE.Object3D[] = [];
    const scene = liveScene(prepared);
    try {
      await waitFor(scene, 40, () => group(scene, 'ramp_corridors').ready);
      expect(group(scene, 'pillars_treasury').triggered).toBe(false);

      const asking = openMadeFileAsking();
      noteMadeFileRefused(asking, '/assets/pillars_treasury/pillars_treasury.glb', 1);
      await waitFor(
        scene,
        -18.0,
        () =>
          !!scene.pillarsUnit && !!scene.treasuryUnit &&
          prepared.includes(scene.pillarsUnit.group) && prepared.includes(scene.treasuryUnit.group),
      );
      await pause(250);

      expect(group(scene, 'pillars_treasury').triggered).toBe(true);
      expect(group(scene, 'pillars_treasury').ready).toBe(false);
      expect(scene.pillarsUnit!.group.visible).toBe(false);
      expect(scene.treasuryUnit!.group.visible).toBe(false);
      // Door 2 (z -18.0) holds; door 1 and the ramp behind it stay as they were.
      expect(scene.clampWalkerZForDoorHolds(-17.8, -18.5, TICK_MS)).toBe(-18.0);
      expect(group(scene, 'ramp_corridors').ready).toBe(true);
      expect(scene.rampUnit!.group.visible).toBe(true);
      expect(scene.clampWalkerZForDoorHolds(12.2, 11.5, TICK_MS)).toBe(11.5);
      // The section after it is not started.
      expect(group(scene, 'bridge_keyroom').triggered).toBe(false);

      noteMadeFileAnswered(asking);
      await waitFor(scene, -18.0, () => group(scene, 'pillars_treasury').ready);
      expect(scene.pillarsUnit!.group.visible).toBe(true);
      expect(scene.treasuryUnit!.group.visible).toBe(true);
      expect(scene.clampWalkerZForDoorHolds(-17.8, -18.5, TICK_MS)).toBe(-18.5);
    } finally {
      scene.dispose();
    }
  }, 120_000);

  it('the first load is not over, so the loading screen stays up, and it is over once the file has come', async () => {
    const asking = openMadeFileAsking();
    noteMadeFileRefused(asking, '/assets/camp/tent.glb', 1);
    const scene = liveScene([]);
    try {
      let over = false;
      void scene.firstCampReady.then(() => {
        over = true;
      });
      for (let i = 0; i < 400 && !group(scene, 'camp_extras').triggered; i++) await pause(5);
      await pause(400);
      expect(over).toBe(false);
      expect(group(scene, 'camp_extras').ready).toBe(false);

      noteMadeFileAnswered(asking);
      for (let i = 0; i < 400 && !over; i++) await pause(5);
      expect(over).toBe(true);
      expect(group(scene, 'camp_extras').ready).toBe(true);
    } finally {
      scene.dispose();
    }
  }, 60_000);

  it('capture, the film and tests that set no live scene are not held', async () => {
    const asking = openMadeFileAsking();
    noteMadeFileRefused(asking, '/assets/camp/tent.glb', 1);
    const scene = new BlockoutSceneCore(1, 'rough', false);
    try {
      let over = false;
      void scene.firstCampReady.then(() => {
        over = true;
      });
      await pause(20);
      expect(over).toBe(true);
    } finally {
      scene.dispose();
    }
  });
});
