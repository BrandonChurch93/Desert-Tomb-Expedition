# King 7, round 15 (in work)

Dec 3, 2026, read 2:19 PM MST. Branch `agent/king7-mpfb`. `origin/main` merged twice: `75db655` (as `f8b09b7`) and `a9f5c5d`
(the seventh landing `75414a1` in it; this king's files kept as this branch has them); the world stills stand on `a9f5c5d`, after
a fresh `npm run build`. No colour was changed for the hall, no light code.

## 1. The gold's surface (`measure_gold_grain.py`)

Looked at beside the sheet, unmarked: the sheet's gold is satin, brushed, with hairline scratches and broad soft patches, and
has no facets; round 14's (take 2) read as scales. Take 3 of the generator (`generated/king7_gold_hammer_gen_take3.png`, recipe
`generated/RECIPE.md`, 2c): on the picture its marks are 1.8 px broad and 32 px long (take 2: 14 px by 30 px).

The measure, on the foot block's front (0.035 to 0.065 H up, -0.050 to +0.015 H from the axis), in the front still with maps and
on the sheet: `facet_share` is the share of the patch's swing of light that lies in marks 20 to 45 mm broad (the facets' size);
`swing` is the patch's whole swing of light; the marks' breadth across and up.

| | sheet | round 12 (take 1) | round 13 (take 2) | round 14 (take 2) | round 15 (take 3) |
|---|---|---|---|---|---|
| `facet_share` | 0.233 | 0.175 | 0.516 | 0.552 | 0.233 |
| `swing` | 0.059 | 0.019 | 0.040 | 0.039 | 0.035 |
| marks across, mm | 8.1 | | | 6.0 | 4.0 |
| marks up, mm | 6.0 | | | 21.4 | 15.9 |

How it is laid (`sheets_r12.py`, `hammer_tile`; `bake_king7.py`): height = the picture's light softened by 3 px less its blur
over 40 px, 0.5 mm deep (was 1.0 mm); roughness = the same with the picture's broad patches (30 px less 400 px) over it, swing
0.22 (was 0.14); 0.80 m to the picture (was 0.40 m), made to repeat with no mirror picture.

Still apart: the sheet's swing is larger (its broad worn patches are stronger), and its marks are as broad as long where ours
run up the block as streaks. The sheet's hairline scratches lie under the map's texel (1.7 mm on the block).

## 2. The lids

One measure that picks no row (`measure_eye_profile.py`): each eye's window (the sheet's eye spacing, a lid's breadth), its
median light row by row from 0.856 to 0.904 H in steps of 0.002 H. Given: how the still's row profile runs with the sheet's
(`corr`, and `rms` of the difference), the dark band's lowest and highest row (light under 0.90 of the window's), and `ball`,
the brightest row inside the band against the window's light (the lid's dome: over 1 it reads as a lit ball).

