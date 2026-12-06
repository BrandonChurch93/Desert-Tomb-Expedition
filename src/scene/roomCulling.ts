// Room visibility by where the eye stands (in work).
//
// The nine room groups of the tomb stay in the scene; this file only says which of them need drawing from a
// given eye position.  It reads the rooms' bounds from world/layout.json and a table of which rooms can be seen
// from which.  It is a pure function of the position: the same position always gives the same answer, so no
// state is kept and nothing depends on the path taken.
//
// The order of the rooms is the one in world/layout.json:
//   camp (1) .. front (2) -- ramp (3) -- pillars (4) [+ treasury (4a)] -- bridge (5) -- keyroom (6) -- gallery (7) -- burial (8)
// The escape (area 9) spans the whole tomb and its meshes are switched by the escape state already; it is left alone.

import { LAYOUT_AREAS, type LayoutArea } from '../scenes/colliders';

export type CullRoomId =
  | 'camp'
  | 'front'
  | 'ramp'
  | 'pillars'
  | 'treasury'
  | 'bridge'
  | 'keyroom'
  | 'gallery'
  | 'burial';

export const CULL_ROOM_IDS: readonly CullRoomId[] = [
  'camp',
  'front',
  'ramp',
  'pillars',
  'treasury',
  'bridge',
  'keyroom',
  'gallery',
  'burial',
] as const;

/** Area ids of world/layout.json for the rooms that are culled. */
export const CULL_ROOM_AREA_ID: Readonly<Record<CullRoomId, string>> = {
  camp: '1',
  front: '2',
  ramp: '3',
  pillars: '4',
  treasury: '4a',
  bridge: '5',
  keyroom: '6',
  gallery: '7',
  burial: '8',
};

export type CullVec3 = readonly [number, number, number];

export interface CullBounds {
  readonly min: CullVec3;
  readonly max: CullVec3;
}

function boundsOf(areaId: string): CullBounds {
  const area: LayoutArea | undefined = LAYOUT_AREAS.find((a) => a.id === areaId);
  if (!area) throw new Error(`world/layout.json has no area ${areaId}`);
  return { min: [...area.bounds.min] as CullVec3, max: [...area.bounds.max] as CullVec3 };
}

/** Bounds of every culled room, read from world/layout.json. */
export const CULL_ROOM_BOUNDS: Readonly<Record<CullRoomId, CullBounds>> = Object.fromEntries(
  CULL_ROOM_IDS.map((id) => [id, boundsOf(CULL_ROOM_AREA_ID[id])]),
) as Record<CullRoomId, CullBounds>;

/**
 * Which rooms are drawn when the eye stands in a room.
 *
 * The tomb is one straight axis: the doorways of the ramp, the hall of pillars, the bridge, the key room, the
 * gallery and the burial chamber line up at x = 0.  Rays cast from the film cameras against the fixed solids of
 * world/layout.json (doors counted as open) reach from the tomb front to the burial chamber and back
 * (src/scene/roomCulling.test.ts), so no room on the axis may be left out while the eye stands on the axis.
 * What can be left out safely is what lies off the axis: the camp from inside the tomb, the treasury from
 * everywhere but the hall of pillars and the ramp, and the whole tomb from the camp and the open ground.
 * Two doors end the sight line while they stand fully shut: the tomb door (front | ramp) and the far door of the
 * hall of pillars (pillars | bridge); see CullGates.  The slabs of the key room hang open at rest and are not read.
 */
const AXIS: readonly CullRoomId[] = ['ramp', 'pillars', 'bridge', 'keyroom', 'gallery', 'burial'];

export const ROOM_VISIBILITY: Readonly<Record<CullRoomId, readonly CullRoomId[]>> = {
  camp: ['camp', 'front', 'ramp'],
  front: ['camp', 'front', ...AXIS],
  ramp: ['camp', 'front', 'treasury', ...AXIS],
  pillars: ['front', 'treasury', ...AXIS],
  treasury: ['pillars', 'treasury', 'bridge'],
  bridge: [...AXIS],
  keyroom: [...AXIS],
  gallery: [...AXIS],
  burial: [...AXIS],
};

