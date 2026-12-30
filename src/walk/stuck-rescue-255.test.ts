import { describe, expect, it } from 'vitest';
import config from '../../config/showcase.json';
import {
  areaIdAtPosition,
  buildLayoutColliders,
  fallsIntoBridgeShaft,
  floorHeightAt,
  resolveHorizontalCollision,
  syncEscapeFallenColumnColliders,
} from '../scenes/colliders';
import { WalkSimulation } from './simulation';
import { liveInteractionPrompts, liveNumbers } from './live-step';
import { WALK_STATE_TABLE } from './state-table';
import type { SessionHandSample, SessionSample } from './session-input';
import {
  ALL_RESCUE_DOORWAY_SPECS,
  applyStuckRescue,
  isOutdoorRescueArea,
  isStuckHintActive,
  keyHoldAsksRescue,
  newStuckRescueState,
  observeDoorwayCrossing,
  observeStuckProgress,
  RESCUE_HOLD_MS,
  RESCUE_HOLD_TICKS,
  RESCUE_WORDS_CONTROLLER,
  RESCUE_WORDS_DESKTOP,
  RESCUE_WORDS_HAND,
  RESCUE_WORDS_OUTDOOR_CONTROLLER,
  RESCUE_WORDS_OUTDOOR_DESKTOP,
  RESCUE_WORDS_OUTDOOR_HAND,
  sessionAsksRescue,
  STUCK_HINT_HOLD_TICKS,
  STUCK_TRIGGER_TICKS,
  stuckRescueHintPrompts,
} from './stuck-rescue';

const KEY_OR_MOUSE_RE = /\b([EQKRF]\s*:|WASD|Arrows?|Shift|Space|Mouse|click|Hold R)\b/i;

function makeHand(
  kind: 'controller' | 'hand',
  over: Partial<SessionHandSample> = {},
): SessionHandSample {
  return {
    kind,
    position: [0, 1.2, -0.3],
    quaternion: [0, 0, 0, 1],
    squeeze: 0,
    pinch: 0,
    middlePinch: 0,
    stick: [0, 0],
    stickPressed: false,
    ...over,
  };
}

function makeSample(
  left: SessionHandSample | null,
  right: SessionHandSample | null,
): SessionSample {
  return {
    head: { position: [0, 1.6, 0], quaternion: [0, 0, 0, 1] },
    left,
    right,
  };
}

describe('Order 255 Item 2: hide "Q: Stand torch in holder" in canyon during escape', () => {
  it('hides the holder prompt in the canyon when escapeActive is true', () => {
    const sim = new WalkSimulation();
    sim.state.areaId = '2';
    sim.state.mechanisms.escapeActive = true;
    sim.state.walker.x = 0.2;
    sim.state.walker.y = 0;
    sim.state.walker.z = 1.6;
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;
    const prompts = liveInteractionPrompts(sim.state, 1.6, false, liveNumbers(config));
    expect(prompts.some((p) => p.text.includes('Stand torch in holder'))).toBe(false);
  });

  it('still shows "Q: Stand torch in holder" near the door-seal holder on the way in', () => {
    const sim = new WalkSimulation();
    sim.state.areaId = '2';
    sim.state.mechanisms.escapeActive = false;
    sim.state.walker.x = 0.2;
    sim.state.walker.y = 0;
    sim.state.walker.z = 1.6;
    sim.state.tools.inventory.torch.location = 'other_hand';
    sim.state.tools.inventory.torch.lit = true;
    const prompts = liveInteractionPrompts(sim.state, 1.6, false, liveNumbers(config));
    expect(prompts.some((p) => p.text === 'Q: Stand torch in holder')).toBe(true);
  });
});

