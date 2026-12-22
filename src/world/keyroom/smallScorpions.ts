// The key room's small scorpions (config/showcase.json, creatures.small: "sit still until the light comes, then
// scatter away from the walker's light"; src/walk/STATE-TABLE.md, area 6, Pick-up messages and creatures).
// How one moves is the treasury's: `computeSmallCreaturePose` of `src/world/treasury/spec.ts`, called here with the
// key room's own three places. There is no second copy of it. No three here.
import { computeSmallCreaturePose, type SmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec';
import { KEYROOM_BOUNDS } from './spec';

const FLOOR_Y = KEYROOM_BOUNDS.floorLevel;

/**
 * Three, as in the treasury. Where they sit and the cracks they run into are the builder's. Each sits in the far
 * part of the room, clear of the way through the two doorways (x 0) and of the pedestal, and runs to the foot of a
 * wall. Each run is on a line where the step in x equals the step in z, each with its own wait and its own time.
 */
export const KEYROOM_SMALL_CREATURES: readonly SmallCreatureSpec[] = [
  {
    id: 'keyroom_small_scorpion_1',
    kind: 'scorpion',
    homePos: [0.75, FLOOR_Y, -68.75],
    hidePos: [1.37, FLOOR_Y, -68.13],
    headingRad: 2.3,
    scale: 1.0,
    scatterDelayS: 0.04,
    scatterDurationS: 0.6,
  },
  {
    id: 'keyroom_small_scorpion_2',
    kind: 'scorpion',
    homePos: [-1.75, FLOOR_Y, -67.9],
    hidePos: [-2.57, FLOOR_Y, -68.72],
    headingRad: -0.8,
    scale: 0.9,
    scatterDelayS: 0.1,
    scatterDurationS: 0.75,
  },
  {
    id: 'keyroom_small_scorpion_3',
    kind: 'scorpion',
    homePos: [-1.3, FLOOR_Y, -69.2],
    hidePos: [-2.06, FLOOR_Y, -69.96],
    headingRad: 0.5,
    scale: 0.94,
    scatterDelayS: 0.07,
    scatterDurationS: 0.7,
  },
];

/** Over this last share of its run it goes into its crack: drawn smaller, and at the end not drawn. */
export const KEYROOM_SMALL_CREATURE_TUCK_SHARE = 0.15;

export interface KeyroomSmallCreaturePose extends SmallCreaturePose {
  /** 1 as it sits and runs, down to 0 as it goes into its crack. At 0 it is gone. */
  readonly shown: number;
}

/**
 * Where small scorpion `index` is at `t` of the walk's time. `scatterStartTime` is the second of the walk the
 * light came into the room, or null while it has not.
 */
export function keyroomSmallCreaturePose(
  index: number,
  t: number,
  scatterStartTime: number | null,
): KeyroomSmallCreaturePose {
  const spec = KEYROOM_SMALL_CREATURES[index];
  const pose = computeSmallCreaturePose(spec, index, t, scatterStartTime);
  if (scatterStartTime === null) return { ...pose, shown: 1 };
  const u = Math.min(1, Math.max(0, t - scatterStartTime - spec.scatterDelayS) / spec.scatterDurationS);
  const shown = Math.min(1, Math.max(0, (1 - u) / KEYROOM_SMALL_CREATURE_TUCK_SHARE));
  return { ...pose, shown };
}
