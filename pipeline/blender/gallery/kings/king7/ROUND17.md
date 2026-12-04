# King 7, round 17 (in work)

Asked by the lead (follow-up 17, Dec 3, 2026, 8:53 PM MST): merge `origin/main`, the eyes (why the ball is darker than the skin,
why a dark line rings the lids), the gold finish from the kept takes, the four stills. Read 20:53:29 MST, limit 21:53:29.
`origin/main` merged at `a3ca19a` (merge commit `66b78e9`); the world stills stand on it, after a fresh `npm run build`.
No generator call, no paid call, no light code changed, no colour set (the albedo's light is 0.80 on ball, lids and skin alike).

## 1. Eyes: the diagnosis

`diag_eye_maps.py`: rays from the close view's camera through each eye's window (step 1, in Blender, on the baked mesh), then the
shipped maps read where each ray strikes (step 2), then the world close still read at the same places (step 3). Far / near eye.

| Checked at `924fb11` | Skin round the eye | Ball | Lower lid | Ring (ball to lids, lids to skin) | Finding |
| --- | --- | --- | --- | --- | --- |
| baked occlusion (ORM red) | 0.856 / 0.857 | 0.854 / 0.865 | 0.751 / 0.766 | 0.745 / 0.737 | not the ball's cause; a small part of the line |
| roughness (ORM green) | 0.363 / 0.373 | 0.377 / 0.394 | | | not the cause |
| metal (ORM blue) | 0.92 | 0.92 | 0.92 | 0.92 | not the cause |
| normal map's tilt | 0.04 to 0.08 everywhere | | | | not the cause; the normals point out |
| albedo's light | 0.80 | 0.80 | 0.80 | 0.80 | no colour difference |
| fire sheet, torch left 2 (it faces the eyes) | 0.272 / 0.208 | 0.270 / 0.279 | | mean 0.24 / 0.20, darkest tenth 0.075 / 0.040 | the ball is as light as the skin; the ring is the dark line |
| fire sheet, torch right 2 | 0.988 / (behind) | 0.403 / (behind) | | | the far eye's window holds temple skin that right 2 lights from the side (cosine 0.43; the ball's 0.09) |

So (MEASURED): the ball was not darker than the skin by its own maps. The far eye's 0.62 came from the skin it was set against:
that window reaches the temple, which torch right 2 lights and the ball does not face. Against skin that faces as the ball does
(within 25 degrees) round 16's ball stood at 0.69 / 0.84. The dark line was built: in `build_king7.py` the ball's and the lids'
relief both fell to nothing at the opening's edge (a V-groove round the ball), and the almond's hidden back half lay with black
texels beside the lids' in the 1024 light sheets (the ball is about 14 x 5 texels there).

## 2. Eyes: what changed (`build_king7.py`)

- No groove (`K7_EYE_GROOVE` 0; 1 gives round 16's): the lids keep their thickness (`EYE_LID_T` 0.0010 H) up to their edge, and the
  ball rises from just under it (`EYE_STEP_UP` 0.0005 H under the upper lid, `EYE_STEP_DN` 0.0001 H over the lower one).
- The rim (`EYE_RIM` 0.0003 H, was 0.0007) lies on the upper lid's edge only. The ball's crest `EYE_BALL` 0.0012 H (was 0.0016).
- The almond's hidden back half is taken out (`K7_EYE_BACK` 0): 43,654 -> 42,326 triangles.

| Measure (far / near eye) | Sheet `T-E` | Before `924fb11` | After |
| --- | --- | --- | --- |
| world close: ball over the skin round it (`measure_eye_close_still.py`) | 0.82 / 0.72 (front, of its window) | 0.619 / 0.939 | 0.698 / 1.043 |
| world close: ball over skin that faces as it does (`diag_eye_maps.py --still`) | | 0.694 / 0.839 | 0.803 / 0.977 |
| world close: the ring's darkest tenth over the ball | | 0.462 / 0.269 | 0.353 / 0.338 |
| fire sheet left 2: the ring's darkest tenth | | 0.075 / 0.040 | 0.085 / 0.064 |
| fire sheet left 2: ball / skin | | 0.270 / 0.279 over 0.272 / 0.208 | 0.281 / 0.256 over 0.278 / 0.208 |
| occlusion: ball / ring | | 0.854 / 0.865, 0.745 / 0.737 | 0.874 / 0.880, 0.734 / 0.767 |
| ball's share of the almond, close angle (`measure_eye_close.py`) | | 0.184 / 0.173 | 0.184 / 0.179 |
| ball before the skin round it, mm | raised (seen) | +4.7 / +6.4 | +6.0 / +8.8 |
| front maps still: ball over its window (`measure_eye_profile.py`) | 0.82 / 0.72 | 1.00 / 1.22 | 1.02 / 1.26 |
| front maps still: lids' likeness to the sheet | 1 | 0.545 / 0.355 | 0.563 / 0.405 |

What it does not do yet: the far eye's ring is not gone (its darkest tenth over the ball fell there, 0.46 -> 0.35; as light,
0.113 -> 0.099, while the near eye's rose 0.061 -> 0.085); a thin dark edge still lies under the upper lid and along the ball's
lower edge. UNKNOWN which texels hold it: the skin under the almond (hidden, black in the light sheets, beside the lids' texels)
is the next thing to take out. In neutral front light the ball is brighter than its window (1.02 / 1.26), where the sheet's is
darker (0.82 / 0.72): the sheet's ball lies under its lid's shade, ours stands proud.

## 3. Gold: take 4 again, no new take

`sheets_r12.py` `hammer_tile`: the height is the picture's light less its blur over 22 px (`K7_FINE_OVER`; round 16: 12 px, and
40 px in its first bake). A blur over 22 px lets 0.82 of the 20 to 45 mm band through (12 px: 0.40), so the wavy ground under the
marks comes back in part. `bake_king7.py`: `HAMMER_DEPTH` 1.2 mm (was 1.1), `HAMMER_ROUGH` 0.42 (was 0.38).

| Front maps still (`measure_gold_grain.py`) | Sheet `T-E` | Before `924fb11` | After, first bake (1.1 mm, 0.38) | After (1.2 mm, 0.42) |
| --- | --- | --- | --- | --- |
| mark across, mm | 8.1 | 5.9 | 6.6 | 6.6 |
| mark up, mm | 6.0 | 5.7 | 6.2 | 6.3 |
| swing | 0.0593 | 0.0594 | 0.0534 | 0.0582 |
| facets' share (20 to 45 mm) | 0.233 | 0.130 | 0.240 | 0.239 |

The relief map `generated/maps/king7_gold_hammer_relief_take4.png` is made anew (sha256 in `maps.json` and `MAPS.md`).

## 4. Commands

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
$B -b $W/king7_baked.blend --python $K/diag_eye_maps.py -- $PWD/$W/hits.json
python3 $K/diag_eye_maps.py $W/hits.json
python3 $K/diag_eye_maps.py --still $W/hits.json <world close still>
python3 $K/measure_gold_grain.py $W/maps.png
```

Left as they are: the daggers, the arms and fists, the robe (take 1 laid), the middle band, the crack at the feet. The second
state and the lighter copy wait, as asked.
