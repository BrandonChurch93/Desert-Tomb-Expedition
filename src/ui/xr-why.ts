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

export const CABLE_ROUTE_HINT = 'For VR, open this page in the Quest browser or connect your headset with a USB cable.';
export const OPEN_IN_OWN_TAB_LABEL = 'Open in its own tab';

/** The line to show, or '' when the button is offered. */
export function whyNoEnterVr(facts: XrFacts): string {
  if (facts.hasXr && facts.supported === true) return ''; // the browser offers a session: the button stands
  if (!facts.secure) return `No Enter VR button: this page is not on a secure (https) address. ${CABLE_ROUTE_HINT}`;
  if (facts.embeddedNoVr) return `No Enter VR button: this page is embedded without VR permission. ${CABLE_ROUTE_HINT}`;
  if (!facts.hasXr) return `No Enter VR button: this browser has no WebXR. ${CABLE_ROUTE_HINT}`;
  if (facts.supported === null) return `No Enter VR button: the browser did not answer whether VR can be used. ${CABLE_ROUTE_HINT}`;
  if (!facts.supported) return `No Enter VR button: this browser finds no VR headset. ${CABLE_ROUTE_HINT}`;
  return '';
}

/** True when the page is running inside a frame (`window.top !== window.self` or cross-origin top access throws). */
export function isFramedWindow(
  win: { top?: unknown; self?: unknown } | null = typeof window !== 'undefined' ? window : null,
): boolean {
  if (!win) return false;
  try {
    return win.top !== (win.self ?? win);
  } catch {
    return true;
  }
}

/** True when `navigator.xr.isSessionSupported` failed with a security / permissions-policy error. */
export function isXrSecurityError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: unknown }).name;
  if (name === 'SecurityError' || name === 'NotAllowedError') return true;
  const msg = (err as { message?: unknown }).message;
  return typeof msg === 'string' && /security|permission|policy|xr-spatial-tracking/i.test(msg);
}

/** Offer the plain "Open in its own tab" link only when VR is unavailable AND framed or blocked by a security error. */
export function shouldOfferOpenInOwnTab(facts: {
  why: string;
  framed: boolean;
  securityError: boolean;
}): boolean {
  return Boolean(facts.why) && (facts.framed || facts.securityError);
}

/** Split a `whyNoEnterVr` line into the reason sentence and the trailing cable-route hint so the tab link sits above the cable line. */
export function splitWhyAndCableHint(why: string): { reason: string; cableHint: string } {
  const suffix = ` ${CABLE_ROUTE_HINT}`;
  if (why.endsWith(suffix)) {
    return { reason: why.slice(0, -suffix.length), cableHint: CABLE_ROUTE_HINT };
  }
  return { reason: why, cableHint: '' };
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
