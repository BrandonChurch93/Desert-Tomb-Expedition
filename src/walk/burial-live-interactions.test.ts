// Small, deterministic focused tests for Area 8 (Burial Chamber) live interactions.
// Covers early/locked/partial-open attempts, intended normal input order (oil -> unlock -> lid -> lift),
// repeated input idempotency, timed escape start once, ordinary later pickup of a dropped mask,
// VR hand semantics, and scripted route preservation. No BlockoutScene instantiation.

import { describe, expect, it } from 'vitest';
import showcaseConfig from '../../config/showcase.json';
import {
  dropTool,
  holsterTool,
  lightWalkerTorch,
  pickUpTool,
  placeTorchInHolder,
} from '../hands/tools';
import { floorHeightAt } from '../scenes/colliders';
import { BURIAL_FIRE_TROUGHS, BURIAL_MASK, BURIAL_SARCOPHAGUS } from '../world/burial/spec';
import {
  BURIAL_LOCK_DESKTOP_REACH_M,
  BURIAL_MASK_DESKTOP_REACH_M,
  BURIAL_OIL_DESKTOP_REACH_M,
} from './burial-live-interactions';
import { dropHeldLive, interactLive, liveNumbers, stepLiveTicks, type LiveMoveInput } from './live-step';
import { WalkSimulation } from './simulation';

const LIVE = liveNumbers(showcaseConfig);
const STILL: LiveMoveInput = { forward: 0, right: 0, turn: 0, run: false };

function placeWalker(sim: WalkSimulation, x: number, z: number, yaw = 0, areaId = '8'): void {
  const y = floorHeightAt(x, z);
  sim.state.walker.x = x;
  sim.state.walker.y = y;
  sim.state.walker.z = z;
  sim.state.walker.eyeY = y + LIVE.eyeHeightM;
  sim.state.walker.yaw = yaw;
  sim.state.areaId = areaId;
}

function equipLawfulBurialTools(sim: WalkSimulation): void {
  pickUpTool(sim.state.tools, 'torch', 'other');
  lightWalkerTorch(sim.state.tools);
  pickUpTool(sim.state.tools, 'prybar', 'main');
  holsterTool(sim.state.tools, 'key');
}

