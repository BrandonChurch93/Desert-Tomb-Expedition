// Stuck-player rescue (Order 255): works in every area and both phases (way in and escape).
// Desktop: hold R; controllers: press and hold the right thumbstick; tracked hands: pinch both middle fingers and hold.
// Returns the walker to the last doorway they came through, facing into the room, keeping all progress and carried items.
// Shows a one-line hint after pushing without moving for a few seconds.
import { MESSAGE_VISUAL_STYLE, type WorldMessagePlacement } from '../hands/tools';
import { areaIdAtPosition, floorHeightAt } from '../scenes/colliders';
import { atWalkEnd } from './live-restart';
import { HAND_TURN_CLOSES_AT, type SessionSample } from './session-input';
import type { FullWalkState } from './simulation';

export const RESCUE_WORDS_DESKTOP = 'Hold R to step back to the doorway';
export const RESCUE_WORDS_CONTROLLER = 'Press and hold the right thumbstick to step back to the doorway';
export const RESCUE_WORDS_HAND = 'Pinch both middle fingers and hold to step back to the doorway';

export const RESCUE_WORDS_OUTDOOR_DESKTOP = 'Hold R to step back to the path';
export const RESCUE_WORDS_OUTDOOR_CONTROLLER = 'Press and hold the right thumbstick to step back to the path';
export const RESCUE_WORDS_OUTDOOR_HAND = 'Pinch both middle fingers and hold to step back to the path';

/** True for outdoor areas (Dig Camp and Slot Canyon / Tomb Front) where there is a path rather than a doorway. */
export function isOutdoorRescueArea(areaId: string): boolean {
  return areaId === '1' || areaId === '2';
}

/** Unbroken hold required to step back (0.8 s at 60 Hz, or RESCUE_HOLD_MS wall time on slow software frames). */
export const RESCUE_HOLD_TICKS = 48;
/** Real-time fallback hold duration (ms) for slow software-rendered desktop frames where ticks/s are capped. */
export const RESCUE_HOLD_MS = 1000;
/** Pushing without moving beyond STUCK_ANCHOR_RADIUS_M for 3.0 s (180 ticks at 60 Hz) shows the hint. */
export const STUCK_TRIGGER_TICKS = 180;
/** Once shown, keep the hint visible for 4.0 s (240 ticks at 60 Hz) unless the player moves free or rescues. */
export const STUCK_HINT_HOLD_TICKS = 240;
/** Radius (m) within which pushing counts as not moving. */
export const STUCK_ANCHOR_RADIUS_M = 0.25;
/** Distance (m) from the stuck anchor that immediately clears the hint. */
export const STUCK_CLEAR_RADIUS_M = 0.45;
/** Prompt distance ahead of walker (m). */
export const RESCUE_HINT_AHEAD_M = 2.0;

