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
| 4096 | 16 | raw | 128.7 | 57.0% | 28.4% | 92.8% | 1.000 | 64 samples, denoised |
| 4096 | 16 | denoised | 139.2 | 6.9% | 5.2% | 18.0% | 0.954 | 64 samples, denoised |
| 4096 | 64 | raw | 478.6 | 41.3% | 20.6% | 60.3% | 1.000 | 64 samples, denoised |

## 4a: the same bake twice (MEASURED)

- 1024, 64 samples, 4 threads, seed 1922, two separate Blender processes.
- Baked points identical: True. Denoised points identical: True.
- Stored files byte-identical: raw.half_zip False, raw.png_rgbm8 True, denoised.half_zip False, denoised.png_rgbm8 True
- Why the EXR files differ: OpenImageIO stamps the hour of writing into the EXR header (capDate): 4 bytes differ. Written again with a fixed date the files are byte-identical (exr_date_check.py); encode.py now always writes the fixed date. Identical with a fixed date: raw True, denoised True.
- With 2 threads instead of 4, baked points identical: True.

## 4b: all the fires of the hall, each stored on its own (MEASURED)

- 16 fires, sheet 1024, 64 samples, denoised: bake 471 s, denoiser 11 s, wall clock with Blender starting, encoding and checking each time 649 s.
- Total bytes, MB: exr_float32_zip 169.1, exr_half_zip 52.9, exr_half_piz 56.6, exr_half_dwaa45 12.1, png_rgbm8 36.6, png_sqrt16 27.7

| Above | Share of surface points, mean / most | Length of hall lit m, mean / most (of 34.3) | Length holding 98% of those points m | 98% of them lie within m of the fire | Share of 64-point squares touched | Share of the fire's light kept |
| --- | --- | --- | --- | --- | --- | --- |
| peak/100 | 0.0% / 0.0% | 0.4 / 0.4 | 0.4 | 0.3 | 1.2% | 30.70% |
| peak/1000 | 0.2% / 0.4% | 18.1 / 25.8 | 4.5 | 4.7 | 21.7% | 34.47% |
| peak/10000 | 12.6% / 19.0% | 31.4 / 34.3 | 11.0 | 9.1 | 72.7% | 73.08% |
| peak/100000 | 51.0% / 70.9% | 34.1 / 34.3 | 31.7 | 22.1 | 95.1% | 97.42% |
| white/10 | 11.1% / 14.0% | 30.7 / 34.3 | 10.0 | 8.9 | 71.8% | 71.60% |
| white/100 | 49.9% / 60.4% | 34.3 / 34.3 | 30.3 | 20.1 | 95.0% | 97.43% |
| white/1000 | 80.9% / 83.3% | 34.3 / 34.3 | 34.3 | 24.8 | 100.0% | 99.95% |

## What cuts the bytes (MEASURED on the 16 sheets, 1024, 64 samples)

| Option | half EXR ZIP MB | Share | PNG 8-bit MB | Share |
| --- | --- | --- | --- | --- |
| as_is | 52.91 | 100% | 31.72 | 100% |
| cropped_white_div_1000 | 52.91 | 100% | 31.72 | 100% |
| cropped_white_div_100 | 50.60 | 96% | 30.56 | 96% |
| capped_4x_white | 52.91 | 100% | 31.93 | 101% |
| one_number_grey_alpha_png8 | 18.56 | 35% | 16.11 | 51% |
| half_density | 15.23 | 29% | 9.41 | 30% |
| half_density_and_cropped_white_div_100 | 14.60 | 28% | 9.06 | 29% |

one_number: mean error against the three-colour sheet 3.1% (mean over fires), worst 99th percentile 10.7%.

## Step 5: plans that store fire light and the other groups differently (CALCULATED)

