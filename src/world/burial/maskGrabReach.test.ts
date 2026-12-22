import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../../config/showcase.json';
import { WalkSimulation } from '../../walk/simulation';
import { HAND_REACH_M, interactLive, liveNumbers } from '../../walk/live-step';
import { BURIAL_MASK, BURIAL_SARCOPHAGUS } from './spec';
import {
  BURIAL_MASK_HAND_REACH_M,
  BURIAL_MASK_LID_OPEN_MIN,
  burialMaskGrabPoint,
  burialMaskHandReach,
} from './maskGrabReach';

describe('burial mask hand grab reach (494qw)', () => {
  it('widens only the mask reach to sarcophagus half-width + HAND_REACH_M without changing shared HAND_REACH_M', () => {
    expect(HAND_REACH_M).toBe(0.35);
    expect(BURIAL_MASK_HAND_REACH_M).toBeCloseTo(BURIAL_SARCOPHAGUS.boxSize[0] * 0.5 + HAND_REACH_M, 6);
    expect(BURIAL_MASK_HAND_REACH_M).toBeCloseTo(1.1, 6);
    expect(BURIAL_MASK_LID_OPEN_MIN).toBe(0.85);
    expect(burialMaskGrabPoint()).toEqual(BURIAL_MASK.centre);
  });

  it('accepts empty-hand squeeze and pinch from the standing spot beside the open sarcophagus', () => {
    const maskPos = burialMaskGrabPoint();

    // Natural 0.45 m forward reach from standing spot [-1.312, -3.0, -111.0] (0.93 m from mask)
    const pinchReach = burialMaskHandReach([-0.86, -2.18, -111.0], maskPos, 1.0, 'sarcophagus');
    expect(pinchReach.inReach).toBe(true);
    expect(pinchReach.distanceM).toBeCloseTo(0.927, 2);
    expect(pinchReach.effectiveReachM).toBe(BURIAL_MASK_HAND_REACH_M);

    // Controller squeeze at 0.98 m from mask (Ruling 538rh item 5)
    const squeezeReach = burialMaskHandReach([-0.92, -2.18, -111.0], maskPos, 1.0, 'sarcophagus');
    expect(squeezeReach.inReach).toBe(true);
    expect(squeezeReach.distanceM).toBeCloseTo(0.984, 2);

    // Shorter 0.30 m forward reach from [-1.312, -3.0, -111.0] (1.07 m from mask)
    const shortReach = burialMaskHandReach([-1.01, -2.18, -111.0], maskPos, 0.85, 'sarcophagus');
    expect(shortReach.inReach).toBe(true);
    expect(shortReach.distanceM).toBeCloseTo(1.069, 2);
  });

  it('rejects when the lid is shut, the mask is already lifted, or the hand is outside 1.10 m', () => {
    const maskPos = burialMaskGrabPoint();

    // Lid still sliding (< 0.85)
    expect(burialMaskHandReach([-0.86, -2.18, -111.0], maskPos, 0.84, 'sarcophagus').inReach).toBe(false);

    // Mask already lifted out of sarcophagus
    expect(burialMaskHandReach([-0.86, -2.18, -111.0], maskPos, 1.0, 'main_hand').inReach).toBe(false);
    expect(burialMaskHandReach([-0.86, -2.18, -111.0], maskPos, 1.0, 'other_hand').inReach).toBe(false);

    // Standing at the foot of the sarcophagus (2.77 m away)
    const atFoot = burialMaskHandReach([0, -2.18, -108.438], maskPos, 1.0, 'sarcophagus');
    expect(atFoot.inReach).toBe(false);
    expect(atFoot.distanceM).toBeGreaterThan(2.5);

    // Hand resting at waist at [-1.312, -2.10, -111.0] (1.38 m away — does not steal belt grabs)
    const atWaist = burialMaskHandReach([-1.312, -2.1, -111.0], maskPos, 1.0, 'sarcophagus');
    expect(atWaist.inReach).toBe(false);
    expect(atWaist.distanceM).toBeCloseTo(1.377, 2);
  });

  it('lifts the mask via interactLive at 0.93 m when clear of belt and exposes inReach=true at 0.30 m forward for src/walk wiring', () => {
    const nums = liveNumbers(showcaseConfig);

    const makeOpenBurialSim = () => {
      const sim = new WalkSimulation(showcaseConfig.seed);
      const s = sim.state;
      const m = s.mechanisms;
      s.areaId = '8';
      s.walker.x = -1.312;
      s.walker.y = -3.0;
      s.walker.z = -111.0;
      s.walker.yaw = -Math.PI / 2;
      m.burialOilLit = true;
      m.sarcophagusUnlocked = true;
      m.sarcophagusLidOpenProgress = 1.0;
      s.tools.inventory.torch.location = 'rides_at';
      s.tools.inventory.torch.lit = true;
      s.tools.torchHolderId = 'holder_sarcophagus';
      s.tools.inventory.prybar.location = 'rides_at';
      s.tools.inventory.key.location = 'rides_at';
      s.tools.positions.prybar = [-1.312, -2.1, -111.0];
      s.tools.positions.key = [-1.312, -2.1, -111.0];
      s.tools.positions.mask = [...BURIAL_MASK.centre];
      return sim;
    };

    // Clear of belt (0.45 m forward -> 0.46 m from waist, 0.93 m from mask): empty-hand squeeze/pinch lifts mask
    const simClear = makeOpenBurialSim();
    const resClear = interactLive(
      simClear,
      nums,
      { hand: 'main', at: [-0.86, -2.18, -111.0], useOnly: false },
      { canStartEscape: () => true },
    );
    expect(resClear.action).toBe('lift_mask');

    // Shorter 0.30 m forward reach (0.31 m from belt, 1.07 m from mask): mask helper reports inReach so src/walk can prioritize mask over waist tools
    const simBelt = makeOpenBurialSim();
    const handNearBelt: readonly [number, number, number] = [-1.01, -2.18, -111.0];
    const nearBeltCheck = burialMaskHandReach(
      handNearBelt,
      simBelt.state.tools.positions.mask,
      1.0,
      'sarcophagus',
    );
    expect(nearBeltCheck.inReach).toBe(true);
    expect(nearBeltCheck.distanceM).toBeLessThanOrEqual(BURIAL_MASK_HAND_REACH_M);
  });
});
