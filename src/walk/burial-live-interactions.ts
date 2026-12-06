// Separable live Area 8 (Burial Chamber) interaction rules for desktop and headset sessions.
// Plugs into interactLive() in src/walk/live-step.ts without touching input bindings, lighting, audio,
// desktop drag guard, or the scripted WalkSimulation route.
// Room/object coordinates come from world/layout.json via BURIAL_BOUNDS, BURIAL_FIRE_TROUGHS,
// BURIAL_SARCOPHAGUS, and BURIAL_MASK; reach thresholds below are explicitly builder-chosen (not kit values).

import {
  ALL_TOOL_IDS,
  holsterTool,
  pickUpTool,
  placeTorchInHolder,
  stepToolSystem,
} from '../hands/tools';
import {
  BURIAL_BOUNDS,
  BURIAL_FIRE_TROUGHS,
  BURIAL_MASK,
  BURIAL_SARCOPHAGUS,
} from '../world/burial/spec';
import { checkTransitionTools, type Vec3 } from './state-table';
import type { WalkSimulation } from './simulation';
import type { LiveHand } from './live-step';

/**
 * Builder-chosen desktop horizontal reach (m) from walker to any Area 8 oil trough box.
 * Covers the 0.336 m distance from layout path stop [-0.25, -3.5, -105.375] to leftShort and 0.562 m from the aisle,
 * while rejecting presses from the sarcophagus foot [0, -3.0, -108.438] (1.093 m) and head end [-1.312, -3.0, -111.125]
 * (0.875 m from backChannel). Not a kit value.
 */
export const BURIAL_OIL_DESKTOP_REACH_M = 0.8;

/** Builder-chosen 3D reach (m) from a tracked hand holding a lit torch to an Area 8 oil trough box. Not a kit value. */
export const BURIAL_OIL_HAND_REACH_M = 0.65;

/**
 * Builder-chosen desktop horizontal reach (m) from walker to BURIAL_SARCOPHAGUS.lockCentre [0, -2.562, -108.85].
 * Covers the 0.412 m distance from layout path stop [0, -3.0, -108.438] while rejecting the side stop (1.92 m). Not a kit value.
 */
export const BURIAL_LOCK_DESKTOP_REACH_M = 1.2;

/** Builder-chosen 3D reach (m) from a tracked hand to BURIAL_SARCOPHAGUS.lockCentre. Not a kit value. */
export const BURIAL_LOCK_HAND_REACH_M = 0.65;

/**
 * Builder-chosen desktop horizontal reach (m) from walker to the granite sarcophagus lid box
 * (requires standing beside the box, z <= lid maxZ -108.875, not in front of the foot lock).
 * Covers the 0.562 m distance from layout path stop [-1.312, -3.0, -110.25]. Not a kit value.
 */
export const BURIAL_LID_DESKTOP_REACH_M = 1.0;

/** Builder-chosen 3D reach (m) from a tracked hand to the granite sarcophagus lid box. Not a kit value. */
export const BURIAL_LID_HAND_REACH_M = 0.65;

/**
 * Builder-chosen desktop horizontal reach (m) from walker to BURIAL_MASK.centre [0, -2.475, -111.188].
 * Covers the 1.314 m distance from layout path stop [-1.312, -3.0, -111.125] while separating it from
 * the side lid stop [-1.312, -3.0, -110.25] (1.613 m) and foot lock stop (2.75 m). Not a kit value.
 */
export const BURIAL_MASK_DESKTOP_REACH_M = 1.5;

/** Builder-chosen 3D reach (m) from a tracked hand to BURIAL_MASK.centre. Not a kit value. */
export const BURIAL_MASK_HAND_REACH_M = 0.65;

interface BoxSpec {
  readonly centre: readonly [number, number, number];
  readonly size: readonly [number, number, number];
}

const OIL_TROUGH_BOXES: readonly BoxSpec[] = [
  BURIAL_FIRE_TROUGHS.leftShort,
  BURIAL_FIRE_TROUGHS.rightShort,
  BURIAL_FIRE_TROUGHS.backChannel,
];

const LID_REST_BOX: BoxSpec = {
  centre: BURIAL_SARCOPHAGUS.lidRestCentre,
  size: BURIAL_SARCOPHAGUS.lidSize,
};

const LID_MAX_Z = BURIAL_SARCOPHAGUS.lidRestCentre[2] + BURIAL_SARCOPHAGUS.lidSize[2] * 0.5;

function isInsideBurialBounds(pos: Vec3): boolean {
  return (
    pos[0] >= BURIAL_BOUNDS.min[0] &&
    pos[0] <= BURIAL_BOUNDS.max[0] &&
    pos[1] >= BURIAL_BOUNDS.min[1] &&
    pos[1] <= BURIAL_BOUNDS.max[1] &&
    pos[2] >= BURIAL_BOUNDS.min[2] &&
    pos[2] <= BURIAL_BOUNDS.max[2]
  );
}

