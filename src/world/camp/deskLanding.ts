// Canyon round 10 (staging in code; nothing in the live page calls this yet).
// Where a thing lies when the desktop's walker lets it go. As installed (src/walk/live-step.ts, dropHeldLive) it lies
// 0.75 m ahead of him whatever is there, so a walker who faces a rock leaves it inside the rock. Here: if the thing,
// with its own width, lies free 0.75 m ahead, it lies there exactly as installed. If that place is in a rock or a wall,
// it lies on the near free sand instead: the furthest place along the same line, starting from him, that it reaches
// without crossing a solid. The test for "free" is the walker's own resolver, asked for a body as wide and as tall as
// the thing where it lies; the resolver is not changed, no collider is added, and a tracked hand's let-go is not touched.
import { floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { DROPPED_THING_REACH, type ToolId } from '../../hands/tools';

/** How far ahead of the walker the desktop's press lets a thing go (src/walk/live-step.ts). */
export const DESK_LET_GO_AHEAD_M = 0.75;
/** A thing let go lies this far above the floor (src/walk/live-step.ts). */
export const LIES_OVER_FLOOR_M = 0.08;
/** The near free sand is looked for in steps of one centimetre from the walker outward. */
export const DESK_LANDING_STEP_M = 0.01;
/** The resolver counts a solid from this far above the feet it is given (src/scenes/colliders.ts). */
const RESOLVER_BAND_FROM_M = 0.15;

/** True when the thing, lying at this place with its own half width and height, touches no rock, wall or other solid that stops the walker. */
export function thingLiesFree(x: number, z: number, thing: ToolId, colliders: readonly BoxCollider[]): boolean {
  const reach = DROPPED_THING_REACH[thing];
  const lies = floorHeightAt(x, z) + LIES_OVER_FLOOR_M;
  // the resolver's band runs from y + 0.15 to y + bodyHeight: here from where the thing lies to its top
  const r = resolveHorizontalCollision(x, lies - RESOLVER_BAND_FROM_M, z, reach.side, reach.up + RESOLVER_BAND_FROM_M, colliders as BoxCollider[]);
  return r.collidedWith.length === 0;
}

export interface DeskLanding {
  x: number;
  z: number;
  /** How far ahead of the walker's middle the thing lies. */
  aheadM: number;
  /** False: it lies where the installed rule puts it. */
  moved: boolean;
}

/**
 * Where the thing lies when the desktop's walker at (x, z), facing `yaw`, lets it go.
 * `stopAtFirstSolid` is a wider variant, measured in the test and not used by the offered patch: with it a thing
 * whose place 0.75 m ahead is free but lies beyond a solid (the far side of a rock, the far side of a shut door) also
 * stops short of that solid. Without it such a thing lies beyond the solid, as installed.
 */
export function deskLanding(
  x: number,
  z: number,
  yaw: number,
  thing: ToolId,
  colliders: readonly BoxCollider[],
  stopAtFirstSolid = false,
): DeskLanding {
  // the installed place, by the installed arithmetic
  const farX = x - Math.sin(yaw) * DESK_LET_GO_AHEAD_M;
  const farZ = z - Math.cos(yaw) * DESK_LET_GO_AHEAD_M;
  const farFree = thingLiesFree(farX, farZ, thing, colliders);
  if (farFree && !stopAtFirstSolid) return { x: farX, z: farZ, aheadM: DESK_LET_GO_AHEAD_M, moved: false };
  let ahead = 0;
  let stopped = false;
  const steps = Math.round(DESK_LET_GO_AHEAD_M / DESK_LANDING_STEP_M);
  for (let i = 1; i < steps; i++) {
    const d = i * DESK_LANDING_STEP_M;
    if (!thingLiesFree(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, thing, colliders)) { stopped = true; break; }
    ahead = d;
  }
  if (farFree && !stopped) return { x: farX, z: farZ, aheadM: DESK_LET_GO_AHEAD_M, moved: false };
  return { x: x - Math.sin(yaw) * ahead, z: z - Math.cos(yaw) * ahead, aheadM: ahead, moved: true };
}
