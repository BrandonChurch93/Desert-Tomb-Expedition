// Burial R19: shorter post-lift film-only gaze hold sweep tracing angular steps before the turn,
// at turn onset, at the first return step (+1.00 s), and across the first moving second.
// Preserves R17 and R18 untouched; holds route ticks, desktop, XR, and take duration fixed.

import { describe, expect, it } from 'vitest';
import { runShortHoldSweep } from '../src/world/burial/filmGazeShortHoldSweep';
import { verifyDesktopAndXrIsolation } from '../src/world/burial/filmGazeHoldComparison';

describe('Burial R19: shorter film-only gaze hold sweep & first-moving-second trace', () => {
  it('traces shorter holds (0.00..0.30 s) and one mildly faster recovery cap without altering route ticks', () => {
    const results = runShortHoldSweep([
      { label: 'unchanged_0.00s', postLiftHoldS: 0.0, recoveryYawMaxDegPerSec: 95, recoveryRateHz: 4.5 },
      { label: 'hold_0.10s_95dps', postLiftHoldS: 0.1, recoveryYawMaxDegPerSec: 95, recoveryRateHz: 4.5 },
      { label: 'hold_0.15s_95dps', postLiftHoldS: 0.15, recoveryYawMaxDegPerSec: 95, recoveryRateHz: 4.5 },
      { label: 'hold_0.20s_95dps', postLiftHoldS: 0.2, recoveryYawMaxDegPerSec: 95, recoveryRateHz: 4.5 },
      { label: 'hold_0.25s_95dps', postLiftHoldS: 0.25, recoveryYawMaxDegPerSec: 95, recoveryRateHz: 4.5 },
      { label: 'hold_0.20s_120dps', postLiftHoldS: 0.2, recoveryYawMaxDegPerSec: 120, recoveryRateHz: 5.5 },
    ]);

    console.log('R19_SHORT_HOLD_SWEEP', JSON.stringify(results));

    const base = results[0]!;
    for (const r of results) {
      // Route ticks & take duration held strictly fixed
      expect(r.liftTick).toBe(base.liftTick);
      expect(r.walkResumeTick).toBe(base.walkResumeTick);
      expect(r.peakUnobstructedCount).toBe(base.peakUnobstructedCount);
      // Zero single-frame snap across hold, turn onset, and first moving second
      expect(r.maxYawStepDuringTurnDeg).toBeLessThanOrEqual(r.recoveryYawMaxDegPerSec / 60 + 0.05);
      expect(r.maxYawStepFirstMovingSecDeg).toBeLessThanOrEqual(r.recoveryYawMaxDegPerSec / 60 + 0.05);
    }

    // Desktop live & XR remain completely unaffected
    expect(verifyDesktopAndXrIsolation().ok).toBe(true);
  });
});
