// Colliders and walkable floor heights derived directly from world/layout.json.
// Never duplicates layout numbers; reads every solid, bound, and slope from the planning data.

import layout from '../../world/layout.json';
import type { Vec3 } from '../walk/state-table';
import { ESCAPE_CEILING_CHUNKS, ESCAPE_FALLEN_COLUMNS, type EscapeRoomId } from './mechanisms';
import { onCampSideOfCliffFace } from '../world/camp/campSandEdge';

export interface LayoutSolid {
  name: string;
  kind: string;
  shape: 'box' | 'cylinder';
  centre: Vec3;
  size: Vec3;
  turn_y_deg?: number;
  tilt_x_deg?: number;
  tilt_z_deg?: number;
  moves?: boolean;
  only_in?: string[];
  hidden_in?: string[];
  overhead?: boolean;
}

export interface LayoutFire {
  name: string;
  p: Vec3;
  state?: string;
  lit_by?: string;
  on_planned_path?: boolean;
}

export interface LayoutArea {
  id: string;
  unit: string;
  name: string;
  bounds: { min: Vec3; max: Vec3 };
  floor_level: number;
  turn_y_deg?: number;
  solids: LayoutSolid[];
  fires: LayoutFire[];
  doors: Array<{ name: string; centre: Vec3; width: number; height: number; leads_to: string }>;
  openings: Array<{ name: string; centre: Vec3; width: number; height: number; leads_to: string }>;
  path: Array<{ p: Vec3; stop_s: number; note: string }>;
  obstacle_start?: { obstacle: string; p: Vec3; note: string };
}

export type ColliderCategory = 'floor' | 'wall' | 'obstacle' | 'ceiling' | 'void';

export interface BoxCollider {
  id: string;
  areaId: string;
  unit: string;
  name: string;
  kind: string;
  category: ColliderCategory;
  shape: 'box' | 'cylinder';
  /** Order 206: round horizontal corners (circle when size[0] == size[2], capsule/stadium otherwise) so a running walker slides past. */
  rounded?: boolean;
  /** Order 407: ankle-height loose rocks (~18-24 cm) that a walking player steps right over without stopping, while remaining solid to 1 mm dropped-tool probes. */
  stepOver?: boolean;
  centre: Vec3;
  size: Vec3;
  turnYRad: number;
  /** Contact follows the rendered mesh's Three.js Y rotation, rather than legacy 2-D XZ yaw. */
  drawnYaw?: boolean;
  /** Optional horizontal corner rounding radius (m) so off-centre walkers slide smoothly into doorways. */
  cornerRadius?: number;
  tiltXRad: number;
  tiltZRad: number;
  moves: boolean;
  escapeOnly: boolean;
  active: boolean;
}

export const LAYOUT_AREAS: readonly LayoutArea[] = (layout as unknown as { areas: LayoutArea[] }).areas;

function classifySolid(kind: string): ColliderCategory {
  if (kind === 'floor' || kind === 'platform' || kind === 'step') return 'floor';
  if (kind === 'wall') return 'wall';
  if (kind === 'ceiling') return 'ceiling';
  if (kind === 'void') return 'void';
  return 'obstacle';
}

const DEG2RAD = Math.PI / 180;
// These measured banks are in the camp's layout even though they frame the entrance.
// Other turned props and the escape boulder retain their established contact behavior.
const BENT_CANYON_BANKS = new Set([
  'Cliff, left of the bent canyon, out to the face at the mouth',
  'Cliff, right of the bent canyon, out to the face at the mouth',
]);
const FALLEN_GALLERY_KING = 'Fallen king across the aisle (King 2 in P12), broken open at the waist';
const ROUNDED_ESCAPE_OBSTACLES = new Set([
  FALLEN_GALLERY_KING,
  'King falling from the right, caught at about 45 degrees (P12)',
  'Sand cone on the gallery floor, 1',
  'Sand cone on the gallery floor, 2',
  'Sand cone on the gallery floor, 3',
]);
// Order 407: small ankle-height loose rocks (~18-24 cm) at the canyon mouth must not stop a walking player.
const STEP_OVER_LOOSE_ROCKS = new Set([
  'Loose rock 5 at the canyon mouth',
  'Loose rock 8 at the canyon mouth',
]);
// Order 407: taller loose rocks at the canyon mouth (30-72 cm) use rounded horizontal profiles so a player slides smoothly past.
const ROUNDED_FRONT_LOOSE_ROCKS = new Set([
  'Loose rock 1 at the canyon mouth',
  'Loose rock 2 at the canyon mouth',
  'Loose rock 3 at the canyon mouth',
  'Loose rock 4 at the canyon mouth',
  'Loose rock 6 at the canyon mouth',
  'Loose rock 7 at the canyon mouth',
]);
// Order 415: decorative wall trims, head-height sconces, and tiny lock lips in areas 3-8 that only snag a walking player.
// Kept solid to 1 mm dropped-tool probes via stepOver (bodyRadius >= 0.05 m).
const STEP_OVER_DECORATIVE_BY_AREA: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['3', new Set(['Dart hole row, left wall', 'Dart hole row, right wall'])],
  ['6', new Set(['Wall torch, far wall', 'Wall torch, right wall'])],
  ['8', new Set(['Lock at the foot of the sarcophagus'])],
]);
const GALLERY_PILLAR_TORCH_RE = /^Wall torch on pillar, (left|right) \d+$/;
// Order 415: non-escape obstacles in areas 3-8 with round/heap profiles (or cylindrical layout shapes) that should
// slide smoothly past a walking player instead of dead-stopping on 90-degree box corners.
const ROUNDED_INTERIOR_OBSTACLES_BY_AREA: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['3', new Set(['Brazier on a tripod'])],
  [
    '4',
    new Set([
      'Bronze mirror on a stand, near right (the big one the sun shaft lands on)',
      'Bronze mirror on a stand, left',
      'Bronze mirror on a stand, far right',
      'Bronze mirror on a stand, small, far',
    ]),
  ],
  [
    '4a',
    new Set([
      'Spoked wheel leaning on the carved wall',
      'Gold statue, toppled against the carved wall',
    ]),
  ],
  ['5', new Set(['Pull chain for the bridge'])],
  ['8', new Set(['Dark heap left of the platform', 'Dark heap right of the platform'])],
]);
// Order 415: modest horizontal corner rounding for rectangular low props, plinths, and aisle curbs in areas 3-8
// so players slide smoothly around corners without losing solid footprint.
const INTERIOR_CORNER_RADIUS_BY_KEY: ReadonlyMap<string, number> = new Map([
  ['4a:Chest, lower left of the stack', 0.1],
  ['4a:Chest, lower right of the stack', 0.1],
  ['4a:Open chest with the gold piece, on top of the stack', 0.1],
  ['4a:Chest at the back, by the black', 0.1],
  ['6:Pedestal', 0.12],
  ['8:Sarcophagus box', 0.1],
  ['8:Short fire trough, left of the steps', 0.12],
  ['8:Short fire trough, right of the steps', 0.12],
  ['8:Treasure along the left wall (chests, jars, stands)', 0.15],
  ['8:Treasure along the right wall (chests, jars, stands)', 0.15],
]);
const GALLERY_PLINTH_RE = /^Plinth, (left|right) \d+$/;
// Low 0.2 m trickle mound in the middle of the Gallery aisle: walk-over floor, not a wall.
const GALLERY_WALK_OVER_SAND_CONE = 'Sand cone under the ceiling crack';
// Ruling 538nw: low ankle-height walk-over props/rocks (494ly two-cans model) that otherwise form narrow pinch traps.
const WALK_OVER_FLOOR_BY_AREA: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['4a', new Set(['Gold vessels in a heap on drifted sand (about 12)'])],
  ['7', new Set([GALLERY_WALK_OVER_SAND_CONE])],
]);

