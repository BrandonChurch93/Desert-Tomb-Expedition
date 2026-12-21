import * as THREE from 'three';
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

function walkerAtFarDoor(): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.walker.x = 0;
  sim.state.walker.y = -3.4;
  sim.state.walker.z = -52.2;
  sim.state.walker.yaw = 0;
  sim.state.walker.pitch = 0;
  return sim;
}

describe('Ruling 538eu part A — Hall of Pillars far-door hold cue at z = -52.8 keyed on held state', () => {
  it('shows the hold cue at z = -52.8 on desktop and headset while held by the leaf collider, hides when puzzle unsolved, and clears when leaves open', async () => {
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

      // 1. Puzzle NOT solved yet (pillarsFarDoorOpenProgress = 0): door is normally shut, NOT waiting for next section -> no hold cue.
      const mech = createInitialMechanismState(1);
      mech.pillarsFarDoorOpenProgress = 0;
      scene.syncFromMechanisms(mech);

      const simUnsolved = walkerAtFarDoor();
      for (let i = 0; i < 40; i++) {
        const prevZ = simUnsolved.state.walker.z;
        stepLiveTicks(simUnsolved, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        simUnsolved.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, simUnsolved.state.walker.z, (2 / 60) * 1000);
      }
      expect(simUnsolved.state.walker.z).toBeGreaterThan(-53.0);
      expect(cueSprite()?.visible ?? false).toBe(false);
      expect(cueDust()?.visible ?? false).toBe(false);

      // 2. Puzzle solved (pillarsFarDoorOpenProgress = 1) while bridge_keyroom is still unready:
      //    leaf collider holds the player at z ≈ -52.8 (well north of z = -56.0).
      //    After >= 300 ms held, the grinding cue + lintel dust MUST show strictly in front of the shut leaves (z > -53.0).
      mech.pillarsFarDoorOpenProgress = 1;
      scene.syncFromMechanisms(mech);

      const desktopSim = walkerAtFarDoor();
      for (let i = 0; i < 30; i++) {
        const prevZ = desktopSim.state.walker.z;
        stepLiveTicks(desktopSim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 2);
        desktopSim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, desktopSim.state.walker.z, (2 / 60) * 1000);
      }
      expect(desktopSim.state.walker.z).toBeGreaterThan(-53.0);
      expect(desktopSim.state.walker.z).toBeLessThan(-52.5);
      expect(cueSprite()?.visible).toBe(true);
      expect(cueSprite()!.position.z).toBeGreaterThan(-54.0);
      expect(cueSprite()!.position.z).toBeLessThan(-52.8);
      expect((cueSprite()!.material as THREE.SpriteMaterial).depthTest).toBe(false);
      expect(cueDust()?.visible).toBe(true);

      // 3. Headset session path: left stick full forward held by the same leaf collider at z ≈ -52.8 shows the cue too.
      const headsetSim = walkerAtFarDoor();
      const rigState = newSessionRigState();
      for (let i = 0; i < 30; i++) {
        const prevZ = headsetSim.state.walker.z;
        stepSessionFrame(headsetSim, scene.colliders, live, sessionCfg, rigState, forwardSample(), 2);
        headsetSim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, headsetSim.state.walker.z, (2 / 60) * 1000);
      }
      expect(headsetSim.state.walker.z).toBeGreaterThan(-53.0);
      expect(cueSprite()?.visible).toBe(true);
      expect(cueSprite()!.position.z).toBeGreaterThan(-54.0);
      expect((cueSprite()!.material as THREE.SpriteMaterial).depthTest).toBe(false);
      expect(cueDust()?.visible).toBe(true);

      // 3b. Long slow-link wait (50–84 s, Ruling 538fe): cue and lintel dust MUST remain
      //     visible, readable (opacity >= 0.80), and actively animating through 90 s without
      //     fading out or reading as frozen/finished.
      let dustYAt15s: number[] = [];
      let dustYAt84s: number[] = [];
      for (let sec = 2; sec <= 90; sec++) {
        const prevZ = desktopSim.state.walker.z;
        desktopSim.state.walker.z = scene.clampWalkerZForDoorHolds(prevZ, desktopSim.state.walker.z, 1000);
        if (sec === 15 || sec === 50 || sec === 84 || sec === 90) {
          expect(cueSprite()?.visible).toBe(true);
          expect((cueSprite()!.material as THREE.SpriteMaterial).opacity).toBeGreaterThanOrEqual(0.79);
          expect(cueDust()?.visible).toBe(true);
          const posAttr = cueDust()!.geometry.getAttribute('position') as THREE.BufferAttribute;
          const ys = [posAttr.getY(0), posAttr.getY(5), posAttr.getY(12)];
          if (sec === 15) dustYAt15s = ys;
          if (sec === 84) dustYAt84s = ys;
        }
      }
      expect(dustYAt84s).not.toEqual(dustYAt15s);

      // 4. Once bridge_keyroom becomes ready and leaves open, cue + dust MUST be gone immediately.
      releaseBridge();
      for (let pass = 0; pass < 5; pass++) {
        scene.ensureUnitsForZ(-52.8);
        await scene.waitForTriggeredDeferredLoads();
        if (scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')?.ready) break;
      }
      expect(scene.getDeferredLoadStatus().find((g) => g.id === 'bridge_keyroom')?.ready).toBe(true);

      scene.syncFromMechanisms(mech);
      expect(cueSprite()?.visible ?? false).toBe(false);
      expect(cueDust()?.visible ?? false).toBe(false);

      // And stepping forward clears the doorway with cue still hidden.
      const prevOpenZ = desktopSim.state.walker.z;
      stepLiveTicks(desktopSim, scene.colliders, live, { forward: 1, right: 0, turn: 0, run: true }, 60);
      desktopSim.state.walker.z = scene.clampWalkerZForDoorHolds(prevOpenZ, desktopSim.state.walker.z, 1000);
      expect(desktopSim.state.walker.z).toBeLessThan(-53.5);
      expect(cueSprite()?.visible ?? false).toBe(false);
      expect(cueDust()?.visible ?? false).toBe(false);
    } finally {
      releaseBridge();
      scene.dispose();
    }
  });
});