| Plan | What | Bake hours world (upper figure) | Format | World MB (upper figure) | Share of totalMb | Inside the tomb MB | Largest file MB | Camp first load MB | Gallery, one fire MB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | every group at 16 points/m | 0.24 (0.50) | exr_half_zip | 94 (196) | 23% | 85 | 3.34 | 3.3 | 3.27 |
| P1 | every group at 16 points/m | 0.24 (0.50) | png_rgbm8 | 65 (135) | 16% | 59 | 2.31 | 2.3 | 2.26 |
| P2 | every group at 32 points/m | 0.98 (2.04) | exr_half_zip | 309 (643) | 77% | 280 | 10.98 | 10.9 | 10.75 |
| P2 | every group at 32 points/m | 0.98 (2.04) | png_rgbm8 | 200 (416) | 50% | 181 | 7.11 | 7.1 | 6.96 |
| P3 | fires at 16 points/m; sun, sky, openings and night at 32 points/m | 0.38 (1.25) | exr_half_zip | 135 (413) | 34% | 108 | 10.98 | 9.0 | 3.27 |
| P3 | fires at 16 points/m; sun, sky, openings and night at 32 points/m | 0.38 (1.25) | png_rgbm8 | 91 (272) | 23% | 73 | 7.11 | 5.9 | 2.26 |
| P4 | fires at 16 points/m as one number a point with one colour a sheet; the other groups at 32 points/m | 0.38 (1.25) | exr_half_zip | 86 (348) | 21% | 59 | 10.98 | 8.5 | 1.15 |
| P4 | fires at 16 points/m as one number a point with one colour a sheet; the other groups at 32 points/m | 0.38 (1.25) | png_rgbm8 | 65 (238) | 16% | 48 | 7.11 | 5.6 | 1.15 |
| P5 | fires at 8 points/m; the other groups at 32 points/m | 0.24 (1.06) | exr_half_zip | 81 (342) | 20% | 54 | 10.98 | 8.4 | 0.94 |
| P5 | fires at 8 points/m; the other groups at 32 points/m | 0.24 (1.06) | png_rgbm8 | 54 (223) | 13% | 37 | 7.11 | 5.5 | 0.67 |
| P6 | fires at 8 points/m; the other groups at 16 points/m | 0.10 (0.31) | exr_half_zip | 40 (124) | 10% | 32 | 3.34 | 2.7 | 0.94 |
| P6 | fires at 8 points/m; the other groups at 16 points/m | 0.10 (0.31) | png_rgbm8 | 28 (86) | 7% | 22 | 2.31 | 1.9 | 0.67 |

Upper figure: by the raw surface of every fixed solid (assumption A1). Largest file: one sheet of the largest area that stores that group, by the surface inside bounds.

## Does a browser hand back the PNG's own bytes (MEASURED, 6 (KHTML, like Gecko) HeadlessChrome/159.0.0.0 Safari/537.36)

- rgbm8_image_to_webgl_texture: values_that_differ 0, points_that_differ 0, worst_difference 0, values 4194304, worst_error_of_light 0
- rgbm8_image_to_webgl_texture_premultiplied: values_that_differ 2263740, points_that_differ 790383, worst_difference 252, values 4194304
- rgbm8_imagebitmap_to_webgl_texture: values_that_differ 0, points_that_differ 0, worst_difference 0, values 4194304, worst_error_of_light 0
- rgbm8_canvas_2d_getImageData: values_that_differ 2258822, points_that_differ 790384, worst_difference 114, values 4194304, worst_error_of_light 12
- sqrt16_image_to_float_webgl_texture: different_values_seen_in_red 2570, worst_difference_in_16_bit_steps 15.76513671875, share_of_values_exact 0.9997450510660807, cut_to_8_bits False

## A cap on bounce samples (MEASURED)

Without a cap the denoised sheet has bright blotches on pillars and plinths at 64 samples and still at 256. With a cap of 1 they are far fewer and fainter at 64 samples, though some mottling is still seen on the near pillars, and 11% of the light on the sheet goes with them. A cap of 10 changes nothing.

