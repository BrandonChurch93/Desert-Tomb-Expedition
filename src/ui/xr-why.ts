// Why the page shows no Enter VR button, in one plain line for the page itself (not for the console alone).
// The button is offered only where the browser has WebXR, the page is on a secure address, and the browser
// says a VR session can be had. Each of the other cases gets its own line and points to the cable route.

export interface XrFacts {
  /** The page is on a secure address (https, or the machine's own localhost): `isSecureContext`. */
  secure: boolean;
  /** `navigator.xr` is there, with the two calls the button uses. */
  hasXr: boolean;
  /** What `isSessionSupported('immersive-vr')` answered; null when the question itself failed. */
  supported: boolean | null;
  /** True when embedded in a frame whose feature policy disallows `xr-spatial-tracking`. */
  embeddedNoVr?: boolean;
}

const CABLE_HINT = 'Try the cable route in Quest Try-It Steps.';

/** The line to show, or '' when the button is offered. */
export function whyNoEnterVr(facts: XrFacts): string {
  if (facts.hasXr && facts.supported === true) return ''; // the browser offers a session: the button stands
  if (!facts.secure) return `No Enter VR button: this page is not on a secure (https) address. ${CABLE_HINT}`;
  if (facts.embeddedNoVr) return `No Enter VR button: this page is embedded without VR permission. ${CABLE_HINT}`;
  if (!facts.hasXr) return `No Enter VR button: this browser has no WebXR. ${CABLE_HINT}`;
  if (facts.supported === null) return `No Enter VR button: the browser did not answer whether VR can be used. ${CABLE_HINT}`;
  if (!facts.supported) return `No Enter VR button: this browser finds no VR headset. ${CABLE_HINT}`;
  return '';
}

/** Detect whether the current page is embedded without WebXR feature-policy permission. Never throws. */
export function isEmbeddedWithoutVrPermission(
  win: { top?: unknown } | null = typeof window !== 'undefined' ? window : null,
  doc: { featurePolicy?: { allowsFeature?: (feature: string) => boolean } } | null =
    typeof document !== 'undefined'
      ? (document as unknown as { featurePolicy?: { allowsFeature?: (feature: string) => boolean } })
      : null,
): boolean {
  try {
    if (!win || win.top === win) return false;
    return doc?.featurePolicy?.allowsFeature?.('xr-spatial-tracking') === false;
  } catch {
    return false;
  }
}

/** Shown beside the Enter VR button: tracked hands walk by arm swing, a controller by its stick (Ruling 538rh; was 538lz). */
export const VR_NEEDS_CONTROLLERS = 'Swing your arms to walk. A controller stick works too.';

/** Second line beside the Enter VR button: tracked hands turn by thumb-to-middle pinch. */
export const VR_TURN_HINT = 'Pinch thumb to middle finger to turn.';

/** Third line beside the Enter VR button: how to belt a held tool at the waist instead of dropping it on the floor. */
export const VR_BELT_HINT = 'Release a tool at your waist to belt it.';
