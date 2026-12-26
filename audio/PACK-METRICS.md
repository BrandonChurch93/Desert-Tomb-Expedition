# Packed Cue Metrics — 147 Cues (`audio/packs.json`)

Measured under Order 495iq (Dec 26, 2026) directly on all **147** decoded MP3 pack slices from `audio/private/packs/pack_*.mp3` (what the world plays, per `kit/12-SOUND.md §6 & §10`) and cross-checked against all **147** `audio/private/sfx/ship/*.wav` files using `tools/lib/sound-checks.mjs` (`analyzePcmSamples`) and `config/showcase.json` (`elevenlabs.checks`). Zero audio files were modified, re-encoded, or replaced, and zero ElevenLabs calls were made.

## Check Totals (MEASURED)

| Check | Scope | Threshold (`config/showcase.json`) | PASS | FAIL | Failing Cue IDs |
|---|---|---|---:|---:|---|
| Length vs `sound/cues.json` | 147 cues | `+/-10%` | 136 | 11 | A01, A02, A03, A06, A09, A10, A14, A18, A20, A21, A22 |
| Peak above silence floor (pack) | 147 cues | `> -30 dBFS` | 146 | 1 | L01 |
| Clipping — decoded MP3 pack | 147 cues | `maxClipRun < 3` | 125 | 22 | H01, H04, H07, H09, H10, H16, H21, U05, M04, M05, M06, M13, M17, M22, M33, M36, C05, C08, C12, E05, E06, E11 |
| Clipping — source `sfx/ship/*.wav` | 147 cues | `maxClipRun < 3` | 145 | 2 | A11, M03 |
| Shot internal silence | 123 shots | `<= 0.75 s` (`-40 dB` below peak, `10 ms` window) | 123 | 0 | none |
| Loop join step ratio (beds) | 24 loops | `<= 1.0` (`50 ms` window) | 21 | 3 | A11, A14, A18 |
| Loop first/last 1 s loudness diff | 24 loops | `<= 1.0 dB` | 16 | 8 | A01, A02, A03, A05, A17, A21, M02, M16 |
| Lead & trail silence measured | 147 cues | `-40 dB` below peak, `10 ms` window (informational) | 147 measured | 0 | N/A (all 147 measured below) |
| Record turn-up cap (STATED) | 70 Row 1 records | `<= +20 dB` gain from raw source | 65 | 5 | F01, H18, H26, P25, A04 |

- **Unique cues failing at least one check:** **45** of 147 packed cues (including 22 MP3-pack clipping overshoots, 2 ship-WAV clips, 11 length fails, 3 loop-join fails, 8 loop-ends fails, 1 silence-floor fail, and 5 historical Row 1 >20 dB turn-up flags).
- **Note on `A07`:** `audio/records/A07.md` logged a raw loop-ends failure (`1.193 dB`), but the actual shipped `sfx/ship/A07.1.wav` and `pack_beds.mp3` slice **PASS** both loop seam checks (`step=0.0302`, `ends=0.086 dB` — MEASURED).
- **What remains `UNKNOWN`:** (1) Human listening / ear checks (`kit/08-BUILD-ORDER.md:198`, require Brandon); (2) the **29** cues not in `audio/packs.json` (27 unbought cues + `U01`/`U02` intentionally silent). Zero machine-check metrics remain `UNKNOWN` for the 147 packed cues.

## Failing Cues (45 cues)

