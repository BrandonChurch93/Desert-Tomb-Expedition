# Large regions at `gallery.look`: LOOK / before / now

Made by `measure_regions.py`. Linear luminance (Rec. 709) over every fourth pixel each way whose ray from the layout's camera meets the surface;
pixels behind a king's box are left out. med = median, p95 = 95th percentile, sRGB = the median colour. In `LOOK` haze, dust, arms and the scorpion stand in some of these pixels.

| region | pixels | LOOK med | LOOK p95 | before med | before p95 | now med | now p95 | before / LOOK med, p95 | now / LOOK med, p95 | LOOK sRGB | before sRGB | now sRGB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| soffits among the fires (z -74..-86) | 19831 | 0.0346 | 0.1379 | 0.0688 | 0.1093 | 0.0272 | 0.0465 | 1.99, 0.79 | 0.79, 0.34 | [80, 42, 23] | [106, 65, 29] | [66, 40, 19] |
| soffits past the fires (z -86..-97) | 1811 | 0.0015 | 0.0226 | 0.0072 | 0.0371 | 0.0037 | 0.0169 | 4.75, 1.64 | 2.47, 0.75 | [7, 4, 4] | [32, 17, 6] | [20, 10, 4] |
| beams' inner faces among the fires | 3893 | 0.0094 | 0.0374 | 0.0114 | 0.1891 | 0.0096 | 0.0488 | 1.22, 5.05 | 1.02, 1.31 | [28, 23, 24] | [38, 21, 29] | [35, 19, 24] |
| beams' inner faces past the fires | 571 | 0.0007 | 0.0017 | 0.0028 | 0.0587 | 0.0017 | 0.0144 | 4.32, 35.14 | 2.57, 8.62 | [1, 2, 4] | [17, 7, 5] | [11, 4, 4] |
| floor, aisle, before the fires (z > -74) | 3093 | 0.0559 | 0.0943 | 0.0908 | 0.1424 | 0.0488 | 0.0794 | 1.62, 1.51 | 0.87, 0.84 | [90, 60, 42] | [118, 76, 36] | [90, 54, 24] |
| floor, aisle, at the fires (within 0.9 m of a fire along the hall) | 5779 | 0.2249 | 0.3104 | 0.2869 | 0.3772 | 0.1831 | 0.2582 | 1.28, 1.22 | 0.81, 0.83 | [176, 117, 73] | [178, 139, 84] | [152, 111, 62] |
| floor, aisle, between the fires | 20821 | 0.1237 | 0.2404 | 0.1444 | 0.3150 | 0.0827 | 0.2031 | 1.17, 1.31 | 0.67, 0.84 | [134, 88, 58] | [140, 97, 52] | [111, 73, 36] |
| floor, aisle, past the fires (z -86..-97) | 1072 | 0.1184 | 0.1991 | 0.0276 | 0.1546 | 0.0154 | 0.0892 | 0.23, 0.78 | 0.13, 0.45 | [133, 86, 48] | [65, 41, 20] | [48, 29, 13] |
| left wall's lower band, among the fires (dado and bands, to 1.68 m) | 1099 | 0.0041 | 0.0342 | 0.0171 | 0.4352 | 0.0061 | 0.0260 | 4.15, 12.72 | 1.49, 0.76 | [23, 10, 8] | [69, 13, 4] | [36, 9, 3] |
| right wall's lower band, among the fires | 984 | 0.0050 | 0.0343 | 0.0047 | 0.2958 | 0.0024 | 0.0093 | 0.94, 8.63 | 0.47, 0.27 | [26, 11, 9] | [32, 5, 2] | [19, 4, 1] |
