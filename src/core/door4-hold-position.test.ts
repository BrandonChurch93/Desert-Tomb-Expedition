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

const KEYROOM_EXIT_SLAB_Z = -70.15;
const EXPECTED_DOOR4_GATE_Z = -69.6;

function makeEngineHarness(blockout: BlockoutScene) {
  const walkSim = new WalkSimulation(showcaseConfig.seed);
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
    desktopEncounter: { driving: false, reset: () => {} },
    ordinaryDesktop: () => false,
    sessionState: newSessionRigState(),
    sessionCount: { frames: 0, steppedFrames: 0, ticks: 0 },
    sessionQueue: 0,
    sessionPerFrame: 60,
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
    stepDesktopForward(ticks: number) {
      Engine.prototype.stepBlockoutLive.call(stub, { forward: 1, right: 0, turn: 0, run: false }, ticks);
    },
    stepHeadsetForward(ticks: number) {
      stub.sessionQueue = ticks;
      stub.sessionPerFrame = ticks;
      Engine.prototype.stepSession.call(stub, FORWARD_SAMPLE, 0);
    },
  };
}

describe('Ruling 538ep Task 1: Door 4 holds inside Key Room at z = -69.6 before exit slab on desktop and headset', () => {
  it('holds both desktop and headset sessions at z = -69.6 (north of exit slab -70.15) while Gallery is unready and releases once ready', () => {
    const spec = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south');
    expect(spec, 'door4_gallery_south spec should exist').toBeDefined();
    expect(spec!.gateZ).toBe(EXPECTED_DOOR4_GATE_Z);
    expect(spec!.gateZ).toBeGreaterThan(KEYROOM_EXIT_SLAB_Z);

    for (const sessionKind of ['desktop', 'headset'] as const) {
      const blockout = new BlockoutScene(showcaseConfig.seed, 'rough', true);
      try {
        const internal = blockout as unknown as {
          deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
        };
        const { walkSim, stepDesktopForward, stepHeadsetForward } = makeEngineHarness(blockout);
        const stepForward = sessionKind === 'desktop' ? stepDesktopForward : stepHeadsetForward;

        for (const id of spec!.requiredGroups) {
          internal.deferredGroups.get(id)!.status.ready = false;
        }

        // Start inside Key Room approaching the exit slab
        walkSim.state.walker.x = 0;
        walkSim.state.walker.z = -69.3;
        walkSim.state.walker.yaw = 0;

        stepForward(60);

        expect(
          walkSim.state.walker.z,
          `${sessionKind}: walker should be held at z = ${EXPECTED_DOOR4_GATE_Z} inside Key Room`,
        ).toBe(EXPECTED_DOOR4_GATE_Z);
        expect(walkSim.state.walker.z).toBeGreaterThan(KEYROOM_EXIT_SLAB_Z);

        const stat = blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south');
        expect(stat?.holdTicks ?? 0).toBeGreaterThan(0);

        // Once gallery_hall and gallery_kings_near are ready, walker crosses the exit slab into Gallery
        for (const id of spec!.requiredGroups) {
          internal.deferredGroups.get(id)!.status.ready = true;
        }

        stepForward(60);

        expect(
          walkSim.state.walker.z,
          `${sessionKind}: walker should release across exit slab into Gallery once ready`,
        ).toBeLessThan(KEYROOM_EXIT_SLAB_Z - 0.5);
      } finally {
        blockout.dispose();
      }
    }
  });

  it('Task 1(d): Key Room trap sequence (entry, pedestal, gears, interior movement) records 0 held ticks while Door 4 hold is active, and holds only at the exit threshold z = -69.6', () => {
    const spec = DOOR_HOLD_SPECS.find((d) => d.id === 'door4_gallery_south')!;
    const blockout = new BlockoutScene(showcaseConfig.seed, 'rough', true);
    try {
      const internal = blockout as unknown as {
        deferredGroups: Map<string, { status: { ready: boolean; readyAtMs: number | null } }>;
      };
      const { walkSim, stepDesktopForward } = makeEngineHarness(blockout);
      for (const id of spec.requiredGroups) {
        internal.deferredGroups.get(id)!.status.ready = false;
      }

      // 1. Entry from Bridge (x=0, z=-66.5) -> walk south to Pedestal (x=-0.6, z=-68.0)
      walkSim.state.walker.x = -0.6;
      walkSim.state.walker.z = -66.5;
      walkSim.state.walker.yaw = 0;
      stepDesktopForward(40); // advances ~1.2 m to z ~ -67.7
      expect(walkSim.state.walker.z).toBeGreaterThan(-68.5);
      expect(blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')?.holdTicks ?? 0).toBe(0);

      // 2. Take key at pedestal (-0.6, -68.0) -> triggers Key Room ceiling & door trap
      walkSim.state.walker.x = -0.6;
      walkSim.state.walker.z = -68.0;
      walkSim.performAction({ kind: 'action', action: 'take_key', targetStateId: 'keyroom_trap_active' });
      blockout.syncFromWalkState(walkSim.state);

      // 3. Walk to Gears on west wall (-1.9, -68.8) -> jam gears with pry bar
      walkSim.state.walker.x = -1.9;
      walkSim.state.walker.z = -68.2;
      walkSim.state.walker.yaw = 0;
      stepDesktopForward(20); // advances ~0.6 m to z ~ -68.8
      expect(walkSim.state.walker.z).toBeGreaterThan(-69.3);
      expect(blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')?.holdTicks ?? 0).toBe(0);
      walkSim.performAction({ kind: 'action', action: 'jam_gears', targetStateId: 'keyroom_gears_jammed' });
      walkSim.state.mechanisms.keyRoomTrapActive = false;
      walkSim.state.mechanisms.keyRoomDoorsDropped = false;
      walkSim.state.mechanisms.keyRoomDoorsLockedOpen = true;
      walkSim.state.mechanisms.keyRoomDoorDropProgress = 0;
      blockout.syncFromWalkState(walkSim.state);

      // 4. Walk from gears back to centre-south interior (0, -69.5) — still 0 held ticks!
      walkSim.state.walker.x = 0;
      walkSim.state.walker.z = -68.9;
      walkSim.state.walker.yaw = 0;
      stepDesktopForward(18); // advances ~0.54 m to z ~ -69.44
      expect(walkSim.state.walker.z).toBeGreaterThan(-69.6);
      expect(blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')?.holdTicks ?? 0).toBe(0);

      // 5. Pressing into the exit slab threshold (z <= -69.6) while Gallery is unready holds cleanly at -69.6
      stepDesktopForward(30);
      expect(walkSim.state.walker.z).toBe(EXPECTED_DOOR4_GATE_Z);
      const heldBeforeRelease = blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')!.holdTicks;
      expect(heldBeforeRelease).toBeGreaterThan(0);

      // 6. Release Gallery -> player exits across z = -70.15 into Gallery with 0 new held ticks
      for (const id of spec.requiredGroups) {
        internal.deferredGroups.get(id)!.status.ready = true;
      }
      stepDesktopForward(60);
      expect(walkSim.state.walker.z).toBeLessThan(KEYROOM_EXIT_SLAB_Z - 0.5);
      expect(blockout.getDoorHoldStats().find((d) => d.id === 'door4_gallery_south')!.holdTicks).toBe(heldBeforeRelease);
    } finally {
      blockout.dispose();
    }
  });
});
