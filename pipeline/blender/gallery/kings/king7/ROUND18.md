# King 7, round 18 (in work)

Asked by the lead (follow-up 18, Dec 3, 2026, 9:29 PM MST): merge `origin/main`, take out the hidden skin under the eye almond
and look for the far eye's dark line in the world close, draw the gold's marks out across toward 8.1 mm, the four stills.
Read 21:29:26 MST, limit 22:29:26. No generator call, no paid call, no light code changed, no colour set.

## 1. Merge

`origin/main` `909beef` merged as `fd3e3e7`. Git reported conflicts in King 7's own nine asset files (main holds an earlier
landing of them); this branch's files were kept. Nothing else conflicted.

The hall on `909beef` is lighter than at round 17: the same round 17 assets, close still, read 0.349 / 0.321 on the eye balls
where round 17's still read 0.281 / 0.251. So "before" below is round 17's assets (`bdec232`) in a still taken anew on
`909beef` after a fresh `npm run build`, not round 17's own still.

## 2. Eyes

`build_king7.py`:

- Hidden faces at the eyes are taken out (`K7_EYE_HID` 1): the socket's skin behind the almond's front (380 and 381 faces) and
  the almond's border behind the skin's front (745 of 1,090 faces each side), with the back half 2,365 faces in all;
  43,654 (round 16) -> 42,326 (round 17) -> 38,812 triangles. The clay still shows no hole.
- Found while doing it: the almond's vertices were taken as "the last ones in the mesh's order"; once skin is removed a new
  vertex can take a removed one's place, and the second eye lost its ball. They are now found as "not there before", and all
  the eyes' removals happen after both are shaped.
- The ball's lower edge (`K7_EYE_RIM_DN` 0.0005 H): under its crest the ball falls with no slope at its edge onto a lower lid
  that swells 1.75 mm up to meet it. Before, a wall of 3.5 mm in 7 mm stood there and faced the floor.
- The step under the upper lid: `EYE_STEP_UP` 0.0005 -> 0.0002 H.

Far / near eye. World close stills on `909beef`.

| Measure | Sheet `T-E` | Before (`bdec232` assets) | Hidden faces out only | After |
| --- | --- | --- | --- | --- |
| ball over the skin round it, same places (`measure_eye_close_still.py`) | 0.82 / 0.72 (front, of its window) | 0.694 / 1.053 | 0.711 / 1.074 | 0.743 / 1.120 |
| ball's light | | 0.338 / 0.318 | 0.345 / 0.322 | 0.361 / 0.336 |
| ring's darkest tenth, light (`diag_eye_maps.py --still`, each mesh's own rays) | | 0.139 / 0.127 | 0.128 / 0.087 | 0.123 / 0.087 |
| fire sheet left 2: the ring's darkest tenth | | 0.085 / 0.064 | 0.067 / 0.039 | 0.077 / 0.034 |
| occlusion: ball, ring | | 0.874 / 0.880, 0.734 / 0.767 | 0.865 / 0.883, 0.738 / 0.728 | 0.874 / 0.890, 0.753 / 0.741 |
| front maps still: ball over its window (`measure_eye_profile.py`) | 0.82 / 0.72 | 1.02 / 1.26 | | 0.96 / 1.19 |
| front maps still: lids' likeness to the sheet | 1 | 0.563 / 0.405 | | 0.603 / 0.429 |

What this shows (MEASURED): taking out every hidden face did not clear the line. The ring's darkest texels in the light
sheet stayed as dark (0.085 / 0.064 -> 0.067 / 0.039), and the ring's darkest tenth in the still did not rise. Hidden texels
were not its cause. The ball itself is lighter, and the dark crescent under the far eye's ball is narrower (seen, enlarged,
beside the before still, unmarked).

What is left (STATED, from the enlarged stills): a thin dark line along the upper lid's edge and a short one under the ball.
The almond's lids and the socket's skin are two surfaces that cross at an angle, so a crease runs all round the lids; polished
gold shows a crease as a line. Next: lay the lids' border flush onto the skin (blend the almond's rim into the skin's own
surface over its outer quarter), so that no crease is left. Not done in this round: time.

## 3. Gold

`bake_king7.py`: the sheet is drawn out sideways on the figure by 1.23 (`K7_HAMMER_ACROSS`; the box projection's x and y
against z). `sheets_r12.py`: relief less its blur over 15 px (`K7_FINE_OVER`). Depth 0.72 mm, roughness swing 0.25.

| Front maps still (`measure_gold_grain.py`) | Sheet `T-E` | Before `bdec232` | Drawn out 1.23, round 17's values | After (15 px, 0.72 mm, 0.25) |
| --- | --- | --- | --- | --- |
| mark across, mm | 8.1 | 6.6 | 7.4 | 7.3 |
| mark up, mm | 6.0 | 6.3 | 6.7 | 6.3 |
| swing | 0.0593 | 0.0582 | 0.0958 | 0.0542 |
| facets' share (20 to 45 mm) | 0.233 | 0.239 | 0.382 | 0.318 |

What it does not do: the facets' share is over the sheet's (0.318 against 0.233) and the swing a little under (0.0542).
Drawing the sheet out moves the facets' share with the marks: the dents lie in rows, and their spacing across enters the 20 to
45 mm band as it is drawn out (STATED, from the enlarged stills). The measure reads one patch of the foot block, and another
part of the sheet lies there once it is drawn out, so the swing rose to 0.0958 before the depth was lowered. Marks across 8.1
with facets 0.233 is not reached by scaling this take alone.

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
$B -b $W/king7_baked.blend --python $K/diag_eye_maps.py -- $PWD/$W/hits.json
python3 $K/diag_eye_maps.py $W/hits.json
python3 $K/diag_eye_maps.py --still $W/hits.json <world close still>
python3 $K/measure_gold_grain.py $W/maps.png
```

Left as they are: the daggers, the arms and fists, the robe (take 1 laid), the middle band, the crack at the feet.
