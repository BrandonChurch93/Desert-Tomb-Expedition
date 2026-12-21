# Gallery hall, quality 3, trial 19: the sand's lip comes in over 14 mm, so it is no cut line with the fires out (in work)

Branch `quality3/hall`, on top of `636f6a88d936f3c01005b144073baffd9038d424` (trial 18 and its report correction).
Ordered by the lead on Dec 12, 7:44 AM MST (mail 53, item 3): "a repair trial for the fires-out sand edge. Soften the
hard step of tone (for example a wider tone feather across the lip, or a thin dust veil on the paving just outside it)
without bringing back the film look when the fires are lit."

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was found (MEASURED, by code, on the trial 18 chain's own pictures)

- With the fires out the sand is much lighter than the paving beside it: in gallery-fwd, row 700-706, the paving at
  the lip has luma 69 to 70 and the sand 108 to 119; with the fires lit the same row has 142 against 184. The step is
  54 % of the paving's tone with the fires out and 30 % lit.
- Trial 18's lip crossed that step in 1 to 2 px: gallery-fwd fires out, row 560-564, luma 68, 77, 100, 109 at 6 px
  steps (a rise of 23 in 6 px).
- The paving is not darker under the lip than it was: the middle paving and the strip at the foot of the south wall
  are the same at `ec2f5f1f` and at trial 18 (within 3 of 255). The paving does fall off by 10 to 15 % from the middle
  line to the lip with the fires out (luma 78 to 82 in the middle, 69 to 70 at the lip, same slab row).
- The floor's colour sheet and its occlusion channel are flat across the hall's width (column means 137 to 160 and
  241 to 246). The hall's four light sheets hold the torches' light only and are not summed when the fires are out
  (trial 17 changed 6,740 of their texels and every fires-out view changed by 0 px). So a change to the light sheets
  cannot change a fires-out view; that fall-off comes from the camp sun and sky, which stay as ruled.

## What changed

- `src/world/gallery/architecture/loader.ts`, the sand's edge feather only: the sand comes in between 6 and 20 mm of
  its (wind-scaled) height instead of between 7 and 14 mm. One `smoothstep`'s two numbers, one named float, the cache
  key. Nothing else.
- `reports/gallery/q3-trial18-sand-edge.md`: its fires-out line corrected (it said the lip uncovers darker paving;
  measured, it does not).
- No mesh, triangle, UV, map, light sheet, draw order, collision, timing, sound or camera change. No new draw call.

## Previews (two LINKED builds, four views each; MEASURED profiles, STATED choice)

- A: the lip over 6 to 20 mm. Gallery-fwd fires out, row 560-564: luma 68, 73, 86, 98, 104, 108 (largest rise 13 in
  6 px, against 23 at trial 18).
- B: A and a dust veil just outside the lip (0.18 x grain, from 0.5 to 6 mm). Same row: 70, 75, 79, 78, 86, 98, 104:
  a pale shoulder about 24 px wide before the lip, in the lit view too (144 to 152). It read as a band that follows
  the edge, which is what a halo is. Not taken.

## What was measured for A (the trial)

### Pictures: head `636f6a88` (build of trial 18) against the trial, and head against a second head page

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| gallery.test, rough | 20,350 (2.21 %) | 43,45,38 | 0.0775, 0.0681, 0.0502 | 8,919 |
| gallery.test, film | 20,656 (2.24 %) | 35,42,34 | 0.0754, 0.0663, 0.0491 | 8,914 |
| gallery.look, rough | 18,145 (1.97 %) | 42,45,40 | 0.0710, 0.0721, 0.0570 | 8,547 |
| gallery.look, film | 18,663 (2.03 %) | 35,42,34 | 0.0693, 0.0705, 0.0558 | 8,547 |
| gallery-fwd, fires lit | 20,751 (2.25 %) | 45,47,41 | 0.0614, 0.0915, 0.0911 | 9,796 |
| gallery-fwd, fires out | 17,033 (1.85 %) | 48,40,30 | 0.1176, 0.1040, 0.0605 | 10,684 |
| reverse (gallery-back), fires lit | 21,452 (2.33 %) | 39,42,36 | 0.0791, 0.0587, 0.0484 | 9,272 |
| reverse, fires out | 18,289 (1.98 %) | 43,36,22 | 0.1124, 0.1020, 0.0611 | 11,069 |
| near-door, fires lit | 9,726 (1.06 %) | 23,11,7 | 0.0286, 0.0121, 0.0049 | 3,703 |
| near-door, fires out | 9,117 (0.99 %) | 32,23,11 | 0.0501, 0.0362, 0.0187 | 5,180 |

Head against a second head page: 0 px in all ten views (not saved). Walking views at player height: at a right-row
plinth 49,928 px, max 36,38,36; down the left drift 42,870 px, max 44,48,44.

### Time (same session, 30 draws a leg, base = build of `54858084`, trial = LINKED build of this tree)

| view | base medians (ms) | trial medians (ms) | trial against base | base spread |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 1006.6, 999.2, 997.0 | 1000.4, 1010.3 | +0.44 % | 0.96 % |
| gallery.look, rough | 2279.6, 2290.1, 2290.3 | 2302.7, 2304.2 | +0.73 % | 0.47 % |

Draw calls 147 and 255 and triangles 356,313 and 1,129,768, as at the head. The cap was +1.5 %. The shader has the
same number of operations as at trial 18, so the +0.73 % is not explained by the change; it is over the base's own
spread and under the cap.

### Tests, on the trial tree with `dist` linked to the trial build

typecheck exit 0; `npm test` 108 files, 728 of 728; `node tools/gate.mjs --start` 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE.

## STATED, not measured

- All eight judged views were looked at before the push, fires lit (gallery.test, gallery.look, near-door, reverse,
  gallery-fwd) and fires out (gallery-fwd, near-door, reverse): no seam and no halo seen.
- Fires out: the lip no longer reads as a cut line; it is a soft-edged lip a few pixels wide. The sand is still
  lighter than the paving, so the drift's margin is still a clear change of tone, only no longer a hard one.
- Fires lit: the lip is a little softer than at trial 18 and still a lip, far from the 35 mm haze of `ec2f5f1f`.
  Whether the judge still calls it crisp is the judge's call.
- NOT done here, and why: "lift the floor lightmap under the thin sand margin" and "the dark strip at the foot of
  the south wall left of the doorway" (lead, 8:27 AM). By the finding above the light sheets cannot touch a fires-out
  view; lit, they can. That is a change of its own and waits for the lead's word.
