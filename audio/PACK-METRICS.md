# Packed Cue Metrics — 147 Cues (`audio/packs.json`)

Generated under Order 495in (Dec 26, 2026) from `audio/packs.json`, `sound/cues.json`, `config/showcase.json`, and `audio/records/*.md`. No audio files were modified and no network or paid calls were made.

## Measurement Scope & Limits

- **Audio binaries absent in sandbox (`UNKNOWN`):** `audio/private/packs/*.mp3`, `audio/private/sfx/ship/*.wav`, and `public/audio/*.mp3` live in the separate private sound repo (`Desert-Tomb-Expedition-Sound`, git-ignored per `kit/12-SOUND.md §10`) and are not present in `/home/user/workspace/repo`. Order 495in forbids outside/network calls, so live waveform decoding (`ffprobe`/`ffmpeg`) could not be run on the MP3 pack slices here.
- **Length vs `sound/cues.json` (`MEASURED`):** Measured directly for all **147** packed cues (`audio/packs.json` `takes[0].durationS` vs `sound/cues.json` `seconds`, tolerance `+/-10%` from `config/showcase.json` `elevenlabs.checks.lengthToleranceFraction = 0.1`): **136 PASS, 11 FAIL**.
- **Peak, loudness (RMS), clipping (`maxClipRun`), and bed loop seam (`STATED` for 70 cues / `UNKNOWN` for 77 cues):** For the 70 Row 1 bought cues, values below are taken from their machine-check records in `audio/records/<id>.md` (measured on `sfx/source` / `sfx/ship` WAVs at generation time, not freshly re-decoded from the MP3 packs). For the 77 packed cues with no `audio/records/<id>.md` file (including 19 of 24 loop beds), peak, loudness, clipping, and loop seam are `UNKNOWN`.
- **Leading and trailing silence (`UNKNOWN` for all 147 cues):** Not recorded in `audio/records/*.md` and cannot be measured without the audio binaries.

## Failing Cues Summary (17 cues)

| Cue | Pack | Type | Failure reason(s) |
|---|---|---|---|
| F01 | pack_core | shot | delivered peak -31.28dBFS <= -30 dBFS floor; free-fix gain +25.28 dB exceeds +20 dB turn-up cap [STATED] |
| H18 | pack_core | shot | delivered peak -33.56dBFS <= -30 dBFS floor; free-fix gain +27.56 dB exceeds +20 dB turn-up cap [STATED] |
| H26 | pack_core | shot | delivered peak -30.27dBFS <= -30 dBFS floor; free-fix gain +24.27 dB exceeds +20 dB turn-up cap [STATED] |
| P25 | pack_core | shot | delivered peak -33.83dBFS <= -30 dBFS floor; free-fix gain +27.83 dB exceeds +20 dB turn-up cap [STATED] |
| A01 | pack_beds | loop | length 9.5s vs 30s (-68.33%, > +/-10%) [MEASURED] |
| A02 | pack_beds | loop | length 10s vs 12s (-16.67%, > +/-10%) [MEASURED] |
| A03 | pack_beds | loop | length 10s vs 24s (-58.33%, > +/-10%) [MEASURED] |
| A04 | pack_beds | loop | delivered peak -40.91dBFS <= -30 dBFS floor; free-fix gain +34.93 dB exceeds +20 dB turn-up cap [STATED] |
| A06 | pack_beds | loop | length 10s vs 28s (-64.29%, > +/-10%) [MEASURED] |
| A07 | pack_beds | loop | loop seam unresolved in record: Loop first/last second loudness differs by 1.193 dB (max 1 dB) [STATED] |
| A09 | pack_beds | loop | length 10s vs 12s (-16.67%, > +/-10%) [MEASURED] |
| A10 | pack_beds | loop | length 9.5s vs 14s (-32.14%, > +/-10%) [MEASURED] |
| A14 | pack_beds | loop | length 10s vs 22s (-54.55%, > +/-10%) [MEASURED] |
| A18 | pack_beds | loop | length 10s vs 16s (-37.50%, > +/-10%) [MEASURED] |
| A20 | pack_beds | loop | length 10s vs 16s (-37.50%, > +/-10%) [MEASURED] |
| A21 | pack_beds | loop | length 10s vs 12s (-16.67%, > +/-10%) [MEASURED] |
| A22 | pack_beds | loop | length 9.5s vs 28s (-66.07%, > +/-10%) [MEASURED] |