| Run | Samples | Cap | Bake s | Light on the sheet against no cap |
| --- | --- | --- | --- | --- |
| t1024_s64 | 64 | none | 29.6 | 100.0% |
| clamp10_t1024_s64 | 64 | 10.0 | 29.4 | 98.8% |
| clamp1_t1024_s64 | 64 | 1.0 | 29.6 | 89.0% |
| clamp0.25_t1024_s64 | 64 | 0.25 | 32.2 | 86.3% |
| t1024_s256 | 256 | none | 117.1 | 99.9% |

## The chosen setting, six fires (MEASURED)

1024, 64 samples, cap of 1 on bounce samples, denoised; the six sheets of the 4c render: bake 177.0 s in all (29.5 s a fire), half-float ZIP 19.71 MB, RGBM PNG 13.51 MB for the six.


## One real bake at half density (MEASURED)

fire 0, 512 against 1024, both 64 samples, cap of 1, denoised (8.1 points a metre, 124 mm): bake 7.5 s against 29.6 s; share of the 1024 bytes: exr_float32_zip 27%, exr_half_zip 29%, exr_half_piz 30%, exr_half_dwaa45 35%, png_rgbm8 29%, png_sqrt16 26%. In an unmarked render of the hall lit by that one sheet, side by side with the 1024 one: walls, floor, ceiling and pillars look the same; the king figures break into coarse blocks with dark patches. Half density does for flat stone and not for figures.


## Memory on the graphics card for the gallery's sixteen sheets (CALCULATED)

Not asked for, but it bounds the choice harder than the download does. Bytes a sheet takes once it is a texture, without smaller copies (add a third with them), against budgets.rough.textureMb = 256 (STATED, a starting number for a Quest 3 browser). All sixteen sheets of the gallery held at once.

| Sheet | RGBA 8-bit MB | RGBA half float MB | R11G11B10 float MB | One number, half float MB |
| --- | --- | --- | --- | --- |
| 512 | 17 | 34 | 17 | 8 |
| 1024 | 67 | 134 | 67 | 34 |
| 2048 | 268 | 537 | 268 | 134 |

## The choice

