// Ruling 538rb: tests for tools/still.mjs lost-context and all-black readback guard.
import { describe, it, expect, vi } from 'vitest';
import { ALL_BLACK_LUMA_THRESHOLD, meanLuma, drawStillWithGuard } from './still.mjs';

function solidRgba(r, g, b, count = 16) {
  const buf = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = 255;
  }
  return { width: count, height: 1, data: buf };
}

describe('tools/still.mjs lost-context and all-black guard (Ruling 538rb)', () => {
  it('computes Rec. 709 mean luma and treats empty or all-black buffers as under 1.0', () => {
    expect(ALL_BLACK_LUMA_THRESHOLD).toBe(1.0);
    expect(meanLuma(Buffer.alloc(0))).toBe(0);
    expect(meanLuma(solidRgba(0, 0, 0).data)).toBe(0);
    expect(meanLuma(solidRgba(0, 0, 1).data)).toBeLessThan(1.0);
    expect(meanLuma(solidRgba(100, 100, 100).data)).toBeCloseTo(100, 4);
  });

  it('returns on the first attempt when context is intact and mean luma >= 1.0', async () => {
    const attempt = vi.fn(async () => ({
      r: { samples: 16, sha256: 'abc' },
      px: solidRgba(40, 40, 40),
      drawSeconds: 1.25,
      contextLost: false,
    }));
    const res = await drawStillWithGuard({ attempt });
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(res.attempts).toBe(1);
    expect(res.meanLuma).toBeCloseTo(40, 4);
  });

  it('retries once and succeeds when the first readback is all black and the retry is lit', async () => {
    const warnings = [];
    const attempt = vi.fn()
      .mockResolvedValueOnce({ r: { samples: 16, sha256: 'blk' }, px: solidRgba(0, 0, 0), drawSeconds: 0.5, contextLost: false })
      .mockResolvedValueOnce({ r: { samples: 16, sha256: 'ok' }, px: solidRgba(64, 52, 40), drawSeconds: 1.5, contextLost: false });
    const res = await drawStillWithGuard({ attempt, logWarn: (m) => warnings.push(m) });
    expect(attempt).toHaveBeenCalledTimes(2);
    expect(attempt).toHaveBeenNthCalledWith(1, 0, null);
    expect(attempt).toHaveBeenNthCalledWith(2, 1, 'all-black');
    expect(res.attempts).toBe(2);
    expect(res.r.sha256).toBe('ok');
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toMatch(/all black/i);
  });

  it('exits with a plain error after one retry when both readbacks are all black (mean luma < 1.0)', async () => {
    const attempt = vi.fn(async () => ({
      r: { samples: 16, sha256: 'blk' },
      px: solidRgba(0, 0, 0),
      drawSeconds: 0.4,
      contextLost: false,
    }));
    await expect(drawStillWithGuard({ attempt })).rejects.toThrow(/all black.*mean luma/i);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('retries once and succeeds when the first draw loses WebGL context and the retry recovers', async () => {
    const warnings = [];
    const attempt = vi.fn()
      .mockResolvedValueOnce({ r: { samples: 16, sha256: 'lost' }, px: solidRgba(0, 0, 0), drawSeconds: 0.2, contextLost: true })
      .mockResolvedValueOnce({ r: { samples: 16, sha256: 'ok' }, px: solidRgba(80, 70, 60), drawSeconds: 1.1, contextLost: false });
    const res = await drawStillWithGuard({ attempt, logWarn: (m) => warnings.push(m) });
    expect(attempt).toHaveBeenCalledTimes(2);
    expect(attempt).toHaveBeenNthCalledWith(2, 1, 'context-lost');
    expect(res.attempts).toBe(2);
    expect(res.r.sha256).toBe('ok');
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toMatch(/context.*lost/i);
  });

  it('exits with a plain error after one retry when WebGL context is lost on both draws', async () => {
    const attempt = vi.fn(async () => ({
      r: { samples: 16, sha256: 'lost' },
      px: solidRgba(50, 50, 50),
      drawSeconds: 0.2,
      contextLost: true,
    }));
    await expect(drawStillWithGuard({ attempt })).rejects.toThrow(/context.*lost/i);
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it('retries once and throws a plain error when draw throws a WebGL context-lost error twice', async () => {
    const attempt = vi.fn(async () => {
      throw new Error('WebGL context lost during readPixels');
    });
    await expect(drawStillWithGuard({ attempt })).rejects.toThrow(/context.*lost/i);
    expect(attempt).toHaveBeenCalledTimes(2);
  });
});
