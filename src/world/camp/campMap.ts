// The camp's map as a loose thing (kit/02-SUBJECT.md: "Read at the table. A loose thing that can be picked up";
// kit/09-QA-GAUNTLET.md item 11: picked up, dropped and left; no message; not needed to finish).
// Pure state and arithmetic: no wall clock, no Math.random, no three.js.

import {
  BRIDGE_SHAFT,
  fallsIntoBridgeShaft,
  floorHeightAt,
  resolveHorizontalCollision,
  type BoxCollider,
} from '../../scenes/colliders';
import { ALL_TOOL_IDS, holsterTool, type ToolSystemState } from '../../hands/tools';
import type { HandSlot, Vec3 } from '../../walk/state-table';
import {
  CAMP_MAP_HALF_LONG_M,
  CAMP_MAP_HALF_SHORT_M,
  CAMP_MAP_LIE_ABOVE_M,
  CAMP_MAP_REST,
  CAMP_MAP_REST_TURN_RAD,
  CAMP_MAP_TABLE,
  type CampMapLocation,
} from './spec';

export { CAMP_MAP_HALF_LONG_M, CAMP_MAP_HALF_SHORT_M, CAMP_MAP_REST, CAMP_MAP_REST_TURN_RAD, type CampMapLocation };

/** The map's fields in `MechanismState` (the first was there already; the other three are the map's own hook lines in src/scenes/mechanisms.ts). */
export interface CampMapFields {
  campMapRead: boolean;
  campMapLocation: CampMapLocation;
  /** Centre of the sheet, world metres. */
  campMapPosition: Vec3;
  /** Turn about the up axis away from the pose it lies in on the table, radians (the walker's yaw sense). */
  campMapYaw: number;
}

export interface CampMapWalker {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

/** A tracked hand's press: which hand and where it is. */
export interface CampMapHand {
  readonly hand: HandSlot;
  readonly at: Vec3;
}

/**
 * The desktop's reach to the sheet, in plan (Rulings 538nv, 538oc): 1.6 m, the distance the desktop lays it back from. It was
 * the 3.2 m `interactLive` gives a lying tool, and the first press at the camp's entry, 2.92 m from the table, took
 * the map (and so read it) before a step was taken.
 */
export const CAMP_MAP_DESKTOP_REACH_M = 1.6;
/** The desktop's reach to a lying tool, in plan: the 3.2 m `interactLive` gives one. */
const TOOL_DESKTOP_REACH_M = 3.2;
/** A tracked hand's reach to the sheet: the same 0.35 m `HAND_REACH_M` gives a tool, from the sheet's nearest point. */
export const CAMP_MAP_HAND_REACH_M = 0.35;
/** The desktop lays the map back on the table from this near, in plan, when it faces the table. */
export const CAMP_MAP_LAY_BACK_M = 1.6;
/** Where a held map is carried: ahead of the walker, to the hand's side, below the eye. */
const CARRY_AHEAD_M = 0.5;
const CARRY_SIDE_M = 0.18;
const CARRY_BELOW_EYE_M = 0.45;
/** The desktop lets go 0.75 m ahead, as it does a tool. */
const DROP_AHEAD_M = 0.75;

export function campMapInitial(): Omit<CampMapFields, 'campMapRead'> {
  return {
    campMapLocation: 'table',
    campMapPosition: [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]],
    campMapYaw: 0,
  };
}

export function isCampMapHeld(m: CampMapFields): boolean {
  return m.campMapLocation === 'main_hand' || m.campMapLocation === 'other_hand';
}

export function isCampMapAtRest(m: CampMapFields): boolean {
  return m.campMapLocation === 'table' &&
    m.campMapPosition[0] === CAMP_MAP_REST[0] &&
    m.campMapPosition[1] === CAMP_MAP_REST[1] &&
    m.campMapPosition[2] === CAMP_MAP_REST[2];
}

function handLocation(hand: HandSlot): 'main_hand' | 'other_hand' {
  return hand === 'main' ? 'main_hand' : 'other_hand';
}

