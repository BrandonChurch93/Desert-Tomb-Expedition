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
| 2048 | 64 | 4 | 120.1 | 2.7 | 1147 / 2983 | 0.959 |
| 4096 | 16 | 4 | 128.7 | 10.4 | 3748 / 4378 | 1.027 |
| 4096 | 64 | 4 | 478.6 | 10.3 | 3758 / 4376 | 0.955 |

Bytes of the stored sheet, MB (raw bake / after the denoiser):

| Sheet | Samples | float32 EXR ZIP | half EXR ZIP | half EXR PIZ | half EXR DWAA 45 | PNG RGBM 8-bit | PNG sqrt 16-bit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | 7.61 / 10.56 | 3.27 / 3.29 | 3.63 / 3.51 | 1.39 / 0.74 | 1.82 / 2.30 | 2.14 / 1.64 |
| 1024 | 64 | 7.67 / 10.56 | 3.20 / 3.27 | 3.56 / 3.50 | 1.33 / 0.74 | 1.77 / 2.26 | 2.02 / 1.62 |
| 1024 | 256 | 7.70 / 10.58 | 3.13 / 3.26 | 3.50 / 3.49 | 1.29 / 0.74 | 1.70 / 2.25 | 1.91 / 1.61 |
| 2048 | 16 | 29.25 / 37.49 | 11.94 / 10.85 | 12.71 / 11.23 | 4.59 / 2.00 | 6.95 / 7.15 | 7.90 / 5.33 |
| 2048 | 64 | 29.43 / 37.52 | 11.59 / 10.75 | 12.35 / 11.13 | 4.33 / 1.99 | 6.67 / 6.96 | 7.31 / 5.21 |
| 4096 | 16 | 113.05 / 135.02 | 43.65 / 36.15 | 45.53 / 36.11 | 15.43 / 5.52 | 25.95 / 21.72 | 28.90 / 15.75 |
| 4096 | 64 | 113.56 / 134.83 | 42.11 / 35.56 | 43.95 / 35.47 | 14.40 / 5.39 | 24.68 / 20.86 | 26.92 / 15.26 |

Worst error against the float sheet, as a share of the value (denoised sheet):

| Sheet | Samples | PNG RGBM 8-bit, down to peak/1e7 | PNG sqrt 16-bit, down to peak/65025 | PNG sqrt 16-bit, down to peak/1e7 | DWAA 45, down to peak/1000 | DWAA 45, down to peak/65025 |
| --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | 0.40% | 0.39% | 4.7% | 3.4% | 30% |
| 1024 | 64 | 0.40% | 0.39% | 4.7% | 3.6% | 29% |
| 1024 | 256 | 0.41% | 0.39% | 4.7% | 2.7% | 36% |
| 2048 | 16 | 0.41% | 0.39% | 4.7% | 4.8% | 44% |
| 2048 | 64 | 0.41% | 0.39% | 4.7% | 4.4% | 42% |
| 4096 | 16 | 0.41% | 0.39% | 4.7% | 4.5% | 39% |
| 4096 | 64 | 0.41% | 0.39% | 4.7% | 4.6% | 43% |

## Step 5: the world (CALCULATED)

| Area | Stored fires | Surface inside bounds m2 | Relative to gallery | Raw surface m2 | Raw relative to gallery | Stored sheets | Gallery-sheet equivalents (inside bounds / raw) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| camp (1) | 1 | 397 | 0.254 | 22582 | 7.443 | 4 | 1.01 / 29.77 |
| front (2) | 0 | 867 | 0.554 | 3971 | 1.309 | 3 | 1.66 / 3.93 |
| ramp (3) | 4 | 780 | 0.499 | 1336 | 0.440 | 6 | 2.99 / 2.64 |
| pillars (4) | 2 | 1598 | 1.021 | 2914 | 0.961 | 4 | 4.09 / 3.84 |
| treasury (4a) | 0 | 125 | 0.080 | 262 | 0.086 | 0 | 0.00 / 0.00 |
| bridge (5) | 4 | 973 | 0.622 | 2154 | 0.710 | 4 | 2.49 / 2.84 |
| keyroom (6) | 2 | 63 | 0.040 | 309 | 0.102 | 2 | 0.08 / 0.20 |
| gallery (7) | 16 | 1564 | 1.000 | 3034 | 1.000 | 16 | 16.00 / 16.00 |
| burial (8) | 3 | 197 | 0.126 | 600 | 0.198 | 3 | 0.38 / 0.59 |
| escape (9) | 0 | 35 | 0.023 | 38 | 0.013 | 1 | 0.02 / 0.01 |
| total | 32 | | | | | 43 | 28.72 / 59.83 |

