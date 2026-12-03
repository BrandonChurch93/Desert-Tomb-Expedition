# The broken plinth: what makes its sides blotched (measure_break.py)

| measure | broken plinth (left 3) | whole plinth (left 2) |
|---|---|---|
| triangles; area of stone, m2 | 2380; 9.40 | 30; 5.73 |
| triangles of the break; their area, m2; the square they share in the chart, m2 | 1850; 7.93; 1.44 | none |
| one texel of the light's sheet, mm of the chart | 66 | 66 |
| texels of the sheet under the part | 2121 | 1252 |
| of these, under more than one triangle | 48 | 0 |
| of these, under triangles more than 30 degrees apart | 5 (0.00) | 0 (0.00) |
| most triangles under one texel | 2 | 0 |
| the sheet's light there, six LOOK torches: p5 / median / p95 (p95 over p5) | 0.0000 / 0.0000 / 2.2159 (2215905.2) | 0.0000 / 0.8216 / 2.9573 (2957267.4) |

| the maps (353 px to the metre) | the break's square | a hewn side | the top |
|---|---|---|---|
| albedo, linear: p5 / median / p95 (p95 over p5) | 0.0950 / 0.2300 / 0.5191 (5.5) | 0.4046 / 0.7229 / 0.8344 (2.1) | 0.1084 / 0.1379 / 0.1659 (1.5) |
| normal map, tilt from the face, degrees: median / p95 | 37.9 / 77.5 | 4.7 / 11.9 | 4.7 / 11.9 |

The break's own triangles against the nearest axis: median 15.8, p95 40.7 degrees (1850 triangles).

| the top's cut of `plinth_normal.png` | before (`dcc68fe`) | now |
|---|---|---|
| share of the energy at the strokes' wave (pitch 39 mm, slant 28.5 degrees) | 0.0592 | 0.0016 |
| tilt from the face, degrees: median / p95 | 50.2 / 69.6 | 4.7 / 11.9 |
