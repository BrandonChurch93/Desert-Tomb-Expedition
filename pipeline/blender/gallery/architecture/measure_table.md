# Step 1: the hall of Area 7, measured

Made by `python3 pipeline/blender/gallery/architecture/measure.py`. Layout numbers are read from `world/layout.json`;
picture numbers are read by code along lines projected through the layout's solved cameras of `LOOK` and `S08`
(no line is drawn on a picture). Heights are metres above the floor (y + 3.5). A picture measure is an estimate:
a hue class along one line, cut by kings, cobwebs, dust and glare where they cross it.

## Layout (MEASURED from the file)

| part | count | size x,y,z (m) | x | y min..max | z first..last | step |
|---|---|---|---|---|---|---|
| floor | 1 | [8.8, 0.3, 34.3] | [0.0] | -3.8..-3.5 | -87.35..-87.35 |  |
| ceiling | 3 | [4.0, 0.3, 34.3] | [-3.2, 0.0, 3.2] | 2.0..3.3 | -87.35..-87.35 |  |
| wall | 5 | [0.5, 6.8, 34.3] | [-4.65, -2.75, 0.0, 2.75, 4.65] | -3.5..3.3 | -87.35..-104.75 | 17.4 |
| prop | 1 | [0.5, 0.2, 0.5] | [0.0] | -3.5..-3.3 | -85.0..-85.0 |  |
| plinth | 16 | [1.6, 0.7, 1.2] | [-3.45, 3.45] | -3.5..-2.8 | -75.4..-99.9 | 3.5 |
| pillar | 18 | [0.9, 5.5, 0.9] | [-3.95, 3.95] | -3.5..2.0 | -73.85..-101.85 | 3.5 |
| torch | 16 | [0.15, 0.9, 0.15] | [-3.4, 3.4] | -1.95..-1.05 | -77.35..-101.85 | 3.5 |

Bounds: {'min': [-4.4, -3.5, -104.5], 'max': [4.4, 3.0, -70.2]}. Openings: Door from the key room 1.0 x 2.0 at [0.0, -2.5, -70.2]; Doorway to the burial chamber 2.2 x 2.6 at [0.0, -2.2, -104.5].

## LOOK (read by code through the layout camera of LOOK)

Pillar, runs up the pictured pillar's axis (kind, from m, to m above the floor, at the pillar's own scale; the pictured pillar runs past the layout's 5.5 m; kings and plinths hide the lower part of pillars 3):

- left 2: gold 0.0-0.45, painted 0.45-1.4, gold 1.4-4.45, painted 4.45-6.05
- right 2: painted 0.0-0.05, gold 0.05-0.45, painted 0.45-1.4, gold 1.4-4.45, painted 4.45-6.05
- left 3: gold 0.0-0.7, painted 0.7-1.45, gold 1.45-4.85, painted 4.85-5.25, gold 5.25-5.7, painted 5.7-6.5, gold 6.5-7.2, beam 7.2-7.5, gold 7.5-8.25
- right 3: gold 0.0-0.75, painted 0.75-1.45, gold 1.45-4.85, painted 4.85-5.2, gold 5.2-5.7, painted 5.7-6.45, gold 6.45-7.15, beam 7.15-7.55, gold 7.55-8.2

Blue zigzag points counted across the half drum in view: left 2 at 0.45 m: 0, left 2 at 0.7 m: 1, left 2 at 0.95 m: 2, right 2 at 0.45 m: 0, right 2 at 0.7 m: 3, right 2 at 0.95 m: 3

Floor joints across the aisle, on the centre line, z: [-73.81, -73.89, -73.94, -74.16, -74.27, -74.91, -75.0, -75.1, -75.36, -75.47, -76.08, -76.1, -76.39, -76.64, -77.28, -77.31, -77.35, -77.83]; slab along the hall (m): [0.08, 0.05, 0.22, 0.11, 0.64, 0.09, 0.1, 0.26, 0.11, 0.61, 0.02, 0.29, 0.25, 0.64, 0.03, 0.04, 0.48]
Floor joints along the aisle at z -74.2, x: [-1.63, -1.6, -0.89, -0.02, 0.03, 1.04, 1.08, 1.62, 1.65]; slab across (m): [0.03, 0.71, 0.87, 0.05, 1.01, 0.04, 0.54, 0.03]

