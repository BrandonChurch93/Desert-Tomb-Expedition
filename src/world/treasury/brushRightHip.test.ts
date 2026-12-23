import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { holsterTool, pickUpTool } from '../../hands/tools';
import { buildLayoutColliders } from '../../scenes/colliders';
import {
  HAND_REACH_M,
  RIDING_SLOT_OFFSETS,
  interactLive,
  liveNumbers,
  ridingToolWorldPosition,
  stepLiveTicks,
} from '../../walk/live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from '../../walk/session-input';
import { WalkSimulation } from '../../walk/simulation';
import { TREASURY_AREA_ID } from './spec';

const LIVE = liveNumbers(showcaseConfig);
const SESSION = sessionNumbers(showcaseConfig);
const COLLIDERS = buildLayoutColliders();
const EYE_H = LIVE.eyeHeightM;
const FLOOR_Y = -3.5;
const RIDE_HEIGHT_M = 0.9;
const IDENTITY_Q = [0, 0, 0, 1] as const;

function dist3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function makeHand(
  kind: 'hand' | 'controller',
  pos: readonly [number, number, number],
  active: boolean,
): SessionHandSample {
  return {
    kind,
    position: [pos[0], pos[1], pos[2]],
    quaternion: IDENTITY_Q,
    squeeze: kind === 'controller' && active ? 1 : 0,
    pinch: kind === 'hand' && active ? 1 : 0,
    stick: [0, 0],
    stickPressed: false,
  };
}

function prepareTreasurySimWithKeyAndBrush(): WalkSimulation {
  const sim = new WalkSimulation(42);
  sim.state.walker.x = 8.0;
  sim.state.walker.y = FLOOR_Y;
  sim.state.walker.z = -41.35;
  sim.state.walker.eyeY = FLOOR_Y + EYE_H;
  sim.state.walker.yaw = 0;
  sim.state.areaId = TREASURY_AREA_ID;

  // Put both key and brush riding at their belt/hip slots; keep other belt tools out of the way
  // (torch/prybar/disc untouched on ground so hip grabs isolate key vs brush).
  pickUpTool(sim.state.tools, 'key', 'main');
  holsterTool(sim.state.tools, 'key');
  pickUpTool(sim.state.tools, 'brush', 'main');
  holsterTool(sim.state.tools, 'brush');
  stepLiveTicks(sim, COLLIDERS, LIVE, { forward: 0, right: 0, turn: 0, run: false }, 1);
  return sim;
}

