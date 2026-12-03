# King 7, round 9: sheet / before / after, measured by code (in work)

Fractions of H unless a unit is named. "Before" is the round 8 take (`755c06a`); "after" is this round's build.
Sheet: `measure_feet.py`, `measure_foot_top.py`, `measure_face.py`, `measure_face_r9.py`. Mesh: `measure_form.py`,
`measure_foot_ridge_mesh.py`, `face_measure` and `thumb_measure` in `build_king7.py`.

## Foot form

| Measure | sheet | before | after |
|---|---|---|---|
| outline width at 0.060 | 0.176 | 0.178 | 0.177 |
| outline width at 0.040 | 0.177 | 0.182 | 0.180 |
| outline width at 0.025 | 0.186 | 0.185 | 0.184 |
| outline width at 0.015 | 0.188 | 0.188 | 0.188 |
| outline width at 0.006 | 0.181 | 0.173 | 0.178 |
| ridge across the front, at -0.075 | 0.0245 | none | 0.0290 |
| ridge, at -0.060 | 0.0237 | none | 0.0260 |
| ridge, at -0.045 | 0.0303 | none | 0.0290 |
| ridge, at -0.030 | 0.0319 | none | 0.0290 |
| ridge, at +0.030 | 0.0286 | none | 0.0290 |
| ridge, at +0.045 | 0.0303 | none | 0.0300 |
| ridge, at +0.060 | 0.0294 | none | 0.0280 |

The ridge is where the sloped instep meets an upright band at the floor. Before, the front was one smooth swell: round 8's loft had no ridge in it
(none measured on it by this round's rule). The before widths are round 8's `FORM.md` rows (`755c06a`); the sheet's +0.075 column reads a dark
gash, not the ridge, and is left out. Wear: the ridge wavers and falls toward the sides, the lower edge lifts toward both front
corners as the sheet's does (0.0114 at -0.085, 0.0057 at +0.095). The sheet's gash across the right front is not made.
The seam between the scales and the form (the form's top) read 0.093 to 0.132 by column on the sheet: the scale pattern breaks
that reading, so it is not sound, and the top stays where the outline rows put it.

## Face

| Measure | sheet | before | after |
|---|---|---|---|
| jaw's outline width at chin + 0.012 | 0.0818 | 0.0763 | 0.0814 |
| outline width at chin + 0.020 | 0.0875 | 0.0926 | 0.0883 |
| outline width at chin + 0.028 | 0.0948 | 0.1051 | 0.0980 |
| outline width at chin + 0.006 | 0.0744 | 0.0654 | 0.0660 |
| face width at the cheekbones | 0.1112 | 0.1118 | 0.1116 |
| brow ridge's row | 0.8888 to 0.8896 | 0.8869 | 0.8865 |
| brow ridge down to the hollow under it (height) | 0.004 (edge to the darkest row) | 0.0101 | 0.0097 |
| brow ridge before the hollow under it (depth) | no depth in a flat picture | 0.0077 | 0.0033 |
| cheek hollow's row, 0.036 off the mid line | 0.838 to 0.843 | none | 0.8369 |
| cheek hollow's depth behind the chord 0.812 to 0.862 | no depth; its light is 0.31 to 0.36 of the cheekbone's | 0.0003 | 0.0105 |
| mouth width | 0.0368 | 0.0371 | 0.0357 |
| nose width (half-depth rule; the sheet's is its shadow) | 0.0229 | 0.0243 | 0.0251 |

How: MPFB's brow targets taken down (`eyebrows-trans-forward` 0.80 to 0.30, `eyebrows-trans-up` 0.70 to 0.55); the lower face
set to the sheet's outline row by row (`JAW_FIT`: narrower at the mouth's and the cheeks' rows, wider just above the chin); the
skin under each cheekbone drawn back by 0.0065 H at the sheet's hollow (`CHEEK_HOLLOW`). No picture of a person was used; the
numbers are this sheet's. The row at chin + 0.006 is still 0.008 narrow (on the mesh that row's outline is the neck).

## Hands

| Measure | sheet | before | after |
|---|---|---|---|
| forefinger's tip over its knuckle along the knuckle line (rig units) | no digit shows over the fist | +0.0378 right, +0.0367 left | 0.0000, 0.0000 |
| thumb's skin to the nearest finger's skin (m) | not seen from the front | 0.0317 right, 0.0310 left | 0.0012, 0.0020 |
| thumb vertices inside a finger | | 0 | 0 |
| thumb vertices within 5 mm of a finger | | 0 | 2 and 2 |

The stub over each fist in round 8's stills was not the thumb: by vertex groups it was the forefinger's end joint (`index_03`),
which splayed and came up over the fist as it curled. Each finger is now laid square to the knuckle line before it curls
(`FINGER_PLANE`). The thumb hung 0.031 m off the fingers; its place is now 0.035 (rig units) lower along the knuckle line and
0.004 behind the second joints (`THUMB_DROP`, `THUMB_OFF`), where its skin lies on the fingers' and enters none.

## Collar

The sheet's collar is a broad plain band of brushed gold: a rolled rim at the neck, one fine line, a plain field, a stepped
outer edge; no stones. The mesh's band now has that order of lines across its width (`T_ROWS`, `T_LIFT`). The fine turned
brushing of the sheet's field is a surface matter and is left with the gold.
