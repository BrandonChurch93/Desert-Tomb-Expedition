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
  /** The entry slab between the blade bridge and the key room stands fully shut. */
  readonly keyRoomEntryShut?: boolean;
  /** The far exit slab between the key room and the gallery stands fully shut. */
  readonly keyRoomExitShut?: boolean;
  /** Restrict visibility to the room(s) the camera stands in (for local CubeCamera reflection probes). */
  readonly localRoomOnly?: boolean;
  /**
   * Ruling 538ge / 538gl: live stereo eye cameras passed ONLY when an immersive headset session is presenting,
   * the night escape is active, and `?farRoomCull` is not disabled. Never set on desktop.
   */
  readonly headsetBurialEscapeEyes?: readonly CullCameraLike[];
}

/** Rooms eligible for the headset-only Burial-escape far-room cut (Ruling 538ge B2). Never gallery, never burial. */
export const HEADSET_FAR_ROOM_CULL_ROOMS: readonly CullRoomId[] = ['keyroom', 'bridge', 'pillars', 'ramp'] as const;
/** Hide when chained-doorway coverage is at or under 0.05% in BOTH eyes (Ruling 538ge B3). */
export const HEADSET_FAR_ROOM_HIDE_PCT = 0.05;
/** Unhide when chained-doorway coverage reaches 0.08% in EITHER eye (Ruling 538ge B3). */
export const HEADSET_FAR_ROOM_SHOW_PCT = 0.08;
/** Default colour of the unlit opaque quad at z = -70.2 behind the 7->6 far doorway (Ruling 538gl). */
export const HEADSET_FAR_ROOM_BLOCKER_HEX = 0x0a0908;
/** Plane z of the unlit opaque far-doorway blocker quad (Ruling 538gl). */
export const HEADSET_FAR_ROOM_BLOCKER_Z = -70.2;

/** Parses `?farRoomCull=0|false` off-switch (default ON in headset sessions, Ruling 538ge B7). */
export function parseFarRoomCullSwitch(search: string | null | undefined): boolean {
  if (!search) return true;
  const params = new URLSearchParams(search);
  const raw = params.get('farRoomCull');
  if (raw === null) return true;
  const v = raw.trim().toLowerCase();
  return v !== '0' && v !== 'false' && v !== 'off';
}

const OUTSIDE_TOMB_DOOR: readonly CullRoomId[] = ['camp', 'front'];
const AT_TOMB_DOOR: readonly CullRoomId[] = ['front', 'ramp'];
const BEFORE_FAR_DOOR: readonly CullRoomId[] = ['camp', 'front', 'ramp', 'pillars', 'treasury'];
const AT_FAR_DOOR: readonly CullRoomId[] = ['pillars', 'bridge'];
const BEFORE_KEY_ENTRY: readonly CullRoomId[] = ['camp', 'front', 'ramp', 'pillars', 'treasury', 'bridge'];
const AT_KEY_ENTRY: readonly CullRoomId[] = ['bridge', 'keyroom'];
const BEFORE_KEY_EXIT: readonly CullRoomId[] = ['camp', 'front', 'ramp', 'pillars', 'treasury', 'bridge', 'keyroom'];
const AT_KEY_EXIT: readonly CullRoomId[] = ['keyroom', 'gallery'];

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
  if (
    gates.keyRoomEntryShut &&
    BEFORE_KEY_ENTRY.includes(from) !== BEFORE_KEY_ENTRY.includes(seen) &&
    !AT_KEY_ENTRY.includes(seen)
  ) {
    return false;
  }
  if (
    gates.keyRoomExitShut &&
    BEFORE_KEY_EXIT.includes(from) !== BEFORE_KEY_EXIT.includes(seen) &&
    !AT_KEY_EXIT.includes(seen)
  ) {
    return false;
  }
  return true;
}

/** Minimal camera surface needed for doorway-portal frustum checks (a THREE.Camera fits). */
export interface CullCameraLike {
  readonly matrixWorld: { readonly elements: ArrayLike<number> };
  readonly matrixWorldInverse: { readonly elements: ArrayLike<number> };
  readonly projectionMatrix: { readonly elements: ArrayLike<number> };
  readonly near?: number;
}

interface GalleryPortal {
  readonly box: CullBounds;
  readonly gate?: keyof CullGates;
}

/** Conservative 3D pad (metres) around every doorway opening from world/layout.json so edge pixels never pop. */
const PORTAL_PAD_M = 0.08;
/** Conservative 2D NDC pad around projected doorway rectangles so multi-sample film jitter never clips an edge. */
const PORTAL_NDC_PAD = 0.015;
/** Margin around Gallery's own room bounds where the camera counts as standing inside the Gallery itself. */
const GALLERY_INSIDE_PAD_M = 0.08;

