// Canyon round 7 (staging in code; nothing in the live page calls this yet).
// One local adjustment of contact: the box of "Loose rock 6 at the canyon mouth" (world/layout.json, area 2) loses the
// one corner that stands nearest the route's middle on the canyon side, where no rock is drawn. Every number of the
// rock is read from the collider built from world/layout.json; the only new number is the length of the cut.
// The adjusted rock is three upright boxes that the ordinary resolver (src/scenes/colliders.ts,
// resolveHorizontalCollision) already understands; the resolver is not changed.
import type { BoxCollider } from '../../scenes/colliders';

/** The one rock whose contact is adjusted. */
export const CUT_ROCK_NAME = 'Loose rock 6 at the canyon mouth';

/**
 * How far the cut runs along each of the two box sides that meet at the corner, metres. MEASURED: the finished rock
 * (`front_loose_rocks_hero` in public/assets/camp/tomb_front_hero.glb), where it reaches the walker's body, keeps
 * inside the line x + z = 10.86 between z 11.26 and z 11.60; the box's corner is at (-0.40, 11.60).
 */
export const CUT_LEG_M = 0.34;

/**
 * The collider list with the one rock's box replaced by three boxes that fill the same box less the cut corner:
 * the part on the court side of the cut, the part on the wall side of the cut, and a square turned 45 degrees whose
 * one face is the cut itself. A square turned 45 degrees is the same square whichever way the turn is counted.
 * Every other collider is returned as it came, the same object, in the same order.
 */
export function cutRockCorner(colliders: readonly BoxCollider[], legM: number = CUT_LEG_M): BoxCollider[] {
  const out: BoxCollider[] = [];
  for (const c of colliders) {
    if (c.name !== CUT_ROCK_NAME || c.turnYRad !== 0 || legM <= 0) {
      out.push(c);
      continue;
    }
    const [cx, cy, cz] = c.centre;
    const [sx, sy, sz] = c.size;
    const leg = Math.min(legM, sx, sz);
    const maxX = cx + sx / 2; // the side toward the route's middle
    const maxZ = cz + sz / 2; // the side toward the canyon
    const part = (tag: string, centre: [number, number, number], size: [number, number, number], turnYRad: number): BoxCollider => ({
      ...c,
      id: `${c.id}#${tag}`,
      centre,
      size,
      turnYRad,
    });
    out.push(part('court-side', [cx, cy, cz - leg / 2], [sx, sy, sz - leg], 0));
    out.push(part('wall-side', [cx - leg / 2, cy, cz], [sx - leg, sy, sz], 0));
    out.push(part('cut-face', [maxX - leg, cy, maxZ - leg], [leg * Math.SQRT2, sy, leg * Math.SQRT2], Math.PI / 4));
  }
  return out;
}