export interface RescueDoorway {
  areaId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface DoorwaySpec {
  areaId: string;
  x: number;
  z: number;
  yaw: number;
}

// Forward convention: (-sin(yaw), -cos(yaw)).
// yaw = 0 faces -Z (way in); yaw = Math.PI faces +Z (escape);
// yaw = -Math.PI / 2 faces +X (into 4a); yaw = Math.PI / 2 faces -X (out of 4a into 4).
const CAMP_START_YAW = 0.52; // facing from Dig Camp toward the canyon mouth
const CANYON_IN_YAW = Math.atan2(4.3, 27.2 - 22.0); // facing down the bent canyon toward the bend at (0, 22)
const CANYON_TO_CAMP_YAW = Math.atan2(6.5 - 25.556, 31.0 - 55.011); // facing from canyon mouth into Dig Camp

type XZ = readonly [number, number];

// Order 407: clear outdoor path polylines (Dig Camp & Slot Canyon / Tomb Front) so "Hold R to step back to the path"
// returns the player to the nearest point on the path facing the direction of travel, never 16 m back facing a wall.
const OUTDOOR_PATH_AREA1_WAY_IN: readonly XZ[] = [
  [25.556, 55.011],
  [26.3, 50.5],
  [6.5, 31.0],
];
const OUTDOOR_PATH_AREA1_ESCAPE: readonly XZ[] = [
  [6.5, 31.0],
  [26.3, 50.5],
  [25.556, 55.011],
];
const OUTDOOR_PATH_AREA2_WAY_IN: readonly XZ[] = [
  [4.3, 27.2],
  [0, 22.0],
  [0, 2.5],
];
const OUTDOOR_PATH_AREA2_ESCAPE: readonly XZ[] = [
  [0, 3.8],
  [0, 22.0],
  [4.3, 27.2],
];

// Order 416: extend nearest-path rescue to indoor areas (3–8, 4a) and the night escape (areas 9–13 back to the canyon mouth),
// so Hold R returns the player to the nearest walkable path point facing forward along the direction of travel.
const PATH_AREA3_WAY_IN: readonly XZ[] = [
  [0, -1.5],
  [0, -26.2],
];
const PATH_AREA3_ESCAPE: readonly XZ[] = [
  [0, -26.2],
  [0, -1.5],
];
const PATH_AREA4_WAY_IN: readonly XZ[] = [
  [0, -29.5],
  [0, -51.8],
];
const PATH_AREA4_ESCAPE: readonly XZ[] = [
  [0, -51.8],
  [0, -29.5],
];
const PATH_AREA4A_WAY_IN: readonly XZ[] = [
  [6.0, -39.75],
  [8.2, -39.75],
];
const PATH_AREA4A_ESCAPE: readonly XZ[] = [
  [8.2, -39.75],
  [6.0, -39.75],
];
const PATH_AREA5_WAY_IN: readonly XZ[] = [
  [0, -55.0],
  [0, -64.2],
];
const PATH_AREA5_ESCAPE: readonly XZ[] = [
  [0, -64.2],
  [0, -55.0],
];
const PATH_AREA5_NEAR_LEDGE_WAY_IN: readonly XZ[] = [
  [0, -54.6],
  [0, -55.4],
];
const PATH_AREA5_FAR_LEDGE_WAY_IN: readonly XZ[] = [
  [0, -64.0],
  [0, -64.5],
];
const PATH_AREA6_WAY_IN: readonly XZ[] = [
  [0, -66.6],
  [0.45, -67.3],
  [0.45, -68.5],
  [0, -69.0],
];
const PATH_AREA6_ESCAPE: readonly XZ[] = [
  [0, -69.0],
  [0.45, -68.5],
  [0.45, -67.3],
  [0, -66.6],
];
const PATH_AREA7_WAY_IN: readonly XZ[] = [
  [0, -72.0],
  [0, -103.0],
];
const PATH_AREA7_ESCAPE: readonly XZ[] = [
  [0, -103.0],
  [0, -72.0],
];
const PATH_AREA8_WAY_IN: readonly XZ[] = [
  [0, -106.2],
  [0, -108.2],
];
const PATH_AREA8_ESCAPE: readonly XZ[] = [
  [0, -108.2],
  [0, -106.2],
];

const INDOOR_RESCUE_PATH_WAY_IN: Readonly<Record<string, readonly XZ[]>> = {
  '3': PATH_AREA3_WAY_IN,
  '4': PATH_AREA4_WAY_IN,
  '4a': PATH_AREA4A_WAY_IN,
  '5': PATH_AREA5_WAY_IN,
  '6': PATH_AREA6_WAY_IN,
  '7': PATH_AREA7_WAY_IN,
  '8': PATH_AREA8_WAY_IN,
};

const INDOOR_RESCUE_PATH_ESCAPE: Readonly<Record<string, readonly XZ[]>> = {
  '3': PATH_AREA3_ESCAPE,
  '4': PATH_AREA4_ESCAPE,
  '4a': PATH_AREA4A_ESCAPE,
  '5': PATH_AREA5_ESCAPE,
  '6': PATH_AREA6_ESCAPE,
  '7': PATH_AREA7_ESCAPE,
  '8': PATH_AREA8_ESCAPE,
};

/** Exported for tests verifying every outdoor rescue path stays clear of colliders. */
export const OUTDOOR_RESCUE_PATHS: ReadonlyArray<{ label: string; areaId: string; escape: boolean; points: readonly XZ[] }> = [
  { label: 'area1-way-in', areaId: '1', escape: false, points: OUTDOOR_PATH_AREA1_WAY_IN },
  { label: 'area1-escape', areaId: '1', escape: true, points: OUTDOOR_PATH_AREA1_ESCAPE },
  { label: 'area2-way-in', areaId: '2', escape: false, points: OUTDOOR_PATH_AREA2_WAY_IN },
  { label: 'area2-escape', areaId: '2', escape: true, points: OUTDOOR_PATH_AREA2_ESCAPE },
];

/** Exported for tests verifying every rescue path (outdoor + indoor + night escape) stays clear of colliders and hazards. */
export const ALL_RESCUE_PATHS: ReadonlyArray<{ label: string; areaId: string; escape: boolean; points: readonly XZ[] }> = [
  ...OUTDOOR_RESCUE_PATHS,
  { label: 'area3-way-in', areaId: '3', escape: false, points: PATH_AREA3_WAY_IN },
  { label: 'area3-escape', areaId: '3', escape: true, points: PATH_AREA3_ESCAPE },
  { label: 'area4-way-in', areaId: '4', escape: false, points: PATH_AREA4_WAY_IN },
  { label: 'area4-escape', areaId: '4', escape: true, points: PATH_AREA4_ESCAPE },
  { label: 'area4a-way-in', areaId: '4a', escape: false, points: PATH_AREA4A_WAY_IN },
  { label: 'area4a-escape', areaId: '4a', escape: true, points: PATH_AREA4A_ESCAPE },
  { label: 'area5-way-in', areaId: '5', escape: false, points: PATH_AREA5_WAY_IN },
  { label: 'area5-escape', areaId: '5', escape: true, points: PATH_AREA5_ESCAPE },
  { label: 'area5-near-ledge-way-in', areaId: '5', escape: false, points: PATH_AREA5_NEAR_LEDGE_WAY_IN },
  { label: 'area5-far-ledge-way-in', areaId: '5', escape: false, points: PATH_AREA5_FAR_LEDGE_WAY_IN },
  { label: 'area6-way-in', areaId: '6', escape: false, points: PATH_AREA6_WAY_IN },
  { label: 'area6-escape', areaId: '6', escape: true, points: PATH_AREA6_ESCAPE },
  { label: 'area7-way-in', areaId: '7', escape: false, points: PATH_AREA7_WAY_IN },
  { label: 'area7-escape', areaId: '7', escape: true, points: PATH_AREA7_ESCAPE },
  { label: 'area8-way-in', areaId: '8', escape: false, points: PATH_AREA8_WAY_IN },
  { label: 'area8-escape', areaId: '8', escape: true, points: PATH_AREA8_ESCAPE },
];

export function nearestPointOnPath(areaId: string, points: readonly XZ[], px: number, pz: number): RescueDoorway {
  let bestDistSq = Infinity;
  let bestX = points[0]![0];
  let bestZ = points[0]![1];
  let bestYaw = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const [ax, az] = points[i]!;
    const [bx, bz] = points[i + 1]!;
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq)) : 0;
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const distSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestX = cx;
      bestZ = cz;
      bestYaw = Math.atan2(dx === 0 ? 0 : -dx, dz === 0 ? 0 : -dz);
    }
  }

  return {
    areaId,
    x: bestX,
    y: floorHeightAt(bestX, bestZ),
    z: bestZ,
    yaw: bestYaw,
  };
}