function doorwayBox(
  areaA: string,
  leadsToA: string,
  areaB?: string,
  leadsToB?: string,
  pad = PORTAL_PAD_M,
): CullBounds {
  const doors: Array<{ centre: readonly [number, number, number]; width: number; height: number }> = [];
  const a = LAYOUT_AREAS.find((x) => x.id === areaA)?.doors.find((d) => d.leads_to === leadsToA);
  if (a) doors.push(a);
  if (areaB && leadsToB) {
    const b = LAYOUT_AREAS.find((x) => x.id === areaB)?.doors.find((d) => d.leads_to === leadsToB);
    if (b) doors.push(b);
  }
  if (doors.length === 0) throw new Error(`world/layout.json missing doorway ${areaA}->${leadsToA}`);
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const d of doors) {
    minX = Math.min(minX, d.centre[0] - d.width / 2);
    maxX = Math.max(maxX, d.centre[0] + d.width / 2);
    minY = Math.min(minY, d.centre[1] - d.height / 2);
    maxY = Math.max(maxY, d.centre[1] + d.height / 2);
    minZ = Math.min(minZ, d.centre[2]);
    maxZ = Math.max(maxZ, d.centre[2]);
  }
  return {
    min: [minX - pad, minY - pad, minZ - pad],
    max: [maxX + pad, maxY + pad, maxZ + pad],
  };
}

/** Ordered south-to-north doorway chain from the Tomb Front to the Gallery of Kings (from world/layout.json). */
const SOUTH_GALLERY_PORTALS: readonly GalleryPortal[] = [
  { box: doorwayBox('2', '3'), gate: 'tombDoorShut' },
  { box: doorwayBox('3', '4') },
  { box: doorwayBox('4', '5', '5', '4'), gate: 'pillarsFarDoorShut' },
  { box: doorwayBox('5', '6', '6', '5'), gate: 'keyRoomEntryShut' },
  { box: doorwayBox('6', '7', '7', '6'), gate: 'keyRoomExitShut' },
];

/** North doorway between the Gallery of Kings and the Burial Chamber (from world/layout.json). */
const NORTH_GALLERY_PORTAL: GalleryPortal = {
  box: doorwayBox('7', '8', '8', '7'),
};

/** Exact (unpadded) doorway chain from Burial toward the far rooms (Ruling 538ge B3/B4). */
const BURIAL_FAR_DOOR_CHAIN: Readonly<Record<'keyroom' | 'bridge' | 'pillars' | 'ramp', readonly CullBounds[]>> = (() => {
  const d87 = doorwayBox('8', '7', '7', '8', 0);
  const d76 = doorwayBox('7', '6', '6', '7', 0);
  const d65 = doorwayBox('6', '5', '5', '6', 0);
  const d54 = doorwayBox('5', '4', '4', '5', 0);
  const d43 = doorwayBox('4', '3', '3', '4', 0);
  return {
    keyroom: [d87, d76],
    bridge: [d87, d76, d65],
    pillars: [d87, d76, d65, d54],
    ramp: [d87, d76, d65, d54, d43],
  };
})();

/**
 * Computes chained-doorway screen-area coverage (in percent of the eye's full viewport, 0..100) for one far room
 * from one live eye camera using its exact projection matrix (off-centre terms included).
 * Fails open (returns 100) if the eye camera is not a finite perspective camera.
 */
export function computeEyeDoorwayChainCoveragePct(
  room: 'keyroom' | 'bridge' | 'pillars' | 'ramp',
  camera: CullCameraLike,
): number {
  const mw = camera.matrixWorld.elements;
  const view = camera.matrixWorldInverse.elements;
  const proj = camera.projectionMatrix.elements;
  if (mw.length < 16 || view.length < 16 || !isPlainPerspective(proj)) return 100;
  const eye: CullVec3 = [mw[12]!, mw[13]!, mw[14]!];
  if (!isFiniteVec(eye)) return 100;
  const near = Math.max(1e-4, typeof camera.near === 'number' && Number.isFinite(camera.near) ? camera.near : 0.05);
  let minX = -1;
  let maxX = 1;
  let minY = -1;
  let maxY = 1;
  for (const box of BURIAL_FAR_DOOR_CHAIN[room]) {
    const rect = projectBoxToNdcRect(box, eye, view, proj, near);
    if (!rect) return 0;
    minX = Math.max(minX, rect[0]);
    maxX = Math.min(maxX, rect[1]);
    minY = Math.max(minY, rect[2]);
    maxY = Math.min(maxY, rect[3]);
    if (minX >= maxX || minY >= maxY) return 0;
  }
  return (((maxX - minX) * (maxY - minY)) / 4) * 100;
}

