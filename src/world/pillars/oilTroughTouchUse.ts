// Hall of Pillars oil-trough lighting by touch in a headset session (Ruling 538rh / 494qx).
// In the pattern of campTouchUses / tryTouchLightKeyRoomTorch: the hand that holds the lit torch
// touches any Hall of Pillars oil trough and lights the troughs with no button press.
// Pure state and arithmetic: no three.js, no clock, no chance.

import type { Vec3 } from '../../hands/tools';
import type { WalkSimulation } from '../../walk/simulation';
import { PILLARS_OIL_TROUGHS } from './spec';

/**
 * From the hand holding the lit torch to the nearest point on a Hall of Pillars oil trough, in 3D.
 * Matches CAMP_LAMP_TOUCH_M (0.65 m, the torch's 0.624 m grip-to-head length rounded up to 10 mm).
 */
export const PILLARS_TROUGH_TOUCH_M = 0.65;

/** Shortest 3D distance from a world point to any Hall of Pillars oil trough box. */
export function distanceToPillarsOilTrough(handWorldPos: Vec3): number {
  let best = Number.POSITIVE_INFINITY;
  for (const trough of PILLARS_OIL_TROUGHS) {
    const hx = trough.size[0] * 0.5;
    const hy = trough.size[1] * 0.5;
    const hz = trough.size[2] * 0.5;
    const dx = Math.max(0, Math.abs(handWorldPos[0] - trough.centre[0]) - hx);
    const dy = Math.max(0, Math.abs(handWorldPos[1] - trough.centre[1]) - hy);
    const dz = Math.max(0, Math.abs(handWorldPos[2] - trough.centre[2]) - hz);
    const d = Math.hypot(dx, dy, dz);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Lights the Hall of Pillars oil troughs when the hand holding the lit torch comes within
 * `touchRadiusM` of any oil trough (from inside Area 4 or the Area 3 ramp doorway threshold).
 */
export function tryTouchLightPillarsOil(
  sim: WalkSimulation,
  handWorldPos: Vec3,
  touchRadiusM = PILLARS_TROUGH_TOUCH_M,
): { action: 'light_pillars_oil'; detail: string } | null {
  const s = sim.state;
  if (s.mechanisms.pillarsOilLit) return null;
  if (s.areaId !== '4' && s.areaId !== '3') return null;
  const torch = s.tools.inventory.torch;
  if (!torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return null;
  if (distanceToPillarsOilTrough(handWorldPos) > touchRadiusM) return null;
  sim.performAction({ kind: 'action', action: 'light_pillars_oil', targetStateId: 'pillars_lit' });
  return { action: 'light_pillars_oil', detail: 'Lit Hall of Pillars oil troughs' };
}
