# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0370 | 0.0802 | 0.0333 | 0.0559 | 1.07, 0.58 | 0.96, 0.41 | [80, 42, 23] | [84, 43, 28] | [80, 40, 27] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0015 | 0.0038 | 0.0015 | 0.0038 | 0.98, 0.17 | 1.00, 0.17 | [7, 4, 4] | [9, 4, 2] | [9, 4, 2] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0114 | 0.0828 | 0.0112 | 0.0798 | 1.22, 2.21 | 1.19, 2.13 | [28, 23, 24] | [32, 19, 44] | [31, 18, 42] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0009 | 0.0045 | 0.0009 | 0.0047 | 1.39, 2.70 | 1.40, 2.79 | [1, 2, 4] | [5, 2, 3] | [5, 2, 3] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0891 | 0.1736 | 0.0890 | 0.1749 | 1.59, 1.84 | 1.59, 1.85 | [91, 60, 42] | [122, 71, 46] | [122, 71, 46] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2597 | 0.3829 | 0.2562 | 0.3827 | 1.15, 1.23 | 1.13, 1.23 | [176, 118, 74] | [180, 128, 97] | [179, 127, 96] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1349 | 0.2718 | 0.1330 | 0.2700 | 1.12, 1.15 | 1.10, 1.14 | [132, 87, 58] | [142, 90, 63] | [141, 89, 62] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.1065 | 0.2219 | 0.1244 | 0.2616 | 0.88, 1.11 | 1.03, 1.31 | [133, 87, 48] | [128, 80, 57] | [136, 87, 63] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0037 | 0.0167 | 0.0037 | 0.0163 | 0.89, 0.49 | 0.89, 0.48 | [23, 10, 8] | [24, 7, 4] | [24, 7, 4] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0050 | 0.0242 | 0.0048 | 0.0225 | 0.99, 0.71 | 0.96, 0.66 | [26, 11, 9] | [29, 9, 5] | [29, 9, 5] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0318 | 0.0806 | 0.0311 | 0.0795 | 0.89, 0.65 | 0.87, 0.64 | [73, 47, 17] | [79, 36, 10] | [78, 35, 10] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0256 | 0.0675 | 0.0258 | 0.0648 | 0.79, 0.79 | 0.80, 0.76 | [65, 45, 17] | [73, 33, 9] | [72, 33, 9] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0246 | 0.0746 | 0.0238 | 0.0729 | 0.29, 0.20 | 0.28, 0.20 | [125, 66, 30] | [58, 33, 10] | [59, 32, 10] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0042 | 0.0871 | 0.0041 | 0.1042 | 0.64, 4.57 | 0.63, 5.46 | [26, 16, 15] | [20, 11, 11] | [20, 11, 11] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.1606 | 0.4151 | 0.1600 | 0.4150 | 0.56, 0.44 | 0.56, 0.44 | [211, 124, 36] | [181, 83, 12] | [181, 83, 12] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.2992 | 0.5405 | 0.2989 | 0.5395 | 1.11, 0.57 | 1.11, 0.57 | [212, 117, 37] | [211, 130, 32] | [211, 130, 32] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1516 | 0.3177 | 0.1482 | 0.3180 | 1.36, 1.18 | 1.33, 1.18 | [130, 82, 51] | [150, 95, 64] | [149, 94, 64] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1667 | 0.3542 | 0.1663 | 0.3534 | 1.18, 1.31 | 1.18, 1.30 | [140, 94, 65] | [154, 101, 73] | [154, 101, 72] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0517 | 0.0990 | 0.0353 | 0.0565 | 1.52, 0.57 | 1.04, 0.33 | [79, 42, 22] | [98, 52, 35] | [82, 42, 27] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0361 | 0.0545 | 0.0354 | 0.0538 | 1.10, 0.49 | 1.07, 0.48 | [80, 40, 21] | [83, 42, 28] | [82, 42, 28] |
