# King 7, round 19 (in work)

Asked by the lead (follow-up 19, Dec 3, 2026, 10:11 PM MST): merge `origin/main` (`d33a87a`), lay the lids' border flush on the
skin and look for the far eye's dark crease in the world close, bring the gold's facets' share back to 0.233 and its swing to
0.059 with the marks near 8.1 / 6.0 mm, the four stills. Read 22:11:50 MST, limit 23:11:50. No generator call, no paid call, no
light code changed, no colour set.

## 1. Merge

`origin/main` `d33a87a` merged as `db6ddd0`. Git reported conflicts in King 7's own nine asset files only (main holds an earlier
landing of them); this branch's files were kept.

The hall's picture differs between `909beef` and `d33a87a` with the same assets (close still, the left 700 columns: mean light
0.300 against 0.317), so "before" below is round 18's assets (`abd59f5`) in a close still taken anew on `d33a87a` (a copy of the
tree at `db6ddd0`, fresh `npm run build`), not round 18's own still.

## 2. Eyes

Measured first (`K7_EYE_FLUSH_DBG=1`, the build prints it): over the upper lid the almond's dome fell from 5 mm before the
socket's skin to 8 mm behind it within 8 mm of height, some 58 degrees between the two, and only about 3.6 mm of upper lid stood
between the opening's edge and the skin. Under the ball it crossed at 0.85 to 0.9 of the almond's half height, at the nose's side
at 0.75; at the temple's side it stood 10 to 20 mm before the skin out to its border. So the line over the lid was a sharp corner
under the brow.

`build_king7.py`, `K7_EYE_FLUSH` 1: each vertex of the almond's front now lies at the soft least of the dome's depth and the
skin's (`-k log(exp(-y_dome / k) + exp(-y_skin / k))`, k = `K7_EYE_FLUSH_K` 0.0010 H = 3.5 mm): the dome where it stands well
before the skin, the skin's own surface where the dome ran under it, a hollow round of about k in place of the corner. The
border that lies on the skin where the dome ran under it by more than 3 k is taken out. The ball's crest moved by 1.15 mm at
most. Triangles 38,812 -> 39,256.

Found on the way (first chain): laid flush, the almonds are nearly flat open sheets, and Blender's rule for the faces' side
turned them inside out; the world drew holes for eyes (the clay did not show it). The build now turns each almond face to the
front itself (1,524 of 1,686 turned).

World close stills on `d33a87a`, read at the same places (`measure_lid_crease.py`, new; `measure_eye_close_still.py`). Far / near
eye. A line's light over the darker of its two sides: 1 means no line stands there.

| Measure | Before (`abd59f5` assets) | After |
| --- | --- | --- |
| line over the upper lid, light | 0.198 / 0.162 | 0.220 / 0.211 |
| the same over its darker side (ball or brow) | 0.544 / 0.590 | 0.621 / 0.734 |
| line under the lower lid, light | 0.210 / 0.114 | 0.272 / 0.148 |
| the same over its darker side (ball or cheek) | 0.629 / 0.519 | 0.889 / 0.618 |
| ball over the skin round it (sheet, front: 0.82 / 0.72) | 0.757 / 1.130 | 0.780 / 1.109 |
| ball's darkest tenth over the skin | 0.334 / 0.562 | 0.398 / 0.568 |

What this shows (MEASURED): every line is lighter, the far eye's lower one nearly gone (0.889), but the line over the far eye's
upper lid is not cleared (0.621 of its darker side). Seen, enlarged, beside the before still, unmarked: the sharp dark arc under
the brow is gone; a softer, broader shade lies in the hollow over the lid, and the upper lid reads taller and less crisp.

What is left (STATED): the dome still runs back under the brow at a steep angle, so the hollow itself looks up and away from the
torch. Next: a flatter upper lid (the dome's depth under the brow lessened, or its upper half drawn forward to the brow's own
slope), measured the same way.

## 3. Gold

`bake_king7.py`: the sheet laid 1 to 1 again (`K7_HAMMER_ACROSS` 1.0), depth 1.27 mm, roughness swing 0.44. `sheets_r12.py`: the
height softened across alone by 3.5 px more (`K7_FINE_ACROSS`; a pixel is 0.415 mm on the figure), less its blur over 16 px
(`K7_FINE_OVER`). The marks grow longer across; the dents' rows stay where they are.

| Front maps still (`measure_gold_grain.py`) | Sheet `T-E` | Round 17 | Before (round 18) | First try (20 px, 1.2 mm, 0.42) | After |
| --- | --- | --- | --- | --- | --- |
| mark across, mm | 8.1 | 6.6 | 7.3 | 7.9 | 7.4 |
| mark up, mm | 6.0 | 6.3 | 6.3 | 6.1 | 5.7 |
| swing | 0.0593 | 0.0582 | 0.0542 | 0.0551 | 0.0618 |
| facets' share (20 to 45 mm) | 0.233 | 0.239 | 0.318 | 0.280 | 0.225 |

What it does not do: marks across 7.4 mm against the sheet's 8.1 (the first try's 7.9 fell back as the blur was shortened to
bring the facets' share down). Between the two tries lies a blur near 17 px with a little more softening across.

## 4. Checks and commands

`npm run typecheck` 0; `npm test` 48 files, 397 tests pass; `npm run build` fresh before the world stills.

```
B=.tools/blender-4.5.17-linux-x64/blender; K=pipeline/blender/gallery/kings/king7; W=out/work/king7
$B -b --python $K/build_king7.py
$B -b $W/king7.blend --python $K/render_king7.py -- clay $W/clay.png
$B -b $W/king7.blend --python $K/bake_king7.py
$B -b $W/king7_baked.blend --python $K/bake_king7_light.py
python3 $K/sheets_r12.py --maps $K/generated/maps
npm run build
$B -b $W/king7_baked.blend --python $K/render_king7.py -- maps $W/maps.png
npm run still -- --view gallery.king7.close --tier film --size 2720x1530
npm run still -- --view gallery.king7.feet --tier film --size 2720x1530
python3 $K/measure_lid_crease.py $W/r17_eye_points.json <world close still> ...
python3 $K/measure_eye_close_still.py $W/r17_eye_points.json <world close still> ...
python3 $K/measure_gold_grain.py $W/maps.png
```

Left as they are: the daggers, the arms and fists, the robe (take 1 laid), the middle band, the crack at the feet.
