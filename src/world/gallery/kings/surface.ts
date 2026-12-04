/**
 * Gallery kings: surface calibration shared by all eight king figures.
 *
 * The shared gold relief scale (`galleryLighting.goldNormalScale` in config/look.json) is set low
 * for the pillars' smooth gold shafts. The kings carry carved faces, collars, belts and a hammered
 * surface in their own maps (pipeline/kings/polish_maps.py), so they multiply that scale here and
 * leave the shared number alone.
 */
import { GALLERY_LIGHTING_CONFIG } from '../lighting';

/** Kings-only multiplier on the shared gold relief scale. */
export const KING_NORMAL_SCALE_MULTIPLIER = 2.6;

/** Relief scale applied to every king material. */
export const KING_NORMAL_SCALE =
  GALLERY_LIGHTING_CONFIG.goldNormalScale * KING_NORMAL_SCALE_MULTIPLIER;