| Cue | Pack | Type | Source | Failure reason(s) |
|---|---|---|---|---|
| F01 | pack_core | shot | row1 | record gain +25.28 dB exceeds +20 dB turn-up cap [STATED] |
| H01 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=9 >= 3 (peak 1.29 dBFS) [MEASURED] |
| H04 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=18 >= 3 (peak 0.95 dBFS) [MEASURED] |
| H07 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=3 >= 3 (peak 1.24 dBFS) [MEASURED] |
| H09 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=8 >= 3 (peak 1.33 dBFS) [MEASURED] |
| H10 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=3 >= 3 (peak 0.99 dBFS) [MEASURED] |
| H16 | pack_core | shot | row1 | pack MP3 clipping maxClipRun=4 >= 3 (peak 0.26 dBFS) [MEASURED] |
| H18 | pack_core | shot | row1 | record gain +27.56 dB exceeds +20 dB turn-up cap [STATED] |
| H21 | pack_core | shot | unrec | pack MP3 clipping maxClipRun=6 >= 3 (peak 1.68 dBFS) [MEASURED] |
| H26 | pack_core | shot | row1 | record gain +24.27 dB exceeds +20 dB turn-up cap [STATED] |
| P25 | pack_core | shot | row1 | record gain +27.83 dB exceeds +20 dB turn-up cap [STATED] |
| U05 | pack_core | shot | unrec | pack MP3 clipping maxClipRun=68 >= 3 (peak 0.83 dBFS) [MEASURED] |
| A01 | pack_beds | loop | unrec | length 9.5s vs 30s (-68.3%, > +/-10%) [MEASURED]; loop ends diff 3.349 dB > 1.0 dB [MEASURED] |
| A02 | pack_beds | loop | unrec | length 10s vs 12s (-16.7%, > +/-10%) [MEASURED]; loop ends diff 1.574 dB > 1.0 dB [MEASURED] |
| A03 | pack_beds | loop | unrec | length 10s vs 24s (-58.3%, > +/-10%) [MEASURED]; loop ends diff 10.528 dB > 1.0 dB [MEASURED] |
| A04 | pack_beds | loop | row1 | record gain +34.93 dB exceeds +20 dB turn-up cap [STATED] |
| A05 | pack_beds | loop | unrec | loop ends diff 1.054 dB > 1.0 dB [MEASURED] |
| A06 | pack_beds | loop | unrec | length 10s vs 28s (-64.3%, > +/-10%) [MEASURED] |
| A09 | pack_beds | loop | unrec | length 10s vs 12s (-16.7%, > +/-10%) [MEASURED] |
| A10 | pack_beds | loop | unrec | length 9.5s vs 14s (-32.1%, > +/-10%) [MEASURED] |
| A11 | pack_beds | loop | unrec | ship WAV clipping maxClipRun=44 >= 3 [MEASURED]; loop join step ratio 1.4873 > 1.0 [MEASURED] |
| A14 | pack_beds | loop | unrec | length 10s vs 22s (-54.5%, > +/-10%) [MEASURED]; loop join step ratio 1.0263 > 1.0 [MEASURED] |
| A17 | pack_beds | loop | unrec | loop ends diff 3.039 dB > 1.0 dB [MEASURED] |
| A18 | pack_beds | loop | unrec | length 10s vs 16s (-37.5%, > +/-10%) [MEASURED]; loop join step ratio 2.8788 > 1.0 [MEASURED] |
| A20 | pack_beds | loop | unrec | length 10s vs 16s (-37.5%, > +/-10%) [MEASURED] |
| A21 | pack_beds | loop | unrec | length 10s vs 12s (-16.7%, > +/-10%) [MEASURED]; loop ends diff 1.28 dB > 1.0 dB [MEASURED] |
| A22 | pack_beds | loop | unrec | length 9.5s vs 28s (-66.1%, > +/-10%) [MEASURED] |
| M02 | pack_mechanisms | loop | unrec | loop ends diff 2.826 dB > 1.0 dB [MEASURED] |
| M03 | pack_mechanisms | shot | unrec | ship WAV clipping maxClipRun=5 >= 3 [MEASURED] |
| M04 | pack_mechanisms | shot | row1 | pack MP3 clipping maxClipRun=4 >= 3 (peak 1.27 dBFS) [MEASURED] |
| M05 | pack_mechanisms | loop | row1 | pack MP3 clipping maxClipRun=10 >= 3 (peak 1.03 dBFS) [MEASURED] |
| M06 | pack_mechanisms | shot | row1 | pack MP3 clipping maxClipRun=7 >= 3 (peak 1.2 dBFS) [MEASURED] |
| M13 | pack_mechanisms | shot | unrec | pack MP3 clipping maxClipRun=13 >= 3 (peak 1.12 dBFS) [MEASURED] |
| M16 | pack_mechanisms | loop | unrec | loop ends diff 8.81 dB > 1.0 dB [MEASURED] |
| M17 | pack_mechanisms | shot | unrec | pack MP3 clipping maxClipRun=5 >= 3 (peak 0.92 dBFS) [MEASURED] |
| M22 | pack_mechanisms | shot | row1 | pack MP3 clipping maxClipRun=3 >= 3 (peak 1.02 dBFS) [MEASURED] |
| M33 | pack_mechanisms | shot | row1 | pack MP3 clipping maxClipRun=19 >= 3 (peak 0.97 dBFS) [MEASURED] |
| M36 | pack_mechanisms | shot | unrec | pack MP3 clipping maxClipRun=7 >= 3 (peak 1.12 dBFS) [MEASURED] |
| C05 | pack_creatures_escape | shot | row1 | pack MP3 clipping maxClipRun=3 >= 3 (peak 1.93 dBFS) [MEASURED] |
| C08 | pack_creatures_escape | shot | unrec | pack MP3 clipping maxClipRun=8 >= 3 (peak 1.48 dBFS) [MEASURED] |
| C12 | pack_creatures_escape | shot | row1 | pack MP3 clipping maxClipRun=4 >= 3 (peak 0.77 dBFS) [MEASURED] |
| E05 | pack_creatures_escape | shot | row1 | pack MP3 clipping maxClipRun=4 >= 3 (peak 0.72 dBFS) [MEASURED] |
| E06 | pack_creatures_escape | shot | unrec | pack MP3 clipping maxClipRun=14 >= 3 (peak 0.74 dBFS) [MEASURED] |
| E11 | pack_creatures_escape | shot | unrec | pack MP3 clipping maxClipRun=11 >= 3 (peak 1.32 dBFS) [MEASURED] |
| L01 | pack_creatures_escape | shot | row1 | pack peak -30.52 dBFS <= -30 dBFS floor [MEASURED] |

## All 147 Packed Cues (MEASURED on decoded `pack_*.mp3`)

