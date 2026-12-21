import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore, PILLARS_FAR_DOOR_CUE_NEAR_Z } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import { loadSection } from '../core/sectionLoadRetry';
import { BK_SECTION } from '../world/bridge_keyroom/loader';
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

/** Meshes of Blade Bridge (area 5) and Key Room (area 6): how many there are, how many are drawn, how many drawn are flagged. */
function bridgeAndKeyroomMeshes(scene: BlockoutSceneCore): { total: number; drawn: number; flaggedDrawn: number } {
  let total = 0;
  let drawn = 0;
  let flaggedDrawn = 0;
  for (const unit of [scene.bridgeUnit, scene.keyroomUnit]) {
    unit?.group.traverse((obj) => {
      const o = obj as THREE.Mesh;
      if (!o.isMesh && !(obj as THREE.Points).isPoints && !(obj as THREE.Sprite).isSprite) return;
      total += 1;
      let shown = true;
      for (let p: THREE.Object3D | null = obj; p; p = p.parent) {
        if (!p.visible) {
          shown = false;
          break;
        }
      }
      if (!shown) return;
      drawn += 1;
      if (obj.userData?.isStandIn === true || obj.userData?.standin === true) flaggedDrawn += 1;
    });
  }
  return { total, drawn, flaggedDrawn };
}

const cueSprite = (scene: BlockoutSceneCore) =>
  scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined;

/** Stands at `z` for `ms`, pushing forward, the way the live loop calls the door hold each frame. */
function hold(scene: BlockoutSceneCore, sim: WalkSimulation, ms: number): void {
  for (let t = 0; t < ms; t += TICK_MS) {
    const prevZ = sim.state.walker.z;
    stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
    sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, TICK_MS);
  }
}