Notes on resolved raw failures (not counted above as failing ship state, `STATED` from `audio/records/`): `M05` failed raw loop ends-diff (`1.628 dB > 1.0 dB`) and passed after local 0.25 s overlap-add splice (`endsDiff=0.171 dB`, `loopJoinStepRatio=0.1465`, peak `-1.5 dBFS`). `A04` also passed its loop splice (`endsDiff=0.102 dB`, `loopJoinStepRatio=0.425`) but remains listed above because its `+34.93 dB` gain exceeds `maxTurnUpDb = 20 dB`.

## All 147 Packed Cues

| Cue | Pack | Type | Source | Peak dBFS (ship / raw) | Loudness RMS (ship / raw) | Clipping | Lead / Trail Silence | Length vs cues.json (+/-10%) | Loop Seam (beds) | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| F01 | pack_core | shot | record | -6dBFS (raw -31.28dBFS) | -24.67dBFS (raw -49.95dBFS) | maxClipRun=0 | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | FAIL |
| F02 | pack_core | shot | record | -4.57dBFS | -28.41dBFS | maxClipRun=0 | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| F03 | pack_core | shot | record | -6.55dBFS | -25.77dBFS | maxClipRun=0 | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| F04 | pack_core | shot | record | -13.68dBFS | -38.35dBFS | maxClipRun=0 | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| F05 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | UNKNOWN (no binary) |
| F06 | pack_core | shot | record | -12.45dBFS | -36.34dBFS | maxClipRun=0 | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| F07 | pack_core | shot | record | -9.78dBFS | -31.4dBFS | maxClipRun=0 | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| F09 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | UNKNOWN (no binary) |
| F10 | pack_core | shot | record | -13.88dBFS | -39.56dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H01 | pack_core | shot | record | -1.21dBFS | -20.57dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H02 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | UNKNOWN (no binary) |
| H03 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | UNKNOWN (no binary) |
| H04 | pack_core | shot | record | -1.54dBFS | -20.74dBFS | maxClipRun=0 | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H05 | pack_core | shot | record | -7.26dBFS | -33.69dBFS | maxClipRun=0 | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H06 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| H07 | pack_core | shot | record | -1.21dBFS | -24.6dBFS | maxClipRun=0 | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H08 | pack_core | shot | record | -9.12dBFS | -34.43dBFS | maxClipRun=0 | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H09 | pack_core | shot | record | -1.02dBFS | -24.48dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H10 | pack_core | shot | record | -1.5dBFS (raw -0.51dBFS) | -26.85dBFS (raw -25.85dBFS) | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H11 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| H12 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| H13 | pack_core | shot | record | -5.94dBFS | -28.03dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H14 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | UNKNOWN (no binary) |
| H15 | pack_core | shot | record | -1.05dBFS | -31.88dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H16 | pack_core | shot | record | -1.18dBFS | -17.37dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H17 | pack_core | shot | record | -21.97dBFS | -39.54dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H18 | pack_core | shot | record | -6dBFS (raw -33.56dBFS) | -23.17dBFS (raw -50.73dBFS) | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | FAIL |
| H19 | pack_core | shot | record | -1.08dBFS | -24.63dBFS | maxClipRun=0 | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| H20 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| H21 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| H22 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| H23 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.48s / 0.5s (-4.0%) PASS | N/A | UNKNOWN (no binary) |
| H24 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| H26 | pack_core | shot | record | -6dBFS (raw -30.27dBFS) | -23.76dBFS (raw -48.03dBFS) | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | FAIL |
| P01 | pack_core | shot | record | -14.72dBFS | -43.04dBFS | maxClipRun=0 | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P02 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| P04 | pack_core | shot | record | -19.95dBFS | -41.73dBFS | maxClipRun=0 | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P07 | pack_core | shot | record | -16.49dBFS | -35.43dBFS | maxClipRun=0 | UNKNOWN | 0.6s / 0.6s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P09 | pack_core | shot | record | -1.05dBFS | -32.5dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P10 | pack_core | shot | record | -10.79dBFS | -38.43dBFS | maxClipRun=0 | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P11 | pack_core | shot | record | -2.91dBFS | -32.07dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P12 | pack_core | shot | record | -3.03dBFS | -32.42dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P16 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| P17 | pack_core | shot | record | -15.88dBFS | -37.21dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P18 | pack_core | shot | record | -1.5dBFS (raw -1dBFS) | -34.91dBFS (raw -34.41dBFS) | maxClipRun=0 | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| P19 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | UNKNOWN (no binary) |
| P24 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| P25 | pack_core | shot | record | -6dBFS (raw -33.83dBFS) | -26.49dBFS (raw -54.32dBFS) | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | FAIL |
| P26 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| P27 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| P29 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | UNKNOWN (no binary) |
| U03 | pack_core | shot | record | -8.83dBFS | -30.9dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| U04 | pack_core | shot | record | -19.91dBFS | -34.15dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| U05 | pack_core | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| U06 | pack_core | shot | record | -24.9dBFS | -43.68dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| A01 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 9.5s / 30s (-68.3%) FAIL | UNKNOWN | FAIL (length) |
| A02 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 12s (-16.7%) FAIL | UNKNOWN | FAIL (length) |
| A03 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 24s (-58.3%) FAIL | UNKNOWN | FAIL (length) |
| A04 | pack_beds | loop | record | -6dBFS (raw -40.91dBFS) | -21.3dBFS (raw -56.28dBFS) | maxClipRun=0 | UNKNOWN | 13.75s / 14s (-1.8%) PASS | stepRatio=0.425, endsDiff=0.102dB (spliced) | FAIL |
| A05 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 7.5s / 8s (-6.3%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A06 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 28s (-64.3%) FAIL | UNKNOWN | FAIL (length) |
| A07 | pack_beds | loop | record | -20.17dBFS | -37.15dBFS | maxClipRun=0 | UNKNOWN | 9s / 10s (-10.0%) PASS | FAIL (Loop first/last second loudness differs by 1.193 dB (max 1 dB)) | FAIL |
| A08 | pack_beds | loop | record | -29.18dBFS | -45dBFS | maxClipRun=0 | UNKNOWN | 9s / 9s (+0.0%) PASS | PASS (record ok=true; ratio unlogged) | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| A09 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 12s (-16.7%) FAIL | UNKNOWN | FAIL (length) |
| A10 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 9.5s / 14s (-32.1%) FAIL | UNKNOWN | FAIL (length) |
| A11 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5s / 5s (+0.0%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A13 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 7.5s / 8s (-6.3%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A14 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 22s (-54.5%) FAIL | UNKNOWN | FAIL (length) |
| A15 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 7.5s / 8s (-6.3%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A16 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5.5s / 6s (-8.3%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A17 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 7.5s / 8s (-6.3%) PASS | UNKNOWN | UNKNOWN (no binary) |
| A18 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 16s (-37.5%) FAIL | UNKNOWN | FAIL (length) |
| A19 | pack_beds | loop | record | -28.91dBFS | -45.55dBFS | maxClipRun=0 | UNKNOWN | 10s / 10s (+0.0%) PASS | PASS (record ok=true; ratio unlogged) | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| A20 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 16s (-37.5%) FAIL | UNKNOWN | FAIL (length) |
| A21 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 10s / 12s (-16.7%) FAIL | UNKNOWN | FAIL (length) |
| A22 | pack_beds | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 9.5s / 28s (-66.1%) FAIL | UNKNOWN | FAIL (length) |
| M01 | pack_mechanisms | shot | record | -7.38dBFS | -32.44dBFS | maxClipRun=0 | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M02 | pack_mechanisms | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | UNKNOWN | UNKNOWN (no binary) |
| M03 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M04 | pack_mechanisms | shot | record | -1.5dBFS (raw -0.93dBFS) | -23.99dBFS (raw -23.42dBFS) | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M05 | pack_mechanisms | loop | record | -1.5dBFS (raw -0.68dBFS) | -16.84dBFS (raw -16.04dBFS) | maxClipRun=0 | UNKNOWN | 5.75s / 6s (-4.2%) PASS | stepRatio=0.1465, endsDiff=0.171dB (spliced) | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M06 | pack_mechanisms | shot | record | -1dBFS | -18.15dBFS | maxClipRun=0 | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M07 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M08 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M09 | pack_mechanisms | shot | record | -1.18dBFS | -26.01dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M10 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M11 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M12 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M13 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M14 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5s / 5s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M15 | pack_mechanisms | shot | record | -21.88dBFS | -41.96dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M16 | pack_mechanisms | loop | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5s / 5s (+0.0%) PASS | UNKNOWN | UNKNOWN (no binary) |
| M17 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | UNKNOWN (no binary) |
| M18 | pack_mechanisms | shot | record | -12.02dBFS | -34.61dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M19 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.2s / 1.2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M20 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M21 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M22 | pack_mechanisms | shot | record | -1.5dBFS (raw -0.59dBFS) | -27.33dBFS (raw -26.42dBFS) | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M23 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M24 | pack_mechanisms | shot | record | -1.5dBFS (raw -0.25dBFS) | -24.87dBFS (raw -23.62dBFS) | maxClipRun=0 | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M25 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M26 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M27 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M28 | pack_mechanisms | shot | record | -20.7dBFS | -37.49dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M29 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M30 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M31 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| M32 | pack_mechanisms | shot | record | -6.54dBFS | -21.61dBFS | maxClipRun=0 | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M33 | pack_mechanisms | shot | record | -1.5dBFS (raw -0.84dBFS) | -25.45dBFS (raw -24.79dBFS) | maxClipRun=0 | UNKNOWN | 3.48s / 3.5s (-0.6%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| M34 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M35 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| M36 | pack_mechanisms | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| C01 | pack_creatures_escape | shot | record | -7.35dBFS | -27.86dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C02 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| C03 | pack_creatures_escape | shot | record | -11.82dBFS | -39.57dBFS | maxClipRun=0 | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C04 | pack_creatures_escape | shot | record | -2.64dBFS | -32.88dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C05 | pack_creatures_escape | shot | record | -1.05dBFS | -31.73dBFS | maxClipRun=0 | UNKNOWN | 0.8s / 0.8s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C06 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| C07 | pack_creatures_escape | shot | record | -26.8dBFS | -42.83dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C08 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| C09 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.17dBFS) | -25.51dBFS (raw -24.18dBFS) | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C10 | pack_creatures_escape | shot | record | -22.43dBFS | -42.14dBFS | maxClipRun=0 | UNKNOWN | 1s / 1s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C11 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| C12 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.93dBFS) | -19.73dBFS (raw -19.16dBFS) | maxClipRun=0 | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| C13 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| E01 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E02 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.99dBFS) | -29.63dBFS (raw -29.12dBFS) | maxClipRun=0 | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E03 | pack_creatures_escape | shot | record | -19.73dBFS | -41.82dBFS | maxClipRun=0 | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E04 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E05 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.58dBFS) | -30.86dBFS (raw -29.94dBFS) | maxClipRun=0 | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E06 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E07 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.96dBFS) | -26.98dBFS (raw -26.44dBFS) | maxClipRun=0 | UNKNOWN | 3.48s / 3.5s (-0.6%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E08 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5s / 5s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E09 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E10 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.85dBFS) | -25.5dBFS (raw -24.85dBFS) | maxClipRun=0 | UNKNOWN | 5s / 5s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E11 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 2.48s / 2.5s (-0.8%) PASS | N/A | UNKNOWN (no binary) |
| E12 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | UNKNOWN (no binary) |
| E13 | pack_creatures_escape | shot | record | -10.75dBFS | -37.29dBFS | maxClipRun=0 | UNKNOWN | 8s / 8s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| E14 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 5s / 5s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E15 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| E16 | pack_creatures_escape | shot | none | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | 4s / 4s (+0.0%) PASS | N/A | UNKNOWN (no binary) |
| L01 | pack_creatures_escape | shot | record | -27.96dBFS | -46.66dBFS | maxClipRun=0 | UNKNOWN | 3s / 3s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| L05 | pack_creatures_escape | shot | record | -10.41dBFS | -44.46dBFS | maxClipRun=0 | UNKNOWN | 1.48s / 1.5s (-1.3%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| L06 | pack_creatures_escape | shot | record | -20.55dBFS | -36.47dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| L08 | pack_creatures_escape | shot | record | -10.6dBFS | -27.98dBFS | maxClipRun=0 | UNKNOWN | 0.68s / 0.7s (-2.9%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| L09 | pack_creatures_escape | shot | record | -1.5dBFS (raw -0.95dBFS) | -33.13dBFS (raw -32.58dBFS) | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
| L10 | pack_creatures_escape | shot | record | -1.02dBFS | -28.77dBFS | maxClipRun=0 | UNKNOWN | 2s / 2s (+0.0%) PASS | N/A | PARTIAL (rec PASS; silences/pack UNKNOWN) |
