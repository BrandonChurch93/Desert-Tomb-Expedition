import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildLayoutColliders } from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import {
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  nearestPillarsTroughPoint,
  PILLARS_TROUGH_SEGMENTS,
  withinPillarsTroughReach,
} from './live-step';
import {
  newSessionRigState,
  sessionNumbers,
  stepSessionFrame,
  type SessionHandSample,
  type SessionSample,
} from './session-input';

const ROOT = resolve(import.meta.dirname, '../..');
const config = JSON.parse(readFileSync(resolve(ROOT, 'config/showcase.json'), 'utf8'));
const live = liveNumbers(config);
const sn = sessionNumbers(config);
const colliders = buildLayoutColliders();

const ID_QUAT: readonly [number, number, number, number] = [0, 0, 0, 1];
const FLOOR_Y = -3.5;

function makeSimAt(x: number, z: number, areaId = '4'): WalkSimulation {
  const sim = new WalkSimulation();
  sim.state.areaId = areaId;
  sim.state.walker.x = x;
  sim.state.walker.y = FLOOR_Y;
  sim.state.walker.z = z;
  sim.state.walker.yaw = 0;
  sim.state.tools.inventory.torch.location = 'main_hand';
  sim.state.tools.inventory.torch.lit = true;
  sim.state.mechanisms.pillarsOilLit = false;
  return sim;
}

function makeInput(
  kind: 'controller' | 'hand',
  pos: readonly [number, number, number],
  press = 0,
): SessionHandSample {
  return {
    kind,
    position: [pos[0], pos[1], pos[2]],
    quaternion: ID_QUAT,
    squeeze: 0,
    pinch: press,
    stick: [0, 0],
    stickPressed: false,
  };
}

function makeSample(
  headPos: readonly [number, number, number],
  left: SessionHandSample | null,
  right: SessionHandSample | null,
): SessionSample {
  return {
    head: { position: [headPos[0], headPos[1], headPos[2]], quaternion: ID_QUAT },
    left,
    right,
  };
}

describe('Order 275 — Hall of Pillars oil troughs lightable anywhere along either trough', () => {
  it('derives floor-plan trough segments from the real Hall of Pillars oil trough geometry', () => {
    expect(PILLARS_TROUGH_SEGMENTS.map((s) => s.id)).toEqual([
      'oil_trough_left',
      'oil_trough_right_near',
      'oil_trough_right_far',
    ]);
    expect(nearestPillarsTroughPoint(1.8, -33.0)).toMatchObject({ x: 2.55, z: -33.0 });
    expect(nearestPillarsTroughPoint(1.8, -46.0)).toMatchObject({ x: 2.55, z: -46.0 });
    expect(nearestPillarsTroughPoint(-1.8, -48.0)).toMatchObject({ x: -2.55, z: -48.0 });
  });

  it('desktop: shows prompt and lights oil beside the right trough at mid-length and far down both troughs', () => {
    const spots: readonly (readonly [string, number, number, number])[] = [
      ['right trough near mid-length (Tester spot)', 1.8, -33.0, 2.55],
      ['right trough far mid-length', 1.8, -46.0, 2.55],
      ['right trough far end', 1.8, -51.5, 2.55],
      ['left trough mid-length', -1.8, -40.5, -2.55],
      ['left trough far end', -1.8, -51.5, -2.55],
    ];

    for (const [label, x, z, expectedPromptX] of spots) {
      const sim = makeSimAt(x, z);
      expect(withinPillarsTroughReach(x, z), label).toBe(true);

      const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM);
      const troughPrompt = prompts.find((p) => p.text === 'E: Light oil trough');
      expect(troughPrompt, `${label}: prompt visible`).toBeDefined();
      expect(troughPrompt!.worldPosition[0], `${label}: prompt X on nearest trough`).toBeCloseTo(expectedPromptX, 2);
      expect(troughPrompt!.worldPosition[2], `${label}: prompt Z beside player`).toBeCloseTo(z, 2);

      const res = interactLive(sim, live);
      expect(res?.action, `${label}: E lights oil`).toBe('light_pillars_oil');
      expect(sim.state.mechanisms.pillarsOilLit, `${label}: pillarsOilLit`).toBe(true);
    }
  });

  it('desktop: does not show prompt or light oil at spots away from both troughs', () => {
    const farSpots: readonly (readonly [string, number, number, string])[] = [
      ['center aisle away from both troughs', 0.0, -40.0, '4'],
      ['center aisle mid-hall', 0.0, -46.0, '4'],
      ['mid entry ramp', 0.0, -22.0, '3'],
      ['Treasury room behind right trough', 5.2, -39.75, '4'],
    ];

    for (const [label, x, z, areaId] of farSpots) {
      const sim = makeSimAt(x, z, areaId);
      expect(withinPillarsTroughReach(x, z), label).toBe(false);

      const prompts = liveInteractionPrompts(sim.state, live.eyeHeightM);
      expect(prompts.some((p) => p.text === 'E: Light oil trough'), `${label}: no prompt`).toBe(false);

      const res = interactLive(sim, live);
      expect(res?.action, `${label}: E does not light oil`).not.toBe('light_pillars_oil');
      expect(sim.state.mechanisms.pillarsOilLit, `${label}: stays unlit`).toBe(false);
    }
  });

  it.each(['controller', 'hand'] as const)(
    'headset (%s): trigger/pinch beside right trough at mid-length lights oil; center aisle does not',
    (kind) => {
      // Standing beside right trough at mid-length (+1.8, -46.0), holding lit torch at waist height (farther than 0.65 m touch box).
      const nearSim = makeSimAt(1.8, -46.0);
      const nearRig = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.6, 0];
      const waistRight: readonly [number, number, number] = [-0.2, 1.1, -0.2];
      // Frame 1: unpressed baseline
      stepSessionFrame(nearSim, colliders, live, sn, nearRig, makeSample(head, null, makeInput(kind, waistRight, 0)), 1);
      expect(nearSim.state.mechanisms.pillarsOilLit).toBe(false);
      // Frame 2: trigger/pinch press lights oil from beside right trough
      stepSessionFrame(nearSim, colliders, live, sn, nearRig, makeSample(head, null, makeInput(kind, waistRight, 1)), 1);
      expect(nearSim.state.mechanisms.pillarsOilLit).toBe(true);

      // Standing in the center aisle away from both troughs (0.0, -40.0): press must NOT light oil.
      const farSim = makeSimAt(0.0, -40.0);
      const farRig = newSessionRigState();
      stepSessionFrame(farSim, colliders, live, sn, farRig, makeSample(head, null, makeInput(kind, waistRight, 0)), 1);
      stepSessionFrame(farSim, colliders, live, sn, farRig, makeSample(head, null, makeInput(kind, waistRight, 1)), 1);
      expect(farSim.state.mechanisms.pillarsOilLit).toBe(false);
    },
  );

  it.each(['controller', 'hand'] as const)(
    'headset (%s): direct torch touch beside right trough at mid-length lights oil without pressing',
    (kind) => {
      const sim = makeSimAt(1.8, -46.0);
      const rig = newSessionRigState();
      const head: readonly [number, number, number] = [0, 1.6, 0];
      // Walker at (1.8, -3.5, -46.0); hand offset (+0.65, 0.55, 0) puts world hand at (2.45, -2.95, -46.0), inside right trough!
      const touchRight: readonly [number, number, number] = [0.65, 0.55, 0];
      stepSessionFrame(sim, colliders, live, sn, rig, makeSample(head, null, makeInput(kind, touchRight, 0)), 1);
      expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    },
  );
});
