# The parts as large shapes: layout and pictures against built

Made by `build_hall.py -- --table`. "Built" is measured from the meshes by code (bounds of the placed objects, in the world's axes).
Every row is in work; none is called more than that.

| part | count layout / placed | layout or picture | built (measured from the mesh) | differs |
|---|---|---|---|---|
| pillar | 18 / 18 | drum 0.9 across, 5.5 high, base y -3.5, top y 2.0; x +-3.95; z -73.85..-101.85 step 3.5 | height 5.500, y -3.500..2.000; drum 0.900 across; z -73.85..-101.85 step 3.50 | foot disc 1.32 and bell rim 1.68 across are wider than the layout's 0.9 cylinder (from LOOK); the bell enters the wall by 0.39 m |
| pillar splits | - / 0 | pictured (fractions of the pictured height): foot 0.022, base band to 0.195, shaft to 0.65, top band to 0.8, painted bell to 0.915, lip to 0.965 | m above the floor: foot 0.12, base band 1.07, shaft 3.58, top band 4.40, painted bell 5.03, lip 5.31, abacus 5.50 | pictured pillar 6.7 m (S08) to 7.2 m (LOOK) by the layout cameras; the layout's 5.5 m holds |
| plinth | 16 / 15 | [1.6, 0.7, 1.2] m, top y -2.80, x +-3.45, z -75.4..-99.9 step 3.5 | [1.600, 0.700, 1.200] m, top y -2.800; first at [-3.450, -3.150, -75.400] | left 3 is the broken one (extras.py) |
| plinth, broken, left 3 | 1 / 0 | centre [-3.45, -3.15, -82.4]; king 3 leans 18 deg about z, soles at y -2.80 | bounds [-4.277, -3.500, -83.081]..[-1.879, -2.607, -81.721] | see extras.py for the top it leaves |
| wall_side | 1 / 2 | inner face x -+4.40, 34.3 long, 6.8 high (y -3.5..3.3) | [-4.400, -3.500, -104.500]..[-4.400, 2.000, -70.200] | face made 5.5 m high: the 1.3 m above y +2.0 lies behind the beam |
| wall_side | 1 / 2 | inner face x -+4.40, 34.3 long, 6.8 high (y -3.5..3.3) | [4.400, -3.500, -104.500]..[4.400, 2.000, -70.200] | face made 5.5 m high: the 1.3 m above y +2.0 lies behind the beam |
| floor | 1 / 1 | 8.8 x 34.3, top y -3.50 | [-4.400, -3.500, -104.500]..[4.400, -3.500, -70.200] |  |
| ceiling | 1 / 1 | 4.0 x 34.3, underside y +3.00 | [-2.000, 3.000, -104.500]..[2.000, 3.000, -70.200] |  |
| beam | 1 / 2 | 2.4 x 1.3 x 34.3, underside y +2.00, centre x -+3.2 | [-4.400, 2.000, -104.500]..[-1.965, 3.000, -70.200] | underside and inner face only (the rest is never seen); uprights 311 a beam, 0.06 wide at 0.11 pitch, 0.035 proud |
| beam | 1 / 2 | 2.4 x 1.3 x 34.3, underside y +2.00, centre x -+3.2 | [1.965, 2.000, -104.500]..[4.400, 3.000, -70.200] | underside and inner face only (the rest is never seen); uprights 311 a beam, 0.06 wide at 0.11 pitch, 0.035 proud |
| end_wall | 1 / 1 | z -104.5, doorway 2.2 x 2.6, three solids | [-4.400, -3.500, -105.000]..[4.400, 3.000, -104.500] | one mesh with the opening and its reveals; 6.5 high between the beams |
| torch | 16 / 16 | body [0.15, 0.9, 0.15] at [-+3.4, -1.5, z], flame point y -1.0 | first: [-3.570, -1.950, -77.518]..[-3.234, -1.050, -77.182] (bowl rim top y -1.05, bowl 0.33 across, cone 0.9 long, arm into the pillar) | bowl wider than the layout's 0.15 box (from LOOK) |
| torch_holder | none pictured / 1 | at least one in every inside room | [-4.400, -2.310, -72.046]..[-4.214, -1.990, -71.954] at [-4.4, -2.15, -72.0] | placed by the builder; logged in ROWS.md |
| ceiling_crack | 1 / 1 | path from S08 and LOOK (not in the layout) | [-0.950, 2.996, -89.800]..[1.550, 2.996, -78.600] | path set by eye from the two pictures; over the sand cone at z -85 |
| cobweb | - / 10 | S08 / LOOK | first: [-3.450, -1.210, -78.500]..[-3.136, 1.100, -76.100] |  |
| sand | - / 1 | S08 / LOOK | first: [-4.400, -3.504, -104.500]..[4.400, -3.039, -70.200] |  |

## Triangles

| part | triangles | placed | total |
|---|---|---|---|
| pillar | 3040 | 18 | 54720 |
| plinth | 30 | 15 | 450 |
| plinth_broken | 2920 | 1 | 2920 |
| torch | 584 | 16 | 9344 |
| wall_side | 2 | 2 | 4 |
| floor | 2 | 1 | 2 |
| ceiling | 2 | 1 | 2 |
| ceiling_crack | 28 | 1 | 28 |
| beam | 3114 | 2 | 6228 |
| end_wall | 14 | 1 | 14 |
| torch_holder | 290 | 1 | 290 |
| sand | 1442 | 1 | 1442 |
| cobweb | 96 | 10 | 960 |
| all | | 70 | 76404 |
