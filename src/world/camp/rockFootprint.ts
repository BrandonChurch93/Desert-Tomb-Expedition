// Canyon round 8 (staging in code; nothing in the live page calls this yet).
// The same one adjustment as round 7, said another way: "Loose rock 6 at the canyon mouth" stays ONE collider, with the
// id, name, centre and size that world/layout.json gives it, and carries beside them a convex outline seen from above,
// its box less the one corner where no rock is drawn. The list of colliders keeps its length and its order.
// The ordinary resolver (src/scenes/colliders.ts, resolveHorizontalCollision) knows boxes only. What it would have to
// learn is `pushOutOfFootprint` below; `resolveWithFootprints` shows the same result without touching it, by handing
// it every other collider in the list's own order and answering for the outlined one itself.
import type { BoxCollider } from '../../scenes/colliders';
import { CUT_LEG_M, CUT_ROCK_NAME } from './rockContact';

/** A point seen from above: world x, world z, metres. */
export type PlanPoint = readonly [number, number];

/** A collider that may carry a convex outline seen from above (world x and z, corners in order round it, either way). */
export interface FootprintCollider extends BoxCollider {
  footprint?: readonly PlanPoint[];
}

type Resolved = { x: number; z: number; collidedWith: string[] };
/** The shape of the ordinary resolver. */
export type OrdinaryResolver = (
  x: number,
  y: number,
  z: number,
  bodyRadius: number,
  bodyHeight: number,
  colliders: readonly BoxCollider[],
) => Resolved;

/**
 * The outline of an upright, unturned box with its corner toward +x and +z cut off: five corners, the cut running
 * `legM` back along each of the two sides that met there.
 */
export function clippedCornerFootprint(c: BoxCollider, legM: number): PlanPoint[] {
  const minX = c.centre[0] - c.size[0] / 2;
  const maxX = c.centre[0] + c.size[0] / 2;
  const minZ = c.centre[2] - c.size[2] / 2;
  const maxZ = c.centre[2] + c.size[2] / 2;
  const leg = Math.max(0, Math.min(legM, c.size[0], c.size[2]));
  return [
    [minX, minZ],
    [maxX, minZ],
    [maxX, maxZ - leg],
    [maxX - leg, maxZ],
    [minX, maxZ],
  ];
}

/**
 * The collider list with the one rock given its clipped outline. The list keeps its length and its order; the rock
 * keeps its id, name, centre and size; every other collider is returned as it came, the same object.
 */
export function clipRockFootprint(colliders: readonly BoxCollider[], legM: number = CUT_LEG_M): FootprintCollider[] {
  return colliders.map((c) => {
    if (c.name !== CUT_ROCK_NAME || c.turnYRad !== 0 || legM <= 0) return c;
    return { ...c, footprint: clippedCornerFootprint(c, legM) };
  });
}

/**
 * A round body of `radius` at (x, z) against a convex outline: where the body is put, and whether it was touched.
 * It answers as the box does: outside and nearer than the radius, the body is pushed straight away from the nearest
 * point of the outline (square off a side, round a corner); with its middle inside or on the outline, it is put out
 * through the nearest side.
 */
export function pushOutOfFootprint(x: number, z: number, radius: number, footprint: readonly PlanPoint[]): { x: number; z: number; hit: boolean } {
  const n = footprint.length;
  if (n < 3) return { x, z, hit: false };
  // which way round the corners run (twice the area, signed)
  let turn = 0;
  for (let i = 0; i < n; i++) {
    const a = footprint[i];
    const b = footprint[(i + 1) % n];
    turn += a[0] * b[1] - b[0] * a[1];
  }
  const way = turn >= 0 ? 1 : -1;
  let inside = true;
  let nearestSide = -Infinity; // the least depth below a side, as a distance outward (negative inside)
  let sideNx = 0;
  let sideNz = 0;
  let nearestSq = Infinity;
  let nearX = x;
  let nearZ = z;
  for (let i = 0; i < n; i++) {
    const a = footprint[i];
    const b = footprint[(i + 1) % n];
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    const len = Math.hypot(ex, ez);
    if (len === 0) continue;
    // the side's normal, pointing out of the outline
    const nx = (way * ez) / len;
    const nz = (-way * ex) / len;
    const out = (x - a[0]) * nx + (z - a[1]) * nz;
    if (out > 0) inside = false;
    if (out > nearestSide) {
      nearestSide = out;
      sideNx = nx;
      sideNz = nz;
    }
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (len * len)));
    const px = a[0] + t * ex;
    const pz = a[1] + t * ez;
    const sq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (sq < nearestSq) {
      nearestSq = sq;
      nearX = px;
      nearZ = pz;
    }
  }
  if (!inside && nearestSq >= radius * radius) return { x, z, hit: false };
  if (!inside && nearestSq > 1e-8) {
    const dist = Math.sqrt(nearestSq);
    const overlap = radius - dist;
    return { x: x + ((x - nearX) / dist) * overlap, z: z + ((z - nearZ) / dist) * overlap, hit: true };
  }
  // the middle is inside or on the outline: out through the nearest side, and a radius beyond it
  const pen = radius - nearestSide;
  return { x: x + sideNx * pen, z: z + sideNz * pen, hit: true };
}

const runsOf = new WeakMap<object, Array<{ plain: BoxCollider[] } | { outlined: FootprintCollider }>>();

/**
 * The ordinary resolver's answer for a list in which a collider may carry an outline. Colliders without one are
 * handed to the ordinary resolver, in the list's own order, so each is met exactly as it is today; a list with no
 * outline in it goes to the ordinary resolver whole. An outlined collider is met at its place in the list, under the
 * same conditions as a box (active, a wall or an obstacle, within the body's height from 0.15 m above its feet).
 */
export function resolveWithFootprints(
  ordinary: OrdinaryResolver,
  x: number,
  y: number,
  z: number,
  bodyRadius: number,
  bodyHeight: number,
  colliders: readonly FootprintCollider[],
): Resolved {
  let runs = runsOf.get(colliders);
  if (!runs) {
    runs = [];
    let plain: BoxCollider[] = [];
    for (const c of colliders) {
      if (c.footprint) {
        if (plain.length) runs.push({ plain });
        plain = [];
        runs.push({ outlined: c });
      } else {
        plain.push(c);
      }
    }
    if (plain.length) runs.push({ plain });
    runsOf.set(colliders, runs);
  }
  if (runs.length === 1 && 'plain' in runs[0]) return ordinary(x, y, z, bodyRadius, bodyHeight, colliders);
  let rx = x;
  let rz = z;
  const collidedWith: string[] = [];
  const yMin = y + 0.15;
  const yMax = y + bodyHeight;
  for (const run of runs) {
    if ('plain' in run) {
      const r = ordinary(rx, y, rz, bodyRadius, bodyHeight, run.plain);
      rx = r.x;
      rz = r.z;
      collidedWith.push(...r.collidedWith);
      continue;
    }
    const c = run.outlined;
    if (!c.active) continue;
    if (c.category !== 'wall' && c.category !== 'obstacle') continue;
    if (c.centre[1] + c.size[1] / 2 < yMin || c.centre[1] - c.size[1] / 2 > yMax) continue;
    const p = pushOutOfFootprint(rx, rz, bodyRadius, c.footprint!);
    if (!p.hit) continue;
    collidedWith.push(c.name);
    rx = p.x;
    rz = p.z;
  }
  return { x: rx, z: rz, collidedWith };
}
