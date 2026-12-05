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