/** Open ground between the camp and the tomb front: what is drawn there. */
export const OUTDOOR_VISIBILITY: readonly CullRoomId[] = ['camp', 'front', 'ramp'];

/** A room counts as stood in up to this far outside its bounds, so both sides of a doorway are drawn in its throat. */
export const ROOM_MARGIN_M = 1.0;

/** How far past the camp and the front the open ground reaches (x, z), and how high (the canyon rim). */
export const OUTDOOR_REACH_M = 10.0;

const camp = CULL_ROOM_BOUNDS.camp;
const front = CULL_ROOM_BOUNDS.front;

/** The open ground in front of the tomb face (z >= 0), around the camp and the canyon, below the canyon rim. */
export const OUTDOOR_BOUNDS: CullBounds = {
  min: [
    Math.min(camp.min[0], front.min[0]) - OUTDOOR_REACH_M,
    Math.min(camp.min[1], front.min[1]) - ROOM_MARGIN_M,
    Math.max(0, Math.min(camp.min[2], front.min[2])),
  ],
  max: [
    Math.max(camp.max[0], front.max[0]) + OUTDOOR_REACH_M,
    Math.max(camp.max[1], front.max[1]),
    Math.max(camp.max[2], front.max[2]) + OUTDOOR_REACH_M,
  ],
};

export function insideBounds(p: CullVec3, b: CullBounds, margin = 0): boolean {
  return (
    p[0] >= b.min[0] - margin &&
    p[0] <= b.max[0] + margin &&
    p[1] >= b.min[1] - margin &&
    p[1] <= b.max[1] + margin &&
    p[2] >= b.min[2] - margin &&
    p[2] <= b.max[2] + margin
  );
}

/** Every room the position stands in, or within ROOM_MARGIN_M of, in the fixed order of CULL_ROOM_IDS. */
export function roomsAtPosition(p: CullVec3, margin = ROOM_MARGIN_M): CullRoomId[] {
  return CULL_ROOM_IDS.filter((id) => insideBounds(p, CULL_ROOM_BOUNDS[id], margin));
}

/**
 * Doors that end the sight line.  A door counts as shut only while it stands fully shut; anything else, and
 * anything not said, counts as open.
 */
export interface CullGates {
  /** The tomb door slab between the front and the ramp stands fully shut. */
  readonly tombDoorShut?: boolean;
  /** Both leaves of the far door of the hall of pillars stand fully shut. */
  readonly pillarsFarDoorShut?: boolean;
  /** Continuous opening fraction [0, 1] of the sliding far door of the hall of pillars (undefined = fully open). */
  readonly pillarsFarDoorOpenProgress?: number;
}

const OUTSIDE_TOMB_DOOR: readonly CullRoomId[] = ['camp', 'front'];
const AT_TOMB_DOOR: readonly CullRoomId[] = ['front', 'ramp'];
const BEFORE_FAR_DOOR: readonly CullRoomId[] = ['camp', 'front', 'ramp', 'pillars', 'treasury'];
const AT_FAR_DOOR: readonly CullRoomId[] = ['pillars', 'bridge'];

/** Whether `seen` stays drawn from `from` with the doors as they stand.  The two rooms at a shut door stay drawn. */
export function passesGates(from: CullRoomId, seen: CullRoomId, gates: CullGates = {}): boolean {
  if (
    gates.tombDoorShut &&
    OUTSIDE_TOMB_DOOR.includes(from) !== OUTSIDE_TOMB_DOOR.includes(seen) &&
    !AT_TOMB_DOOR.includes(seen)
  ) {
    return false;
  }
  if (
    gates.pillarsFarDoorShut &&
    BEFORE_FAR_DOOR.includes(from) !== BEFORE_FAR_DOOR.includes(seen) &&
    !AT_FAR_DOOR.includes(seen)
  ) {
    return false;
  }
  return true;
}

export type CullZone = 'rooms' | 'outdoor' | 'fallback';

