# The sheets themselves at the measured points, before the light code of the world: before / now

Made by `measure_sheets.py` from the raw sheets of the bake (linear, the sum of the six torches that `LOOK` has lit; in brackets the share of "beside the flame" on the same pillar). `LOOK` holds no sheet: its column stands in `before_now_table.md` and `regions_table.md`.

| point | before (`b72cf51`) | now |
|---|---|---|
| left 2, low shaft | 0.5796 | 0.5344 |
| left 2, beside the flame | 3.1542 (1.00) | 3.0898 (1.00) |
| left 2, mid upper shaft | 6.0535 (1.92) | 5.9951 (1.94) |
| left 2, under the capital | 6.1878 (1.96) | 5.9039 (1.91) |
| left 2, top band | 3.2452 (1.03) | 2.7497 (0.89) |
| left 2, bell | 1.5761 (0.50) | 1.4231 (0.46) |
| right 2, low shaft | 0.4588 | 0.3975 |
| right 2, beside the flame | 3.1643 (1.00) | 3.1219 (1.00) |
| right 2, mid upper shaft | 6.3520 (2.01) | 6.2600 (2.01) |
| right 2, under the capital | 6.2714 (1.98) | 5.9945 (1.92) |
| right 2, top band | 3.3851 (1.07) | 2.8908 (0.93) |
| right 2, bell | 1.5578 (0.49) | 1.3401 (0.43) |
| left 3, low shaft | 1.1498 | 1.0760 |
| left 3, beside the flame | 5.4059 (1.00) | 5.3876 (1.00) |
| left 3, mid upper shaft | 8.6256 (1.60) | 8.4941 (1.58) |
| left 3, under the capital | 8.8268 (1.63) | 8.5268 (1.58) |
| left 3, top band | 4.7730 (0.88) | 4.0934 (0.76) |
| left 3, bell | 1.9939 (0.37) | 1.7687 (0.33) |
| right 3, low shaft | 1.2178 | 1.1454 |
| right 3, beside the flame | 5.8172 (1.00) | 5.7545 (1.00) |
| right 3, mid upper shaft | 9.0182 (1.55) | 8.8471 (1.54) |
| right 3, under the capital | 9.1233 (1.57) | 8.8910 (1.55) |
| right 3, top band | 5.0191 (0.86) | 4.3068 (0.75) |
| right 3, bell | 2.0819 (0.36) | 1.8567 (0.32) |
| sand at the left wall, bay 1 | 0.0969 | 0.0920 |
| sand beside plinth left 1 | 0.7297 | 0.7126 |
| sand at the right wall, bay 1 | 0.1006 | 0.0868 |
| floor near the camera | 0.6631 | 0.7312 |
| floor mid-hall | 1.5371 | 1.5961 |
| floor past the lit | 0.1728 | 0.1612 |
| beam underside left, 2 to 3 | 3.1461 | 2.9936 |
| beam underside left, past the lit | 0.3632 | 0.3728 |
| left wall beside torch 2 | 0.6366 | 0.6218 |
| left wall between 2 and 3 | 11.9494 | 10.4178 |
| right wall beside torch 2 | 0.7598 | 0.6911 |
| shaft past the lit, left 5 | 0.3565 | 0.3111 |
| star ceiling | 2.5487 | 2.2768 |
| plinth left 1, face to the aisle | 0.5567 | 0.5067 |

## King 1's five fire sheets: the mesh they are baked on, and the UV check

Made by `king_uv.py` (`public/assets/gallery/architecture/king1/model.json`); sheets `fires_left_2`, `left_3`, `left_4`, `right_2`, `right_3`, each with `modelVertices`, `modelSha256`, `uv2Sha256` in its json.

| what | value |
|---|---|
| model | `public/assets/gallery/bay1/king_left1.glb` at `9dd1e3a` (`agent/blender-gallery-bay1`) |
| vertices, triangles | 34,566, 44,740 |
| file sha256, bytes | `875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e`, 2,210,628 |
| second UV set sha256 | `7d8299fd1d67b67ccaa2e4fe44b6e95fbf08f467c0eff1b8f622c33a24bd68ef` |
| sheet | 1024 px square; 80,056 texels written by the bake of the five torches; the UV triangles cover 89,233 |
| written texels within 2 px (the bake's margin) of a UV triangle of this mesh | 1.0000 |
| the same against the mesh of `c677056` (35,547 vertices), as a control | 0.5785 |
| written texels on a UV triangle | 0.7059 |
| the triangles' texels that hold light of one torch at least | 0.6333 (the rest face away from all five) |

Vertices by file: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547 (this branch's own `bay1` folder, not changed here).