const headsetHiddenFarRooms = new Set<CullRoomId>();

/** Resets headset far-room hysteresis state (for unit tests and clean session transitions). */
export function resetHeadsetFarRoomCullState(): void {
  headsetHiddenFarRooms.clear();
}

/**
 * Evaluates the headset-only Burial-escape far-room cut (Ruling 538ge B1-B4, Ruling 538gl).
 * Active ONLY when `eyes` has >= 2 live stereo cameras and the player is strictly inside Burial.
 * On the first frame outside Burial (or when `eyes` is absent), clears hysteresis and hides nothing.
 */
function evaluateHeadsetFarRoomCut(
  p: CullVec3,
  eyes: readonly CullCameraLike[] | undefined,
): CullRoomId[] {
  if (!eyes || eyes.length < 2 || !insideBounds(p, CULL_ROOM_BOUNDS.burial, 0)) {
    headsetHiddenFarRooms.clear();
    return [];
  }
  const hidden: CullRoomId[] = [];
  for (const room of HEADSET_FAR_ROOM_CULL_ROOMS) {
    let maxCov = 0;
    for (const eye of eyes) {
      const cov = computeEyeDoorwayChainCoveragePct(room as 'keyroom' | 'bridge' | 'pillars' | 'ramp', eye);
      if (cov > maxCov) maxCov = cov;
    }
    if (headsetHiddenFarRooms.has(room)) {
      if (maxCov >= HEADSET_FAR_ROOM_SHOW_PCT) {
        headsetHiddenFarRooms.delete(room);
      } else {
        hidden.push(room);
      }
    } else if (maxCov <= HEADSET_FAR_ROOM_HIDE_PCT) {
      headsetHiddenFarRooms.add(room);
      hidden.push(room);
    }
  }
  return hidden;
}

function isPlainPerspective(p: ArrayLike<number>): boolean {
  if (p.length < 16) return false;
  for (let i = 0; i < 16; i++) if (!Number.isFinite(p[i])) return false;
  return (
    p[0]! > 0 &&
    p[5]! > 0 &&
    p[11] === -1 &&
    p[14] !== 0 &&
    p[1] === 0 &&
    p[2] === 0 &&
    p[3] === 0 &&
    p[4] === 0 &&
    p[6] === 0 &&
    p[7] === 0 &&
    p[12] === 0 &&
    p[13] === 0 &&
    p[15] === 0
  );
}

// 6 quad faces of a box indexed into the 8 corners [0..7] where bit0=x, bit1=y, bit2=z
const BOX_FACES: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 3, 2], // minZ
  [4, 6, 7, 5], // maxZ
  [0, 2, 6, 4], // minX
  [1, 5, 7, 3], // maxX
  [0, 4, 5, 1], // minY
  [2, 3, 7, 6], // maxY
];

/**
 * Projects a 3D AABB into camera NDC after exact near-plane clipping (`z_view <= -near`).
 * Returns `null` when the entire box lies behind the near plane.
 */
function projectBoxToNdcRect(
  box: CullBounds,
  eye: CullVec3,
  view: ArrayLike<number>,
  proj: ArrayLike<number>,
  near: number,
): [number, number, number, number] | null {
  if (insideBounds(eye, box, near)) {
    return [-1, 1, -1, 1];
  }
  const vx = new Float64Array(8);
  const vy = new Float64Array(8);
  const vz = new Float64Array(8);
  let anyInFront = false;
  for (let c = 0; c < 8; c++) {
    const x = c & 1 ? box.max[0] : box.min[0];
    const y = c & 2 ? box.max[1] : box.min[1];
    const z = c & 4 ? box.max[2] : box.min[2];
    vx[c] = view[0]! * x + view[4]! * y + view[8]! * z + view[12]!;
    vy[c] = view[1]! * x + view[5]! * y + view[9]! * z + view[13]!;
    vz[c] = view[2]! * x + view[6]! * y + view[10]! * z + view[14]!;
    if (vz[c]! <= -near) anyInFront = true;
  }
  if (!anyInFront) return null;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let projected = 0;

  const projectViewPt = (px: number, py: number, pz: number): void => {
    const cx = proj[0]! * px + proj[8]! * pz;
    const cy = proj[5]! * py + proj[9]! * pz;
    const cw = -pz;
    if (!(cw > 1e-6)) return;
    const nx = cx / cw;
    const ny = cy / cw;
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    if (nx < minX) minX = nx;
    if (nx > maxX) maxX = nx;
    if (ny < minY) minY = ny;
    if (ny > maxY) maxY = ny;
    projected += 1;
  };

  for (const face of BOX_FACES) {
    for (let i = 0; i < 4; i++) {
      const a = face[i]!;
      const b = face[(i + 1) & 3]!;
      const za = vz[a]!;
      const zb = vz[b]!;
      const inA = za <= -near;
      const inB = zb <= -near;
      if (inA) projectViewPt(vx[a]!, vy[a]!, za);
      if (inA !== inB) {
        const t = (-near - za) / (zb - za);
        projectViewPt(
          vx[a]! + (vx[b]! - vx[a]!) * t,
          vy[a]! + (vy[b]! - vy[a]!) * t,
          -near,
        );
      }
    }
  }
  if (projected === 0) return null;
  return [minX, maxX, minY, maxY];
}

