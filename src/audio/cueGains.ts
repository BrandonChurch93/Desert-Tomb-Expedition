/**
 * Per-cue playback gain trims in dB (Ruling 538uk / Job 494xb).
 *
 * Derived from Job 494wv integrated LUFS & true-peak measurements across all 147 shipped WAVs
 * (`ffmpeg -af ebur128=peak=true`). Applied at Web Audio playback start only — shipped WAV/pack
 * binaries are not re-encoded or modified.
 *
 * Order:
 *   1. 15 hot cuts (faults sitting > 6 dB above family median). Note: E09's +0.2 dBTP clipping is
 *      baked into its shipped file; this cut lowers its playback level but cannot unclip it.
 *   2. 39 quiet boosts (sitting > 6 dB below family median), each headroom-capped so true peak
 *      stays <= -1.0 dBTP with no limiter or compressor (17 capped, including E15/M07 at 0.0 dB).
 *
 * Every cue id not listed here plays at 0 dB (linear 1.0).
 */
export const CUE_GAIN_DB: Readonly<Record<string, number>> = {
  // 15 hot cuts (largest cut first)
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

  // 39 quiet boosts (headroom-capped at -1.0 dBTP; no limiter/compressor)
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
  E13: 8.8, // headroom-capped (-10.8 dBTP + 8.8 = -2.0 dBTP; trimmed 1 dB in Job 494xx / Ruling 538vm)
  F10: 9.6,
  E03: 9.4,
  F04: 9.4,
  L05: 9.4, // headroom-capped (-10.4 dBTP + 9.4 = -1.0 dBTP)
  M21: 9.3, // headroom-capped (-10.3 dBTP + 9.3 = -1.0 dBTP)
  M20: 9.0, // headroom-capped (-10.0 dBTP + 9.0 = -1.0 dBTP)
  C03: 8.6,
  P10: 8.5,
  A07: 8.2,
  H08: 8.1, // headroom-capped (-9.1 dBTP + 8.1 = -1.0 dBTP)
  P02: 8.0,
  C13: 7.8, // headroom-capped (-8.8 dBTP + 7.8 = -1.0 dBTP)
  U06: 7.8,
  M12: 7.5, // headroom-capped (-8.5 dBTP + 7.5 = -1.0 dBTP)
  F06: 7.2,
  A22: 6.6,
  M01: 6.4, // headroom-capped (-7.4 dBTP + 6.4 = -1.0 dBTP)
  E12: 6.2, // headroom-capped (-7.2 dBTP + 6.2 = -1.0 dBTP)
  M31: 5.7, // headroom-capped (-6.7 dBTP + 5.7 = -1.0 dBTP)
  H06: 5.0, // headroom-capped (-6.0 dBTP + 5.0 = -1.0 dBTP)
  M30: 3.9, // headroom-capped (-4.9 dBTP + 3.9 = -1.0 dBTP)
  H03: 3.8, // headroom-capped (-4.8 dBTP + 3.8 = -1.0 dBTP)
  M10: 2.1, // headroom-capped (-3.1 dBTP + 2.1 = -1.0 dBTP)
  E04: 1.6, // headroom-capped (-2.6 dBTP + 1.6 = -1.0 dBTP)
  E15: 0.0, // headroom-capped (peak already -1.0 dBTP)
  M07: 0.0, // headroom-capped (peak already -1.0 dBTP)
};

export function cueGainDb(cueId: string): number {
  return CUE_GAIN_DB[cueId] ?? 0;
}

export function cueGainLinear(cueId: string): number {
  const db = cueGainDb(cueId);
  return db === 0 ? 1 : Math.pow(10, db / 20);
}

/**
 * Per-cue playback gain compensation in dB for Order 495it pack re-encode headroom cuts
 * (22 MP3-clipping cues cut by 0.25–1.75 dB before MP3 encode, plus L01 raised +2.5 dB
 * above the -30 dBFS silence floor). Kept separate from CUE_GAIN_DB so Ruling 538uk's
 * 54-outlier table stays exact while net playback loudness is unchanged.
 */
export const PACK_GAIN_COMP_DB: Readonly<Record<string, number>> = {
  H01: 1.25,
  H04: 1.0,
  H07: 0.75,
  H09: 1.5,
  H10: 1.25,
  H16: 0.25,
  H21: 1.0,
  U05: 1.0,
  M04: 1.25,
  M05: 1.0,
  M06: 1.25,
  M13: 1.25,
  M17: 1.0,
  M22: 0.75,
  M33: 1.0,
  M36: 0.5,
  C05: 1.0,
  C08: 1.25,
  C12: 0.75,
  E05: 0.75,
  E06: 0.75,
  E11: 1.75,
  L01: -2.5,
};

export function packGainCompDb(cueId: string): number {
  return PACK_GAIN_COMP_DB[cueId] ?? 0;
}

export function packGainCompLinear(cueId: string): number {
  const db = packGainCompDb(cueId);
  return db === 0 ? 1 : Math.pow(10, db / 20);
}