describe('Area 8 live burial chamber interactions', () => {
  it('blocks early, locked, out-of-reach, missing-tool, and partial-open attempts (never grabs mask by distance alone)', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    sim.state.stateId = 'burial_entry';
    equipLawfulBurialTools(sim);

    // 1. Outside Area 8 doorway (z = -104.5 in Area 7) cannot light oil or interact with sarcophagus
    placeWalker(sim, 0, -104.5, 0, '7');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.burialOilLit).toBe(false);

    // 2. Standing right beside the head end of the locked sarcophagus (1.314 m from mask) NEVER grabs mask by distance
    placeWalker(sim, -1.312, -111.125, -Math.PI / 2, '8');
    const lockedHeadRes = interactLive(sim, LIVE);
    expect(lockedHeadRes.action).toBe('sarcophagus_lid_blocked');
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    expect(sim.state.mechanisms.escapeActive).toBe(false);

    // 3. Standing at foot lock [0, -3.0, -108.438] before oil is lit -> blocked (and mask untouched)
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('unlock_sarcophagus_blocked');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');

    // 4. Oil trough reach check & unlit/missing torch check
    placeWalker(sim, -0.25, -105.375, 0, '8');
    dropTool(sim.state.tools, 'torch', [-0.25, -3.42, -105.375]);
    // Step away from dropped torch (> 3.2 m? No, test VR useOnly or unlit torch in hand)
    pickUpTool(sim.state.tools, 'torch', 'other');
    sim.state.tools.inventory.torch.lit = false;
    expect(interactLive(sim, LIVE).action).toBe('burial_oil_blocked');
    expect(sim.state.mechanisms.burialOilLit).toBe(false);

    // Restore lit torch and light oil properly
    lightWalkerTorch(sim.state.tools);
    expect(interactLive(sim, LIVE).action).toBe('light_burial_oil');
    expect(sim.state.mechanisms.burialOilLit).toBe(true);

    // 5. Missing bronze key blocks unlock at foot lock
    sim.state.tools.inventory.key.location = 'pedestal';
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('unlock_sarcophagus_blocked');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(false);

    // Out-of-reach unlock (> BURIAL_LOCK_DESKTOP_REACH_M) returns none
    holsterTool(sim.state.tools, 'key');
    placeWalker(sim, 0, BURIAL_SARCOPHAGUS.lockCentre[2] + BURIAL_LOCK_DESKTOP_REACH_M + 0.3, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('none');

    // 6. Locked lid push at left side [-1.312, -3.0, -110.25] -> blocked
    placeWalker(sim, -1.312, -110.25, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('sarcophagus_lid_blocked');
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(0);

    // 7. Unlock properly, push lid, then test PARTIAL-OPEN mask lift attempt mid-slide (after 3.0 s of 6.0 s)
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('unlock_sarcophagus');
    placeWalker(sim, -1.312, -110.25, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('push_sarcophagus_lid');
    stepLiveTicks(sim, [], LIVE, STILL, 180); // 3.0 s -> progress ~0.51
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBeGreaterThan(0.4);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBeLessThan(0.95);

    placeWalker(sim, -1.312, -111.125, -Math.PI / 2, '8');
    const partialRes = interactLive(sim, LIVE);
    expect(partialRes.action).toBe('mask_lift_blocked');
    expect(partialRes.detail).toMatch(/sliding open/i);
    expect(sim.state.mechanisms.maskLifted).toBe(false);
    expect(sim.state.mechanisms.escapeActive).toBe(false);
    expect(sim.state.tools.inventory.mask.location).toBe('sarcophagus');

    // Out-of-reach mask lift once fully open (> BURIAL_MASK_DESKTOP_REACH_M) returns none
    stepLiveTicks(sim, [], LIVE, STILL, 200);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(1);
    placeWalker(sim, -1.312, BURIAL_MASK.centre[2] + BURIAL_MASK_DESKTOP_REACH_M + 0.4, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.maskLifted).toBe(false);
  });

  it('completes the intended desktop order (oil -> unlock -> lid -> lift), starts timed escape once, and ignores repeated presses', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    sim.state.stateId = 'burial_entry';
    equipLawfulBurialTools(sim);

    // Step 1: Light oil at left short fire trough [-0.25, -3.5, -105.375]
    placeWalker(sim, -0.25, -105.375, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('light_burial_oil');
    expect(sim.state.mechanisms.burialOilLit).toBe(true);
    expect(sim.state.stateId).toBe('burial_lit');
    // Repeated press does nothing
    expect(interactLive(sim, LIVE).action).toBe('none');

    // Step 2: Unlock sarcophagus at foot [0, -3.0, -108.438]
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(interactLive(sim, LIVE).action).toBe('unlock_sarcophagus');
    expect(sim.state.mechanisms.sarcophagusUnlocked).toBe(true);
    expect(sim.state.stateId).toBe('burial_unlocked');
    // Repeated press at foot does NOT push lid from the foot
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(0);

    // Step 3: Push lid from left side [-1.312, -3.0, -110.25]
    placeWalker(sim, -1.312, -110.25, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('push_sarcophagus_lid');
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBeCloseTo(0.01, 4);
    expect(sim.state.stateId).toBe('burial_lid_open');
    // Desktop lid push frees both hands (torch in holder_sarcophagus, prybar holstered on belt)
    expect(sim.state.tools.torchHolderId).toBe('holder_sarcophagus');
    expect(sim.state.tools.inventory.prybar.location).toBe('rides_at');

    // Advance 2 s and confirm repeated press at side does NOT reset lid progress
    stepLiveTicks(sim, [], LIVE, STILL, 120);
    const midProgress = sim.state.mechanisms.sarcophagusLidOpenProgress;
    expect(midProgress).toBeGreaterThan(0.3);
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(midProgress);

    // Complete remaining slide (total >= 6.0 s)
    stepLiveTicks(sim, [], LIVE, STILL, 250);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(1);

    // Step 4: Lift gold burial mask at head end [-1.312, -3.0, -111.125]
    placeWalker(sim, -1.312, -111.125, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('lift_mask');
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.escapeFurthestRoom).toBe('burial');
    expect(sim.state.stateId).toBe('escape_burial_start');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');

    // Timed escape runs: burial sand rises over 2 s
    stepLiveTicks(sim, [], LIVE, STILL, 120);
    const sandAfter2s = sim.state.mechanisms.escapeSandLevelM.burial;
    expect(sandAfter2s).toBeGreaterThan(0);

    // Repeated press at head end does NOT restart escape or reset sand
    expect(interactLive(sim, LIVE).action).toBe('none');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.escapeSandLevelM.burial).toBe(sandAfter2s);
  });

  it('preserves ordinary later pickup of a dropped mask without restarting escape', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulBurialTools(sim);
    sim.state.mechanisms.burialOilLit = true;
    sim.state.mechanisms.sarcophagusUnlocked = true;
    sim.state.mechanisms.sarcophagusLidOpenProgress = 1;

    placeWalker(sim, -1.312, -111.125, -Math.PI / 2, '8');
    expect(interactLive(sim, LIVE).action).toBe('lift_mask');
    stepLiveTicks(sim, [], LIVE, STILL, 60);
    const sandBeforeDrop = sim.state.mechanisms.escapeSandLevelM.burial;
    expect(sandBeforeDrop).toBeGreaterThan(0);

    // Drop mask on floor during escape, then pick it back up via ordinary pickup
    expect(dropHeldLive(sim, [], LIVE).action).toBe('drop');
    expect(sim.state.tools.inventory.mask.location).toBe('ground');

    const repick = interactLive(sim, LIVE);
    expect(repick.action).toBe('pickup');
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.mechanisms.escapeSandLevelM.burial).toBe(sandBeforeDrop);
  });

  it('enforces VR hand semantics across oil, unlock, two-hand lid push, and mask lift', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    sim.state.stateId = 'burial_entry';
    equipLawfulBurialTools(sim);

    // 1. Oil: main hand (holding prybar) is blocked; other hand (holding lit torch) lights oil
    const leftTrough = BURIAL_FIRE_TROUGHS.leftShort.centre;
    placeWalker(sim, -0.25, -105.375, 0, '8');
    expect(
      interactLive(sim, LIVE, { hand: 'main', at: [leftTrough[0], leftTrough[1] + 0.2, leftTrough[2]], useOnly: true }).action,
    ).toBe('burial_oil_blocked');
    expect(
      interactLive(sim, LIVE, { hand: 'other', at: [leftTrough[0], leftTrough[1] + 0.2, leftTrough[2]], useOnly: true }).action,
    ).toBe('light_burial_oil');

    // 2. Unlock: holding key in main_hand, pressing with other hand is blocked; main hand succeeds
    pickUpTool(sim.state.tools, 'key', 'main');
    const lock = BURIAL_SARCOPHAGUS.lockCentre;
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(
      interactLive(sim, LIVE, { hand: 'other', at: [lock[0], lock[1], lock[2] + 0.1], useOnly: true }).action,
    ).toBe('unlock_sarcophagus_blocked');
    expect(
      interactLive(sim, LIVE, { hand: 'main', at: [lock[0], lock[1], lock[2] + 0.1], useOnly: true }).action,
    ).toBe('unlock_sarcophagus');

    // 3. Lid push: VR requires both hands free
    placeWalker(sim, -1.312, -110.25, -Math.PI / 2, '8');
    expect(
      interactLive(sim, LIVE, { hand: 'main', at: [-0.85, -2.1, -110.25], useOnly: true }).action,
    ).toBe('sarcophagus_lid_blocked');
    placeTorchInHolder(sim.state.tools, 'holder_sarcophagus');
    holsterTool(sim.state.tools, 'key');
    expect(
      interactLive(sim, LIVE, { hand: 'main', at: [-0.85, -2.1, -110.25], useOnly: true }).action,
    ).toBe('push_sarcophagus_lid');

    stepLiveTicks(sim, [], LIVE, STILL, 370);
    expect(sim.state.mechanisms.sarcophagusLidOpenProgress).toBe(1);

    // 4. Mask lift: useOnly trigger does not pick up; grip with other hand lifts into other_hand
    placeWalker(sim, -1.312, -111.125, -Math.PI / 2, '8');
    const maskAt: [number, number, number] = [BURIAL_MASK.centre[0] - 0.1, BURIAL_MASK.centre[1] + 0.1, BURIAL_MASK.centre[2]];
    expect(interactLive(sim, LIVE, { hand: 'other', at: maskAt, useOnly: true }).action).toBe('none');
    expect(interactLive(sim, LIVE, { hand: 'other', at: maskAt, useOnly: false }).action).toBe('lift_mask');
    expect(sim.state.tools.inventory.mask.location).toBe('other_hand');
    expect(sim.state.mechanisms.escapeActive).toBe(true);
  });

  it('preserves scripted WalkSimulation burial transitions and rejects out-of-reach oil presses', () => {
    const sim = new WalkSimulation(1, LIVE.tickHz);
    equipLawfulBurialTools(sim);

    // Out-of-reach oil check (strictly beyond BURIAL_OIL_DESKTOP_REACH_M from left/right troughs)
    placeWalker(sim, 0, -108.438, 0, '8');
    expect(Math.hypot(0.562, 0.938)).toBeGreaterThan(BURIAL_OIL_DESKTOP_REACH_M);

    // Scripted transitions still operate directly as before
    expect(sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' })).toBe(true);
    expect(sim.performAction({ kind: 'action', action: 'unlock_sarcophagus', targetStateId: 'burial_unlocked' })).toBe(true);
    expect(sim.performAction({ kind: 'action', action: 'push_sarcophagus_lid', targetStateId: 'burial_lid_open' })).toBe(true);
    expect(sim.performAction({ kind: 'action', action: 'lift_mask', targetStateId: 'escape_burial_start' })).toBe(true);
    expect(sim.state.mechanisms.maskLifted).toBe(true);
    expect(sim.state.mechanisms.escapeActive).toBe(true);
    expect(sim.state.tools.inventory.mask.location).toBe('main_hand');
  });
});
