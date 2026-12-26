# Packed Cue Metrics — 147 Cues (`audio/packs.json`)

Updated under Order 495it (Dec 26, 2026) after free local pack repairs (`0` ElevenLabs calls, no listening claims, `audio/private/sfx/source/` and `audio/private/sfx/ship/` kept byte-identical to `Desert-Tomb-Expedition-Sound` commit `8929a36`). Total pack size: `5,892,176 B` -> `5,892,176 B` (`0 B` delta).

## Before vs After Check Totals (MEASURED)

| Check | Scope | Before (495iq) | After (495it) | Remaining Failing Cue IDs |
|---|---|---:|---:|---|
| Length vs `sound/cues.json` (`+/-10%`) | 147 cues | 136 PASS / 11 FAIL | 136 PASS / 11 FAIL | A01, A02, A03, A06, A09, A10, A14, A18, A20, A21, A22 (untouched per item 4) |
| Peak above `-30 dBFS` (MP3 pack) | 147 cues | 146 PASS / 1 FAIL | 147 PASS / 0 FAIL | none (`L01` raised +2.5 dB -> -27.83 dBFS) |
| Clipping `maxClipRun < 3` (MP3 pack) | 147 cues | 125 PASS / 22 FAIL | 147 PASS / 0 FAIL | none (22 cues cut 0.25–1.75 dB, playback-compensated) |
| Clipping `maxClipRun < 3` (ship WAV) | 147 cues | 145 PASS / 2 FAIL | 145 PASS / 2 FAIL | A11, M03 (untouched per item 4) |
| Shot internal silence (`<= 0.75 s`) | 123 shots | 123 PASS / 0 FAIL | 123 PASS / 0 FAIL | none |
| Loop join step ratio (`<= 1.0`) | 24 loops | 21 PASS / 3 FAIL | 24 PASS / 0 FAIL | none (`A11, A14, A18` repaired, lengths kept) |
| Loop ends loudness diff (`<= 1.0 dB`) | 24 loops | 16 PASS / 8 FAIL | 24 PASS / 0 FAIL | none (`A01, A02, A03, A05, A17, A21, M02, M16` repaired, lengths kept) |
| Lead & trail silence measured | 147 cues | 147 measured | 147 measured | informational (all 147 below) |
| Row 1 `>+20 dB` turn-up (STATED) | 70 records | 65 PASS / 5 FAIL | 65 PASS / 5 FAIL | F01, H18, H26, P25, A04 (untouched per item 4) |

## Free Repairs Applied (Order 495it Items 1–3)

- **MP3 pack headroom cuts + playback compensation (`src/audio/cueGains.ts` `PACK_GAIN_COMP_DB` & `src/audio/soundEngine.ts`):** `H01 -1.25/+1.25`, `H04 -1.0/+1.0`, `H07 -0.75/+0.75`, `H09 -1.5/+1.5`, `H10 -0.5/+0.5`, `H16 -0.25/+0.25`, `H21 -1.0/+1.0`, `U05 -1.0/+1.0`, `M04 -1.25/+1.25`, `M05 -1.0/+1.0`, `M06 -1.25/+1.25`, `M13 -1.25/+1.25`, `M17 -1.0/+1.0`, `M22 -0.75/+0.75`, `M33 -1.0/+1.0`, `M36 -0.5/+0.5`, `C05 -1.0/+1.0`, `C08 -1.25/+1.25`, `C12 -0.75/+0.75`, `E05 -0.75/+0.75`, `E06 -0.75/+0.75`, `E11 -1.75/+1.75` dB. Ruling 538uk `CUE_GAIN_DB` (54 keys) stays untouched so `cueGains.test.ts` remains green.
- **Peak floor fix (`L01`):** Raised `+2.5 dB` in pack encode (`-30.52 dBFS` -> `-27.83 dBFS`, `maxClipRun=0`), compensated `-2.5 dB` in `PACK_GAIN_COMP_DB` so net playback loudness is unchanged.
- **Loop seam & ends repairs (11 beds, exact lengths kept):** `0.05 s` equal-power boundary crossfade on `A11, A14, A18`, plus smooth linear-dB RMS tilt + `0.05 s` boundary crossfade on `A01, A02, A03, A05, A17, A21, M02, M16`. All 11 now PASS both `loopJoinStep <= 1.0` and `loopEndsLoudness <= 1.0 dB` on the decoded MP3 packs.

## Intentionally Unrepaired Failures (Order 495it Item 4 — 18 cues)

