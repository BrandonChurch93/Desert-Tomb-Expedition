# King 7, round 14 (in work)

Dec 3, 2026, read 1:34 PM MST. Branch `agent/king7-mpfb`. `origin/main` merged twice: `4beafc2` (as `aa39658`) and `d8def62`
(as `f92d4a0`, the sixth landing `b3e0326` in it); the world stills stand on `d8def62`, after a fresh `npm run build`.

## 1. The face's gold in the world (`measure_world_face.py`, mean luminance sRGB of the face's gold pixels, close view)

| Hall and light (`main`) | maps of round 12 (`93317c5`) | maps of round 13 (`36fcc70`) | maps of round 14 |
|---|---|---|---|
| `e964dbb` (round 12's still) | 0.268 | | |
| `531611c` (round 13's still) | | 0.213 | |
| `4beafc2` (the fifth landing; both sets drawn in this round, same build) | 0.231 | 0.227 | |
| `d8def62` (the sixth landing) | | | 0.223 |

Under one light (`4beafc2`) the two sets stand 0.004 apart; the same old set fell 0.037 from `e964dbb` to `4beafc2`. The light
moved it; the maps' share is 0.004. No colour was changed for the hall. ("Maps" is the whole set: model, three maps, both fire
sheets.)

## 2. The fists

What moved (`build_king7.py`, `FIST_TURN`, 0.12 -> 0.50 in round 13): the hand turns about the wrist so that its knuckle end
leans to the aisle; the grip and the blade ride with the hand.

| Measure | sheet | round 12 | round 13 | round 14 |
|---|---|---|---|---|
| front-most point at the hands' rows, metres before the axis (`measure_fists_glb.py`) | - | 0.575 | 0.700 | 0.626 |
| blade tips, metres before the axis (sheet left / right) | - | 0.392 / 0.507 | 0.491 / 0.615 | 0.430 / 0.549 |
| the finger-gap strip from the axis, H (`measure_fists.py`, front still; left / right) | 0.064 / 0.060 | 0.064 / 0.068 | 0.056 / 0.052 | 0.064 / 0.066 |
| finger gaps' depth (left / right) | 0.64 / 0.49 | 0.38 / 0.41 | 0.50 / 0.46 | 0.45 / 0.46 |

The sheet does not have the lean of round 13 (its strip lies where round 12's lay). `FIST_TURN` is now 0.25: the strip is back
at the sheet's place, 0.074 m of the 0.125 m are taken back, and the fingers' gaps stay (`FINGER_PINCH`, `KNUCKLE` unchanged).
What depth a front view cannot give stays UNKNOWN: the sheet shows no side.

Thumbs (`THUMBS` in the build's print): the thumb's skin stood 5.7 / 7.0 mm off the fingers (right / left); now 0.3 / 2.1 mm,
no vertex inside a finger (`THUMB_OFF` 0.004 -> 0.0005).

## 3. The lids

Cause, by measure (`measure_lid_rows.py`, `measure_lid_line_mesh.py`):
- The mesh is alike on both sides: in round 13 the line crossed in sight at 0.8720 to 0.8725 H in both eyes.
- In the front still the rows of the face stand about 0.0027 H higher than in the mesh (the still's camera stands 16 m off at
  half height, the face lies before the axis): the line showed at 0.8745 H, the sheet's lies at 0.8714 H.
- Under the line a strip of the lid's own ball stood in sight (0.870 to 0.872 H), brighter than the lid over the line (0.92
  left, 0.79 right, against 0.60 to 0.64). `measure_eyes.py` takes the brightest row under the crease as the lid, so it took
  that strip, and looked for the line under it, where there is none: 0.78 left, 0.99 right. The two differ because the still's
  light falls from one side (STATED); taken at the carved line itself the two eyes gave 0.80 and 0.76.
- A gold ball mirrors the dark before it as a level dark band across its middle (0.879 to 0.881 H in the still); the measure
  takes that band as the crease. The sheet's lid has no such band.

Mend (`build_king7.py`): the line is now an arc from corner to corner at the lid's lower edge (`LID_ARC` 0.52), what lies under
it steps back (`LID_UNDER`), the lid sits 0.0025 H lower (`LID_DZ`). In the mesh the lid's lower edge is in sight at 0.8695 to
0.8705 H in both eyes.

| `measure_eyes.py`, front still with maps | sheet | round 13 | round 14 |
|---|---|---|---|
| line over the lid's light, left / right | 0.80 / 0.85 | 0.78 / 0.99 | 0.55 / 0.52 |
| the row it takes as the line, H | 0.8714 | 0.860 (none there) | 0.878 / 0.877 |
| crease over the lid's light, mean | 0.51 | 0.39 | 0.48 |

Not closed: both eyes now read alike, but the row the measure takes is the ball's dark band, not the lid's edge, and it reads
stronger than the sheet's line. Tried and thrown away in this round: the lid leaning back from its line (`LID_HOOD` 0.0045; the
default stays 0): the lids sank into the sockets and read as dark slots (0.78 / 0.99 by the measure, as in round 13).

## 4. The instep

`K7_FOOT_RING`: a ring every 0.00125 H under the hem (0.0025 before). `measure_instep_bands.py`: the largest step between
neighbouring faces' tilts up the front's middle was 3.38 degrees, now 3.79. Finer rings did not lessen it. Not closed; the
cause of what is left is UNKNOWN (ruled out: the rings' spacing).
Outline: looked at beside the sheet, unmarked, the block's edges stand near the sheet's at the hem and at the floor; not measured
again by code in this round.

## 5. The daggers (`measure_blades.py`, front still with maps; sheet left / sheet right)

| Measure | sheet | round 13 | round 14 |
|---|---|---|---|
| breadth 0.05 to 0.10 H under the tip, H | 0.031 / 0.030 | 0.035 / 0.036 | 0.031 / 0.032 |
| the darker facet's light over the brighter's (1.0 = flat) | 0.64 / 0.71 | 0.91 / 0.86 | 0.84 / 0.65 |

`BLADE_W` 0.035 -> 0.031 H; `BLADE_RIDGE` 0.020 -> 0.032 m (half the blade's thickness at its ridge); a short guard between fist
and blade (`BLADE_GUARD`), as the sheet has one.

## 6. The maps by the generator

Robe: take 2 of 4 made (`generated/RECIPE.md`, 1b) and kept untouched; not laid: its scales have two sizes in one picture (the
light's period across: 256 px in the upper half, 205 px in the lower; take 1: 205 / 205), so `sheet_tile.py` has no one tile to
cut. Take 1 stays laid. Gold: 2 of 4, take 2 laid, unchanged. Dust, collar, ring, dagger: 1 of 4 each.
Seen in the front still with maps beside the sheet, unmarked: the gold's facets (31 mm) read as scales on arms and foot, where
the sheet's gold is brushed with fine scratches and a few dents. A third take of the gold sheet was not made in this round.

## 7. Not begun, as ruled

No larger map, no second map, no second state, no lighter copy.

## Commands

```
.tools/blender-4.5.17-linux-x64/blender -b --python pipeline/blender/gallery/kings/king7/build_king7.py
.tools/blender-4.5.17-linux-x64/blender -b out/work/king7/king7.blend --python pipeline/blender/gallery/kings/king7/bake_king7.py
.tools/blender-4.5.17-linux-x64/blender -b out/work/king7/king7_baked.blend --python pipeline/blender/gallery/kings/king7/bake_king7_light.py
python3 pipeline/blender/gallery/kings/king7/sheets_r12.py --maps pipeline/blender/gallery/kings/king7/generated/maps
```