const DOORWAY_BY_TRANSITION: Readonly<Record<string, DoorwaySpec>> = {
  '2->1': { areaId: '1', x: 6.5, z: 31.0, yaw: CANYON_TO_CAMP_YAW },
  '1->2': { areaId: '2', x: 4.3, z: 27.2, yaw: CANYON_IN_YAW },
  '3->2': { areaId: '2', x: 0, z: 2.2, yaw: Math.PI },
  '2->3': { areaId: '3', x: 0, z: -1.5, yaw: 0 },
  '4->3': { areaId: '3', x: 0, z: -26.2, yaw: Math.PI },
  '3->4': { areaId: '4', x: 0, z: -29.5, yaw: 0 },
  '4a->4': { areaId: '4', x: 3.5, z: -39.75, yaw: Math.PI / 2 },
  '5->4': { areaId: '4', x: 0, z: -51.8, yaw: Math.PI },
  '4->4a': { areaId: '4a', x: 6.0, z: -39.75, yaw: -Math.PI / 2 },
  '4->5': { areaId: '5', x: 0, z: -55.0, yaw: 0 },
  '6->5': { areaId: '5', x: 0, z: -64.2, yaw: Math.PI },
  '5->6': { areaId: '6', x: 0, z: -66.6, yaw: 0 },
  '7->6': { areaId: '6', x: 0, z: -69.0, yaw: Math.PI },
  '6->7': { areaId: '7', x: 0, z: -72.0, yaw: 0 },
  '8->7': { areaId: '7', x: 0, z: -103.0, yaw: Math.PI },
  '7->8': { areaId: '8', x: 0, z: -106.2, yaw: 0 },
};