describe('Ruling 538ml items 2 and 3 — refused bridge.glb / keyroom.glb in live play', () => {
  it('draws 0 flagged meshes of either room, keeps the far door shut with its hold cue, and tries again without end', async () => {
    // In a browser each room's `blenderReady` is the shared download of bridge.glb and keyroom.glb
    // (`loadBridgeKeyroom`, which runs under the scene's rule). This test run has no page, so the rooms skip it;
    // the same call is put in its place here, with a download that is refused until `refused` is cleared.
    let refused: 'bridge.glb' | 'keyroom.glb' | null = 'bridge.glb';
    let tries = 0;
    let download: Promise<boolean> | null = null;
    const sharedDownload = (): Promise<boolean> => {
      download ??= loadSection(BK_SECTION, async () => {
        tries += 1;
        if (refused) throw new Error(`refused: /assets/bridge_keyroom/${refused}`);
        return true;
      });
      return download;
    };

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
        bridge: async () => {
          const mod = await import('../world/bridge');
          return {
            buildBridgeUnit: ((opts) => {
              const unit = mod.buildBridgeUnit(opts);
              Object.defineProperty(unit, 'blenderReady', { value: sharedDownload() });
              return unit;
            }) as typeof mod.buildBridgeUnit,
          };
        },
        keyroom: async () => {
          const mod = await import('../world/keyroom');
          return {
            buildKeyroomUnit: ((opts) => {
              const unit = mod.buildKeyroomUnit(opts);
              Object.defineProperty(unit, 'blenderReady', { value: sharedDownload() });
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
    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        // The sections before this one load first; ask again until this one has been started.
        if (!status().triggered) scene.ensureUnitsForZ(-52.8);
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };

    try {
      // The mirrors are lined up: the hall asks its far door to open.
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.ensureUnitsForZ(-52.8);

      for (const file of ['bridge.glb', 'keyroom.glb'] as const) {
        refused = file;
        const from = waits.length;
        // Four refused tries in a row with this file refused.
        for (let n = 1; n <= 4; n++) {
          await waitFor(() => waits.length === from + n);
          if (n < 4) nextTry();
        }
        scene.syncFromMechanisms(mech);

        expect(status().ready).toBe(false);
        expect(status().failed).toBe(true);
        expect(status().failedTries).toBe(waits.length);

        // Both rooms are built and none of either is drawn: 0 flagged meshes drawn.
        const meshes = bridgeAndKeyroomMeshes(scene);
        expect(meshes.total).toBeGreaterThan(50);
        expect(meshes.drawn).toBe(0);
        expect(meshes.flaggedDrawn).toBe(0);
        expect(scene.bridgeUnit!.group.visible).toBe(false);
        expect(scene.keyroomUnit!.group.visible).toBe(false);

        // The door is shut: a player running at it from 0.6 m is stopped at the leaves.
        const atDoor = walkerAt(-52.2);
        hold(scene, atDoor, 1500);
        expect(atDoor.state.walker.z).toBeGreaterThan(-53.0);
        expect(cueSprite(scene)?.visible).toBe(true);

        // Item 3: the cue also shows from where the last mirror can be turned, not only at the leaves.
        scene.clampWalkerZForDoorHolds(-40, -40, TICK_MS);
        expect(cueSprite(scene)?.visible ?? false).toBe(false);
        for (let t = 0; t < 400; t += TICK_MS) {
          scene.clampWalkerZForDoorHolds(PILLARS_FAR_DOOR_CUE_NEAR_Z - 0.2, PILLARS_FAR_DOOR_CUE_NEAR_Z - 0.2, TICK_MS);
        }
        expect(cueSprite(scene)?.visible).toBe(true);
        // Not from further back.
        scene.clampWalkerZForDoorHolds(PILLARS_FAR_DOOR_CUE_NEAR_Z + 0.2, PILLARS_FAR_DOOR_CUE_NEAR_Z + 0.2, TICK_MS);
        expect(cueSprite(scene)?.visible ?? false).toBe(false);
        nextTry();
      }

      // Eight refused tries so far; the waits lengthened and it has not given up.
      await waitFor(() => waits.length === 9);
      expect(waits).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000, 30000]);
      expect(tries).toBe(9);

      // The download goes through on the next try: the section is ready, the cue goes and the door lets the player by.
      refused = null;
      nextTry();
      await waitFor(() => status().ready === true);
      expect(status().failed).toBe(false);
      expect(tries).toBe(10);
      scene.syncFromMechanisms(mech);
      const through = walkerAt(-52.2);
      hold(scene, through, 2500);
      expect(through.state.walker.z).toBeLessThan(-53.5);
      expect(cueSprite(scene)?.visible ?? false).toBe(false);
    } finally {
      nextTry();
      scene.dispose();
    }
  }, 60_000);

  it('a refused download of the section code is tried again without end too, door shut meanwhile', async () => {
    let refusals = 6;
    let calls = 0;
    const waits: number[] = [];
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      undefined,
      undefined,
      {
        bridge: async () => {
          calls += 1;
          if (refusals > 0) {
            refusals -= 1;
            throw new Error('chunk refused');
          }
          return import('../world/bridge');
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    let release: (() => void) | null = null;
    scene.sectionRetrySleep = (ms) => {
      waits.push(ms);
      return new Promise<void>((r) => {
        release = r;
      });
    };
    const status = () => scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')!;
    const waitFor = async (check: () => boolean): Promise<void> => {
      for (let i = 0; i < 4000 && !check(); i++) {
        // The sections before this one load first; ask again until this one has been started.
        if (!status().triggered) scene.ensureUnitsForZ(-52.8);
        await new Promise((r) => setTimeout(r, 5));
      }
      expect(check()).toBe(true);
    };
    try {
      scene.ensureUnitsForZ(-52.8);
      for (let n = 1; n <= 6; n++) {
        await waitFor(() => waits.length === n);
        expect(status().ready).toBe(false);
        expect(status().failed).toBe(true);
        expect(status().failedTries).toBe(n);
        expect(scene.clampWalkerZForDoorHolds(-55.9, -56.3, TICK_MS)).toBe(-56.0);
        const r = release as (() => void) | null;
        release = null;
        r?.();
      }
      expect(waits).toEqual([1000, 2000, 4000, 8000, 16000, 30000]);
      await waitFor(() => status().ready === true);
      expect(status().failed).toBe(false);
      expect(calls).toBe(7);
    } finally {
      (release as (() => void) | null)?.();
      scene.dispose();
    }
  }, 60_000);
});
