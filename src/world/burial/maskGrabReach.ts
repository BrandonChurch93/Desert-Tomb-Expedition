// Pure headset hand grab-reach helper for the Burial Chamber golden mask (Ruling 538rg / 538rh, merge code 494qw).
// Leaves shared HAND_REACH_M (0.35 m) untouched; widens only the mask's own reach by the sarcophagus half-width
// (0.75 m + 0.35 m = 1.10 m), parallel to TREASURY_CHEST_HAND_REACH_M in src/walk/live-step.ts.

import type { ToolLocation } from '../../walk/state-table';
import { BURIAL_MASK, BURIAL_SARCOPHAGUS, type Vec3 } from './spec';

/** Shared base hand reach (m) from src/walk/live-step.ts (kept untouched). */
const BASE_HAND_REACH_M = 0.35;

/** Minimum sarcophagus lid open progress before the golden mask inside can be grabbed. */
export const BURIAL_MASK_LID_OPEN_MIN = 0.85;

/**
 * Maximum 3D reach from a tracked hand or controller to the golden burial mask inside the open sarcophagus:
 * sarcophagus half-width (0.75 m) + base hand reach (0.35 m) = 1.10 m.
 * Covers natural forward reach (squeeze or pinch) from the standing spot beside the sarcophagus ([-1.312, -3.0, -111.0])
 * without stealing waist-resting belt grabs (1.38 m from mask).
 */
export const BURIAL_MASK_HAND_REACH_M = BURIAL_SARCOPHAGUS.boxSize[0] * 0.5 + BASE_HAND_REACH_M;

export interface BurialMaskHandReachResult {
  readonly inReach: boolean;
  readonly distanceM: number;
  readonly effectiveReachM: number;
}

/** World-space grab centre of the golden burial mask inside the sarcophagus cavity. */
export function burialMaskGrabPoint(): Vec3 {
  return BURIAL_MASK.centre;
}

/**
 * Pure check for whether a headset hand (controller squeeze or tracked-hand pinch, `!useOnly`)
 * is within the golden burial mask's own grab radius while it rests inside the open sarcophagus.
 */
export function burialMaskHandReach(
  handAt: Vec3,
  maskPos: Vec3,
  sarcophagusLidOpenProgress: number,
  maskLocation: ToolLocation,
): BurialMaskHandReachResult {
  const distanceM = Math.hypot(
    maskPos[0] - handAt[0],
    maskPos[1] - handAt[1],
    maskPos[2] - handAt[2],
  );
  const inReach =
    maskLocation === 'sarcophagus' &&
    sarcophagusLidOpenProgress >= BURIAL_MASK_LID_OPEN_MIN &&
    distanceM <= BURIAL_MASK_HAND_REACH_M;
  return {
    inReach,
    distanceM,
    effectiveReachM: BURIAL_MASK_HAND_REACH_M,
  };
}