/**
 * Whether the Gallery of Kings can be seen from `camera` through an open doorway (or chain of open doorways).
 * Returns `true` whenever the camera stands inside the Gallery, when the camera is not a plain perspective
 * camera (fails open), or when a straight ray inside the camera frustum can pass through every open doorway
 * between the camera and the Gallery.
 */
export function isGalleryVisibleFromCamera(camera: CullCameraLike, gates: CullGates = {}): boolean {
  const mw = camera.matrixWorld.elements;
  const view = camera.matrixWorldInverse.elements;
  const proj = camera.projectionMatrix.elements;
  if (mw.length < 16 || view.length < 16 || !isPlainPerspective(proj)) return true;
  const eye: CullVec3 = [mw[12]!, mw[13]!, mw[14]!];
  if (!isFiniteVec(eye)) return true;

  const g = CULL_ROOM_BOUNDS.gallery;
  if (insideBounds(eye, g, GALLERY_INSIDE_PAD_M)) return true;

  const portals: GalleryPortal[] = [];
  if (eye[2] < g.min[2]) {
    // North of the Gallery (Burial Chamber side)
    portals.push(NORTH_GALLERY_PORTAL);
  } else if (eye[2] > g.max[2]) {
    // South of the Gallery (Key Room, Bridge, Pillars, Ramp, Tomb Front)
    for (const portal of SOUTH_GALLERY_PORTALS) {
      if (portal.box.min[2] < eye[2] + PORTAL_PAD_M) {
        portals.push(portal);
      }
    }
  } else {
    // Beside the Gallery in X/Y outside its solid walls
    return false;
  }

  for (const portal of portals) {
    if (portal.gate && gates[portal.gate]) return false;
  }

  const near = Math.max(1e-4, typeof camera.near === 'number' && Number.isFinite(camera.near) ? camera.near : 0.05);
  let winMinX = -1;
  let winMaxX = 1;
  let winMinY = -1;
  let winMaxY = 1;
  for (const portal of portals) {
    const rect = projectBoxToNdcRect(portal.box, eye, view, proj, near);
    if (!rect) return false;
    winMinX = Math.max(winMinX, rect[0] - PORTAL_NDC_PAD);
    winMaxX = Math.min(winMaxX, rect[1] + PORTAL_NDC_PAD);
    winMinY = Math.max(winMinY, rect[2] - PORTAL_NDC_PAD);
    winMaxY = Math.min(winMaxY, rect[3] + PORTAL_NDC_PAD);
    if (winMinX > winMaxX || winMinY > winMaxY) return false;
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
  /** Far rooms hidden by the headset-only Burial-escape visibility pass (Ruling 538ge). */
  readonly headsetFarRoomsHidden?: readonly CullRoomId[];
  /** Whether the unlit opaque far-doorway light blocker at z = -70.2 is shown (Ruling 538gl). */
  readonly headsetKeyroomBlockerVisible?: boolean;
}

const ALL_VISIBLE: RoomVisibility = { zone: 'fallback', standingIn: [], visible: CULL_ROOM_IDS };

function isFiniteVec(p: CullVec3): boolean {
  return Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
}

/**
 * The rooms to draw from an eye position.  A position in no room and not on the open ground (an overview or a
 * debug camera, or a broken number) draws every room, so nothing ever goes missing by surprise.
 */
export function computeRoomVisibility(
  p: CullVec3,
  gates: CullGates = {},
  camera?: CullCameraLike,
): RoomVisibility {
  if (!isFiniteVec(p)) {
    headsetHiddenFarRooms.clear();
    return ALL_VISIBLE;
  }
  const standingIn = roomsAtPosition(p);
  if (standingIn.length > 0) {
    if (gates.localRoomOnly) {
      return { zone: 'rooms', standingIn, visible: standingIn };
    }
    const wanted = new Set<CullRoomId>();
    for (const room of standingIn) {
      for (const v of ROOM_VISIBILITY[room]) if (passesGates(room, v, gates)) wanted.add(v);
    }
    if (camera && wanted.has('gallery') && !isGalleryVisibleFromCamera(camera, gates)) {
      wanted.delete('gallery');
    }
    const headsetFarRoomsHidden = evaluateHeadsetFarRoomCut(p, gates.headsetBurialEscapeEyes);
    const actuallyHidden: CullRoomId[] = [];
    for (const room of headsetFarRoomsHidden) {
      if (room !== 'gallery' && !standingIn.includes(room) && wanted.delete(room)) {
        actuallyHidden.push(room);
      }
    }
    const visible = CULL_ROOM_IDS.filter((id) => wanted.has(id));
    if (actuallyHidden.length > 0) {
      return {
        zone: 'rooms',
        standingIn,
        visible,
        headsetFarRoomsHidden: actuallyHidden,
        headsetKeyroomBlockerVisible: actuallyHidden.includes('keyroom'),
      };
    }
    return { zone: 'rooms', standingIn, visible };
  }
  headsetHiddenFarRooms.clear();
  if (insideBounds(p, OUTDOOR_BOUNDS)) {
    return { zone: 'outdoor', standingIn: [], visible: CULL_ROOM_IDS.filter((id) => OUTDOOR_VISIBILITY.includes(id)) };
  }
  return ALL_VISIBLE;
}

/** The least of a scene object this file needs (a THREE.Object3D fits). */
export interface CullNode {
  readonly isLight?: boolean;
  castShadow?: boolean;
  readonly layers: { mask: number };
  readonly children: readonly CullNode[];
}

const savedMasks = new WeakMap<object, number>();
const savedCastShadow = new WeakMap<object, boolean>();

function subtreeHasShadowLight(root: CullNode): boolean {
  const stack: CullNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop() as CullNode;
    if (node.isLight && node.castShadow) return true;
    for (const child of node.children) stack.push(child);
  }
  return false;
}

