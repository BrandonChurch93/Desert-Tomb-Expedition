// Failing-first unit tests for pure Burial Chamber oil touch-light helper (Ruling 538rh, 494rd).
import { describe, expect, it } from 'vitest';
import { WalkSimulation } from '../../walk/simulation';
import { BURIAL_FIRE_TROUGHS } from './spec';
import {
  BURIAL_OIL_TOUCH_M,
  distanceToBurialOilTrough,
  tryTouchLightBurialOil,
} from './oilTouchLight';

function makeBurialSim(x = -0.25, z = -105.4, torchLoc: 'other_hand' | 'main_hand' | 'rides_at' = 'other_hand', lit = true) {
  const sim = new WalkSimulation();
  sim.state.walker.x = x;
  sim.state.walker.y = -3.5;
  sim.state.walker.z = z;
  sim.state.areaId = z <= -104.5 ? '8' : '7';
  sim.state.tools.inventory.torch.location = torchLoc;
  sim.state.tools.inventory.torch.lit = lit;
  return sim;
}

describe('Burial Chamber oil touch-light helper (494rd)', () => {
  it('computes 3D point-to-box distance to all three layout fire troughs and clears standing centre-aisle waist height', () => {
    expect(distanceToBurialOilTrough(BURIAL_FIRE_TROUGHS.leftShort.centre)).toBe(0);
    expect(distanceToBurialOilTrough(BURIAL_FIRE_TROUGHS.rightShort.centre)).toBe(0);
    expect(distanceToBurialOilTrough(BURIAL_FIRE_TROUGHS.backChannel.centre)).toBe(0);
    // Exact Step 3a playtest hand position beside leftShort trough: within BURIAL_OIL_TOUCH_M
    const dStep3a = distanceToBurialOilTrough([-0.25, -3.3, -105.75]);
    expect(dStep3a).toBeCloseTo(0.312, 3);
    expect(dStep3a).toBeLessThanOrEqual(BURIAL_OIL_TOUCH_M);
    // Standing upright in centre aisle with hand at waist height (-3.5 + 1.15 = -2.35): stays clear of accidental light
    const dWaistAisle = distanceToBurialOilTrough([0, -2.35, -106.5]);
    expect(dWaistAisle).toBeGreaterThan(BURIAL_OIL_TOUCH_M);
  });

  it('lights burial oil channel by touch alone at leftShort, rightShort, and backChannel with lit torch in either hand', () => {
    // 1. Left short trough (exact Step 3a tracked-hand position, torch in other_hand)
    const simLeft = makeBurialSim(-0.25, -105.4, 'other_hand', true);
    const resLeft = tryTouchLightBurialOil(simLeft, [-0.25, -3.3, -105.75]);
    expect(resLeft).toEqual({ action: 'light_burial_oil', detail: 'Lit burial chamber oil channel' });
    expect(simLeft.state.mechanisms.burialOilLit).toBe(true);
    expect(simLeft.state.visitedStates).toContain('burial_entry');
    expect(simLeft.state.visitedStates).toContain('burial_lit');

    // 2. Right short trough (torch in main_hand)
    const simRight = makeBurialSim(0.3, -106.5, 'main_hand', true);
    const resRight = tryTouchLightBurialOil(simRight, [0.55, -2.7, -106.5]);
    expect(resRight?.action).toBe('light_burial_oil');
    expect(simRight.state.mechanisms.burialOilLit).toBe(true);

    // 3. Back wall oil channel
    const simBack = makeBurialSim(0.0, -111.5, 'other_hand', true);
    const resBack = tryTouchLightBurialOil(simBack, [0.0, -2.7, -112.0]);
    expect(resBack?.action).toBe('light_burial_oil');
    expect(simBack.state.mechanisms.burialOilLit).toBe(true);
  });

  it('allows lighting from the Burial doorway entrance in Area 7, but blocks from deeper in Area 7', () => {
    const simDoor = makeBurialSim(-0.5, -104.3, 'other_hand', true);
    expect(tryTouchLightBurialOil(simDoor, [-0.8, -3.0, -105.2])?.action).toBe('light_burial_oil');
    expect(simDoor.state.mechanisms.burialOilLit).toBe(true);

    const simFar = makeBurialSim(0, -100.0, 'other_hand', true);
    expect(tryTouchLightBurialOil(simFar, [-0.812, -3.312, -106.5])).toBeNull();
    expect(simFar.state.mechanisms.burialOilLit).toBe(false);
  });

  it('returns null when torch is unlit, not held in a hand, already lit, or out of touch reach', () => {
    // Unlit torch
    const simUnlit = makeBurialSim(-0.25, -105.4, 'other_hand', false);
    expect(tryTouchLightBurialOil(simUnlit, [-0.812, -3.312, -106.5])).toBeNull();

    // Holstered torch (not in a hand)
    const simHolster = makeBurialSim(-0.25, -105.4, 'rides_at', true);
    expect(tryTouchLightBurialOil(simHolster, [-0.812, -3.312, -106.5])).toBeNull();

    // Out of touch reach (hand raised / in centre aisle)
    const simFarHand = makeBurialSim(0, -106.5, 'other_hand', true);
    expect(tryTouchLightBurialOil(simFarHand, [0, -2.35, -106.5])).toBeNull();
    expect(simFarHand.state.mechanisms.burialOilLit).toBe(false);

    // Already lit (idempotent)
    const simLit = makeBurialSim(-0.25, -105.4, 'other_hand', true);
    expect(tryTouchLightBurialOil(simLit, [-0.25, -3.3, -105.75])?.action).toBe('light_burial_oil');
    expect(tryTouchLightBurialOil(simLit, [-0.25, -3.3, -105.75])).toBeNull();
  });
});
