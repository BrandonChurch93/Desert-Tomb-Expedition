# Patches at `gallery.look`: LOOK against the still

Made by `measure_patches.py`. Luminance is linear (Rec. 709); a share is a patch over the picture's own brightest
patch of the fifteen. In `LOOK` kings, dust and the scorpion stand where the world has other things: a patch on a
hall surface can hold a part of them.

| patch | at (u, v) | LOOK lum | still lum | LOOK share | still share | still / LOOK (shares) | LOOK sRGB | still sRGB |
|---|---|---|---|---|---|---|---|---|
| floor near the camera | 0.497, 0.933 | 0.0956 | 0.0685 | 0.187 | 0.160 | 0.85 | [112, 78, 58] | [110, 59, 20] |
| floor mid-hall, among the lit torches | 0.501, 0.724 | 0.2598 | 0.1881 | 0.510 | 0.438 | 0.86 | [185, 126, 77] | [163, 107, 46] |
| floor past the lit torches | 0.502, 0.661 | 0.1192 | 0.0331 | 0.234 | 0.077 | 0.33 | [129, 85, 48] | [61, 32, 11] |
| beam underside, left, between torches 2 and 3 | 0.360, 0.195 | 0.0779 | 0.0768 | 0.153 | 0.179 | 1.17 | [112, 65, 34] | [116, 66, 26] |
| beam underside, right, between torches 2 and 3 | 0.641, 0.193 | 0.0752 | 0.0743 | 0.147 | 0.173 | 1.17 | [111, 64, 34] | [114, 65, 26] |
| beam underside, left, past the lit torches | 0.436, 0.401 | 0.0013 | 0.0053 | 0.003 | 0.012 | 4.74 | [6, 4, 4] | [27, 10, 3] |
| left wall beside torch 2 | 0.140, 0.132 | 0.1451 | 0.0634 | 0.285 | 0.148 | 0.52 | [132, 74, 25] | [101, 50, 5] |
| left wall between torches 2 and 3 | 0.253, 0.273 | 0.1182 | 0.0965 | 0.232 | 0.225 | 0.97 | [121, 68, 33] | [120, 64, 22] |
| right wall beside torch 2 | 0.861, 0.129 | 0.0807 | 0.0804 | 0.158 | 0.187 | 1.18 | [105, 64, 27] | [106, 49, 7] |
| pillar shaft at its torch, left 2 | 0.253, 0.382 | 0.3412 | 0.4297 | 0.669 | 1.000 | 1.49 | [203, 132, 80] | [179, 146, 94] |
| pillar shaft at its torch, right 3 | 0.670, 0.447 | 0.5098 | 0.3392 | 1.000 | 0.789 | 0.79 | [217, 171, 97] | [158, 117, 51] |
| pillar shaft past the lit torches, left 5 | 0.399, 0.501 | 0.1734 | 0.1022 | 0.340 | 0.238 | 0.70 | [157, 92, 34] | [119, 49, 7] |
| star ceiling over the lit torches | 0.500, 0.094 | 0.0184 | 0.0344 | 0.036 | 0.080 | 2.21 | [40, 34, 40] | [53, 39, 65] |
| plinth, left 1, face to the aisle | 0.232, 0.807 | 0.1438 | 0.0229 | 0.282 | 0.053 | 0.19 | [153, 90, 40] | [65, 34, 11] |
| far end | 0.502, 0.574 | 0.0008 | 0.0004 | 0.002 | 0.001 | 0.62 | [1, 3, 3] | [2, 1, 2] |