// Ruling 538nw: collider-only seam closures for narrow (0.04..0.200 m) wall/prop pinch pockets,
// plus Order 208 rounded, slightly more generous collision at both Key Room doorways (bridge entry & gallery exit)
// with matching shut-slab widths so the trap state blocks identically.
// Only the invisible collision box changes; no visible mesh moves and no draw calls are added.
const SEAM_CLOSURE_OVERRIDES: ReadonlyMap<
  string,
  { readonly centre: Vec3; readonly size: Vec3; readonly cornerRadius?: number; readonly turnYRad?: number }
> = new Map([
  // Area 1 Rank #14: close 0.103 m canyon-bend seam between left straight cliff and left bent cliff.
  ['1:Cliff, left of the straight canyon', { centre: [-16.25, 13.8, 16.15], size: [30, 30, 12.3] }],
  // Area 2 Ranks #1, #6, #7, #8, #16 (King 7 objection): keep canyon-mouth loose rocks 4/5/7/8 solid so desktop drop
  // stops short of each drawn rock, and widen invisible boxes flush into adjacent cliff/rock while keeping walked-side faces unchanged.
  ['2:Loose rock 4 at the canyon mouth', { centre: [2.0, -1.02, 9.54], size: [0.6, 0.36, 0.92] }],
  ['2:Loose rock 5 at the canyon mouth', { centre: [-0.975, -1.08, 10.62], size: [0.55, 0.24, 0.36] }],
  ['2:Loose rock 7 at the canyon mouth', { centre: [0.95, -1.05, 10.8], size: [0.6, 0.3, 0.4] }],
  ['2:Loose rock 8 at the canyon mouth', { centre: [-1.05, -1.11, 11.6], size: [0.4, 0.18, 0.24] }],
  // Area 3 Rank #9: close 0.150 m pocket between right ramp wall and tripod brazier.
  ['3:Brazier on a tripod', { centre: [1.935, -0.136, -5.324], size: [0.67, 1.05, 0.5] }],
  // Area 4 Rank #3: close 0.083 m pocket between left oil trough and left bronze mirror stand.
  ['4:Bronze mirror on a stand, left', { centre: [-1.917, -2.7, -37.996], size: [0.7, 1.6, 0.3] }],
  // Area 4 Order 253: seal all four behind-trough end pockets (left & right troughs, sun-door z=-53 & entry z=-28 ends)
  // flush to the end walls along the curb line x=±2.25..±2.85, leaving the aisle and Treasury walkway (z in [-40.45,-39.05]) open.
  ['4:Oil trough, left', { centre: [-2.55, -3.15, -40.5], size: [0.6, 0.7, 25.0] }],
  ['4:Oil trough, right, near part', { centre: [2.55, -3.15, -33.525], size: [0.6, 0.7, 11.05], cornerRadius: 0.12 }],
  ['4:Oil trough, right, far part', { centre: [2.55, -3.15, -46.725], size: [0.6, 0.7, 12.55], cornerRadius: 0.12 }],
  // Area 4a Ranks #13 & #17: close 0.105 m chest-to-chest seam and 0.094 m chest-to-jar seam.
  ['4a:Chest, lower right of the stack', { centre: [9.458, -3.275, -39.243], size: [0.61, 0.45, 0.92] }],
  // Area 4a Rank #15: close 0.050 m back-wall seam behind back chest.
  ['4a:Chest at the back, by the black', { centre: [11.335, -3.275, -39.662], size: [0.57, 0.45, 0.9] }],
  // Area 5 Ranks #4 & #5 + Order 208: keep symmetric 0.175 m pockets between far-door gilded pillars (x=±1.175)
  // and doorway surrounds closed, while pulling inner edges back to ±0.970 so they never protrude into the
  // 0.25 m rounded funnel of the bridge-to-key-room doorway (opening x in [-0.720, +0.720], width 1.44 m vs 1.20 m).
  ['5:Gilded surround of the far doorway, left', { centre: [-1.085, -2.2, -64.96], size: [0.23, 2.6, 0.08] }],
  ['5:Gilded surround of the far doorway, right', { centre: [1.085, -2.2, -64.96], size: [0.23, 2.6, 0.08] }],
  ['5:Bridge chamber far wall, part left of opening 1', { centre: [-1.735, 0.5, -65.5], size: [2.03, 8, 1], cornerRadius: 0.25 }],
  ['5:Bridge chamber far wall, part right of the openings', { centre: [1.735, 0.5, -65.5], size: [2.03, 8, 1], cornerRadius: 0.25 }],
  // Area 5 Rank #11: widen Small oil basin 0.200 m flush to left wall (walked-side face stays x = -2.05 / stop x = -1.850).
  ['5:Small oil basin on the near ledge', { centre: [-2.4, -3.3, -55.2], size: [0.7, 0.4, 0.5] }],
  // Area 6 Order 208: round & slightly widen both Key Room doorways (entry 1.20 -> 1.44 m, exit 1.00 -> 1.36 m)
  // while keeping walker centerline inside the visible frames and widening both door slabs to match when shut.
  ['6:Key room near wall, part left of opening 1', { centre: [-1.785, -1.625, -65.995], size: [1.63, 3.75, 0.01] }],
  ['6:Key room near wall, part right of the openings', { centre: [1.185, -1.625, -65.995], size: [0.43, 3.75, 0.01] }],
  ['6:Entry door slab (way in)', { centre: [0, -0.2, -65.85], size: [1.5, 2.2, 0.3] }],
  ['6:Key room far wall, part left of opening 1', { centre: [-2.54, -0.25, -70.1], size: [3.72, 6.5, 0.2], cornerRadius: 0.1 }],
  ['6:Key room far wall, part right of the openings', { centre: [2.54, -0.25, -70.1], size: [3.72, 6.5, 0.2], cornerRadius: 0.1 }],
  // Order 421 (F06): pad the closed far door slab's room-side (+Z) face from -70.00 to -69.82
  // so walking into the closed door stops cleanly at z = -69.62 (0.28 m clear of the carved doorframe
  // at -69.898 and 0.38-0.48 m clear of the closed slab) instead of pushing the camera into the door at -69.80.
  // When open (dropProgress = 0), centre.y = -0.5 lifts the box completely above walker eye height (-1.85).
  ['6:Far door slab (way on)', { centre: [0, -0.5, -70.06], size: [1.42, 2, 0.48] }],
  // Area 9 Order 233: angle the rounded toppling-column collider so a straight centre-aisle runner deflecting off
  // the fallen king glides east (+X, screen-left facing the exit) into the open aisle instead of funneling west
  // into the Plinth, left 7 / Sand cone 1 pocket.
  [
    '9:King falling from the right, caught at about 45 degrees (P12)',
    { centre: [-1.4, -2.263, -97.222], size: [1.2, 3.5, 0.9], turnYRad: 28 * DEG2RAD },
  ],
  // Area 9 Rank #10 + Order 233: keep 0.6 m escape sand cone solid and close flush to Plinth, left 7,
  // while angling its rounded capsule so any north-face contact glides east (+X) into the open aisle with no dead stop.
  [
    '9:Sand cone on the gallery floor, 1',
    { centre: [-1.85, -3.2, -95.2], size: [2.15, 0.6, 1.55], turnYRad: 28 * DEG2RAD },
  ],
]);

