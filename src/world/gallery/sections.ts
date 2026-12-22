/**
 * The scene's names for the three sections of the Gallery that its south door waits on (Ruling 538pa).
 *
 * Each made file of the Gallery is read through `loadSection(<name>, ...)` (src/core/sectionLoadRetry.ts). In live
 * play a refused file is then asked for again without end, its section stays not ready and hidden, the door stays
 * shut, and nothing made in code is drawn in its place. Capture, the film and tests set no rule: one try, as before.
 */

/** The made hall, the first bay and the small scorpions (`loadHallAndBay1`). */
export const GALLERY_HALL_SECTION = 'gallery_hall';
/** Kings 7 and 2, in full (`loadNearKings`). */
export const GALLERY_KINGS_NEAR_SECTION = 'gallery_kings_near';
/** The far kings: their lighter models first, then the full ones (`loadFarKingsLight`, `loadFarKings`). */
export const GALLERY_KINGS_FAR_SECTION = 'gallery_kings_far';
