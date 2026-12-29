import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Engine } from './engine';
import { FixedClock } from './clock';
import { BlockoutScene, DOOR_HOLD_SPECS } from '../scenes/blockout';
import { WalkSimulation } from '../walk/simulation';
import { newSessionRigState, type SessionSample } from '../walk/session-input';

const showcaseConfig = JSON.parse(
  readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'),
);

const FORWARD_SAMPLE: SessionSample = {
  head: { position: [0, 1.65, 0], quaternion: [0, 0, 0, 1] },
  left: {
    kind: 'controller',
    position: [-0.25, 1.1, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, -1],
    stickPressed: false,
  },
  right: {
    kind: 'controller',
    position: [0.25, 1.1, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    stick: [0, 0],
    stickPressed: false,
  },
};

function makeHeadsetEngineHarness(blockout: BlockoutScene) {
  const walkSim = new WalkSimulation(showcaseConfig.seed);
  // Open all animated doors so only the door-hold clamp can hold the walker at gateZ
  walkSim.state.mechanisms.tombDoorOpenProgress = 1;
  walkSim.state.mechanisms.pillarsFarDoorOpenProgress = 1;
  walkSim.state.mechanisms.bridgeSwingProgress = 1;
  walkSim.state.mechanisms.keyRoomDoorDropProgress = 0;
  // Order 256 keeps the Key Room far/exit slab shut until keyRoomDoorsLockedOpen is true.
  walkSim.state.mechanisms.keyRoomDoorsLockedOpen = true;
  blockout.syncFromWalkState(walkSim.state);

  const clock = new FixedClock(showcaseConfig.clock);
  clock.takeOver();

  const stub: any = {
    mode: 'live',
    config: showcaseConfig,
    clock,
    walkSim,
    blockout,
    sessionState: newSessionRigState(),
    sessionCount: { frames: 0, steppedFrames: 0, ticks: 0 },
    sessionQueue: 0,
    sessionPerFrame: 30,
    sessionActions: [],
    sessionTrace: [],
    sessionPrev: null,
    sessionCur: null,
    sessionAlpha: 1,
    sessionPace: null,
    sessionBlendDrawn: false,
    sessionTurnNumbers: () => ({
      tickHz: showcaseConfig.clock.tickHz,
      turn: 'snap',
      snapDeg: 30,
      smoothDegPerS: 90,
    }),
    sessionDrawnNow: () => ({
      x: walkSim.state.walker.x,
      y: walkSim.state.walker.y,
      z: walkSim.state.walker.z,
      yaw: walkSim.state.walker.yaw,
      progress: {},
    }),
    syncBlockoutVisuals: () => {
      blockout.syncFromWalkState(walkSim.state);
    },
  };

  return {
    walkSim,
    stepForward(ticks: number) {
      stub.sessionQueue = ticks;
      stub.sessionPerFrame = ticks;
      return Engine.prototype.stepSession.call(stub, FORWARD_SAMPLE, 0);
    },
  };
}

describe('Ruling 538ec: headset session applies southbound door holds matching desktop live play', () => {
  it('holds the walker at each of the 5 door holds while required groups are unready and releases once ready', () => {
    const blockout = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = blockout as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
      };
      const { walkSim, stepForward } = makeHeadsetEngineHarness(blockout);

      for (const spec of DOOR_HOLD_SPECS) {
        // Ensure required groups are unready
        for (const id of spec.requiredGroups) {
          const entry = internal.deferredGroups.get(id);
          expect(entry, `deferred group ${id} should exist`).toBeDefined();
          entry!.status.ready = false;
        }

        // Place walker just north of gateZ and walk southbound in a headset session
        walkSim.state.walker.x = 0;
        walkSim.state.walker.z = spec.gateZ + 0.15;
        walkSim.state.walker.yaw = 0;

        stepForward(30);

        const stat = blockout.getDoorHoldStats().find((d) => d.id === spec.id);
        expect(walkSim.state.walker.z, `${spec.id} should hold walker at gateZ ${spec.gateZ}`).toBe(spec.gateZ);
        expect(stat?.holdTicks ?? 0, `${spec.id} should record held ticks`).toBeGreaterThan(0);
        expect(stat?.holdMs ?? 0, `${spec.id} should record held ms`).toBeGreaterThan(0);

        // Mark required groups ready and confirm walker is released past gateZ
        for (const id of spec.requiredGroups) {
          internal.deferredGroups.get(id)!.status.ready = true;
        }

        stepForward(30);

        expect(
          walkSim.state.walker.z,
          `${spec.id} should release walker past gateZ ${spec.gateZ} once ready`,
        ).toBeLessThan(spec.gateZ - 0.5);
      }
    } finally {
      blockout.dispose();
    }
  });
});
