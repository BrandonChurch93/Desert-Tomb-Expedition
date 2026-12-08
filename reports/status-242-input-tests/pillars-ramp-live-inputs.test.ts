/**
 * Status 242 — Focused deterministic fixture input tests against main 2081411151dfce502414d89ea6c6616c2fbeb4a5.
 *
 * Clearly distinguished from live play:
 *   Each test starts from a disclosed fixture placing the walker and carried tool state directly,
 *   then applies ONLY ordinary live-play inputs (`interactLive`, `stepLiveTicks`) and checks
 *   actual returned actions and resulting mechanism/danger flags and counters.
 *
 * No browser, no full journey, no Hall-to-ledge walk, no render, no speculative fixes.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WalkSimulation } from './simulation';
import { interactLive, liveNumbers, stepLiveTicks, type LiveHand } from './live-step';
import { lightWalkerTorch, pickUpTool } from '../hands/tools';
import { areaIdAtPosition, buildLayoutColliders, floorHeightAt } from '../scenes/colliders';

const config = JSON.parse(readFileSync(resolve(process.cwd(), 'config/showcase.json'), 'utf8'));
const N = liveNumbers(config);
const COLLIDERS = buildLayoutColliders();
const IDLE = { forward: 0, right: 0, turn: 0, run: false } as const;

interface FixtureTraceRecord {
  caseId: string;
  fixture: {
    walkerStart: [number, number, number];
    areaId: string;
    carriedTool: 'torch_unlit' | 'torch_lit' | 'prybar' | 'none';
  };
  inputs: string[];
  actualActions: Array<{ action: string; detail: string }>;
  result: {
    tick: number;
    areaId: string;
    walker: { x: number; y: number; z: number };
    pillarsOilLit: boolean;
    pillarsOilFireProgress: number;
    rampBrazierLit: boolean;
    dartStonePressed: boolean;
    dartsFired: boolean;
    setBackCount: number;
    lastSetBackId: string | null;
  };
}

const TRACE: FixtureTraceRecord[] = [];

function makeFixture(
  x: number,
  z: number,
  carriedTool: 'torch_unlit' | 'torch_lit' | 'prybar' | 'none',
): { sim: WalkSimulation; start: [number, number, number]; areaId: string } {
  const sim = new WalkSimulation(config.seed);
  const s = sim.state;
  const y = floorHeightAt(x, z);
  s.walker.x = x;
  s.walker.y = y;
  s.walker.z = z;
  s.walker.eyeY = y + N.eyeHeightM;
  s.walker.yaw = 0;
  s.walker.pitch = 0;
  s.areaId = areaIdAtPosition(x, z);

  if (carriedTool === 'torch_unlit') {
    pickUpTool(s.tools, 'torch', 'other');
  } else if (carriedTool === 'torch_lit') {
    pickUpTool(s.tools, 'torch', 'other');
    lightWalkerTorch(s.tools);
  } else if (carriedTool === 'prybar') {
    pickUpTool(s.tools, 'prybar', 'main');
  }
  return { sim, start: [x, Number(y.toFixed(4)), z], areaId: s.areaId };
}

function snap(sim: WalkSimulation): FixtureTraceRecord['result'] {
  const s = sim.state;
  return {
    tick: s.tick,
    areaId: s.areaId,
    walker: {
      x: Number(s.walker.x.toFixed(4)),
      y: Number(s.walker.y.toFixed(4)),
      z: Number(s.walker.z.toFixed(4)),
    },
    pillarsOilLit: s.mechanisms.pillarsOilLit,
    pillarsOilFireProgress: Number(s.mechanisms.pillarsOilFireProgress.toFixed(4)),
    rampBrazierLit: s.mechanisms.rampBrazierLit,
    dartStonePressed: s.mechanisms.dartStonePressed,
    dartsFired: s.mechanisms.dartsFired,
    setBackCount: s.danger.setBackCount,
    lastSetBackId: s.danger.lastSetBack?.id ?? null,
  };
}

function flushTraceIfRequested(): void {
  const outPath = process.env.STATUS_242_TRACE_OUT;
  if (!outPath) return;
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        kind: 'deterministic-fixture-input-tests',
        note: 'Fixture tests (not live play or full journey); ordinary live-step inputs applied after disclosed fixture placement.',
        targetCommit: '2081411151dfce502414d89ea6c6616c2fbeb4a5',
        tickHz: N.tickHz,
        cases: TRACE,
      },
      null,
      2,
    ),
  );
}

describe('Status 242 · Hall oil troughs (Area 4 · pillars) ordinary input tests', () => {
  // Left oil trough: centre [-2.55, -3.15, -40.5], size [0.6, 0.7, 23.0] -> inner edge x = -2.25, z in [-52.0, -29.0]
  // state-table.json light_pillars_oil_troughs position: [-1.9, -3.5, -29.6]

  it('1a. unlit carried torch within reach of Hall oil trough does NOT light oil', () => {
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'torch_unlit');
    const a1 = interactLive(sim, N);
    const hand: LiveHand = { hand: 'other', at: [-2.35, -2.85, -29.6], useOnly: true };
    const a2 = interactLive(sim, N, hand);
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 60);
    const res = snap(sim);
    TRACE.push({
      caseId: 'hall_oil_unlit_torch_in_reach',
      fixture: { walkerStart: start, areaId, carriedTool: 'torch_unlit' },
      inputs: ['interactLive(desktop)', 'interactLive(hand@[-2.35,-2.85,-29.6])', 'stepLiveTicks(idle, 60)'],
      actualActions: [a1, a2],
      result: res,
    });
    flushTraceIfRequested();
    expect(res.pillarsOilLit).toBe(false);
    expect(res.pillarsOilFireProgress).toBe(0);
  });

  it('1b. lit carried torch at wrong distance (hall centre & outside hall in ramp) does NOT light oil', () => {
    // Centre of Hall aisle [0, -3.5, -40.5]: 2.25 m from trough inner edges; also in ramp [0, -2.5, -20.0]
    const fCenter = makeFixture(0.0, -40.5, 'torch_lit');
    const aCenter = interactLive(fCenter.sim, N);
    stepLiveTicks(fCenter.sim, COLLIDERS, N, IDLE, 60);
    const resCenter = snap(fCenter.sim);
    TRACE.push({
      caseId: 'hall_oil_lit_torch_wrong_distance_aisle_center',
      fixture: { walkerStart: fCenter.start, areaId: fCenter.areaId, carriedTool: 'torch_lit' },
      inputs: ['interactLive(desktop)', 'stepLiveTicks(idle, 60)'],
      actualActions: [aCenter],
      result: resCenter,
    });

    const fRamp = makeFixture(0.0, -20.0, 'torch_lit');
    const aRamp = interactLive(fRamp.sim, N);
    stepLiveTicks(fRamp.sim, COLLIDERS, N, IDLE, 60);
    const resRamp = snap(fRamp.sim);
    TRACE.push({
      caseId: 'hall_oil_lit_torch_wrong_distance_in_ramp',
      fixture: { walkerStart: fRamp.start, areaId: fRamp.areaId, carriedTool: 'torch_lit' },
      inputs: ['interactLive(desktop)', 'stepLiveTicks(idle, 60)'],
      actualActions: [aRamp],
      result: resRamp,
    });
    flushTraceIfRequested();

    expect(resCenter.pillarsOilLit).toBe(false);
    expect(resCenter.pillarsOilFireProgress).toBe(0);
    expect(resRamp.pillarsOilLit).toBe(false);
    expect(resRamp.pillarsOilFireProgress).toBe(0);
  });

  it('1c. lit carried torch within reach of Hall oil trough lights oil and advances fire progress', () => {
    const { sim, start, areaId } = makeFixture(-1.9, -29.6, 'torch_lit');
    const a1 = interactLive(sim, N);
    const hand: LiveHand = { hand: 'other', at: [-2.35, -2.85, -29.6], useOnly: true };
    const a2 = interactLive(sim, N, hand);
    // 6.0 s = 360 ticks for pillarsOilFireProgress to reach 1.0 in stepMechanisms
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 360);
    const res = snap(sim);
    TRACE.push({
      caseId: 'hall_oil_lit_torch_in_reach',
      fixture: { walkerStart: start, areaId, carriedTool: 'torch_lit' },
      inputs: ['interactLive(desktop)', 'interactLive(hand@[-2.35,-2.85,-29.6])', 'stepLiveTicks(idle, 360)'],
      actualActions: [a1, a2],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.pillarsOilLit).toBe(true);
    expect(res.pillarsOilFireProgress).toBe(1);
  });
});

describe('Status 242 · Ramp brazier (Area 3 · ramp) ordinary input tests', () => {
  // Brazier on tripod: centre [1.85, -0.136, -5.324], fire point [1.85, 0.434, -5.396]
  // state-table.json light_ramp_brazier position: [1.0, -0.62, -4.961]

  it('2a. unlit carried torch within reach of ramp brazier does NOT light brazier', () => {
    const { sim, start, areaId } = makeFixture(1.0, -4.961, 'torch_unlit');
    const a1 = interactLive(sim, N);
    const hand: LiveHand = { hand: 'other', at: [1.85, 0.434, -5.396], useOnly: true };
    const a2 = interactLive(sim, N, hand);
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 30);
    const res = snap(sim);
    TRACE.push({
      caseId: 'ramp_brazier_unlit_torch_in_reach',
      fixture: { walkerStart: start, areaId, carriedTool: 'torch_unlit' },
      inputs: ['interactLive(desktop)', 'interactLive(hand@[1.85,0.434,-5.396])', 'stepLiveTicks(idle, 30)'],
      actualActions: [a1, a2],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.rampBrazierLit).toBe(false);
  });

  it('2b. lit carried torch at wrong distance (foot of ramp) does NOT light brazier', () => {
    const { sim, start, areaId } = makeFixture(0.0, -26.0, 'torch_lit');
    const a1 = interactLive(sim, N);
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 30);
    const res = snap(sim);
    TRACE.push({
      caseId: 'ramp_brazier_lit_torch_wrong_distance',
      fixture: { walkerStart: start, areaId, carriedTool: 'torch_lit' },
      inputs: ['interactLive(desktop)', 'stepLiveTicks(idle, 30)'],
      actualActions: [a1],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.rampBrazierLit).toBe(false);
  });

  it('2c. lit carried torch within reach of ramp brazier lights brazier', () => {
    const { sim, start, areaId } = makeFixture(1.0, -4.961, 'torch_lit');
    const a1 = interactLive(sim, N);
    const hand: LiveHand = { hand: 'other', at: [1.85, 0.434, -5.396], useOnly: true };
    const a2 = interactLive(sim, N, hand);
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 30);
    const res = snap(sim);
    TRACE.push({
      caseId: 'ramp_brazier_lit_torch_in_reach',
      fixture: { walkerStart: start, areaId, carriedTool: 'torch_lit' },
      inputs: ['interactLive(desktop)', 'interactLive(hand@[1.85,0.434,-5.396])', 'stepLiveTicks(idle, 30)'],
      actualActions: [a1, a2],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.rampBrazierLit).toBe(true);
  });
});

describe('Status 242 · Ramp pressure stone (Area 3 · ramp) ordinary input tests', () => {
  // Raised trap stone: centre [0.45, -0.914, -7.797], size [1.4, 0.12, 0.9] -> x in [-0.25, 1.15], z in [-8.247, -7.347]

  it('3a. walking off the pressure stone (left clear lane x = -1.2) does NOT press stone or fire darts', () => {
    const { sim, start, areaId } = makeFixture(-1.2, -6.5, 'none');
    // Walk forward past z = -8.5 without crossing x in [-0.25, 1.15]
    stepLiveTicks(sim, COLLIDERS, N, { forward: 1, right: 0, turn: 0, run: false }, 120);
    const res = snap(sim);
    TRACE.push({
      caseId: 'pressure_stone_walk_off_stone_left_lane',
      fixture: { walkerStart: start, areaId, carriedTool: 'none' },
      inputs: ['stepLiveTicks(forward=1, 120 ticks)'],
      actualActions: [],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.walker.z).toBeLessThan(-8.5);
    expect(res.dartStonePressed).toBe(false);
    expect(res.dartsFired).toBe(false);
    expect(res.setBackCount).toBe(0);
  });

  it('3b. walking ONTO the pressure stone, holding 60 ticks (1.0 s), and walking off triggers stone press, darts, and sb_ramp_dart set-back', () => {
    const { sim, start, areaId } = makeFixture(0.45, -6.5, 'none');
    // 1. Walk forward onto stone centre (z = -7.797 is 1.297 m ahead; at 1.4 m/s ~56 ticks)
    stepLiveTicks(sim, COLLIDERS, N, { forward: 1, right: 0, turn: 0, run: false }, 56);
    const onStone = snap(sim);
    // 2. Hold standing on the stone for 60 ticks (1.0 s duration)
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 60);
    const afterHold = snap(sim);
    // 3. Walk forward off the stone past z = -9.0 (60 ticks)
    stepLiveTicks(sim, COLLIDERS, N, { forward: 1, right: 0, turn: 0, run: false }, 60);
    const afterWalkOff = snap(sim);

    TRACE.push({
      caseId: 'pressure_stone_walk_on_hold_60ticks_and_off',
      fixture: { walkerStart: start, areaId, carriedTool: 'none' },
      inputs: [
        `stepLiveTicks(forward=1, 56 ticks -> pos [${onStone.walker.x},${onStone.walker.z}], pressed=${onStone.dartStonePressed}, fired=${onStone.dartsFired}, sb=${onStone.setBackCount})`,
        `stepLiveTicks(idle, 60 ticks / 1.0s hold -> pos [${afterHold.walker.x},${afterHold.walker.z}], pressed=${afterHold.dartStonePressed}, fired=${afterHold.dartsFired}, sb=${afterHold.setBackCount})`,
        `stepLiveTicks(forward=1, 60 ticks walk off -> pos [${afterWalkOff.walker.x},${afterWalkOff.walker.z}], pressed=${afterWalkOff.dartStonePressed}, fired=${afterWalkOff.dartsFired}, sb=${afterWalkOff.setBackCount})`,
      ],
      actualActions: [],
      result: afterWalkOff,
    });
    flushTraceIfRequested();

    expect(afterWalkOff.dartStonePressed).toBe(true);
    expect(afterWalkOff.dartsFired).toBe(true);
    expect(afterWalkOff.setBackCount).toBeGreaterThanOrEqual(1);
    expect(afterWalkOff.lastSetBackId).toBe('sb_ramp_dart');
  });

  it('3c. pressing pressure stone from safe distance with carried prybar triggers stone and darts without set-back', () => {
    const { sim, start, areaId } = makeFixture(0.45, -6.5, 'prybar');
    const a1 = interactLive(sim, N);
    const hand: LiveHand = { hand: 'main', at: [0.45, -0.914, -7.797], useOnly: true };
    const a2 = interactLive(sim, N, hand);
    stepLiveTicks(sim, COLLIDERS, N, IDLE, 60);
    const res = snap(sim);
    TRACE.push({
      caseId: 'pressure_stone_prybar_interact_safe_distance',
      fixture: { walkerStart: start, areaId, carriedTool: 'prybar' },
      inputs: ['interactLive(desktop)', 'interactLive(hand@[0.45,-0.914,-7.797])', 'stepLiveTicks(idle, 60)'],
      actualActions: [a1, a2],
      result: res,
    });
    flushTraceIfRequested();

    expect(res.dartStonePressed).toBe(true);
    expect(res.dartsFired).toBe(true);
    expect(res.setBackCount).toBe(0);
  });
});
