import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../../walk/simulation';
import { pickUpTool, lightWalkerTorch, dropTool } from '../../hands/tools';
import {
  PILLARS_TROUGH_TOUCH_M,
  distanceToPillarsOilTrough,
  tryTouchLightPillarsOil,
} from './oilTroughTouchUse';

function simAtPillars(opts: {
  x?: number;
  z?: number;
  areaId?: string;
  lit?: boolean;
  held?: 'main' | 'other' | 'ground';
} = {}): WalkSimulation {
  const sim = new WalkSimulation();
  sim.state.walker.x = opts.x ?? -1.8;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = opts.z ?? -29.6;
  sim.state.areaId = (opts.areaId ?? '4') as typeof sim.state.areaId;
  const held = opts.held ?? 'other';
  if (held === 'ground') {
    pickUpTool(sim.state.tools, 'torch', 'other');
    if (opts.lit ?? true) lightWalkerTorch(sim.state.tools);
    dropTool(sim.state.tools, 'torch', [-2.2, -3.5, -29.6]);
  } else {
    pickUpTool(sim.state.tools, 'torch', held);
    if (opts.lit ?? true) lightWalkerTorch(sim.state.tools);
  }
  return sim;
}

describe('tryTouchLightPillarsOil (Ruling 538rh / 494qx)', () => {
  it('measures 0 distance inside a trough and > touch radius from the centre aisle', () => {
    expect(distanceToPillarsOilTrough([-2.55, -2.85, -29.6])).toBe(0);
    expect(distanceToPillarsOilTrough([-1.9, -2.5, -29.6])).toBeLessThanOrEqual(PILLARS_TROUGH_TOUCH_M);
    expect(distanceToPillarsOilTrough([0, -2.4, -30.0])).toBeGreaterThan(PILLARS_TROUGH_TOUCH_M);
  });

  it('lights the oil troughs when the hand holding the lit torch touches the left trough', () => {
    const sim = simAtPillars();
    const res = tryTouchLightPillarsOil(sim, [-1.9, -2.5, -29.6]);
    expect(res).toEqual({
      action: 'light_pillars_oil',
      detail: 'Lit Hall of Pillars oil troughs',
    });
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
    expect(sim.state.stateId).toBe('pillars_lit');
  });

  it('lights the oil troughs when touching the right oil trough with the lit torch in main hand', () => {
    const sim = simAtPillars({ x: 1.8, z: -31.0, held: 'main' });
    const res = tryTouchLightPillarsOil(sim, [2.0, -2.5, -31.0]);
    expect(res?.action).toBe('light_pillars_oil');
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
  });

  it('allows lighting from the ramp doorway threshold (area 3) when the held torch reaches the trough', () => {
    const sim = simAtPillars({ x: -1.8, z: -28.4, areaId: '3' });
    const res = tryTouchLightPillarsOil(sim, [-2.0, -2.6, -28.7]);
    expect(res?.action).toBe('light_pillars_oil');
    expect(sim.state.mechanisms.pillarsOilLit).toBe(true);
  });

  it('returns null when troughs are already lit', () => {
    const sim = simAtPillars();
    expect(tryTouchLightPillarsOil(sim, [-1.9, -2.5, -29.6])?.action).toBe('light_pillars_oil');
    expect(tryTouchLightPillarsOil(sim, [-1.9, -2.5, -29.6])).toBeNull();
  });

  it('returns null when torch is unlit or not held in a hand', () => {
    const unlit = simAtPillars({ lit: false });
    expect(tryTouchLightPillarsOil(unlit, [-1.9, -2.5, -29.6])).toBeNull();
    expect(unlit.state.mechanisms.pillarsOilLit).toBe(false);

    const dropped = simAtPillars({ held: 'ground', lit: true });
    expect(tryTouchLightPillarsOil(dropped, [-2.2, -2.8, -29.6])).toBeNull();
    expect(dropped.state.mechanisms.pillarsOilLit).toBe(false);
  });

  it('returns null when hand is out of touch reach or walker is in the Treasury (area 4a)', () => {
    const far = simAtPillars({ x: 0, z: -30.0 });
    expect(tryTouchLightPillarsOil(far, [0, -2.4, -30.0])).toBeNull();
    expect(far.state.mechanisms.pillarsOilLit).toBe(false);

    const treasury = simAtPillars({ x: 4.5, z: -39.5, areaId: '4a' });
    expect(tryTouchLightPillarsOil(treasury, [2.5, -2.8, -39.5])).toBeNull();
    expect(treasury.state.mechanisms.pillarsOilLit).toBe(false);
  });
});
