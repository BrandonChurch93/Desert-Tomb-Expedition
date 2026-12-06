/**
 * Capture-only trial (round 35A, in work, not for main): every gallery fire burns in a still, whatever the view's
 * state says. No light is added: these are the room's own sixteen fires, lit the way the story lights them.
 *
 * A tool asks for it from outside, after the page is ready: window.__DTE_GALLERY_FIRE_TRIAL__ = 'all'.
 * It is honoured on a capture page only (?mode=capture). Free play, autopilot and the headset open ?mode=live or no
 * mode, so they keep the state they had even if the key were set; no tool that draws a take's walk sets the key.
 */
export const GALLERY_FIRE_TRIAL_KEY = '__DTE_GALLERY_FIRE_TRIAL__';

export function galleryFireTrialFor(search: string, asked: unknown): boolean {
  if (asked !== 'all') return false;
  try {
    return new URLSearchParams(search).get('mode') === 'capture';
  } catch {
    return false;
  }
}

export function galleryFireTrialAllLit(): boolean {
  if (typeof window === 'undefined') return false;
  const asked = (window as unknown as Record<string, unknown>)[GALLERY_FIRE_TRIAL_KEY];
  return galleryFireTrialFor(window.location.search, asked);
}

/** The flags the gallery acts on: the state's own, or all true under the capture-only trial. */
export function galleryFireTrialFlags(litFlags: readonly boolean[], allLit: boolean): readonly boolean[] {
  return allLit ? litFlags.map(() => true) : litFlags;
}
