# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0474 | 0.0996 | 0.0370 | 0.0802 | 1.37, 0.72 | 1.07, 0.58 | [80, 42, 23] | [95, 49, 33] | [84, 43, 28] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0068 | 0.0210 | 0.0015 | 0.0038 | 4.50, 0.93 | 0.98, 0.17 | [7, 4, 4] | [33, 15, 8] | [9, 4, 2] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0132 | 0.0769 | 0.0114 | 0.0828 | 1.41, 2.06 | 1.21, 2.21 | [28, 23, 24] | [37, 21, 42] | [32, 19, 44] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0037 | 0.0252 | 0.0009 | 0.0045 | 5.70, 15.10 | 1.36, 2.69 | [1, 2, 4] | [19, 8, 10] | [5, 2, 3] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0937 | 0.1797 | 0.0890 | 0.1728 | 1.67, 1.90 | 1.59, 1.83 | [91, 60, 42] | [125, 74, 47] | [122, 71, 46] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2826 | 0.4061 | 0.2619 | 0.3853 | 1.25, 1.31 | 1.16, 1.24 | [176, 118, 74] | [185, 134, 99] | [180, 129, 97] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1415 | 0.2997 | 0.1345 | 0.2738 | 1.18, 1.27 | 1.12, 1.16 | [132, 87, 58] | [145, 93, 64] | [142, 90, 63] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.1487 | 0.2518 | 0.0759 | 0.1770 | 1.23, 1.26 | 0.63, 0.89 | [133, 87, 48] | [145, 97, 59] | [111, 67, 45] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0055 | 0.0278 | 0.0034 | 0.0174 | 1.34, 0.81 | 0.83, 0.51 | [23, 10, 8] | [31, 10, 5] | [22, 7, 3] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0060 | 0.0209 | 0.0037 | 0.0204 | 1.19, 0.61 | 0.73, 0.60 | [26, 11, 9] | [31, 12, 5] | [23, 7, 4] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0391 | 0.0986 | 0.0309 | 0.0779 | 1.10, 0.79 | 0.87, 0.63 | [73, 47, 17] | [87, 41, 12] | [78, 35, 10] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0345 | 0.0787 | 0.0258 | 0.0657 | 1.07, 0.92 | 0.80, 0.77 | [65, 45, 17] | [80, 38, 11] | [72, 33, 9] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0257 | 0.0788 | 0.0244 | 0.0746 | 0.30, 0.21 | 0.29, 0.20 | [125, 66, 30] | [60, 33, 11] | [58, 32, 10] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0061 | 0.1029 | 0.0038 | 0.0830 | 0.93, 5.39 | 0.57, 4.35 | [26, 16, 15] | [25, 16, 14] | [18, 10, 10] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.1763 | 0.4461 | 0.1609 | 0.4155 | 0.61, 0.48 | 0.56, 0.44 | [211, 124, 36] | [186, 89, 13] | [181, 83, 12] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3200 | 0.5525 | 0.3008 | 0.5395 | 1.19, 0.58 | 1.12, 0.57 | [212, 117, 37] | [214, 136, 31] | [211, 131, 32] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1624 | 0.3498 | 0.1516 | 0.3210 | 1.46, 1.30 | 1.36, 1.19 | [130, 82, 51] | [154, 99, 66] | [150, 95, 64] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1755 | 0.3751 | 0.1665 | 0.3545 | 1.25, 1.39 | 1.18, 1.31 | [140, 94, 65] | [157, 104, 74] | [154, 101, 72] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0642 | 0.1184 | 0.0517 | 0.0990 | 1.89, 0.68 | 1.52, 0.57 | [79, 42, 22] | [109, 58, 39] | [98, 52, 35] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0463 | 0.0695 | 0.0361 | 0.0544 | 1.41, 0.62 | 1.10, 0.49 | [80, 40, 21] | [94, 49, 32] | [83, 42, 28] |
