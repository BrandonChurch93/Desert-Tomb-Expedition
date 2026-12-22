// Area 8 (The burial chamber) scarabs (kit/02-SUBJECT.md Point 17, cue C02:
// "real size, dark and shining, a few at a time. They sit still until the light reaches them,
// then run for cracks and under things, and never go onto the walker").
// Motion is shared with the treasury via `computeSmallCreaturePose` (no second copy, no Three.js here).
import { computeSmallCreaturePose, type SmallCreaturePose, type SmallCreatureSpec } from '../treasury/spec';
import { BURIAL_BOUNDS, BURIAL_DAIS } from './spec';

const FLOOR_Y = BURIAL_BOUNDS.floorY;
const LOWER_STEP_Y = BURIAL_DAIS.lowerStepTopY;
const PLATFORM_Y = BURIAL_DAIS.platformTopY;

/**
 * Five real-size dark shining scarabs on the Burial Chamber floor and stepped dais:
 * clear of the central doorway aisle, the flanking short oil troughs, and the sarcophagus box.
 * Each sits still until torchlight or oil firelight reaches Area 8, then runs away from the
 * doorway/walker toward wall seams, dais step overhangs, or under the side offering mounds.
 */
export const BURIAL_SCARABS: readonly SmallCreatureSpec[] = [
  {
    id: 'burial_scarab_1',
    kind: 'scarab',
    homePos: [-1.45, FLOOR_Y, -106.2],
    hidePos: [-2.45, FLOOR_Y, -106.9],
    headingRad: -2.2,
    scale: 1.0,
    scatterDelayS: 0.05,
    scatterDurationS: 0.65,
  },
  {
    id: 'burial_scarab_2',
    kind: 'scarab',
    homePos: [1.45, FLOOR_Y, -106.4],
    hidePos: [2.45, FLOOR_Y, -107.1],
    headingRad: 2.1,
    scale: 0.92,
    scatterDelayS: 0.1,
    scatterDurationS: 0.7,
  },
  {
    id: 'burial_scarab_3',
    kind: 'scarab',
    homePos: [-0.35, FLOOR_Y, -107.3],
    hidePos: [-1.35, FLOOR_Y, -107.55],
    headingRad: -1.8,
    scale: 1.05,
    scatterDelayS: 0.03,
    scatterDurationS: 0.58,
  },
  {
    id: 'burial_scarab_4',
    kind: 'scarab',
    homePos: [0.65, LOWER_STEP_Y, -107.72],
    hidePos: [1.72, LOWER_STEP_Y, -107.88],
    headingRad: 1.7,
    scale: 0.95,
    scatterDelayS: 0.14,
    scatterDurationS: 0.68,
  },
  {
    id: 'burial_scarab_5',
    kind: 'scarab',
    homePos: [-1.15, PLATFORM_Y, -108.65],
    hidePos: [-1.82, PLATFORM_Y, -109.35],
    headingRad: -2.35,
    scale: 0.9,
    scatterDelayS: 0.18,
    scatterDurationS: 0.72,
  },
];

/** Over this final share of each run the scarab tucks into its crack (scale tapers to 0). */
export const BURIAL_SCARAB_TUCK_SHARE = 0.15;

export interface BurialScarabPose extends SmallCreaturePose {
  /** 1 while sitting and running, tapering to 0 as it tucks under a mound or into a seam. */
  readonly shown: number;
}

/**
 * Deterministic pose for Burial scarab `index` at walk time `t`.
 * `scatterStartTime` is the walk time (seconds) when light reached Area 8, or `null` while still dark.
 */
export function burialScarabPose(
  index: number,
  t: number,
  scatterStartTime: number | null,
): BurialScarabPose {
  const spec = BURIAL_SCARABS[index];
  const pose = computeSmallCreaturePose(spec, index, t, scatterStartTime);
  const y = spec.homePos[1];
  if (scatterStartTime === null) return { ...pose, y, shown: 1 };
  const u = Math.min(1, Math.max(0, t - scatterStartTime - spec.scatterDelayS) / spec.scatterDurationS);
  const shown = Math.min(1, Math.max(0, (1 - u) / BURIAL_SCARAB_TUCK_SHARE));
  return { ...pose, y, shown };
}