// Camp props whose box is turned the way the model is drawn: the cans (Ruling 538my) and, by name, the six other
// turned props of the camp (Ruling 538nc). The oil lamp has no turn. One name more per prop.
// The two cans were walk-over floor from Ruling 538mk to Ruling 538ne; by 538ne item 3 their box, turned as they are
// drawn, stops the walker again (an obstacle, as their kind makes them).
const CAMP_PROPS_TURNED_AS_DRAWN = new Set([
  'Metal cans (2)',
  'Open crate lined with straw (holds the torch, the pry bar and the sun disc)',
  'Folding trestle map table',
  'Canvas ridge tent',
  'Closed crates, stack of 3 right of the tent',
  'Closed crate left of the tent',
  'Closed crate at the right edge',
]);
// Ruling 538ne item 1: these two crates are drawn 0.241 m and 0.381 m from the layout's row (src/world/camp/spec.ts
// CAMP_CLOSED_CRATES draws them here); the box the walker meets stands where the crate is drawn. [x, z]; the
// layout's own row is not changed.
const CAMP_CRATES_DRAWN_MIDDLE: Readonly<Record<string, readonly [number, number]>> = {
  'Closed crate left of the tent': [19.12, 54.12],
  'Closed crate at the right edge': [25.18, 52.32],
};
// Order 211: round the tent corners (0.50 m) and stacked-crates corners (0.08 m) so a walker
// heading from Dig Camp to the canyon mouth slides smoothly past instead of snagging on 90° box corners,
// while preserving >90% model-vertex containment on the crate stack.
const CAMP_CORNER_RADIUS_BY_NAME: Readonly<Record<string, number>> = {
  'Canvas ridge tent': 0.5,
  'Closed crates, stack of 3 right of the tent': 0.08,
};