- My choice is plan P3 stored as PNG: every fire at 16 lightmap points a metre (a hall the size of the gallery = one 1024 sheet a fire), 64 samples with a cap of 1 on bounce samples, the denoiser as its own step; sun, sky, openings and night at 32 points a metre. World: 91 MB by the surface inside bounds, 272 MB by the raw-surface upper figure, against totalMb 400 (which every other part of the site shares; the share for stored light is not stated). Largest file 7.1 MB against 10. Camp first load 5.9 MB against 25. Bake: 0.4 to 1.3 hours for the whole world on this 4-thread machine.
- Why 16 points a metre for fires: bake time is not what binds (the gallery's sixteen fires took 8 minutes of baking, 11 with everything), bytes and texture memory are. The gallery's sixteen sheets are 16 of the world's 28.7 gallery-sheet equivalents. At 32 points a metre they alone are 111 MB to fetch as 8-bit PNG and 268 MB as RGBA 8-bit textures, more than budgets.rough.textureMb 256 on their own; at 16 they are 36 MB and 67 MB.
- Why 32 for the daylight groups: they are 11 of the 43 sheets, a sun shaft has a hard edge that 62 mm points would blur, and they cost 38 MB of the 91. NOT measured here: no sun, sky or opening was baked.
- Why PNG and which: lossless half-float EXR needs a decoder in the page and a 2048 sheet of the hall is 10.75 MB, over largestFileMb. DWAA is a quarter of the bytes but wrong by up to 30 to 44% in the dim part of the sheet. The 8-bit RGBA 'RGBM power 4' PNG is 0.41% off at worst and Chromium hands a WebGL texture its exact bytes (MEASURED, with premultiply off; with premultiply on, or through a 2D canvas, it is wrecked). The 16-bit square-root PNG is 28% smaller and Chromium 159 keeps more than 8 bits of it in a float texture (MEASURED, to half-float precision), but it is 4.7% off below peak/65025 unless the range is cut to a few times white first. Either must be turned into a float texture once at load: the graphics card cannot blend between RGBM points correctly (STATED from how the encoding works; not measured).
- What cuts the bytes most at the least loss, MEASURED on the sixteen sheets: (1) half the density for fire light: 30% of the bytes (29% in one real bake at 512, which took a quarter of the time); seen in one unmarked render, flat stone looks the same and the king figures break into coarse blocks with dark patches. (2) one number a point and one colour a sheet: 35% as half EXR, 51% as PNG; 3.1% mean error, 10.7% at the 99th percentile, with these plain surfaces. (3) making the PNG from the half-float sheet rather than the float32 one: 13% smaller, no loss seen in the numbers; the likely cause, not checked, is what the denoiser leaves in the gaps below the smallest half-float number. (4) a cut-out sheet per fire: NOTHING. Every fire lights 81% of the hall's points above a thousandth of white and touches every 64-point square of the sheet; at a tenth of white it lights 11% of the points but they lie in 72% of the squares, because the layout does not keep neighbours together. It could pay only with a layout packed in order along the hall and a hard cut near a hundredth of white. (5) capping the few points at the torch head: nothing.
- Not bytes, but it would cut them: the sixteen king figures are 11% of the surface, sit in many small islands, and look blocky at 16 points a metre (smooth at 65). They are marked 'moves' in the layout. Light them another way and take them off the sheet. And the layout fills 46.7% of the sheet: a tighter packer is worth a try.
- One sheet per room rather than per world is already assumed in the estimate, and is right: a fire's sheet then covers only its own room.

## Decisions the kit left open

- Where the work lies: the brief says pipeline/blender/test/; kit/05-ARCHITECTURE.md puts light bakes in pipeline/blender/look/. This is a timing test that ships nothing, so it stays in test/.
- A fire is a Blender point light: radius 0.04 m, 60 W, colour (1.0, 0.45, 0.14). All three are named placeholders in common.py; the kit gives no numbers.
- The bake is Cycles DIFFUSE with direct and indirect light and no colour, 4 diffuse bounces, no cap on bounce samples in the tables and the sixteen fires (a cap of 1 only in the runs that name it), no adaptive sampling, a black world, a margin of size/512 points, on the processor.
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

- Only fire light was baked. Sun, sky, openings and night are costed as if they were fires (assumption A5): UNKNOWN.
- Only the gallery was built. Every other area is arithmetic on world/layout.json. The outside is known only between two figures (inside bounds, raw).
- Plain placeholder surfaces. With real colours and a fire of real strength and size the noise, the reach and the one-colour error will change.
- The chosen setting (64 samples, cap of 1, denoised) was baked for the six fires of the render only; the table and the sixteen fires were baked with no cap. Bytes and seconds are the same with and without it to within a few percent.
- The cap loses 11% of the light on the sheet. Whether to make it up in the look file or to bake dearer is not decided.
- 2048 and 4096 at 256 samples were not baked. One sheet was baked at 512 (fire 0); for the sixteen, half density was made by averaging the 1024 sheets.
- The denoiser was run without guide passes and over the whole sheet: it moves 5 to 10% of the light about and mixes across island edges. Seams between islands were not examined.
- Browser check: one headless Chromium with software WebGL. Quest browser, Safari and Firefox: UNKNOWN. Filtering of the stored form on a real graphics card: not tested.
- Texture compression for the graphics card (KTX2 and the like) was not measured.
- How many sheets an oil trough's 'run of stored lights' needs: UNKNOWN (counted as one).
- Stored bounce light for moving things (probes): not sized.
- No graphics-card bake: this machine has none. All seconds are for 4 processor threads; 2 threads take twice as long (MEASURED).
- First load: only the camp's own sheets are counted; what else must load first is not known to this test.
