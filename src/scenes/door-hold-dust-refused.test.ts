import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';
import {
  forgetRefusedMadeFiles,
  noteMadeFileAnswered,
  noteMadeFileRefused,
  openMadeFileAsking,
} from '../core/sectionLoadRetry';

const live = liveNumbers(config);

function walkerAtFarDoor(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.4;
  sim.state.walker.z = -52.2;
  sim.state.walker.yaw = 0;
  sim.state.walker.pitch = 0;
  return sim;
}

describe('Ruling 538pa — the door-hold dust made in code is not drawn while a made file is refused', () => {
  afterEach(() => {
    forgetRefusedMadeFiles();
  });

  it('live play: door held, made dust refused -> no points made in code; asked-for but not refused -> they stand as before', async () => {
    let releaseBridge!: () => void;
    const bridgeGate = new Promise<void>((resolve) => {
      releaseBridge = resolve;
    });
    const scene = new BlockoutSceneCore(
      1,
      'rough',
      true,
      undefined,
      undefined,
      {
        bridge: async () => {
          await bridgeGate;
          return import('../world/bridge');
        },
      },
      { maxRetries: 0, baseDelayMs: 0, sleep: async () => {} },
    );
    try {
      const cueSprite = () => scene.root.getObjectByName('door_hold_grinding_cue') as THREE.Sprite | undefined;
      const cueDust = () => scene.root.getObjectByName('door_hold_lintel_dust') as THREE.Points | undefined;
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);
      const sim = walkerAtFarDoor();
      const push = (ticks: number): void => {
        for (let i = 0; i < ticks; i++) {
          const prevZ = sim.state.walker.z;
          stepLiveTicks(sim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
          sim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, sim.state.walker.z, (2 / 60) * 1000);
        }
      };

      // The door-hold dust's own made file is refused (in the page: noted by the asking again of made files).
      const asking = openMadeFileAsking();
      noteMadeFileRefused(asking, '/assets/shared/door_hold/door_hold_dust.png', 3);
      push(30);
      // The door holds and says so, but nothing made in code is drawn in the refused file's place.
      expect(sim.state.walker.z).toBeGreaterThan(-53.0);
      expect(cueSprite()?.visible).toBe(true);
      expect(cueDust()?.visible ?? false).toBe(false);

      // The file is answered: no made file is refused any more. In this test the made card has not been handed
      // over (nothing is downloaded here), so the points made in code stand, as before this ruling.
      noteMadeFileAnswered(asking);
      push(4);
      expect(cueSprite()?.visible).toBe(true);
      expect(cueDust()?.visible).toBe(true);
    } finally {
      releaseBridge();
      scene.dispose();
    }
  }, 120_000);
});
