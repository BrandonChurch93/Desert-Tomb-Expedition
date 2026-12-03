# The sheets themselves at the measured points, before the light code of the world: before / now

Made by `measure_sheets.py` from the raw sheets of the bake (linear, the sum of the six torches that `LOOK` has lit; in brackets the share of "beside the flame" on the same pillar). `LOOK` holds no sheet: its column stands in `before_now_table.md` and `regions_table.md`.

| point | before (`0eeed2d`) | now |
|---|---|---|
| left 2, low shaft | 0.5320 | 0.5649 |
| left 2, beside the flame | 3.0817 (1.00) | 3.2767 (1.00) |
| left 2, mid upper shaft | 5.9989 (1.95) | 6.0643 (1.85) |
| left 2, under the capital | 5.9574 (1.93) | 5.9523 (1.82) |
| left 2, top band | 2.7643 (0.90) | 2.7918 (0.85) |
| left 2, bell | 1.5413 (0.50) | 1.2094 (0.37) |
| right 2, low shaft | 0.4065 | 0.6656 |
| right 2, beside the flame | 3.1277 (1.00) | 3.2812 (1.00) |
| right 2, mid upper shaft | 6.2810 (2.01) | 6.4168 (1.96) |
| right 2, under the capital | 6.0202 (1.92) | 6.1491 (1.87) |
| right 2, top band | 2.8818 (0.92) | 2.7351 (0.83) |
| right 2, bell | 1.3911 (0.44) | 1.3944 (0.42) |
| left 3, low shaft | 1.0808 | 1.2909 |
| left 3, beside the flame | 5.3966 (1.00) | 5.4826 (1.00) |
| left 3, mid upper shaft | 8.5112 (1.58) | 8.5704 (1.56) |
| left 3, under the capital | 8.5440 (1.58) | 8.7002 (1.59) |
| left 3, top band | 4.1486 (0.77) | 4.3019 (0.78) |
| left 3, bell | 1.8386 (0.34) | 2.0124 (0.37) |
| right 3, low shaft | 1.0857 | 1.2565 |
| right 3, beside the flame | 5.7573 (1.00) | 6.2420 (1.00) |
| right 3, mid upper shaft | 8.8373 (1.53) | 8.9998 (1.44) |
| right 3, under the capital | 8.9112 (1.55) | 9.0972 (1.46) |
| right 3, top band | 4.3245 (0.75) | 4.4984 (0.72) |
| right 3, bell | 2.0218 (0.35) | 2.1232 (0.34) |
| sand at the left wall, bay 1 | 0.0965 | 0.1625 |
| sand beside plinth left 1 | 0.7543 | 0.9064 |
| sand at the right wall, bay 1 | 0.1074 | 0.1095 |
| floor near the camera | 0.6513 | 0.5813 |
| floor mid-hall | 1.4937 | 1.5238 |
| floor past the lit | 0.1586 | 0.1841 |
| beam underside left, 2 to 3 | 3.1475 | 4.4373 |
| beam underside left, past the lit | 0.3586 | 0.6241 |
| left wall beside torch 2 | 0.6725 | 0.6858 |
| left wall between 2 and 3 | 10.4419 | 10.6311 |
| right wall beside torch 2 | 0.6912 | 1.0733 |
| shaft past the lit, left 5 | 0.3264 | 0.3685 |
| star ceiling | 2.3073 | 2.9873 |
| plinth left 1, face to the aisle | 0.4960 | 0.6482 |
| beam underside left, between torches 2 and 3 (ray up) | 2.8737 | 3.1551 |
| beam underside left, past the fires, z -90 (ray up) | 0.2360 | 0.2925 |
| frieze, left wall between pillars 2 and 3 | 1.9336 | 1.2965 |
| upper wall (blue field), left, between pillars 2 and 3 | 1.1185 | 1.1077 |
| column left 3, side to the camera, away from the flame | 0.2670 | 0.3517 |
| column left 3, side to the far end | 0.6022 | 0.6221 |
| column left 3, side to the aisle, at the flame | 12.8026 | 13.0519 |
| floor, aisle middle, z -79.1 | 1.4994 | 1.4479 |
| floor, aisle side x -2.2, z -79.1 | 1.4607 | 1.5661 |
| far floor, aisle middle, z -91 | 0.0888 | 0.1142 |
| plinth left 2, face to the aisle | 0.8322 | 1.0989 |

## King 1's five fire sheets: the mesh they are baked on, and the UV check

Made by `king_uv.py` (`public/assets/gallery/architecture/king1/model.json`); sheets `fires_left_2`, `left_3`, `left_4`, `right_2`, `right_3`, each with `modelVertices`, `modelSha256`, `uv2Sha256` in its json.

| what | value |
|---|---|
| model | `public/assets/gallery/bay1/king_left1.glb` at `9dd1e3a` (`agent/blender-gallery-bay1`) |
| vertices, triangles | 34,566, 44,740 |
| file sha256, bytes | `875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e`, 2,210,628 |
| second UV set sha256 | `7d8299fd1d67b67ccaa2e4fe44b6e95fbf08f467c0eff1b8f622c33a24bd68ef` |
| sheet | 1024 px square; 79,848 texels written by the bake of the five torches; the UV triangles cover 89,233 |
| written texels within 2 px (the bake's margin) of a UV triangle of this mesh | 1.0000 |
| the same against the mesh of `c677056` (35,547 vertices), as a control | 0.5784 |
| written texels on a UV triangle | 0.7049 |
| the triangles' texels that hold light of one torch at least | 0.6308 (the rest face away from all five) |

Vertices by file: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547 (this branch's own `bay1` folder, not changed here).
