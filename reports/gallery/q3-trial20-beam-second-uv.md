# Gallery hall, quality 3, trial 20: the aisle beams' undersides read the light baked for them across their width (in work)

Branch `quality3/hall`, on top of `b8487652db2b5e5ebcf4a2766380c4f427789945` (trial 19, judged 9.6 in Re-Judge 168).
Ordered by the lead on Dec 12 (mail 53, item 4, and mail 56, item 3): "beam.glb: a girth-wrapped second UV is allowed
as ONE trial chain. Attribute change only: no change to triangles, positions, normals or the first UV; report the file
size before and after; draw calls and triangles unchanged; +1.5% cap; all judged views compared."

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

This trial was HELD unpushed until trial 21 (the next commit) took out the bake grain it uncovers; the two were
pushed together. Read the two reports as one chain.

## What was found (MEASURED, by code)

- The beam's second UV ran by height only (v 0.002 at the top to 0.998 at the bottom), so every vertex of the
  underside (2,709 of 4,652; a 21 x 129 grid, coffers dished 0.7 to 2 cm) read v = 0.998: the last row of the beam's
  rectangle on the light sheets, the rows trial 17 wrote. The whole 2.4 m width of the underside showed one row of
  light, with dark streaks where that row met the pillars' heads.
- The first bake (Dec 3-4) did lay the underside out across the rectangle: v 0.3207 at the aisle edge to 0.998 at the
  wall. That light is on the sheets (a bright plateau about 0.75 m in from the aisle edge, falling to the wall, dark
  round contact spots at the nine pillar heads) and was not read.

## What changed

- `public/assets/gallery/architecture/beam.glb`: TEXCOORD_1, v only, on the 2,709 down-facing vertices only:
  v = min(0.9400, 0.3207 + 0.6773 * (1.2 - x) / 2.4 + 9.0 * y_depth). Held at 0.94 so no vertex reads the rows trial 17
  wrote (162 to 164 and 105 to 107); the depth term keeps the dished coffer panels a little darker than their frames.
- `pipeline/blender/gallery_hall/wrap_beam_second_uv.py`: the script that writes it (no Blender; new file, renamed).
- `public/assets/gallery/architecture/manifest.json`: the beam's hash (inventory tool, `--write`).
- No change to triangles, positions, normals, the first UV, the aisle face's second UV, any map or light sheet, any
  shader, draw order, collision, timing, sound or camera.

| beam.glb | before | after |
| --- | --- | --- |
| bytes | 239,544 | 239,544 |
| sha256 (first 16) | 7484d4c7... | 0b29f88d5014e6c3 |
| vertices / triangles | 4,652 / 8,708 | 4,652 / 8,708 |
| bytes that differ | | 8,550, all inside TEXCOORD_1 (file bytes 150,080 to 187,295) |

## What was measured (head `b8487652` against the trial; LINKED build `dist_t20c`, linked from `dist_t12`, served from /dev/shm)

| view | px that differ | max R,G,B | mean abs R,G,B |
| --- | --- | --- | --- |
| gallery.look, rough | 85,372 | 104,54,39 | 1.24, 0.64, 0.42 |
| gallery.look, film | 103,104 | 102,55,38 | |
| gallery.test (s08), rough | 67,685 | 110,60,40 | 0.93, 0.49, 0.33 |
| gallery.test (s08), film | 79,555 | 105,57,40 | |
| gallery-back, lit | 75,746 | 91,48,33 | 0.42, 0.19, 0.12 |
| gallery-fwd, lit | 58,122 | 40,24,17 | 0.29, 0.13, 0.08 |
| near-door, lit | 11,220 | 1,1,1 | 0.007, 0.003, 0.002 |
| gallery-fwd, gallery-back, near-door, fires out | 0 | 0,0,0 | 0 |
| walk, looking up at the left beam | 155,677 | 19,8,4 | |
| walk, looking up at the right beam | 170,838 | 71,35,23 | |

A second head page against the first: 0 px in every view.

| beam undersides | gallery.look | gallery.test | gallery-back | gallery-fwd |
| --- | --- | --- | --- | --- |
| mean luma, head | 19.1 | 19.4 | 11.5 | 12.9 |
| mean luma, trial 20 | 28.2 | 30.2 | 19.3 | 16.1 |
| pale patches of 12 px and more, head | 6 | 7 | 0 | 0 |
| pale patches of 12 px and more, trial 20 | 35 | 33 | 13 | 6 |

The patch count is the LOSS of this trial on its own: the first bake is grainy on the underside (single 6.6 cm texels
a quarter and more above their neighbours) and the grain shows as pale blocks. Trial 21 takes it out.

## Time (MEASURED, against `54858084`, the timing base; interleaved legs)

| view | trial against base | spread of the base legs |
| --- | --- | --- |
| near-door | +0.51 % | 0.27 % |
| gallery.look | +1.18 % | 1.27 % |

Draw calls 147 / 255 and triangles 356,313 / 1,129,768: unchanged. Under the +1.5 % cap.

## Tests (MEASURED, at this commit's tree)

`npm run typecheck` exit 0; `npm test` 108 of 108 files, 728 of 728 tests; `node tools/gate.mjs --start` 14 PASS,
0 FAIL. `dist_t12`'s SHA-256 list re-checked after the linked build: unchanged.

## STATED

- The underside now shows where the torches' light falls on it and where the pillars' heads shade it; the head's dark
  row streaks are gone. Own score for this step alone: not better than the head, because of the pale blocks.
- Not looked at with the judge's host. Only the judge's score counts.
