# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0171 | 0.0381 | 0.0287 | 0.0597 | 0.49, 0.28 | 0.83, 0.43 | [80, 42, 23] | [62, 24, 13] | [78, 35, 20] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0040 | 0.0118 | 0.0047 | 0.0116 | 2.64, 0.52 | 3.11, 0.51 | [7, 4, 4] | [24, 9, 5] | [26, 11, 6] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0065 | 0.0507 | 0.0078 | 0.0624 | 0.70, 1.35 | 0.83, 1.67 | [28, 23, 24] | [23, 12, 31] | [24, 14, 37] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0023 | 0.0151 | 0.0027 | 0.0190 | 3.46, 9.04 | 4.09, 11.38 | [1, 2, 4] | [12, 5, 5] | [14, 6, 6] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0765 | 0.1472 | 0.0829 | 0.1569 | 1.36, 1.56 | 1.48, 1.66 | [91, 60, 42] | [115, 66, 41] | [119, 69, 43] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2481 | 0.3632 | 0.2563 | 0.3713 | 1.10, 1.17 | 1.13, 1.19 | [176, 118, 74] | [177, 125, 89] | [179, 127, 91] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1132 | 0.2654 | 0.1197 | 0.2698 | 0.94, 1.12 | 0.99, 1.14 | [132, 87, 58] | [133, 82, 56] | [136, 85, 58] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0716 | 0.2195 | 0.0961 | 0.2195 | 0.59, 1.10 | 0.79, 1.10 | [133, 87, 48] | [107, 67, 33] | [122, 77, 43] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0064 | 0.0232 | 0.0063 | 0.0255 | 1.55, 0.68 | 1.52, 0.74 | [23, 10, 8] | [38, 10, 4] | [37, 10, 4] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0023 | 0.0064 | 0.0050 | 0.0166 | 0.46, 0.19 | 1.00, 0.48 | [26, 11, 9] | [18, 4, 2] | [33, 8, 4] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0264 | 0.0696 | 0.0318 | 0.0784 | 0.74, 0.56 | 0.89, 0.63 | [73, 47, 17] | [72, 32, 8] | [79, 35, 9] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0258 | 0.0712 | 0.0301 | 0.0771 | 0.80, 0.83 | 0.93, 0.90 | [65, 45, 17] | [71, 32, 8] | [77, 35, 9] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0201 | 0.0574 | 0.0230 | 0.0677 | 0.24, 0.16 | 0.27, 0.18 | [125, 66, 30] | [54, 29, 8] | [58, 31, 9] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0036 | 0.0592 | 0.0044 | 0.0851 | 0.55, 3.10 | 0.67, 4.46 | [26, 16, 15] | [17, 9, 10] | [19, 12, 12] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.1592 | 0.3913 | 0.1626 | 0.3951 | 0.55, 0.42 | 0.56, 0.42 | [211, 124, 36] | [179, 83, 11] | [180, 84, 12] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.2741 | 0.5426 | 0.2789 | 0.5471 | 1.02, 0.57 | 1.04, 0.57 | [212, 117, 37] | [206, 123, 29] | [207, 124, 29] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1307 | 0.3217 | 0.1405 | 0.3268 | 1.17, 1.20 | 1.26, 1.21 | [130, 82, 51] | [142, 88, 58] | [146, 92, 60] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1424 | 0.3344 | 0.1501 | 0.3397 | 1.01, 1.23 | 1.07, 1.25 | [140, 94, 65] | [145, 93, 65] | [148, 96, 67] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0243 | 0.0475 | 0.0390 | 0.0729 | 0.72, 0.27 | 1.15, 0.42 | [79, 42, 22] | [75, 30, 17] | [90, 42, 25] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0210 | 0.0314 | 0.0283 | 0.0434 | 0.64, 0.28 | 0.86, 0.39 | [80, 40, 21] | [69, 28, 16] | [77, 35, 21] |