Beam inner face, bright uprights counted along z -73..-83 at y 2.5: {'left': {'count': 62, 'span_m': 6.13499999999442, 'median_pitch_m': 0.06999999999993634}, 'right': {'count': 59, 'span_m': 6.119999999994434, 'median_pitch_m': 0.07999999999992724}}; at y 2.2: {'left': {'count': 66, 'span_m': 6.4249999999941565, 'median_pitch_m': 0.05999999999994543}, 'right': {'count': 81, 'span_m': 6.40999999999417, 'median_pitch_m': 0.0474999999999568}}

Side wall, colour class up the wall (class, from m, to m above the floor):

- left z -74.95: gold 0.0-0.05, dark 0.06-4.35, pale 4.36-4.56, red 4.57-4.83
- right z -74.95: dark 0.0-0.54, red 0.55-0.87, dark 0.88-1.54, gold 1.55-1.62, dark 1.63-3.43, pale 3.44-4.1, dark 4.11-4.54, red 4.55-4.69, gold 4.7-4.8

Plinths (layout box in px, and the pale stone found near it, px): {"left 1": null, "right 1": null}

## S08 (read by code through the layout camera of P08 (S08))

Pillar, runs up the pictured pillar's axis (kind, from m, to m above the floor, at the pillar's own scale; the pictured pillar runs past the layout's 5.5 m; kings and plinths hide the lower part of pillars 3):

- left 2: gold 0.0-0.2, painted 0.2-0.5, gold 0.5-0.75, painted 0.75-2.15, gold 2.15-4.4, painted 4.4-5.8
- right 2: gold 0.0-0.1, painted 0.1-0.55, gold 0.55-0.8, painted 0.8-2.1, gold 2.1-2.9, painted 2.9-3.3, gold 3.3-4.4, painted 4.4-5.85
- left 3: gold 0.0-0.05, painted 0.05-0.4, gold 0.4-4.3, painted 4.3-4.7, gold 4.7-5.6, painted 5.6-6.2, gold 6.2-6.7, beam 6.7-7.45, gold 7.45-7.7
- right 3: painted 0.0-0.35, gold 0.35-4.3, painted 4.3-6.0, gold 6.0-6.7, beam 6.7-7.25, gold 7.25-7.75

Blue zigzag points counted across the half drum in view: left 2 at 0.45 m: 1, left 2 at 0.7 m: 0, left 2 at 0.95 m: 0, right 2 at 0.45 m: 4, right 2 at 0.7 m: 1, right 2 at 0.95 m: 1

Floor joints across the aisle, on the centre line, z: [-74.22, -74.29, -74.74, -74.86, -75.03, -75.08, -75.1, -75.15, -75.55, -75.6, -75.67, -75.91, -76.31, -76.6, -76.95]; slab along the hall (m): [0.07, 0.45, 0.12, 0.17, 0.05, 0.02, 0.05, 0.4, 0.05, 0.07, 0.24, 0.4, 0.29, 0.35]
Floor joints along the aisle at z -74.2, x: [-2.19, -1.66, -1.13, -0.83, -0.04, 0.02, 0.61, 0.95, 1.62]; slab across (m): [0.53, 0.53, 0.3, 0.79, 0.06, 0.59, 0.34, 0.67]

Beam inner face, bright uprights counted along z -73..-83 at y 2.5: {'left': {'count': 57, 'span_m': 4.91499999999553, 'median_pitch_m': 0.05499999999994998}, 'right': {'count': 30, 'span_m': 4.96999999999548, 'median_pitch_m': 0.09999999999990905}}; at y 2.2: {'left': {'count': 33, 'span_m': 5.549999999994952, 'median_pitch_m': 0.10999999999989996}, 'right': {'count': 30, 'span_m': 5.204999999995266, 'median_pitch_m': 0.09999999999990905}}

Side wall, colour class up the wall (class, from m, to m above the floor):

- left z -74.95: red 0.0-0.08, dark 0.09-0.45, red 0.46-1.68, dark 1.69-2.77, blue 2.78-3.07, red 3.08-3.44, blue 3.45-4.51
- right z -74.95: dark 0.0-0.43, red 0.44-0.63, dark 0.64-0.79, red 0.8-1.38, dark 1.39-1.48, red 1.49-1.62, dark 1.63-2.17, blue 2.18-2.76, red 2.77-3.11, blue 3.12-4.55

Plinths (layout box in px, and the pale stone found near it, px): {"left 1": null, "right 1": null}