function toolInHand(tools: ToolSystemState, hand: HandSlot) {
  const loc = handLocation(hand);
  return ALL_TOOL_IDS.find((id) => tools.inventory[id].location === loc);
}

/** The table's own frame: x along its long side, z across it. */
function tableLocal(x: number, z: number): [number, number] {
  const dx = x - CAMP_MAP_TABLE.centre[0];
  const dz = z - CAMP_MAP_TABLE.centre[2];
  const c = Math.cos(CAMP_MAP_REST_TURN_RAD), s = Math.sin(CAMP_MAP_REST_TURN_RAD);
  return [dx * c - dz * s, dx * s + dz * c];
}

function tableWorld(lx: number, lz: number): [number, number] {
  const c = Math.cos(CAMP_MAP_REST_TURN_RAD), s = Math.sin(CAMP_MAP_REST_TURN_RAD);
  return [CAMP_MAP_TABLE.centre[0] + lx * c + lz * s, CAMP_MAP_TABLE.centre[2] - lx * s + lz * c];
}

/** Is this point over the table top, in plan? */
export function isOverCampMapTable(x: number, z: number, marginM = 0): boolean {
  const [lx, lz] = tableLocal(x, z);
  return Math.abs(lx) <= CAMP_MAP_TABLE.size[0] * 0.5 + marginM && Math.abs(lz) <= CAMP_MAP_TABLE.size[2] * 0.5 + marginM;
}

/**
 * How far the map is from the one who reaches for it. The desktop: in plan, from the walker to the sheet's centre.
 * A tracked hand: in three dimensions, from the hand to the nearest point of the sheet. Infinity when it cannot be taken.
 */
export function campMapReachDistance(m: CampMapFields, walker: CampMapWalker, by?: CampMapHand): number {
  if (m.campMapLocation !== 'table' && m.campMapLocation !== 'ground') return Number.POSITIVE_INFINITY;
  const p = m.campMapPosition;
  if (!by) return Math.hypot(p[0] - walker.x, p[2] - walker.z);
  // The sheet lies flat: its long side is turned by (rest turn + its own turn) about the up axis.
  const a = CAMP_MAP_REST_TURN_RAD + m.campMapYaw;
  const dx = by.at[0] - p[0], dz = by.at[2] - p[2];
  const c = Math.cos(a), s = Math.sin(a);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const ex = Math.max(0, Math.abs(lx) - CAMP_MAP_HALF_LONG_M);
  const ez = Math.max(0, Math.abs(lz) - CAMP_MAP_HALF_SHORT_M);
  return Math.hypot(ex, by.at[1] - p[1], ez);
}

/**
 * Would a press take the map now? `nearestToolM` is the distance of the nearest tool the same press could take
 * (Infinity for none): the nearer thing wins, as it does among the tools.
 */
export function campMapWinsPress(
  m: CampMapFields,
  walker: CampMapWalker,
  nearestToolM: number,
  by?: CampMapHand,
): boolean {
  const d = campMapReachDistance(m, walker, by);
  const reach = by ? CAMP_MAP_HAND_REACH_M : CAMP_MAP_DESKTOP_REACH_M;
  return d < reach && d < nearestToolM;
}

/**
 * Ruling 505m(2): while the open crate's model has not settled, its tools are hidden and the take key does nothing
 * there. Those tools still stand in the map's way: this is the distance of the nearest one within the press's
 * reach (Infinity for none), to be weighed against the map like any other tool.
 */
export function campHiddenCrateToolM(tools: ToolSystemState, walker: CampMapWalker, by?: CampMapHand): number {
  const reach = by ? CAMP_MAP_HAND_REACH_M : TOOL_DESKTOP_REACH_M;
  let best = Number.POSITIVE_INFINITY;
  for (const id of ALL_TOOL_IDS) {
    if (tools.inventory[id].location !== 'camp_crate') continue;
    const tp = tools.positions[id];
    const d = by
      ? Math.hypot(tp[0] - by.at[0], tp[1] - by.at[1], tp[2] - by.at[2])
      : Math.hypot(tp[0] - walker.x, tp[2] - walker.z);
    if (d < reach && d < best) best = d;
  }
  return best;
}

