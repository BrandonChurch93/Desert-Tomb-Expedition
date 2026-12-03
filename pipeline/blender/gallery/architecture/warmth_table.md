# The warmth of stone at `gallery.look`: LOOK / before / now

Made by `measure_warmth.py`. Hue in degrees (0 red, 30 orange, 60 yellow) and saturation (HSV) of the median colour of each region; in brackets the
median of the pixels' own hue and saturation. lum = median linear luminance against `LOOK`'s. Pixels behind a king's box are left out.

| region | pixels | LOOK sRGB | before sRGB | now sRGB | LOOK hue | before hue | now hue | LOOK sat | before sat | now sat | before lum / LOOK | now lum / LOOK |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| floor, aisle, at the fires | 5779 | [176, 117, 73] | [176, 115, 55] | [177, 116, 56] | 26 (26) | 30 (30) | 30 (30) | 0.59 (0.59) | 0.69 (0.68) | 0.68 (0.68) | 0.97 | 0.98 |
| floor, aisle, between the fires | 20821 | [134, 88, 58] | [135, 75, 32] | [136, 76, 32] | 24 (23) | 25 (25) | 25 (25) | 0.57 (0.57) | 0.76 (0.77) | 0.76 (0.76) | 0.83 | 0.85 |
| floor, aisle, before the fires (z > -74) | 3093 | [90, 60, 42] | [110, 55, 21] | [111, 56, 21] | 22 (23) | 23 (23) | 23 (23) | 0.53 (0.53) | 0.81 (0.81) | 0.81 (0.81) | 1.10 | 1.11 |
| plinths' faces to the aisle and along the hall, among the fires | 17828 | [104, 65, 36] | [84, 40, 12] | [93, 47, 14] | 26 (24) | 23 (24) | 25 (26) | 0.65 (0.62) | 0.86 (0.86) | 0.85 (0.84) | 0.49 | 0.63 |
| plinths' tops, among the fires | 2486 | [106, 56, 22] | [124, 74, 32] | [96, 55, 24] | 24 (24) | 27 (27) | 26 (26) | 0.79 (0.76) | 0.74 (0.74) | 0.75 (0.75) | 1.60 | 0.91 |
| soffits among the fires | 19831 | [80, 42, 23] | [80, 39, 17] | [80, 39, 17] | 20 (23) | 21 (21) | 21 (21) | 0.71 (0.71) | 0.79 (0.79) | 0.79 (0.79) | 0.92 | 0.94 |

| the floor among the fires | LOOK | before | now |
|---|---|---|---|
| median luminance down the middle (within 0.7 m of the axis) over that at the sides (1.4 to 2.4 m from it) | 1.08 | 1.08 | 1.13 |
