# Gallery hall, quality 3, trial 18: the sand ends in a lip, lies in the joints beside the drifts and banks against the plinths (in work)

Branch `quality3/hall`, on top of `ec2f5f1fada66a618c91484b2c7b66abc5ddf087` (trial 17, the beams' undersides).
Ordered by the lead on Dec 12, 5:59 AM MST (mail 52, item 3), from the second gap of Re-Judge 155: "wind-blown sand
drifts meeting the stone floor and plinth bases still transition softly; crisper drifted sand ridges banked against
the plinth corners and subtle golden sand settling into the mortar joints near the drift edge".

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was found (MEASURED, by code)

- The soft transition is not in a map. The floor's own painted sand lies 3.7 m and more from the middle line, under
  the drifts' mesh (`sand.glb`, whose rim lies 1.4 to 2.3 m out). The edge that shows is the feather in the sand's
  fragment shader (`applySandEdgeFeather` in `src/world/gallery/architecture/loader.ts`): the sand faded in over
  35 mm of its height, which on the thin lip is 25 to 60 cm of floor.
- The sand's colour sheet repeats every 3.5 m along the hall, which is the plinths' spacing, but the hall runs on past
  the last plinths at both ends. Ridges painted round the plinths in that sheet therefore showed as two bare
  rectangles of ridge at each end of the hall (seen in near-door in a preview). That way was dropped.

## What changed

- `src/world/gallery/architecture/loader.ts`, the sand's edge feather only (its shader text; no other material):
  - the lip: the sand comes in over 7 mm of its height (0.007 to 0.014 m) instead of 35 mm, and the wind noise now
    scales the height (by 0.27 to 1.73) instead of adding to it, so the edge is a scalloped line and the sand is never
    there at the mesh's own rim. Sand thicker than 46 mm is whole, as before.
  - the plinths: within 0.42 m of a plinth's footprint (read from the sand's own position; fifteen plinths, the
    broken one left alone) the sand's colour takes a dark crease at the stone (0.36 deep, e-fold 22 mm), a pale crest
    45 to 105 mm out (0.16, half as much again at the corners) and fine ripples that follow the base and die by 0.34 m.
- `public/assets/gallery/architecture/maps/floor_albedo.png` (2048 x 1024, RGB, as before): from 0.75 m out from the
  middle line the joints begin to hold sand and by 1.55 m they are full, in uneven patches, with a little sand over
  the joints' lips. The middle of the aisle keeps its dark joints.
- `pipeline/blender/gallery_hall/settle_sand_in_floor_joints.py` (new): the script that does it, once, from the sheet
  as at `ec2f5f1f` and `floor_orm.png` (read only).
- `public/assets/gallery/architecture/manifest.json`: the sheet's bytes and sha256, by
  `node tools/gallery-architecture-inventory.mjs --write`.
- No mesh, triangle, UV, loader order, draw order, light sheet, collision, timing, sound or camera change. No new
  texture, no new draw call. `sand.glb`, `sand_albedo.png` and the other sheets keep their bytes.

## What was measured

### Sheet

Joint texels 119,233; over half full 76,017; texels changed 371,544 of 2,097,152, all 0.78 m and more from the middle
line (columns 151-842 and 1207-1890); the sheet's own sand texels changed 0. Mean R,G,B 155.3, 144.4, 128.7 ->
158.8, 147.2, 130.2. Bytes 1,643,068 -> 1,708,371; sha256 begins `5c89f71576fac4a8c229`.

### Pictures: head `ec2f5f1f` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| gallery.look, rough | 132,328 (14.36 %) | 110,75,67 | 0.5018, 0.4148, 0.2694 | 38,740 |
| gallery.look, film | 142,996 (15.52 %) | 108,72,53 | 0.4928, 0.4075, 0.2651 | 38,975 |
| gallery.test, rough | 142,330 (15.44 %) | 111,78,65 | 0.5594, 0.4152, 0.2532 | 42,494 |
| gallery.test, film | 151,492 (16.44 %) | 109,71,58 | 0.5488, 0.4075, 0.2484 | 42,717 |
| reverse (gallery-back), fires lit | 121,686 (13.20 %) | 97,66,52 | 0.4436, 0.2782, 0.1813 | 37,899 |
| reverse, fires out | 80,540 (8.74 %) | 95,63,35 | 0.6998, 0.5473, 0.2834 | 45,134 |
| gallery-fwd, fires lit | 127,117 (13.79 %) | 103,81,72 | 0.5558, 0.6299, 0.5052 | 46,814 |
| gallery-fwd, fires out | 80,563 (8.74 %) | 98,67,45 | 0.7045, 0.5585, 0.2920 | 45,037 |
| near-door, fires lit | 61,881 (6.71 %) | 53,18,12 | 0.1650, 0.0663, 0.0224 | 15,007 |
| near-door, fires out | 28,913 (3.14 %) | 76,41,21 | 0.2351, 0.1520, 0.0674 | 17,217 |

