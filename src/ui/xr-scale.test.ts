import { describe, expect, it, vi } from 'vitest';
import {
  XR_LIGHTER_PICTURE_SCALE,
  XR_LIGHTER_PICTURE_STORAGE_KEY,
  XrAutoScaler,
  applyXrScaleBeforeSession,
  applyXrViewportScaleToFrame,
  loadLighterPicturePref,
  parseXrScaleParam,
  resolveXrScale,
  saveLighterPicturePref,
} from './xr-scale';
import { SessionReportRecorder, formatSessionReportText } from './session-report';

describe('xrScale parameter & Lighter picture switch', () => {
  it('makes no call to setFramebufferScaleFactor on the off path', () => {
    const spy = vi.fn();
    const resolved = resolveXrScale({ search: '', lighterPicture: false });
    expect(resolved).toEqual({ scale: null, source: 'default' });
    const applied = applyXrScaleBeforeSession({ setFramebufferScaleFactor: spy }, resolved);
    expect(applied).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });

  it('calls setFramebufferScaleFactor(0.75) when Lighter picture is on', () => {
    const spy = vi.fn();
    const resolved = resolveXrScale({ search: '', lighterPicture: true });
    expect(resolved).toEqual({ scale: XR_LIGHTER_PICTURE_SCALE, source: 'checkbox' });
    const applied = applyXrScaleBeforeSession({ setFramebufferScaleFactor: spy }, resolved);
    expect(applied).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(0.75);
  });

  it('parses and clamps xrScale=0.5..1.2, overrides checkbox, and ignores junk', () => {
    expect(parseXrScaleParam('?xrScale=0.8')).toBe(0.8);
    expect(parseXrScaleParam('?xrScale=0.2')).toBe(0.5);
    expect(parseXrScaleParam('?xrScale=2.5')).toBe(1.2);
    expect(parseXrScaleParam('?xrScale=junk')).toBeNull();
    expect(parseXrScaleParam('?xrScale=')).toBeNull();
    expect(parseXrScaleParam('?xrScale=NaN')).toBeNull();
    expect(parseXrScaleParam('?xrScale=Infinity')).toBeNull();

    // URL overrides checkbox whether checkbox is on or off
    expect(resolveXrScale({ search: '?xrScale=1.1', lighterPicture: true })).toEqual({ scale: 1.1, source: 'url' });
    expect(resolveXrScale({ search: '?xrScale=0.6', lighterPicture: false })).toEqual({ scale: 0.6, source: 'url' });
    // Junk URL falls back to checkbox
    expect(resolveXrScale({ search: '?xrScale=abc', lighterPicture: false })).toEqual({ scale: null, source: 'default' });
    expect(resolveXrScale({ search: '?xrScale=abc', lighterPicture: true })).toEqual({ scale: 0.75, source: 'checkbox' });
  });

  it('remembers Lighter picture in localStorage and never throws on errors', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v); },
    };
    expect(loadLighterPicturePref(fakeStorage)).toBe(false);
    expect(saveLighterPicturePref(true, fakeStorage)).toBe(true);
    expect(map.get(XR_LIGHTER_PICTURE_STORAGE_KEY)).toBe('1');
    expect(loadLighterPicturePref(fakeStorage)).toBe(true);
    expect(saveLighterPicturePref(false, fakeStorage)).toBe(true);
    expect(loadLighterPicturePref(fakeStorage)).toBe(false);

    const throwingXr = {
      setFramebufferScaleFactor: () => { throw new Error('unsupported'); },
    };
    expect(applyXrScaleBeforeSession(throwingXr, { scale: 0.75, source: 'checkbox' })).toBe(false);
  });

  it('prints Render scale as one line in Session report', () => {
    const recDefault = new SessionReportRecorder('Quest3', 90, null);
    recDefault.recordFrame(100, '1');
    recDefault.recordFrame(115, '1');
    expect(formatSessionReportText(recDefault.snapshot('session_end', '2026-12-29T00:00:00.000Z'))).toContain('Render scale: default');

    const recScaled = new SessionReportRecorder('Quest3', 90, 0.75);
    recScaled.recordFrame(100, '1');
    recScaled.recordFrame(115, '1');
    expect(formatSessionReportText(recScaled.snapshot('session_end', '2026-12-29T00:00:00.000Z'))).toContain('Render scale: 0.75');
  });
});

