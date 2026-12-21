# Gallery hall, quality 3, trial 22: the plinths' upper bevels are chipped (in work)

Branch `quality3/hall`, on top of `62bbfc97b32c35cc2065fc65d5424f7ea01e6fa2` (trial 21).
For the judge's gap 3 of Re-Judge 168 ("the foreground limestone statue plinths read cleanly against the banked sand;
a touch more fine chipped-edge weathering and warm torch-graze relief along the upper plinth bevels"), taken as the
lead ordered in mail 55, item 4 ("one change per trial").

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was found (MEASURED, by code)

- `plinth.glb` is a block of 30 triangles with a 4 cm bevel round its top. On the plinth's maps the four bevels are
  four strips 7.8 texels high (rows 70.6 to 78.4 and 331.9 to 339.7); their colour is flat (131, 118, 100 in every
  row of the strip) and their normal is flat. The top 16 texels of the side faces under them hold only the maps' own
  small pits.
- All 15 whole plinths read the same texels (no UV offset; the right-hand eight are turned 180 degrees, so the face to
  the aisle is always the +x face). `plinth_broken.glb` and the rubble at the plinths' feet read v >= 0.55 only, so
  rows 67 to 355 are the whole plinths' alone.
- The stone's light does answer the normal map: the hall's lamps are summed per pixel with the mapped normal
  (`lampListFor`, the stock direct term), and the camp sun and sky likewise with the fires out.

## What changed

- `public/assets/gallery/architecture/maps/plinth_albedo.png` and `plinth_normal.png`: only the four bevel strips, the
  top 16 texels (4.4 cm) of the four side faces under them, and three padding rows above each strip (rows 67 to 94 and
  328 to 355). A fixed (seeded) run of chips along each edge: small bites at the bevel's upper arris, larger ones at
  its lower arris that run down into the face, two per long edge that take the bevel's whole width, and a fine nibble
  along both arrises. Each chip is a shallow scoop, 0.08 to 1.0 cm deep: its slope is added to the normal map (same
  sign as the map's own pits) and its depth makes the colour up to 15 % paler (freshly broken limestone).
- `pipeline/blender/gallery_hall/chip_plinth_upper_bevels.py`: the script (numpy, scipy, Pillow; no Blender; checks the
  two maps' SHA-256 so it runs once; writes a new file and renames it).
- `public/assets/gallery/architecture/manifest.json`: the two maps' sizes and hashes (inventory tool, `--write`).
- Not changed: the mesh, UVs, triangles, the occlusion / roughness map, the top face, the corner bevels, the texels
  `plinth_broken.glb` and the rubble read, any shader, light sheet, draw order, collision, timing, sound or camera.

| map | bytes before | bytes after | texels changed | largest step of 255 |
| --- | --- | --- | --- | --- |
| plinth_albedo.png | 494,503 | 504,149 | 11,863 of 1,048,576 | 21 |
| plinth_normal.png | 797,676 | 814,396 | 12,319 of 1,048,576 | 99 |

## What was measured (head `62bbfc97` = build `dist_t21`, against the trial = LINKED build `dist_p22a`, linked from `dist_t12`, served from /dev/shm)

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| gallery.look, rough | 5,417 (0.59 %) | 37,23,12 | 0.0322, 0.0193, 0.0090 | 2,636 |
| gallery.look, film | 6,511 (0.71 %) | 34,21,12 | 0.0315, 0.0190, 0.0091 | 2,633 |
| gallery.test (s08), rough | 5,297 (0.57 %) | 31,20,12 | 0.0247, 0.0145, 0.0071 | 2,184 |
| gallery.test (s08), film | 6,090 (0.66 %) | 29,20,11 | 0.0239, 0.0141, 0.0071 | 2,138 |
| gallery-fwd, lit | 5,329 (0.58 %) | 24,19,13 | 0.0255, 0.0175, 0.0107 | 2,283 |
| gallery-back, lit | 4,709 (0.51 %) | 19,13,9 | 0.0152, 0.0075, 0.0031 | 1,664 |
| near-door, lit | 303 (0.03 %) | 1,1,1 | 0.0002, 0.0001, 0.0001 | 0 |
| gallery-fwd, fires out | 5,798 (0.63 %) | 72,57,32 | 0.0535, 0.0435, 0.0240 | 3,411 |
| gallery-back, fires out | 5,055 (0.55 %) | 76,56,29 | 0.0352, 0.0255, 0.0135 | 2,600 |
| near-door, fires out | 0 | 0,0,0 | 0 | 0 |
| walk, at a left plinth | 7,330 | 56,37,13 | 0.0506, 0.0404, 0.0167 | 4,054 |
| walk, at a right plinth | 8,353 | 57,39,14 | 0.0634, 0.0427, 0.0153 | 4,738 |

A second head page against the first: 0 px in every view.

In the band that changed (pixels over 2 of 255, grown by 2 px):

| view | fine detail (luma against its 5 px mean), head to trial | mean luma, head to trial | brightest pixel, head to trial |
| --- | --- | --- | --- |
| gallery.look, rough | 5.23 to 5.83 | 61.7 to 63.8 | 209 to 209 |
| gallery.test, rough | 4.87 to 5.32 | 54.6 to 56.3 | 212 to 212 |
| gallery-fwd, lit | 5.37 to 5.66 | 63.0 to 65.3 | 152 to 152 |
| gallery-back, lit | 3.80 to 4.07 | 29.0 to 30.2 | 187 to 187 |
| gallery-fwd, fires out | 7.57 to 8.73 | 79.4 to 82.1 | 139 to 140 |
| gallery-back, fires out | 8.30 to 8.87 | 55.7 to 57.6 | 141 to 141 |

## Time (MEASURED, against `54858084`, the timing base; interleaved legs)

| view | trial against base | spread of the base legs |
| --- | --- | --- |
| near-door | +0.96 % | 3.31 % |
| gallery.look | +0.81 % | 0.67 % |

Draw calls 147 / 255 and triangles 356,313 / 1,129,768: unchanged. Two maps of the same size as before; no new
texture, no shader change.

## Tests (MEASURED, at this commit's tree)

`npm run typecheck` exit 0; `npm test` 108 of 108 files, 728 of 728 tests; `node tools/gate.mjs --start` 14 PASS,
0 FAIL. `dist_t12`'s SHA-256 list re-checked after the linked build: unchanged.

## Looked at before the push (mail 53's rule)

gallery.look and gallery.test (rough, both foreground plinths at 1:1 and larger), gallery-fwd and gallery-back with
the fires lit and with the fires out, near-door lit (303 px, at most 1 of 255) and out (0 px), and two walking views
at a plinth, each head beside trial, unmarked. STATED: the upper bevel no longer reads as one clean bright line; it
is nibbled and bitten, the bites catch the torches (and, fires out, the sun) on their upper slopes; no speck is
brighter than the head's brightest stone; the same run of chips on every plinth does not read as a repeat at these
sizes. Nothing else moved.

## STATED

- This is the "touch more fine chipped-edge weathering" of gap 3, in the maps only. The block's outline is still
  straight (30 triangles); a chipped outline would need mesh work, which has not been asked for.
- Own score for the hall after this trial: unchanged to slightly up. Only the judge's score counts.