export interface RoomVisibility {
  /** 'rooms': inside (or at the door of) one or more rooms; 'outdoor': open ground; 'fallback': anywhere else. */
  readonly zone: CullZone;
  /** The rooms the position stands in (empty for 'outdoor' and 'fallback'). */
  readonly standingIn: readonly CullRoomId[];
  /** The rooms to draw, in the fixed order of CULL_ROOM_IDS. */
  readonly visible: readonly CullRoomId[];
}

const ALL_VISIBLE: RoomVisibility = { zone: 'fallback', standingIn: [], visible: CULL_ROOM_IDS };

function isFiniteVec(p: CullVec3): boolean {
  return Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
}

/**
 * The rooms to draw from an eye position.  A position in no room and not on the open ground (an overview or a
 * debug camera, or a broken number) draws every room, so nothing ever goes missing by surprise.
 */
export function computeRoomVisibility(p: CullVec3, gates: CullGates = {}): RoomVisibility {
  if (!isFiniteVec(p)) return ALL_VISIBLE;
  const standingIn = roomsAtPosition(p);
  if (standingIn.length > 0) {
    const wanted = new Set<CullRoomId>();
    for (const room of standingIn) {
      for (const v of ROOM_VISIBILITY[room]) if (passesGates(room, v, gates)) wanted.add(v);
    }
    return { zone: 'rooms', standingIn, visible: CULL_ROOM_IDS.filter((id) => wanted.has(id)) };
  }
  if (insideBounds(p, OUTDOOR_BOUNDS)) {
    return { zone: 'outdoor', standingIn: [], visible: CULL_ROOM_IDS.filter((id) => OUTDOOR_VISIBILITY.includes(id)) };
  }
  return ALL_VISIBLE;
}

/** The least of a scene object this file needs (a THREE.Object3D fits). */
export interface CullNode {
  readonly isLight?: boolean;
  readonly layers: { mask: number };
  readonly children: readonly CullNode[];
}

const savedMasks = new WeakMap<object, number>();

/**
 * Takes every drawable thing under `root` out of the drawing (or puts it back) by its layer mask.  Lights are left
 * alone: a fire in a room that is not drawn still lights its neighbours exactly as before.  The `visible` flags are
 * never touched, so whatever else switches them (mechanisms, stand-ins, loaders) goes on working while a room is
 * out, and comes back as it then stands.  Safe to call again and again: parts loaded later are caught the next time.
 */
export function setSubtreeDrawn(root: CullNode, drawn: boolean): number {
  let changed = 0;
  const stack: CullNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop() as CullNode;
    for (const child of node.children) stack.push(child);
    if (node.isLight) continue;
    if (drawn) {
      const saved = savedMasks.get(node);
      if (saved !== undefined) {
        node.layers.mask = saved;
        savedMasks.delete(node);
        changed += 1;
      }
    } else if (!savedMasks.has(node)) {
      savedMasks.set(node, node.layers.mask);
      node.layers.mask = 0;
      changed += 1;
    }
  }
  return changed;
}

/**
 * Applies the answer for an eye position to the room groups.  With `enabled` false every room is drawn (the state
 * before this file existed).  Returns the answer it applied.
 */
export function applyRoomVisibility(
  groups: Readonly<Partial<Record<CullRoomId, CullNode | null | undefined>>>,
  p: CullVec3,
  enabled = true,
  gates: CullGates = {},
): RoomVisibility {
  const result = enabled ? computeRoomVisibility(p, gates) : ALL_VISIBLE;
  for (const id of CULL_ROOM_IDS) {
    const g = groups[id];
    if (!g) continue;
    setSubtreeDrawn(g, result.visible.includes(id));
  }
  return result;
}

/**
 * Tracks nested `renderer.render(scene, camera)` calls (such as a CubeCamera capture fired from a mesh's
 * `onBeforeRender` mid-frame) so that room culling applied for an inner camera is restored to the enclosing camera
 * immediately when the inner render finishes, before the outer render draws its remaining meshes.
 */
