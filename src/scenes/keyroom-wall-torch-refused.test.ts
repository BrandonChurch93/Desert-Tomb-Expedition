import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import { sectionRetryWaitMs } from '../core/sectionLoadRetry';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';

const live = liveNumbers(config);
const TICK_MS = (2 / 60) * 1000;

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
function hold(scene: BlockoutSceneCore, sim: WalkSimulation, ms: number): void {
  for (let t = 0; t < ms; t += TICK_MS) {
    const prevZ = sim.state.walker.z;
    stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
    sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
  }
}

type WallTorchRead = (
  group: THREE.Group,
  lights: readonly THREE.PointLight[],
) => Promise<{ sync: (timeS: number) => void; dispose: () => void }>;

describe('Ruling 538pa item 1 — the Key Room wall torches (read in src/scenes/blockoutCore.ts) refused in live play', () => {
  it('the room is not shown with its code-made torches: the door before it stays shut and the read is asked again without end', async () => {
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      // As in live play (`src/core/engine.ts`): a section is built hidden and shown once it is ready.
      async () => {},
      undefined,
      {
        bridge: async () => {
          const mod = await import('../world/bridge');
          return {
            buildBridgeUnit: ((opts) => {
              const unit = mod.buildBridgeUnit(opts);
              Object.defineProperty(unit, 'blenderReady', { value: Promise.resolve(true) });
              return unit;
            }) as typeof mod.buildBridgeUnit,
          };
        },
        keyroom: async () => {
          const mod = await import('../world/keyroom');
          return {
            buildKeyroomUnit: ((opts) => {
              const unit = mod.buildKeyroomUnit(opts);
              Object.defineProperty(unit, 'blenderReady', { value: Promise.resolve(true) });
              return unit;
            }) as typeof mod.buildKeyroomUnit,
          };
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );

    let asks = 0;
    let refused = true;
    let synced = 0;
    let readGroup: THREE.Group | null = null;
    const read: WallTorchRead = async (group) => {
      asks += 1;
      readGroup = group;
      if (refused) throw new Error(`wall torch files refused #${asks}`);
      return { sync: () => void (synced += 1), dispose: () => {} };
    };
    (scene as unknown as { keyroomWallTorchRead: WallTorchRead | null }).keyroomWallTorchRead = read;

    const waits: number[] = [];
    let release: (() => void) | null = null;
    const nextTry = (): void => {
      const r = release;
      release = null;
      r?.();
    };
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
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };

    try {
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.ensureUnitsForZ(-52.8);

      // Six refused tries in a row.
      for (let n = 1; n <= 6; n++) {
        await waitFor(() => waits.length === n);
        if (n < 6) nextTry();
      }
      scene.syncFromMechanisms(mech);
      expect(asks).toBe(6);
      expect(readGroup).toBe(scene.keyroomUnit!.group);
      expect(waits).toEqual([1, 2, 3, 4, 5, 6].map(sectionRetryWaitMs));

      expect(status().ready).toBe(false);
      expect(status().failed).toBe(true);
      expect(status().failedTries).toBe(6);
      expect(scene.keyroomUnit!.group.visible).toBe(false);
      expect(scene.bridgeUnit!.group.visible).toBe(false);

      // The door is shut: a player running at it from 0.6 m is stopped at the leaves.
      const atDoor = walkerAt(-52.2);
      hold(scene, atDoor, 1500);
      expect(atDoor.state.walker.z).toBeGreaterThan(-53.0);

      // The files come on the next try: the room is ready with its made torches and the door lets the player by.
      refused = false;
      nextTry();
      await waitFor(() => status().ready === true);
      expect(asks).toBe(7);
      expect(status().failed).toBe(false);
      expect(scene.keyroomUnit!.group.visible).toBe(true);
      scene.keyroomUnit!.update(1);
      expect(synced).toBeGreaterThan(0);
      scene.syncFromMechanisms(mech);
      const through = walkerAt(-52.2);
      hold(scene, through, 2500);
      expect(through.state.walker.z).toBeLessThan(-53.5);
    } finally {
      nextTry();
      scene.dispose();
    }
  }, 120_000);
});
