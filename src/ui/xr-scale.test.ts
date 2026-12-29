import { describe, expect, it, vi } from 'vitest';
import {
  XR_LIGHTER_PICTURE_SCALE,
  XR_LIGHTER_PICTURE_STORAGE_KEY,
  applyXrScaleBeforeSession,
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
