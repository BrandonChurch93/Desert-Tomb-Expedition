# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0370 | 0.0802 | 0.0370 | 0.0802 | 1.07, 0.58 | 1.07, 0.58 | [80, 42, 23] | [84, 43, 28] | [84, 43, 28] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0015 | 0.0038 | 0.0015 | 0.0038 | 0.98, 0.17 | 0.98, 0.17 | [7, 4, 4] | [9, 4, 2] | [9, 4, 2] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0114 | 0.0828 | 0.0114 | 0.0828 | 1.21, 2.21 | 1.22, 2.21 | [28, 23, 24] | [32, 19, 44] | [32, 19, 44] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0009 | 0.0045 | 0.0009 | 0.0045 | 1.36, 2.69 | 1.39, 2.70 | [1, 2, 4] | [5, 2, 3] | [5, 2, 3] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0890 | 0.1728 | 0.0891 | 0.1736 | 1.59, 1.83 | 1.59, 1.84 | [91, 60, 42] | [122, 71, 46] | [122, 71, 46] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2619 | 0.3853 | 0.2597 | 0.3829 | 1.16, 1.24 | 1.15, 1.23 | [176, 118, 74] | [180, 129, 97] | [180, 128, 97] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1345 | 0.2738 | 0.1349 | 0.2718 | 1.12, 1.16 | 1.12, 1.15 | [132, 87, 58] | [142, 90, 63] | [142, 90, 63] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0759 | 0.1770 | 0.1065 | 0.2219 | 0.63, 0.89 | 0.88, 1.11 | [133, 87, 48] | [111, 67, 45] | [128, 80, 57] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0034 | 0.0174 | 0.0037 | 0.0167 | 0.83, 0.51 | 0.89, 0.49 | [23, 10, 8] | [22, 7, 3] | [24, 7, 4] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0037 | 0.0204 | 0.0050 | 0.0242 | 0.73, 0.60 | 0.99, 0.71 | [26, 11, 9] | [23, 7, 4] | [29, 9, 5] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0309 | 0.0779 | 0.0318 | 0.0806 | 0.87, 0.63 | 0.89, 0.65 | [73, 47, 17] | [78, 35, 10] | [79, 36, 10] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0258 | 0.0657 | 0.0256 | 0.0675 | 0.80, 0.77 | 0.79, 0.79 | [65, 45, 17] | [72, 33, 9] | [73, 33, 9] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0244 | 0.0746 | 0.0246 | 0.0746 | 0.29, 0.20 | 0.29, 0.20 | [125, 66, 30] | [58, 32, 10] | [58, 33, 10] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0038 | 0.0830 | 0.0042 | 0.0871 | 0.57, 4.35 | 0.64, 4.57 | [26, 16, 15] | [18, 10, 10] | [20, 11, 11] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.1609 | 0.4155 | 0.1606 | 0.4151 | 0.56, 0.44 | 0.56, 0.44 | [211, 124, 36] | [181, 83, 12] | [181, 83, 12] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3008 | 0.5395 | 0.2992 | 0.5405 | 1.12, 0.57 | 1.11, 0.57 | [212, 117, 37] | [211, 131, 32] | [211, 130, 32] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1516 | 0.3210 | 0.1516 | 0.3177 | 1.36, 1.19 | 1.36, 1.18 | [130, 82, 51] | [150, 95, 64] | [150, 95, 64] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1665 | 0.3545 | 0.1667 | 0.3542 | 1.18, 1.31 | 1.18, 1.31 | [140, 94, 65] | [154, 101, 72] | [154, 101, 73] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0517 | 0.0990 | 0.0517 | 0.0990 | 1.52, 0.57 | 1.52, 0.57 | [79, 42, 22] | [98, 52, 35] | [98, 52, 35] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0361 | 0.0544 | 0.0361 | 0.0545 | 1.10, 0.49 | 1.10, 0.49 | [80, 40, 21] | [83, 42, 28] | [83, 42, 28] |
