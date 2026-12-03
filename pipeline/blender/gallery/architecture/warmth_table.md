# The warmth of stone at `gallery.look`: LOOK / before / now

Made by `measure_warmth.py`. Hue in degrees (0 red, 30 orange, 60 yellow) and saturation (HSV) of the median colour of each region; in brackets the
median of the pixels' own hue and saturation. lum = median linear luminance against `LOOK`'s. Pixels behind a king's box are left out.

| region | pixels | LOOK sRGB | before sRGB | now sRGB | LOOK hue | before hue | now hue | LOOK sat | before sat | now sat | before lum / LOOK | now lum / LOOK |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| floor, aisle, at the fires | 5779 | [176, 117, 73] | [174, 108, 65] | [176, 124, 88] | 26 (26) | 24 (23) | 25 (24) | 0.59 (0.59) | 0.63 (0.62) | 0.50 (0.50) | 0.90 | 1.08 |
| floor, aisle, between the fires | 20821 | [134, 88, 58] | [129, 66, 37] | [133, 81, 55] | 24 (23) | 19 (19) | 20 (20) | 0.57 (0.57) | 0.71 (0.71) | 0.59 (0.58) | 0.71 | 0.90 |
| floor, aisle, before the fires (z > -74) | 3093 | [90, 60, 42] | [105, 49, 25] | [108, 60, 37] | 22 (23) | 18 (18) | 19 (20) | 0.53 (0.53) | 0.76 (0.77) | 0.66 (0.65) | 0.94 | 1.18 |
| plinths' faces to the aisle and along the hall, among the fires | 17828 | [104, 65, 36] | [96, 54, 30] | [72, 36, 17] | 26 (24) | 22 (23) | 21 (21) | 0.65 (0.62) | 0.69 (0.67) | 0.76 (0.76) | 0.75 | 0.38 |
| plinths' tops, among the fires | 2486 | [106, 56, 22] | [78, 41, 23] | [109, 60, 34] | 24 (24) | 20 (20) | 21 (21) | 0.79 (0.76) | 0.71 (0.70) | 0.69 (0.69) | 0.56 | 1.14 |
| soffits among the fires | 19831 | [80, 42, 23] | [47, 20, 12] | [74, 33, 21] | 20 (23) | 14 (14) | 14 (14) | 0.71 (0.71) | 0.74 (0.75) | 0.72 (0.71) | 0.33 | 0.76 |

| the floor among the fires | LOOK | before | now |
|---|---|---|---|
| median luminance down the middle (within 0.7 m of the axis) over that at the sides (1.4 to 2.4 m from it) | 1.08 | 1.16 | 1.14 |