// Clear center spot on the Tomb Front sand court path, facing the carved door (way in).
const TOMB_FRONT_COURT_PATH: DoorwaySpec = { areaId: '2', x: 0, z: 4.2, yaw: 0 };

const DEFAULT_WAY_IN_DOORWAY: Readonly<Record<string, DoorwaySpec>> = {
  '1': { areaId: '1', x: 25.556, z: 55.011, yaw: CAMP_START_YAW },
  '2': DOORWAY_BY_TRANSITION['1->2']!,
  '3': DOORWAY_BY_TRANSITION['2->3']!,
  '4': DOORWAY_BY_TRANSITION['3->4']!,
  '4a': DOORWAY_BY_TRANSITION['4->4a']!,
  '5': DOORWAY_BY_TRANSITION['4->5']!,
  '6': DOORWAY_BY_TRANSITION['5->6']!,
  '7': DOORWAY_BY_TRANSITION['6->7']!,
  '8': DOORWAY_BY_TRANSITION['7->8']!,
  '9': DOORWAY_BY_TRANSITION['3->2']!,
};

const DEFAULT_ESCAPE_DOORWAY: Readonly<Record<string, DoorwaySpec>> = {
  '1': DOORWAY_BY_TRANSITION['2->1']!,
  '2': DOORWAY_BY_TRANSITION['3->2']!,
  '3': DOORWAY_BY_TRANSITION['4->3']!,
  '4': DOORWAY_BY_TRANSITION['5->4']!,
  '4a': DOORWAY_BY_TRANSITION['4->4a']!,
  '5': DOORWAY_BY_TRANSITION['6->5']!,
  '6': DOORWAY_BY_TRANSITION['7->6']!,
  '7': DOORWAY_BY_TRANSITION['8->7']!,
  '8': DOORWAY_BY_TRANSITION['7->8']!,
  '9': DOORWAY_BY_TRANSITION['3->2']!,
};

function materializeDoorway(spec: DoorwaySpec): RescueDoorway {
  return {
    areaId: spec.areaId,
    x: spec.x,
    y: floorHeightAt(spec.x, spec.z),
    z: spec.z,
    yaw: spec.yaw,
  };
}

export interface StuckRescueState {
  lastDoorway: RescueDoorway | null;
  keyHoldTicks: number;
  keyHoldMs: number;
  keyStale: boolean;
  sessionHoldTicks: number;
  sessionHoldMs: number;
  sessionStale: boolean;
  stuckTicks: number;
  hintRemainingTicks: number;
  anchorX: number | null;
  anchorZ: number | null;
}

export function newStuckRescueState(): StuckRescueState {
  return {
    lastDoorway: null,
    keyHoldTicks: 0,
    keyHoldMs: 0,
    keyStale: false,
    sessionHoldTicks: 0,
    sessionHoldMs: 0,
    sessionStale: false,
    stuckTicks: 0,
    hintRemainingTicks: 0,
    anchorX: null,
    anchorZ: null,
  };
}