function horizDistanceToBox(pos: Vec3, box: BoxSpec): number {
  const halfX = box.size[0] * 0.5;
  const halfZ = box.size[2] * 0.5;
  const dx = Math.max(0, Math.abs(pos[0] - box.centre[0]) - halfX);
  const dz = Math.max(0, Math.abs(pos[2] - box.centre[2]) - halfZ);
  return Math.hypot(dx, dz);
}

function dist3DToBox(at: Vec3, box: BoxSpec): number {
  const halfX = box.size[0] * 0.5;
  const halfY = box.size[1] * 0.5;
  const halfZ = box.size[2] * 0.5;
  const dx = Math.max(0, Math.abs(at[0] - box.centre[0]) - halfX);
  const dy = Math.max(0, Math.abs(at[1] - box.centre[1]) - halfY);
  const dz = Math.max(0, Math.abs(at[2] - box.centre[2]) - halfZ);
  return Math.hypot(dx, dy, dz);
}

function distanceToNearestOilTrough(pos: Vec3, by?: LiveHand): number {
  let best = Infinity;
  for (const box of OIL_TROUGH_BOXES) {
    const d = by ? dist3DToBox(by.at, box) : horizDistanceToBox(pos, box);
    if (d < best) best = d;
  }
  return best;
}

function isHoldingLitTorchInActiveHand(sim: WalkSimulation, by?: LiveHand): boolean {
  const torch = sim.state.tools.inventory.torch;
  if (!torch.lit) return false;
  if (by) {
    const expected = by.hand === 'main' ? 'main_hand' : 'other_hand';
    return torch.location === expected;
  }
  return torch.location === 'main_hand' || torch.location === 'other_hand';
}

function hasAnyToolInHands(sim: WalkSimulation): boolean {
  const inv = sim.state.tools.inventory;
  return ALL_TOOL_IDS.some((id) => inv[id].location === 'main_hand' || inv[id].location === 'other_hand');
}

function freeBothHandsForDesktopLidPush(sim: WalkSimulation, pos: Vec3, eyeHeightM: number): void {
  const sys = sim.state.tools;
  const inv = sys.inventory;
  if (inv.torch.location === 'main_hand' || inv.torch.location === 'other_hand') {
    placeTorchInHolder(sys, 'holder_sarcophagus');
  }
  for (const id of ALL_TOOL_IDS) {
    if (id === 'torch' || id === 'mask') continue;
    if (inv[id].location === 'main_hand' || inv[id].location === 'other_hand') {
      holsterTool(sys, id);
    }
  }
  stepToolSystem(sys, 0, pos, eyeHeightM, false);
}

/**
 * Evaluates live Area 8 (Burial Chamber) interactions in intended order:
 * 1. Light burial oil troughs / back-wall channel (requires held lit torch in reach).
 * 2. Unlock granite sarcophagus at foot lock (requires oil lit, key carried/held in active hand, in reach).
 * 3. Push granite sarcophagus lid aside (requires unlocked, standing beside box, both hands free; desktop frees hands via holder/holster).
 * 4. Lift gold burial mask (requires unlocked, lid fully open >= 1, mask still in sarcophagus, in reach) — starts timed escape once.
 * Returns null if outside Area 8 or no burial interaction target is in reach.
 */
