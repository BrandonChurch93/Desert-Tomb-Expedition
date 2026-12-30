import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import { WalkSimulation } from './simulation';
import {
  DROPPED_MASK_HAND_REACH_M,
  ESCAPE_CANYON_MISSING_MASK_TEXT,
  ESCAPE_CANYON_RETURNING_MASK_TEXT,
  formatSessionInteractionPrompt,
  interactLive,
  liveInteractionPrompts,
  liveNumbers,
  stepLiveTicks,
} from './live-step';
import {
  RESTART_WORDS_CONTROLLER,
  RESTART_WORDS_CONTROLLER_HANDS_FULL,
  RESTART_WORDS_HAND,
  RESTART_WORDS_HAND_HANDS_FULL,
  liveRestartPrompts,
} from './live-restart';
import { dropTool, markToolUnreachable, pickUpTool, stepToolSystem } from '../hands/tools';
import { tryFirePendingSessionMaskLift } from '../world/burial/pendingMaskLift';
import { buildLayoutColliders } from '../scenes/colliders';

function setupOpenSarcophagus(): WalkSimulation {
  const sim = new WalkSimulation();
  const s = sim.state;
  const m = s.mechanisms;
  m.doorSealBrushed = true;
  m.doorSunDiscFitted = true;
  m.doorSunDiscTurned = true;
  m.tombDoorOpenProgress = 1;
  m.pillarsFarDoorOpenProgress = 1;
  m.bridgeSwingProgress = 1;
  m.keyRoomGearsJammed = true;
  m.keyRoomDoorsLockedOpen = true;
  m.burialOilLit = true;
  m.burialOilFireProgress = 1;
  m.scorpionDefeated = true;
  m.sarcophagusUnlocked = true;
  m.sarcophagusLidOpenProgress = 1;
  s.areaId = '8';
  s.stateId = 'burial_lid_open';
  s.walker.x = 1.312;
  s.walker.y = -3.0;
  s.walker.z = -111.0;
  s.walker.eyeY = s.walker.y + 1.65;
  s.walker.yaw = Math.PI / 2;
  pickUpTool(s.tools, 'torch', 'main');
  s.tools.inventory.torch.lit = true;
  stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], 1.65, true);
  return sim;
}

