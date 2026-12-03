# The sheets themselves at the measured points, before the light code of the world: before / now

Made by `measure_sheets.py` from the raw sheets of the bake (linear, the sum of the six torches that `LOOK` has lit; in brackets the share of "beside the flame" on the same pillar). `LOOK` holds no sheet: its column stands in `before_now_table.md` and `regions_table.md`.

| point | before (`41f56e5`) | now |
|---|---|---|
| left 2, low shaft | 0.5344 | 0.5335 |
| left 2, beside the flame | 3.0898 (1.00) | 3.0568 (1.00) |
| left 2, mid upper shaft | 5.9951 (1.94) | 5.9561 (1.95) |
| left 2, under the capital | 5.9039 (1.91) | 5.7240 (1.87) |
| left 2, top band | 2.7497 (0.89) | 2.2938 (0.75) |
| left 2, bell | 1.4231 (0.46) | 1.3405 (0.44) |
| right 2, low shaft | 0.3975 | 0.4113 |
| right 2, beside the flame | 3.1219 (1.00) | 3.1255 (1.00) |
| right 2, mid upper shaft | 6.2600 (2.01) | 6.2089 (1.99) |
| right 2, under the capital | 5.9945 (1.92) | 5.7566 (1.84) |
| right 2, top band | 2.8908 (0.93) | 2.4447 (0.78) |
| right 2, bell | 1.3401 (0.43) | 1.2270 (0.39) |
| left 3, low shaft | 1.0760 | 1.0766 |
| left 3, beside the flame | 5.3876 (1.00) | 5.4078 (1.00) |
| left 3, mid upper shaft | 8.4941 (1.58) | 8.4292 (1.56) |
| left 3, under the capital | 8.5268 (1.58) | 8.3315 (1.54) |
| left 3, top band | 4.0934 (0.76) | 3.4777 (0.64) |
| left 3, bell | 1.7687 (0.33) | 1.6980 (0.31) |
| right 3, low shaft | 1.1454 | 1.1013 |
| right 3, beside the flame | 5.7545 (1.00) | 5.6382 (1.00) |
| right 3, mid upper shaft | 8.8471 (1.54) | 8.8495 (1.57) |
| right 3, under the capital | 8.8910 (1.55) | 8.6539 (1.53) |
| right 3, top band | 4.3068 (0.75) | 3.6906 (0.65) |
| right 3, bell | 1.8567 (0.32) | 1.9160 (0.34) |
| sand at the left wall, bay 1 | 0.0920 | 0.0863 |
| sand beside plinth left 1 | 0.7126 | 0.7180 |
| sand at the right wall, bay 1 | 0.0868 | 0.1075 |
| floor near the camera | 0.7312 | 0.6089 |
| floor mid-hall | 1.5961 | 1.4356 |
| floor past the lit | 0.1612 | 0.1343 |
| beam underside left, 2 to 3 | 2.9936 | 3.1420 |
| beam underside left, past the lit | 0.3728 | 0.3636 |
| left wall beside torch 2 | 0.6218 | 0.6288 |
| left wall between 2 and 3 | 10.4178 | 8.0060 |
| right wall beside torch 2 | 0.6911 | 0.7149 |
| shaft past the lit, left 5 | 0.3111 | 0.3368 |
| star ceiling | 2.2768 | 2.2847 |
| plinth left 1, face to the aisle | 0.5067 | 0.4867 |

## King 1's five fire sheets: the mesh they are baked on, and the UV check

Made by `king_uv.py` (`public/assets/gallery/architecture/king1/model.json`); sheets `fires_left_2`, `left_3`, `left_4`, `right_2`, `right_3`, each with `modelVertices`, `modelSha256`, `uv2Sha256` in its json.

| what | value |
|---|---|
| model | `public/assets/gallery/bay1/king_left1.glb` at `9dd1e3a` (`agent/blender-gallery-bay1`) |
| vertices, triangles | 34,566, 44,740 |
| file sha256, bytes | `875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e`, 2,210,628 |
| second UV set sha256 | `7d8299fd1d67b67ccaa2e4fe44b6e95fbf08f467c0eff1b8f622c33a24bd68ef` |
| sheet | 1024 px square; 80,004 texels written by the bake of the five torches; the UV triangles cover 89,233 |
| written texels within 2 px (the bake's margin) of a UV triangle of this mesh | 1.0000 |
| the same against the mesh of `c677056` (35,547 vertices), as a control | 0.5789 |
| written texels on a UV triangle | 0.7059 |
| the triangles' texels that hold light of one torch at least | 0.6329 (the rest face away from all five) |

Vertices by file: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547 (this branch's own `bay1` folder, not changed here).
