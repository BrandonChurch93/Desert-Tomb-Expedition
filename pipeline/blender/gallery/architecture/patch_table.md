# Patches at `gallery.look`: LOOK against the still

Made by `measure_patches.py`. Luminance is linear (Rec. 709); a share is a patch over the picture's own brightest
patch of the fifteen. In `LOOK` kings, dust and the scorpion stand where the world has other things: a patch on a
hall surface can hold a part of them.

| patch | at (u, v) | LOOK lum | still lum | LOOK share | still share | still / LOOK (shares) | LOOK sRGB | still sRGB |
|---|---|---|---|---|---|---|---|---|
| floor near the camera | 0.497, 0.933 | 0.0956 | 0.0827 | 0.187 | 0.199 | 1.06 | [112, 78, 58] | [109, 70, 35] |
| floor mid-hall, among the lit torches | 0.501, 0.724 | 0.2598 | 0.2251 | 0.510 | 0.541 | 1.06 | [185, 126, 77] | [161, 122, 72] |
| floor past the lit torches | 0.502, 0.661 | 0.1192 | 0.0382 | 0.234 | 0.092 | 0.39 | [129, 85, 48] | [58, 38, 19] |
| beam underside, left, between torches 2 and 3 | 0.360, 0.195 | 0.0779 | 0.0655 | 0.153 | 0.157 | 1.03 | [112, 65, 34] | [104, 63, 28] |
| beam underside, right, between torches 2 and 3 | 0.641, 0.193 | 0.0752 | 0.0600 | 0.147 | 0.144 | 0.98 | [111, 64, 34] | [100, 60, 27] |
| beam underside, left, past the lit torches | 0.436, 0.401 | 0.0013 | 0.0055 | 0.003 | 0.013 | 5.00 | [6, 4, 4] | [24, 12, 4] |
| left wall beside torch 2 | 0.140, 0.132 | 0.1451 | 0.0628 | 0.285 | 0.151 | 0.53 | [132, 74, 25] | [97, 46, 7] |
| left wall between torches 2 and 3 | 0.253, 0.273 | 0.1182 | 0.0809 | 0.232 | 0.194 | 0.84 | [121, 68, 33] | [105, 53, 14] |
| right wall beside torch 2 | 0.861, 0.129 | 0.0807 | 0.0906 | 0.158 | 0.218 | 1.37 | [105, 64, 27] | [105, 59, 12] |
| pillar shaft at its torch, left 2 | 0.253, 0.382 | 0.3412 | 0.4162 | 0.669 | 1.000 | 1.49 | [203, 132, 80] | [182, 145, 72] |
| pillar shaft at its torch, right 3 | 0.670, 0.447 | 0.5098 | 0.3163 | 1.000 | 0.760 | 0.76 | [217, 171, 97] | [155, 110, 38] |
| pillar shaft past the lit torches, left 5 | 0.399, 0.501 | 0.1734 | 0.0959 | 0.340 | 0.230 | 0.68 | [157, 92, 34] | [119, 47, 6] |
| star ceiling over the lit torches | 0.500, 0.094 | 0.0184 | 0.0163 | 0.036 | 0.039 | 1.09 | [40, 34, 40] | [43, 26, 18] |
| plinth, left 1, face to the aisle | 0.232, 0.807 | 0.1438 | 0.0527 | 0.282 | 0.127 | 0.45 | [153, 90, 40] | [90, 57, 25] |
| far end | 0.502, 0.574 | 0.0008 | 0.0004 | 0.002 | 0.001 | 0.67 | [1, 3, 3] | [2, 1, 2] |