export function createRoomCullStack<TCamera>(apply: (camera: TCamera) => void): {
  onBeforeRender: (camera: TCamera) => void;
  onAfterRender: () => void;
  depth: () => number;
} {
  const stack: TCamera[] = [];
  return {
    onBeforeRender(camera: TCamera) {
      stack.push(camera);
      apply(camera);
    },
    onAfterRender() {
      stack.pop();
      if (stack.length > 0) {
        apply(stack[stack.length - 1]!);
      }
    },
    depth: () => stack.length,
  };
}

/**
 * Axis-aligned doorway portal on a Z-normal wall read from world/layout.json.
 * `zFront` is the +Z face of the wall, `zBack` is the -Z face of the wall (`zBack <= zFront`).
 */
export interface DoorwayPortal {
  readonly id: string;
  readonly frontAreaId: string;
  readonly backAreaId: string;
  readonly zFront: number;
  readonly zBack: number;
  readonly centreX: number;
  readonly centreY: number;
  readonly halfWidth: number;
  readonly halfHeight: number;
  /** Whether the -Z face of this doorway wall is sealed enough to clip looking +Z (default true). */
  readonly clipBackward?: boolean;
}

/** Safety margin around each doorway edge (metres) so jambs, bevels and sub-pixel edges never clip. */
export const PORTAL_EDGE_PAD_M = 0.5;

/** Distance from either doorway face within which that portal is not used to clip (metres). */
export const PORTAL_THRESHOLD_MARGIN_M = 1.0;

function readDoorwayPortal(id: string, frontAreaId: string, backAreaId: string): DoorwayPortal {
  const frontArea = LAYOUT_AREAS.find((a) => a.id === frontAreaId);
  const backArea = LAYOUT_AREAS.find((a) => a.id === backAreaId);
  if (!frontArea || !backArea) {
    throw new Error(`world/layout.json missing area for portal ${id} (${frontAreaId} -> ${backAreaId})`);
  }
  const frontDoor = frontArea.doors.find((d) => d.leads_to === backAreaId);
  const backDoor = backArea.doors.find((d) => d.leads_to === frontAreaId);
  if (!frontDoor) {
    throw new Error(`world/layout.json area ${frontAreaId} missing door to ${backAreaId}`);
  }
  const zA = frontDoor.centre[2];
  const zB = backDoor ? backDoor.centre[2] : zA;
  return {
    id,
    frontAreaId,
    backAreaId,
    zFront: Math.max(zA, zB),
    zBack: Math.min(zA, zB),
    centreX: frontDoor.centre[0],
    centreY: frontDoor.centre[1],
    halfWidth: frontDoor.width * 0.5,
    halfHeight: frontDoor.height * 0.5,
  };
}

/**
 * The four interior Z-axis doorways from the hall of pillars to the burial chamber,
 * read directly from world/layout.json.
 */
export const AXIS_DOORWAY_PORTALS: readonly DoorwayPortal[] = [
  readDoorwayPortal('pillars_bridge', '4', '5'),
  // Gallery's near wall at z = -70.2 currently leaves open side gaps around keyroom on main,
  // so bridge_keyroom and keyroom_gallery only clip forward (+Z -> -Z), never backward (-Z -> +Z).
  { ...readDoorwayPortal('bridge_keyroom', '5', '6'), clipBackward: false },
  { ...readDoorwayPortal('keyroom_gallery', '6', '7'), clipBackward: false },
  readDoorwayPortal('gallery_burial', '7', '8'),
] as const;

/**
 * Returns the active doorway portals with the sliding pillar far-door aperture narrowed
 * smoothly by `gates.pillarsFarDoorOpenProgress` (while always keeping `PORTAL_EDGE_PAD_M`).
 */
export function resolveActivePortals(gates: CullGates = {}): DoorwayPortal[] {
  return AXIS_DOORWAY_PORTALS.map((portal) => {
    if (portal.id === 'pillars_bridge') {
      const progress =
        gates.pillarsFarDoorOpenProgress !== undefined
          ? Math.max(0, Math.min(1, gates.pillarsFarDoorOpenProgress))
          : gates.pillarsFarDoorShut
            ? 0
            : 1;
      return {
        ...portal,
        halfWidth: portal.halfWidth * progress,
      };
    }
    return portal;
  });
}