describe('XrAutoScaler & applyXrViewportScaleToFrame', () => {
  const feed = (scaler: XrAutoScaler, startMs: number, count: number, dtMs: number, hz = 72) => {
    let t = startMs;
    let last = scaler.recordFrame(t, hz);
    for (let i = 0; i < count; i++) {
      t += dtMs;
      last = scaler.recordFrame(t, hz);
    }
    return { t, last };
  };

  it('steps down 1.0 -> 0.75 after 2 s sustained >1.25x budget and ignores brief spikes', () => {
    const scaler = new XrAutoScaler({ enabled: true });
    // 1 s of good 12 ms frames
    let { t } = feed(scaler, 0, 85, 12);
    expect(scaler.currentScale).toBe(1.0);

    // Brief 1.2 s spike of 25 ms frames — must not step down
    ({ t } = feed(scaler, t + 25, 48, 25));
    expect(scaler.currentScale).toBe(1.0);

    // Recover to 12 ms for 1.5 s so rolling window clears
    ({ t } = feed(scaler, t + 12, 125, 12));
    expect(scaler.currentScale).toBe(1.0);

    // Sustained 2.6 s of 25 ms frames (> 17.36 ms at 72 fps) -> steps down to 0.75
    ({ t } = feed(scaler, t + 25, 105, 25));
    expect(scaler.currentScale).toBe(0.75);
  });

  it('steps back up 0.75 -> 1.0 only after 10 s comfortably inside budget (no flicker)', () => {
    const scaler = new XrAutoScaler({ enabled: true });
    // Force step-down with 3.5 s of 25 ms frames
    let { t } = feed(scaler, 0, 140, 25);
    expect(scaler.currentScale).toBe(0.75);

    // Hover near budget (13.5 ms, > 0.90 * 13.89 = 12.5 ms) for 15 s -> stays at 0.75
    ({ t } = feed(scaler, t + 13.5, 1110, 13.5));
    expect(scaler.currentScale).toBe(0.75);

    // 8 s of 10 ms frames (< 12.5 ms) -> still at 0.75 (< 10 s hold)
    ({ t } = feed(scaler, t + 10, 800, 10));
    expect(scaler.currentScale).toBe(0.75);

    // 4 more seconds of 10 ms frames (total > 10 s hold after rolling avg drops) -> back to 1.0
    ({ t } = feed(scaler, t + 10, 400, 10));
    expect(scaler.currentScale).toBe(1.0);
  });

  it('never overrides when disabled (manual Lighter picture or ?xrScale)', () => {
    const scaler = new XrAutoScaler({ enabled: false });
    feed(scaler, 0, 200, 40);
    expect(scaler.currentScale).toBe(1.0);
  });

  it('applyXrViewportScaleToFrame calls requestViewportScale on all views and is a safe no-op when missing', () => {
    const left = { requestViewportScale: vi.fn() };
    const right = { requestViewportScale: vi.fn() };
    const frame = { getViewerPose: () => ({ views: [left, right] }) };
    expect(applyXrViewportScaleToFrame(frame, {}, 0.75)).toBe(2);
    expect(left.requestViewportScale).toHaveBeenCalledWith(0.75);
    expect(right.requestViewportScale).toHaveBeenCalledWith(0.75);

    // Missing requestViewportScale -> 0, no throw
    const noApiFrame = { getViewerPose: () => ({ views: [{}, {}] }) };
    expect(applyXrViewportScaleToFrame(noApiFrame, {}, 0.75)).toBe(0);

    // Throwing view -> 0, no throw
    const throwFrame = { getViewerPose: () => ({ views: [{ requestViewportScale: () => { throw new Error('boom'); } }] }) };
    expect(applyXrViewportScaleToFrame(throwFrame, {}, 0.75)).toBe(0);
  });
});
