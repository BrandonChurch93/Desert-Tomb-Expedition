# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0262 | 0.0676 | 0.0206 | 0.0877 | 0.76, 0.49 | 0.60, 0.64 | [80, 42, 23] | [74, 33, 21] | [66, 29, 18] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0021 | 0.0111 | 0.0022 | 0.0113 | 1.37, 0.49 | 1.43, 0.50 | [7, 4, 4] | [14, 5, 3] | [15, 5, 3] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0064 | 0.0481 | 0.0062 | 0.0493 | 0.69, 1.29 | 0.66, 1.32 | [28, 23, 24] | [22, 12, 29] | [21, 12, 29] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0012 | 0.0112 | 0.0012 | 0.0117 | 1.87, 6.72 | 1.90, 6.98 | [1, 2, 4] | [6, 3, 4] | [6, 3, 4] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0644 | 0.1347 | 0.0682 | 0.1268 | 1.15, 1.43 | 1.22, 1.34 | [91, 60, 42] | [107, 60, 37] | [110, 62, 38] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2381 | 0.3490 | 0.2330 | 0.3417 | 1.05, 1.12 | 1.03, 1.10 | [176, 118, 74] | [175, 123, 87] | [173, 121, 86] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1047 | 0.2593 | 0.1038 | 0.2575 | 0.87, 1.10 | 0.86, 1.09 | [132, 87, 58] | [129, 79, 53] | [129, 78, 53] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0647 | 0.2224 | 0.0675 | 0.2113 | 0.54, 1.12 | 0.56, 1.06 | [133, 87, 48] | [102, 63, 30] | [103, 65, 30] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0024 | 0.0196 | 0.0027 | 0.0181 | 0.58, 0.57 | 0.66, 0.53 | [23, 10, 8] | [21, 3, 1] | [23, 3, 2] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0009 | 0.0052 | 0.0008 | 0.0050 | 0.17, 0.15 | 0.16, 0.15 | [26, 11, 9] | [8, 1, 1] | [8, 1, 1] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0268 | 0.0682 | 0.0281 | 0.0725 | 0.75, 0.55 | 0.79, 0.58 | [73, 47, 17] | [82, 26, 7] | [79, 29, 8] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0250 | 0.0612 | 0.0271 | 0.0649 | 0.77, 0.72 | 0.84, 0.76 | [65, 45, 17] | [79, 26, 7] | [77, 29, 8] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0282 | 0.0616 | 0.0237 | 0.0504 | 0.33, 0.17 | 0.28, 0.14 | [125, 66, 30] | [74, 28, 11] | [66, 28, 9] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0024 | 0.0329 | 0.0025 | 0.0312 | 0.37, 1.72 | 0.38, 1.63 | [26, 16, 15] | [12, 5, 11] | [12, 6, 11] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.0961 | 0.5693 | 0.0972 | 0.5615 | 0.33, 0.61 | 0.34, 0.60 | [211, 124, 36] | [150, 58, 6] | [152, 58, 6] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3928 | 0.7200 | 0.3878 | 0.7200 | 1.46, 0.76 | 1.44, 0.76 | [212, 117, 37] | [224, 155, 42] | [223, 154, 42] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1045 | 0.2892 | 0.1065 | 0.2888 | 0.94, 1.08 | 0.96, 1.07 | [130, 82, 51] | [131, 78, 51] | [132, 78, 50] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1335 | 0.3174 | 0.1333 | 0.3146 | 0.95, 1.17 | 0.95, 1.16 | [140, 94, 65] | [142, 90, 62] | [142, 90, 63] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0498 | 0.0805 | 0.0484 | 0.1183 | 1.47, 0.47 | 1.43, 0.68 | [79, 42, 22] | [101, 48, 32] | [99, 47, 32] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0243 | 0.0386 | 0.0208 | 0.0336 | 0.74, 0.35 | 0.63, 0.30 | [80, 40, 21] | [71, 32, 20] | [66, 29, 18] |