/** Where a held map is carried. */
export function campMapCarryPose(walker: CampMapWalker, eyeHeightM: number, hand: HandSlot): { position: Vec3; yaw: number } {
  const side = hand === 'main' ? CARRY_SIDE_M : -CARRY_SIDE_M; // main is the right hand (src/core/engine.ts)
  const sinY = Math.sin(walker.yaw), cosY = Math.cos(walker.yaw);
  return {
    position: [
      walker.x - sinY * CARRY_AHEAD_M + cosY * side,
      walker.y + eyeHeightM - CARRY_BELOW_EYE_M,
      walker.z - cosY * CARRY_AHEAD_M - sinY * side,
    ],
    yaw: walker.yaw - CAMP_MAP_REST_TURN_RAD,
  };
}

/**
 * Takes the map into a hand. The desktop: the main hand if it is empty, else the other hand if it is empty, else
 * the hand whose thing can ride on the walker (that thing goes to its riding place). A tracked hand: that hand.
 * Returns the hand, or null when no hand can be freed (the map then stays where it is).
 */
export function takeCampMap(
  tools: ToolSystemState,
  m: CampMapFields,
  walker: CampMapWalker,
  eyeHeightM: number,
  by?: CampMapHand,
): HandSlot | null {
  if (m.campMapLocation !== 'table' && m.campMapLocation !== 'ground') return null;
  const order: HandSlot[] = by ? [by.hand] : ['main', 'other'];
  let hand: HandSlot | null = order.find((h) => !toolInHand(tools, h)) ?? null;
  if (!hand) {
    for (const h of order) {
      const occupant = toolInHand(tools, h);
      if (occupant && holsterTool(tools, occupant)) { hand = h; break; }
    }
  }
  if (!hand) return null;
  m.campMapLocation = handLocation(hand);
  m.campMapRead = true;
  const pose = campMapCarryPose(walker, eyeHeightM, hand);
  m.campMapPosition = pose.position;
  m.campMapYaw = pose.yaw;
  return hand;
}

export interface CampMapDropResult {
  readonly action: 'drop' | 'place_on_table' | 'drop_unreachable';
  readonly detail: string;
}

function layOnTable(m: CampMapFields, x: number, z: number): void {
  // Keep the sheet's centre well on the top; back in its own place when let go near it.
  const [lx, lz] = tableLocal(x, z);
  const hx = CAMP_MAP_TABLE.size[0] * 0.5 - 0.3, hz = CAMP_MAP_TABLE.size[2] * 0.5 - 0.2;
  const [wx, wz] = tableWorld(Math.max(-hx, Math.min(hx, lx)), Math.max(-hz, Math.min(hz, lz)));
  const nearRest = Math.hypot(wx - CAMP_MAP_REST[0], wz - CAMP_MAP_REST[2]) < 0.25;
  m.campMapLocation = 'table';
  m.campMapPosition = nearRest
    ? [CAMP_MAP_REST[0], CAMP_MAP_REST[1], CAMP_MAP_REST[2]]
    : [wx, CAMP_MAP_REST[1], wz];
  m.campMapYaw = 0;
}

/** Whether pressing Q on desktop while holding the camp map will lay it back on the map table (vs drop on ground). */
export function campMapDropsOnTable(m: CampMapFields, walker: CampMapWalker): boolean {
  if (!isCampMapHeld(m)) return false;
  const x = walker.x - Math.sin(walker.yaw) * DROP_AHEAD_M;
  const z = walker.z - Math.cos(walker.yaw) * DROP_AHEAD_M;
  const tx = CAMP_MAP_TABLE.centre[0] - walker.x, tz = CAMP_MAP_TABLE.centre[2] - walker.z;
  const d = Math.hypot(tx, tz);
  const facing = d > 1e-6 ? (-Math.sin(walker.yaw) * tx - Math.cos(walker.yaw) * tz) / d : 1;
  return isOverCampMapTable(x, z, 0.1) || (d <= CAMP_MAP_LAY_BACK_M && facing >= 0.5);
}

