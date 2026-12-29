import { describe, it, expect } from 'vitest';
import {
  CABLE_ROUTE_HINT,
  OPEN_IN_OWN_TAB_LABEL,
  VR_BELT_HINT,
  VR_NEEDS_CONTROLLERS,
  VR_TURN_HINT,
  isEmbeddedWithoutVrPermission,
  isFramedWindow,
  isXrSecurityError,
  shouldOfferOpenInOwnTab,
  splitWhyAndCableHint,
  whyNoEnterVr,
} from './xr-why';

describe('the line that says why there is no Enter VR button', () => {
  it('says nothing where the button is offered', () => {
    expect(whyNoEnterVr({ secure: true, hasXr: true, supported: true })).toBe('');
  });
  it('names the address first when the page is not on a secure one and no session is offered', () => {
    for (const [hasXr, supported] of [[false, null], [false, false], [false, true], [true, false], [true, null]] as const) {
      expect(whyNoEnterVr({ secure: false, hasXr, supported })).toMatch(/not on a secure \(https\) address/);
    }
  });
  it('never takes the button away where the browser does offer a session', () => {
    expect(whyNoEnterVr({ secure: false, hasXr: true, supported: true })).toBe('');
    expect(whyNoEnterVr({ secure: true, hasXr: true, supported: true, embeddedNoVr: true })).toBe('');
  });
  it('names embedded frame permission when embedded without xr-spatial-tracking', () => {
    const line = whyNoEnterVr({ secure: true, hasXr: true, supported: false, embeddedNoVr: true });
    expect(line).toMatch(/embedded without VR permission/);
    expect(line).toMatch(/open this page in the Quest browser or connect your headset with a USB cable/);
    expect(line).not.toMatch(/Quest Try-It Steps/);
  });
  it('detects embedded frame without VR permission safely', () => {
    const topWin = {};
    const childWin = { top: topWin };
    expect(isEmbeddedWithoutVrPermission(childWin, { featurePolicy: { allowsFeature: () => false } })).toBe(true);
    expect(isEmbeddedWithoutVrPermission(childWin, { featurePolicy: { allowsFeature: () => true } })).toBe(false);
    const sameWin: { top?: unknown } = {};
    sameWin.top = sameWin;
    expect(isEmbeddedWithoutVrPermission(sameWin, { featurePolicy: { allowsFeature: () => false } })).toBe(false);
  });
  it('names WebXR when the browser has none', () => {
    expect(whyNoEnterVr({ secure: true, hasXr: false, supported: null })).toMatch(/has no WebXR/);
  });
  it('names the headset when the browser has WebXR and finds no VR', () => {
    expect(whyNoEnterVr({ secure: true, hasXr: true, supported: false })).toMatch(/finds no VR headset/);
  });
  it('says so when the question itself failed', () => {
    expect(whyNoEnterVr({ secure: true, hasXr: true, supported: null })).toMatch(/did not answer/);
  });
  it('every line is one plain line, starts the same way, and points to the cable route', () => {
    const lines = [
      whyNoEnterVr({ secure: false, hasXr: false, supported: null }),
      whyNoEnterVr({ secure: true, hasXr: true, supported: false, embeddedNoVr: true }),
      whyNoEnterVr({ secure: true, hasXr: false, supported: null }),
      whyNoEnterVr({ secure: true, hasXr: true, supported: null }),
      whyNoEnterVr({ secure: true, hasXr: true, supported: false }),
    ];
    expect(new Set(lines).size).toBe(5);
    for (const l of lines) {
      expect(l.startsWith('No Enter VR button: ')).toBe(true);
      expect(l.includes('\n')).toBe(false);
      expect(l).toMatch(/open this page in the Quest browser or connect your headset with a USB cable/);
      expect(l).not.toMatch(/Quest Try-It Steps/);
    }
  });
  it('offers Open in its own tab when framed or when isSessionSupported fails with a security error, never top-level without error', () => {
    const why = whyNoEnterVr({ secure: true, hasXr: true, supported: false });
    expect(OPEN_IN_OWN_TAB_LABEL).toBe('Open in its own tab');
    expect(shouldOfferOpenInOwnTab({ why, framed: true, securityError: false })).toBe(true);
    expect(shouldOfferOpenInOwnTab({ why, framed: false, securityError: true })).toBe(true);
    expect(shouldOfferOpenInOwnTab({ why, framed: false, securityError: false })).toBe(false);
    expect(shouldOfferOpenInOwnTab({ why: '', framed: true, securityError: true })).toBe(false);

    const topWin: { top?: unknown; self?: unknown } = {};
    topWin.top = topWin;
    topWin.self = topWin;
    expect(isFramedWindow(topWin)).toBe(false);
    const childWin = { top: topWin, self: {} };
    expect(isFramedWindow(childWin)).toBe(true);
    const crossOriginWin = {
      get top() {
        throw new Error('Blocked a frame from accessing a cross-origin frame');
      },
    };
    expect(isFramedWindow(crossOriginWin)).toBe(true);

    expect(isXrSecurityError({ name: 'SecurityError', message: 'Access denied' })).toBe(true);
    expect(isXrSecurityError({ name: 'NotAllowedError', message: 'Disallowed' })).toBe(true);
    expect(isXrSecurityError({ name: 'TypeError', message: 'network' })).toBe(false);

    const parts = splitWhyAndCableHint(why);
    expect(parts.reason).toBe('No Enter VR button: this browser finds no VR headset.');
    expect(parts.cableHint).toBe(CABLE_ROUTE_HINT);
  });
});

describe('the line beside the Enter VR button (Ruling 538rh item 3)', () => {
  it('says how the walker walks: by arm swing with tracked hands, and by a controller stick', () => {
    expect(VR_NEEDS_CONTROLLERS).toBe('Swing your arms to walk. A controller stick works too.');
  });
  it('is one line, short enough for one row in a corner of the page', () => {
    expect(VR_NEEDS_CONTROLLERS.includes('\n')).toBe(false);
    expect(VR_NEEDS_CONTROLLERS.length).toBeLessThanOrEqual(72);
  });
  it('also provides a short one-line turning hint for the Enter VR card', () => {
    expect(VR_TURN_HINT).toBe('Pinch thumb to middle finger to turn.');
    expect(VR_TURN_HINT.includes('\n')).toBe(false);
    expect(VR_TURN_HINT.length).toBeLessThanOrEqual(72);
  });
  it('also provides a short one-line belting hint for the Enter VR card', () => {
    expect(VR_BELT_HINT).toBe('Release a tool at your waist to belt it.');
    expect(VR_BELT_HINT.includes('\n')).toBe(false);
    expect(VR_BELT_HINT.length).toBeLessThanOrEqual(72);
  });
});