const CEILING_CHUNK_AREA_ID: Record<EscapeRoomId, string> = {
  burial: '8',
  gallery: '7',
  keyroom: '6',
  bridge: '5',
  pillars: '4',
  ramp: '3',
  outside: '2',
};

const CEILING_CHUNK_COLLIDER_MARGIN_M = 0.002;
const CEILING_CHUNK_COLLIDER_HEIGHT_M = 1.4;

/** Build colliders for all areas (1 through 9, including 4a) directly from world/layout.json. */
export function buildLayoutColliders(): BoxCollider[] {
  const out: BoxCollider[] = [];
  for (const area of LAYOUT_AREAS) {
    area.solids.forEach((s, idx) => {
      const escapeOnly = Boolean(s.only_in && s.only_in.length > 0);
      const walkOverFloor = Boolean(WALK_OVER_FLOOR_BY_AREA.get(area.id)?.has(s.name));
      const seamOverride = SEAM_CLOSURE_OVERRIDES.get(`${area.id}:${s.name}`);
      const drawnMiddle = area.id === '1' && s.kind === 'prop' ? CAMP_CRATES_DRAWN_MIDDLE[s.name] : undefined;
      const centre: Vec3 = seamOverride
        ? [seamOverride.centre[0], seamOverride.centre[1], seamOverride.centre[2]]
        : drawnMiddle
          ? [drawnMiddle[0], s.centre[1], drawnMiddle[1]]
          : [s.centre[0], s.centre[1], s.centre[2]];
      const size: Vec3 = seamOverride
        ? [seamOverride.size[0], seamOverride.size[1], seamOverride.size[2]]
        : [s.size[0], s.size[1], s.size[2]];
      const campCornerRadius = area.id === '1' && s.kind === 'prop' ? CAMP_CORNER_RADIUS_BY_NAME[s.name] : undefined;
      const interiorCornerRadius = !escapeOnly
        ? (INTERIOR_CORNER_RADIUS_BY_KEY.get(`${area.id}:${s.name}`) ??
          (area.id === '7' && GALLERY_PLINTH_RE.test(s.name) ? 0.12 : undefined))
        : undefined;
      const cornerRadius = seamOverride?.cornerRadius ?? campCornerRadius ?? interiorCornerRadius;
      const category = walkOverFloor ? 'floor' : classifySolid(s.kind);
      const isInteriorArea = !escapeOnly && area.id !== '1' && area.id !== '2';
      const isStepOver =
        (area.id === '2' && STEP_OVER_LOOSE_ROCKS.has(s.name)) ||
        (isInteriorArea &&
          (Boolean(STEP_OVER_DECORATIVE_BY_AREA.get(area.id)?.has(s.name)) ||
            (area.id === '7' && GALLERY_PILLAR_TORCH_RE.test(s.name))));
      const isRounded =
        (area.unit === 'escape' && ROUNDED_ESCAPE_OBSTACLES.has(s.name)) ||
        (area.id === '2' && ROUNDED_FRONT_LOOSE_ROCKS.has(s.name)) ||
        (isInteriorArea &&
          category === 'obstacle' &&
          !isStepOver &&
          ((s.shape === 'cylinder' && s.kind !== 'pillar') ||
            Boolean(ROUNDED_INTERIOR_OBSTACLES_BY_AREA.get(area.id)?.has(s.name))));
      out.push({
        id: `${area.id}:${idx}:${s.name}`,
        areaId: area.id,
        unit: area.unit,
        name: s.name,
        kind: s.kind,
        category,
        shape: s.shape === 'cylinder' ? 'cylinder' : 'box',
        ...(isRounded ? { rounded: true } : {}),
        ...(isStepOver ? { stepOver: true } : {}),
        centre,
        size,
        turnYRad: seamOverride?.turnYRad ?? (s.turn_y_deg ?? 0) * DEG2RAD,
        ...((area.unit === 'camp' && s.kind === 'rock' && BENT_CANYON_BANKS.has(s.name)) ||
          (area.unit === 'escape' && s.kind === 'statue' && s.name === FALLEN_GALLERY_KING) ||
          (area.id === '1' && s.kind === 'prop' && CAMP_PROPS_TURNED_AS_DRAWN.has(s.name))
          ? { drawnYaw: true } : {}),
        ...(cornerRadius ? { cornerRadius } : {}),
        tiltXRad: (s.tilt_x_deg ?? 0) * DEG2RAD,
        tiltZRad: (s.tilt_z_deg ?? 0) * DEG2RAD,
        moves: Boolean(s.moves),
        escapeOnly,
        active: !escapeOnly,
      });
    });
  }
  return out;
}

/**
 * Deterministic walkable floor Y height at (x, z) matching world/layout.json geometry:
 * - Area 1 & Area 2 canyon/court: y = -1.2 m
 * - Area 2 sand drift (z from 7.0 down to 0.0): rises smoothly from -1.2 m to 0.0 m at threshold
 * - Area 3 entry ramp (z from 0.0 down to -28.0): slopes linearly 3.5 m down to -3.5 m
 * - Area 4, 4a, 5, 6, 7: y = -3.5 m
 * - Area 8 burial chamber: y = -3.5 m near doorway, raised sarcophagus platform y = -3.0 m for z <= -107.6
 */
export function floorHeightAt(x: number, z: number): number {
  if (z >= 7.0) return -1.2;
  if (z > 0.0) {
    // Sand drift up to tomb threshold (z=7 -> -1.2, z=1.1 -> -0.1, z=0 -> 0)
    const t = (7.0 - z) / 7.0;
    return -1.2 + 1.2 * Math.max(0, Math.min(1, t));
  }
  if (z >= -28.0) {
    // Entry ramp: 3.5 m drop over 28 m
    const t = -z / 28.0;
    return -3.5 * Math.max(0, Math.min(1, t));
  }
  if (Math.abs(x) <= 1.875) {
    // Area 8 burial dais: lower 0.25 m front step z in (-108.0, -107.5], upper platform z in [-111.75, -108.0]
    if (z <= -108.0 && z >= -111.75) return -3.0;
    if (z <= -107.5 && z > -108.0) return -3.25;
  }
  return -3.5;
}