describe('Order 384: escape first-visitor headset pass (hands-only and controllers)', () => {
  const live = liveNumbers(showcaseConfig);

  it('places the golden mask in the left (other) hand when lifted with the left hand in both hands-only and controllers', () => {
    for (const handKind of ['hand', 'controller'] as const) {
      const sim = setupOpenSarcophagus();
      const res = interactLive(sim, live, {
        hand: 'other',
        at: [0.4, -2.3, -111.1],
        useOnly: false,
        handKind,
      });
      expect(res.action).toBe('lift_mask');
      expect(sim.state.mechanisms.escapeActive).toBe(true);
      expect(sim.state.tools.inventory.mask.location).toBe('other_hand');
      expect(sim.state.tools.inventory.torch.location).toBe('main_hand');
    }
  });

  it('fires a remembered pending mask lift from the east side of the sarcophagus into the grabbing hand', () => {
    const sim = setupOpenSarcophagus();
    let ready = false;
    // Reach forward from the east side toward the open sarcophagus (clear of waist belt)
    const handAt: [number, number, number] = [0.85, -2.2, -111.0];
    const waitRes = interactLive(
      sim,
      live,
      { hand: 'other', at: handAt, useOnly: false, handKind: 'hand' },
      { canStartEscape: () => ready },
    );
    expect(waitRes.action).toBe('lift_mask_waiting');
    expect(sim.state.mechanisms.escapeActive).toBe(false);

    ready = true;
    const fired = tryFirePendingSessionMaskLift(
      sim,
      live.eyeHeightM,
      { main: false, other: true },
      (slot) => (slot === 'other' ? handAt : [1.5, -2.2, -111.0]),
      () => [-1, 0, 0],
      { canStartEscape: () => ready },
    );
    expect(fired?.action).toBe('lift_mask');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('other_hand');
    expect(sim.state.tools.inventory.torch.location).toBe('main_hand');
  });

  it('lets a standing or seated headset player pick up a golden mask dropped on dry ground without kneeling', () => {
    for (const handKind of ['hand', 'controller'] as const) {
      const sim = setupOpenSarcophagus();
      sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start', hand: 'other' });
      const s = sim.state;
      s.areaId = '1';
      s.walker.x = 0;
      s.walker.y = -1.2;
      s.walker.z = 16.0;
      s.walker.eyeY = s.walker.y + 1.65;
      dropTool(s.tools, 'mask', [0, -1.12, 16.0]);
      stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], 1.65, true);

      // Standing-height hand ~0.78 m above floor (outside 0.35 m HAND_REACH_M, inside DROPPED_MASK_HAND_REACH_M)
      const handAt: [number, number, number] = [0.2, -0.45, 15.7];
      const dist = Math.hypot(handAt[0] - 0, handAt[1] - -1.12, handAt[2] - 16.0);
      expect(dist).toBeGreaterThan(0.35);
      expect(dist).toBeLessThanOrEqual(DROPPED_MASK_HAND_REACH_M);

      const res = interactLive(sim, live, {
        hand: 'other',
        at: handAt,
        useOnly: false,
        handKind,
      });
      expect(res.action).toBe('pickup');
      expect(s.tools.inventory.mask.location).toBe('other_hand');
    }
  });

  it('shows a clear missing-mask prompt at the canyon approach/mouth instead of a silent dead end, then clears on finish', () => {
    const sim = setupOpenSarcophagus();
    sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start', hand: 'other' });
    const s = sim.state;
    s.areaId = '1';
    s.walker.x = 4.589;
    s.walker.y = -1.2;
    s.walker.z = 28.6;
    s.walker.eyeY = s.walker.y + 1.65;
    s.walker.yaw = Math.PI;
    dropTool(s.tools, 'mask', [0, -1.12, 16.0]);
    stepToolSystem(s.tools, 0, [s.walker.x, s.walker.y, s.walker.z], 1.65, true);

    for (const inputKind of ['hand', 'controller'] as const) {
      const prompts = liveInteractionPrompts(s, 1.65, true).map((m) =>
        formatSessionInteractionPrompt(m, true, inputKind),
      );
      expect(prompts.some((m) => m.text === ESCAPE_CANYON_MISSING_MASK_TEXT)).toBe(true);
    }

    // Unreachable mask shows returning text
    markToolUnreachable(s.tools, 'mask', [0, -1.12, 16.0]);
    const returningPrompts = liveInteractionPrompts(s, 1.65, true).map((m) =>
      formatSessionInteractionPrompt(m, true, 'hand'),
    );
    expect(returningPrompts.some((m) => m.text === ESCAPE_CANYON_RETURNING_MASK_TEXT)).toBe(true);

    // Once mask is back in hand and walker steps at z >= 28.5, escape_canyon_mouth triggers and missing-mask prompt clears
    pickUpTool(s.tools, 'mask', 'other');
    const colliders = buildLayoutColliders();
    stepLiveTicks(sim, colliders, live, { forward: 0, right: 0, turn: 0, run: false }, 1);
    expect(s.stateId).toBe('escape_canyon_mouth');
    expect(liveInteractionPrompts(s, 1.65, true).some((m) => m.text === ESCAPE_CANYON_MISSING_MASK_TEXT)).toBe(false);

    // End-of-game prompts match input mode with zero desktop key leakage
    const handFull = liveRestartPrompts(s, 1.65, true, 'hand');
    const ctrlFull = liveRestartPrompts(s, 1.65, true, 'controller');
    expect(handFull[0]?.text).toBe(RESTART_WORDS_HAND_HANDS_FULL);
    expect(ctrlFull[0]?.text).toBe(RESTART_WORDS_CONTROLLER_HANDS_FULL);

    dropTool(s.tools, 'torch', [4.5, -1.12, 28.5]);
    expect(liveRestartPrompts(s, 1.65, true, 'hand')[0]?.text).toBe(RESTART_WORDS_HAND);
    expect(liveRestartPrompts(s, 1.65, true, 'controller')[0]?.text).toBe(RESTART_WORDS_CONTROLLER);
  });

  it('places east- and west-side sarcophagus VR mask-lift prompts ahead over the rim instead of at the player head', () => {
    for (const side of [
      { x: 1.312, yaw: Math.PI / 2, expectPositiveX: true },
      { x: -1.312, yaw: -Math.PI / 2, expectPositiveX: false },
    ]) {
      const sim = setupOpenSarcophagus();
      sim.state.walker.x = side.x;
      sim.state.walker.z = -111.0;
      sim.state.walker.yaw = side.yaw;
      const prompts = liveInteractionPrompts(sim.state, 1.65, true).map((m) =>
        formatSessionInteractionPrompt(m, true, 'hand'),
      );
      const liftPrompt = prompts.find((m) => m.text === 'Pinch to lift golden mask');
      expect(liftPrompt).toBeDefined();
      const [px, , pz] = liftPrompt!.worldPosition;
      const horizDist = Math.hypot(px - side.x, pz - -111.0);
      expect(horizDist).toBeGreaterThanOrEqual(0.8);
      expect(horizDist).toBeLessThanOrEqual(1.6);
      if (side.expectPositiveX) {
        expect(px).toBeGreaterThan(0);
      } else {
        expect(px).toBeLessThan(0);
      }
    }
  });
});
