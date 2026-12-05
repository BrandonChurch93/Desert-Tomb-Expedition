// Round 26A (the lead's ruling): every fire burns in every view, and a fire's light, flame and sheets fade with its
// distance from the eye, as into dark haze: whole near, none far, so the hall falls to black from any standpoint.
// The two distances are measured along the floor, from the eye to the fire.

export const GALLERY_FIRE_FADE = {
  /** Within this distance of the eye a fire stands whole (m). The look view's third lit pair is 14.7 m off. */
  fullWithinM: 14.8,
  /** Beyond this distance a fire is gone (m). The look view's next pair is 18.1 m off (16.9 m at the fitted camera). */
  noneBeyondM: 16.8,
} as const;

/** A fire's share (0..1) at a distance from the eye. */
export function galleryFireFade(distanceM: number): number {
  const F = GALLERY_FIRE_FADE;
  const t = Math.min(1, Math.max(0, (distanceM - F.fullWithinM) / (F.noneBeyondM - F.fullWithinM)));
  return 1 - t * t * (3 - 2 * t);
}