function layoutSolid(areaId: string, name: RegExp): { centre: number[]; size: number[] } {
  const area = LAYOUT_AREAS.find((a) => a.id === areaId);
  const solid = area?.solids.find((s) => name.test(s.name));
  if (!solid) throw new Error(`world/layout.json: area ${areaId} has no solid named ${name}`);
  return solid;
}

/**
 * The shaft under the blade bridge, as world/layout.json gives it (area 5, "Shaft", a void box from wall to wall
 * between the near and the far ledge) and the stone bridge's width ("Stone bridge, no rails").
 * kit/02-SUBJECT.md, The pick-up messages: `messages.unreachable` names "down the shaft under the blade bridge".
 */
export const BRIDGE_SHAFT = (() => {
  const shaft = layoutSolid('5', /^Shaft$/);
  const bridge = layoutSolid('5', /^Stone bridge/);
  return {
    minX: shaft.centre[0] - shaft.size[0] / 2,
    maxX: shaft.centre[0] + shaft.size[0] / 2,
    minZ: shaft.centre[2] - shaft.size[2] / 2,
    maxZ: shaft.centre[2] + shaft.size[2] / 2,
    /** The shaft's floor (the layout's depth of 12 m is CHOSEN there). */
    floorY: shaft.centre[1] - shaft.size[1] / 2,
    /** Half the bridge's width: the deck a walker or a thing can rest on once it is level. */
    deckHalfWidthM: bridge.size[0] / 2,
    /** The span breaks away in this many pieces in the escape (src/scenes/mechanisms.ts, escapeBridgeSegmentsBroken). */
    deckSegments: 5,
  } as const;
})();

/** True where (x, z) lies over the shaft's opening, the level bridge or not. */
export function overBridgeShaft(x: number, z: number): boolean {
  return x > BRIDGE_SHAFT.minX && x < BRIDGE_SHAFT.maxX && z > BRIDGE_SHAFT.minZ && z < BRIDGE_SHAFT.maxZ;
}

/**
 * True where (x, z) has the bridge's deck under it: the bridge swung level (bridgeSwingProgress >= 0.99), within its width,
 * and in the escape not on a piece that has broken away (they go from the far-ledge end, the low z end).
 */
export function onBridgeDeck(x: number, z: number, swingProgress: number, segmentsBroken = 0): boolean {
  if (!overBridgeShaft(x, z)) return false;
  if (swingProgress < 0.99) return false;
  if (Math.abs(x) > BRIDGE_SHAFT.deckHalfWidthM) return false;
  const pieceM = (BRIDGE_SHAFT.maxZ - BRIDGE_SHAFT.minZ) / BRIDGE_SHAFT.deckSegments;
  return z >= BRIDGE_SHAFT.minZ + Math.max(0, segmentsBroken) * pieceM;
}

/** True where a walker or a thing let go has nothing under it but the shaft. */
export function fallsIntoBridgeShaft(x: number, z: number, swingProgress: number, segmentsBroken = 0): boolean {
  return overBridgeShaft(x, z) && !onBridgeDeck(x, z, swingProgress, segmentsBroken);
}

const BRONZE_BLADE_NAME = /^Bronze blade ([1-4])$/i;
const BLADE_CHAIN_LENGTH_M = 7.45; // the drawn blades' chains (world/layout.json, area 5; Ruling 538qd)
const GIANT_SCORPION_NAME = /^Giant scorpion$/i;
const BURIAL_DOORWAY_OVER_NAME = /^Gallery end wall, part over opening 1$/i;
const BURIAL_DOORWAY_OPEN_Y = 1.2;
const BURIAL_DOORWAY_OPEN_H = 4.2;
const BURIAL_DOORWAY_SHUT_Y = -0.1;
const BURIAL_DOORWAY_SHUT_H = 6.8;
const SCORPION_REST_CENTRE: Vec3 = [-2.3, -2.9, -103.4];
const SCORPION_REST_SIZE: Vec3 = [1.6, 1.2, 3.0];
const SCORPION_FIGHT_BLOCK_SIZE: Vec3 = [4.4, 1.6, 2.2];

/**
 * Keep the Area 7 Giant Scorpion collider and Burial doorway aligned with emergence, movement, defeat, and escape.
 * While the scorpion lives (and not in escape), the Burial doorway (z = -104.75) is shut so the walker cannot
 * slip past into Area 8; once defeated (or during the escape), both the scorpion collider and doorway open.
 */
export function syncScorpionCollider(
  colliders: readonly BoxCollider[],
  scorpionEmerged: boolean,
  scorpionDefeated: boolean,
  escapeActive: boolean,
  scorpionPosition: readonly [number, number, number],
): void {
  const open = scorpionDefeated || escapeActive;
  for (const c of colliders) {
    if (c.areaId !== '7') continue;
    if (BURIAL_DOORWAY_OVER_NAME.test(c.name)) {
      c.centre = [c.centre[0], open ? BURIAL_DOORWAY_OPEN_Y : BURIAL_DOORWAY_SHUT_Y, c.centre[2]];
      c.size = [c.size[0], open ? BURIAL_DOORWAY_OPEN_H : BURIAL_DOORWAY_SHUT_H, c.size[2]];
      continue;
    }
    if (!GIANT_SCORPION_NAME.test(c.name)) continue;
    if (open) {
      c.active = false;
    } else if (scorpionEmerged) {
      c.active = true;
      c.centre = [scorpionPosition[0], scorpionPosition[1], scorpionPosition[2]];
      c.size = [...SCORPION_FIGHT_BLOCK_SIZE];
      c.turnYRad = 0;
    } else {
      c.active = true;
      c.centre = [...SCORPION_REST_CENTRE];
      c.size = [...SCORPION_REST_SIZE];
      c.turnYRad = Math.PI * 0.5;
    }
  }
}

