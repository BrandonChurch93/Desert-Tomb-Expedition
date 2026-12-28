import { describe, expect, it } from 'vitest';
import cuesSheet from '../../sound/cues.json';
import { SOUND_PACK_INDEX } from './packs';
import { CUE_GAIN_DB, cueGainDb, cueGainLinear } from './cueGains';

// Measured true peaks (dBTP) for the 39 quiet-boost cues from Job 494wv / Part C (ffmpeg ebur128=peak=true)
const MEASURED_BOOST_PEAKS_DBTP: Record<string, number> = {
  H02: -22.7,
  M15: -21.6,
  L01: -27.9,
  M28: -20.7,
  A08: -29.2,
  A19: -28.3,
  H17: -22.0,
  C10: -21.3,
  P01: -14.7,
  P04: -19.9,
  C07: -26.8,
  M18: -12.0,
  E13: -10.8,
  F10: -13.9,
  E03: -19.7,
  F04: -13.7,
  L05: -10.4,
  M21: -10.3,
  M20: -10.0,
  C03: -11.8,
  P10: -10.8,
  A07: -20.1,
  H08: -9.1,
  P02: -9.9,
  C13: -8.8,
  U06: -24.7,
  M12: -8.5,
  F06: -12.4,
  A22: -15.4,
  M01: -7.4,
  E12: -7.2,
  M31: -6.7,
  H06: -6.0,
  M30: -4.9,
  H03: -4.8,
  M10: -3.1,
  E04: -2.6,
  E15: -1.0,
  M07: -1.0,
};

const EXPECTED_54_GAINS_DB: Record<string, number> = {
  // 15 hot cuts (first, in order of severity)
  A11: -21.0,
  A18: -14.1,
  A16: -12.9,
  U05: -12.5,
  P29: -11.5,
  E09: -11.1,
  A14: -10.6,
  A17: -10.2,
  C12: -8.5,
  C08: -8.4,
  C11: -8.3,
  E01: -8.3,
  P25: -7.4,
  A04: -6.6,
  H24: -6.5,
  // 39 quiet boosts (headroom-capped so peak stays <= -1.0 dBTP)
  H02: 20.6,
  M15: 17.8,
  L01: 17.4,
  M28: 15.9,
  A08: 15.2,
  A19: 14.2,
  H17: 14.0,
  C10: 12.6,
  P01: 12.5,
  P04: 12.4,
  C07: 11.7,
  M18: 10.5,
  E13: 8.8,
  F10: 9.6,
  E03: 9.4,
  F04: 9.4,
  L05: 9.4,
  M21: 9.3,
  M20: 9.0,
  C03: 8.6,
  P10: 8.5,
  A07: 8.2,
  H08: 8.1,
  P02: 8.0,
  C13: 7.8,
  U06: 7.8,
  M12: 7.5,
  F06: 7.2,
  A22: 6.6,
  M01: 6.4,
  E12: 6.2,
  M31: 5.7,
  H06: 5.0,
  M30: 3.9,
  H03: 3.8,
  M10: 2.1,
  E04: 1.6,
  E15: 0.0,
  M07: 0.0,
};

describe('Ruling 538uk / Job 494xb: per-cue playback gain table (54 >6 dB outliers)', () => {
  it('resolves all 54 outlier cue ids to their exact Part C gains in dB and linear scale', () => {
    const ids = Object.keys(EXPECTED_54_GAINS_DB);
    expect(ids).toHaveLength(54);
    expect(Object.keys(CUE_GAIN_DB)).toHaveLength(54);
    for (const [id, expectedDb] of Object.entries(EXPECTED_54_GAINS_DB)) {
      expect(cueGainDb(id)).toBe(expectedDb);
      expect(cueGainLinear(id)).toBeCloseTo(Math.pow(10, expectedDb / 20), 6);
    }
  });

  it('resolves every other one of the 174 packed cue ids to 0 dB (linear 1.0)', () => {
    const packedIds = Object.keys(SOUND_PACK_INDEX.cues);
    expect(packedIds).toHaveLength(174);
    let others = 0;
    for (const id of packedIds) {
      if (!(id in EXPECTED_54_GAINS_DB)) {
        expect(cueGainDb(id)).toBe(0);
        expect(cueGainLinear(id)).toBe(1);
        others++;
      }
    }
    expect(others).toBe(120);
  });

  it('keeps every boosted cue true peak at or under -1.0 dBTP (no limiter/compressor)', () => {
    const boostIds = Object.keys(MEASURED_BOOST_PEAKS_DBTP);
    expect(boostIds).toHaveLength(39);
    for (const id of boostIds) {
      const gainDb = cueGainDb(id);
      expect(gainDb).toBeGreaterThanOrEqual(0);
      const boostedPeakDbtp = +(MEASURED_BOOST_PEAKS_DBTP[id] + gainDb).toFixed(4);
      expect(boostedPeakDbtp).toBeLessThanOrEqual(-1.0);
    }
  });

  it('contains no cue id unknown to sound/cues.json', () => {
    const validIds = new Set(cuesSheet.cues.map((c) => c.id));
    for (const id of Object.keys(CUE_GAIN_DB)) {
      expect(validIds.has(id)).toBe(true);
    }
  });
});
