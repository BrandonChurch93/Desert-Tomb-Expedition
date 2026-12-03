# King 7, round 13: sheet / before / after, measured by code (in work)

"Before" is the round 12 take (`93317c5`); "after" is this round's take. No line is drawn on any picture.
`origin/main` at `66e6423` was merged first (`ee54322`), and `origin/main` at `531611c` once more before the world stills
(`304efa7`); the world stills stand on `531611c`, after a fresh `npm run build`.

## 1. The foot's front: the lighter rectangle with hard edges, the triangle patches

Cause, in this king's own bake (`bake_king7.py`): the dust read each triangle's own flat normal (`True Normal`) and began at
0.45 of "looking up". The instep's flat face looks up 0.527, so it took a level share of dust, ending hard at its edges (the
rectangle); each triangle of the rounded edges took its own share (the patches). Mend: the dust reads the smooth normal
(`DUST_SMOOTH`) and begins at 0.60 (`DUST_FROM`).

Ruled out by measure (`measure_foot_front_glb.py`): the coordinates (the front is one island of 314 triangles, 99.4 % of its
area; the second set equals the first, greatest difference 0.0), the tangents (against the coordinates' own: median 0.155 deg),
normals split at shared edges (greatest 0.026 deg), the texel (2.40 mm). The hall's code reads the maps as they are.

| Measure (`measure_foot_front_views.py`, the maps laid flat on the front at 1 mm a pixel) | before | after |
|---|---|---|
| metalness, the instep's flat face / the upright band | 0.869 / 0.921 | 0.922 / 0.921 |
| roughness, the instep's flat face / the upright band | 0.375 / 0.346 | 0.342 / 0.347 |
| metalness, step between neighbouring triangles, 95th percentile | 0.127 | 0.022 |
| roughness, the same | 0.094 | 0.034 |
| colour (light), the same | 0.0122 | 0.0072 |

Still there, by measure: the fire sheet of torch right 2 holds 0.66 on the instep's flat face against 0.36 on the upright band
(the face looks up to the torch: light, not a map's fault); the occlusion is stippled (0.02 inside a triangle).

A fault made and mended inside this round: the gold sheet's second take was first laid beside its mirror pictures, and each
mirror line drew a shape of two like halves on the foot's front. It is now made to repeat with no mirror (`sheets_r12.py`,
`wrap2`).

## 2. The plinth's slanted stripes (not this king's; nothing changed there)

`measure_plinth_top.py`: "Plinth, right 1" is the part `plinth` (`public/assets/gallery/architecture/plinth.glb`); its top face
is two triangles, 1.556 x 1.156 m, at 0.0145 to 0.551 by 0.5869 to 0.9855 of its first coordinates. In
`public/assets/gallery/architecture/maps/plinth_normal.png`, in that cut (549 x 408 px), one wave holds 22 % (red) and 25 %
(green) of the energy: pitch 39 mm, slanted 28.5 deg against the top's long edge. The same wave holds 2 % in
`plinth_albedo.png`; none in `plinth_orm.png`. The baked light there has texels of 68 mm and cannot hold it.

## 3. The hands

`build_king7.py`, `shape_hand`: the fist's outer end turns to the aisle (`FIST_TURN` 0.12 -> 0.50), the fingers are set apart
(`FINGER_PINCH` 0.30) and the knuckles raised (`KNUCKLE` 0.0022 H).

| Measure | sheet | before | after |
|---|---|---|---|
| gaps between the fingers' skins at the first joint, left hand, mm (the build's own print) | not measured | 11.1, 3.4, 4.8 | 15.7, 6.9, 6.3 |
| the same, right hand | not measured | 11.4, 3.4, 5.0 | 16.2, 7.1, 6.5 |
| knuckles raised by, mm | not measured | 0 | 7.3 |
| dark gaps between the fingers in the front view, sheet left / right fist (`measure_fists.py`) | 3 / 3 | clay 3 / 2; maps 3 / 3 | clay 3 / 3; maps 3 / 3 |
| their depth, share of the fist's light | 0.64 / 0.49 | clay 0.09 / 0.14; maps 0.38 / 0.41 | clay 0.14 / 0.15; maps 0.50 / 0.46 |
| front-most point at the fists, metres before the figure's axis | not measured | 0.575 | 0.700 |

The last row: the fists and the blades they hold stand up to 0.125 m further into the aisle than before.

## 4. The lids and the instep

`bake_king7.py`: the lid line is carved into the normal map and darkened (`k7_ld`, `k7_lw` from the build; 1.2 mm, 0.24 of the
gash's dark).

| Measure (`measure_eyes.py`, maps still) | sheet | before | after |
|---|---|---|---|
| lid line over the lid's light, left eye | 0.80 | 0.82 | 0.78 |
| the same, right eye | 0.85 | 1.00 | 0.99 |
| mean | 0.82 | 0.91 | 0.89 |
| crease over the lid's light, mean | 0.51 | 0.42 | 0.39 |

The right eye's line is not found by the measure. The carved line lies at 0.872 to 0.874 H; the row the measure takes as the
lid lies at 0.867 H, under it. Why the light falls so on the right lid is UNKNOWN. Not closed.

The instep: its level dust is gone (table 1). Its form was not touched this round.

## 5. The maps from the sheet

Gold: take 2 of 4 (`generated/RECIPE.md`, 2b), laid; facets of about 31 mm, relief 1.0 mm, roughness 0.14 full swing. Its
scratches (0.4 to 1.0 mm) lie under the maps' texel (2.4 mm) and do not come through. Robe: stays at take 1 of 4; no new take
was made this round. Dust, collar, ring, dagger: 1 of 4 each, as before.

World close, the face's gold, mean luminance sRGB (`measure_world_face.py`): 0.268 before, 0.213 after. The merge of `main`
changed the hall's light in the same step (`src/world/gallery/lighting.ts`); how much is the light's and how much the maps' is
UNKNOWN.