/**
 * Keep the four Area 5 bronze blade colliders aligned with their pendulum swing
 * (`bladeAnglesRad`) and drop state (`bladeFallen`).
 */
export function syncBridgeBladeColliders(
  colliders: readonly BoxCollider[],
  bladeAnglesRad: readonly number[],
  bladeFallen: readonly boolean[],
): void {
  for (const c of colliders) {
    if (c.areaId !== '5') continue;
    const match = BRONZE_BLADE_NAME.exec(c.name);
    if (!match) continue;
    const idx = Number(match[1]) - 1;
    c.active = !bladeFallen[idx];
    const angle = bladeAnglesRad[idx] ?? 0;
    c.centre = [Math.sin(angle) * BLADE_CHAIN_LENGTH_M, c.centre[1], c.centre[2]];
  }
}

const ESCAPE_FALLEN_COLUMN_STANDING: readonly {
  readonly layoutName: string;
  readonly standingCentre: readonly [number, number, number];
  readonly standingSize: readonly [number, number, number];
}[] = [
  { layoutName: 'Column, left 3', standingCentre: [-3.9, 1.25, -42.5], standingSize: [1.8, 8.5, 1.8] },
  { layoutName: 'Column, right 2', standingCentre: [3.9, 1.25, -37.0], standingSize: [1.8, 8.5, 1.8] },
  { layoutName: 'Column, left 1', standingCentre: [-3.9, 1.25, -31.5], standingSize: [1.8, 8.5, 1.8] },
];

/**
 * Transforms the 3 Hall of Pillars standing column colliders (`world/layout.json` Area 4,
 * "In the escape: comes down") in-place into their fallen aisle-flank boxes as
 * `m.escapePillarsFallen` advances, and restores them to standing cylinders on reset or way-in.
 * Adds 1 mm XZ clearance so brushing the solid collider never false-triggers float-boundary hits.
 */
export function syncEscapeFallenColumnColliders(
  colliders: readonly BoxCollider[],
  escapeActive: boolean,
  pillarsFallen: number,
): void {
  for (let i = 0; i < ESCAPE_FALLEN_COLUMN_STANDING.length && i < ESCAPE_FALLEN_COLUMNS.length; i++) {
    const entry = ESCAPE_FALLEN_COLUMN_STANDING[i];
    const c = colliders.find((x) => x.areaId === '4' && x.name === entry.layoutName);
    if (!c) continue;
    const fallen = escapeActive && pillarsFallen >= i + 1;
    if (fallen) {
      const spec = ESCAPE_FALLEN_COLUMNS[i];
      c.shape = 'box';
      c.rounded = true;
      c.centre[0] = spec.landingPos[0];
      c.centre[1] = spec.landingPos[1];
      c.centre[2] = spec.landingPos[2];
      c.size[0] = spec.halfExtentsXZ[0] * 2 + 0.002;
      c.size[1] = 1.8;
      c.size[2] = spec.halfExtentsXZ[1] * 2 + 0.002;
      c.moves = true;
      c.active = true;
    } else {
      c.shape = 'cylinder';
      c.rounded = false;
      c.centre[0] = entry.standingCentre[0];
      c.centre[1] = entry.standingCentre[1];
      c.centre[2] = entry.standingCentre[2];
      c.size[0] = entry.standingSize[0];
      c.size[1] = entry.standingSize[1];
      c.size[2] = entry.standingSize[2];
      c.moves = false;
      c.active = true;
    }
  }
}

const ESCAPE_CEILING_CHUNK_BOXES: readonly BoxCollider[] = ESCAPE_CEILING_CHUNKS.map((chunk) => ({
  id: `9:chunk:${chunk.id}`,
  areaId: CEILING_CHUNK_AREA_ID[chunk.room],
  unit: 'escape',
  name: chunk.id,
  kind: 'escape_ceiling_chunk',
  category: 'obstacle',
  shape: 'box',
  rounded: true,
  centre: [chunk.landingPos[0], chunk.landingPos[1], chunk.landingPos[2]],
  size: [
    (chunk.halfExtentsXZ[0] + CEILING_CHUNK_COLLIDER_MARGIN_M) * 2,
    CEILING_CHUNK_COLLIDER_HEIGHT_M,
    (chunk.halfExtentsXZ[1] + CEILING_CHUNK_COLLIDER_MARGIN_M) * 2,
  ],
  turnYRad: 0,
  tiltXRad: 0,
  tiltZRad: 0,
  moves: true,
  escapeOnly: true,
  active: true,
}));

/**
 * Return solid colliders for the escape ceiling chunks that have dropped for the
 * walker's current Z (matching `findFallingPieceWalkerHits`). Kept separate from
 * `buildLayoutColliders()` so `world/layout.json` solid counts stay invariant.
 */
export function escapeCeilingChunkColliders(escapeActive: boolean, walkerZ: number): BoxCollider[] {
  if (!escapeActive) return [];
  const active: BoxCollider[] = [];
  for (let i = 0; i < ESCAPE_CEILING_CHUNKS.length; i++) {
    if (walkerZ >= ESCAPE_CEILING_CHUNKS[i].triggerWalkerZ) {
      active.push(ESCAPE_CEILING_CHUNK_BOXES[i]);
    }
  }
  return active;
}

