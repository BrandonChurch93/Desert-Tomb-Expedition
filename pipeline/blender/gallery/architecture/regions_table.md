# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0113 | 0.0210 | 0.0262 | 0.0676 | 0.33, 0.15 | 0.76, 0.49 | [80, 42, 23] | [47, 20, 12] | [74, 33, 21] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0017 | 0.0085 | 0.0021 | 0.0111 | 1.12, 0.38 | 1.37, 0.49 | [7, 4, 4] | [12, 4, 2] | [14, 5, 3] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0058 | 0.0406 | 0.0064 | 0.0481 | 0.62, 1.09 | 0.69, 1.29 | [28, 23, 24] | [20, 11, 28] | [22, 12, 29] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0012 | 0.0095 | 0.0012 | 0.0112 | 1.90, 5.66 | 1.87, 6.72 | [1, 2, 4] | [6, 3, 4] | [6, 3, 4] |
| floor, aisle, before the fires (z > -74) | 3093 | 0.0559 | 0.0943 | 0.0527 | 0.1106 | 0.0639 | 0.1343 | 0.94, 1.17 | 1.14, 1.42 | [90, 60, 42] | [105, 49, 25] | [106, 59, 37] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5779 | 0.2249 | 0.3104 | 0.2014 | 0.3012 | 0.2366 | 0.3481 | 0.90, 0.97 | 1.05, 1.12 | [176, 117, 73] | [174, 108, 65] | [174, 122, 87] |
| floor, aisle, between the fires | 20821 | 0.1237 | 0.2404 | 0.0877 | 0.2242 | 0.1075 | 0.2667 | 0.71, 0.93 | 0.87, 1.11 | [134, 88, 58] | [129, 66, 37] | [130, 80, 54] |
| floor, aisle, past the fires (z -86..-97) | 1072 | 0.1184 | 0.1991 | 0.0678 | 0.2210 | 0.0764 | 0.2393 | 0.57, 1.11 | 0.65, 1.20 | [133, 86, 48] | [107, 63, 25] | [109, 69, 31] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0025 | 0.0170 | 0.0024 | 0.0196 | 0.60, 0.50 | 0.58, 0.57 | [23, 10, 8] | [22, 3, 1] | [21, 3, 1] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0009 | 0.0046 | 0.0009 | 0.0052 | 0.17, 0.13 | 0.17, 0.15 | [26, 11, 9] | [8, 1, 1] | [8, 1, 1] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0200 | 0.0602 | 0.0268 | 0.0682 | 0.56, 0.48 | 0.75, 0.55 | [73, 47, 17] | [69, 21, 5] | [82, 26, 7] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0021 | 0.0300 | 0.0024 | 0.0329 | 0.33, 1.57 | 0.37, 1.72 | [26, 16, 15] | [11, 5, 10] | [12, 5, 11] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.0928 | 0.5584 | 0.0961 | 0.5693 | 0.32, 0.60 | 0.33, 0.61 | [211, 124, 36] | [149, 56, 5] | [150, 58, 6] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3815 | 0.7181 | 0.3928 | 0.7200 | 1.42, 0.75 | 1.46, 0.76 | [212, 117, 37] | [223, 152, 41] | [224, 155, 42] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 9511 | 0.1215 | 0.2679 | 0.1013 | 0.2756 | 0.1309 | 0.3161 | 0.83, 1.03 | 1.08, 1.18 | [136, 86, 52] | [134, 74, 43] | [143, 88, 58] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1142 | 0.2762 | 0.1335 | 0.3174 | 0.81, 1.02 | 0.95, 1.17 | [140, 94, 65] | [144, 77, 44] | [142, 90, 62] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0122 | 0.0222 | 0.0498 | 0.0805 | 0.36, 0.13 | 1.47, 0.47 | [79, 42, 22] | [49, 21, 12] | [101, 48, 32] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0147 | 0.0235 | 0.0243 | 0.0386 | 0.45, 0.21 | 0.74, 0.35 | [80, 40, 21] | [54, 24, 15] | [71, 32, 20] |
