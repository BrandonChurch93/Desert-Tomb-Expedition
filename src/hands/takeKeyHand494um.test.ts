import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { pickUpTool, stepToolSystem } from './tools';
import { buildLayoutColliders } from '../scenes/colliders';
import { interactLive, liveNumbers } from '../walk/live-step';
import { newSessionRigState, sessionNumbers, stepSessionFrame, type SessionSample } from '../walk/session-input';
import { WalkSimulation } from '../walk/simulation';
import { KEYROOM_PEDESTAL } from '../world/keyroom/spec';

const live = liveNumbers(showcaseConfig);
const sess = sessionNumbers(showcaseConfig);
const colliders = buildLayoutColliders();

function worldToLocal(sim: WalkSimulation, w: readonly [number, number, number]): [number, number, number] {
  const s = sim.state;
  const dx = w[0] - s.walker.x;
  const dy = w[1] - s.walker.y;
  const dz = w[2] - s.walker.z;
  const cy = Math.cos(s.walker.yaw);
  const sy = Math.sin(s.walker.yaw);
  return [dx * cy - dz * sy, dy, dx * sy + dz * cy];
}

function makeSample(
  kind: 'controller' | 'hand',
  leftPos: [number, number, number],
  rightPos: [number, number, number],
  leftGrab: number,
  rightGrab: number,
): SessionSample {
  return {
    head: { position: [0, live.eyeHeightM, 0], quaternion: [0, 0, 0, 1] },
    left: {
      kind,
      position: leftPos,
      quaternion: [0, 0, 0, 1],
      squeeze: kind === 'controller' ? leftGrab : 0,
      pinch: kind === 'hand' ? leftGrab : 0,
      stick: [0, 0],
      stickPressed: false,
    },
    right: {
      kind,
      position: rightPos,
      quaternion: [0, 0, 0, 1],
      squeeze: kind === 'controller' ? rightGrab : 0,
      pinch: kind === 'hand' ? rightGrab : 0,
      stick: [0, 0],
      stickPressed: false,
    },
  };
}

describe('Job 494um: left-hand take_key keeps lit torch in right hand without dropping', () => {
  const keyPos = KEYROOM_PEDESTAL.keyCenter;

  it('desktop keys: taking key while torch is in main_hand keeps torch in main_hand and drops nothing', () => {
    const sim = new WalkSimulation(42);
    const s = sim.state;
    s.areaId = '6';
    s.walker.x = KEYROOM_PEDESTAL.center[0];
    s.walker.y = -3.5;
    s.walker.z = -67.3;
    s.walker.yaw = 0;
    pickUpTool(s.tools, 'torch', 'main');
    s.tools.inventory.torch.lit = true;
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);

    const res = interactLive(sim, live);
    expect(res.action).toBe('take_key');
    expect(s.mechanisms.keyTaken).toBe(true);
    expect(s.tools.inventory.torch.location).toBe('main_hand');
    expect(s.tools.inventory.torch.lit).toBe(true);
    expect(s.tools.inventory.key.location).toBe('rides_at');
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`${kind}: left-hand grab & release at key pedestal keeps lit torch in right hand with zero drop`, () => {
      const sim = new WalkSimulation(42);
      const s = sim.state;
      s.areaId = '6';
      s.walker.x = KEYROOM_PEDESTAL.center[0];
      s.walker.y = -3.5;
      s.walker.z = -67.3;
      s.walker.yaw = 0;
      pickUpTool(s.tools, 'torch', 'main');
      s.tools.inventory.torch.lit = true;
      stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], live.eyeHeightM, true);

      const st = newSessionRigState();
      const keyLocal = worldToLocal(sim, keyPos);
      const rightIdle: [number, number, number] = [0.25, 1.15, -0.35];

      // Establish right hand holding lit torch, left hand open at pedestal
      stepSessionFrame(sim, colliders, live, sess, st, makeSample(kind, keyLocal, rightIdle, 0, 1), 1);
      expect(s.tools.inventory.torch.location).toBe('main_hand');

      // Left hand grabs key while right hand keeps holding torch
      const grabRes = stepSessionFrame(sim, colliders, live, sess, st, makeSample(kind, keyLocal, rightIdle, 1, 1), 1);
      expect(grabRes.actions.some((a) => a.action === 'take_key')).toBe(true);
      expect(s.mechanisms.keyTaken).toBe(true);
      expect(s.tools.inventory.torch.location).toBe('main_hand');
      expect(s.tools.inventory.torch.lit).toBe(true);
      expect(s.tools.inventory.key.location).toBe('rides_at');

      // Left hand releases at pedestal — nothing dropped, torch stays in right hand
      const relRes = stepSessionFrame(sim, colliders, live, sess, st, makeSample(kind, keyLocal, rightIdle, 0, 1), 1);
      expect(relRes.actions.some((a) => a.action.includes('drop'))).toBe(false);
      expect(s.tools.inventory.torch.location).toBe('main_hand');
      expect(s.tools.inventory.torch.lit).toBe(true);
      expect(s.tools.inventory.key.location).toBe('rides_at');
    });
  }
});
