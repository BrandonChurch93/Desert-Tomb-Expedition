import { describe, expect, it } from 'vitest';
import config from '../../../config/showcase.json';
import { buildLayoutColliders } from '../../scenes/colliders';
import { WalkSimulation } from '../../walk/simulation';
import { interactLive, liveNumbers } from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { BRIDGE_SOLIDS } from './spec';

const live = liveNumbers(config);
const sn = sessionNumbers(config);
const colliders = buildLayoutColliders();

function makeHand(
  kind: 'controller' | 'hand',
  p: readonly [number, number, number],
  opts: { trigger?: number; squeeze?: number; pinch?: number } = {},
): SessionHandSample {
  return {
    kind,
    position: [p[0], p[1], p[2]],
    quaternion: [0, 0, 0, 1],
    stick: [0, 0],
    stickPressed: false,
    squeeze: opts.squeeze ?? 0,
    pinch: opts.pinch ?? opts.trigger ?? 0,
  };
}

function makeBridgeSim(walkerX: number, walkerZ: number): WalkSimulation {
  const sim = new WalkSimulation(config.seed, config.clock.tickHz);
  sim.state.areaId = '5';
  sim.state.stateId = 'bridge_near_ledge';
  sim.state.walker.x = walkerX;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = walkerZ;
  sim.state.walker.eyeY = -3.5 + config.walk.eyeHeightM;
  sim.state.walker.yaw = 0;
  sim.state.tools.inventory.torch.location = 'other_hand';
  sim.state.tools.inventory.torch.everPickedUp = true;
  sim.state.tools.inventory.torch.lit = true;
  sim.state.mechanisms.bridgeOilBasinLit = false;
  sim.state.mechanisms.bridgeChainPulled = false;
  sim.state.mechanisms.bridgeSwingProgress = 0;
  return sim;
}

describe('Job 494yd: Area 5 oil basin and pull chain require headset touch reach (controllers & tracked hands)', () => {
  for (const kind of ['controller', 'hand'] as const) {
    it(`${kind}: press at 3 m does NOT light oil basin`, () => {
      const simBasin = makeBridgeSim(1.25, -55.2);
      const stB = newSessionRigState();
      stB.closed.other = true;
      const idleB: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        right: makeHand(kind, [0.25, 1.0, -0.25]),
      };
      stepSessionFrame(simBasin, colliders, live, sn, stB, idleB, 1);
      const pressB: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { trigger: 1, squeeze: 1 }),
        right: makeHand(kind, [0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { trigger: 1, squeeze: 1 }),
      };
      const rB = stepSessionFrame(simBasin, colliders, live, sn, stB, pressB, 1);
      expect(simBasin.state.mechanisms.bridgeOilBasinLit).toBe(false);
      expect(rB.actions.some((a) => a.action === 'light_bridge_oil')).toBe(false);
    });

    it(`${kind}: press at 3 m does NOT pull bridge chain`, () => {
      const simChain = makeBridgeSim(-1.2, -55.4);
      simChain.state.mechanisms.bridgeOilBasinLit = true;
      const stC = newSessionRigState();
      stC.closed.other = true;
      const idleC: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        right: makeHand(kind, [0.25, 1.0, -0.25]),
      };
      stepSessionFrame(simChain, colliders, live, sn, stC, idleC, 1);
      const pressC: SessionSample = {
        head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
        left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        right: makeHand(kind, [0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { trigger: 1, squeeze: 1 }),
      };
      const rC = stepSessionFrame(simChain, colliders, live, sn, stC, pressC, 1);
      expect(simChain.state.mechanisms.bridgeChainPulled).toBe(false);
      expect(rC.actions.some((a) => a.action === 'pull_bridge_chain')).toBe(false);
    });

    it(`${kind}: empty hand press while lit torch is held away from basin does NOT light oil basin`, () => {
      const simBasin = makeBridgeSim(-1.75, -55.2);
      const stB = newSessionRigState();
      stB.closed.other = true;
      const localBasin: readonly [number, number, number] = [
        BRIDGE_SOLIDS.oilBasin.centre[0] - simBasin.state.walker.x,
        BRIDGE_SOLIDS.oilBasin.centre[1] - simBasin.state.walker.y + 0.25,
        BRIDGE_SOLIDS.oilBasin.centre[2] - simBasin.state.walker.z,
      ];
      stepSessionFrame(
        simBasin,
        colliders,
        live,
        sn,
        stB,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [0.7, 1.6, 0.3], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, localBasin),
        },
        1,
      );
      const rB = stepSessionFrame(
        simBasin,
        colliders,
        live,
        sn,
        stB,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [0.7, 1.6, 0.3], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, localBasin, kind === 'hand' ? { pinch: 1 } : { trigger: 1, squeeze: 1 }),
        },
        1,
      );
      expect(simBasin.state.mechanisms.bridgeOilBasinLit).toBe(false);
      expect(rB.actions.some((a) => a.action === 'light_bridge_oil')).toBe(false);
    });

    it(`${kind}: touching oil basin with lit torch lights it`, () => {
      const simBasin = makeBridgeSim(-1.75, -55.2);
      const stB = newSessionRigState();
      stB.closed.other = true;
      const localBasin: readonly [number, number, number] = [
        BRIDGE_SOLIDS.oilBasin.centre[0] - simBasin.state.walker.x,
        BRIDGE_SOLIDS.oilBasin.centre[1] - simBasin.state.walker.y + 0.25,
        BRIDGE_SOLIDS.oilBasin.centre[2] - simBasin.state.walker.z,
      ];
      const rB = stepSessionFrame(
        simBasin,
        colliders,
        live,
        sn,
        stB,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, localBasin, kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, [0.3, 1.1, -0.25]),
        },
        1,
      );
      expect(simBasin.state.mechanisms.bridgeOilBasinLit).toBe(true);
      expect(rB.actions.some((a) => a.action === 'light_bridge_oil')).toBe(true);
    });

    it(`${kind}: hand at pull chain pulls it`, () => {
      const simChain = makeBridgeSim(1.8, -55.4);
      const stC = newSessionRigState();
      stC.closed.other = true;
      const localChain: readonly [number, number, number] = [
        BRIDGE_SOLIDS.pullChain.centre[0] - simChain.state.walker.x,
        1.0,
        BRIDGE_SOLIDS.pullChain.centre[2] - simChain.state.walker.z,
      ];
      stepSessionFrame(
        simChain,
        colliders,
        live,
        sn,
        stC,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, localChain),
        },
        1,
      );
      const rC = stepSessionFrame(
        simChain,
        colliders,
        live,
        sn,
        stC,
        {
          head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
          left: makeHand(kind, [-0.25, 1.0, -0.25], kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
          right: makeHand(kind, localChain, kind === 'hand' ? { pinch: 1 } : { squeeze: 1 }),
        },
        1,
      );
      expect(simChain.state.mechanisms.bridgeChainPulled).toBe(true);
      expect(rC.actions.some((a) => a.action === 'pull_bridge_chain')).toBe(true);
    });
  }

  it('desktop keys stay unchanged at 3 m for oil basin and pull chain', () => {
    const simBasin = makeBridgeSim(1.25, -55.2);
    expect(interactLive(simBasin, live).action).toBe('light_bridge_oil');
    expect(simBasin.state.mechanisms.bridgeOilBasinLit).toBe(true);

    const simChain = makeBridgeSim(-1.2, -55.4);
    simChain.state.mechanisms.bridgeOilBasinLit = true;
    expect(interactLive(simChain, live).action).toBe('pull_bridge_chain');
    expect(simChain.state.mechanisms.bridgeChainPulled).toBe(true);
  });
});
