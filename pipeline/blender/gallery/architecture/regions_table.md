# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0318 | 0.0554 | 0.0324 | 0.0560 | 0.92, 0.40 | 0.94, 0.41 | [80, 42, 23] | [80, 39, 17] | [80, 39, 17] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0031 | 0.0184 | 0.0033 | 0.0191 | 2.02, 0.81 | 2.17, 0.84 | [7, 4, 4] | [20, 7, 3] | [20, 8, 3] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0078 | 0.0469 | 0.0080 | 0.0482 | 0.84, 1.25 | 0.85, 1.29 | [28, 23, 24] | [30, 16, 19] | [31, 17, 20] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0012 | 0.0122 | 0.0012 | 0.0122 | 1.83, 7.28 | 1.86, 7.31 | [1, 2, 4] | [8, 3, 3] | [8, 3, 3] |
| floor, aisle, before the fires (z > -74) | 3093 | 0.0559 | 0.0943 | 0.0614 | 0.1125 | 0.0623 | 0.1139 | 1.10, 1.19 | 1.11, 1.21 | [90, 60, 42] | [110, 55, 21] | [111, 56, 21] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5779 | 0.2249 | 0.3104 | 0.2175 | 0.3167 | 0.2211 | 0.3243 | 0.97, 1.02 | 0.98, 1.05 | [176, 117, 73] | [176, 115, 55] | [177, 116, 56] |
| floor, aisle, between the fires | 20821 | 0.1237 | 0.2404 | 0.1029 | 0.2419 | 0.1053 | 0.2459 | 0.83, 1.01 | 0.85, 1.02 | [134, 88, 58] | [135, 75, 32] | [136, 76, 32] |
| floor, aisle, past the fires (z -86..-97) | 1072 | 0.1184 | 0.1991 | 0.0344 | 0.1408 | 0.0356 | 0.1433 | 0.29, 0.71 | 0.30, 0.72 | [133, 86, 48] | [80, 43, 16] | [81, 44, 16] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0033 | 0.0197 | 0.0032 | 0.0193 | 0.80, 0.57 | 0.78, 0.56 | [23, 10, 8] | [25, 5, 2] | [25, 4, 2] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0012 | 0.0071 | 0.0013 | 0.0070 | 0.25, 0.21 | 0.25, 0.20 | [26, 11, 9] | [11, 2, 1] | [11, 2, 1] |