/**
 * Ensures meshes under `root` never cast into another area's shadow maps (by clearing `castShadow` while `excluded`
 * is true and restoring each mesh's prior `castShadow` flag when `excluded` is false).  Safe to call repeatedly:
 * parts loaded later are caught on the next frame.
 */
export function setSubtreeForeignShadowExcluded(root: CullNode, excluded: boolean): number {
  let changed = 0;
  const stack: CullNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop() as CullNode;
    for (const child of node.children) stack.push(child);
    if (node.isLight) continue;
    if (excluded) {
      if (node.castShadow === true) {
        if (!savedCastShadow.has(node)) savedCastShadow.set(node, true);
        node.castShadow = false;
        changed += 1;
      }
    } else {
      const saved = savedCastShadow.get(node);
      if (saved !== undefined) {
        node.castShadow = saved;
        savedCastShadow.delete(node);
        changed += 1;
      }
    }
  }
  return changed;
}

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
 * Applies the answer for an eye position (and optional camera frustum) to the room groups.  With `enabled` false
 * every room is drawn (the state before this file existed).  Gallery meshes are also prevented from rendering into
 * another area's shadow maps while culling is enabled.  Returns the answer it applied.
 */
export function applyRoomVisibility(
  groups: Readonly<Partial<Record<CullRoomId, CullNode | null | undefined>>>,
  p: CullVec3,
  enabled = true,
  gates: CullGates = {},
  camera?: CullCameraLike,
  farDoorwayBlocker?: { visible: boolean } | null,
): RoomVisibility {
  const result = enabled ? computeRoomVisibility(p, gates, camera) : ALL_VISIBLE;
  for (const id of CULL_ROOM_IDS) {
    const g = groups[id];
    if (!g) continue;
    setSubtreeDrawn(g, result.visible.includes(id));
  }
  if (farDoorwayBlocker) {
    farDoorwayBlocker.visible = Boolean(enabled && result.headsetKeyroomBlockerVisible);
  }
  const galleryGroup = groups.gallery;
  if (galleryGroup) {
    const excludeForeignShadows = enabled && !subtreeHasShadowLight(galleryGroup);
    setSubtreeForeignShadowExcluded(galleryGroup, excludeForeignShadows);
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
