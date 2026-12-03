# The sheets themselves at the measured points, before the light code of the world: before / now

Made by `measure_sheets.py` from the raw sheets of the bake (linear, the sum of the six torches that `LOOK` has lit; in brackets the share of "beside the flame" on the same pillar). `LOOK` holds no sheet: its column stands in `before_now_table.md` and `regions_table.md`.

| point | before (`d00abea`) | now |
|---|---|---|
| left 2, low shaft | 0.5649 | 0.7342 |
| left 2, beside the flame | 3.2767 (1.00) | 3.2854 (1.00) |
| left 2, mid upper shaft | 6.0643 (1.85) | 6.3272 (1.93) |
| left 2, under the capital | 5.9523 (1.82) | 6.6323 (2.02) |
| left 2, top band | 2.7918 (0.85) | 4.2187 (1.28) |
| left 2, bell | 1.2094 (0.37) | 3.0734 (0.94) |
| right 2, low shaft | 0.6656 | 0.7495 |
| right 2, beside the flame | 3.2812 (1.00) | 3.3168 (1.00) |
| right 2, mid upper shaft | 6.4168 (1.96) | 6.7528 (2.04) |
| right 2, under the capital | 6.1491 (1.87) | 6.8482 (2.06) |
| right 2, top band | 2.7351 (0.83) | 4.1283 (1.24) |
| right 2, bell | 1.3944 (0.42) | 3.2549 (0.98) |
| left 3, low shaft | 1.2909 | 1.2401 |
| left 3, beside the flame | 5.4826 (1.00) | 5.7442 (1.00) |
| left 3, mid upper shaft | 8.5704 (1.56) | 8.9261 (1.55) |
| left 3, under the capital | 8.7002 (1.59) | 9.1144 (1.59) |
| left 3, top band | 4.3019 (0.78) | 6.0086 (1.05) |
| left 3, bell | 2.0124 (0.37) | 3.4728 (0.60) |
| right 3, low shaft | 1.2565 | 1.3105 |
| right 3, beside the flame | 6.2420 (1.00) | 6.5423 (1.00) |
| right 3, mid upper shaft | 8.9998 (1.44) | 9.3037 (1.42) |
| right 3, under the capital | 9.0972 (1.46) | 9.6604 (1.48) |
| right 3, top band | 4.4984 (0.72) | 6.4366 (0.98) |
| right 3, bell | 2.1232 (0.34) | 3.6039 (0.55) |
| sand at the left wall, bay 1 | 0.1625 | 0.1653 |
| sand beside plinth left 1 | 0.9064 | 0.9889 |
| sand at the right wall, bay 1 | 0.1095 | 0.1611 |
| floor near the camera | 0.5813 | 0.6609 |
| floor mid-hall | 1.5238 | 1.7921 |
| floor past the lit | 0.1841 | 0.2302 |
| beam underside left, 2 to 3 | 4.4373 | 4.3817 |
| beam underside left, past the lit | 0.6241 | 0.4910 |
| left wall beside torch 2 | 0.6858 | 0.9151 |
| left wall between 2 and 3 | 10.6311 | 12.8631 |
| right wall beside torch 2 | 1.0733 | 1.3216 |
| shaft past the lit, left 5 | 0.3685 | 0.4589 |
| star ceiling | 2.9873 | 3.5110 |
| plinth left 1, face to the aisle | 0.6482 | 0.7352 |
| beam underside left, between torches 2 and 3 (ray up) | 3.1551 | 3.8870 |
| beam underside left, over torch 3 (ray up) | 3.7231 | 8.1262 |
| beam underside left, over torch 3, at the wall side (ray up) | 0.3456 | 0.4453 |
| beam underside left, past the fires, z -90 (ray up) | 0.2925 | 0.2748 |
| frieze, left wall between pillars 2 and 3 | 1.2965 | 1.3999 |
| upper wall (blue field), left, between pillars 2 and 3 | 1.1077 | 1.2697 |
| column left 3, side to the camera, away from the flame | 0.3517 | 0.4165 |
| column left 3, side to the far end | 0.6221 | 0.6923 |
| column left 3, side to the aisle, at the flame | 13.0519 | 13.2549 |
| floor, aisle middle, z -79.1 | 1.4479 | 1.6133 |
| floor, aisle side x -2.2, z -79.1 | 1.5661 | 1.7772 |
| far floor, aisle middle, z -91 | 0.1142 | 0.1942 |
| plinth left 2, face to the aisle | 1.0989 | 1.2775 |

## King 1's five fire sheets: the mesh they are baked on, and the UV check

Made by `king_uv.py` (`public/assets/gallery/architecture/king1/model.json`); sheets `fires_left_2`, `left_3`, `left_4`, `right_2`, `right_3`, each with `modelVertices`, `modelSha256`, `uv2Sha256` in its json.

| what | value |
|---|---|
| model | `public/assets/gallery/bay1/king_left1.glb` at `9dd1e3a` (`agent/blender-gallery-bay1`) |
| vertices, triangles | 34,566, 44,740 |
| file sha256, bytes | `875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e`, 2,210,628 |
| second UV set sha256 | `7d8299fd1d67b67ccaa2e4fe44b6e95fbf08f467c0eff1b8f622c33a24bd68ef` |
| sheet | 1024 px square; 77,968 texels written by the bake of the five torches; the UV triangles cover 89,233 |
| written texels within 2 px (the bake's margin) of a UV triangle of this mesh | 1.0000 |
| the same against the mesh of `c677056` (35,547 vertices), as a control | 0.5790 |
| written texels on a UV triangle | 0.7039 |
| the triangles' texels that hold light of one torch at least | 0.6150 (the rest face away from all five) |

Vertices by file: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547 (this branch's own `bay1` folder, not changed here).
