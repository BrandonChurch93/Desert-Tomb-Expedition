import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import { BlockoutSceneCore } from './blockoutCore';
import { createInitialMechanismState } from './mechanisms';
import { WalkSimulation } from '../walk/simulation';
import { liveNumbers, stepLiveTicks } from '../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../walk/session-input';

const live = liveNumbers(config);
const sessionCfg = sessionNumbers(config);

function hand(over: Partial<SessionHandSample> = {}): SessionHandSample {
  return {
    kind: 'controller',
    position: [0, 1.2, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
    ...over,
  };
}

function forwardSample(): SessionSample {
  return {
    head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
    left: hand({ position: [-0.2, 1.2, -0.3], stick: [0, -1], stickPressed: true }),
    right: hand({ position: [0.2, 1.2, -0.3] }),
  };
}

function walkerAtFarDoorApproach(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.4;
  sim.state.walker.z = -51.5;
  sim.state.walker.yaw = 0;
  sim.state.walker.pitch = 0;
  return sim;
}

describe('Ruling 538dr / 538dv — Hall of Pillars far-door leaf collider stays closed until bridge_keyroom is ready', () => {
  it('blocks both desktop live and headset players at the shut-drawn leaves while bridge_keyroom is loading, then lets both pass once ready', async () => {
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
      const farDoorColliders = () =>
        scene.colliders.filter((c) => c.areaId === '4' && /^Far door leaf/i.test(c.name));
      expect(farDoorColliders().length).toBeGreaterThanOrEqual(2);

      // Mechanism says far door is already fully open, but bridge_keyroom is still loading (unready).
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);

      const statusBefore = scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')!;
      expect(statusBefore.ready).toBe(false);
      expect(farDoorColliders().every((c) => c.active)).toBe(true);

      // Desktop live path: sprinting forward toward -z must stop at the shut-drawn leaves (z > -53.0).
      const desktopSim = walkerAtFarDoorApproach();
      stepLiveTicks(
        desktopSim,
        scene.colliders,
        live,
        { forward: 1, right: 0, turn: 0, run: true },
        180,
      );
      expect(desktopSim.state.walker.z).toBeGreaterThan(-53.0);

      // Headset session path: left stick pushed full forward must also stop at the shut-drawn leaves (z > -53.0).
      const headsetSim = walkerAtFarDoorApproach();
      const rigState = newSessionRigState();
      for (let i = 0; i < 90; i++) {
        stepSessionFrame(headsetSim, scene.colliders, live, sessionCfg, rigState, forwardSample(), 2);
      }
      expect(headsetSim.state.walker.z).toBeGreaterThan(-53.0);

      // Now finish loading earlier groups + bridge_keyroom.
      releaseBridge();
      for (let pass = 0; pass < 5; pass++) {
        scene.ensureUnitsForZ(-51.5);
        await scene.waitForTriggeredDeferredLoads();
        if (scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')?.ready) break;
      }

      const statusAfter = scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')!;
      expect(statusAfter.ready).toBe(true);

      // Door progress < 0.85 still keeps the leaf collider closed even when bridge_keyroom is ready.
      mech.pillarsFarDoorOpenProgress = 0.5;
      scene.syncFromMechanisms(mech);
      expect(farDoorColliders().every((c) => c.active)).toBe(true);

      // Once progress >= 0.85 AND bridge_keyroom is ready, the leaf collider opens and both players pass through.
      mech.pillarsFarDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);
      expect(farDoorColliders().every((c) => !c.active)).toBe(true);

      stepLiveTicks(
        desktopSim,
        scene.colliders,
        live,
        { forward: 1, right: 0, turn: 0, run: true },
        180,
      );
      expect(desktopSim.state.walker.z).toBeLessThan(-54.0);

      for (let i = 0; i < 90; i++) {
        stepSessionFrame(headsetSim, scene.colliders, live, sessionCfg, rigState, forwardSample(), 2);
      }
      expect(headsetSim.state.walker.z).toBeLessThan(-54.0);
    } finally {
      releaseBridge();
      scene.dispose();
    }
  });
});