export function resetStuckRescueState(rescue: StuckRescueState): void {
  rescue.lastDoorway = null;
  rescue.keyHoldTicks = 0;
  rescue.keyHoldMs = 0;
  rescue.keyStale = false;
  rescue.sessionHoldTicks = 0;
  rescue.sessionHoldMs = 0;
  rescue.sessionStale = false;
  rescue.stuckTicks = 0;
  rescue.hintRemainingTicks = 0;
  rescue.anchorX = null;
  rescue.anchorZ = null;
}

/** Record the doorway crossed when the walker moves from `prevAreaId` into a different area. */
export function observeDoorwayCrossing(
  rescue: StuckRescueState,
  prevAreaId: string,
  state: Pick<FullWalkState, 'walker'>,
): void {
  const currAreaId = areaIdAtPosition(state.walker.x, state.walker.z);
  if (currAreaId === prevAreaId) return;
  const spec = DOORWAY_BY_TRANSITION[`${prevAreaId}->${currAreaId}`];
  if (spec) {
    rescue.lastDoorway = materializeDoorway(spec);
  }
}

/** Return the nearest path spot the player should be rescued to for their current position and phase, facing forward. */
export function resolveRescueDoorway(
  rescue: StuckRescueState,
  state: Pick<FullWalkState, 'walker' | 'mechanisms'>,
): RescueDoorway {
  const currAreaId = areaIdAtPosition(state.walker.x, state.walker.z);
  const escape = state.mechanisms.escapeActive;
  // Order 407: in outdoor areas ("Hold R to step back to the path"), return to the nearest point on the path facing the direction of travel.
  if (currAreaId === '1') {
    const path = escape ? OUTDOOR_PATH_AREA1_ESCAPE : OUTDOOR_PATH_AREA1_WAY_IN;
    return nearestPointOnPath('1', path, state.walker.x, state.walker.z);
  }
  if (currAreaId === '2') {
    const path = escape ? OUTDOOR_PATH_AREA2_ESCAPE : OUTDOOR_PATH_AREA2_WAY_IN;
    return nearestPointOnPath('2', path, state.walker.x, state.walker.z);
  }
  // Order 416: extend nearest-path rescue to indoor areas (3–8, 4a) and the night escape (areas 9–13).
  if (currAreaId === '5') {
    if (!escape && state.mechanisms.bridgeSwingProgress < 0.99) {
      const path = state.walker.z > -59.75 ? PATH_AREA5_NEAR_LEDGE_WAY_IN : PATH_AREA5_FAR_LEDGE_WAY_IN;
      return nearestPointOnPath('5', path, state.walker.x, state.walker.z);
    }
    if (escape && state.mechanisms.escapeBridgeSegmentsBroken > 0) {
      const broken = state.mechanisms.escapeBridgeSegmentsBroken;
      if (broken >= 5) {
        const ledgePath: readonly XZ[] = state.walker.z > -59.75
          ? [[0, -55.4], [0, -54.6]]
          : [[0, -64.5], [0, -64.0]];
        return nearestPointOnPath('5', ledgePath, state.walker.x, state.walker.z);
      }
      const safeStartZ = Math.min(-55.4, -63.5 + broken * 1.5 + 0.3);
      return nearestPointOnPath('5', [[0, safeStartZ], [0, -55.0]], state.walker.x, state.walker.z);
    }
  }
  const indoorTable = escape ? INDOOR_RESCUE_PATH_ESCAPE : INDOOR_RESCUE_PATH_WAY_IN;
  const indoorPath = indoorTable[currAreaId];
  if (indoorPath) {
    return nearestPointOnPath(currAreaId, indoorPath, state.walker.x, state.walker.z);
  }
  if (rescue.lastDoorway && rescue.lastDoorway.areaId === currAreaId) {
    return rescue.lastDoorway;
  }
  const table = escape ? DEFAULT_ESCAPE_DOORWAY : DEFAULT_WAY_IN_DOORWAY;
  const spec = table[currAreaId] ?? DEFAULT_WAY_IN_DOORWAY['1']!;
  return materializeDoorway(spec);
}

/**
 * Track whether the player is pushing against something without moving.
 * Shows the one-line rescue hint after STUCK_TRIGGER_TICKS of pushing within STUCK_ANCHOR_RADIUS_M,
 * and clears it promptly once the player moves free (> STUCK_CLEAR_RADIUS_M).
 * While `holdingRescue` is true, keep an active hint visible until the rescue fires or the player lets go.
 */
