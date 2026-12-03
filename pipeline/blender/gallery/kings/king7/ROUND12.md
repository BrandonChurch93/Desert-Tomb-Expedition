# King 7, round 12: sheet / before / after, measured by code (in work)

"Before" is the round 11 take (`61cc3a7`); "after" is this round's take. No line is drawn on any picture.
`origin/main` at `e964dbb` (the hall's third landing, `76b7899`, and the status's commits) is merged as `e2c617c`; every world
still of this round is made on that hall and light, after a fresh `npm run build`.

## 1. The fire sheets, baked again with the hall's emitter

The hall's bake read from `git show 41f56e5:pipeline/blender/gallery/architecture/bake_lightmaps.py`; `bake_king7_light.py` now
lights as it does (`K7_LIGHT_EMITTER=flame`, the default; `point` gives the old lights).

| Measure | before (point lights) | after (the hall's emitter) |
|---|---|---|
| emitter | one point light a torch, 260 W | a flame of 500 W over four spheres, colour (1.0, 0.60, 0.27), reach 10 m, and three glow lights (260, 150, 60 W, reach 1.5 m) |
| indirect clamp | none set | 6.0 |
| denoised | yes | no; softened 3 x 3, as the hall's (`K7_LIGHT_RAW=0` denoises instead: tried, texel to texel 0.176 of the mean on the foot's front against 0.025, so not taken) |
| `king7_fires_right2` (torch 8): peak | 9.70 | 16.82 |
| lit texels, mean rgb | 0.419, 0.184, 0.049 | 1.011, 0.495, 0.183 |
| lit texels, median rgb | 0.151, 0.052, 0.009 | 0.549, 0.220, 0.058 |
| `king7_fires_left2` (torch 0): peak | 8.78 | 15.98 |
| lit texels, mean rgb | 0.087, 0.034, 0.008 | 0.253, 0.102, 0.029 |
| lit texels, median rgb | 0.057, 0.019, 0.003 | 0.199, 0.070, 0.016 |
| the foot's front face, right 2's sheet, mean (`measure_instep_bands.py`) | 0.072 | 0.268 |
| the same, texel to texel, rms over the mean | 0.088 | 0.025 |
| world close on the merged hall: the face's gold, mean luminance sRGB (`measure_world_face.py`) | 0.227 | 0.268 |
| the same, linear | 0.0724 | 0.0931 |
| the eyes' box in the world close: swing / contrast (`measure_world_eyes.py`) | 1.096 / 0.513 | 0.896 / 0.439 |

The sheets hold 2.4 times (mean, red) to 3.6 times (median, red) the light; the face in the world rises by far less. Why is UNKNOWN
(not traced through the hall's light code, which this branch does not change).

## 2. The level bands on the instep

Cause, by `measure_instep_bands.py` (rays down the foot's front, every 2 mm of height, read on the exported model):

| What | before | after |
|---|---|---|
| the normal map there: tilt, steps | 0.32 degrees, 0 steps: flat, not the cause | 1.2 to 1.7 degrees mean (the gold sheet's marks), no level step |
| the mesh, 0.090 to 0.100 H (316 to 350 mm) under the hem: largest step between neighbouring triangles' tilts | 10.06 degrees (three rings carry the turn from the block's rectangle to the hem's plan; the quads are twisted, up to 7.6 degrees between the two triangles of one quad) | 3.38 degrees |
| the smooth normal's largest step there | 2.41 degrees | 0.84 degrees |
| the fire sheet there: one texel is 4.7 mm of height; texel to texel, rms over the mean | 0.049 | 0.032 |

The cause is the mesh; the fire sheet's grain came second. Mend (`build_king7.py`, `K7_FOOT_SMOOTH`): a ring every 0.0025 H in
that zone, each column on one cubic from the flat face to the hem. Triangles 39,406 -> 40,558.

A fault seen in this round's feet still, not mended: triangle patches of differing tone on the right of the foot's front face,
above the gash. Ruled out: the fire sheets' way of baking (the patches stand with the sheets denoised and with them raw), the
mesh (the face is a plane within 0.11 mm, `measure_foot_plane.py`), Blender's neutral light (not seen in the maps still). They
came with the gold sheet's relief in the normal map; the cause is UNKNOWN (to read next: the faces of `UVMap` that the bake
projects again one by one, and how the world reads their tangents).

## 3. The gash and the lids (front still, neutral light, `measure_gash_render.py`, `measure_eyes.py`)

| Measure | sheet | before | after |
|---|---|---|---|
| breadth of the dark run | 0.0042 | 0.0032 | 0.0049 |
| breadth at half its depth of light | 0.0054 | 0.0031 | 0.0065 |
| the dark run's middle about its straight line, rms | 4.23 px | 0.64 px | 3.19 px |
| lowest light across it over the face's light | 0.81 | 0.50 | 0.70 |
| rims: px for the light to rise from 10 % to 90 % | 3.0 / 4.6 | 2.05 / 2.0 | 5.15 / 5.65 |
| a bright rim | yes, thin | none | a raised lip 0.5 mm high beside the cut, paler and smoother metal (not measured against the sheet's) |
| lid line over the lid's light | 0.82 | 0.90 | 0.91 (the line built at 0.0027 H in place of 0.0016 did not move it: not reached) |
| crease over the lid's light | 0.51 | 0.42 | 0.42 |

## 4. The maps from the sheet

Five generated pictures, take 1 of 4 each (`generated/RECIPE.md`, 2 to 6); each map made from one is a new file
(`generated/maps/MAPS.md`); `sheets_r12.py` reads, `bake_king7.py` lays (`K7_SHEETS_R12`).

| Part | what is taken | what stays drawn by code |
|---|---|---|
| the gold's hammer marks | relief 0.4 mm full swing and the roughness's swing 0.10, laid from three sides (gold: metalness 0.882 mean, roughness 0.367 mean after) | the gold's colour and metalness |
| dust | where it lies on faces that look up | its colour |
| the neck band | its rims' relief across its breadth, 2.0 mm full swing | its brushing; laid by the distance from the neck's axis, which is not the band's own breadth at the back (STATED) |
| the cap's ring | its rims' relief; the two stones' colours (sRGB 110, 23, 13 and 13, 10, 7) | the studs' count and place |
| the daggers | brushing and midrib along each blade, 1.2 mm, roughness swing 0.12 | their colour |

Checks: `npx vitest run` 46 files, 392 tests pass; `npx tsc --noEmit` clean.
