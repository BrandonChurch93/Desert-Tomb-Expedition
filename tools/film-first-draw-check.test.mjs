import { describe, it, expect } from 'vitest';
import {
  COMPARE_TICKS,
  MAX_CHANNEL_DIFF,
  REFERENCE_PAGE_ID,
  buildFirstDrawPages,
  buildSessionLikeDrawTicks,
  compareRgbaBuffers,
  evaluateFirstDrawStamp,
  evaluatePageComparisons,
  maxDifferingPixelsForSize,
} from './film-first-draw-check.mjs';

describe('tools/film-first-draw-check.mjs (Order 495bq)', () => {
  it('builds the 53-draw session-like tick schedule (0, 13700..16760 by 60)', () => {
    const ticks = buildSessionLikeDrawTicks();
    expect(ticks.length).toBe(53);
    expect(ticks[0]).toBe(0);
    expect(ticks[1]).toBe(13700);
    expect(ticks[ticks.length - 1]).toBe(16760);
    for (let i = 2; i < ticks.length; i += 1) {
      expect(ticks[i] - ticks[i - 1]).toBe(60);
    }
  });

  it('builds the three required pages comparing at ticks 16,821 and 16,833', () => {
    const pages = buildFirstDrawPages();
    expect(pages.map((p) => p.id)).toEqual([REFERENCE_PAGE_ID, 'from-15046', 'session-like']);
    expect(COMPARE_TICKS).toEqual([16821, 16833]);
    expect(pages[0].isReference).toBe(true);
    expect(pages[0].drawTicks).toEqual([16341, 16821, 16833]);
    expect(pages[1].drawTicks).toEqual([15046, 16821, 16833]);
    expect(pages[2].drawTicks.length).toBe(55);
    expect(pages[2].drawTicks.slice(-2)).toEqual([16821, 16833]);
  });

  it('scales differing-pixel cap per Rulings 538ym/538zi', () => {
    expect(maxDifferingPixelsForSize(320, 180)).toBe(1);
    expect(maxDifferingPixelsForSize(640, 360)).toBe(1);
    expect(maxDifferingPixelsForSize(1920, 1080)).toBe(16);
  });

  it('compares RGBA buffers accurately', () => {
    const a = Buffer.from([10, 20, 30, 255, 40, 50, 60, 255]);
    const b = Buffer.from([10, 20, 30, 255, 40, 58, 60, 255]);
    const diff = compareRgbaBuffers(a, b, 2, 1);
    expect(diff).toEqual({ totalPixels: 2, differingPixels: 1, maxChannelDiff: 8 });
  });

  it('passes when every non-reference page is within <= 1 px and <= 8/255 at 320x180', () => {
    const res = evaluatePageComparisons(
      [
        { id: 'from-16341', isReference: true, comparisons: [] },
        {
          id: 'from-15046',
          isReference: false,
          comparisons: [
            { tick: 16821, totalPixels: 57600, differingPixels: 0, maxChannelDiff: 0 },
            { tick: 16833, totalPixels: 57600, differingPixels: 1, maxChannelDiff: 4 },
          ],
        },
        {
          id: 'session-like',
          isReference: false,
          comparisons: [
            { tick: 16821, totalPixels: 57600, differingPixels: 0, maxChannelDiff: 0 },
            { tick: 16833, totalPixels: 57600, differingPixels: 0, maxChannelDiff: 0 },
          ],
        },
      ],
      { width: 320, height: 180, maxChannelDiff: MAX_CHANNEL_DIFF },
    );
    expect(res.passed).toBe(true);
    expect(res.failedPages).toEqual([]);
    expect(res.worst).toEqual({ differingPixels: 1, maxChannelDiff: 4, page: 'from-15046', tick: 16833 });
  });

  it('fails and names the failing page(s) when over threshold', () => {
    const res = evaluatePageComparisons(
      [
        { id: 'from-16341', isReference: true, comparisons: [] },
        {
          id: 'from-15046',
          isReference: false,
          comparisons: [
            { tick: 16821, totalPixels: 57600, differingPixels: 0, maxChannelDiff: 0 },
            { tick: 16833, totalPixels: 57600, differingPixels: 0, maxChannelDiff: 0 },
          ],
        },
        {
          id: 'session-like',
          isReference: false,
          comparisons: [
            { tick: 16821, totalPixels: 57600, differingPixels: 13869, maxChannelDiff: 99 },
            { tick: 16833, totalPixels: 57600, differingPixels: 15071, maxChannelDiff: 105 },
          ],
        },
      ],
      { width: 320, height: 180 },
    );
    expect(res.passed).toBe(false);
    expect(res.failedPages).toEqual(['session-like']);
    expect(res.worst).toEqual({ differingPixels: 15071, maxChannelDiff: 105, page: 'session-like', tick: 16833 });
  });

  it('formats PASS (with measured numbers), FAIL (naming failed page), and UNKNOWN (stale/missing stamp)', () => {
    const hash = 'a'.repeat(64);
    expect(evaluateFirstDrawStamp(null, hash).status).toBe('UNKNOWN');
    expect(evaluateFirstDrawStamp({ codeHash: 'b'.repeat(64), passed: true }, hash).status).toBe('UNKNOWN');

    const pass = evaluateFirstDrawStamp(
      {
        codeHash: hash,
        passed: true,
        size: '320x180',
        tier: 'film',
        referencePage: 'from-16341',
        compareTicks: [16821, 16833],
        thresholds: { maxChannelDiff: 8, maxDifferingPixels: 1 },
        worst: { differingPixels: 1, maxChannelDiff: 3 },
        pages: [{ id: 'from-16341' }, { id: 'from-15046' }, { id: 'session-like' }],
      },
      hash,
    );
    expect(pass.status).toBe('PASS');
    expect(pass.message).toContain('1 differing px <= 1');
    expect(pass.message).toContain('max 3/255 <= 8/255');

    const fail = evaluateFirstDrawStamp(
      {
        codeHash: hash,
        passed: false,
        size: '320x180',
        tier: 'film',
        referencePage: 'from-16341',
        compareTicks: [16821, 16833],
        thresholds: { maxChannelDiff: 8, maxDifferingPixels: 1 },
        worst: { differingPixels: 15071, maxChannelDiff: 105 },
        failedPages: ['from-15046', 'session-like'],
        pages: [{ id: 'from-16341' }, { id: 'from-15046' }, { id: 'session-like' }],
      },
      hash,
    );
    expect(fail.status).toBe('FAIL');
    expect(fail.message).toContain('from-15046, session-like');
    expect(fail.message).toContain('15071 differing px');
    expect(fail.message).toContain('105/255');
  });
});
