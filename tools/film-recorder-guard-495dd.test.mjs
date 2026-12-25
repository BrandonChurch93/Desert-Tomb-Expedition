import { describe, expect, it } from 'vitest';
import {
  RECORDER_GUARD_EXIT_CODE,
  checkReadbackGuard,
  isAllZeroPixels,
} from './record-walk.mjs';

describe('tools/record-walk.mjs in-recorder guard (Order 495dd Step 2)', () => {
  it('isAllZeroPixels detects all-zero RGBA buffers and rejects non-zero or empty buffers', () => {
    expect(isAllZeroPixels(Buffer.alloc(16, 0))).toBe(true);
    expect(isAllZeroPixels(Buffer.alloc(0))).toBe(false);
    const opaqueBlack = Buffer.from([0, 0, 0, 255, 0, 0, 0, 255]);
    expect(isAllZeroPixels(opaqueBlack)).toBe(false);
    const lastByteNonZero = Buffer.alloc(64, 0);
    lastByteNonZero[63] = 1;
    expect(isAllZeroPixels(lastByteNonZero)).toBe(false);
  });

  it('stops on an all-zero read-back buffer with distinct exit code and full diagnostics (no retry)', () => {
    const allZero = Buffer.alloc(8 * 8 * 4, 0);
    const res = checkReadbackGuard({
      data: allZero,
      frameIndex: 168,
      tick: 504,
      drawSeconds: 0.041,
      memAvailableMb: 6400,
      contextLost: true,
    });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('all-zero');
    expect(res.code).toBe(RECORDER_GUARD_EXIT_CODE);
    expect(res.code).toBe(4);
    expect(res.message).toContain('frame 168');
    expect(res.message).toContain('tick 504');
    expect(res.message).toContain('0.041 s');
    expect(res.message).toContain('6400 MB');
    expect(res.message).toContain('gl.isContextLost()=true');
  });

  it('leaves non-zero single-colour frames (e.g. opaque black) to the scan tool and runner gate', () => {
    const opaqueBlack = Buffer.alloc(8 * 8 * 4, 0);
    for (let i = 3; i < opaqueBlack.length; i += 4) opaqueBlack[i] = 255;
    const res = checkReadbackGuard({
      data: opaqueBlack,
      frameIndex: 10,
      tick: 30,
      drawSeconds: 1.5,
      memAvailableMb: 7000,
      contextLost: false,
    });
    expect(res.ok).toBe(true);
  });

  it('keeps --min-draw-seconds floor off by default so fast GPU draws pass', () => {
    const normal = Buffer.from([12, 34, 56, 255, 78, 90, 12, 255]);
    const res = checkReadbackGuard({
      data: normal,
      frameIndex: 5,
      tick: 15,
      drawSeconds: 0.04,
      memAvailableMb: 7000,
      contextLost: false,
    });
    expect(res.ok).toBe(true);
  });

  it('stops on a fast draw when --min-draw-seconds floor is explicitly set', () => {
    const normal = Buffer.from([12, 34, 56, 255, 78, 90, 12, 255]);
    const res = checkReadbackGuard({
      data: normal,
      frameIndex: 169,
      tick: 507,
      drawSeconds: 0.045,
      minDrawSeconds: 0.2,
      memAvailableMb: 6100,
      contextLost: false,
    });
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('fast-draw');
    expect(res.code).toBe(RECORDER_GUARD_EXIT_CODE);
    expect(res.message).toContain('frame 169');
    expect(res.message).toContain('tick 507');
    expect(res.message).toContain('0.045 s');
    expect(res.message).toContain('floor 0.2 s');
    expect(res.message).toContain('6100 MB');
    expect(res.message).toContain('gl.isContextLost()=false');
  });
});
