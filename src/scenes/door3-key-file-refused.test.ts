import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import {
  ASK_AGAIN_MAX_GAP_MS,
  askMadeFilesAgain,
  forgetRefusedMadeFiles,
  noMadeFileRefused,
  refusedMadeFiles,
} from '../core/sectionLoadRetry';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';

const live = liveNumbers(config);
const TICK_MS = (2 / 60) * 1000;
const KEY_FILE = '/assets/mechanisms/tomb_key.glb';
const pause = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function walkerAt(z: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.4;
  sim.state.walker.z = z;
  sim.state.walker.yaw = 0;
  sim.state.walker.pitch = 0;
  return sim;
}

/** Stands at `z` for `ms`, pushing forward, the way the live loop calls the door hold each frame. */
function push(scene: BlockoutSceneCore, sim: WalkSimulation, ms: number): void {
  for (let t = 0; t < ms; t += TICK_MS) {
    const prevZ = sim.state.walker.z;
    stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
    sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
  }
}

/** Meshes of Blade Bridge and Key Room that are drawn (the object and everything above it visible). */
function drawnInBridgeAndKeyroom(scene: BlockoutSceneCore): { total: number; drawn: number } {
  let total = 0;
  let drawn = 0;
  for (const unit of [scene.bridgeUnit, scene.keyroomUnit]) {
    unit?.group.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
      total += 1;
      for (let p: THREE.Object3D | null = obj; p; p = p.parent) if (!p.visible) return;
      drawn += 1;
    });
  }
  return { total, drawn };
}

/**
 * Ruling 538pz item 2 (Hands' check): while `tomb_key.glb` is refused and being asked for again in live play,
 * Door 3 stays shut and solid and neither room behind it is drawn; once the file has come, the rooms are shown
 * and the door lets the walker by. The file is read the way the page reads it (`askMadeFilesAgain` around the
 * download, under the scene's own rule); the download itself is a stand for the network, refused six times.
 */
describe('Ruling 538pz item 2 — Door 3 while tomb_key.glb is being asked for again, in live play', () => {
  afterEach(() => {
    forgetRefusedMadeFiles();
  });

  it('stays shut and solid, draws nothing of the Blade Bridge or the Key Room, asks again without end, and opens once the file has come', async () => {
    let refusing = true;
    let askings = 0;
    const readMadeFile = askMadeFilesAgain(async () => {
      askings += 1;
      if (refusing) throw new TypeError('Failed to fetch');
      return { ok: true, status: 200, body: null } as unknown as Response;
    });

    const waits: number[] = [];
    let release: (() => void) | null = null;
    const nextTry = (): void => {
      const r = release;
      release = null;
      r?.();
    };

    let keyRead: Promise<Response> | null = null;
    // As in live play (`src/core/engine.ts`): a section is built hidden and shown once it is prepared. The key's
    // file is read while the section behind Door 3 is being made ready, and its first try is refused there.
    const scene: BlockoutSceneCore = new BlockoutSceneCore(
      1,
      'rough',
      true,
      async (obj) => {
        if (keyRead || (obj !== scene.bridgeUnit?.group && obj !== scene.keyroomUnit?.group)) return;
        keyRead = readMadeFile(KEY_FILE);
        for (let i = 0; i < 2000 && waits.length === 0; i++) await pause(1);
      },
      undefined,
      undefined,
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    scene.sectionRetrySleep = (ms) => {
      waits.push(ms);
      return new Promise<void>((r) => {
        release = r;
      });
    };
    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 6000 && !check(); i++) {
        // The sections before this one load first; ask again until this one has been started.
        if (!status().triggered) scene.ensureUnitsForZ(-52.8);
        await pause(5);
      }
      expect(check()).toBe(true);
    };

    try {
      // The mirrors are lined up: the hall asks its far door to open.
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.ensureUnitsForZ(-52.8);

      for (let n = 1; n <= 6; n++) {
        await waitFor(() => waits.length === n);
        await pause(50);
        scene.syncFromMechanisms(mech);

        // The file is still being asked for: try n was refused, and nobody was told of a failure.
        expect(askings).toBe(n);
        expect(refusedMadeFiles()).toEqual([{ url: KEY_FILE, failedTries: n }]);
        expect(noMadeFileRefused()).toBe(false);

        // The section behind Door 3 is not ready and nothing of it is drawn.
        expect(status().triggered).toBe(true);
        expect(status().ready).toBe(false);
        expect(status().failed).toBe(true);
        expect(status().failedTries).toBe(n);
        expect(scene.bridgeUnit!.group.visible).toBe(false);
        expect(scene.keyroomUnit!.group.visible).toBe(false);
        const meshes = drawnInBridgeAndKeyroom(scene);
        expect(meshes.total).toBeGreaterThan(50);
        expect(meshes.drawn).toBe(0);

        // Door 3 is shut and solid: a step through the threshold (z -56.0) is put back at it, and a walker
        // running at the hall's far door leaves (z -52.8) from 0.6 m is stopped at them.
        expect(scene.clampWalkerZForDoorHolds(-55.9, -56.3, TICK_MS)).toBe(-56.0);
        const atDoor = walkerAt(-52.2);
        push(scene, atDoor, 1500);
        expect(atDoor.state.walker.z).toBeGreaterThan(-53.0);

        // The sections behind the walker stay as they were.
        expect(scene.getDeferredLoadStatus().find((g) => g.id === 'pillars_treasury')!.ready).toBe(true);
        expect(scene.pillarsUnit!.group.visible).toBe(true);
        if (n < 6) nextTry();
      }

      // The file's own waits: 1 s, 2 s, then 4 s each time; never above the 10 s of Ruling 538pf.
      expect(waits).toEqual([1000, 2000, 4000, 4000, 4000, 4000]);
      expect(Math.max(...waits)).toBeLessThanOrEqual(ASK_AGAIN_MAX_GAP_MS);

      // The file comes on the seventh asking: the section is shown and the door lets the walker by.
      refusing = false;
      nextTry();
      await expect(keyRead!).resolves.toMatchObject({ ok: true });
      expect(askings).toBe(7);
      expect(noMadeFileRefused()).toBe(true);
      await waitFor(() => status().ready === true);
      expect(status().failed).toBe(false);
      expect(scene.bridgeUnit!.group.visible).toBe(true);
      expect(scene.keyroomUnit!.group.visible).toBe(true);
      expect(drawnInBridgeAndKeyroom(scene).drawn).toBeGreaterThan(50);
      expect(scene.clampWalkerZForDoorHolds(-55.9, -56.3, TICK_MS)).toBe(-56.3);
      scene.syncFromMechanisms(mech);
      const through = walkerAt(-52.2);
      push(scene, through, 2500);
      expect(through.state.walker.z).toBeLessThan(-53.5);
      expect(waits.length).toBe(6);
    } finally {
      refusing = false;
      void (keyRead as Promise<Response> | null)?.catch(() => {});
      nextTry();
      scene.dispose();
    }
  }, 120_000);
});