/**
 * Lets go of the held map. Over the table it lies on the table; over the open shaft under the blade bridge it is
 * out of reach; anywhere else it lies on the floor, moved out of any solid so it can be taken again.
 * The desktop lets go 0.75 m ahead, or lays it back in its place when it stands at the table and faces it.
 * A tracked hand lets go where the hand is. Returns null when the map is not held (or not in that hand).
 */
export function dropCampMap(
  m: CampMapFields,
  walker: CampMapWalker,
  colliders: readonly BoxCollider[],
  shaft: { readonly bridgeSwingProgress: number; readonly segmentsBroken: number },
  by?: CampMapHand,
): CampMapDropResult | null {
  if (!isCampMapHeld(m)) return null;
  if (by && m.campMapLocation !== handLocation(by.hand)) return null;

  const x = by ? by.at[0] : walker.x - Math.sin(walker.yaw) * DROP_AHEAD_M;
  const z = by ? by.at[2] : walker.z - Math.cos(walker.yaw) * DROP_AHEAD_M;

  const onTable = by
    ? isOverCampMapTable(x, z, 0.1) && by.at[1] >= CAMP_MAP_REST[1] - 0.1
    : campMapDropsOnTable(m, walker);
  if (onTable) {
    if (by) layOnTable(m, x, z);
    else layOnTable(m, CAMP_MAP_REST[0], CAMP_MAP_REST[2]);
    return { action: 'place_on_table', detail: 'Laid map on the table' };
  }

  if (fallsIntoBridgeShaft(x, z, shaft.bridgeSwingProgress, shaft.segmentsBroken)) {
    m.campMapLocation = 'out_of_reach';
    m.campMapPosition = [x, BRIDGE_SHAFT.floorY + CAMP_MAP_LIE_ABOVE_M, z];
    m.campMapYaw = walker.yaw - CAMP_MAP_REST_TURN_RAD;
    return { action: 'drop_unreachable', detail: 'Dropped map out of reach (down the shaft under the blade bridge)' };
  }

  const floorY = floorHeightAt(x, z);
  // The walker's own test in a low band: a sheet let go inside a solid comes to rest beside it.
  const out = resolveHorizontalCollision(x, floorY - 0.15, z, 0.2, 0.5, colliders);
  m.campMapLocation = 'ground';
  m.campMapPosition = [out.x, floorHeightAt(out.x, out.z) + CAMP_MAP_LIE_ABOVE_M, out.z];
  m.campMapYaw = walker.yaw - CAMP_MAP_REST_TURN_RAD;
  return { action: 'drop', detail: 'Dropped map' };
}

/**
 * Keeps a held map with the walker, once a tick. A hand holds one thing: when a tool has come into the map's hand,
 * the map goes to the other hand if that is empty. With a tool there too (Ruling 538oc item 2) the map leaves the
 * hand only when the player lets it go: the tool that came goes to ride (belt, satchel) if it can and the map keeps
 * its hand; else the other hand's tool goes to ride and the map takes that hand. Only two things that cannot ride
 * (the torch and the mask) put the map down, as the desktop lets go.
 */
export function carryCampMap(
  tools: ToolSystemState,
  m: CampMapFields,
  walker: CampMapWalker,
  eyeHeightM: number,
  colliders: readonly BoxCollider[],
  shaft: { readonly bridgeSwingProgress: number; readonly segmentsBroken: number },
): void {
  if (!isCampMapHeld(m)) return;
  let hand: HandSlot = m.campMapLocation === 'main_hand' ? 'main' : 'other';
  const came = toolInHand(tools, hand);
  if (came) {
    const alt: HandSlot = hand === 'main' ? 'other' : 'main';
    const there = toolInHand(tools, alt);
    if (!there) {
      hand = alt;
    } else if (holsterTool(tools, came)) {
      // the tool that came rides; the map keeps its hand
    } else if (holsterTool(tools, there)) {
      hand = alt;
    } else {
      dropCampMap(m, walker, colliders, shaft);
      return;
    }
    m.campMapLocation = handLocation(hand);
  }
  const pose = campMapCarryPose(walker, eyeHeightM, hand);
  m.campMapPosition = pose.position;
  m.campMapYaw = pose.yaw;
}
