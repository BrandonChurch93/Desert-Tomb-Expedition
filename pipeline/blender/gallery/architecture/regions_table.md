# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0206 | 0.0877 | 0.0258 | 0.0616 | 0.60, 0.64 | 0.75, 0.45 | [80, 42, 23] | [66, 29, 18] | [73, 33, 21] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0022 | 0.0113 | 0.0026 | 0.0170 | 1.43, 0.50 | 1.70, 0.75 | [7, 4, 4] | [15, 5, 3] | [17, 6, 4] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0062 | 0.0493 | 0.0079 | 0.0545 | 0.66, 1.32 | 0.84, 1.46 | [28, 23, 24] | [21, 12, 29] | [26, 14, 32] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0012 | 0.0117 | 0.0016 | 0.0141 | 1.90, 6.98 | 2.49, 8.47 | [1, 2, 4] | [6, 3, 4] | [8, 3, 5] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0682 | 0.1268 | 0.0790 | 0.1500 | 1.22, 1.34 | 1.41, 1.59 | [91, 60, 42] | [110, 62, 38] | [116, 67, 42] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2330 | 0.3417 | 0.2583 | 0.3722 | 1.03, 1.10 | 1.14, 1.20 | [176, 118, 74] | [173, 121, 86] | [179, 128, 92] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1038 | 0.2575 | 0.1180 | 0.2769 | 0.86, 1.09 | 0.98, 1.17 | [132, 87, 58] | [129, 78, 53] | [135, 84, 57] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0675 | 0.2113 | 0.0727 | 0.2254 | 0.56, 1.06 | 0.60, 1.13 | [133, 87, 48] | [103, 65, 30] | [107, 67, 33] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0027 | 0.0181 | 0.0056 | 0.0228 | 0.66, 0.53 | 1.35, 0.67 | [23, 10, 8] | [23, 3, 2] | [36, 9, 4] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0008 | 0.0050 | 0.0021 | 0.0064 | 0.16, 0.15 | 0.42, 0.19 | [26, 11, 9] | [8, 1, 1] | [17, 4, 2] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0281 | 0.0725 | 0.0320 | 0.0874 | 0.79, 0.58 | 0.90, 0.70 | [73, 47, 17] | [79, 29, 8] | [81, 37, 11] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0271 | 0.0649 | 0.0292 | 0.0773 | 0.84, 0.76 | 0.90, 0.91 | [65, 45, 17] | [77, 29, 8] | [77, 36, 10] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0237 | 0.0504 | 0.0279 | 0.0610 | 0.28, 0.14 | 0.33, 0.17 | [125, 66, 30] | [66, 28, 9] | [68, 36, 12] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0025 | 0.0312 | 0.0037 | 0.0592 | 0.38, 1.63 | 0.56, 3.10 | [26, 16, 15] | [12, 6, 11] | [17, 10, 11] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.0972 | 0.5615 | 0.3091 | 0.6347 | 0.34, 0.60 | 1.07, 0.68 | [211, 124, 36] | [152, 58, 6] | [215, 132, 28] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3878 | 0.7200 | 0.5163 | 0.7263 | 1.44, 0.76 | 1.92, 0.76 | [212, 117, 37] | [223, 154, 42] | [236, 182, 59] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1065 | 0.2888 | 0.1364 | 0.3332 | 0.96, 1.07 | 1.22, 1.24 | [130, 82, 51] | [132, 78, 50] | [144, 90, 59] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1333 | 0.3146 | 0.1473 | 0.3436 | 0.95, 1.16 | 1.05, 1.27 | [140, 94, 65] | [142, 90, 63] | [147, 95, 67] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0484 | 0.1183 | 0.0379 | 0.0768 | 1.43, 0.68 | 1.12, 0.44 | [79, 42, 22] | [99, 47, 32] | [89, 41, 27] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0208 | 0.0336 | 0.0334 | 0.0510 | 0.63, 0.30 | 1.01, 0.46 | [80, 40, 21] | [66, 29, 18] | [83, 39, 25] |
