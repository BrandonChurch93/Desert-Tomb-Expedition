# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0206 | 0.0877 | 0.0171 | 0.0381 | 0.60, 0.64 | 0.49, 0.28 | [80, 42, 23] | [66, 29, 18] | [62, 24, 13] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0022 | 0.0113 | 0.0040 | 0.0118 | 1.43, 0.50 | 2.64, 0.52 | [7, 4, 4] | [15, 5, 3] | [24, 9, 5] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0062 | 0.0493 | 0.0065 | 0.0507 | 0.66, 1.32 | 0.70, 1.35 | [28, 23, 24] | [21, 12, 29] | [23, 12, 31] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0012 | 0.0117 | 0.0023 | 0.0151 | 1.90, 6.98 | 3.46, 9.04 | [1, 2, 4] | [6, 3, 4] | [12, 5, 5] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0682 | 0.1268 | 0.0765 | 0.1472 | 1.22, 1.34 | 1.36, 1.56 | [91, 60, 42] | [110, 62, 38] | [115, 66, 41] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2330 | 0.3417 | 0.2481 | 0.3632 | 1.03, 1.10 | 1.10, 1.17 | [176, 118, 74] | [173, 121, 86] | [177, 125, 89] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1038 | 0.2575 | 0.1132 | 0.2654 | 0.86, 1.09 | 0.94, 1.12 | [132, 87, 58] | [129, 78, 53] | [133, 82, 56] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0675 | 0.2113 | 0.0716 | 0.2195 | 0.56, 1.06 | 0.59, 1.10 | [133, 87, 48] | [103, 65, 30] | [107, 67, 33] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0027 | 0.0181 | 0.0064 | 0.0232 | 0.66, 0.53 | 1.55, 0.68 | [23, 10, 8] | [23, 3, 2] | [38, 10, 4] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0008 | 0.0050 | 0.0023 | 0.0064 | 0.16, 0.15 | 0.46, 0.19 | [26, 11, 9] | [8, 1, 1] | [18, 4, 2] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0281 | 0.0725 | 0.0264 | 0.0696 | 0.79, 0.58 | 0.74, 0.56 | [73, 47, 17] | [79, 29, 8] | [72, 32, 8] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0271 | 0.0649 | 0.0258 | 0.0712 | 0.84, 0.76 | 0.80, 0.83 | [65, 45, 17] | [77, 29, 8] | [71, 32, 8] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0237 | 0.0504 | 0.0201 | 0.0574 | 0.28, 0.14 | 0.24, 0.16 | [125, 66, 30] | [66, 28, 9] | [54, 29, 8] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0025 | 0.0312 | 0.0036 | 0.0592 | 0.38, 1.63 | 0.55, 3.10 | [26, 16, 15] | [12, 6, 11] | [17, 9, 10] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.0972 | 0.5615 | 0.1592 | 0.3913 | 0.34, 0.60 | 0.55, 0.42 | [211, 124, 36] | [152, 58, 6] | [179, 83, 11] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3878 | 0.7200 | 0.2741 | 0.5426 | 1.44, 0.76 | 1.02, 0.57 | [212, 117, 37] | [223, 154, 42] | [206, 123, 29] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1065 | 0.2888 | 0.1307 | 0.3217 | 0.96, 1.07 | 1.17, 1.20 | [130, 82, 51] | [132, 78, 50] | [142, 88, 58] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1333 | 0.3146 | 0.1424 | 0.3344 | 0.95, 1.16 | 1.01, 1.23 | [140, 94, 65] | [142, 90, 63] | [145, 93, 65] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0484 | 0.1183 | 0.0243 | 0.0475 | 1.43, 0.68 | 0.72, 0.27 | [79, 42, 22] | [99, 47, 32] | [75, 30, 17] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0208 | 0.0336 | 0.0210 | 0.0314 | 0.63, 0.30 | 0.64, 0.28 | [80, 40, 21] | [66, 29, 18] | [69, 28, 16] |