| Cue | Category | Classification | Reason | Credit Estimate |
|---|---|---|---|---|
| A01 | Length fail | NEEDS-REMAKE | Packed bed is 9.5s vs 30s target (-68.3%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 330 cr/take (660 cr for 2 files) |
| A02 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 12s target (-16.7%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 132 cr/take (132 cr for 1 file) |
| A03 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 24s target (-58.3%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 264 cr/take (264 cr for 1 file) |
| A06 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 28s target (-64.3%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 308 cr/take (308 cr for 1 file) |
| A09 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 12s target (-16.7%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 132 cr/take (132 cr for 1 file) |
| A10 | Length fail | NEEDS-REMAKE | Packed bed is 9.5s vs 14s target (-32.1%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 154 cr/take (154 cr for 1 file) |
| A14 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 22s target (-54.5%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 242 cr/take (242 cr for 1 file) |
| A18 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 16s target (-37.5%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 176 cr/take (176 cr for 1 file) |
| A20 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 16s target (-37.5%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 176 cr/take (176 cr for 1 file) |
| A21 | Length fail | NEEDS-REMAKE | Packed bed is 10s vs 12s target (-16.7%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 132 cr/take (132 cr for 1 file) |
| A22 | Length fail | NEEDS-REMAKE | Packed bed is 9.5s vs 28s target (-66.1%); looping/time-stretching a short bed would introduce audible repetition/artifacts; already owed in Row 2. | 308 cr/take (308 cr for 1 file) |
| A11 | Ship WAV clip | NEEDS-REMAKE | 44 consecutive full-scale samples baked into sfx/ship/A11.1.wav (0 dBFS); gain cut cannot unclip flat-topped peaks; already owed in Row 2. | 55 cr |
| M03 | Ship WAV clip | NEEDS-REMAKE | 5 consecutive full-scale samples baked into sfx/ship/M03.1.wav (0 dBFS); unbought Row 3 cue. | 22 cr/take |
| A04 | Row 1 >+20 dB turn-up | NEEDS-REMAKE | Delivered source peak sits below -30 dBFS silence floor, requiring >+20 dB boost that raises noise floor; candidate for Row 5/Row 7 remake if Brandon flags by ear. | 154 cr |
| F01 | Row 1 >+20 dB turn-up | NEEDS-REMAKE | Delivered source peak sits below -30 dBFS silence floor, requiring >+20 dB boost that raises noise floor; candidate for Row 5/Row 7 remake if Brandon flags by ear. | 6 cr |
| H18 | Row 1 >+20 dB turn-up | NEEDS-REMAKE | Delivered source peak sits below -30 dBFS silence floor, requiring >+20 dB boost that raises noise floor; candidate for Row 5/Row 7 remake if Brandon flags by ear. | 22 cr |
| H26 | Row 1 >+20 dB turn-up | NEEDS-REMAKE | Delivered source peak sits below -30 dBFS silence floor, requiring >+20 dB boost that raises noise floor; candidate for Row 5/Row 7 remake if Brandon flags by ear. | 11 cr |
| P25 | Row 1 >+20 dB turn-up | NEEDS-REMAKE | Delivered source peak sits below -30 dBFS silence floor, requiring >+20 dB boost that raises noise floor; candidate for Row 5/Row 7 remake if Brandon flags by ear. | 17 cr |

## All 147 Packed Cues (MEASURED on rebuilt `pack_*.mp3`)

| Cue | Pack | Type | Origin | Peak (pack / ship) | RMS (pack) | Clipping (`maxClipRun`) | Lead / Trail Silence | Length vs `cues.json` (`+/-10%`) | Loop Seam (beds) | 495it Repair | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|
| F01 | pack_core | shot | row1 | -3.53 dBFS (ship -6) | -22.11 dBFS | pack=0 / ship=0 | 0.11s / 0.03s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | UNREPAIRED-FAIL |
| F02 | pack_core | shot | row1 | -2.21 dBFS (ship -4.57) | -25.85 dBFS | pack=0 / ship=0 | 0.09s / 0.20s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| F03 | pack_core | shot | row1 | -4.02 dBFS (ship -6.55) | -23.2 dBFS | pack=0 / ship=0 | 0.00s / 0.31s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| F04 | pack_core | shot | row1 | -11.23 dBFS (ship -13.68) | -35.79 dBFS | pack=0 / ship=0 | 0.00s / 0.29s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| F05 | pack_core | shot | unrec | -3.25 dBFS (ship -5.96) | -24.69 dBFS | pack=0 / ship=0 | 0.00s / 0.13s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| F06 | pack_core | shot | row1 | -9.97 dBFS (ship -12.45) | -33.78 dBFS | pack=0 / ship=0 | 0.07s / 0.24s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| F07 | pack_core | shot | row1 | -7.92 dBFS (ship -9.78) | -28.53 dBFS | pack=0 / ship=0 | 0.07s / 0.09s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| F09 | pack_core | shot | unrec | -8.23 dBFS (ship -10.77) | -23.3 dBFS | pack=0 / ship=0 | 0.00s / 0.16s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| F10 | pack_core | shot | row1 | -11.38 dBFS (ship -13.88) | -36.99 dBFS | pack=0 / ship=0 | 0.28s / 0.33s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| H01 | pack_core | shot | row1 | 0.06 dBFS (ship -1.21) | -19.26 dBFS | pack=1 / ship=0 | 0.02s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | pack -1.25 dB / play +1.25 dB | PASS |
| H02 | pack_core | shot | unrec | -23.16 dBFS (ship -22.69) | -42.39 dBFS | pack=0 / ship=0 | 0.00s / 0.09s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| H03 | pack_core | shot | unrec | -5.5 dBFS (ship -5.4) | -31.82 dBFS | pack=0 / ship=0 | 0.01s / 0.03s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| H04 | pack_core | shot | row1 | -0.09 dBFS (ship -1.54) | -19.22 dBFS | pack=0 / ship=0 | 0.10s / 0.23s | 0.48s / 0.5s (-4.0%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| H05 | pack_core | shot | row1 | -4.77 dBFS (ship -7.26) | -31.13 dBFS | pack=0 / ship=0 | 0.00s / 0.47s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| H06 | pack_core | shot | unrec | -3.43 dBFS (ship -6) | -29.07 dBFS | pack=0 / ship=0 | 0.00s / 0.27s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| H07 | pack_core | shot | row1 | 0.6 dBFS (ship -1.21) | -22.96 dBFS | pack=2 / ship=0 | 0.00s / 0.51s | 0.8s / 0.8s (+0.0%) PASS | N/A | pack -0.75 dB / play +0.75 dB | PASS |
| H08 | pack_core | shot | row1 | -8.22 dBFS (ship -9.12) | -32.66 dBFS | pack=0 / ship=0 | 0.00s / 0.46s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| H09 | pack_core | shot | row1 | -0.18 dBFS (ship -1.02) | -23.55 dBFS | pack=0 / ship=0 | 0.52s / 0.44s | 1.48s / 1.5s (-1.3%) PASS | N/A | pack -1.5 dB / play +1.5 dB | PASS |
| H10 | pack_core | shot | row1 | 0.55 dBFS (ship -1.5) | -24.81 dBFS | pack=2 / ship=0 | 0.14s / 1.00s | 2s / 2s (+0.0%) PASS | N/A | pack -0.5 dB / play +0.5 dB | PASS |
| H11 | pack_core | shot | unrec | -1.65 dBFS (ship -3.14) | -23.71 dBFS | pack=0 / ship=0 | 0.30s / 0.72s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| H12 | pack_core | shot | unrec | -9.42 dBFS (ship -6.01) | -29.21 dBFS | pack=0 / ship=0 | 0.00s / 0.07s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| H13 | pack_core | shot | row1 | -5.14 dBFS (ship -5.94) | -25.86 dBFS | pack=0 / ship=0 | 0.00s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| H14 | pack_core | shot | unrec | 1 dBFS (ship -1.45) | -22.97 dBFS | pack=1 / ship=0 | 0.00s / 0.26s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| H15 | pack_core | shot | row1 | 0.12 dBFS (ship -1.05) | -29.5 dBFS | pack=1 / ship=0 | 0.12s / 0.25s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| H16 | pack_core | shot | row1 | 0.07 dBFS (ship -1.18) | -15.28 dBFS | pack=2 / ship=0 | 0.13s / 0.20s | 1s / 1s (+0.0%) PASS | N/A | pack -0.25 dB / play +0.25 dB | PASS |
| H17 | pack_core | shot | row1 | -20.98 dBFS (ship -21.97) | -37.26 dBFS | pack=0 / ship=0 | 0.09s / 0.07s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| H18 | pack_core | shot | row1 | -3.56 dBFS (ship -6) | -20.62 dBFS | pack=0 / ship=0 | 0.04s / 0.01s | 2s / 2s (+0.0%) PASS | N/A | none | UNREPAIRED-FAIL |
| H19 | pack_core | shot | row1 | -0.25 dBFS (ship -1.08) | -22.8 dBFS | pack=0 / ship=0 | 0.00s / 0.52s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| H20 | pack_core | shot | unrec | -2.33 dBFS (ship -3.1) | -20.08 dBFS | pack=0 / ship=0 | 0.00s / 0.39s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| H21 | pack_core | shot | unrec | 0.26 dBFS (ship -1.5) | -23.02 dBFS | pack=2 / ship=0 | 0.00s / 0.66s | 1s / 1s (+0.0%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| H22 | pack_core | shot | unrec | -6.22 dBFS (ship -5.98) | -23.79 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| H23 | pack_core | shot | unrec | -3.15 dBFS (ship -6.04) | -20.07 dBFS | pack=0 / ship=0 | 0.00s / 0.12s | 0.48s / 0.5s (-4.0%) PASS | N/A | none | PASS |
| H24 | pack_core | shot | unrec | -1.78 dBFS (ship -1.22) | -14.37 dBFS | pack=0 / ship=0 | 0.00s / 0.25s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| H26 | pack_core | shot | row1 | -7.32 dBFS (ship -6) | -22.9 dBFS | pack=0 / ship=0 | 0.08s / 0.05s | 1s / 1s (+0.0%) PASS | N/A | none | UNREPAIRED-FAIL |
| P01 | pack_core | shot | row1 | -12.19 dBFS (ship -14.72) | -40.47 dBFS | pack=0 / ship=0 | 0.26s / 0.16s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| P02 | pack_core | shot | unrec | -7.5 dBFS (ship -9.96) | -34.84 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| P04 | pack_core | shot | row1 | -18.51 dBFS (ship -19.95) | -39.97 dBFS | pack=0 / ship=0 | 0.15s / 0.33s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| P07 | pack_core | shot | row1 | -15.43 dBFS (ship -16.49) | -33.16 dBFS | pack=0 / ship=0 | 0.16s / 0.14s | 0.6s / 0.6s (+0.0%) PASS | N/A | none | PASS |
| P09 | pack_core | shot | row1 | 1.89 dBFS (ship -1.05) | -30.06 dBFS | pack=1 / ship=0 | 0.09s / 1.10s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| P10 | pack_core | shot | row1 | -9.71 dBFS (ship -10.79) | -36.24 dBFS | pack=0 / ship=0 | 0.00s / 0.78s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| P11 | pack_core | shot | row1 | -5.95 dBFS (ship -2.91) | -31.65 dBFS | pack=0 / ship=0 | 0.13s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| P12 | pack_core | shot | row1 | -0.61 dBFS (ship -3.03) | -29.9 dBFS | pack=0 / ship=0 | 0.43s / 1.27s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| P16 | pack_core | shot | unrec | -5.78 dBFS (ship -4.26) | -24.86 dBFS | pack=0 / ship=0 | 0.00s / 0.14s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| P17 | pack_core | shot | row1 | -13.71 dBFS (ship -15.88) | -34.98 dBFS | pack=0 / ship=0 | 0.08s / 0.27s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| P18 | pack_core | shot | row1 | 1.56 dBFS (ship -1.5) | -32.39 dBFS | pack=1 / ship=0 | 0.37s / 0.69s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| P19 | pack_core | shot | unrec | -2.02 dBFS (ship -4.37) | -26.1 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| P24 | pack_core | shot | unrec | -3.54 dBFS (ship -5.93) | -23.03 dBFS | pack=0 / ship=0 | 0.00s / 0.17s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| P25 | pack_core | shot | row1 | -6.64 dBFS (ship -6) | -26.61 dBFS | pack=0 / ship=0 | 0.16s / 0.08s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | UNREPAIRED-FAIL |
| P26 | pack_core | shot | unrec | -8.26 dBFS (ship -10.73) | -30.62 dBFS | pack=0 / ship=0 | 0.00s / 0.47s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| P27 | pack_core | shot | unrec | -3.6 dBFS (ship -6.03) | -33.09 dBFS | pack=0 / ship=0 | 0.00s / 0.86s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| P29 | pack_core | shot | unrec | -2.4 dBFS (ship -1.44) | -17.39 dBFS | pack=0 / ship=0 | 0.00s / 0.04s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| U03 | pack_core | shot | row1 | -6.63 dBFS (ship -8.83) | -28.83 dBFS | pack=0 / ship=0 | 0.02s / 0.69s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| U04 | pack_core | shot | row1 | -17.54 dBFS (ship -19.91) | -31.59 dBFS | pack=0 / ship=0 | 0.12s / 0.10s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| U05 | pack_core | shot | unrec | -0.17 dBFS (ship -1.65) | -17.55 dBFS | pack=0 / ship=0 | 0.00s / 0.58s | 1.48s / 1.5s (-1.3%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| U06 | pack_core | shot | row1 | -24.45 dBFS (ship -24.9) | -41.73 dBFS | pack=0 / ship=0 | 0.00s / 0.02s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| A01 | pack_beds | loop | unrec | -5.39 dBFS (ship -6.55) | -22.77 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 30s (-68.3%) FAIL | step=0.0052 (PASS), ends=0.094dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A02 | pack_beds | loop | unrec | -3.82 dBFS (ship -2.78) | -28.36 dBFS | pack=0 / ship=0 | 0.02s / 0.03s | 10s / 12s (-16.7%) FAIL | step=0.0074 (PASS), ends=0.167dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A03 | pack_beds | loop | unrec | -10.87 dBFS (ship -11.77) | -31.91 dBFS | pack=0 / ship=0 | 0.01s / 0.01s | 10s / 24s (-58.3%) FAIL | step=0.0096 (PASS), ends=0.902dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A04 | pack_beds | loop | row1 | -6.46 dBFS (ship -6) | -21.75 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 13.75s / 14s (-1.8%) PASS | step=0.3941 (PASS), ends=0.1dB (PASS) | none | UNREPAIRED-FAIL |
| A05 | pack_beds | loop | unrec | -6.54 dBFS (ship -5.96) | -22.72 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0806 (PASS), ends=0.004dB (PASS) | loop seam/ends repaired (length kept) | PASS |
| A06 | pack_beds | loop | unrec | -14.55 dBFS (ship -14.1) | -26.82 dBFS | pack=0 / ship=0 | 0.02s / 0.00s | 10s / 28s (-64.3%) FAIL | step=0.7088 (PASS), ends=0.196dB (PASS) | none | UNREPAIRED-FAIL |
| A07 | pack_beds | loop | row1 | -20.48 dBFS (ship -20.17) | -37.54 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9s / 10s (-10.0%) PASS | step=0.0302 (PASS), ends=0.086dB (PASS) | none | PASS |
| A08 | pack_beds | loop | row1 | -29.78 dBFS (ship -29.18) | -45.43 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9s / 9s (+0.0%) PASS | step=0.1471 (PASS), ends=0.121dB (PASS) | none | PASS |
| A09 | pack_beds | loop | unrec | -3.82 dBFS (ship -3.25) | -31.25 dBFS | pack=0 / ship=0 | 0.05s / 0.04s | 10s / 12s (-16.7%) FAIL | step=0.0196 (PASS), ends=0.286dB (PASS) | none | UNREPAIRED-FAIL |
| A10 | pack_beds | loop | unrec | -5.73 dBFS (ship -4.77) | -35.07 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 14s (-32.1%) FAIL | step=0.0366 (PASS), ends=0.188dB (PASS) | none | UNREPAIRED-FAIL |
| A11 | pack_beds | loop | unrec | -0.33 dBFS (ship 0) | -8.2 dBFS | pack=0 / ship=44 | 0.01s / 0.01s | 5s / 5s (+0.0%) PASS | step=0.0009 (PASS), ends=0.348dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A13 | pack_beds | loop | unrec | -8.69 dBFS (ship -8.26) | -38.84 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0714 (PASS), ends=0.132dB (PASS) | none | PASS |
| A14 | pack_beds | loop | unrec | -5.54 dBFS (ship -5.12) | -17.56 dBFS | pack=0 / ship=0 | 0.01s / 0.01s | 10s / 22s (-54.5%) FAIL | step=0.008 (PASS), ends=0.522dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A15 | pack_beds | loop | unrec | -7.33 dBFS (ship -7.23) | -32.45 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0536 (PASS), ends=0.924dB (PASS) | none | PASS |
| A16 | pack_beds | loop | unrec | -2.28 dBFS (ship -1.65) | -18.46 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 5.5s / 6s (-8.3%) PASS | step=0.2051 (PASS), ends=0.357dB (PASS) | none | PASS |
| A17 | pack_beds | loop | unrec | -1.73 dBFS (ship -1.5) | -19.33 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0065 (PASS), ends=0.652dB (PASS) | loop seam/ends repaired (length kept) | PASS |
| A18 | pack_beds | loop | unrec | -1.06 dBFS (ship -0.62) | -12.94 dBFS | pack=0 / ship=0 | 0.01s / 0.01s | 10s / 16s (-37.5%) FAIL | step=0.0229 (PASS), ends=0.995dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A19 | pack_beds | loop | row1 | -29.4 dBFS (ship -28.91) | -45.67 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 10s / 10s (+0.0%) PASS | step=0.298 (PASS), ends=0.319dB (PASS) | none | PASS |
| A20 | pack_beds | loop | unrec | -11.24 dBFS (ship -9.98) | -32.84 dBFS | pack=0 / ship=0 | 0.04s / 0.02s | 10s / 16s (-37.5%) FAIL | step=0.0283 (PASS), ends=0.054dB (PASS) | none | UNREPAIRED-FAIL |
| A21 | pack_beds | loop | unrec | -14.03 dBFS (ship -15.32) | -30.92 dBFS | pack=0 / ship=0 | 0.02s / 0.01s | 10s / 12s (-16.7%) FAIL | step=0.0082 (PASS), ends=0.185dB (PASS) | loop seam/ends repaired (length kept) | UNREPAIRED-FAIL |
| A22 | pack_beds | loop | unrec | -15.58 dBFS (ship -15.39) | -27.25 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 28s (-66.1%) FAIL | step=0.2653 (PASS), ends=0.81dB (PASS) | none | UNREPAIRED-FAIL |
| M01 | pack_mechanisms | shot | row1 | -8.45 dBFS (ship -7.38) | -30.68 dBFS | pack=0 / ship=0 | 0.00s / 0.25s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| M02 | pack_mechanisms | loop | unrec | -4.71 dBFS (ship -7.5) | -21.12 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 4s / 4s (+0.0%) PASS | step=0.0157 (PASS), ends=0.792dB (PASS) | loop seam/ends repaired (length kept) | PASS |
| M03 | pack_mechanisms | shot | unrec | -0.34 dBFS (ship 0) | -18.87 dBFS | pack=0 / ship=5 | 0.00s / 1.02s | 2s / 2s (+0.0%) PASS | N/A | none | UNREPAIRED-FAIL |
| M04 | pack_mechanisms | shot | row1 | 0.37 dBFS (ship -1.5) | -22.68 dBFS | pack=2 / ship=0 | 0.13s / 0.94s | 2s / 2s (+0.0%) PASS | N/A | pack -1.25 dB / play +1.25 dB | PASS |
| M05 | pack_mechanisms | loop | row1 | 0.01 dBFS (ship -1.5) | -15.52 dBFS | pack=1 / ship=0 | 0.00s / 0.00s | 5.75s / 6s (-4.2%) PASS | step=0.1957 (PASS), ends=0.081dB (PASS) | pack -1 dB / play +1 dB | PASS |
| M06 | pack_mechanisms | shot | row1 | -0.04 dBFS (ship -1) | -16.84 dBFS | pack=0 / ship=0 | 0.00s / 0.40s | 2.48s / 2.5s (-0.8%) PASS | N/A | pack -1.25 dB / play +1.25 dB | PASS |
| M07 | pack_mechanisms | shot | unrec | -1.47 dBFS (ship -1.01) | -27.72 dBFS | pack=0 / ship=0 | 0.01s / 1.06s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| M08 | pack_mechanisms | shot | unrec | 0.94 dBFS (ship -1.51) | -21.4 dBFS | pack=2 / ship=0 | 0.00s / 0.33s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| M09 | pack_mechanisms | shot | row1 | 0.96 dBFS (ship -1.18) | -23.52 dBFS | pack=1 / ship=0 | 0.00s / 0.98s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| M10 | pack_mechanisms | shot | unrec | -0.82 dBFS (ship -3.4) | -34.89 dBFS | pack=0 / ship=0 | 0.43s / 0.45s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| M11 | pack_mechanisms | shot | unrec | -9.27 dBFS (ship -11.81) | -25.91 dBFS | pack=0 / ship=0 | 0.00s / 0.20s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M12 | pack_mechanisms | shot | unrec | -8.73 dBFS (ship -9.06) | -32.57 dBFS | pack=0 / ship=0 | 0.11s / 0.20s | 0.8s / 0.8s (+0.0%) PASS | N/A | none | PASS |
| M13 | pack_mechanisms | shot | unrec | 0 dBFS (ship -1.5) | -20.83 dBFS | pack=1 / ship=0 | 0.00s / 0.70s | 2s / 2s (+0.0%) PASS | N/A | pack -1.25 dB / play +1.25 dB | PASS |
| M14 | pack_mechanisms | shot | unrec | -0.46 dBFS (ship -2.91) | -13.25 dBFS | pack=0 / ship=0 | 0.00s / 0.48s | 5s / 5s (+0.0%) PASS | N/A | none | PASS |
| M15 | pack_mechanisms | shot | row1 | -19.68 dBFS (ship -21.88) | -39.46 dBFS | pack=0 / ship=0 | 0.09s / 0.16s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M16 | pack_mechanisms | loop | unrec | -3.79 dBFS (ship -2.37) | -21.36 dBFS | pack=0 / ship=0 | 0.01s / 0.00s | 5s / 5s (+0.0%) PASS | step=0.0037 (PASS), ends=0.709dB (PASS) | loop seam/ends repaired (length kept) | PASS |
| M17 | pack_mechanisms | shot | unrec | -0.07 dBFS (ship -1.54) | -15.74 dBFS | pack=0 / ship=0 | 0.00s / 0.73s | 2.48s / 2.5s (-0.8%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| M18 | pack_mechanisms | shot | row1 | -12.24 dBFS (ship -12.02) | -33.43 dBFS | pack=0 / ship=0 | 0.15s / 0.75s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| M19 | pack_mechanisms | shot | unrec | -1.6 dBFS (ship -0.97) | -23.29 dBFS | pack=0 / ship=0 | 0.00s / 0.48s | 1.2s / 1.2s (+0.0%) PASS | N/A | none | PASS |
| M20 | pack_mechanisms | shot | unrec | -10.61 dBFS (ship -9.98) | -42.78 dBFS | pack=0 / ship=0 | 0.12s / 0.27s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| M21 | pack_mechanisms | shot | unrec | -8.06 dBFS (ship -10.27) | -30.09 dBFS | pack=0 / ship=0 | 0.00s / 0.44s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| M22 | pack_mechanisms | shot | row1 | 0.04 dBFS (ship -1.5) | -25.54 dBFS | pack=1 / ship=0 | 0.42s / 0.75s | 2s / 2s (+0.0%) PASS | N/A | pack -0.75 dB / play +0.75 dB | PASS |
| M23 | pack_mechanisms | shot | unrec | 1 dBFS (ship -1.51) | -28.05 dBFS | pack=1 / ship=0 | 0.03s / 0.68s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M24 | pack_mechanisms | shot | row1 | -2.86 dBFS (ship -1.5) | -25.34 dBFS | pack=0 / ship=0 | 0.15s / 0.11s | 2.48s / 2.5s (-0.8%) PASS | N/A | none | PASS |
| M25 | pack_mechanisms | shot | unrec | -0.16 dBFS (ship 0) | -19.27 dBFS | pack=0 / ship=1 | 0.00s / 0.60s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| M26 | pack_mechanisms | shot | unrec | -0.6 dBFS (ship -2.98) | -23.69 dBFS | pack=0 / ship=0 | 0.00s / 0.86s | 4s / 4s (+0.0%) PASS | N/A | none | PASS |
| M27 | pack_mechanisms | shot | unrec | 1.04 dBFS (ship -1.51) | -22.82 dBFS | pack=1 / ship=0 | 0.01s / 0.41s | 4s / 4s (+0.0%) PASS | N/A | none | PASS |
| M28 | pack_mechanisms | shot | row1 | -19.09 dBFS (ship -20.7) | -35.27 dBFS | pack=0 / ship=0 | 0.05s / 0.14s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M29 | pack_mechanisms | shot | unrec | -1.04 dBFS (ship -3.78) | -20.21 dBFS | pack=0 / ship=0 | 0.00s / 0.14s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| M30 | pack_mechanisms | shot | unrec | -2.45 dBFS (ship -4.86) | -29.56 dBFS | pack=0 / ship=0 | 0.37s / 0.60s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M31 | pack_mechanisms | shot | unrec | -6.3 dBFS (ship -6.97) | -32.72 dBFS | pack=0 / ship=0 | 0.00s / 1.08s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| M32 | pack_mechanisms | shot | row1 | -4.06 dBFS (ship -6.54) | -19.06 dBFS | pack=0 / ship=0 | 0.14s / 0.34s | 2.48s / 2.5s (-0.8%) PASS | N/A | none | PASS |
| M33 | pack_mechanisms | shot | row1 | -0.02 dBFS (ship -1.5) | -24.78 dBFS | pack=0 / ship=0 | 0.16s / 0.73s | 3.48s / 3.5s (-0.6%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| M34 | pack_mechanisms | shot | unrec | -4.19 dBFS (ship -3.77) | -22.44 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| M35 | pack_mechanisms | shot | unrec | -1.19 dBFS (ship -3.58) | -18.9 dBFS | pack=0 / ship=0 | 0.00s / 0.34s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| M36 | pack_mechanisms | shot | unrec | 0.56 dBFS (ship -1.5) | -15.89 dBFS | pack=2 / ship=0 | 0.10s / 1.07s | 2s / 2s (+0.0%) PASS | N/A | pack -0.5 dB / play +0.5 dB | PASS |
| C01 | pack_creatures_escape | shot | row1 | -8.45 dBFS (ship -7.35) | -28.09 dBFS | pack=0 / ship=0 | 0.11s / 0.18s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| C02 | pack_creatures_escape | shot | unrec | -6.95 dBFS (ship -7.45) | -28.18 dBFS | pack=0 / ship=0 | 0.00s / 0.21s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| C03 | pack_creatures_escape | shot | row1 | -11 dBFS (ship -11.82) | -37.57 dBFS | pack=0 / ship=0 | 0.28s / 0.39s | 2.48s / 2.5s (-0.8%) PASS | N/A | none | PASS |
| C04 | pack_creatures_escape | shot | row1 | -0.54 dBFS (ship -2.64) | -30.37 dBFS | pack=0 / ship=0 | 0.04s / 0.22s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| C05 | pack_creatures_escape | shot | row1 | 0.89 dBFS (ship -1.05) | -30.21 dBFS | pack=2 / ship=0 | 0.22s / 0.53s | 0.8s / 0.8s (+0.0%) PASS | N/A | pack -1 dB / play +1 dB | PASS |
| C06 | pack_creatures_escape | shot | unrec | -8.21 dBFS (ship -7.93) | -28.27 dBFS | pack=0 / ship=0 | 0.13s / 1.70s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| C07 | pack_creatures_escape | shot | row1 | -26.69 dBFS (ship -26.8) | -43.1 dBFS | pack=0 / ship=0 | 0.04s / 0.05s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| C08 | pack_creatures_escape | shot | unrec | -0.04 dBFS (ship -1.5) | -18.88 dBFS | pack=0 / ship=0 | 0.00s / 0.69s | 1.48s / 1.5s (-1.3%) PASS | N/A | pack -1.25 dB / play +1.25 dB | PASS |
| C09 | pack_creatures_escape | shot | row1 | 0.04 dBFS (ship -1.5) | -24.81 dBFS | pack=1 / ship=0 | 0.14s / 0.73s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| C10 | pack_creatures_escape | shot | row1 | -20.18 dBFS (ship -22.43) | -39.66 dBFS | pack=0 / ship=0 | 0.10s / 0.02s | 1s / 1s (+0.0%) PASS | N/A | none | PASS |
| C11 | pack_creatures_escape | shot | unrec | -0.33 dBFS (ship -1.5) | -24.04 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| C12 | pack_creatures_escape | shot | row1 | 0.14 dBFS (ship -1.5) | -17.92 dBFS | pack=1 / ship=0 | 0.03s / 0.78s | 3s / 3s (+0.0%) PASS | N/A | pack -0.75 dB / play +0.75 dB | PASS |
| C13 | pack_creatures_escape | shot | unrec | -9.3 dBFS (ship -9.56) | -39.9 dBFS | pack=0 / ship=0 | 0.00s / 0.96s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| E01 | pack_creatures_escape | shot | unrec | -2.03 dBFS (ship -1.49) | -14.25 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| E02 | pack_creatures_escape | shot | row1 | -0.14 dBFS (ship -1.5) | -28.7 dBFS | pack=0 / ship=0 | 0.18s / 1.21s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| E03 | pack_creatures_escape | shot | row1 | -20.84 dBFS (ship -19.73) | -42.06 dBFS | pack=0 / ship=0 | 0.16s / 0.08s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| E04 | pack_creatures_escape | shot | unrec | -3.45 dBFS (ship -2.7) | -40.29 dBFS | pack=0 / ship=0 | 0.00s / 0.71s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| E05 | pack_creatures_escape | shot | row1 | -0.01 dBFS (ship -1.5) | -31.96 dBFS | pack=0 / ship=0 | 0.26s / 1.51s | 2.48s / 2.5s (-0.8%) PASS | N/A | pack -0.75 dB / play +0.75 dB | PASS |
| E06 | pack_creatures_escape | shot | unrec | -0.04 dBFS (ship -1.54) | -25.86 dBFS | pack=0 / ship=0 | 0.21s / 1.34s | 4s / 4s (+0.0%) PASS | N/A | pack -0.75 dB / play +0.75 dB | PASS |
| E07 | pack_creatures_escape | shot | row1 | 0.69 dBFS (ship -1.5) | -24.43 dBFS | pack=2 / ship=0 | 0.60s / 1.40s | 3.48s / 3.5s (-0.6%) PASS | N/A | none | PASS |
| E08 | pack_creatures_escape | shot | unrec | -3.73 dBFS (ship -6.21) | -18.84 dBFS | pack=0 / ship=0 | 0.00s / 0.59s | 5s / 5s (+0.0%) PASS | N/A | none | PASS |
| E09 | pack_creatures_escape | shot | unrec | 0.16 dBFS (ship 0) | -20.71 dBFS | pack=1 / ship=1 | 0.03s / 2.23s | 4s / 4s (+0.0%) PASS | N/A | none | PASS |
| E10 | pack_creatures_escape | shot | row1 | 0.31 dBFS (ship -1.5) | -23.37 dBFS | pack=2 / ship=0 | 0.21s / 0.88s | 5s / 5s (+0.0%) PASS | N/A | none | PASS |
| E11 | pack_creatures_escape | shot | unrec | -0.42 dBFS (ship -1.5) | -25.09 dBFS | pack=0 / ship=0 | 0.03s / 1.11s | 2.48s / 2.5s (-0.8%) PASS | N/A | pack -1.75 dB / play +1.75 dB | PASS |
| E12 | pack_creatures_escape | shot | unrec | -7.6 dBFS (ship -7.25) | -35.21 dBFS | pack=0 / ship=0 | 0.01s / 0.32s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| E13 | pack_creatures_escape | shot | row1 | -8.15 dBFS (ship -10.75) | -34.85 dBFS | pack=0 / ship=0 | 0.49s / 0.95s | 8s / 8s (+0.0%) PASS | N/A | none | PASS |
| E14 | pack_creatures_escape | shot | unrec | -13.48 dBFS (ship -12.65) | -29.65 dBFS | pack=0 / ship=0 | 0.01s / 0.43s | 5s / 5s (+0.0%) PASS | N/A | none | PASS |
| E15 | pack_creatures_escape | shot | unrec | -1.4 dBFS (ship -1.02) | -36.55 dBFS | pack=0 / ship=0 | 0.18s / 1.35s | 3s / 3s (+0.0%) PASS | N/A | none | PASS |
| E16 | pack_creatures_escape | shot | unrec | -7.73 dBFS (ship -6.81) | -27.52 dBFS | pack=0 / ship=0 | 0.61s / 1.03s | 4s / 4s (+0.0%) PASS | N/A | none | PASS |
| L01 | pack_creatures_escape | shot | row1 | -27.81 dBFS (ship -27.96) | -45.43 dBFS | pack=0 / ship=0 | 0.16s / 0.12s | 3s / 3s (+0.0%) PASS | N/A | pack +2.5 dB / play -2.5 dB | PASS |
| L05 | pack_creatures_escape | shot | row1 | -9.06 dBFS (ship -10.41) | -42.68 dBFS | pack=0 / ship=0 | 0.16s / 0.47s | 1.48s / 1.5s (-1.3%) PASS | N/A | none | PASS |
| L06 | pack_creatures_escape | shot | row1 | -21.09 dBFS (ship -20.55) | -34.72 dBFS | pack=0 / ship=0 | 0.17s / 0.33s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| L08 | pack_creatures_escape | shot | row1 | -11.41 dBFS (ship -10.6) | -27.3 dBFS | pack=0 / ship=0 | 0.12s / 0.13s | 0.68s / 0.7s (-2.9%) PASS | N/A | none | PASS |
| L09 | pack_creatures_escape | shot | row1 | -0.12 dBFS (ship -1.5) | -31.04 dBFS | pack=0 / ship=0 | 0.15s / 1.68s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
| L10 | pack_creatures_escape | shot | row1 | -1.98 dBFS (ship -1.02) | -27.45 dBFS | pack=0 / ship=0 | 0.20s / 0.78s | 2s / 2s (+0.0%) PASS | N/A | none | PASS |
