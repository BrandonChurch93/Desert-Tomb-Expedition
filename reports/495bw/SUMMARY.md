# Order 495bw — Film First-Draw CPU Compare (Measure Only)

- **Heads compared**:
  - **BEFORE**: `0af05b5f3f0e0954d82a4c1c061efd099803e090` (`join/candidate-132-batch`)
  - **AFTER**: `5018f17cc0b73adb62417f188cb7a1b094998628` (`candidate/film-piece-start-495bo-p2`)
- **Settings**: tier `film` (16 samples/frame), `320x180`, `5` fps, CPU software drawing (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)`).
- **Hardware caveat**: All figures below are MEASURED on CPU software drawing (SwiftShader). They are NOT a cloud Tesla T4 (UNKNOWN) and NOT a real Quest 3 (UNKNOWN).
- **Judge**: `node tools/film-run.mjs --judge A B` run from `5018f17cc0b73adb62417f188cb7a1b094998628` (join rule 538ym: allowed 0 differing pixels at 320x180, max channel diff 8/255).
- **Page 2 warm-draw recorders**:
  - AFTER Page 2: Gallery Hall's `tools/_bo_diag_record.mjs` from `origin/scratch/bo-diag-record-495bw @ 0ff5682387b9038b75b832214149af9ac13226e5` (sha256 `2ddbdfa4a86cf05dd0edf3c354443aebc8815f5e1cdafa533436d1c8ccd0078c`) with `BJ_WARM=15046` and `--kings-schedule tools/film-kings-schedule.json`.
  - BEFORE Page 2: untracked copy of `0af05b5f`'s `tools/record-walk.mjs` (`tools/_before_p2_record.mjs`, sha256 `ed12055d77d496f26a6df3fa83b68ec91e2bb9d6652c025e36d48e8456f5ccb1`) adding one unrecorded `call('draw')` at tick `15046` during `stepTo` (`BJ_WARM=15046`), no `--kings-schedule`.

## Verdict

- **BEFORE (`0af05b5f`) DIFFERS between pages**: at both walker's eye and S08, every pair (`p1 vs p2`, `p1 vs p3`, `p2 vs p3`) fails join rule 538ym (up to 10,437 differing pixels / max diff 105 at walker's eye and 12,463 differing pixels / max diff 108 at S08; even `p1 vs p3` differs by 120–129 px at walker's eye and 4 px at S08 tick 16,821).
- **AFTER (`5018f17c`) AGREES bit-for-bit across all three pages**: `p1 vs p2`, `p1 vs p3`, and `p2 vs p3` at both walker's eye and S08 all pass with `0` differing pixels, `0/255` max channel diff, and identical PNG bytes (`2/2 same bytes`, `2/2 pass`) at both tick 16,821 and tick 16,833.

## Judge Output & Per-Tick Differences (MEASURED)

| Head | Eye | Pair | Tick 16,821 diff px (max / 255, pass) | Tick 16,833 diff px (max / 255, pass) | `film-run --judge` pass line |
|---|---|---|---|---|---|
| BEFORE `0af05b5f` | walker | p1 vs p2 | 9,612 (99, FAIL) | 10,437 (105, FAIL) | `2 shared ticks; 0 with the same bytes; 0 pass; worst frame tick 16833: 10437 pixels differ (allowed 0 at 320x180), largest difference 105 of 255 (allowed 8)` |
| BEFORE `0af05b5f` | walker | p1 vs p3 | 120 (9, FAIL) | 129 (7, FAIL) | `2 shared ticks; 0 with the same bytes; 0 pass; worst frame tick 16833: 129 pixels differ (allowed 0 at 320x180), largest difference 7 of 255 (allowed 8)` |
| BEFORE `0af05b5f` | walker | p2 vs p3 | 9,587 (99, FAIL) | 10,414 (105, FAIL) | `2 shared ticks; 0 with the same bytes; 0 pass; worst frame tick 16833: 10414 pixels differ (allowed 0 at 320x180), largest difference 105 of 255 (allowed 8)` |
| BEFORE `0af05b5f` | S08 | p1 vs p2 | 12,463 (77, FAIL) | 7,058 (108, FAIL) | `2 shared ticks; 0 with the same bytes; 0 pass; worst frame tick 16821: 12463 pixels differ (allowed 0 at 320x180), largest difference 77 of 255 (allowed 8)` |
| BEFORE `0af05b5f` | S08 | p1 vs p3 | 4 (1, FAIL) | 0 (0, PASS, same bytes) | `2 shared ticks; 1 with the same bytes; 1 pass; worst frame tick 16821: 4 pixels differ (allowed 0 at 320x180), largest difference 1 of 255 (allowed 8)` |
| BEFORE `0af05b5f` | S08 | p2 vs p3 | 12,463 (77, FAIL) | 7,058 (108, FAIL) | `2 shared ticks; 0 with the same bytes; 0 pass; worst frame tick 16821: 12463 pixels differ (allowed 0 at 320x180), largest difference 77 of 255 (allowed 8)` |
| AFTER `5018f17c` | walker | p1 vs p2 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |
| AFTER `5018f17c` | walker | p1 vs p3 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |
| AFTER `5018f17c` | walker | p2 vs p3 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |
| AFTER `5018f17c` | S08 | p1 vs p2 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |
| AFTER `5018f17c` | S08 | p1 vs p3 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |
| AFTER `5018f17c` | S08 | p2 vs p3 | 0 (0, PASS, same bytes) | 0 (0, PASS, same bytes) | `2 shared ticks; 2 with the same bytes; 2 pass; worst frame tick 16821: 0 pixels differ (allowed 0 at 320x180), largest difference 0 of 255 (allowed 8)` |

## Seconds / Frame and Page Errors (MEASURED, CPU SwiftShader)

| Page | Frames | Mean s/frame | Median s/frame | First frame s | Min–Max s/frame | Wall s | Page errors |
|---|---|---|---|---|---|---|---|
| `before_p1_walker` | 2/2 | 24.567 | 45.041 | 45.041 | 4.093–45.041 | 60.325 | 0 |
| `before_p2_walker` | 2/2 | 6.451 | 9.026 | 9.026 | 3.876–9.026 | 41.563 | 0 |
| `before_p3_walker` | 42/42 | 4.015 | 3.637 | 35.920 | 1.722–35.920 | 179.018 | 0 |
| `before_p1_S08` | 2/2 | 22.560 | 41.024 | 41.024 | 4.096–41.024 | 56.755 | 0 |
| `before_p2_S08` | 2/2 | 7.227 | 10.109 | 10.109 | 4.345–10.109 | 43.255 | 0 |
| `before_p3_S08` | 42/42 | 3.899 | 3.619 | 36.123 | 1.737–36.123 | 173.487 | 0 |
| `after_p1_walker` | 2/2 | 37.789 | 47.633 | 47.633 | 27.944–47.633 | 99.872 | 0 |
| `after_p2_walker` | 2/2 | 30.486 | 33.718 | 33.718 | 27.253–33.718 | 104.594 | 0 |
| `after_p3_walker` | 42/42 | 22.993 | 22.843 | 38.237 | 18.638–38.237 | 989.939 | 0 |
| `after_p1_S08` | 2/2 | 38.744 | 44.989 | 44.989 | 32.499–44.989 | 101.757 | 0 |
| `after_p2_S08` | 2/2 | 31.073 | 32.136 | 32.136 | 30.011–32.136 | 104.918 | 0 |
| `after_p3_S08` | 42/42 | 22.870 | 22.597 | 37.254 | 18.536–37.254 | 983.383 | 0 |

## Free Disk Before First Run and After Last Run (MEASURED)

- **Before first run** (3:03 PM MST, Thu Dec 24, 2026): `/` free **5,010 MB**, `/dev/shm` free **1,584 MB** (`MemAvailable` 4,835 MB).
- **After last run** (3:58:21 PM MST, Thu Dec 24, 2026): `/` free **4,932 MB**, `/dev/shm` free **1,584 MB** (`MemAvailable` 4,814 MB).