| Cue | Pack | Type | Origin | Peak (pack / ship) | RMS (pack) | Clipping (`maxClipRun`) | Lead / Trail Silence | Length vs `cues.json` (`+/-10%`) | Loop Seam (beds) | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| F01 | pack_core | shot | row1 | -3.53 dBFS (ship -6) | -22.11 dBFS | pack=0 / ship=0 | 0.11s / 0.03s | 0.48s / 0.5s (-4.0%) PASS | N/A | FAIL |
| F02 | pack_core | shot | row1 | -2.21 dBFS (ship -4.57) | -25.85 dBFS | pack=0 / ship=0 | 0.09s / 0.20s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| F03 | pack_core | shot | row1 | -4.02 dBFS (ship -6.55) | -23.2 dBFS | pack=0 / ship=0 | 0.00s / 0.31s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| F04 | pack_core | shot | row1 | -11.23 dBFS (ship -13.68) | -35.79 dBFS | pack=0 / ship=0 | 0.00s / 0.29s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| F05 | pack_core | shot | unrec | -3.25 dBFS (ship -5.96) | -24.69 dBFS | pack=0 / ship=0 | 0.00s / 0.13s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| F06 | pack_core | shot | row1 | -9.97 dBFS (ship -12.45) | -33.78 dBFS | pack=0 / ship=0 | 0.07s / 0.24s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| F07 | pack_core | shot | row1 | -7.92 dBFS (ship -9.78) | -28.53 dBFS | pack=0 / ship=0 | 0.07s / 0.09s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| F09 | pack_core | shot | unrec | -8.23 dBFS (ship -10.77) | -23.3 dBFS | pack=0 / ship=0 | 0.00s / 0.16s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| F10 | pack_core | shot | row1 | -11.38 dBFS (ship -13.88) | -36.99 dBFS | pack=0 / ship=0 | 0.28s / 0.33s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| H01 | pack_core | shot | row1 | 1.29 dBFS (ship -1.21) | -18.02 dBFS | pack=9 / ship=0 | 0.02s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | FAIL |
| H02 | pack_core | shot | unrec | -23.16 dBFS (ship -22.69) | -42.39 dBFS | pack=0 / ship=0 | 0.00s / 0.09s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| H03 | pack_core | shot | unrec | -5.5 dBFS (ship -5.4) | -31.82 dBFS | pack=0 / ship=0 | 0.01s / 0.03s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| H04 | pack_core | shot | row1 | 0.95 dBFS (ship -1.54) | -18.15 dBFS | pack=18 / ship=0 | 0.10s / 0.23s | 0.48s / 0.5s (-4.0%) PASS | N/A | FAIL |
| H05 | pack_core | shot | row1 | -4.77 dBFS (ship -7.26) | -31.13 dBFS | pack=0 / ship=0 | 0.00s / 0.47s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| H06 | pack_core | shot | unrec | -3.43 dBFS (ship -6) | -29.07 dBFS | pack=0 / ship=0 | 0.00s / 0.27s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| H07 | pack_core | shot | row1 | 1.24 dBFS (ship -1.21) | -22.22 dBFS | pack=3 / ship=0 | 0.00s / 0.51s | 0.8s / 0.8s (+0.0%) PASS | N/A | FAIL |
| H08 | pack_core | shot | row1 | -8.22 dBFS (ship -9.12) | -32.66 dBFS | pack=0 / ship=0 | 0.00s / 0.46s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| H09 | pack_core | shot | row1 | 1.33 dBFS (ship -1.02) | -22.05 dBFS | pack=8 / ship=0 | 0.52s / 0.44s | 1.48s / 1.5s (-1.3%) PASS | N/A | FAIL |
| H10 | pack_core | shot | row1 | 0.99 dBFS (ship -1.5) | -24.31 dBFS | pack=3 / ship=0 | 0.14s / 1.00s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| H11 | pack_core | shot | unrec | -1.65 dBFS (ship -3.14) | -23.71 dBFS | pack=0 / ship=0 | 0.30s / 0.72s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| H12 | pack_core | shot | unrec | -9.42 dBFS (ship -6.01) | -29.21 dBFS | pack=0 / ship=0 | 0.00s / 0.07s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| H13 | pack_core | shot | row1 | -5.14 dBFS (ship -5.94) | -25.86 dBFS | pack=0 / ship=0 | 0.00s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| H14 | pack_core | shot | unrec | 1 dBFS (ship -1.45) | -22.97 dBFS | pack=1 / ship=0 | 0.00s / 0.26s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| H15 | pack_core | shot | row1 | 0.12 dBFS (ship -1.05) | -29.5 dBFS | pack=1 / ship=0 | 0.12s / 0.25s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| H16 | pack_core | shot | row1 | 0.26 dBFS (ship -1.18) | -15.03 dBFS | pack=4 / ship=0 | 0.13s / 0.18s | 1s / 1s (+0.0%) PASS | N/A | FAIL |
| H17 | pack_core | shot | row1 | -20.98 dBFS (ship -21.97) | -37.26 dBFS | pack=0 / ship=0 | 0.09s / 0.07s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| H18 | pack_core | shot | row1 | -3.56 dBFS (ship -6) | -20.62 dBFS | pack=0 / ship=0 | 0.04s / 0.01s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| H19 | pack_core | shot | row1 | -0.25 dBFS (ship -1.08) | -22.8 dBFS | pack=0 / ship=0 | 0.00s / 0.52s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| H20 | pack_core | shot | unrec | -2.33 dBFS (ship -3.1) | -20.08 dBFS | pack=0 / ship=0 | 0.00s / 0.39s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| H21 | pack_core | shot | unrec | 1.68 dBFS (ship -1.5) | -21.98 dBFS | pack=6 / ship=0 | 0.00s / 0.67s | 1s / 1s (+0.0%) PASS | N/A | FAIL |
| H22 | pack_core | shot | unrec | -6.22 dBFS (ship -5.98) | -23.79 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| H23 | pack_core | shot | unrec | -3.15 dBFS (ship -6.04) | -20.07 dBFS | pack=0 / ship=0 | 0.00s / 0.12s | 0.48s / 0.5s (-4.0%) PASS | N/A | PASS |
| H24 | pack_core | shot | unrec | -1.78 dBFS (ship -1.22) | -14.37 dBFS | pack=0 / ship=0 | 0.00s / 0.25s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| H26 | pack_core | shot | row1 | -7.32 dBFS (ship -6) | -22.9 dBFS | pack=0 / ship=0 | 0.08s / 0.05s | 1s / 1s (+0.0%) PASS | N/A | FAIL |
| P01 | pack_core | shot | row1 | -12.19 dBFS (ship -14.72) | -40.47 dBFS | pack=0 / ship=0 | 0.26s / 0.16s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| P02 | pack_core | shot | unrec | -7.5 dBFS (ship -9.96) | -34.84 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| P04 | pack_core | shot | row1 | -18.51 dBFS (ship -19.95) | -39.97 dBFS | pack=0 / ship=0 | 0.15s / 0.33s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| P07 | pack_core | shot | row1 | -15.43 dBFS (ship -16.49) | -33.16 dBFS | pack=0 / ship=0 | 0.16s / 0.14s | 0.6s / 0.6s (+0.0%) PASS | N/A | PASS |
| P09 | pack_core | shot | row1 | 1.89 dBFS (ship -1.05) | -30.06 dBFS | pack=1 / ship=0 | 0.09s / 1.10s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| P10 | pack_core | shot | row1 | -9.71 dBFS (ship -10.79) | -36.24 dBFS | pack=0 / ship=0 | 0.00s / 0.78s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| P11 | pack_core | shot | row1 | -5.95 dBFS (ship -2.91) | -31.65 dBFS | pack=0 / ship=0 | 0.13s / 0.60s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| P12 | pack_core | shot | row1 | -0.61 dBFS (ship -3.03) | -29.9 dBFS | pack=0 / ship=0 | 0.43s / 1.27s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| P16 | pack_core | shot | unrec | -5.78 dBFS (ship -4.26) | -24.86 dBFS | pack=0 / ship=0 | 0.00s / 0.14s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| P17 | pack_core | shot | row1 | -13.71 dBFS (ship -15.88) | -34.98 dBFS | pack=0 / ship=0 | 0.08s / 0.27s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| P18 | pack_core | shot | row1 | 1.56 dBFS (ship -1.5) | -32.39 dBFS | pack=1 / ship=0 | 0.37s / 0.69s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| P19 | pack_core | shot | unrec | -2.02 dBFS (ship -4.37) | -26.1 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| P24 | pack_core | shot | unrec | -3.54 dBFS (ship -5.93) | -23.03 dBFS | pack=0 / ship=0 | 0.00s / 0.17s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| P25 | pack_core | shot | row1 | -6.64 dBFS (ship -6) | -26.61 dBFS | pack=0 / ship=0 | 0.16s / 0.08s | 1.48s / 1.5s (-1.3%) PASS | N/A | FAIL |
| P26 | pack_core | shot | unrec | -8.26 dBFS (ship -10.73) | -30.62 dBFS | pack=0 / ship=0 | 0.00s / 0.47s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| P27 | pack_core | shot | unrec | -3.6 dBFS (ship -6.03) | -33.09 dBFS | pack=0 / ship=0 | 0.00s / 0.86s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| P29 | pack_core | shot | unrec | -2.4 dBFS (ship -1.44) | -17.39 dBFS | pack=0 / ship=0 | 0.00s / 0.04s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| U03 | pack_core | shot | row1 | -6.63 dBFS (ship -8.83) | -28.83 dBFS | pack=0 / ship=0 | 0.02s / 0.69s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| U04 | pack_core | shot | row1 | -17.54 dBFS (ship -19.91) | -31.59 dBFS | pack=0 / ship=0 | 0.12s / 0.10s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| U05 | pack_core | shot | unrec | 0.83 dBFS (ship -1.65) | -16.55 dBFS | pack=68 / ship=0 | 0.00s / 0.58s | 1.48s / 1.5s (-1.3%) PASS | N/A | FAIL |
| U06 | pack_core | shot | row1 | -24.45 dBFS (ship -24.9) | -41.73 dBFS | pack=0 / ship=0 | 0.00s / 0.02s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| A01 | pack_beds | loop | unrec | -6.99 dBFS (ship -6.55) | -22.87 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 30s (-68.3%) FAIL | step=0.0565 (PASS), ends=3.349dB (FAIL) | FAIL |
| A02 | pack_beds | loop | unrec | -3.3 dBFS (ship -2.78) | -28.34 dBFS | pack=0 / ship=0 | 0.02s / 0.06s | 10s / 12s (-16.7%) FAIL | step=0.2472 (PASS), ends=1.574dB (FAIL) | FAIL |
| A03 | pack_beds | loop | unrec | -12.02 dBFS (ship -11.77) | -31.91 dBFS | pack=0 / ship=0 | 0.02s / 0.01s | 10s / 24s (-58.3%) FAIL | step=0.2595 (PASS), ends=10.528dB (FAIL) | FAIL |
| A04 | pack_beds | loop | row1 | -6.46 dBFS (ship -6) | -21.75 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 13.75s / 14s (-1.8%) PASS | step=0.3941 (PASS), ends=0.1dB (PASS) | FAIL |
| A05 | pack_beds | loop | unrec | -6.33 dBFS (ship -5.96) | -22.72 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.2218 (PASS), ends=1.054dB (FAIL) | FAIL |
| A06 | pack_beds | loop | unrec | -14.55 dBFS (ship -14.1) | -26.82 dBFS | pack=0 / ship=0 | 0.02s / 0.00s | 10s / 28s (-64.3%) FAIL | step=0.7176 (PASS), ends=0.196dB (PASS) | FAIL |
| A07 | pack_beds | loop | row1 | -20.48 dBFS (ship -20.17) | -37.54 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9s / 10s (-10.0%) PASS | step=0.0302 (PASS), ends=0.086dB (PASS) | PASS |
| A08 | pack_beds | loop | row1 | -29.78 dBFS (ship -29.18) | -45.43 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9s / 9s (+0.0%) PASS | step=0.1471 (PASS), ends=0.121dB (PASS) | PASS |
| A09 | pack_beds | loop | unrec | -3.82 dBFS (ship -3.25) | -31.25 dBFS | pack=0 / ship=0 | 0.05s / 0.04s | 10s / 12s (-16.7%) FAIL | step=0.0196 (PASS), ends=0.286dB (PASS) | FAIL |
| A10 | pack_beds | loop | unrec | -5.73 dBFS (ship -4.77) | -35.07 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 14s (-32.1%) FAIL | step=0.0366 (PASS), ends=0.188dB (PASS) | FAIL |
| A11 | pack_beds | loop | unrec | -0.33 dBFS (ship 0) | -8.19 dBFS | pack=0 / ship=44 | 0.01s / 0.00s | 5s / 5s (+0.0%) PASS | step=1.4873 (FAIL), ends=0.35dB (PASS) | FAIL |
| A13 | pack_beds | loop | unrec | -8.69 dBFS (ship -8.26) | -38.84 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0714 (PASS), ends=0.139dB (PASS) | PASS |
| A14 | pack_beds | loop | unrec | -5.54 dBFS (ship -5.12) | -17.56 dBFS | pack=0 / ship=0 | 0.01s / 0.00s | 10s / 22s (-54.5%) FAIL | step=1.0263 (FAIL), ends=0.52dB (PASS) | FAIL |
| A15 | pack_beds | loop | unrec | -7.33 dBFS (ship -7.23) | -32.45 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.055 (PASS), ends=0.908dB (PASS) | PASS |
| A16 | pack_beds | loop | unrec | -2.28 dBFS (ship -1.65) | -18.46 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 5.5s / 6s (-8.3%) PASS | step=0.2051 (PASS), ends=0.357dB (PASS) | PASS |
| A17 | pack_beds | loop | unrec | -1.73 dBFS (ship -1.5) | -18.72 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 7.5s / 8s (-6.3%) PASS | step=0.0224 (PASS), ends=3.039dB (FAIL) | FAIL |
| A18 | pack_beds | loop | unrec | -1.06 dBFS (ship -0.62) | -12.94 dBFS | pack=0 / ship=0 | 0.01s / 0.00s | 10s / 16s (-37.5%) FAIL | step=2.8788 (FAIL), ends=0.998dB (PASS) | FAIL |
| A19 | pack_beds | loop | row1 | -29.4 dBFS (ship -28.91) | -45.67 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 10s / 10s (+0.0%) PASS | step=0.2872 (PASS), ends=0.317dB (PASS) | PASS |
| A20 | pack_beds | loop | unrec | -11.24 dBFS (ship -9.98) | -32.84 dBFS | pack=0 / ship=0 | 0.04s / 0.02s | 10s / 16s (-37.5%) FAIL | step=0.0283 (PASS), ends=0.054dB (PASS) | FAIL |
| A21 | pack_beds | loop | unrec | -13.28 dBFS (ship -15.32) | -30.92 dBFS | pack=0 / ship=0 | 0.02s / 0.01s | 10s / 12s (-16.7%) FAIL | step=0.0382 (PASS), ends=1.28dB (FAIL) | FAIL |
| A22 | pack_beds | loop | unrec | -15.58 dBFS (ship -15.39) | -27.25 dBFS | pack=0 / ship=0 | 0.00s / 0.00s | 9.5s / 28s (-66.1%) FAIL | step=0.2644 (PASS), ends=0.819dB (PASS) | FAIL |
| M01 | pack_mechanisms | shot | row1 | -8.45 dBFS (ship -7.38) | -30.68 dBFS | pack=0 / ship=0 | 0.00s / 0.25s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| M02 | pack_mechanisms | loop | unrec | -5.05 dBFS (ship -7.5) | -21.05 dBFS | pack=0 / ship=0 | 0.00s / 0.14s | 4s / 4s (+0.0%) PASS | step=0.0131 (PASS), ends=2.826dB (FAIL) | FAIL |
| M03 | pack_mechanisms | shot | unrec | -0.34 dBFS (ship 0) | -18.87 dBFS | pack=0 / ship=5 | 0.00s / 1.02s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| M04 | pack_mechanisms | shot | row1 | 1.27 dBFS (ship -1.5) | -21.48 dBFS | pack=4 / ship=0 | 0.13s / 0.94s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| M05 | pack_mechanisms | loop | row1 | 1.03 dBFS (ship -1.5) | -14.52 dBFS | pack=10 / ship=0 | 0.00s / 0.00s | 5.75s / 6s (-4.2%) PASS | step=0.1031 (PASS), ends=0.095dB (PASS) | FAIL |
| M06 | pack_mechanisms | shot | row1 | 1.2 dBFS (ship -1) | -15.59 dBFS | pack=7 / ship=0 | 0.00s / 0.40s | 2.48s / 2.5s (-0.8%) PASS | N/A | FAIL |
| M07 | pack_mechanisms | shot | unrec | -1.47 dBFS (ship -1.01) | -27.72 dBFS | pack=0 / ship=0 | 0.01s / 1.06s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| M08 | pack_mechanisms | shot | unrec | 0.94 dBFS (ship -1.51) | -21.4 dBFS | pack=2 / ship=0 | 0.00s / 0.33s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| M09 | pack_mechanisms | shot | row1 | 0.96 dBFS (ship -1.18) | -23.52 dBFS | pack=1 / ship=0 | 0.00s / 0.98s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| M10 | pack_mechanisms | shot | unrec | -0.82 dBFS (ship -3.4) | -34.89 dBFS | pack=0 / ship=0 | 0.43s / 0.45s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| M11 | pack_mechanisms | shot | unrec | -9.27 dBFS (ship -11.81) | -25.91 dBFS | pack=0 / ship=0 | 0.00s / 0.20s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M12 | pack_mechanisms | shot | unrec | -8.73 dBFS (ship -9.06) | -32.57 dBFS | pack=0 / ship=0 | 0.11s / 0.20s | 0.8s / 0.8s (+0.0%) PASS | N/A | PASS |
| M13 | pack_mechanisms | shot | unrec | 1.12 dBFS (ship -1.5) | -19.58 dBFS | pack=13 / ship=0 | 0.00s / 0.70s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| M14 | pack_mechanisms | shot | unrec | -0.46 dBFS (ship -2.91) | -13.25 dBFS | pack=0 / ship=0 | 0.00s / 0.48s | 5s / 5s (+0.0%) PASS | N/A | PASS |
| M15 | pack_mechanisms | shot | row1 | -19.68 dBFS (ship -21.88) | -39.46 dBFS | pack=0 / ship=0 | 0.09s / 0.16s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M16 | pack_mechanisms | loop | unrec | -2.27 dBFS (ship -2.37) | -20.41 dBFS | pack=0 / ship=0 | 0.00s / 0.43s | 5s / 5s (+0.0%) PASS | step=0.0069 (PASS), ends=8.81dB (FAIL) | FAIL |
| M17 | pack_mechanisms | shot | unrec | 0.92 dBFS (ship -1.54) | -14.74 dBFS | pack=5 / ship=0 | 0.00s / 0.73s | 2.48s / 2.5s (-0.8%) PASS | N/A | FAIL |
| M18 | pack_mechanisms | shot | row1 | -12.4 dBFS (ship -12.02) | -33.45 dBFS | pack=0 / ship=0 | 0.15s / 0.75s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| M19 | pack_mechanisms | shot | unrec | -1.6 dBFS (ship -0.97) | -23.29 dBFS | pack=0 / ship=0 | 0.00s / 0.48s | 1.2s / 1.2s (+0.0%) PASS | N/A | PASS |
| M20 | pack_mechanisms | shot | unrec | -10.61 dBFS (ship -9.98) | -42.78 dBFS | pack=0 / ship=0 | 0.12s / 0.27s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| M21 | pack_mechanisms | shot | unrec | -8.06 dBFS (ship -10.27) | -30.09 dBFS | pack=0 / ship=0 | 0.00s / 0.44s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| M22 | pack_mechanisms | shot | row1 | 1.02 dBFS (ship -1.5) | -24.8 dBFS | pack=3 / ship=0 | 0.42s / 0.75s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| M23 | pack_mechanisms | shot | unrec | 1 dBFS (ship -1.51) | -28.05 dBFS | pack=1 / ship=0 | 0.03s / 0.68s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M24 | pack_mechanisms | shot | row1 | -2.86 dBFS (ship -1.5) | -25.34 dBFS | pack=0 / ship=0 | 0.15s / 0.11s | 2.48s / 2.5s (-0.8%) PASS | N/A | PASS |
| M25 | pack_mechanisms | shot | unrec | -0.16 dBFS (ship 0) | -19.27 dBFS | pack=0 / ship=1 | 0.00s / 0.60s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| M26 | pack_mechanisms | shot | unrec | -0.6 dBFS (ship -2.98) | -23.69 dBFS | pack=0 / ship=0 | 0.00s / 0.86s | 4s / 4s (+0.0%) PASS | N/A | PASS |
| M27 | pack_mechanisms | shot | unrec | 1.04 dBFS (ship -1.51) | -22.82 dBFS | pack=1 / ship=0 | 0.01s / 0.41s | 4s / 4s (+0.0%) PASS | N/A | PASS |
| M28 | pack_mechanisms | shot | row1 | -19.09 dBFS (ship -20.7) | -35.27 dBFS | pack=0 / ship=0 | 0.05s / 0.14s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M29 | pack_mechanisms | shot | unrec | -1.04 dBFS (ship -3.78) | -20.21 dBFS | pack=0 / ship=0 | 0.00s / 0.14s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| M30 | pack_mechanisms | shot | unrec | -2.45 dBFS (ship -4.86) | -29.56 dBFS | pack=0 / ship=0 | 0.37s / 0.60s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M31 | pack_mechanisms | shot | unrec | -6.3 dBFS (ship -6.97) | -32.72 dBFS | pack=0 / ship=0 | 0.00s / 1.08s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| M32 | pack_mechanisms | shot | row1 | -4.06 dBFS (ship -6.54) | -19.06 dBFS | pack=0 / ship=0 | 0.14s / 0.34s | 2.48s / 2.5s (-0.8%) PASS | N/A | PASS |
| M33 | pack_mechanisms | shot | row1 | 0.97 dBFS (ship -1.5) | -23.74 dBFS | pack=19 / ship=0 | 0.16s / 0.73s | 3.48s / 3.5s (-0.6%) PASS | N/A | FAIL |
| M34 | pack_mechanisms | shot | unrec | -4.19 dBFS (ship -3.77) | -22.44 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| M35 | pack_mechanisms | shot | unrec | -1.19 dBFS (ship -3.58) | -18.9 dBFS | pack=0 / ship=0 | 0.00s / 0.34s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| M36 | pack_mechanisms | shot | unrec | 1.12 dBFS (ship -1.5) | -15.38 dBFS | pack=7 / ship=0 | 0.10s / 1.07s | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| C01 | pack_creatures_escape | shot | row1 | -8.45 dBFS (ship -7.35) | -28.09 dBFS | pack=0 / ship=0 | 0.11s / 0.18s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| C02 | pack_creatures_escape | shot | unrec | -6.95 dBFS (ship -7.45) | -28.18 dBFS | pack=0 / ship=0 | 0.00s / 0.21s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| C03 | pack_creatures_escape | shot | row1 | -11 dBFS (ship -11.82) | -37.57 dBFS | pack=0 / ship=0 | 0.28s / 0.39s | 2.48s / 2.5s (-0.8%) PASS | N/A | PASS |
| C04 | pack_creatures_escape | shot | row1 | -0.54 dBFS (ship -2.64) | -30.37 dBFS | pack=0 / ship=0 | 0.04s / 0.22s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| C05 | pack_creatures_escape | shot | row1 | 1.93 dBFS (ship -1.05) | -29.21 dBFS | pack=3 / ship=0 | 0.22s / 0.53s | 0.8s / 0.8s (+0.0%) PASS | N/A | FAIL |
| C06 | pack_creatures_escape | shot | unrec | -8.21 dBFS (ship -7.93) | -28.27 dBFS | pack=0 / ship=0 | 0.13s / 1.70s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| C07 | pack_creatures_escape | shot | row1 | -26.69 dBFS (ship -26.8) | -43.1 dBFS | pack=0 / ship=0 | 0.04s / 0.05s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| C08 | pack_creatures_escape | shot | unrec | 1.48 dBFS (ship -1.5) | -17.61 dBFS | pack=8 / ship=0 | 0.00s / 0.69s | 1.48s / 1.5s (-1.3%) PASS | N/A | FAIL |
| C09 | pack_creatures_escape | shot | row1 | 0.04 dBFS (ship -1.5) | -24.81 dBFS | pack=1 / ship=0 | 0.14s / 0.73s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| C10 | pack_creatures_escape | shot | row1 | -20.18 dBFS (ship -22.43) | -39.66 dBFS | pack=0 / ship=0 | 0.10s / 0.02s | 1s / 1s (+0.0%) PASS | N/A | PASS |
| C11 | pack_creatures_escape | shot | unrec | -0.33 dBFS (ship -1.5) | -24.04 dBFS | pack=0 / ship=0 | 0.00s / 0.32s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| C12 | pack_creatures_escape | shot | row1 | 0.77 dBFS (ship -1.5) | -17.19 dBFS | pack=4 / ship=0 | 0.03s / 0.78s | 3s / 3s (+0.0%) PASS | N/A | FAIL |
| C13 | pack_creatures_escape | shot | unrec | -9.3 dBFS (ship -9.56) | -39.9 dBFS | pack=0 / ship=0 | 0.00s / 0.96s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| E01 | pack_creatures_escape | shot | unrec | -2.03 dBFS (ship -1.49) | -14.25 dBFS | pack=0 / ship=0 | 0.00s / 0.23s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| E02 | pack_creatures_escape | shot | row1 | -0.14 dBFS (ship -1.5) | -28.7 dBFS | pack=0 / ship=0 | 0.18s / 1.21s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| E03 | pack_creatures_escape | shot | row1 | -20.84 dBFS (ship -19.73) | -42.06 dBFS | pack=0 / ship=0 | 0.16s / 0.08s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| E04 | pack_creatures_escape | shot | unrec | -3.45 dBFS (ship -2.7) | -40.29 dBFS | pack=0 / ship=0 | 0.00s / 0.71s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| E05 | pack_creatures_escape | shot | row1 | 0.72 dBFS (ship -1.5) | -31.22 dBFS | pack=4 / ship=0 | 0.26s / 1.51s | 2.48s / 2.5s (-0.8%) PASS | N/A | FAIL |
| E06 | pack_creatures_escape | shot | unrec | 0.74 dBFS (ship -1.54) | -25.12 dBFS | pack=14 / ship=0 | 0.21s / 1.34s | 4s / 4s (+0.0%) PASS | N/A | FAIL |
| E07 | pack_creatures_escape | shot | row1 | 0.69 dBFS (ship -1.5) | -24.43 dBFS | pack=2 / ship=0 | 0.60s / 1.40s | 3.48s / 3.5s (-0.6%) PASS | N/A | PASS |
| E08 | pack_creatures_escape | shot | unrec | -3.73 dBFS (ship -6.21) | -18.84 dBFS | pack=0 / ship=0 | 0.00s / 0.59s | 5s / 5s (+0.0%) PASS | N/A | PASS |
| E09 | pack_creatures_escape | shot | unrec | 0.16 dBFS (ship 0) | -20.71 dBFS | pack=1 / ship=1 | 0.03s / 2.23s | 4s / 4s (+0.0%) PASS | N/A | PASS |
| E10 | pack_creatures_escape | shot | row1 | 0.31 dBFS (ship -1.5) | -23.37 dBFS | pack=2 / ship=0 | 0.21s / 0.88s | 5s / 5s (+0.0%) PASS | N/A | PASS |
| E11 | pack_creatures_escape | shot | unrec | 1.32 dBFS (ship -1.5) | -23.27 dBFS | pack=11 / ship=0 | 0.03s / 1.11s | 2.48s / 2.5s (-0.8%) PASS | N/A | FAIL |
| E12 | pack_creatures_escape | shot | unrec | -7.6 dBFS (ship -7.25) | -35.21 dBFS | pack=0 / ship=0 | 0.01s / 0.32s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| E13 | pack_creatures_escape | shot | row1 | -8.15 dBFS (ship -10.75) | -34.85 dBFS | pack=0 / ship=0 | 0.49s / 0.95s | 8s / 8s (+0.0%) PASS | N/A | PASS |
| E14 | pack_creatures_escape | shot | unrec | -13.48 dBFS (ship -12.65) | -29.65 dBFS | pack=0 / ship=0 | 0.01s / 0.43s | 5s / 5s (+0.0%) PASS | N/A | PASS |
| E15 | pack_creatures_escape | shot | unrec | -1.4 dBFS (ship -1.02) | -36.55 dBFS | pack=0 / ship=0 | 0.18s / 1.35s | 3s / 3s (+0.0%) PASS | N/A | PASS |
| E16 | pack_creatures_escape | shot | unrec | -7.73 dBFS (ship -6.81) | -27.52 dBFS | pack=0 / ship=0 | 0.61s / 1.03s | 4s / 4s (+0.0%) PASS | N/A | PASS |
| L01 | pack_creatures_escape | shot | row1 | -30.52 dBFS (ship -27.96) | -47.94 dBFS | pack=0 / ship=0 | 0.16s / 0.12s | 3s / 3s (+0.0%) PASS | N/A | FAIL |
| L05 | pack_creatures_escape | shot | row1 | -9.06 dBFS (ship -10.41) | -42.68 dBFS | pack=0 / ship=0 | 0.16s / 0.47s | 1.48s / 1.5s (-1.3%) PASS | N/A | PASS |
| L06 | pack_creatures_escape | shot | row1 | -21.09 dBFS (ship -20.55) | -34.72 dBFS | pack=0 / ship=0 | 0.17s / 0.33s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| L08 | pack_creatures_escape | shot | row1 | -11.41 dBFS (ship -10.6) | -27.3 dBFS | pack=0 / ship=0 | 0.12s / 0.13s | 0.68s / 0.7s (-2.9%) PASS | N/A | PASS |
| L09 | pack_creatures_escape | shot | row1 | -0.12 dBFS (ship -1.5) | -31.04 dBFS | pack=0 / ship=0 | 0.15s / 1.68s | 2s / 2s (+0.0%) PASS | N/A | PASS |
| L10 | pack_creatures_escape | shot | row1 | -1.98 dBFS (ship -1.02) | -27.45 dBFS | pack=0 / ship=0 | 0.20s / 0.78s | 2s / 2s (+0.0%) PASS | N/A | PASS |
