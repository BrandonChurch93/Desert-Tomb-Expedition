# Gallery hall, quality 3, win-back 1: the south end wall and the sand read a picked list of lamps (in work)

Branch `quality3/hall`, on top of `53f9fc8e383efc7a99d3361588ef75d845195bbb`. A cost trial for the near-door walking
view (lead's order of Dec 11, 10:03 AM MT and conditions of 11:07 AM MT). First of three cuts: lamp list, then the
mirror read on the end wall, then the air cards.

## What changed

- `src/world/gallery/lighting.ts`: `createGalleryLampList` keeps, for one piece of stone, the list of the live lamps
  that can reach it (at most `GALLERY_LAMP_LIST_MAX` = 16). It is filled on the processor from three's own point
  lights before each draw of that stone: every visible point light whose reach touches the stone's box, in three's
  order, with three's own numbers (position in view space, colour times strength, reach, fall-off). A lamp is left out
  only where its light on that stone is exactly nothing (out of reach, or put out). `applyGalleryFireLight` takes a new
  option, `lampList`: with it the fragment program walks that short list instead of three's loop over all 14 point
  lights. The program has its own cache key; every program without the option is as it was.
- `fixedGlint`: the eight wall torches' light on the stone is already in the baked fire sheets; what their live lamps
  still add is a glint. A list made with `fixedGlint: false` leaves the fixed torches out; given a function, it asks at
  every draw.
- `src/world/gallery/architecture/loader.ts`: two pieces of the hall's stone use a list. The south end wall
  (`end_wall_south`) leaves the fixed torches' glint out while the camera stands at least 0.3 m in front of the
  wall's face (`ARCH_WALL_GLINT_FROM_M`), and keeps it otherwise. The sand (`sand`) leaves it out always. Floor, side
  walls, ceiling, beams, pillars, plinths, torches and the north end wall keep the program of `53f9fc8e`.
- `src/world/gallery/lampList.test.ts`: seven tests (what is kept, three's numbers, any camera gives the same list
  for the same lamps and stone, the carried torch comes and goes with its reach, the fixed torches go only when
  asked, the function is asked at every draw, only the listed stone gets the new program).
- Kings, bay 1, scorpion, escape state, shared shader chunks, draw order, collision, routes, sound: not touched.

## Why only these two pieces, and why the camera rule

MEASURED on a build with a switch (not committed), fires lit, near-door view:

- A full list (nothing left out) on every piece of stone: pictures the same to the pixel, no time gained.
- The fixed torches' glint left out, greatest change of 255 by piece: south end wall 1, sand 1, floor 14, side walls
  24, ceiling 6, beams 2, pillars 148. So only the wall and the sand take it.
- First candidate (wall without the glint always): from inside the Key Room looking out through the doorway (camera
  z -68.5, -69.0, -69.5) the wall's door reveals changed by up to 12 of 255 on 586, 1,374 and 246 pixels. Hence the
  rule: the wall keeps the glint unless the camera is at least 0.3 m in front of its face. With the rule those three
  pictures change by at most 1 (4,069, 10,266 and 19,355 pixels, all on the sand).

## MEASURED

Software renderer (ANGLE SwiftShader), 1280x720, page `?mode=capture&tier=rough&scene=blockout`, site served from
memory (`/dev/shm/q3`, the lead's option C), Dec 11, 2026, 12:52 to 1:38 PM MT. Trial build code `d48304045529`,
head build (`53f9fc8e`) code `f04d41cc4388`, base build (`ccb370ec`, same hall as `242c116b`) code `9ea7a636ef1b`.

### Pictures, trial against head `53f9fc8e`

| view | pixels that differ | greatest R, G, B | mean R, G, B (of 255) | pixels over 1 |
| --- | --- | --- | --- | --- |
| near-door walking, fires lit | 123,690 (13.42 %) | 1, 1, 1 | 0.1041, 0.0327, 0.0042 | 0 |
| near-door walking, fires out | 0 | 0, 0, 0 | 0, 0, 0 | 0 |
| gallery.test, rough | 19,172 (2.08 %) | 1, 1, 1 | 0.0136, 0.0068, 0.0012 | 0 |
| gallery.test, film | 19,542 (2.12 %) | see note | 0.0139, 0.0068, 0.0013 | FILM_T |
| gallery.look, rough | 16,638 (1.81 %) | see note | 0.0115, 0.0065, 0.0013 | 2 |
| gallery.look, film | 17,757 (1.93 %) | see note | 0.0121, 0.0067, 0.0014 | FILM_L |
| gallery-fwd, fires lit | 14,862 (1.61 %) | see note | 0.0087, 0.0066, 0.0014 | 2 |
| gallery-back, fires lit | 37,321 (4.05 %) | 2, 1, 1 | 0.0306, 0.0111, 0.0016 | 1 |
| gallery-fwd, gallery-back, fires out | 3, 1 | see note | 0.0001 or less | 3, 1 |

Every changed pixel is darker by one step, apart from the few pixels in the last column. Note on those: CONTROL_NOTE

### Walk through the doorway (60 pictures a build: head, trial, head again)

36 steps along the aisle, z -77 to -68.5, looking into the Key Room and looking back into the hall; 20 steps of
0.1 m from z -71.2 to -70.3 across the 0.3 m line, both ways; two slanted views, one grazing the wall, one close to
the jamb. Fires lit.

- Trial against head: greatest change 1 of 255 at every step; greatest mean 0.143 (R). Draw calls equal at every step.
- From the Key Room side (camera z -70.5 to -68.5, looking into the Key Room): 0 pixels. Looking out into the hall from
  there: at most 1 of 255, on the sand.
- Across the 0.3 m line (z -70.62): at most 1 of 255 on both sides of it, so nothing pops where the wall takes the
  glint back.
- Stray pixels over 1: 5 pixels in 3 of the 60 steps against the second head run; the two head runs differ from each
  other in 21 pixels over 16 steps (greatest 153). They are run noise (sparks), not the change.
- Same lamps, same camera, same list: unit test. On the switch build the names of the listed lamps were the same at
  all 36 aisle steps: fore fill, the two side fills, foot glow, carried torch.

### Frame time, one page, base / trial / head / trial / base, 30 draws a leg

Fires lit (after `still('gallery.test')`), rough tier. Percent is against the mean of the two base medians.

| view | base median (least) ms | trial median (least) ms | head median (least) ms | trial | head |
| --- | --- | --- | --- | --- | --- |
| near-door walking | 1591.4 (1528.1), 1604.7 (1509.7) | 1779.3 (1739.7), 1756.5 (1695.8) | 1878.3 (1826.2) | +10.63 % | +17.54 % |
| gallery.look (rough draw) | 2376.9 (2304.9), 2345.0 (2267.1) | 2261.7 (2170.9), 2243.4 (2157.3) | 2340.1 (2227.4) | -4.59 % | -0.88 % |

Base spread 0.83 % (near-door) and 1.35 % (gallery.look). Draw calls and triangles: near-door base 145 / 356,271,
head and trial 146 / 356,325; gallery.look base 254 / 1,138,724, head and trial 254 / 1,129,754.

An earlier run of the same legs on the candidate without the camera rule read near-door +12.59 % (trial) and
+18.40 % (head). One more run was thrown away: I ran picture comparisons on the same machine during its first base
leg (base medians 1670.1 and 1645.8).

### Gates

GATES_NOTE

## STATED, not measured

- The gate is the judge's host, not this one. Near-door is still far over the +2.0 % target; two more cuts follow
  (the mirror read on the end wall, then the air cards), each as its own trial.
- On a graphics card the gain is likely smaller than on the software renderer.
- The one-step darkening cannot be seen by eye; the judge decides whether there is visible loss.

## UNKNOWN

- Film-tier frame time (never timed, by rule).
- Whether the judge's host shows the same share of gain.
