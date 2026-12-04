# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0432 | 0.0875 | 0.0379 | 0.0798 | 1.25, 0.63 | 1.09, 0.58 | [80, 42, 23] | [92, 46, 30] | [86, 43, 28] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0056 | 0.0167 | 0.0060 | 0.0171 | 3.72, 0.74 | 3.93, 0.76 | [7, 4, 4] | [29, 13, 7] | [31, 13, 7] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0105 | 0.0679 | 0.0104 | 0.0670 | 1.12, 1.81 | 1.12, 1.79 | [28, 23, 24] | [33, 18, 38] | [33, 18, 38] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0032 | 0.0212 | 0.0033 | 0.0216 | 4.92, 12.72 | 5.09, 12.95 | [1, 2, 4] | [18, 7, 7] | [18, 7, 8] |
| floor, aisle, before the fires (z > -74) | 3056 | 0.0561 | 0.0944 | 0.0870 | 0.1609 | 0.0829 | 0.1613 | 1.55, 1.70 | 1.48, 1.71 | [91, 60, 42] | [121, 71, 45] | [119, 69, 43] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5544 | 0.2259 | 0.3111 | 0.2555 | 0.3769 | 0.2542 | 0.3749 | 1.13, 1.21 | 1.13, 1.20 | [176, 118, 74] | [178, 127, 93] | [178, 127, 93] |
| floor, aisle, between the fires | 18705 | 0.1204 | 0.2364 | 0.1271 | 0.2723 | 0.1252 | 0.2686 | 1.06, 1.15 | 1.04, 1.14 | [132, 87, 58] | [139, 87, 60] | [138, 87, 59] |
| floor, aisle, past the fires (z -86..-97) | 954 | 0.1209 | 0.1994 | 0.0794 | 0.1680 | 0.1135 | 0.2120 | 0.66, 0.84 | 0.94, 1.06 | [133, 87, 48] | [110, 70, 42] | [130, 84, 54] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0070 | 0.0269 | 0.0054 | 0.0251 | 1.70, 0.79 | 1.30, 0.73 | [23, 10, 8] | [40, 11, 5] | [31, 10, 5] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0060 | 0.0184 | 0.0046 | 0.0173 | 1.19, 0.54 | 0.91, 0.51 | [26, 11, 9] | [36, 10, 5] | [28, 8, 4] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0443 | 0.1208 | 0.0443 | 0.1211 | 1.25, 0.97 | 1.25, 0.97 | [73, 47, 17] | [97, 43, 13] | [97, 43, 13] |
| frieze, left wall, near (z over -77.35) | 2955 | 0.0323 | 0.0854 | 0.0405 | 0.1185 | 0.0418 | 0.1174 | 1.25, 1.39 | 1.29, 1.37 | [65, 45, 17] | [94, 42, 13] | [94, 42, 13] |
| frieze, left wall, among the fires past it (z -77.35..-86) | 502 | 0.0846 | 0.3688 | 0.0372 | 0.0836 | 0.0358 | 0.0808 | 0.44, 0.23 | 0.42, 0.22 | [125, 66, 30] | [80, 40, 14] | [78, 40, 14] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0058 | 0.0891 | 0.0053 | 0.0942 | 0.89, 4.67 | 0.81, 4.94 | [26, 16, 15] | [25, 14, 14] | [24, 13, 12] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.2958 | 0.6118 | 0.2957 | 0.6119 | 1.03, 0.65 | 1.03, 0.65 | [211, 124, 36] | [214, 127, 26] | [214, 128, 26] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.4968 | 0.7086 | 0.4990 | 0.7085 | 1.85, 0.74 | 1.86, 0.74 | [212, 117, 37] | [234, 178, 55] | [235, 178, 56] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 3413 | 0.1114 | 0.2690 | 0.1499 | 0.3191 | 0.1439 | 0.3169 | 1.35, 1.19 | 1.29, 1.18 | [130, 82, 51] | [150, 95, 63] | [147, 93, 61] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1576 | 0.3458 | 0.1558 | 0.3414 | 1.12, 1.28 | 1.11, 1.26 | [140, 94, 65] | [151, 98, 69] | [150, 98, 69] |
| soffits over the flames (within 0.6 m of a fire along the hall, z -76..-85.6) | 5682 | 0.0339 | 0.1730 | 0.0582 | 0.1058 | 0.0513 | 0.0955 | 1.72, 0.61 | 1.51, 0.55 | [79, 42, 22] | [105, 54, 36] | [99, 51, 33] |
| soffits between the flames (further than 1.15 m from each, z -77.35..-84.35) | 4016 | 0.0330 | 0.1116 | 0.0436 | 0.0649 | 0.0370 | 0.0555 | 1.32, 0.58 | 1.12, 0.50 | [80, 40, 21] | [92, 47, 30] | [85, 42, 27] |