export function observeStuckProgress(
  rescue: StuckRescueState,
  state: Pick<FullWalkState, 'stateId' | 'walker'>,
  pushing: boolean,
  ticks: number,
  holdingRescue = false,
): void {
  if (ticks <= 0) return;
  if (atWalkEnd(state)) {
    rescue.stuckTicks = 0;
    rescue.hintRemainingTicks = 0;
    rescue.anchorX = null;
    rescue.anchorZ = null;
    return;
  }
  const { x, z } = state.walker;
  if (rescue.anchorX === null || rescue.anchorZ === null) {
    rescue.anchorX = x;
    rescue.anchorZ = z;
  }
  const distFromAnchor = Math.hypot(x - rescue.anchorX, z - rescue.anchorZ);
  if (distFromAnchor > STUCK_CLEAR_RADIUS_M) {
    rescue.anchorX = x;
    rescue.anchorZ = z;
    rescue.stuckTicks = 0;
    rescue.hintRemainingTicks = 0;
    return;
  }
  if (pushing) {
    if (distFromAnchor > STUCK_ANCHOR_RADIUS_M) {
      rescue.anchorX = x;
      rescue.anchorZ = z;
      rescue.stuckTicks = 0;
    } else {
      rescue.stuckTicks += ticks;
      if (rescue.stuckTicks >= STUCK_TRIGGER_TICKS) {
        rescue.hintRemainingTicks = STUCK_HINT_HOLD_TICKS;
      }
    }
  } else if (!holdingRescue) {
    rescue.stuckTicks = Math.max(0, rescue.stuckTicks - ticks);
    if (rescue.hintRemainingTicks > 0) {
      rescue.hintRemainingTicks = Math.max(0, rescue.hintRemainingTicks - ticks);
    }
  }
}

export function isStuckHintActive(rescue: StuckRescueState): boolean {
  return rescue.hintRemainingTicks > 0;
}

/** True when a desktop R hold outside the walk's end state reaches RESCUE_HOLD_TICKS (or RESCUE_HOLD_MS wall time on slow frames). */
export function keyHoldAsksRescue(
  rescue: StuckRescueState,
  wasAtEnd: boolean,
  state: Pick<FullWalkState, 'stateId'>,
  keyDown: boolean,
  ticks: number,
  elapsedMs = 0,
): boolean {
  if (!keyDown) {
    rescue.keyHoldTicks = 0;
    rescue.keyHoldMs = 0;
    rescue.keyStale = false;
    return false;
  }
  if (wasAtEnd || atWalkEnd(state)) {
    rescue.keyHoldTicks = 0;
    rescue.keyHoldMs = 0;
    rescue.keyStale = true;
    return false;
  }
  if (rescue.keyStale) return false;
  rescue.keyHoldTicks += ticks;
  if (elapsedMs > 0) rescue.keyHoldMs += elapsedMs;
  if (rescue.keyHoldTicks < RESCUE_HOLD_TICKS && rescue.keyHoldMs < RESCUE_HOLD_MS) return false;
  rescue.keyHoldTicks = 0;
  rescue.keyHoldMs = 0;
  rescue.keyStale = true;
  return true;
}

/**
 * True when the headset rescue input is held outside the walk's end state:
 * - Controllers: right thumbstick pressed and held (`right.stickPressed`).
 * - Tracked hands: both hands' middle-finger pinch held (`>= HAND_TURN_CLOSES_AT`).
 */
export function isSessionRescueInputHeld(sample: SessionSample): boolean {
  const { left, right } = sample;
  if (right && right.kind === 'controller') {
    return right.stickPressed === true;
  }
  if (left && left.kind === 'hand' && right && right.kind === 'hand') {
    return (left.middlePinch ?? 0) >= HAND_TURN_CLOSES_AT && (right.middlePinch ?? 0) >= HAND_TURN_CLOSES_AT;
  }
  return false;
}