describe('Order 255 Item 1: stuck-player rescue anywhere in the tomb', () => {
  it('every rescue doorway spec is clear of colliders (way in and escape) and never over the bridge shaft', () => {
    const colsWayIn = buildLayoutColliders();
    const colsEscape = buildLayoutColliders();
    syncEscapeFallenColumnColliders(colsEscape, true, 6);

    for (const spec of ALL_RESCUE_DOORWAY_SPECS) {
      const y = floorHeightAt(spec.x, spec.z);
      const actualArea = areaIdAtPosition(spec.x, spec.z);
      const rIn = resolveHorizontalCollision(spec.x, y, spec.z, 0.35, 1.75, colsWayIn);
      const rEsc = resolveHorizontalCollision(spec.x, y, spec.z, 0.35, 1.75, colsEscape);
      expect(actualArea, `${spec.label} area`).toBe(spec.areaId);
      expect(Math.hypot(rIn.x - spec.x, rIn.z - spec.z), `${spec.label} way-in: ${rIn.collidedWith.join(',')}`).toBeLessThan(1e-4);
      expect(Math.hypot(rEsc.x - spec.x, rEsc.z - spec.z), `${spec.label} escape: ${rEsc.collidedWith.join(',')}`).toBeLessThan(1e-4);
      expect(fallsIntoBridgeShaft(spec.x, spec.z, 1, 2), `${spec.label} bridge shaft`).toBe(false);
    }
  });

  it('works in every area (1..8 and 4a) during both way-in and escape, preserving all progress and carried items', () => {
    const testSpots: Array<{ areaId: string; x: number; z: number }> = [
      { areaId: '1', x: 20, z: 45 },
      { areaId: '2', x: 1.5, z: 12 },
      { areaId: '3', x: 1.2, z: -15 },
      { areaId: '4', x: -3.2, z: -40 },
      { areaId: '4a', x: 8.5, z: -40 },
      { areaId: '5', x: 0.5, z: -58 },
      { areaId: '6', x: 1.0, z: -68 },
      { areaId: '7', x: 2.2, z: -85 },
      { areaId: '8', x: 1.5, z: -110 },
    ];

    for (const escapeActive of [false, true]) {
      for (const spot of testSpots) {
        const sim = new WalkSimulation();
        const rescue = newStuckRescueState();
        const s = sim.state;
        s.mechanisms.escapeActive = escapeActive;
        s.mechanisms.pillarsOilLit = true;
        s.mechanisms.sunBeamHitsSeal = true;
        s.mechanisms.bridgeChainPulled = true;
        s.mechanisms.scorpionDefeated = true;
        s.tools.inventory.torch.location = 'other_hand';
        s.tools.inventory.torch.lit = true;
        s.tools.inventory.prybar.location = 'main_hand';
        s.tools.inventory.key.location = 'rides_at';
        s.tools.inventory.mask.location = escapeActive ? 'main_hand' : 'sarcophagus';
        s.walker.x = spot.x;
        s.walker.y = floorHeightAt(spot.x, spot.z);
        s.walker.z = spot.z;
        s.walker.yaw = 1.23;
        s.walker.pitch = -0.5;
        s.areaId = spot.areaId;

        const target = applyStuckRescue(rescue, s);
        expect(target, `area ${spot.areaId} escape=${escapeActive}`).not.toBeNull();
        expect(s.areaId).toBe(spot.areaId);
        expect(s.walker.x).toBeCloseTo(target!.x, 5);
        expect(s.walker.y).toBeCloseTo(target!.y, 5);
        expect(s.walker.z).toBeCloseTo(target!.z, 5);
        expect(s.walker.yaw).toBeCloseTo(target!.yaw, 5);
        expect(s.walker.pitch).toBe(0);
        // Progress and carried items are completely preserved
        expect(s.mechanisms.escapeActive).toBe(escapeActive);
        expect(s.mechanisms.pillarsOilLit).toBe(true);
        expect(s.mechanisms.sunBeamHitsSeal).toBe(true);
        expect(s.mechanisms.bridgeChainPulled).toBe(true);
        expect(s.mechanisms.scorpionDefeated).toBe(true);
        expect(s.tools.inventory.torch.location).toBe('other_hand');
        expect(s.tools.inventory.torch.lit).toBe(true);
        expect(s.tools.inventory.key.location).toBe('rides_at');
        expect(s.tools.inventory.mask.location).toBe(escapeActive ? 'main_hand' : 'sarcophagus');
      }
    }
  });

  it('tracks doorway crossings and rescues to the nearest path point facing forward (Order 416)', () => {
    const sim = new WalkSimulation();
    const rescue = newStuckRescueState();
    const s = sim.state;

    // Cross 3 -> 4 (way in): doorway crossing is recorded, and Hold R returns to nearest path point facing -Z
    s.walker.x = 0; s.walker.z = -30;
    observeDoorwayCrossing(rescue, '3', s);
    expect(rescue.lastDoorway?.z).toBeCloseTo(-29.5, 4);
    s.walker.x = -3.8; s.walker.z = -41; // stuck in Pillars pocket
    const from3 = applyStuckRescue(rescue, s)!;
    expect(from3.x).toBeCloseTo(0, 4);
    expect(from3.z).toBeCloseTo(-41, 4);
    expect(from3.yaw).toBeCloseTo(0, 4); // facing -Z into Pillars

    // Cross 4 -> 4a (into Treasury): Hold R returns to nearest Treasury path point facing +X
    s.walker.x = 6.5; s.walker.z = -39.75;
    observeDoorwayCrossing(rescue, '4', s);
    expect(rescue.lastDoorway?.x).toBeCloseTo(6.0, 4);
    s.walker.x = 7.2; s.walker.z = -38.8;
    const in4a = applyStuckRescue(rescue, s)!;
    expect(in4a.areaId).toBe('4a');
    expect(in4a.x).toBeCloseTo(7.2, 4);
    expect(in4a.z).toBeCloseTo(-39.75, 4);
    expect(in4a.yaw).toBeCloseTo(-Math.PI / 2, 4); // facing +X into Treasury

    // Cross 5 -> 4 (during night escape): Hold R returns to nearest path point facing +Z toward exit
    s.mechanisms.escapeActive = true;
    s.walker.x = 0; s.walker.z = -52;
    observeDoorwayCrossing(rescue, '5', s);
    expect(rescue.lastDoorway?.z).toBeCloseTo(-51.8, 4);
    s.walker.x = -3.8; s.walker.z = -41;
    const from5 = applyStuckRescue(rescue, s)!;
    expect(from5.x).toBeCloseTo(0, 4);
    expect(from5.z).toBeCloseTo(-41, 4);
    expect(from5.yaw).toBeCloseTo(Math.PI, 4); // facing +Z toward exit
  });

  it('triggers on desktop hold R, controller right thumbstick hold, and tracked-hands both middle-finger pinch hold; disabled at walk end', () => {
    const sim = new WalkSimulation();
    sim.state.areaId = '4';
    sim.state.walker.z = -35;

    // 1. Desktop: hold R
    const rDesktop = newStuckRescueState();
    expect(keyHoldAsksRescue(rDesktop, false, sim.state, true, RESCUE_HOLD_TICKS - 1)).toBe(false);
    expect(keyHoldAsksRescue(rDesktop, false, sim.state, true, 1)).toBe(true);
    // Holding without releasing does not fire again
    expect(keyHoldAsksRescue(rDesktop, false, sim.state, true, RESCUE_HOLD_TICKS)).toBe(false);
    // Releasing and holding again fires again
    expect(keyHoldAsksRescue(rDesktop, false, sim.state, false, 1)).toBe(false);
    expect(keyHoldAsksRescue(rDesktop, false, sim.state, true, RESCUE_HOLD_TICKS)).toBe(true);

    // 2. Controller: right thumbstick held (left thumbstick run does NOT trigger)
    const rCtrl = newStuckRescueState();
    const leftRunSample = makeSample(makeHand('controller', { stickPressed: true }), makeHand('controller', { stickPressed: false }));
    expect(sessionAsksRescue(rCtrl, false, sim.state, leftRunSample, RESCUE_HOLD_TICKS * 2)).toBe(false);
    const rightPressSample = makeSample(makeHand('controller'), makeHand('controller', { stickPressed: true }));
    expect(sessionAsksRescue(rCtrl, false, sim.state, rightPressSample, RESCUE_HOLD_TICKS - 1)).toBe(false);
    expect(sessionAsksRescue(rCtrl, false, sim.state, rightPressSample, 1)).toBe(true);
    expect(sessionAsksRescue(rCtrl, false, sim.state, rightPressSample, RESCUE_HOLD_TICKS)).toBe(false);

    // 3. Tracked hands: both middle pinches held (single hand middle pinch does NOT trigger)
    const rHand = newStuckRescueState();
    const oneHandTurn = makeSample(makeHand('hand', { middlePinch: 1 }), makeHand('hand', { middlePinch: 0 }));
    expect(sessionAsksRescue(rHand, false, sim.state, oneHandTurn, RESCUE_HOLD_TICKS * 2)).toBe(false);
    const bothPinch = makeSample(makeHand('hand', { middlePinch: 1 }), makeHand('hand', { middlePinch: 1 }));
    expect(sessionAsksRescue(rHand, false, sim.state, bothPinch, RESCUE_HOLD_TICKS - 1)).toBe(false);
    expect(sessionAsksRescue(rHand, false, sim.state, bothPinch, 1)).toBe(true);

    // 4. Disabled at walk end state so Ruling 538tq full restart owns Hold R / end hold
    sim.state.stateId = WALK_STATE_TABLE.endStateId;
    expect(keyHoldAsksRescue(newStuckRescueState(), true, sim.state, true, RESCUE_HOLD_TICKS * 2)).toBe(false);
    expect(sessionAsksRescue(newStuckRescueState(), true, sim.state, rightPressSample, RESCUE_HOLD_TICKS * 2)).toBe(false);
    expect(sessionAsksRescue(newStuckRescueState(), true, sim.state, bothPinch, RESCUE_HOLD_TICKS * 2)).toBe(false);
    expect(applyStuckRescue(newStuckRescueState(), sim.state)).toBeNull();
  });

  it('shows a one-line hint after pushing without moving for a few seconds (desktop, controller, and hands wording) and clears on movement or rescue', () => {
    const sim = new WalkSimulation();
    const rescue = newStuckRescueState();
    sim.state.areaId = '4';
    sim.state.walker.x = -3.8;
    sim.state.walker.y = -3.5;
    sim.state.walker.z = -41.0;

    // Not stuck yet
    observeStuckProgress(rescue, sim.state, true, STUCK_TRIGGER_TICKS - 10);
    expect(isStuckHintActive(rescue)).toBe(false);
    expect(stuckRescueHintPrompts(rescue, sim.state, 1.6, false)).toHaveLength(0);

    // Crosses threshold -> hint shows in all 3 modes with real eyeHeightM
    observeStuckProgress(rescue, sim.state, true, 10);
    expect(isStuckHintActive(rescue)).toBe(true);

    const desktopMsg = stuckRescueHintPrompts(rescue, sim.state, 1.6, false, 'controller');
    const ctrlMsg = stuckRescueHintPrompts(rescue, sim.state, 1.42, true, 'controller');
    const handMsg = stuckRescueHintPrompts(rescue, sim.state, 1.38, true, 'hand');

    expect(desktopMsg).toHaveLength(1);
    expect(desktopMsg[0]!.text).toBe(RESCUE_WORDS_DESKTOP);

    expect(ctrlMsg).toHaveLength(1);
    expect(ctrlMsg[0]!.text).toBe(RESCUE_WORDS_CONTROLLER);
    expect(ctrlMsg[0]!.text).not.toMatch(KEY_OR_MOUSE_RE);
    expect(ctrlMsg[0]!.worldPosition[1]).toBeCloseTo(sim.state.walker.y + 1.42 - 0.35, 4);

    expect(handMsg).toHaveLength(1);
    expect(handMsg[0]!.text).toBe(RESCUE_WORDS_HAND);
    expect(handMsg[0]!.text).not.toMatch(KEY_OR_MOUSE_RE);
    expect(handMsg[0]!.worldPosition[1]).toBeCloseTo(sim.state.walker.y + 1.38 - 0.35, 4);

    // Moving free clears the hint immediately
    sim.state.walker.x = -3.0;
    observeStuckProgress(rescue, sim.state, true, 1);
    expect(isStuckHintActive(rescue)).toBe(false);
    expect(stuckRescueHintPrompts(rescue, sim.state, 1.6, false)).toHaveLength(0);

    // Re-trigger and confirm rescue clears the hint
    observeStuckProgress(rescue, sim.state, true, STUCK_TRIGGER_TICKS);
    expect(isStuckHintActive(rescue)).toBe(true);
    applyStuckRescue(rescue, sim.state);
    expect(isStuckHintActive(rescue)).toBe(false);
  });

  it('Order 335: uses outdoor "to the path" wording at Dig Camp and Tomb Front, and indoor "to the doorway" inside, matching across desktop, controllers, and hands', () => {
    expect(isOutdoorRescueArea('1')).toBe(true);
    expect(isOutdoorRescueArea('2')).toBe(true);
    for (const id of ['3', '4', '4a', '5', '6', '7', '8']) {
      expect(isOutdoorRescueArea(id), `indoor area ${id}`).toBe(false);
    }

    const outdoorSpots = [
      { label: 'Dig Camp tent/crates', x: 25.0, z: 55.0 },
      { label: 'Tomb Front right statue pocket', x: 3.3, z: 1.3 },
    ];
    for (const spot of outdoorSpots) {
      const sim = new WalkSimulation();
      const rescue = newStuckRescueState();
      sim.state.walker.x = spot.x;
      sim.state.walker.y = floorHeightAt(spot.x, spot.z);
      sim.state.walker.z = spot.z;
      sim.state.areaId = areaIdAtPosition(spot.x, spot.z);
      observeStuckProgress(rescue, sim.state, true, STUCK_TRIGGER_TICKS);

      const desktop = stuckRescueHintPrompts(rescue, sim.state, 1.6, false, 'controller');
      const ctrl = stuckRescueHintPrompts(rescue, sim.state, 1.5, true, 'controller');
      const hand = stuckRescueHintPrompts(rescue, sim.state, 1.5, true, 'hand');

      expect(desktop[0]!.text, `${spot.label} desktop`).toBe(RESCUE_WORDS_OUTDOOR_DESKTOP);
      expect(ctrl[0]!.text, `${spot.label} controller`).toBe(RESCUE_WORDS_OUTDOOR_CONTROLLER);
      expect(hand[0]!.text, `${spot.label} hand`).toBe(RESCUE_WORDS_OUTDOOR_HAND);
      expect(ctrl[0]!.text).not.toMatch(KEY_OR_MOUSE_RE);
      expect(hand[0]!.text).not.toMatch(KEY_OR_MOUSE_RE);
      expect(desktop[0]!.text).not.toMatch(/doorway/i);
      expect(ctrl[0]!.text).not.toMatch(/doorway/i);
      expect(hand[0]!.text).not.toMatch(/doorway/i);
    }
  });

  it('Order 335: holding R in the Tomb Front right-statue pocket keeps the hint up until rescue fires and moves the player onto the clear court path', () => {
    const sim = new WalkSimulation();
    const rescue = newStuckRescueState();
    const s = sim.state;
    const cols = buildLayoutColliders();
    s.walker.x = 3.3;
    s.walker.y = floorHeightAt(3.3, 1.3);
    s.walker.z = 1.3;
    s.areaId = areaIdAtPosition(s.walker.x, s.walker.z);

    observeStuckProgress(rescue, s, true, STUCK_TRIGGER_TICKS);
    expect(isStuckHintActive(rescue)).toBe(true);

    // Holding R (even on slow software-rendered frames with few ticks/s) must NOT expire the hint early
    // and must trigger rescue once RESCUE_HOLD_MS wall time elapses.
    let triggered = false;
    for (let frame = 0; frame < 6; frame++) {
      observeStuckProgress(rescue, s, false, 4, true);
      expect(isStuckHintActive(rescue)).toBe(true);
      if (keyHoldAsksRescue(rescue, false, s, true, 4, 250)) {
        triggered = true;
        break;
      }
    }
    expect(triggered).toBe(true);
    expect(RESCUE_HOLD_MS).toBeLessThanOrEqual(1000);

    const beforeX = s.walker.x;
    const beforeZ = s.walker.z;
    const target = applyStuckRescue(rescue, s);
    expect(target).not.toBeNull();
    expect(Math.hypot(s.walker.x - beforeX, s.walker.z - beforeZ)).toBeGreaterThan(2.0);
    expect(isStuckHintActive(rescue)).toBe(false);

    // Target spot on the Tomb Front court path is clear of colliders
    const r = resolveHorizontalCollision(s.walker.x, s.walker.y, s.walker.z, 0.35, 1.75, cols);
    expect(Math.hypot(r.x - s.walker.x, r.z - s.walker.z)).toBeLessThan(1e-4);
    expect(s.areaId).toBe('2');
    // Also verify hint would have expired if NOT holding rescue
    observeStuckProgress(rescue, s, true, STUCK_TRIGGER_TICKS);
    observeStuckProgress(rescue, s, false, STUCK_HINT_HOLD_TICKS, false);
    expect(isStuckHintActive(rescue)).toBe(false);
  });
});