/** True when a walker at (x, y, z) overlaps an active swinging Area 5 bronze blade. */
export function hitBridgeBlade(
  x: number,
  y: number,
  z: number,
  radius: number,
  eyeHeight: number,
  colliders: readonly BoxCollider[],
): boolean {
  const footY = y + 0.05;
  const headY = y + eyeHeight;
  for (const c of colliders) {
    if (!c.active || c.areaId !== '5' || !BRONZE_BLADE_NAME.test(c.name)) continue;
    const minY = c.centre[1] - c.size[1] * 0.5;
    const maxY = c.centre[1] + c.size[1] * 0.5;
    if (headY < minY || footY > maxY) continue;
    const hx = c.size[0] * 0.5 + radius;
    const hz = c.size[2] * 0.5 + radius;
    if (Math.abs(x - c.centre[0]) <= hx && Math.abs(z - c.centre[2]) <= hz) return true;
  }
  return false;
}

/**
 * The key room's two door slabs (world/layout.json, area 6; kit/02-SUBJECT.md line 79: "The entry slab hangs at
 * z -65.85 and travels 2.2 m down. The far door slab hangs at z -70.15 and travels 2.0 m.").
 */
export const KEY_ROOM_SLABS = [
  { name: /^Entry door slab/i, travelM: 2.2 },
  { name: /^Far door slab/i, travelM: 2.0 },
].map((s) => {
  const solid = layoutSolid('6', s.name);
  return { name: s.name, travelM: s.travelM, restCentreY: solid.centre[1], heightM: solid.size[1], z: solid.centre[2], halfThickM: solid.size[2] / 2 };
});

/** A key room slab's solid goes down with the slab: its centre's height at a drop progress of 0 (up) to 1 (shut). */
export function keyRoomSlabCentreY(slab: { restCentreY: number; travelM: number }, dropProgress: number): number {
  return slab.restCentreY - slab.travelM * Math.max(0, Math.min(1, dropProgress));
}

/**
 * Effective drop progress (0 = open, 1 = shut) for the Key Room far/exit slab into Area 7 (Gallery of Kings).
 * Before the player takes the key and jams the gears (`!keyRoomDoorsLockedOpen`), the exit slab stays shut (1)
 * so nobody can walk past the pedestal into the Gallery without the key (Order 256); once unlocked it lifts
 * with `keyRoomDoorDropProgress` (1 -> 0) and stays open.
 */
export function keyRoomExitDoorDropProgress(
  m: { keyRoomDoorsLockedOpen: boolean; keyRoomDoorDropProgress: number },
): number {
  return m.keyRoomDoorsLockedOpen ? m.keyRoomDoorDropProgress : 1;
}

/** Effective drop progress (0 = open, 1 = shut) for either Key Room slab (entry vs far/exit). */
export function keyRoomSlabDropProgress(
  slab: { name: RegExp },
  m: { keyRoomDoorsLockedOpen: boolean; keyRoomDoorDropProgress: number },
): number {
  return slab.name.test('Far door slab') ? keyRoomExitDoorDropProgress(m) : m.keyRoomDoorDropProgress;
}

/**
 * True when a dropped slab's underside is lower than the walker's eyes over the doorway's floor: the doorway under
 * it stops the walker (the same band as resolveHorizontalCollision), so what lies beyond it is behind a dropped slab.
 */
export function keyRoomSlabStopsWalker(slab: { restCentreY: number; travelM: number; heightM: number; z: number }, dropProgress: number, eyeHeightM: number): boolean {
  const underside = keyRoomSlabCentreY(slab, dropProgress) - slab.heightM / 2;
  return underside <= floorHeightAt(0, slab.z) + eyeHeightM;
}

/**
 * Which side of the key room's slabs a place is on: 0 the bridge side, 1 the key room, 2 the gallery side;
 * -1 inside a slab's own thickness.
 */
export function keyRoomSide(z: number): number {
  const [entry, far] = KEY_ROOM_SLABS;
  if (Math.abs(z - entry.z) <= entry.halfThickM || Math.abs(z - far.z) <= far.halfThickM) return -1;
  if (z > entry.z) return 0;
  if (z > far.z) return 1;
  return 2;
}

// The dig camp's side of its cliff face (Ruling 538ox item 3). world/layout.json turns the camp, so the face (the
// near side of Area 1's "Open sand" slab, with the canyon gap in it) does not run along one z: east of the gap the
// camp's own sand lies below the z of the gap. The line has one source, `onCampSideOfCliffFace` in
// src/world/camp/campSandEdge.ts, which keeps the walker by the same line (Ruling 538qd item 3d): no copy here.

/** Determine which area (1..8, 4a) contains world point (x, z) on the way in. */
export function areaIdAtPosition(x: number, z: number): string {
  if (z > 28.553) return '1';
  if (z > 0.0) return onCampSideOfCliffFace(x, z) ? '1' : '2';
  if (z > -28.0) return '3';
  if (z >= -42.25 && z <= -37.25 && x >= 5.0) return '4a';
  if (z > -53.5) return '4';
  if (z > -65.5) return '5';
  if (z > -70.1) return '6';
  if (z > -104.75) return '7';
  return '8';
}

/**
 * One pass over the solids in the list's order: the body's round is pushed out of each it is in, one at a time.
 * `least`: a reach into a solid no deeper than this is let be (0 on a first pass: every reach is pushed out).
 */
