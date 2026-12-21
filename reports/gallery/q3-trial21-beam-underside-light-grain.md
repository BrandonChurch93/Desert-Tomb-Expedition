# Gallery hall, quality 3, trial 21: the bake grain is taken out of the light the beams' undersides read (in work)

Branch `quality3/hall`, on top of trial 20 (the commit before this one). Second half of the chain the lead ordered in
mail 56, item 3 ("beam.glb second UV"); planned and announced in this unit's 9:18 AM MST report of Dec 12, after
trial 20 on its own measured more pale patches than the head.

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was found (MEASURED, by code, on the four light sheets)

- In the rows the undersides now read (128 to 161 for the left beam, 71 to 104 for the right, columns 2 to 519), the
  first bake has single texels far above their neighbours: 1,170 (left) and 1,187 (right) texels over 1.25 times the
  local median. At 6.6 cm a texel these are the pale blocks of trial 20.
- The light's broad shape (plateau near the aisle, fall to the wall, dark spots at the pillar heads) is much wider
  than a texel, so a narrow limit on single texels does not move it.

## What changed

- `public/assets/gallery/architecture/lightmaps/pack_0.png` to `pack_3.png`: only those rows and columns. Per torch
  (one channel of one sheet, value = light to the power 1/4): each texel is brought to within 12 % of the median of
  its 3 x 9 neighbours (3 rows, 9 texels along the beam); then that torch's light on that underside is scaled so its
  sum is what it was (factors 1.03 to 1.64).
- `pipeline/blender/gallery_hall/calm_beam_underside_light.py`: the script (numpy, scipy, Pillow; no Blender; writes
  a new file and renames it).
- `public/assets/gallery/architecture/manifest.json`: the four sheets' sizes and hashes (inventory tool, `--write`).
- No mesh, UV, map, shader, draw order, collision, timing, sound or camera change. The rows trial 17 wrote and every
  texel outside those rows and columns: 0 changed (MEASURED).

| sheet | bytes before | bytes after |
| --- | --- | --- |
| pack_0.png | 893,625 | 862,572 |
| pack_1.png | 958,171 | 926,359 |
| pack_2.png | 913,596 | 881,482 |
| pack_3.png | 772,255 | 741,754 |

| on the sheets | left beam | right beam |
| --- | --- | --- |
| texels over 1.25 x local median, before | 1,170 | 1,187 |
| texels over 1.25 x local median, after | 25 | 68 |
| mean light (0 to 255 scale), before to after | 165.2 to 165.3 (both beams together) | |

## What was measured (LINKED build `dist_t21`, linked from `dist_t12`, served from /dev/shm)

### Trial 20 against trial 21

| view | px that differ | max R,G,B | mean abs R,G,B |
| --- | --- | --- | --- |
| gallery.look, rough | 76,372 | 58,35,26 | 0.228, 0.123, 0.086 |
| gallery.look, film | 78,754 | 55,33,25 | |
| gallery.test (s08), rough | 59,794 | 59,35,26 | |
| gallery.test (s08), film | 61,360 | 57,33,25 | |
| gallery-back, lit | 53,375 | 49,31,23 | |
| gallery-fwd, lit | 46,990 | 26,16,12 | |
| near-door, lit | 682 | 1,1,1 | |
| gallery-fwd, gallery-back, near-door, fires out | 0 | 0,0,0 | |
| walk, looking up at the left beam | 139,224 | 17,6,3 | |
| walk, looking up at the right beam | 158,029 | 38,22,17 | |

A second trial-20 page against the first: 0 px in every view.

### The pushed head `b8487652` against trials 20 and 21 together

| view | px that differ | max R,G,B | mean abs R,G,B |
| --- | --- | --- | --- |
| gallery.look, rough | 95,663 | 74,35,23 | 1.276, 0.661, 0.433 |
| gallery.test (s08), rough | 76,733 | 77,38,24 | 0.963, 0.511, 0.343 |
| gallery-back, lit | 82,880 | 59,29,18 | 0.441, 0.206, 0.131 |
| gallery-fwd, lit | 62,785 | 30,12,8 | 0.288, 0.129, 0.076 |
| fires out (three views) | 0 | 0,0,0 | 0 |

### The beams' undersides

| | gallery.look | gallery.test | gallery-back | gallery-fwd |
| --- | --- | --- | --- | --- |
| pale patches of 12 px and more: head / trial 20 / trial 21 | 6 / 35 / 6 | 7 / 33 / 4 | 0 / 13 / 0 | 0 / 6 / 0 |
| mean luma: head / trial 21 | 19.1 / 28.2 | 19.4 / 30.1 | 11.5 / 18.9 | 12.9 / 15.8 |
| fine detail (local deviation): head / trial 21 | 3.05 / 3.25 | 3.87 / 3.92 | 3.22 / 3.20 | 2.61 / 2.90 |
| broad shape (41 px deviation): head / trial 21 | 7.41 / 8.89 | 8.66 / 10.06 | 6.71 / 7.64 | 5.03 / 6.53 |

## Time (MEASURED, against `54858084`, the timing base; interleaved legs)

| view | trials 20 and 21 against base | spread of the base legs |
| --- | --- | --- |
| near-door | +0.81 % | 2.33 % |
| gallery.look | +0.39 % | 2.26 % |

Draw calls 147 / 255 and triangles 356,313 / 1,129,768: unchanged. Under the +1.5 % cap.

## Tests (MEASURED, at this commit's tree)

`npm run typecheck` exit 0; `npm test` 108 of 108 files, 728 of 728 tests; `node tools/gate.mjs --start` 14 PASS,
0 FAIL. `dist_t12`'s SHA-256 list re-checked after the linked build: unchanged.

## Looked at before the push (mail 53's rule)

gallery.test and gallery.look (rough), gallery-back and gallery-fwd lit, near-door lit, and the two walking views
looking up at the beams, each head beside trial 21, unmarked. The fires-out views measure 0 px against the head, which
was looked at at 08:28. STATED: no pale blocks, the head's dark row streaks across the undersides are gone, the
underside is brighter toward the aisle and darker at the wall and round the pillars' heads; nothing else moved.

## STATED

- This answers the second half of the judge's gap 2 ("darker beam-to-wall corner contact shade"). It does not carve
  the underside: "coffer/timber grain relief" is still open.
- Own score for the hall after this chain: unchanged to slightly up. Only the judge's score counts.
