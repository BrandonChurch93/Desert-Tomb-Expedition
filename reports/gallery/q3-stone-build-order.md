# Gallery hall, quality 3, step 7: the hall's stone is built in one fixed order (in work)

Branch `quality3/hall`, on top of `10e61a2058373556c1154efb313221c72d07c444` (win-back 6, the doorway clip). Asked for
by the lead on Dec 11, 10:58 PM MT: "send me the cause" of the 1 to 2 pixel strays seen from page to page. This step
is the cause and its repair. It is not a look step and not a cost step: the picture is meant to stay what it was,
and to be the same on every page.

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides the gate.**

## The cause (MEASURED)

- `loadGalleryArchitecture` built each stone part (pillar, side wall, floor, ceiling, beam, the two end walls and
  the rest) as soon as that part's own files had arrived. The order of arrival differs from page to page.
- A part's material and mesh get their numbers when they are made, and solid things are drawn in that order. Where
  two parts of the stone meet at exactly one depth in a pixel, the one drawn later wins the pixel. So the pixel at
  such a joint could change with the order of arrival, on any build, the head before step 6 as well.
- Proof, on the head build and on the step 6 build alike, by holding back one part's file for 4 s (`page.route`):
  - `pillar.glb` held back: gallery-fwd (272,91) and one more, gallery-back (991,121) change. The pillar is then
    built after the side wall.
  - `wall_side.glb` held back: near-door (1157,300) changes, 20.20.41 to 25.14.11. The side wall is then built
    after the south end wall.
  - both held back: near-door (1157,300) and gallery-fwd (947,48). The pillar is then built after beam and ceiling.
  - The changed pixel stays on that page through a redraw, with the doorway clip held off, and after the still is
    taken again. Hiding objects one at a time names `arch_wall_side` and `arch_pillar` as the owners.
- It is not the doorway clip of step 6: clip on against clip held off is 0 px on every page tried, and the same
  pixels move on the head build, which has no clip.

## What changed

- `src/world/gallery/architecture/loader.ts`, 16 lines in, 5 out. The parts' files are still fetched all at once.
  The parts are then built in the placement file's own order, always the same: pillar, plinth, broken plinth,
  torch, side wall, floor, ceiling, ceiling crack, beam, end wall, south end wall, torch holder, sand, cobweb.
  Nothing else: no geometry, material, light or map is touched.

## What was measured

### One build, many pages

- Step 7 build, 7 fresh pages (3 plain; `pillar.glb` held back 4 s; `wall_side.glb` held back; both; `floor.glb`
  held back): near-door, gallery-fwd and gallery-back are **0 px** apart on all 7, and the stone's order is the
  same on every page (`straydiag3_w7.log`).
- Step 7 build, 5 more fresh pages (2 plain; pillar late; side wall and beam late; floor, ceiling and south end
  wall late), 10 views a page (rough `gallery.test` and `gallery.look`, each with the near-door, gallery-fwd and
  gallery-back cameras, and the two film stills): **0 px** apart in all 40 comparisons with the first page (`stable7.log`).
- For comparison, the head build `10e61a20` in the same chain gave two pages that differ from one another at
  near-door (1157,300), fires lit 20.20.41 against 25.14.11 and fires out 3.6.20 against 66.47.40.

### Against the head (one head page; the head's own picture differs from page to page)

Pixels that differ, greatest difference per channel R,G,B, and mean difference per channel over the whole picture:

| view | px | max R,G,B | mean R,G,B |
| --- | --- | --- | --- |
| near-door, fires lit | 0 | 0,0,0 | 0 |
| near-door, fires out | 0 | 0,0,0 | 0 |
| gallery.look, rough | 2 | 168,93,58 | 0.0002, 0.0002, 0.0001 |
| gallery.look, film | 14 | 12,6,2 | under 0.0001 |
| gallery.test, rough | 0 | 0,0,0 | 0 |
| gallery.test, film | 23 | 5,4,4 | 0.0001, under 0.0001, under 0.0001 |
| gallery-fwd, fires lit | 1 | 24,8,1 | under 0.0001 |
| gallery-fwd, fires out | 2 | 41,16,1 | 0.0001, under 0.0001, under 0.0001 |
| gallery-back, lit and out | 0 | 0,0,0 | 0 |

- The pixels: gallery-fwd (947,48) and (504,230); gallery.look rough (862,366) and (988,374); in film the same
  joints, softened by the film tier's finer sampling. Each one is a single pixel on a joint of two stone parts, and
  each goes to the darker of its two values. These are the head's own page-to-page pixels, now always one way.
- Head page against a second head page in that chain: near-door 1 px (above), every other view 0 px.

### Frame time (same session, 30 draws a leg, base = head `10e61a20`, trial = step 7; served from /dev/shm)

| view | base legs (median ms) | trial legs (median ms) | trial against base | calls | triangles |
| --- | --- | --- | --- | --- | --- |
| near-door, fires lit | 975.4, 968.4, 961.9 (1.39 % apart) | 958.9, 980.9 | +0.14 % | 147, 147 | 356,315 both |
| gallery.look, rough | 2194.8, 2210.6, 2218.9 (1.09 % apart) | 2205.3, 2204.8 | -0.14 % | 255, 255 | 1,129,770 both |

Both are inside the noise of the base legs.

### Checks

- `npm run typecheck`: clean.
- `npm test`: 108 files, 728 of 728 tests. `tools/still-fresh.test.mjs` is among them this time (259 s); in this
  unit's full run of step 6 it missed by 1 px.
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## What is not known, and the limits

- UNKNOWN: why the unlucky orders of arrival came up on step 6 pages (5 of 19) and not on the head pages of the
  control (0 of 15). Both builds have the cause; a file can be held back on either and the pixel moves.
- STATED, not proven: that this was the whole of the 1 px miss of `still-fresh` in the full runs. It passed once
  with this step; one run does not prove it.
- Not covered: joints between the hall's stone and things of other units (kings, scorpion, mechanisms), and the
  order in which other units build their own parts. Only the hall's own stone is put in order here.
- The order chosen is the placement file's. Another fixed order would be as steady and would settle a few of
  these single pixels the other way.
