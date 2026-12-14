# Gallery hall, quality 3, trial 15: the torch light pools round the Key Room doorway (in work)

Branch `quality3/hall`, on top of `523077d0fdcf8b987d24173cd2b36625150cf567` (trial 13, the capital strands).
Ordered by the lead on Dec 12, 1:45 AM MT and after: the second of the judge's three gaps (Re-Judge 134 and 147),
"South end wall mural and dado around the Key Room doorway read slightly uniform and flat".

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was tried first and dropped (trial 14, never committed)

The same shading carried at the vertices of a fine net on the wall's front (7,664 triangles in place of 54).
MEASURED: near-door +4.52 % against the step 6 build (limit +1.5 %); with the vertex colours switched off on the same
net the time did not move, so the cost was the small triangles. Reverted; nothing of it is in the tree.

## What changed

- `public/assets/gallery/architecture/lightmaps/pack_0..3.png`: inside the wall's own rectangle only, the baked light
  of each of the sixteen torches on the wall's front (painted face, jambs' fronts, the panel over the door) is scaled
  by one field: raised round the doorway (up to 8 times at the pier, falling off within about a metre sideways and
  1.3 m upward from 2.2 m), lowered to 0.45 far from it, with a contact shade on the wall beside the proud stone, a
  dim foot, dim corners and head, and uneven plaster (blotches, runs from above).
- `pipeline/blender/gallery_hall/shade_end_wall_south_light.py` (new): the script that does it; the recipe
  (`reports/gallery/q3-end-wall-south-RECIPE.md`) has it as step 5.
- `public/assets/gallery/architecture/manifest.json`: the four sheets' bytes and sha256, by
  `node tools/gallery-architecture-inventory.mjs --write`.
- No mesh, triangle, shader, loader, material, map, collision, timing, draw order, sound or camera change. No new
  texture. The glb and `placement.json` are as at the head.

## What was measured

### Sheets

Texels changed per sheet 51,806 / 51,712 / 51,554 / 51,293, all in the window columns 560..830, rows 569..771;
outside it 0 (asserted by the script). Field least 0.116, greatest 7.976, mean 1.553. Greatest channel in the window
105 -> 175 of 255 (pack_0), 77 -> 127, 55 -> 84, 43 -> 67. The reveals and thin sides keep their bytes.

### Pictures: head `523077d0` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 598,791 (64.97 %) | 103,107,120 | 10.5097, 8.4398, 10.8918 | 552,129 |
| near-door, fires out | 0 | 0,0,0 | 0 | 0 |
| reverse (gallery-back), fires lit | 142,235 (15.43 %) | 86,57,66 | 0.3886, 0.2582, 0.3986 | 30,755 |
| reverse, fires out | 0 | 0,0,0 | 0 | 0 |
| gallery-fwd, fires lit | 37,820 (4.10 %) | 9,9,9 | 0.0502, 0.0438, 0.0471 | 7,245 |
| gallery-fwd, fires out | 0 | 0,0,0 | 0 | 0 |
| gallery.look, rough | 30,154 (3.27 %) | 10,9,9 | 0.0357, 0.0303, 0.0323 | 4,403 |
| gallery.look, film | 59,445 (6.45 %) | 15,20,27 | 0.0828, 0.0892, 0.1262 | 13,982 |
| gallery.test, rough | 27,661 (3.00 %) | 11,11,10 | 0.0366, 0.0312, 0.0326 | 4,955 |
| gallery.test, film | 51,553 (5.59 %) | 11,16,26 | 0.0730, 0.0813, 0.1157 | 12,350 |

Head against a second head page: 0 px in all ten views.

Walking views (one page each): oblique at the door 726,039 px (max 94,97,118); close at the jamb 402,563 px
(max 106,107,118); from inside the Key Room looking out 1,388 px (max 5,3,3).

The views that look away from the wall still change by up to 11 of 255 on the pillars and figures. STATED: these
take their reflections from a capture of the hall (`hallCapture` in `src/testscene/scene.ts`), and the wall behind
the eye is now brighter in it. No other part's light sheet is touched (MEASURED: no other placing's rectangle lies
within 40 texels of the window).

### Time (same session, 30 draws a leg, base = step 6 build `10e61a20`, trial = LINKED build of this tree)

| view | base medians (ms) | trial medians (ms) | trial against base | base spread |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 972.0, 961.9, 959.4 | 958.3, 959.4 | -0.58 % | 1.31 % |
| gallery.look, rough | 2219.7, 2170.0, 2199.2 | 2183.8, 2215.5 | +0.15 % | 2.26 % |

Draw calls 147 and 255, as the base. (Triangles 356,313 against 356,315 and 1,129,768 against 1,129,770: the two
fewer are trial 13's, not this trial's.)

### Tests, on the trial tree with `dist` linked to the trial build

typecheck exit 0; `npm test` 108 files, 728 of 728; `node tools/gate.mjs --start` 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE.

## STATED, not measured

- The look: at the near-door view the pier (jambs and the panel over the door) now stands out lit, the wall beside it
  falls away into shade toward the corners and the foot, and a soft contact shade parts the pier from the wall. With
  the fires out the wall is exactly as before (0 px), because only torch light was changed.
- Close to the jamb (walking view) the jamb's front is strongly lit; the hieroglyphs stay readable.
- Not done here: plaster cracks finer than the sheets' 33 mm texel, and deeper cut stone trim (that would be geometry).

Pictures: branch `pictures/hall`, `pictures/hall/t15-end-wall-light-near-door.jpg` (before left, after right).
Only the judge's score counts.
