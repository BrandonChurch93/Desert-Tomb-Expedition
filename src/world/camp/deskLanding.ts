// Canyon rounds 10 and 11 (staging in code; nothing in the live page calls this yet).
// Where a thing lies when the desktop's walker lets it go. As installed (src/walk/live-step.ts, dropHeldLive) it lies
// 0.75 m ahead of him whatever is there or on the way: a walker who faces a rock leaves it inside the rock, and one who
// stands against a small rock or a shut door leaves it on the far side.
// Here the thing goes out from him along the same line and stops short of the first solid it would touch. If nothing
// is in its way it lies 0.75 m ahead, exactly as installed. It is counted with its own bounds (the box round the
// dropped stand-in, DROPPED_THING_REACH: half width and height); where it comes to lie it also keeps a small
// clearance from the loose rocks, because the drawn rocks of the canyon mouth stand out a little past their solids. The test for "free" is the walker's own resolver, asked for a
// body as wide and as tall as the thing where it lies; the resolver is not changed, no collider is added, and a tracked
// hand's let-go is not touched.
import { floorHeightAt, resolveHorizontalCollision, type BoxCollider } from '../../scenes/colliders';
import { DROPPED_THING_REACH, type ToolId } from '../../hands/tools';

/** How far ahead of the walker the desktop's press lets a thing go (src/walk/live-step.ts). */
export const DESK_LET_GO_AHEAD_M = 0.75;
/** A thing let go lies this far above the floor (src/walk/live-step.ts). */
export const LIES_OVER_FLOOR_M = 0.08;
/** The way out from the walker is looked along in steps of one centimetre. */
export const DESK_LANDING_STEP_M = 0.01;
/**
 * Where it lies, the thing's edge keeps this far from the loose rocks of the canyon mouth. MEASURED
 * (deskLanding.test.ts): the drawn loose rocks stand out up to 0.058 m past their solids (0.046 m at rocks 5 to 8);
 * with 0.06 m the thing's edge crosses no drawn loose rock. Walls, cliffs and doors are kept clear by the thing's own
 * width only.
 */
export const DESK_LANDING_CLEAR_M = 0.06;
/** The solids the clearance is kept from, by their names in world/layout.json. */
export const DESK_LANDING_CLEAR_OF = /^Loose rock \d+ at the canyon mouth$/;
/** The resolver counts a solid from this far above the feet it is given (src/scenes/colliders.ts). */
const RESOLVER_BAND_FROM_M = 0.15;

/**
 * True when the thing, lying at this place with its own half width and height, touches no rock, wall or other solid
 * that stops the walker, nor comes within `clearM` of one.
 */
export function thingLiesFree(x: number, z: number, thing: ToolId, colliders: readonly BoxCollider[], clearM = 0): boolean {
  const reach = DROPPED_THING_REACH[thing];
  const lies = floorHeightAt(x, z) + LIES_OVER_FLOOR_M;
  // the resolver's band runs from y + 0.15 to y + bodyHeight: here from where the thing lies to its top
  const r = resolveHorizontalCollision(x, lies - RESOLVER_BAND_FROM_M, z, reach.side + clearM, reach.up + RESOLVER_BAND_FROM_M, colliders as BoxCollider[]);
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
 * It goes out from him along the line he faces. With its own width it may not touch a solid on the way: the first one
 * it would touch ends the way. It lies at the furthest place on that way where it also keeps the clearance from the
 * loose rocks: 0.75 m ahead by the installed arithmetic when the way is free to the end and that place is clear, else
 * nearer him.
 */
export function deskLanding(x: number, z: number, yaw: number, thing: ToolId, colliders: readonly BoxCollider[], clearM = DESK_LANDING_CLEAR_M): DeskLanding {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const rocks = colliders.filter((c) => DESK_LANDING_CLEAR_OF.test(c.name));
  const steps = Math.round(DESK_LET_GO_AHEAD_M / DESK_LANDING_STEP_M);
  let ahead = 0;
  for (let i = 1; i <= steps; i++) {
    // the last step is the installed place, by the installed arithmetic
    const d = i < steps ? i * DESK_LANDING_STEP_M : DESK_LET_GO_AHEAD_M;
    const [px, pz] = [x - sin * d, z - cos * d];
    if (!thingLiesFree(px, pz, thing, colliders)) break;
    if (!thingLiesFree(px, pz, thing, rocks, clearM)) continue;
    if (i === steps) return { x: px, z: pz, aheadM: DESK_LET_GO_AHEAD_M, moved: false };
    ahead = d;
  }
  return { x: x - sin * ahead, z: z - cos * ahead, aheadM: ahead, moved: true };
}
