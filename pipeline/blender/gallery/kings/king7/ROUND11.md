# King 7, round 11: sheet / before / after, measured by code (in work)

Fractions of H unless a unit is named. "Before" is the round 10 take (`03d21ba`); "after" is this round's take.
No line is drawn on any picture. Scripts: `measure_foot_plane.py` (the mesh), `measure_gash_maps.py` (the baked maps on the
mesh), `measure_gash_render.py` (the sheet and a front still, the same way), `measure_eyes.py` (the sheet and front stills),
`measure_world_eyes.py` and `measure_world_face.py` (the world close still), `sheet_tile.py` (the generated sheet).

## 1. The gash

Cause of the stair-steps (MEASURED by reading the build): round 10 cut the gash into the mesh by moving the vertices of a square
net (about 5 mm) along a line slanted at 43 degrees, and the bake painted whole faces dark. Now the mesh is a plane there and the
groove is carved into the normal map from the gash's own line.

| Measure | sheet | before | after |
|---|---|---|---|
| how it is made | a cut in metal | cut into the mesh, whole faces dark | a groove in the normal map (raised cosine across, running out at both ends) |
| texel of the 2048 maps on that face | no map | not read (the cut was in the mesh) | 2.419 mm mean (2.258 to 2.901) |
| breadth of the dark run, front view (`measure_gash_render.py`) | 0.0042 | 0.0049 | 0.0032 (first take of this round: 0.0026) |
| breadth at half its depth of light, front view | 0.0054 | 0.0031 | 0.0031 |
| groove from rim to rim, as built | not read | 0.0042 (the cut) | 0.0067 (1.6 times the dark run: only the depth reads dark) |
| groove from rim to rim, in the normal map (tilt over 1 degree) | no map | no groove in the map | 0.00629 (22.0 mm) |
| steps: the dark run's middle about its line, rms | 4.227 px (the sheet's cut is ragged) | 2.381 px (6.81 mm), in even stairs | 0.644 px (1.84 mm) |
| lowest light across it over the face's light | 0.809 | 0.317 | 0.499 |
| rims: px for the light to rise from 10 % to 90 % (each side) | 3.0 / 4.6 | 4.45 / 2.15 | 2.05 / 2.0 |
| length of the dark run | 0.0704 | 0.0692 | 0.0539 (the groove itself: 0.0703; it runs out toward both ends) |
| angle from the level | 43.2 degrees | 43.1 | 43.9 |
| depth | UNKNOWN (a flat picture) | 0.0041 (mesh; STATED: as deep as broad) | 0.0021 = 7.35 mm (STATED: half the sheet's breadth); by the map's own tilts 6.13 / 6.08 mm |
| maps at the deepest line: albedo sRGB, metal, roughness, occlusion | dark grey | [39, 30, 22], 0.25, 0.85, whole faces | [138, 114, 70], 0.433, 0.762, 0.37 |
| maps at the rim: albedo sRGB, metal, roughness, occlusion | bright | the same dark faces to their edge | [244, 200, 118], 0.872, 0.391, 0.956 |

Missing: the sheet's cut is ragged (its middle wanders 4.227 px about its line) and has a bright rim; this groove is
straight and has no raised rim. A front still's px is 2.86 mm on the figure.

## 2. The foot's front face

Cause of the waviness (MEASURED by reading the build): the ridge wavered by 3.85 mm and 2.45 mm in height and fell toward the
sides across the whole breadth, which lifted vertices off the slope's plane near the ridge; and the faces round the gash were
divided. Now the front is two planes (the upright band and the sloped instep) between the rounded upright edges.

| Measure (flat span, 0.045 H to each side of the middle) | sheet | before | after |
|---|---|---|---|
| whole front, ridge and all (0.008 to 0.080 H): any upright section against the mean section, largest | not read (a front view) | 8.469 mm with the cut gash, 4.043 mm clear of it | 0.11 mm |
| the same, root mean square | not read | 0.587 mm / 0.508 mm | 0.003 mm |
| upright band (0.008 to 0.028 H): largest distance from its fitted plane | not read | 8.791 mm with the gash, 0.918 mm clear of it | 0.0 mm |
| sloped instep (0.038 to 0.080 H): largest distance from its fitted plane | not read | 0.804 mm | 0.0 mm |

The 0.11 mm left is where the ridge's own rounded edge is cut by triangles. Beyond the flat span the upright edges are round
(radius 0.036, round 10), and the left one begins at 0.048 H.

## 3. The lids and the brow

Built: a socket round each eye (0.0040 deep at the middle), a crease round the lid (0.0022), the brow's edge 0.0010 forward, the
lid 1.07 times as long and 1.16 times as high, 0.0015 prouder, with a lid line (0.0016).

| Measure | sheet | before | after |
|---|---|---|---|
| clay front still (form alone): swing of the rows' light over the eye | no clay | 0.006 | 0.1515 |
| clay: crease's light over the lid's | no clay | 0.9975 | 0.8575 |
| clay: lid line's light over the lid's | no clay | 0.9955 | 0.9145 |
| maps front still: crease's light over the lid's | 0.5065 | 0.5695 | 0.4155 |
| maps front still: lid line's light over the lid's | 0.8235 | 0.5735 | 0.9045 |
| maps front still: from the lid line up to the crease | 0.0131 | 0.0082 | 0.0196 |
| maps front still: swing of the rows' light | 0.8995 | 0.804 | 0.827 |
| from the aisle (`gallery.king7.close`), the eye band: swing of the rows' light | no such view | 0.868 | 1.028 |
| from the aisle: contrast (standard deviation over mean) | no such view | 0.455 | 0.5 |
| from the aisle: the face's mean luminance (sRGB) | no such view | 0.2375 | 0.2423 |

Missing: the sheet's bags under the eyes; the lid line is weaker than the sheet's in the maps front still (0.9045 against
0.8235); a small pinch at one inner brow.

## 4. The maps made from the sheet, begun

One sheet generated: the robe's scale inlay, take 1 of 4, `generated/king7_scale_inlay_gen.png` (recipe:
`generated/RECIPE.md`; rows for `ASSETS.md`: `ROWS.md`). `sheet_tile.py` cuts one period from it and `bake_king7.py` lays
it on the robe.

| Measure | sheet | before (drawn by code) | after (from the generated sheet) |
|---|---|---|---|
| one stone's breadth over one scale's breadth | 0.198 (`SCALES.md`) | 0.27 | 0.197 |
| row pitch over scale's breadth | 0.894 (0.0237 / 0.0265) | 0.894 | 0.894 as laid (0.862 on the generated sheet) |
| the wire | a thin double wire | one broad rim 5.5 mm and a line 4 mm | a thin double wire, about 2.3 mm each |
| share of the tile: gold / stone / black | not read | not read | 0.174 / 0.037 / 0.728 |
| gold's colour, metalness, roughness | the hall's | the hall's one gold | unchanged: not taken from the generated sheet |

Not yet made from the sheet: the collar's and the ring's inlay, the daggers' surface, hammer marks and dust (still by code).

## 5. Counts

Triangles: 40,974 before, 39,406 after (the gash's faces are no longer divided). `npx vitest run`: 46 files, 392 tests pass.
`npx tsc --noEmit`: clean.