export function sessionAsksRescue(
  rescue: StuckRescueState,
  wasAtEnd: boolean,
  state: Pick<FullWalkState, 'stateId'>,
  sample: SessionSample,
  ticks: number,
  elapsedMs = 0,
): boolean {
  const held = isSessionRescueInputHeld(sample);
  if (!held) {
    rescue.sessionHoldTicks = 0;
    rescue.sessionHoldMs = 0;
    rescue.sessionStale = false;
    return false;
  }
  if (wasAtEnd || atWalkEnd(state)) {
    rescue.sessionHoldTicks = 0;
    rescue.sessionHoldMs = 0;
    rescue.sessionStale = true;
    return false;
  }
  if (rescue.sessionStale) return false;
  rescue.sessionHoldTicks += ticks;
  if (elapsedMs > 0) rescue.sessionHoldMs += elapsedMs;
  if (rescue.sessionHoldTicks < RESCUE_HOLD_TICKS && rescue.sessionHoldMs < RESCUE_HOLD_MS) return false;
  rescue.sessionHoldTicks = 0;
  rescue.sessionHoldMs = 0;
  rescue.sessionStale = true;
  return true;
}

/**
 * Move the walker back to the last doorway they came through, facing into the room,
 * preserving all progress (mechanisms, visited states, stateId) and all carried items.
 */
export function applyStuckRescue(
  rescue: StuckRescueState,
  state: FullWalkState,
): RescueDoorway | null {
  if (atWalkEnd(state)) return null;
  const target = resolveRescueDoorway(rescue, state);
  const w = state.walker;
  const eyeOffset = Number.isFinite(w.eyeY - w.y) && w.eyeY - w.y > 0.5 ? w.eyeY - w.y : 1.6;
  w.x = target.x;
  w.y = target.y;
  w.eyeY = target.y + eyeOffset;
  w.z = target.z;
  w.yaw = target.yaw;
  w.pitch = 0;
  state.areaId = target.areaId;
  rescue.lastDoorway = target;
  rescue.stuckTicks = 0;
  rescue.hintRemainingTicks = 0;
  rescue.anchorX = target.x;
  rescue.anchorZ = target.z;
  return target;
}

/** One-line stuck hint prompt (desktop, controller, or tracked-hands wording; outdoor path vs indoor doorway). */
export function stuckRescueHintPrompts(
  rescue: StuckRescueState,
  state: FullWalkState,
  eyeHeightM: number,
  inSession = false,
  inputKind: 'controller' | 'hand' = 'controller',
): WorldMessagePlacement[] {
  if (atWalkEnd(state) || !isStuckHintActive(rescue)) return [];
  const w = state.walker;
  const x = w.x - Math.sin(w.yaw) * RESCUE_HINT_AHEAD_M;
  const z = w.z - Math.cos(w.yaw) * RESCUE_HINT_AHEAD_M;
  const outdoor = isOutdoorRescueArea(areaIdAtPosition(w.x, w.z));
  const text = !inSession
    ? (outdoor ? RESCUE_WORDS_OUTDOOR_DESKTOP : RESCUE_WORDS_DESKTOP)
    : inputKind === 'hand'
      ? (outdoor ? RESCUE_WORDS_OUTDOOR_HAND : RESCUE_WORDS_HAND)
      : (outdoor ? RESCUE_WORDS_OUTDOOR_CONTROLLER : RESCUE_WORDS_CONTROLLER);
  return [{
    thing: 'torch',
    kind: 'take',
    text,
    worldPosition: [x, w.y + eyeHeightM - 0.35, z],
    atReadingDistance: true,
    strongShadow: true,
    style: MESSAGE_VISUAL_STYLE,
    walkerDistanceM: RESCUE_HINT_AHEAD_M,
    opacity: 1,
  }];
}

/** Exported for tests verifying every doorway spec is clear of colliders. */
export const ALL_RESCUE_DOORWAY_SPECS: ReadonlyArray<{ label: string; areaId: string; x: number; z: number; yaw: number }> = [
  { label: 'start->1', ...DEFAULT_WAY_IN_DOORWAY['1']! },
  { label: 'tomb-front->2', ...TOMB_FRONT_COURT_PATH },
  ...Object.entries(DOORWAY_BY_TRANSITION).map(([label, spec]) => ({ label, ...spec })),
];
