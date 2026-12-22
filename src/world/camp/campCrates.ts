// The camp's closed crates, levered open with the pry bar (kit/02-SUBJECT.md: "Opens crates and chests | The pry bar |
// A lid tips back"; src/walk/STATE-TABLE.md: "Closed camp crates (optional) | Lever closed crate lid with pry bar. |
// Crate lid opens. | [OPEN POINT] Contents not settled."). Pure state and arithmetic: no three.js, no clock, no chance.

import type { ToolInventory } from '../../walk/state-table';
import { isToolWithWalker, type HandSlot, type Vec3 } from '../../walk/state-table';
import { CAMP_CLOSED_CRATES } from './spec';

export interface CampCrateLid {
  readonly id: string;
  readonly name: string;
  /** Centre of this one crate's box, world metres. */
  readonly centre: Vec3;
  /** Its box: long side, height, short side. */
  readonly size: Vec3;
  readonly turnYRad: number;
  /** Another crate stands on it: its lid cannot tip back. */
  readonly blocked: boolean;
}

const STACK = CAMP_CLOSED_CRATES[0];
const LEFT = CAMP_CLOSED_CRATES[1];
const EDGE = CAMP_CLOSED_CRATES[2];
const DEG = Math.PI / 180;

/** A place in a placement's own frame (x along its long side, z across), as a world place. */
function inPlacement(p: { centre: readonly [number, number, number]; turnYDeg: number }, lx: number, ly: number, lz: number): Vec3 {
  const c = Math.cos(p.turnYDeg * DEG), s = Math.sin(p.turnYDeg * DEG);
  return [p.centre[0] + lx * c + lz * s, p.centre[1] + ly, p.centre[2] - lx * s + lz * c];
}

/**
 * The five closed crates one by one (the layout gives three placements: a stack of three and two single ones).
 * In the stack two stand side by side and the third on top of them; the two below cannot be opened while it does.
 */
export const CAMP_CRATE_LIDS: readonly CampCrateLid[] = [
  { id: 'stack_lower_left', name: 'lower left crate of the stack', centre: inPlacement(STACK, -0.4, -0.225, 0), size: [0.8, 0.45, 0.5], turnYRad: STACK.turnYDeg * DEG, blocked: true },
  { id: 'stack_lower_right', name: 'lower right crate of the stack', centre: inPlacement(STACK, 0.4, -0.225, 0), size: [0.8, 0.45, 0.5], turnYRad: STACK.turnYDeg * DEG, blocked: true },
  { id: 'stack_top', name: 'top crate of the stack', centre: inPlacement(STACK, 0, 0.225, 0), size: [0.8, 0.45, 0.5], turnYRad: STACK.turnYDeg * DEG, blocked: false },
  { id: 'left_of_tent', name: 'crate left of the tent', centre: [LEFT.centre[0], LEFT.centre[1], LEFT.centre[2]], size: [LEFT.size[0], LEFT.size[1], LEFT.size[2]], turnYRad: LEFT.turnYDeg * DEG, blocked: false },
  { id: 'right_edge', name: 'crate at the right edge', centre: [EDGE.centre[0], EDGE.centre[1], EDGE.centre[2]], size: [EDGE.size[0], EDGE.size[1], EDGE.size[2]], turnYRad: EDGE.turnYDeg * DEG, blocked: false },
];

/**
 * Where the crates are mostly seen from: between the walker's start and the map table, where the camp is walked
 * through. A lid's hinge is on the long edge farther from here, so an open crate shows its inside to the walk.
 */
export const CAMP_CRATE_SEEN_FROM: readonly [number, number] = [24.3, 53.9];

/**
 * Where to look in the loaded model for each crate that can be opened (`index` is its place in `CAMP_CRATE_LIDS`).
 * The box is wider than the crate: the model's crates stand a little off the layout's boxes.
 */
export const CAMP_CRATE_LID_REGIONS = CAMP_CRATE_LIDS
  .map((crate, index) => ({ crate, index }))
  .filter(({ crate }) => !crate.blocked)
  .map(({ crate, index }) => ({
    index,
    id: crate.id,
    centre: [crate.centre[0], crate.centre[2]] as const,
    topY: crate.centre[1] + crate.size[1] * 0.5,
    turnYRad: crate.turnYRad,
    halfLongM: crate.size[0] * 0.5 + 0.12,
    halfShortM: crate.size[2] * 0.5 + 0.08,
  }));