export function tryInteractBurialLive(
  sim: WalkSimulation,
  eyeHeightM: number,
  by?: LiveHand,
): { action: string; detail: string } | null {
  const s = sim.state;
  const pos: Vec3 = [s.walker.x, s.walker.y, s.walker.z];
  if (!isInsideBurialBounds(pos)) return null;

  const m = s.mechanisms;

  // 1. Light the burial chamber oil troughs / back channel (SP5 / SP14)
  if (!m.burialOilLit) {
    const oilDist = distanceToNearestOilTrough(pos, by);
    const oilReach = by ? BURIAL_OIL_HAND_REACH_M : BURIAL_OIL_DESKTOP_REACH_M;
    if (oilDist <= oilReach) {
      if (!isHoldingLitTorchInActiveHand(sim, by)) {
        return {
          action: 'burial_oil_blocked',
          detail: 'Requires a lit torch in the active hand to light the burial oil channel',
        };
      }
      m.burialOilLit = true;
      if (
        s.stateId === 'burial_entry' ||
        s.stateId === 'gallery_scorpion_defeated' ||
        s.stateId === 'gallery_approaching'
      ) {
        s.stateId = 'burial_lit';
      }
      return {
        action: 'light_burial_oil',
        detail: 'Lit burial chamber oil channel — fire races round the chamber',
      };
    }
  }

  // 2. Unlock the sarcophagus at the foot lock [0, -2.562, -108.85]
  if (!m.sarcophagusUnlocked) {
    const lock = BURIAL_SARCOPHAGUS.lockCentre;
    const lockDist = by
      ? Math.hypot(lock[0] - by.at[0], lock[1] - by.at[1], lock[2] - by.at[2])
      : Math.hypot(lock[0] - pos[0], lock[2] - pos[2]);
    const lockReach = by ? BURIAL_LOCK_HAND_REACH_M : BURIAL_LOCK_DESKTOP_REACH_M;
    if (lockDist <= lockReach) {
      if (!m.burialOilLit) {
        return {
          action: 'unlock_sarcophagus_blocked',
          detail: 'Light the burial chamber oil channel before unlocking the sarcophagus',
        };
      }
      const req = checkTransitionTools('burial_lit', 'unlock_sarcophagus', s.tools.inventory, false);
      if (!req.allowed) {
        return {
          action: 'unlock_sarcophagus_blocked',
          detail: `Missing: ${req.missingTools.join(', ')}`,
        };
      }
      if (by) {
        const keyLoc = s.tools.inventory.key.location;
        const expectedHand = by.hand === 'main' ? 'main_hand' : 'other_hand';
        if ((keyLoc === 'main_hand' || keyLoc === 'other_hand') && keyLoc !== expectedHand) {
          return {
            action: 'unlock_sarcophagus_blocked',
            detail: `Key is in ${keyLoc}, not the ${by.hand} hand`,
          };
        }
      }
      m.sarcophagusUnlocked = true;
      s.stateId = 'burial_unlocked';
      return {
        action: 'unlock_sarcophagus',
        detail: 'Turned bronze key in the sarcophagus lock',
      };
    }
  }

  // 3. Push the granite sarcophagus lid aside (side of box, z <= LID_MAX_Z)
  const besideLid = (by ? by.at[2] : pos[2]) <= LID_MAX_Z;
  const lidDist = by ? dist3DToBox(by.at, LID_REST_BOX) : horizDistanceToBox(pos, LID_REST_BOX);
  const lidReach = by ? BURIAL_LID_HAND_REACH_M : BURIAL_LID_DESKTOP_REACH_M;
  if (besideLid && lidDist <= lidReach && m.sarcophagusLidOpenProgress === 0) {
    if (!m.sarcophagusUnlocked) {
      return {
        action: 'sarcophagus_lid_blocked',
        detail: 'Sarcophagus is locked — unlock it at the foot with the key first',
      };
    }
    if (by && hasAnyToolInHands(sim)) {
      return {
        action: 'sarcophagus_lid_blocked',
        detail: 'Free both hands (set torch in holder and holster tools) to push the sarcophagus lid',
      };
    }
    if (!by) {
      freeBothHandsForDesktopLidPush(sim, pos, eyeHeightM);
    }
    m.sarcophagusLidOpenProgress = 0.01;
    s.stateId = 'burial_lid_open';
    return {
      action: 'push_sarcophagus_lid',
      detail: 'Pushed granite sarcophagus lid aside',
    };
  }

  // 4. Lift the gold burial mask from inside the open sarcophagus -> starts timed escape once
  const maskInSarcophagus = s.tools.inventory.mask.location === 'sarcophagus';
  if (!m.maskLifted && maskInSarcophagus && (!by || !by.useOnly)) {
    const maskPos = BURIAL_MASK.centre;
    const maskDist = by
      ? Math.hypot(maskPos[0] - by.at[0], maskPos[1] - by.at[1], maskPos[2] - by.at[2])
      : Math.hypot(maskPos[0] - pos[0], maskPos[2] - pos[2]);
    const maskReach = by ? BURIAL_MASK_HAND_REACH_M : BURIAL_MASK_DESKTOP_REACH_M;
    if (maskDist <= maskReach) {
      if (!m.sarcophagusUnlocked) {
        return {
          action: 'mask_lift_blocked',
          detail: 'Sarcophagus is locked — unlock it and push the lid aside first',
        };
      }
      if (m.sarcophagusLidOpenProgress <= 0) {
        return {
          action: 'mask_lift_blocked',
          detail: 'Sarcophagus lid is still closed',
        };
      }
      if (m.sarcophagusLidOpenProgress < 1) {
        return {
          action: 'mask_lift_blocked',
          detail: 'Sarcophagus lid is still sliding open',
        };
      }
      m.maskLifted = true;
      if (!m.escapeActive) {
        m.escapeActive = true;
        m.escapeFurthestRoom = 'burial';
        m.escapeRoomEntrySandM.burial = 0;
      }
      s.stateId = 'escape_burial_start';
      if (!by) {
        holsterTool(s.tools, 'prybar');
      }
      pickUpTool(s.tools, 'mask', by ? by.hand : 'main');
      stepToolSystem(s.tools, 0, pos, eyeHeightM, false);
      return {
        action: 'lift_mask',
        detail: 'Lifted the gold burial mask — the tomb begins to collapse',
      };
    }
  }

  return null;
}
