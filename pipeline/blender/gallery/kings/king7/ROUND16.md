# King 7, round 16 (in work)

Asked by the lead (follow-up 16, Dec 3, 2026, 3:22 PM MST), in this order: eyes, daggers, gold, robe take 4. Left as they
are: the crossed arms and fists, the robe's scales, the middle band, the crack at the feet. Read 15:23:06 MST, limit 16:23:06.
`origin/main` merged at `57c9359` (the eighth landing `fcb1e81` and addendum 008), King 7's asset files kept as ours; the world
stills stand on it, after a fresh `npm run build`.

## 1. Eyes: a raised ball between two lids

`build_king7.py`, open-eye mode (`K7_EYE_OPEN` 1): in round 14's socket an almond ball (`EYE_BALL` 0.0016 H proud) between an
upper and a lower lid (`EYE_LID_T` 0.0010 H, rim `EYE_RIM` 0.0007 H); opening 0.74 of the eye's breadth, 0.56 of its height up
and 0.24 down. Vertex attribute `k7_eye` (1 ball, 2 upper lid, 3 lower lid). The bake darkens nothing on it (`k7_lw` is 0
there): no darkening by colour.

Measured by rays from the close view's camera (`measure_eye_close.py`, the mesh, no picture) and in the world close still at
the places where those rays strike (`measure_eye_close_still.py`). Far / near eye from the camera.

| Measure | Sheet `T-E` | Before (round 15) | After |
| --- | --- | --- | --- |
| ball's share of the almond, close angle | an almond opening, about 0.022 H broad and 0.008 H tall (seen, enlarged, unmarked) | 0 (no ball: skin and lid only) | 0.184 / 0.173 |
| ball's rows, H | about 0.8716 to 0.8796 | none | 0.8711 to 0.8789 |
| ball before the skin round it, mm | raised (seen) | none | +4.7 / +6.4 |
| ball in the sight of torch left 2 | lit (seen) | none | 1.000 / 0.988 |
| rays' hits that no torch reaches | | | 0.003 / 0.033 |
| world close: light at the ball's place over the skin's round it | 0.82 / 0.72 (front, of its window) | 0.641 / 0.993 | 0.617 / 0.928 |
| world close: the ball's darkest tenth over the skin | | 0.243 / 0.456 | 0.314 / 0.510 |
| front still, lids' likeness to the sheet (`measure_eye_profile.py`) | 1 | 0.57 / 0.45 | 0.58 / 0.41 |

What it does not do yet: in the world close the ball's light is under the skin's round it (0.62 / 0.93), no higher than before
at the same places (0.64 / 0.99); a thin dark line runs round the lids. The ball faces the camera and, as polished gold,
mirrors the dark hall behind it. Not tried in this round (no time for a further build): a flatter ball tilted up toward the
torch, a rougher ball, a thinner rim.

Correction to the measure made in this round: the model's own box in the world has its middle at x 3.672 (not the solid's
3.85); the first reading of the still lay 20 px under the eyes. Both scripts now use the model's box.

## 2. Daggers

`build_king7.py`: the outline is one leaf curve in 23 sections (8 before): foot 0.60 of the greatest breadth (0.74), the
greatest breadth at 0.34 of the length (0.32), from there to the point `cos^0.8` (`K7_BLADE_LEAF`); the edge bows out from the
straight line between the greatest breadth and the point by 0.26 of the half breadth (0.19). Ridge `BLADE_RIDGE` 0.042 m (0.032).
`bake_king7.py`: `BLADE_ROUGH` 0.34, the body's (0.46); colour and metalness were the body's already (STATED from the code).

| Measure (front maps still) | Sheet | Before | After |
| --- | --- | --- | --- |
| facets, darker over brighter (`measure_blades.py`), left / right | 0.64 / 0.71 | 0.73 / 0.65 | 0.66 / 0.58 |
| ridge's place from the mid line, H | +0.0032 / +0.0032 | -0.0040 / -0.0024 | -0.0048 / -0.0024 |
| outline's fullness, tip to greatest breadth (`measure_blade_outline.py`; 0.5 = a wedge) | 0.57 / 0.56 | 0.48 / 0.75 | 0.52 / 0.58 |

The outline's measure is rough (on the left blade it catches the ridge in places). The right blade's ridge reads stronger than the sheet's now (0.58 against 0.71).

## 3. Gold: take 4, short hammer marks

Take 4 of 4 of the gold sheet (`generated/RECIPE.md`, 2d) is laid: `sheets_r12.py` `hammer_tile` with the height from the marks
alone (the picture's light softened by 2 px, less its blur over 12 px) and the worn patches broader (softened by 120 px);
`HAMMER_SIZE` 0.85 m; `bake_king7.py` `HAMMER_DEPTH` 1.1 mm, `HAMMER_ROUGH` 0.38.

| Measure (`measure_gold_grain.py`, foot block, front maps still) | Sheet | Before (take 3) | First try (take 4, blur 40 px, 0.8 mm, 0.30) | After |
| --- | --- | --- | --- | --- |
| marks across / up, mm | 8.1 / 6.0 | 4.0 / 15.9 | 7.6 / 6.8 | 5.9 / 5.7 |
| swing | 0.059 | 0.035 | 0.037 | 0.059 |
| facets' share | 0.233 | 0.233 | 0.333 | 0.130 |

The facets' share is not kept: 0.130, under the sheet's by 0.103 (the first try lay over it by 0.100). A blur between 12 and
40 px was not tried (no time for a third bake). Seen in the feet still, unmarked: no long streaks; small dents, some standing
in loose rows.

## 4. Robe: take 4, not laid

Take 4 of 4 (`generated/RECIPE.md`, 1d), upright 1792 x 2400. MEASURED on it (the light's likeness to itself across and down):
a scale 300 px broad, a row step of 180 px (upper half) and 200 px (lower half): 0.60 and 0.67 of a scale's breadth. Sheet
0.894; take 1, which lies, 0.862. Not nearer: not laid. Seen: 6 scales across (4 were asked for), a break in the rows at mid height.

## Triangles

The almond's first mesh (44 x 52) took the model to 48,150 triangles, over the test's bound (1.2 of King 1's: 44,582); the
test failed. The almond now has 32 x 36: 43,654 triangles. All numbers above are of this last mesh and its stills.

## Takes

Gold 4 of 4 (take 4 laid). Robe 4 of 4 (take 1 laid). Dust, collar, ring, dagger: 1 of 4 each. No further take of gold or robe.

## Commands

```
B=.tools/blender-4.5.17-linux-x64/blender; K=pipeline/blender/gallery/kings/king7; W=out/work/king7
$B -b --python $K/build_king7.py; $B -b $W/king7.blend --python $K/bake_king7.py; $B -b $W/king7_baked.blend --python $K/bake_king7_light.py
python3 $K/sheets_r12.py --maps $K/generated/maps
K7_EYE_DUMP=$PWD/$W/r16_eye_points.json $B -b $W/king7.blend --python $K/measure_eye_close.py        (and: -- front)
python3 $K/measure_eye_close_still.py $W/r16_eye_points.json <world close still> ...
python3 $K/measure_gold_grain.py <maps still>; python3 $K/measure_blades.py <maps still>; python3 $K/measure_blade_outline.py <maps still>
npm run build; npm run still -- --view gallery.king7.close --tier film --size 2720x1530   (and --view gallery.king7.feet)
```