describe('brush rear-right hip placement (Rulings 538sk / 538so, Job 494tr)', () => {
  it('measures rear-right hip geometry: strictly nearer waist centre than key, key-to-brush gap > HAND_REACH_M, Group B poses clear', () => {
    expect(RIDING_SLOT_OFFSETS.key).toEqual({ right: -0.16, forward: 0.08 });
    expect(RIDING_SLOT_OFFSETS.brush).toEqual({ right: 0.155, forward: -0.085 });

    const waistCentre: [number, number, number] = [0, RIDE_HEIGHT_M, 0];
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const walker = { x: 0, y: 0, z: 0, yaw };
      const keyPos = ridingToolWorldPosition(walker, 'key', waistCentre);
      const brushPos = ridingToolWorldPosition(walker, 'brush', waistCentre);

      const dKeyWaist = dist3(keyPos, waistCentre);
      const dBrushWaist = dist3(brushPos, waistCentre);
      const gap = dist3(keyPos, brushPos);

      // Condition 1: brush strictly nearer waist centre than key (no tie)
      expect(dBrushWaist).toBeCloseTo(0.17678, 4);
      expect(dKeyWaist).toBeCloseTo(0.17889, 4);
      expect(dBrushWaist).toBeLessThan(dKeyWaist);

      // Condition 2: key-to-brush gap strictly over HAND_REACH_M (0.350 m)
      expect(gap).toBeCloseTo(0.35560, 4);
      expect(gap).toBeGreaterThan(HAND_REACH_M);
    }

    // Group B forward-right poses (yaw = 0) stay strictly outside HAND_REACH_M of the rear-right brush slot
    const brushLocal = ridingToolWorldPosition({ x: 0, y: 0, z: 0, yaw: 0 }, 'brush', waistCentre);
    const groupB: Array<{ label: string; pos: [number, number, number]; expected: number }> = [
      { label: 'bridge-mechanics / hands-carry', pos: [0.25, 1.0, -0.25], expected: 0.36225 },
      { label: 'hands-followup gears', pos: [0.2, 1.1, -0.35], expected: 0.48088 },
      { label: 'out-of-reach bridge drop', pos: [0.3, 0.9, -0.3], expected: 0.41140 },
    ];
    for (const g of groupB) {
      const d = dist3(brushLocal, g.pos);
      expect(d).toBeCloseTo(g.expected, 4);
      expect(d).toBeGreaterThan(HAND_REACH_M);
    }
  });

  it('desktop keys: unchanged — brushes Treasury north relief wall cleanly with key still riding', () => {
    const sim = prepareTreasurySimWithKeyAndBrush();
    expect(sim.state.tools.inventory.key.location).toBe('rides_at');
    expect(sim.state.tools.inventory.brush.location).toBe('rides_at');

    const res = interactLive(sim, LIVE);
    expect(res.action).toBe('brush_treasury_wall');
    expect(sim.state.mechanisms.treasuryWallBrushed).toBe(true);
    expect(sim.state.tools.inventory.key.location).toBe('rides_at');
  });

  for (const kind of ['controller', 'hand'] as const) {
    it(`${kind}: left hip takes key and never brush; right hip takes brush and never key; brush clears Treasury relief wall`, () => {
      // 1. Left hip takes key and never brush (even on a second press after key is drawn)
      {
        const sim = prepareTreasurySimWithKeyAndBrush();
        const rig = newSessionRigState();
        const idleSample: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
          left: makeHand(kind, [-0.16, RIDE_HEIGHT_M, -0.08], false),
          right: makeHand(kind, [0.45, 1.15, -0.45], false),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, idleSample, 1);

        // Press at left hip -> takes key
        const leftPress: SessionSample = {
          ...idleSample,
          left: makeHand(kind, [-0.16, RIDE_HEIGHT_M, -0.08], true),
        };
        const r1 = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, leftPress, 1);
        expect(r1.actions.some((a) => a.action === 'pickup')).toBe(true);
        expect(sim.state.tools.inventory.key.location).toBe('other_hand');
        expect(sim.state.tools.inventory.brush.location).toBe('rides_at');

        // Release far from hip? No — release at hip would holster key; test second press with right hand at left hip while key is held
        const secondPressAtLeftHip: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
          left: makeHand(kind, [-0.45, 1.15, -0.45], true),
          right: makeHand(kind, [-0.16, RIDE_HEIGHT_M, -0.08], true),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, secondPressAtLeftHip, 1);
        expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
      }

      // 2. Right rear hip takes brush and never key (even on a second press after brush is drawn), then brushes Treasury relief wall
      {
        const sim = prepareTreasurySimWithKeyAndBrush();
        const rig = newSessionRigState();
        const idleSample: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
          left: makeHand(kind, [-0.45, 1.15, -0.45], false),
          right: makeHand(kind, [0.155, RIDE_HEIGHT_M, 0.085], false),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, idleSample, 1);

        // Press at rear-right hip -> takes brush, never key
        const rightPress: SessionSample = {
          ...idleSample,
          right: makeHand(kind, [0.155, RIDE_HEIGHT_M, 0.085], true),
        };
        const r1 = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, rightPress, 1);
        expect(r1.actions.some((a) => a.action === 'pickup')).toBe(true);
        expect(sim.state.tools.inventory.brush.location).toBe('main_hand');
        expect(sim.state.tools.inventory.key.location).toBe('rides_at');

        // Second press at rear-right hip with left hand while brush is already held -> still never takes key
        const secondPressAtRightHip: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
          left: makeHand(kind, [0.155, RIDE_HEIGHT_M, 0.085], true),
          right: makeHand(kind, [0.45, 1.15, 0.2], true),
        };
        stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, secondPressAtRightHip, 1);
        expect(sim.state.tools.inventory.key.location).toBe('rides_at');
        expect(sim.state.tools.inventory.brush.location).toBe('main_hand');

        // Move the held brush into the Treasury north relief wall face (z = -42.195, y = -2.2) -> brushes directly via session hand motion
        expect(sim.state.mechanisms.treasuryWallBrushed).toBe(false);
        const sweepWall: SessionSample = {
          head: { position: [0, EYE_H, 0], quaternion: IDENTITY_Q },
          left: makeHand(kind, [-0.45, 1.15, -0.45], false),
          right: makeHand(kind, [0.1, 1.35, -0.75], true),
        };
        const rWall = stepSessionFrame(sim, COLLIDERS, LIVE, SESSION, rig, sweepWall, 1);
        expect(rWall.actions.some((a) => a.action === 'brush_treasury_wall')).toBe(true);
        expect(sim.state.mechanisms.treasuryWallBrushed).toBe(true);
        expect(sim.state.tools.inventory.brush.location).toBe('main_hand');
        expect(sim.state.tools.inventory.key.location).toBe('rides_at');
      }
    });
  }

  it('Ruling 538sw: tracked hand at walker-local (right +0.20, forward -0.35, dy -0.03) picks up the stowed brush', () => {
    const sim = prepareTreasurySimWithKeyAndBrush();
    // Place walker at the treasury-chest.test.ts pose facing +x (yaw = -pi/2)
    sim.state.walker.x = 10.0;
    sim.state.walker.y = FLOOR_Y;
    sim.state.walker.z = -40.162;
    sim.state.walker.eyeY = FLOOR_Y + EYE_H;
    sim.state.walker.yaw = -Math.PI / 2;

    // Facing +x: forward = (+1, 0, 0), right = (0, 0, +1).
    // Walker-local (right +0.20, forward -0.35, dy -0.03 relative to RIDE_HEIGHT_M) -> world [9.65, -2.63, -39.962].
    const waistPos: [number, number, number] = [sim.state.walker.x, sim.state.walker.y + RIDE_HEIGHT_M, sim.state.walker.z];
    const brushPos = ridingToolWorldPosition(sim.state.walker, 'brush', waistPos);
    const oldFarHand: [number, number, number] = [
      sim.state.walker.x - 0.35,
      sim.state.walker.y + RIDE_HEIGHT_M - 0.03,
      sim.state.walker.z + 0.2,
    ];
    const d = dist3(brushPos, oldFarHand);
    expect(d).toBeCloseTo(0.270463, 5);
    expect(d).toBeLessThan(HAND_REACH_M);

    expect(sim.state.tools.inventory.brush.location).toBe('rides_at');
    const res = interactLive(sim, LIVE, { hand: 'main', at: oldFarHand });
    expect(res.action).toBe('pickup');
    expect(sim.state.tools.inventory.brush.location).toBe('main_hand');
    expect(sim.state.tools.inventory.key.location).toBe('rides_at');
  });
});
