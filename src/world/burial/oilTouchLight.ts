// Pure touch-light helper for the Burial Chamber oil channel and flanking fire troughs (Ruling 538rh, 494rd).
// Pattern matches campTouchUses (src/world/camp/campTouchUse.ts) and tryTouchLightKeyRoomTorch (src/walk/live-step.ts):
// the hand that holds the lit torch touches any of the three layout oil troughs and the channel catches with no press.
// Pure state and arithmetic: no three.js, no clock, no chance.

import type { WalkSimulation } from '../../walk/simulation';
import { BURIAL_FIRE_TROUGHS, type Vec3 } from './spec';

/**
 * From the hand that holds the lit torch to the nearest Burial fire trough box, in three dimensions.
 * Matches KEYROOM_WALL_TORCH_TOUCH_M / GALLERY_WALL_TORCH_TOUCH_M (0.85 m): forgiving for the 0.624 m torch length
 * held down toward a floor-level trough while staying clear of a standing walker's waist-height hand in the centre aisle.
 */
export const BURIAL_OIL_TOUCH_M = 0.85;

const TROUGHS = [
  BURIAL_FIRE_TROUGHS.leftShort,
  BURIAL_FIRE_TROUGHS.rightShort,
  BURIAL_FIRE_TROUGHS.backChannel,
] as const;

function pointToBoxDistance(point: Vec3, centre: Vec3, size: Vec3): number {
  const dx = Math.max(0, Math.abs(point[0] - centre[0]) - size[0] * 0.5);
  const dy = Math.max(0, Math.abs(point[1] - centre[1]) - size[1] * 0.5);
  const dz = Math.max(0, Math.abs(point[2] - centre[2]) - size[2] * 0.5);
  return Math.hypot(dx, dy, dz);
}

/** Shortest 3D Euclidean distance from `point` (world metres) to the nearest Burial oil trough box. */
export function distanceToBurialOilTrough(point: Vec3): number {
  let best = Infinity;
  for (const t of TROUGHS) {
    const d = pointToBoxDistance(point, t.centre, t.size);
    if (d < best) best = d;
  }
  return best;
}

/**
 * A session: the hand that holds the lit torch touches any Burial Chamber oil trough and the oil channel catches,
 * with no press. `handWorldPos` is that hand in the world. Returns what was lit, or null.
 */
export function tryTouchLightBurialOil(
  sim: WalkSimulation,
  handWorldPos: Vec3,
  touchRadiusM = BURIAL_OIL_TOUCH_M,
): { action: 'light_burial_oil'; detail: string } | null {
  const s = sim.state;
  const torch = s.tools.inventory.torch;
  if (!torch.lit || (torch.location !== 'main_hand' && torch.location !== 'other_hand')) return null;
  if (s.mechanisms.burialOilLit) return null;
  const atBurialEntrance = s.areaId === '8' || (s.areaId === '7' && Math.abs(s.walker.x) <= 1.25 && s.walker.z <= -102.5);
  if (!atBurialEntrance) return null;
  if (distanceToBurialOilTrough(handWorldPos) > touchRadiusM) return null;

  if (!s.visitedStates.includes('burial_entry')) {
    sim.recordTargetState('burial_entry');
  }
  sim.performAction({ kind: 'action', action: 'light_burial_oil', targetStateId: 'burial_lit' });
  return { action: 'light_burial_oil', detail: 'Lit burial chamber oil channel' };
}
