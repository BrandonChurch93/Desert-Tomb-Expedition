# The broken plinth: what makes its sides blotched (measure_break.py)

| measure | broken plinth (left 3) | whole plinth (left 2) |
|---|---|---|
| triangles; area of stone, m2 | 2920; 9.50 | 30; 5.73 |
| triangles of the break; their area, m2; the square they share in the chart, m2 | 2390; 8.03; 1.44 | none |
| one texel of the light's sheet, mm of the chart | 66 | 66 |
| texels of the sheet under the part | 2182 | 1252 |
| of these, under more than one triangle | 48 | 0 |
| of these, under triangles more than 30 degrees apart | 5 (0.00) | 0 (0.00) |
| most triangles under one texel | 2 | 0 |
| the sheet's light there, six LOOK torches: p5 / median / p95 (p95 over p5) | 0.0000 / 0.0000 / 1.9943 (1994348.8) | 0.0000 / 0.7766 / 2.5728 (2572788.3) |

| the maps (353 px to the metre) | the break's square | a hewn side | the top |
|---|---|---|---|
| albedo, linear: p5 / median / p95 (p95 over p5) | 0.1661 / 0.2473 / 0.3432 (2.1) | 0.2718 / 0.4850 / 0.6976 (2.6) | 0.1084 / 0.1379 / 0.1659 (1.5) |
| normal map, tilt from the face, degrees: median / p95 | 11.1 / 22.4 | 4.7 / 11.9 | 4.7 / 11.9 |

The break's own triangles against the nearest axis: median 16.9, p95 42.2 degrees (2390 triangles).

| the top's cut of `plinth_normal.png` | before (`dcc68fe`) | now |
|---|---|---|
| share of the energy at the strokes' wave (pitch 39 mm, slant 28.5 degrees) | 0.0592 | 0.0016 |
| tilt from the face, degrees: median / p95 | 50.2 / 69.6 | 4.7 / 11.9 |