budgets.site (STATED): totalMb 400, largestFileMb 10, firstLoadMb 25

Gallery-sheet equivalents: inside the tomb 26.02, outside 2.70, world 28.72. Fires listed 33, stored 32 (one listed is the walker's own torch).

| Density | Bake hours, world / inside only (64 samples) | Format | MB a gallery sheet | World MB | World MB, raw-surface upper figure | Inside the tomb MB | Share of totalMb, world | Pieces to stay under largestFileMb | Camp first load MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 16 points/m (1024 sheet) | 0.24 / 0.22 | half-float EXR, ZIP (lossless) | 3.27 | 94 | 196 | 85 | 23% | 1 | 3.3 |
| 16 points/m (1024 sheet) | 0.24 / 0.22 | half-float EXR, DWAA 45 | 0.74 | 21 | 44 | 19 | 5% | 1 | 0.7 |
| 16 points/m (1024 sheet) | 0.24 / 0.22 | 8-bit RGBA PNG, RGBM power 4 | 2.26 | 65 | 135 | 59 | 16% | 1 | 2.3 |
| 16 points/m (1024 sheet) | 0.24 / 0.22 | 16-bit RGB PNG, square root | 1.62 | 47 | 97 | 42 | 12% | 1 | 1.6 |
| 32 points/m (2048 sheet) | 0.98 / 0.89 | half-float EXR, ZIP (lossless) | 10.75 | 309 | 643 | 280 | 77% | 2 | 10.9 |
| 32 points/m (2048 sheet) | 0.98 / 0.89 | half-float EXR, DWAA 45 | 1.99 | 57 | 119 | 52 | 14% | 1 | 2.0 |
| 32 points/m (2048 sheet) | 0.98 / 0.89 | 8-bit RGBA PNG, RGBM power 4 | 6.96 | 200 | 416 | 181 | 50% | 1 | 7.1 |
| 32 points/m (2048 sheet) | 0.98 / 0.89 | 16-bit RGB PNG, square root | 5.21 | 150 | 312 | 136 | 37% | 1 | 5.3 |
| 65 points/m (4096 sheet) | 3.90 / 3.53 | half-float EXR, ZIP (lossless) | 35.56 | 1022 | 2128 | 925 | 255% | 4 | 36.1 |
| 65 points/m (4096 sheet) | 3.90 / 3.53 | half-float EXR, DWAA 45 | 5.39 | 155 | 323 | 140 | 39% | 1 | 5.5 |
| 65 points/m (4096 sheet) | 3.90 / 3.53 | 8-bit RGBA PNG, RGBM power 4 | 20.86 | 599 | 1248 | 543 | 150% | 3 | 21.2 |
| 65 points/m (4096 sheet) | 3.90 / 3.53 | 16-bit RGB PNG, square root | 15.26 | 438 | 913 | 397 | 110% | 2 | 15.5 |

## How close a cheap bake is to a dear one (MEASURED)

Error = |sheet - reference| / reference over points inside islands that the reference lights above white/1000. The reference is the sheet of the same size with the most samples, denoised.

| Sheet | Samples | Form | Seconds | Mean error | Median | 95th percentile | Light on surfaces over raw | Reference |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1024 | 16 | raw | 7.9 | 60.7% | 27.9% | 94.0% | 1.000 | 256 samples, denoised |
| 1024 | 16 | denoised | 8.6 | 10.7% | 8.9% | 26.2% | 1.010 | 256 samples, denoised |
| 1024 | 64 | raw | 29.6 | 44.6% | 20.8% | 64.4% | 1.000 | 256 samples, denoised |
| 1024 | 64 | denoised | 30.3 | 7.8% | 5.8% | 20.7% | 1.055 | 256 samples, denoised |
| 1024 | 256 | raw | 117.1 | 31.3% | 14.9% | 50.2% | 1.000 | 256 samples, denoised |
| 2048 | 16 | raw | 30.3 | 56.4% | 27.4% | 95.8% | 1.000 | 64 samples, denoised |
| 2048 | 16 | denoised | 33.2 | 7.7% | 5.8% | 20.6% | 0.947 | 64 samples, denoised |
| 2048 | 64 | raw | 120.1 | 40.0% | 19.3% | 61.4% | 1.000 | 64 samples, denoised |

## 4a: the same bake twice (MEASURED)

- 1024, 64 samples, 4 threads, seed 1922, two separate Blender processes.
- Baked points identical: True. Denoised points identical: True.
- Stored files byte-identical: raw.half_zip False, raw.png_rgbm8 True, denoised.half_zip False, denoised.png_rgbm8 True
- Why the EXR files differ: OpenImageIO stamps the hour of writing into the EXR header (capDate): 4 bytes differ. Written again with a fixed date the files are byte-identical (exr_date_check.py); encode.py now always writes the fixed date. Identical with a fixed date: raw True, denoised True.

## 4b: all the fires of the hall, each stored on its own (UNKNOWN)


## Step 5: plans that store fire light and the other groups differently (CALCULATED)

| Plan | What | Bake hours world / inside | Format | World MB | Share of totalMb | Inside the tomb MB | Camp first load MB | Gallery, one fire MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | every group at 16 points/m, whole sheets | 0.24 / 0.22 | exr_half_zip | 94 | 23% | 85 | 3.3 | 3.27 |
| P1 | every group at 16 points/m, whole sheets | 0.24 / 0.22 | png_rgbm8 | 65 | 16% | 59 | 2.3 | 2.26 |
| P2 | every group at 32 points/m, whole sheets | 0.98 / 0.89 | exr_half_zip | 309 | 77% | 280 | 10.9 | 10.75 |
| P2 | every group at 32 points/m, whole sheets | 0.98 / 0.89 | png_rgbm8 | 200 | 50% | 181 | 7.1 | 6.96 |
| P3 | fires at 16 points/m, sun, sky, openings and night at 32 points/m, whole sheets | 0.38 / 0.30 | exr_half_zip | 135 | 34% | 108 | 9.0 | 3.27 |
| P3 | fires at 16 points/m, sun, sky, openings and night at 32 points/m, whole sheets | 0.38 / 0.30 | png_rgbm8 | 91 | 23% | 73 | 5.9 | 2.26 |

## The choice

- not written yet

## Decisions the kit left open

- Where the work lies: the brief says pipeline/blender/test/; kit/05-ARCHITECTURE.md puts light bakes in pipeline/blender/look/. This is a timing test that ships nothing, so it stays in test/.
- A fire is a Blender point light: radius 0.04 m, 60 W, colour (1.0, 0.45, 0.14). All three are named placeholders in common.py; the kit gives no numbers.
- The bake is Cycles DIFFUSE with direct and indirect light and no colour, 4 diffuse bounces, no clamping, no adaptive sampling, a black world, a margin of size/512 points, on the processor.
- Every material of the bake is plain diffuse with a placeholder colour by kind (gold figures as a diffuse colour): no gloss, no caustics.
- The sixteen king figures ARE in the lightmap although the layout marks them 'moves': they stand still while the walker comes in. Area and bytes are also given without them. The scorpion is left out.
- The gallery area lists no wall at the key-room end, so the test adds one around that door.
- Faces outside the area's bounds, or on a bounds plane and facing out, are dropped. Faces hidden where two solids touch are left in and take sheet room.
- One lightmap sheet for the whole hall, Blender's smart UV project (45 degrees, island margin 0.003), one joined mesh with two UV sets. It fills 46.7% of the sheet.
- A sheet is stored top row first.
- The denoiser is OpenImageDenoise run on the baked sheet as a separate step (HDR, no guide passes), because Cycles' bake ignores the denoise switch in 4.5.17.
- The browser-readable form is an 8-bit RGBA PNG, 'RGBM power 4': linear = rgb/255 x (alpha/255)^4 x range, range = the sheet's peak, kept in the JSON beside it, alpha not premultiplied.
- 'A small fraction of the peak' for reach: the true peak sits on a few points at the torch head, about 85,000 times the median lit point, so reach is given both against the peak and against 'white' = the 99.9th percentile of the fire's lit points.
- The beauty render lights the first six fires on the performer's planned path, seen from the key-room door at the walker's eye height, vertical field of view 70 degrees (formats.captureFovDegrees), AgX view, each surface showing (sum of stored sheets) x (its plain colour); a small flame shape stands at each lit fire.
- The world estimate's assumptions A1 to A9 are in report.json under world_estimate_step5.

## Unfinished

- not written yet
