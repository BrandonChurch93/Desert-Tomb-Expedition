# Patches at `gallery.look`: LOOK against the still

Made by `measure_patches.py`. Luminance is linear (Rec. 709); a share is a patch over the picture's own brightest
patch of the fifteen. In `LOOK` kings, dust and the scorpion stand where the world has other things: a patch on a
hall surface can hold a part of them.

| patch | at (u, v) | LOOK lum | still lum | LOOK share | still share | still / LOOK (shares) | LOOK sRGB | still sRGB |
|---|---|---|---|---|---|---|---|---|
| floor near the camera | 0.497, 0.933 | 0.0956 | 0.0728 | 0.187 | 0.170 | 0.91 | [112, 78, 58] | [110, 62, 21] |
| floor mid-hall, among the lit torches | 0.501, 0.724 | 0.2598 | 0.1982 | 0.510 | 0.463 | 0.91 | [185, 126, 77] | [163, 111, 48] |
| floor past the lit torches | 0.502, 0.661 | 0.1192 | 0.0342 | 0.234 | 0.080 | 0.34 | [129, 85, 48] | [60, 34, 11] |
| beam underside, left, between torches 2 and 3 | 0.360, 0.195 | 0.0779 | 0.0647 | 0.153 | 0.151 | 0.99 | [112, 65, 34] | [104, 62, 27] |
| beam underside, right, between torches 2 and 3 | 0.641, 0.193 | 0.0752 | 0.0598 | 0.147 | 0.140 | 0.95 | [111, 64, 34] | [100, 59, 26] |
| beam underside, left, past the lit torches | 0.436, 0.401 | 0.0013 | 0.0053 | 0.003 | 0.012 | 4.70 | [6, 4, 4] | [24, 11, 4] |
| left wall beside torch 2 | 0.140, 0.132 | 0.1451 | 0.0588 | 0.285 | 0.137 | 0.48 | [132, 74, 25] | [98, 44, 6] |
| left wall between torches 2 and 3 | 0.253, 0.273 | 0.1182 | 0.0871 | 0.232 | 0.203 | 0.88 | [121, 68, 33] | [103, 55, 17] |
| right wall beside torch 2 | 0.861, 0.129 | 0.0807 | 0.0845 | 0.158 | 0.197 | 1.24 | [105, 64, 27] | [104, 55, 11] |
| pillar shaft at its torch, left 2 | 0.253, 0.382 | 0.3412 | 0.4284 | 0.669 | 1.000 | 1.49 | [203, 132, 80] | [183, 147, 74] |
| pillar shaft at its torch, right 3 | 0.670, 0.447 | 0.5098 | 0.3271 | 1.000 | 0.764 | 0.76 | [217, 171, 97] | [156, 112, 39] |
| pillar shaft past the lit torches, left 5 | 0.399, 0.501 | 0.1734 | 0.0970 | 0.340 | 0.226 | 0.67 | [157, 92, 34] | [118, 48, 6] |
| star ceiling over the lit torches | 0.500, 0.094 | 0.0184 | 0.0171 | 0.036 | 0.040 | 1.11 | [40, 34, 40] | [44, 27, 18] |
| plinth, left 1, face to the aisle | 0.232, 0.807 | 0.1438 | 0.0573 | 0.282 | 0.134 | 0.47 | [153, 90, 40] | [93, 60, 27] |
| far end | 0.502, 0.574 | 0.0008 | 0.0004 | 0.002 | 0.001 | 0.65 | [1, 3, 3] | [2, 1, 2] |
