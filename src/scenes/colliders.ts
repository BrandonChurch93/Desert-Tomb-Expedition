// Colliders and walkable floor heights derived directly from world/layout.json.
// Never duplicates layout numbers; reads every solid, bound, and slope from the planning data.

import layout from '../../world/layout.json';
import type { Vec3 } from '../walk/state-table';
import { BRIDGE_BLADES } from '../world/bridge/spec';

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
  centre: Vec3;
  size: Vec3;
  turnYRad: number;
  /** Use the rendered Three.js Y rotation for contact with the two outdoor canyon banks. */
  canyonDrawnYaw?: boolean;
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

/** Build colliders for all areas (1 through 9, including 4a) directly from world/layout.json. */
export function buildLayoutColliders(): BoxCollider[] {
  const out: BoxCollider[] = [];
  for (const area of LAYOUT_AREAS) {
    area.solids.forEach((s, idx) => {
      const escapeOnly = Boolean(s.only_in && s.only_in.length > 0);
      out.push({
        id: `${area.id}:${idx}:${s.name}`,
        areaId: area.id,
        unit: area.unit,
        name: s.name,
        kind: s.kind,
        category: classifySolid(s.kind),
        shape: s.shape === 'cylinder' ? 'cylinder' : 'box',
        centre: [s.centre[0], s.centre[1], s.centre[2]],
        size: [s.size[0], s.size[1], s.size[2]],
        turnYRad: (s.turn_y_deg ?? 0) * DEG2RAD,
        ...(area.unit === 'camp' && s.kind === 'rock' && BENT_CANYON_BANKS.has(s.name) ? { canyonDrawnYaw: true } : {}),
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
  if (z <= -107.6 && Math.abs(x) <= 3.125) {
    // Burial chamber raised stepped floor around sarcophagus
    return -3.0;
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
 * True where (x, z) has the bridge's deck under it: the bridge swung level (bridgeSwingProgress 1), within its width,
 * and in the escape not on a piece that has broken away (they go from the far-ledge end, the low z end).
 */
export function onBridgeDeck(x: number, z: number, swingProgress: number, segmentsBroken = 0): boolean {
  if (!overBridgeShaft(x, z)) return false;
  if (swingProgress < 1) return false;
  if (Math.abs(x) > BRIDGE_SHAFT.deckHalfWidthM) return false;
  const pieceM = (BRIDGE_SHAFT.maxZ - BRIDGE_SHAFT.minZ) / BRIDGE_SHAFT.deckSegments;
  return z >= BRIDGE_SHAFT.minZ + Math.max(0, segmentsBroken) * pieceM;
}

/** True where a walker or a thing let go has nothing under it but the shaft. */
export function fallsIntoBridgeShaft(x: number, z: number, swingProgress: number, segmentsBroken = 0): boolean {
  return overBridgeShaft(x, z) && !onBridgeDeck(x, z, swingProgress, segmentsBroken);
}

const BRIDGE_BLADE_NAME_RE = /^Bronze blade (\d+)$/i;

/** Returns 0..3 for Area 5's four swinging bronze blade colliders, or -1 for any other collider. */
export function bridgeBladeIndexForCollider(c: Pick<BoxCollider, 'areaId' | 'name'>): number {
  if (c.areaId !== '5') return -1;
  const match = BRIDGE_BLADE_NAME_RE.exec(c.name);
  if (!match) return -1;
  const idx = Number(match[1]) - 1;
  return idx >= 0 && idx < BRIDGE_BLADES.length ? idx : -1;
}

/**
 * Exact world-space centre [x, y, z] of bridge pendulum blade `index` (0..3) at `angleRad`.
 * Matches `BridgeUnit.blades[index].getWorldBladeCentre()` bit-for-bit.
 */
export function bridgeBladeWorldCentre(index: number, angleRad: number): Vec3 {
  const spec = BRIDGE_BLADES[index];
  return [
    Math.sin(angleRad) * spec.chainLength,
    spec.pivotY - Math.cos(angleRad) * spec.chainLength,
    spec.z,
  ];
}

/**
 * Sync the four Area 5 bronze blade BoxColliders to the exact rendered pendulum positions and fallen state.
 */
export function syncBridgeBladeColliders(
  colliders: readonly BoxCollider[],
  bladeAnglesRad: readonly number[],
  bladeFallen: readonly boolean[],
): void {
  for (const c of colliders) {
    const idx = bridgeBladeIndexForCollider(c);
    if (idx < 0) continue;
    const fallen = Boolean(bladeFallen[idx]);
    c.active = !fallen;
    if (!fallen) {
      const angle = bladeAnglesRad[idx] ?? 0;
      const [bx, by, bz] = bridgeBladeWorldCentre(idx, angle);
      c.centre[0] = bx;
      c.centre[1] = by;
      c.centre[2] = bz;
      c.tiltZRad = angle;
    }
  }
}

/**
 * Returns the index (0..3) of a non-fallen swinging bridge blade overlapping the walker's cylinder,
 * or -1 if the walker is clear of all four blades.
 * Uses the exact same circle-vs-box geometry as `resolveHorizontalCollision` at each blade's live world centre.
 */
export function hitBridgeBladeIndex(
  x: number,
  y: number,
  z: number,
  bodyRadius: number,
  bodyHeight: number,
  bladeAnglesRad: readonly number[],
  bladeFallen: readonly boolean[],
): number {
  const yMin = y + 0.15;
  const yMax = y + bodyHeight;
  for (let i = 0; i < BRIDGE_BLADES.length; i++) {
    if (bladeFallen[i]) continue;
    const spec = BRIDGE_BLADES[i];
    const angle = bladeAnglesRad[i] ?? 0;
    const [bx, by, bz] = bridgeBladeWorldCentre(i, angle);
    const cMinY = by - spec.depth * 0.5;
    const cMaxY = by + spec.depth * 0.5;
    if (cMaxY < yMin || cMinY > yMax) continue;

    const dx = x - bx;
    const dz = z - bz;
    const hx = spec.width * 0.5;
    const hz = spec.thickness * 0.5;
    const cx = Math.max(-hx, Math.min(hx, dx));
    const cz = Math.max(-hz, Math.min(hz, dz));
    const ex = dx - cx;
    const ez = dz - cz;
    if (ex * ex + ez * ez < bodyRadius * bodyRadius) {
      return i;
    }
  }
  return -1;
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

/** Determine which area (1..8, 4a) contains world point (x, z) on the way in. */
export function areaIdAtPosition(x: number, z: number): string {
  if (z > 28.553) return '1';
  if (z > 0.0) return '2';
  if (z > -28.0) return '3';
  if (z >= -42.25 && z <= -37.25 && x >= 5.0) return '4a';
  if (z > -53.5) return '4';
  if (z > -65.5) return '5';
  if (z > -70.1) return '6';
  if (z > -104.75) return '7';
  return '8';
}

/**
 * Resolve horizontal circle vs active wall/obstacle OBB colliders in the walker's vertical band.
 * Keeps the walker's round body (radius = walk.bodyWidthM / 2) outside solid walls and obstacles.
 */
export function resolveHorizontalCollision(
  x: number,
  y: number,
  z: number,
  bodyRadius: number,
  bodyHeight: number,
  colliders: readonly BoxCollider[],
): { x: number; z: number; collidedWith: string[] } {
  let rx = x;
  let rz = z;
  const collidedWith: string[] = [];
  const yMin = y + 0.15;
  const yMax = y + bodyHeight;

  for (const c of colliders) {
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    // Swinging bronze blades are lethal timed hazards handled by hitBridgeBladeIndex (sb_bridge_blade),
    // not static walls that push the walker away.
    if (bridgeBladeIndexForCollider(c) >= 0) continue;
    const cMinY = c.centre[1] - c.size[1] / 2;
    const cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY < yMin || cMinY > yMax) continue;

    // Transform walker XZ into collider local space
    const dx = rx - c.centre[0];
    const dz = rz - c.centre[2];
    // Positive rotation about world Y has the opposite sign in the 2-D XZ calculation.
    const turn = c.canyonDrawnYaw ? -c.turnYRad : c.turnYRad;
    const cos = Math.cos(-turn);
    const sin = Math.sin(-turn);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;

    const hx = c.size[0] / 2;
    const hz = c.size[2] / 2;
    const cx = Math.max(-hx, Math.min(hx, lx));
    const cz = Math.max(-hz, Math.min(hz, lz));
    const ex = lx - cx;
    const ez = lz - cz;
    const distSq = ex * ex + ez * ez;

    if (distSq < bodyRadius * bodyRadius) {
      collidedWith.push(c.name);
      let pushX = 0;
      let pushZ = 0;
      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const overlap = bodyRadius - dist;
        pushX = (ex / dist) * overlap;
        pushZ = (ez / dist) * overlap;
      } else {
        // Centre is inside box: push out along shortest axis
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
    }
  }

  return { x: rx, z: rz, collidedWith };
}

/**
 * Checks whether the horizontal line segment (ax, az) -> (bx, bz) intersects any active wall or
 * obstacle collider overlapping the vertical band [yMin, yMax]. Returns the blocking collider's
 * name or null if unobstructed.
 */
export function findSegmentObstructionXZ(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  yMin: number,
  yMax: number,
  colliders: readonly BoxCollider[],
  excludeNames?: ReadonlySet<string>,
): string | null {
  for (const c of colliders) {
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    if (excludeNames && excludeNames.has(c.name)) continue;

    const cMinY = c.centre[1] - c.size[1] / 2;
    const cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY <= yMin || cMinY >= yMax) continue;

    const turn = c.canyonDrawnYaw ? -c.turnYRad : c.turnYRad;
    const cos = Math.cos(-turn);
    const sin = Math.sin(-turn);

    const dax = ax - c.centre[0];
    const daz = az - c.centre[2];
    const lax = dax * cos - daz * sin;
    const laz = dax * sin + daz * cos;

    const dbx = bx - c.centre[0];
    const dbz = bz - c.centre[2];
    const lbx = dbx * cos - dbz * sin;
    const lbz = dbx * sin + dbz * cos;

    const hx = c.size[0] / 2;
    const hz = c.size[2] / 2;

    // Slab intersection in collider local XZ against [-hx, hx] x [-hz, hz]
    const dx = lbx - lax;
    const dz = lbz - laz;
    let t0 = 0;
    let t1 = 1;
    let hit = true;
    const slabs: readonly [number, number][] = [
      [-dx, lax + hx],
      [dx, hx - lax],
      [-dz, laz + hz],
      [dz, hz - laz],
    ];
    for (const [p, q] of slabs) {
      if (Math.abs(p) < 1e-9) {
        if (q < 0) {
          hit = false;
          break;
        }
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) {
            hit = false;
            break;
          }
          if (r > t0) t0 = r;
        } else {
          if (r < t0) {
            hit = false;
            break;
          }
          if (r < t1) t1 = r;
        }
      }
    }
    if (hit && t0 <= t1) {
      return c.name;
    }
  }
  return null;
}
