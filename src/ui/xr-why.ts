// Why the page shows no Enter VR button, in one plain line for the page itself (not for the console alone).
// The button is offered only where the browser has WebXR, the page is on a secure address, and the browser
// says a VR session can be had. Each of the other cases gets its own line.
// A browser gives WebXR only to a page on a secure address, so that case is named first.

export interface XrFacts {
  /** The page is on a secure address (https, or the machine's own localhost): `isSecureContext`. */
  secure: boolean;
  /** `navigator.xr` is there, with the two calls the button uses. */
  hasXr: boolean;
  /** What `isSessionSupported('immersive-vr')` answered; null when the question itself failed. */
  supported: boolean | null;
}

/** The line to show, or '' when the button is offered. */
export function whyNoEnterVr(facts: XrFacts): string {
  if (facts.hasXr && facts.supported === true) return ''; // the browser offers a session: the button stands
  if (!facts.secure) return 'No Enter VR button: this page is not on a secure (https) address.';
  if (!facts.hasXr) return 'No Enter VR button: this browser has no WebXR.';
  if (facts.supported === null) return 'No Enter VR button: the browser did not answer whether VR can be used.';
  if (!facts.supported) return 'No Enter VR button: this browser finds no VR headset.';
  return '';
}

/** Shown beside the Enter VR button: tracked hands walk by arm swing, a controller by its stick (Ruling 538rh; was 538lz). */
export const VR_NEEDS_CONTROLLERS = 'Swing your arms to walk. A controller stick works too.';

/** Second line beside the Enter VR button: tracked hands turn by thumb-to-middle pinch. */
export const VR_TURN_HINT = 'Pinch thumb to middle finger to turn.';

/** Third line beside the Enter VR button: how to belt a held tool at the waist instead of dropping it on the floor. */
export const VR_BELT_HINT = 'Release a tool at your waist to belt it.';
