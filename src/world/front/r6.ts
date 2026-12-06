// Front quality round 6 (staging in code, stand-in): broken, overlapping stones at the slot's rim and over the
// entrance, each with its own tone, breaks and contact shade. One switch; off, the entrance is round 5's, as it was.

/** The stones (form and their own paint), the rim standing back behind them, and the drawn rim light cut down. */
export const FRONT_R6_STONES = true;

/** No stone comes nearer the slot's centre line than this (the wall's own line is 1.25 m). */
export const FRONT_R6_RIM_LINE = 1.27;

/** Below this height no rim stone stands further into the court than this z (the body's edge reaches z = 9.8). */
export const FRONT_R6_HEAD_Y = 0.95;
export const FRONT_R6_COURT_Z_LOW = 9.82;
export const FRONT_R6_COURT_Z_HIGH = 9.5;

/** How far the wall's rim stands back behind the stones, by the run into the slot (0 with the stones off). */
export function frontR6RimBack(a: number): number {
  if (!FRONT_R6_STONES) return 0;
  const t = Math.max(0, Math.min(1, (11.7 - a) / 0.9));
  return 0.42 * t * t * (3 - 2 * t);
}
