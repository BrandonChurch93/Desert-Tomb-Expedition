import { describe, expect, it } from 'vitest';
import {
  SESSION_REPORT_STORAGE_KEY,
  SessionReportRecorder,
  computeSessionReportPanelBounds,
  formatAreaReportLine,
  formatSessionReportText,
  isSessionReportEnabled,
  loadSessionReport,
  saveSessionReport,
} from './session-report';

describe('isSessionReportEnabled', () => {
  it('stays off in non-live modes and automated test rigs unless requested', () => {
    expect(isSessionReportEnabled({ mode: 'autopilot', search: '', webdriver: false })).toBe(false);
    expect(isSessionReportEnabled({ mode: 'capture', search: '?sessionReport=1', webdriver: false })).toBe(false);
    expect(isSessionReportEnabled({ mode: 'probe', search: '', webdriver: false })).toBe(false);
    expect(isSessionReportEnabled({ mode: 'live', search: '', webdriver: true })).toBe(false);
    expect(isSessionReportEnabled({ mode: 'live', search: '?sessionReport=0', webdriver: false })).toBe(false);
  });

  it('enables in normal live play and when a test explicitly requests it', () => {
    expect(isSessionReportEnabled({ mode: 'live', search: '', webdriver: false })).toBe(true);
    expect(isSessionReportEnabled({ mode: 'live', search: '?sessionReport=1', webdriver: true })).toBe(true);
  });
});

describe('SessionReportRecorder', () => {
  it('tracks per-area seconds, avg fps, slowest frame, >50ms and >1s counts from session frame timestamps', () => {
    const rec = new SessionReportRecorder('Mozilla/5.0 (X11; Linux x86_64) OculusBrowser/35.0', 90);
    // First frame establishes baseline timestamp without adding a fake delta.
    rec.recordFrame(1000, '1');
    // Area 1: 4 frames of 20ms, 60ms (>50ms), 1200ms (>50ms & >1s), 20ms -> total 1300ms (1.3s), 4 frames
    rec.recordFrame(1020, '1');
    rec.recordFrame(1080, '1');
    rec.recordFrame(2280, '1');
    rec.recordFrame(2300, '1');
    // Non-positive or NaN timestamps are ignored safely.
    rec.recordFrame(2300, '1');
    rec.recordFrame(Number.NaN, '1');
    // Area 2: 2 frames of 16ms -> total 32ms
    rec.recordFrame(2316, '2');
    rec.recordFrame(2332, '2');
    // Area 4a: 1 frame of 55ms
    rec.recordFrame(2387, '4a');

    expect(rec.hasFrames()).toBe(true);
    const snap = rec.snapshot('session_end', '2026-12-28T23:00:00.000Z');
    expect(snap.userAgent).toContain('OculusBrowser');
    expect(snap.reportedFrameRate).toBe(90);
    expect(snap.areas.map((a) => a.areaId)).toEqual(['1', '2', '4a']);

    const a1 = snap.areas[0];
    expect(a1.name).toBe('Dig Camp');
    expect(a1.frames).toBe(4);
    expect(a1.seconds).toBe(1.3);
    expect(a1.avgFps).toBe(3.1);
    expect(a1.slowestMs).toBe(1200);
    expect(a1.over50ms).toBe(2);
    expect(a1.over1000ms).toBe(1);

    const a2 = snap.areas[1];
    expect(a2.name).toBe('Tomb Front');
    expect(a2.frames).toBe(2);
    expect(a2.slowestMs).toBe(16);
    expect(a2.over50ms).toBe(0);
    expect(a2.over1000ms).toBe(0);

    const text = formatSessionReportText(snap);
    expect(text).toContain('Device: Mozilla/5.0 (X11; Linux x86_64) OculusBrowser/35.0');
    expect(text).toContain('Headset rate: 90.0 Hz');
    expect(text).toContain(formatAreaReportLine(a1));
    expect(text).toContain('Area 4a (Side Treasury):');
  });

  it('handles missing frame rate and escape_finished reason cleanly', () => {
    const rec = new SessionReportRecorder('TestBrowser', null);
    rec.recordFrame(100, '9');
    rec.recordFrame(111.1, '9');
    const snap = rec.snapshot('escape_finished', '2026-12-28T23:05:00.000Z');
    expect(snap.reportedFrameRate).toBeNull();
    expect(snap.reason).toBe('escape_finished');
    const text = formatSessionReportText(snap);
    expect(text).toContain('escape finished');
    expect(text).toContain('Headset rate: unknown');
    expect(text).toContain('Area 9 (Escape):');
  });
});

describe('localStorage persistence', () => {
  it('round-trips a saved report and never throws on broken storage', () => {
    const map = new Map<string, string>();
    const fakeStorage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v); },
    };

    const rec = new SessionReportRecorder('Quest3', 72);
    rec.recordFrame(0, '1');
    rec.recordFrame(14, '1');
    const snap = rec.snapshot('session_end', '2026-12-28T23:10:00.000Z');

    expect(saveSessionReport(snap, fakeStorage)).toBe(true);
    expect(map.has(SESSION_REPORT_STORAGE_KEY)).toBe(true);

    const loaded = loadSessionReport(fakeStorage);
    expect(loaded).toEqual(snap);

    const throwingStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('quota'); },
    };
    expect(saveSessionReport(snap, throwingStorage)).toBe(false);
    expect(loadSessionReport(throwingStorage)).toBeNull();

    const corruptStorage = {
      getItem: () => '{not json',
    };
    expect(loadSessionReport(corruptStorage)).toBeNull();
  });
});

describe('computeSessionReportPanelBounds', () => {
  it('keeps the panel strictly inside a tiny 320x180 viewport and above #xr-needs on 1280x720', () => {
    // At 320x180 where #xr-needs sits near the top (top = 15px), panel anchors near bottom and caps height inside 180px.
    const small = computeSessionReportPanelBounds(180, 15);
    expect(small.bottomPx).toBe(8);
    expect(small.maxHeightPx).toBe(164);
    expect(180 - small.bottomPx - small.maxHeightPx).toBeGreaterThanOrEqual(8);

    // At 1280x720 where #xr-needs top is ~560px, panel sits cleanly above #xr-needs with plenty of height.
    const large = computeSessionReportPanelBounds(720, 560);
    expect(large.bottomPx).toBe(168);
    expect(large.maxHeightPx).toBe(544);
    expect(720 - large.bottomPx - large.maxHeightPx).toBeGreaterThanOrEqual(8);
  });
});