function pushOutOnce(
  x: number,
  z: number,
  yMin: number,
  yMax: number,
  bodyRadius: number,
  colliders: readonly BoxCollider[],
  least: number,
  hit: (c: BoxCollider) => void,
): { x: number; z: number; pushed: number } {
  let rx = x;
  let rz = z;
  let pushed = 0;
  for (const c of colliders) {
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    if (c.stepOver && bodyRadius >= 0.05) continue;
    const cMinY = c.centre[1] - c.size[1] / 2;
    const cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY < yMin || cMinY > yMax) continue;

    // Transform walker XZ into collider local space
    const dx = rx - c.centre[0];
    const dz = rz - c.centre[2];
    // Positive rotation about world Y has the opposite sign in the 2-D XZ calculation.
    const turn = c.drawnYaw ? -c.turnYRad : c.turnYRad;
    const cos = Math.cos(-turn);
    const sin = Math.sin(-turn);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    const hx = c.size[0] / 2;
    const hz = c.size[2] / 2;
    const cornerR = (c.rounded && bodyRadius >= 0.05)
      ? Math.min(hx, hz)
      : (c.cornerRadius ? Math.max(0, Math.min(c.cornerRadius, hx, hz)) : 0);
    const ihx = hx - cornerR;
    const ihz = hz - cornerR;
    const cx = Math.max(-ihx, Math.min(ihx, lx));
    const cz = Math.max(-ihz, Math.min(ihz, lz));
    const ex = lx - cx;
    const ez = lz - cz;
    const distSq = ex * ex + ez * ez;
    const effRadius = bodyRadius + cornerR;

    if (distSq < effRadius * effRadius) {
      if (least > 0 && distSq > 1e-8 && effRadius - Math.sqrt(distSq) <= least) continue;
      hit(c);
      let pushX = 0;
      let pushZ = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const overlap = effRadius - dist;
        pushX = (ex / dist) * overlap;
        pushZ = (ez / dist) * overlap;
      } else {
        // Centre is inside inner box: push out along shortest axis
        const penX = hx - Math.abs(lx) + bodyRadius;
        const penZ = hz - Math.abs(lz) + bodyRadius;
        if (penX < penZ) {
          pushX = lx >= 0 ? penX : -penX;
        } else {
          pushZ = lz >= 0 ? penZ : -penZ;
        }
      }
      // Rotate push vector back to world space
      const wCos = Math.cos(turn);
      const wSin = Math.sin(turn);
      rx += pushX * wCos - pushZ * wSin;
      rz += pushX * wSin + pushZ * wCos;
      pushed = Math.max(pushed, Math.hypot(pushX, pushZ));
    }
  }
  return { x: rx, z: rz, pushed };
}

/**
 * After a walker's first pass a reach into a solid no deeper than this is let be (a thousandth of a millimetre): a
 * push leaves him at his half width from a solid give or take the last bit of the sum, and that bit is not pushed again.
 */
const WALKER_SETTLED_M = 1e-6;
/** His body counts as in a solid when it reaches further than this into it (0.1 mm). */
const WALKER_IN_SOLID_M = 1e-4;
/** The most passes a walker's step takes. A neck whose two sides face each other never settles, however many. */
const WALKER_PASSES = 16;

/**
 * Resolve horizontal circle vs active wall/obstacle OBB colliders in the walker's vertical band.
 * Keeps the walker's round body (radius = walk.bodyWidthM / 2) outside solid walls and obstacles.
 *
 * Without `from` it is one pass over the solids in their order, as it always was: a place is pushed out of each solid
 * it is in, one at a time, and what the last push did to an earlier solid is not looked at again.
 *
 * With `from` (Ruling 538ng: "the walker must neither enter nor stick in a gap narrower than itself") it is a
 * walker's step from a place to (x, z). The pass is taken again while it still pushes, so that a push out of one solid
 * into another is itself pushed out. Where the first pass leaves the body in no solid the place is that pass's own, to
 * the last bit. If the passes do not settle (a gap narrower than the body, whose two sides push him to and fro), he
 * stays at `from`, where his body was in no solid. If his body was already in a solid at `from` (he was put there, or a
 * solid moved onto him), he is not held: he gets the passes' place, so that he can always walk out.
 */
export function resolveHorizontalCollision(
  x: number,
  y: number,
  z: number,
  bodyRadius: number,
  bodyHeight: number,
  colliders: readonly BoxCollider[],
  from?: { x: number; z: number },
): { x: number; z: number; collidedWith: string[] } {
  const collidedWith: string[] = [];
  const yMin = y + 0.15;
  const yMax = y + bodyHeight;
  const seen = new Set<BoxCollider>();
  const hit = (c: BoxCollider): void => {
    if (seen.has(c)) return;
    seen.add(c);
    collidedWith.push(c.name);
  };
  let at = pushOutOnce(x, z, yMin, yMax, bodyRadius, colliders, 0, hit);
  if (!from || at.pushed === 0) return { x: at.x, z: at.z, collidedWith };

  for (let pass = 1; pass < WALKER_PASSES && at.pushed > 0; pass++) {
    at = pushOutOnce(at.x, at.z, yMin, yMax, bodyRadius, colliders, WALKER_SETTLED_M, hit);
  }
  if (at.pushed === 0) return { x: at.x, z: at.z, collidedWith };
  // Not settled. Is his body in a solid where the passes left him, and was it in none where he stood?
  const inSolid = (px: number, pz: number): boolean =>
    pushOutOnce(px, pz, yMin, yMax, bodyRadius - WALKER_IN_SOLID_M, colliders, 0, () => {}).pushed > 0;
  if (inSolid(at.x, at.z) && !inSolid(from.x, from.z)) return { x: from.x, z: from.z, collidedWith };
  return { x: at.x, z: at.z, collidedWith };
}
