# Bake timing test: tables

Made by `pipeline/blender/test/report.py` from the measurements. 1 MB = 1,000,000 bytes.

## The hall (MEASURED)

- Size 8.8 x 34.3 x 6.5 m, 49367 faces, surface 1867.7 m2 (without the kings 1663.1 m2).
- By kind, m2: floor 301.8, wall 575.8, ceiling 391.0, pillar 291.1, plinth 93.4, prop 9.9, statue 204.6
- One lightmap sheet uses 46.7% of its points.

| Sheet | Points per metre | Millimetres a point | Points on surfaces |
| --- | --- | --- | --- |
| 1024 | 16.2 | 61.8 | 489,631 |
| 2048 | 32.4 | 30.9 | 1,958,522 |
| 4096 | 64.8 | 15.4 | 7,834,089 |

## Step 3: one fire, seconds and bytes (MEASURED)

| Sheet | Samples | Threads | Bake s | Denoiser s | Memory MB (bake / with denoiser) | us per point-sample |
| --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | 4 | 7.9 | 0.7 | 519 / 1049 | 1.003 |
| 1024 | 64 | 4 | 29.6 | 0.7 | 521 / 1045 | 0.944 |
| 1024 | 256 | 4 | 117.1 | 0.7 | 524 / 1041 | 0.935 |
| 2048 | 16 | 4 | 30.3 | 2.9 | 1144 / 2977 | 0.967 |

Bytes of the stored sheet, MB (raw bake / after the denoiser):

| Sheet | Samples | float32 EXR ZIP | half EXR ZIP | half EXR PIZ | half EXR DWAA 45 | PNG RGBM 8-bit | PNG sqrt 16-bit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | 7.61 / 10.56 | 3.27 / 3.29 | 3.63 / 3.51 | 1.39 / 0.74 | 1.82 / 2.30 | 2.14 / 1.64 |
| 1024 | 64 | 7.67 / 10.56 | 3.20 / 3.27 | 3.56 / 3.50 | 1.33 / 0.74 | 1.77 / 2.26 | 2.02 / 1.62 |
| 1024 | 256 | 7.70 / 10.58 | 3.13 / 3.26 | 3.50 / 3.49 | 1.29 / 0.74 | 1.70 / 2.25 | 1.91 / 1.61 |
| 2048 | 16 | 29.25 / 37.49 | 11.94 / 10.85 | 12.71 / 11.23 | 4.59 / 2.00 | 6.95 / 7.15 | 7.90 / 5.33 |

Worst error against the float sheet, as a share of the value (denoised sheet):

| Sheet | Samples | PNG RGBM 8-bit, down to peak/1e7 | PNG sqrt 16-bit, down to peak/65025 | PNG sqrt 16-bit, down to peak/1e7 | DWAA 45, down to peak/1000 | DWAA 45, down to peak/65025 |
| --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | 0.40% | 0.39% | 4.7% | 3.4% | 30% |
| 1024 | 64 | 0.40% | 0.39% | 4.7% | 3.6% | 29% |
| 1024 | 256 | 0.41% | 0.39% | 4.7% | 2.7% | 36% |
| 2048 | 16 | 0.41% | 0.39% | 4.7% | 4.8% | 44% |

## Step 5: the world (CALCULATED)

| Area | Fires | Raw surface of fixed solids m2 | Relative to gallery | Stored sheets | Gallery-sheet equivalents |
| --- | --- | --- | --- | --- | --- |
| camp (1) | 1 | 22582 | 7.443 | 4 | 29.77 |
| front (2) | 0 | 3971 | 1.309 | 3 | 3.93 |
| ramp (3) | 4 | 1336 | 0.440 | 6 | 2.64 |
| pillars (4) | 2 | 2914 | 0.961 | 4 | 3.84 |
| treasury (4a) | 0 | 262 | 0.086 | 0 | 0.00 |
| bridge (5) | 4 | 2154 | 0.710 | 4 | 2.84 |
| keyroom (6) | 2 | 309 | 0.102 | 2 | 0.20 |
| gallery (7) | 16 | 3034 | 1.000 | 16 | 16.00 |
| burial (8) | 3 | 600 | 0.198 | 3 | 0.59 |
| escape (9) | 0 | 38 | 0.013 | 1 | 0.01 |
| total | 32 | | | 43 | 59.83 |

budgets.site (STATED): totalMb 400, largestFileMb 10, firstLoadMb 25

Gallery-sheet equivalents: inside the tomb 26.12, outside 33.71, world 59.83. Fires listed 33, stored 32 (one listed is the walker's own torch).

| Density | Bake hours, world / inside only (64 samples) | Format | MB a gallery sheet | World MB | Inside the tomb MB | Share of totalMb, world | Pieces to stay under largestFileMb | Camp first load MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 16 points/m (1024 sheet) | 0.50 / 0.22 | half-float EXR, ZIP (lossless) | 3.27 | 196 | 85 | 49% | 1 | 97.3 |
| 16 points/m (1024 sheet) | 0.50 / 0.22 | half-float EXR, DWAA 45 | 0.74 | 44 | 19 | 11% | 1 | 22.0 |
| 16 points/m (1024 sheet) | 0.50 / 0.22 | 8-bit RGBA PNG, RGBM power 4 | 2.26 | 135 | 59 | 34% | 1 | 67.3 |
| 16 points/m (1024 sheet) | 0.50 / 0.22 | 16-bit RGB PNG, square root | 1.62 | 97 | 42 | 24% | 1 | 48.2 |
| 32 points/m (2048 sheet) | 2.06 / 0.90 | half-float EXR, ZIP (lossless) | 10.85 | 649 | 283 | 162% | 2 | 322.9 |
| 32 points/m (2048 sheet) | 2.06 / 0.90 | half-float EXR, DWAA 45 | 2.00 | 120 | 52 | 30% | 1 | 59.7 |
| 32 points/m (2048 sheet) | 2.06 / 0.90 | 8-bit RGBA PNG, RGBM power 4 | 7.15 | 428 | 187 | 107% | 1 | 212.9 |
| 32 points/m (2048 sheet) | 2.06 / 0.90 | 16-bit RGB PNG, square root | 5.33 | 319 | 139 | 80% | 1 | 158.5 |