Head against a second head page: 0 px in all ten views. Walking view at player height looking down at a plinth of the
right row (`[0.6,-1.85,-77] -> [2.6,-3.3,-79.6]`): 260,780 px, max 114,97,70.

### Time (same session, 30 draws a leg, base = build of `54858084`, trial = LINKED build of this tree)

| view | base medians (ms) | trial medians (ms) | trial against base | base spread |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 992.0, 994.8, 999.7 | 1004.9, 995.4 | +0.47 % | 0.77 % |
| gallery.look, rough | 2293.4, 2263.1, 2289.7 | 2277.6, 2293.3 | +0.15 % | 1.33 % |

Draw calls 147 and 255 and triangles 356,313 and 1,129,768, as at the head. The cap was +1.5 %.

### Tests, on the trial tree with `dist` linked to the trial build

typecheck exit 0; `npm test` 108 files, 728 of 728; `node tools/gate.mjs --start` 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE.

## Previews that were turned down on the way (MEASURED pictures, STATED judgement)

1. Lip at 0.019 to 0.026 m with the noise added as before: dark gashes at the edge and bare dark floor (the floor's
   baked light is dark where thicker sand lay). Changed to the scaled noise at 0.007 to 0.014 m; in the next preview
   the gashes and the bare dark floor were gone.
2. Ridges round the plinths painted in `sand_albedo.png`: ghost ridges at both ends of the hall (above). Moved into
   the sand's shader, where the hall's ends are left bare.

## STATED, not measured

- The look: the drift now ends on the paving in a scalloped lip a few centimetres wide instead of a haze; the joints
  beside the drifts hold pale gold sand while the middle of the aisle keeps dark joints; each plinth sits in the sand
  with a dark line at the stone and a pale banked ridge just out from it.
- No seam (a line across one surface) and no halo (a pale or dark band that follows the edge) was seen by eye in
  near-door, gallery.look, gallery-fwd or the reverse view with the fires lit.
- With the fires out (camp sun) the sand is far lighter than the paving beside it (luma about 108 against 70 at the
  lip in gallery-fwd), so the 1 to 2 px lip reads there as a cut line with near-straight runs of half a metre to a
  metre. CORRECTED Dec 12, 8:40 AM MT: an earlier wording of this line said the lip uncovers darker paving, that the
  strip of paving at the foot of the south wall left of the doorway is dark because of this trial, and that the
  nearest row of paving in gallery-fwd is darker than at the head. MEASURED afterwards on the chain's own pictures,
  none of that holds: the middle paving is the same at `ec2f5f1f` and at this trial (gallery-fwd fires out, x 600-680,
  y 690-715: 115,69,28 in both), the strip at the foot of the south wall is the same in both within 3 of 255, and the
  trial makes 5,693 px lighter and 827 px darker (by over 8) in near-door fires out. The lip itself is taken up in
  trial 19 (`q3-trial19-sand-lip-fires-out.md`).
- Where the sand lies. By the formula the sand now begins at 7 mm of height divided by the wind scale and is whole at
  14 mm divided by it (scale 0.275 to 1.725): sand thinner than 4 to 25 mm, by the noise, no longer shows, where the
  old feather showed it as a film (8 % at 7 mm, 31 % at 14 mm, 80 % at 26 mm); thicker sand is whole sooner. So the
  thin film over the paving is gone and the paving reads a little wider at the foot of gallery-fwd, while the body of
  each drift ends more firmly.
- The plinths' crease and crest are quiet (a few of 255 in the judge's views); they show best at walking height.