/** How many of the five can be opened at all. */
export const CAMP_CRATE_LIDS_OPENABLE = CAMP_CRATE_LIDS.filter((c) => !c.blocked).length;
/** The desktop's reach to a crate's middle, in plan: the 1.8 m the treasury chest has. */
export const CAMP_CRATE_DESKTOP_REACH_M = 1.8;
/** A tracked hand's reach to a crate's box: the 0.35 m a hand has to a tool. */
export const CAMP_CRATE_HAND_REACH_M = 0.35;

/** The crates' fields in `MechanismState` (the count is there already; the list comes with the patch). */
export interface CampCrateFields {
  campClosedCratesOpened: number;
  campCrateLidsOpen: boolean[];
}

export function campCrateLidsInitial(): boolean[] {
  return CAMP_CRATE_LIDS.map(() => false);
}

export interface CampCrateWalker {
  readonly x: number;
  readonly z: number;
}

/** From a point to a crate's box, in three dimensions (0 inside it). */
export function distanceToCrateBox(crate: CampCrateLid, at: Vec3): number {
  const dx = at[0] - crate.centre[0], dz = at[2] - crate.centre[2];
  const c = Math.cos(crate.turnYRad), s = Math.sin(crate.turnYRad);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const ex = Math.max(0, Math.abs(lx) - crate.size[0] * 0.5);
  const ey = Math.max(0, Math.abs(at[1] - crate.centre[1]) - crate.size[1] * 0.5);
  const ez = Math.max(0, Math.abs(lz) - crate.size[2] * 0.5);
  return Math.hypot(ex, ey, ez);
}

/** The nearest crate a press could open now: shut, nothing standing on it, in reach. -1 for none. */
export function campCrateInReach(
  m: CampCrateFields,
  walker: CampCrateWalker,
  by?: { readonly hand: HandSlot; readonly at: Vec3 },
): number {
  let best = -1;
  let bestD = by ? CAMP_CRATE_HAND_REACH_M : CAMP_CRATE_DESKTOP_REACH_M;
  CAMP_CRATE_LIDS.forEach((crate, i) => {
    if (crate.blocked || m.campCrateLidsOpen[i]) return;
    const d = by
      ? distanceToCrateBox(crate, by.at)
      : Math.hypot(crate.centre[0] - walker.x, crate.centre[2] - walker.z);
    if (d <= bestD) { bestD = d; best = i; }
  });
  return best;
}

/**
 * A press at a shut crate. With the pry bar with the walker (in a hand or on its belt loop, as for the treasury
 * chest) the lid is levered open and stays open. Without it the press is answered and nothing opens.
 * Null when no shut crate is in reach, so the press goes on to whatever comes next.
 */
export function pressCampCrate(
  m: CampCrateFields,
  inventory: ToolInventory,
  walker: CampCrateWalker,
  by?: { readonly hand: HandSlot; readonly at: Vec3 },
): { action: 'pry_camp_crate' | 'camp_crate_blocked'; detail: string } | null {
  const i = campCrateInReach(m, walker, by);
  if (i < 0) return null;
  if (!isToolWithWalker(inventory.prybar, false)) {
    return { action: 'camp_crate_blocked', detail: 'Missing: prybar' };
  }
  m.campCrateLidsOpen[i] = true;
  m.campClosedCratesOpened = m.campCrateLidsOpen.filter(Boolean).length;
  return { action: 'pry_camp_crate', detail: `Levered open the ${CAMP_CRATE_LIDS[i].name}` };
}

/**
 * For the press that could also take the loose map: how far the nearest crate is that this press could open now
 * (shut, in reach, the pry bar with the walker). Infinity for none. The nearer of the two answers the press.
 */
export function campCrateContestDistance(
  m: CampCrateFields,
  inventory: ToolInventory,
  walker: CampCrateWalker,
  by?: { readonly hand: HandSlot; readonly at: Vec3 },
): number {
  if (!isToolWithWalker(inventory.prybar, false)) return Number.POSITIVE_INFINITY;
  const i = campCrateInReach(m, walker, by);
  if (i < 0) return Number.POSITIVE_INFINITY;
  const crate = CAMP_CRATE_LIDS[i];
  return by ? distanceToCrateBox(crate, by.at) : Math.hypot(crate.centre[0] - walker.x, crate.centre[2] - walker.z);
}
