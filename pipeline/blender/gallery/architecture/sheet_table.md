# The sheets themselves at the measured points, before the light code of the world: before / now

Made by `measure_sheets.py` from the raw sheets of the bake (linear, the sum of the six torches that `LOOK` has lit; in brackets the share of "beside the flame" on the same pillar). `LOOK` holds no sheet: its column stands in `before_now_table.md` and `regions_table.md`.

| point | before (`9e88367`) | now |
|---|---|---|
| left 2, low shaft | 0.5335 | 0.5320 |
| left 2, beside the flame | 3.0568 (1.00) | 3.0817 (1.00) |
| left 2, mid upper shaft | 5.9561 (1.95) | 5.9989 (1.95) |
| left 2, under the capital | 5.7240 (1.87) | 5.9574 (1.93) |
| left 2, top band | 2.2938 (0.75) | 2.7643 (0.90) |
| left 2, bell | 1.3405 (0.44) | 1.5413 (0.50) |
| right 2, low shaft | 0.4113 | 0.4065 |
| right 2, beside the flame | 3.1255 (1.00) | 3.1277 (1.00) |
| right 2, mid upper shaft | 6.2089 (1.99) | 6.2810 (2.01) |
| right 2, under the capital | 5.7566 (1.84) | 6.0202 (1.92) |
| right 2, top band | 2.4447 (0.78) | 2.8818 (0.92) |
| right 2, bell | 1.2270 (0.39) | 1.3911 (0.44) |
| left 3, low shaft | 1.0766 | 1.0808 |
| left 3, beside the flame | 5.4078 (1.00) | 5.3966 (1.00) |
| left 3, mid upper shaft | 8.4292 (1.56) | 8.5112 (1.58) |
| left 3, under the capital | 8.3315 (1.54) | 8.5440 (1.58) |
| left 3, top band | 3.4777 (0.64) | 4.1486 (0.77) |
| left 3, bell | 1.6980 (0.31) | 1.8386 (0.34) |
| right 3, low shaft | 1.1013 | 1.0857 |
| right 3, beside the flame | 5.6382 (1.00) | 5.7573 (1.00) |
| right 3, mid upper shaft | 8.8495 (1.57) | 8.8373 (1.53) |
| right 3, under the capital | 8.6539 (1.53) | 8.9112 (1.55) |
| right 3, top band | 3.6906 (0.65) | 4.3245 (0.75) |
| right 3, bell | 1.9160 (0.34) | 2.0218 (0.35) |
| sand at the left wall, bay 1 | 0.0863 | 0.0965 |
| sand beside plinth left 1 | 0.7180 | 0.7297 |
| sand at the right wall, bay 1 | 0.1075 | 0.1074 |
| floor near the camera | 0.6089 | 0.6513 |
| floor mid-hall | 1.4356 | 1.4937 |
| floor past the lit | 0.1343 | 0.1586 |
| beam underside left, 2 to 3 | 3.1420 | 3.1475 |
| beam underside left, past the lit | 0.3636 | 0.3586 |
| left wall beside torch 2 | 0.6288 | 0.6725 |
| left wall between 2 and 3 | 8.0060 | 10.4419 |
| right wall beside torch 2 | 0.7149 | 0.6912 |
| shaft past the lit, left 5 | 0.3368 | 0.3264 |
| star ceiling | 2.2847 | 2.3073 |
| plinth left 1, face to the aisle | 0.4867 | 0.4960 |

## King 1's five fire sheets: the mesh they are baked on, and the UV check

Made by `king_uv.py` (`public/assets/gallery/architecture/king1/model.json`); sheets `fires_left_2`, `left_3`, `left_4`, `right_2`, `right_3`, each with `modelVertices`, `modelSha256`, `uv2Sha256` in its json.

| what | value |
|---|---|
| model | `public/assets/gallery/bay1/king_left1.glb` at `9dd1e3a` (`agent/blender-gallery-bay1`) |
| vertices, triangles | 34,566, 44,740 |
| file sha256, bytes | `875b58af6cdf586d7878dca840305de0590d00c6988233d63a22e910054ec28e`, 2,210,628 |
| second UV set sha256 | `7d8299fd1d67b67ccaa2e4fe44b6e95fbf08f467c0eff1b8f622c33a24bd68ef` |
| sheet | 1024 px square; 79,961 texels written by the bake of the five torches; the UV triangles cover 89,233 |
| written texels within 2 px (the bake's margin) of a UV triangle of this mesh | 1.0000 |
| the same against the mesh of `c677056` (35,547 vertices), as a control | 0.5784 |
| written texels on a UV triangle | 0.7056 |
| the triangles' texels that hold light of one torch at least | 0.6323 (the rest face away from all five) |

Vertices by file: `9dd1e3a` 34,566; `34b5f85` 35,477; `c677056` 35,547 (this branch's own `bay1` folder, not changed here).
