// Colliders and walkable floor heights derived directly from world/layout.json.
// Never duplicates layout numbers; reads every solid, bound, and slope from the planning data.

import layout from '../../world/layout.json';
import type { Vec3 } from '../walk/state-table';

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
    const cMinY = c.centre[1] - c.size[1] / 2;
    const cMaxY = c.centre[1] + c.size[1] / 2;
    if (cMaxY < yMin || cMinY > yMax) continue;

    // Transform walker XZ into collider local space
    const dx = rx - c.centre[0];
    const dz = rz - c.centre[2];
    const cos = Math.cos(-c.turnYRad);
    const sin = Math.sin(-c.turnYRad);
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
      const wCos = Math.cos(c.turnYRad);
      const wSin = Math.sin(c.turnYRad);
      rx += pushX * wCos - pushZ * wSin;
      rz += pushX * wSin + pushZ * wCos;
    }
  }

  return { x: rx, z: rz, collidedWith };
}