/**
 * Pure 3D geometric visibility test of a world-space AABB through a rectangular Z-plane doorway portal.
 * Returns `false` only when no sight ray from `eye` through the padded portal can intersect the AABB.
 * Conservative on thick walls (uses the closer face of the wall) and disabled within
 * `PORTAL_THRESHOLD_MARGIN_M` of either doorway face.
 */
export function aabbPassesDoorwayPortal(
  eye: CullVec3,
  portal: DoorwayPortal,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  edgePad = PORTAL_EDGE_PAD_M,
  thresholdMargin = PORTAL_THRESHOLD_MARGIN_M,
): boolean {
  const ex = eye[0];
  const ey = eye[1];
  const ez = eye[2];
  const pxMin = portal.centreX - portal.halfWidth - edgePad;
  const pxMax = portal.centreX + portal.halfWidth + edgePad;
  const pyMin = portal.centreY - portal.halfHeight - edgePad;
  const pyMax = portal.centreY + portal.halfHeight + edgePad;

  // Forward (-Z): eye strictly on +Z side of doorway, AABB strictly on -Z side of wall.
  if (ez > portal.zFront + thresholdMargin && maxZ < portal.zBack) {
    const dz = ez - portal.zFront;
    const tNear = (ez - maxZ) / dz;
    const tFar = (ez - minZ) / dz;
    const x1 = ex + (pxMin - ex) * tNear;
    const x2 = ex + (pxMin - ex) * tFar;
    const x3 = ex + (pxMax - ex) * tNear;
    const x4 = ex + (pxMax - ex) * tFar;
    if (maxX < Math.min(x1, x2) || minX > Math.max(x3, x4)) return false;
    const y1 = ey + (pyMin - ey) * tNear;
    const y2 = ey + (pyMin - ey) * tFar;
    const y3 = ey + (pyMax - ey) * tNear;
    const y4 = ey + (pyMax - ey) * tFar;
    if (maxY < Math.min(y1, y2) || minY > Math.max(y3, y4)) return false;
    return true;
  }

  // Backward (+Z): eye strictly on -Z side of doorway, AABB strictly on +Z side of wall.
  if (portal.clipBackward !== false && ez < portal.zBack - thresholdMargin && minZ > portal.zFront) {
    const dz = portal.zBack - ez;
    const tNear = (minZ - ez) / dz;
    const tFar = (maxZ - ez) / dz;
    const x1 = ex + (pxMin - ex) * tNear;
    const x2 = ex + (pxMin - ex) * tFar;
    const x3 = ex + (pxMax - ex) * tNear;
    const x4 = ex + (pxMax - ex) * tFar;
    if (maxX < Math.min(x1, x2) || minX > Math.max(x3, x4)) return false;
    const y1 = ey + (pyMin - ey) * tNear;
    const y2 = ey + (pyMin - ey) * tFar;
    const y3 = ey + (pyMax - ey) * tNear;
    const y4 = ey + (pyMax - ey) * tFar;
    if (maxY < Math.min(y1, y2) || minY > Math.max(y3, y4)) return false;
    return true;
  }

  return true;
}

/** Returns true if a room's bounds lie strictly across at least one portal from `eye`. */
export function roomSeparatedByPortals(
  eye: CullVec3,
  roomBounds: CullBounds,
  portals: readonly DoorwayPortal[],
  thresholdMargin = PORTAL_THRESHOLD_MARGIN_M,
): DoorwayPortal[] {
  const ez = eye[2];
  const active: DoorwayPortal[] = [];
  for (const p of portals) {
    if (ez > p.zFront + thresholdMargin && roomBounds.max[2] <= p.zFront + 0.05) {
      active.push(p);
    } else if (ez < p.zBack - thresholdMargin && roomBounds.min[2] >= p.zBack - 0.05) {
      active.push(p);
    }
  }
  return active;
}