On the mesh (`measure_eye_mesh.py`, rays from the front still's camera through the same rows): which rows show the lid, which
show skin that looks down by more than 10 degrees (the dark under the brow), and how far each lies behind the brow.

| | sheet | round 12 | round 13 | round 14 | round 14's thrown-away hood take | round 15 |
|---|---|---|---|---|---|---|
| `corr`, left / right eye | 1 / 1 | 0.44 / 0.30 | 0.45 / 0.31 | 0.54 / 0.43 | 0.67 / 0.59 | first try 0.83 / 0.68; second try 0.88 / 0.73; the take 0.57 / 0.45 |
| dark band, H | 0.870 to 0.890 | | | 0.878 to 0.894 | 0.874 to 0.894 / 0.892 | first 0.872 to 0.894 / 0.874 to 0.892; second 0.872 to 0.890 / 0.868 to 0.890; the take 0.876 to 0.894 / 0.878 to 0.892 |
| `ball` | 0.82 / 0.72 | | | 1.03 / 1.22 | 0.68 / 0.87 | first 0.78 / 0.79; second 0.99 / 1.01; the take 1.00 / 1.21 |
| `rms` | 0 | | | 0.263 / 0.343 | | first 0.175 / 0.253; second 0.286 / 0.265; the take 0.249 / 0.332 |
| mesh: lid in sight, H | | | | | | first 0.868 to 0.876; second 0.862 to 0.880 |
| mesh: dark wall under the brow, H | | | | | | first 0.878 to 0.888; second 0.882 to 0.886 |

The old measure (round 14: the line's own row against the lid over it) threw away the nearer take: it judged one row.

Two tries were built, baked and drawn whole in this round (`build_king7.py`, by the environment's values):

- First try: the socket and the lid together 0.0035 H down (`K7_EYE_DZ`), the lid leaning back by 0.0045 H (`K7_LID_HOOD`). Its
  lid stood behind the socket's wall: in sight over 0.008 H only, with the wall under the brow dark over 0.010 H above it. In
  the front still it read as dark slots.
- Second try: besides, the lid taller (`K7_LID_SZ` 1.16 -> 1.45) and prouder (`K7_LID_PROUD` 0.0015 -> 0.0030 H), leaning back
  less (`K7_LID_HOOD` 0.0012), the socket shallower (`K7_SOCKET` 0.0040 -> 0.0025 H), the crease lighter (`K7_CREASE` 0.0022 ->
  0.0008 H). In the front still it read as shut, domed lids, larger and darker than the sheet's. In the world's close view,
  seen from the aisle below, a black rim stood round each lid and the eyes read as dark hollows: worse than round 14's.

Both front-still measures moved toward the sheet, and the world's close view, which the front still's measure does not see,
got worse. So the round's take keeps round 14's lids unchanged (all six values as in `29cd7e0`), and the lids are not mended in
this round. What the measure lacks: the same rows read in the close view's own angle (from the aisle, below), which is where
the lids are judged.

## 3. The instep

The cause (`measure_instep_bands.py`, read on the mesh): in the zone under the hem each column of the foot block runs from the
block's flat face to the hem's rounded plan, so every quad there is twisted, and its two triangles stand apart by the twist
times the quad's breadth (6.08 / 4.77, 8.44 / 6.48, 11.36 / 8.51 degrees, in turn). It does not depend on the rings' spacing,
which is why finer rings in round 14 did not help. The smooth normals run evenly (about 1 degree per 2 mm).

The mend: the zone twice as tall (0.026 -> 0.052 H, `K7_FOOT_ZONE`), so the twist per quad halves; rings every 0.0025 H.

| | before (round 14) | after |
|---|---|---|
| face normals: largest step from row to row (2 mm), degrees | 3.79 | 1.91 |
| the baked normal map along the same rows: largest step, degrees | 8.81 | 3.21 |
| smooth normals: steps over the tolerance | 15 | 2 (both at the sole's edge, 10 and 12 mm) |

## 4. The thumbs

`THUMB_OFF_L` -0.0016 (the left hand's own). Nearest skin of a finger to the thumb: right 0.3 mm, left 2.1 -> 0.1 mm; no
vertex inside a finger (at -0.0022 one vertex stood 1.2 mm inside).

## 5. The blades' facets (`measure_blades.py`, the darker facet's light over the brighter's, front still with maps)

| | sheet | round 14 | round 15 |
|---|---|---|---|
| blade at the picture's left | 0.64 | 0.84 | 0.73 (the take, 8 degrees); 0.75 at 14 degrees (tried) |
| blade at the picture's right | 0.71 | 0.65 | 0.65 |

The blade at the picture's left is rolled about its own axis (`K7_BLADE_ROLL_L`, 8 degrees). Not mended: both blades' ridges
lie 0.005 to 0.006 H to the picture's left of the sheet's (sheet +0.0032 / +0.0032 H from the blade's middle, ours -0.0040 / -0.0024).

## 6. The robe

Take 3 (`generated/king7_scale_inlay_gen_take3.png`, recipe 1c): one scale size except in its top quarter (171 px across in
both halves; a scale 342 px broad, rows 205 px), but a row is 0.60 of a scale's breadth where the sheet's is 0.894 (take 1's
0.862): laid, it would be drawn out by 49 % in height. Not laid; take 1 stays. Robe: 3 of 4 takes.

## 7. Takes of the generator so far

Robe 3 of 4 (take 1 laid). Gold 3 of 4 (take 3 laid). Dust, collar, ring, dagger: 1 of 4 each.

## 8. The commands

```
B=.tools/blender-4.5.17-linux-x64/blender; K=pipeline/blender/gallery/kings/king7; W=out/work/king7
$B -b --python $K/build_king7.py
$B -b $W/king7.blend --python $K/bake_king7.py
$B -b $W/king7_baked.blend --python $K/bake_king7_light.py
python3 $K/sheets_r12.py --maps $K/generated/maps
$B -b $W/king7_baked.blend --python $K/render_king7.py -- maps $W/r15_maps.png
$B -b $W/king7.blend --python $K/render_king7.py -- clay $W/r15_clay.png
python3 $K/measure_gold_grain.py $W/r15_maps.png; python3 $K/measure_eye_profile.py $W/r15_maps.png
python3 $K/measure_blades.py $W/r15_maps.png; $B -b $W/king7.blend --python $K/measure_eye_mesh.py
$B -b $W/king7.blend --python $K/measure_instep_bands.py -- $W/r15_instep_after.json
npm run build; npm run still -- --view gallery.king7.close --tier film --size 2720x1530
```
