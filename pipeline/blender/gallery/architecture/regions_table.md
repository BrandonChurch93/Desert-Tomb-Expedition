# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0165 | 0.0280 | 0.0108 | 0.0204 | 0.48, 0.20 | 0.31, 0.15 | [80, 42, 23] | [61, 23, 6] | [46, 20, 6] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0015 | 0.0087 | 0.0016 | 0.0079 | 0.96, 0.39 | 1.06, 0.35 | [7, 4, 4] | [12, 3, 1] | [11, 4, 1] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0035 | 0.0354 | 0.0045 | 0.0398 | 0.37, 0.94 | 0.48, 1.06 | [28, 23, 24] | [15, 8, 13] | [19, 10, 17] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0008 | 0.0074 | 0.0011 | 0.0089 | 1.16, 4.43 | 1.63, 5.32 | [1, 2, 4] | [4, 2, 2] | [5, 2, 2] |
| floor, aisle, before the fires (z > -74) | 3093 | 0.0559 | 0.0943 | 0.0515 | 0.0990 | 0.0521 | 0.1095 | 0.92, 1.05 | 0.93, 1.16 | [90, 60, 42] | [104, 48, 15] | [105, 49, 15] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5779 | 0.2249 | 0.3104 | 0.1801 | 0.2772 | 0.1821 | 0.2853 | 0.80, 0.89 | 0.81, 0.92 | [176, 117, 73] | [169, 102, 41] | [169, 102, 41] |
| floor, aisle, between the fires | 20821 | 0.1237 | 0.2404 | 0.0858 | 0.2013 | 0.0863 | 0.1981 | 0.69, 0.84 | 0.70, 0.82 | [134, 88, 58] | [129, 66, 23] | [129, 66, 23] |
| floor, aisle, past the fires (z -86..-97) | 1072 | 0.1184 | 0.1991 | 0.0299 | 0.1173 | 0.0308 | 0.1208 | 0.25, 0.59 | 0.26, 0.61 | [133, 86, 48] | [76, 39, 13] | [75, 40, 13] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0019 | 0.0145 | 0.0023 | 0.0165 | 0.47, 0.42 | 0.55, 0.48 | [23, 10, 8] | [19, 2, 1] | [21, 3, 1] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0008 | 0.0051 | 0.0008 | 0.0046 | 0.16, 0.15 | 0.16, 0.13 | [26, 11, 9] | [7, 1, 0] | [8, 1, 0] |
| frieze, both walls, among the fires (y +0.95..+2.0) | 6746 | 0.0356 | 0.1242 | 0.0142 | 0.0383 | 0.0193 | 0.0546 | 0.40, 0.31 | 0.54, 0.44 | [73, 47, 17] | [52, 13, 2] | [68, 20, 3] |
| upper walls (blue field, y -0.5..+0.95), among the fires | 2619 | 0.0065 | 0.0191 | 0.0035 | 0.0817 | 0.0019 | 0.0298 | 0.54, 4.28 | 0.29, 1.56 | [26, 16, 15] | [15, 9, 15] | [10, 5, 5] |
| columns' sides to the camera, away from the flame (shaft, y -2..0), pillars 2 to 4 | 4376 | 0.2879 | 0.9364 | 0.0744 | 0.5429 | 0.0813 | 0.5433 | 0.26, 0.58 | 0.28, 0.58 | [211, 124, 36] | [136, 48, 2] | [141, 51, 2] |
| columns' sides to the aisle (shaft, y -2..0), pillars 2 to 4 | 5678 | 0.2688 | 0.9515 | 0.3639 | 0.6866 | 0.3693 | 0.6872 | 1.35, 0.72 | 1.37, 0.72 | [212, 117, 37] | [220, 148, 24] | [220, 149, 25] |
| floor, aisle sides (1.6 to 2.6 m from the middle), among the fires | 9511 | 0.1215 | 0.2679 | 0.0970 | 0.2390 | 0.0983 | 0.2395 | 0.80, 0.89 | 0.81, 0.89 | [136, 86, 52] | [133, 72, 27] | [133, 73, 27] |
| floor, aisle middle (to 0.8 m), among the fires | 10618 | 0.1409 | 0.2708 | 0.1109 | 0.2524 | 0.1123 | 0.2589 | 0.79, 0.93 | 0.80, 0.96 | [140, 94, 65] | [143, 76, 28] | [143, 77, 28] |
