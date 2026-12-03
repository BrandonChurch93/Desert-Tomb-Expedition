# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0272 | 0.0465 | 0.0346 | 0.0578 | 0.79, 0.34 | 1.00, 0.42 | [80, 42, 23] | [66, 40, 19] | [81, 42, 20] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0037 | 0.0169 | 0.0048 | 0.0207 | 2.47, 0.75 | 3.17, 0.92 | [7, 4, 4] | [20, 10, 4] | [26, 11, 4] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0096 | 0.0488 | 0.0096 | 0.0490 | 1.02, 1.31 | 1.02, 1.31 | [28, 23, 24] | [35, 19, 24] | [35, 19, 24] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0017 | 0.0144 | 0.0017 | 0.0144 | 2.57, 8.62 | 2.66, 8.61 | [1, 2, 4] | [11, 4, 4] | [12, 4, 4] |
| floor, aisle, before the fires (z > -74) | 3093 | 0.0559 | 0.0943 | 0.0488 | 0.0794 | 0.0678 | 0.1216 | 0.87, 0.84 | 1.21, 1.29 | [90, 60, 42] | [90, 54, 24] | [112, 60, 25] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5779 | 0.2249 | 0.3104 | 0.1831 | 0.2582 | 0.2225 | 0.3260 | 0.81, 0.83 | 0.99, 1.05 | [176, 117, 73] | [152, 111, 62] | [173, 118, 63] |
| floor, aisle, between the fires | 20821 | 0.1237 | 0.2404 | 0.0827 | 0.2031 | 0.1118 | 0.2439 | 0.67, 0.84 | 0.90, 1.01 | [134, 88, 58] | [111, 73, 36] | [136, 81, 38] |
| floor, aisle, past the fires (z -86..-97) | 1072 | 0.1184 | 0.1991 | 0.0154 | 0.0892 | 0.0207 | 0.1166 | 0.13, 0.45 | 0.17, 0.59 | [133, 86, 48] | [48, 29, 13] | [62, 32, 14] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0061 | 0.0260 | 0.0055 | 0.0254 | 1.49, 0.76 | 1.34, 0.74 | [23, 10, 8] | [36, 9, 3] | [34, 8, 2] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0024 | 0.0093 | 0.0024 | 0.0094 | 0.47, 0.27 | 0.47, 0.27 | [26, 11, 9] | [19, 4, 1] | [19, 4, 1] |
