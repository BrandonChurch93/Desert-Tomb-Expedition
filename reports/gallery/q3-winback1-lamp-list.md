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
memory (`/dev/shm/q3`, the lead's option C, the same path for every leg), Dec 11, 2026, 2:14 to 3:15 PM MT. Trial
build code `1cb7702338f7`, head build (`53f9fc8e`) code `f04d41cc4388`, base build (`ccb370ec`, same hall as
`242c116b`) code `9ea7a636ef1b`. The three codes were read from the builds' own records before and after the run.

### Pictures, trial against head `53f9fc8e`

One page a build, in the order head, trial, head again. The table is trial against the second head page.

| view | pixels that differ | greatest R, G, B | mean R, G, B (of 255) | pixels over 1 |
| --- | --- | --- | --- | --- |
| near-door walking, fires lit | 123,690 (13.42 %) | 1, 1, 1 | 0.1041, 0.0327, 0.0042 | 0 |
| near-door walking, fires out | 0 | 0, 0, 0 | 0, 0, 0 | 0 |
| gallery.test, rough | 19,172 (2.08 %) | 1, 1, 1 | 0.0136, 0.0068, 0.0012 | 0 |
| gallery.test, film | 19,512 (2.12 %) | 1, 1, 1 | 0.0139, 0.0068, 0.0013 | 0 |
| gallery.look, rough | 16,636 (1.81 %) | 1, 1, 1 | 0.0113, 0.0063, 0.0012 | 0 |
| gallery.look, film | 17,735 (1.92 %) | 1, 1, 1 | 0.0120, 0.0067, 0.0014 | 0 |
| gallery-fwd, fires lit | 14,860 (1.61 %) | 1, 1, 1 | 0.0087, 0.0066, 0.0014 | 0 |
| gallery-back, fires lit | 37,320 (4.05 %) | 1, 1, 1 | 0.0306, 0.0111, 0.0016 | 0 |
| gallery-fwd, gallery-back, fires out | 0, 0 | 0, 0, 0 | 0, 0, 0 | 0, 0 |

Every changed pixel is darker by one step of 255. Run noise, for scale: the two head pages differ from each other by
0 pixels in four views, 1 pixel in four (greatest 91, 61, 25: a spark), 7 pixels at gallery.test film and 8 at
gallery.look film (greatest 3, 1, 1). An earlier run drew the trial build four times over: its pages differed from
each other by 0 to 3 pixels in the rough views and 13 to 30 pixels in the film views.

### Walk through the doorway (60 pictures a build: head, trial, head again)

36 steps along the aisle, z -77 to -68.5, looking into the Key Room and looking back into the hall; 20 steps of
0.1 m from z -71.2 to -70.3 across the 0.3 m line, both ways; two slanted views, one grazing the wall, one close to
the jamb. Fires lit.

- Trial against head: greatest change 1 of 255 at every one of the 60 steps, no pixel over 1; greatest mean 0.143
  (R). Draw calls equal at every step.
- From the Key Room side (camera z -70.5 to -68.5, looking into the Key Room): 0 pixels. Looking out into the hall
  from z -68.5, -69.0, -69.5: 4,069, 10,266 and 19,355 pixels, at most 1 of 255, on the sand.
- Across the 0.3 m line (z -70.62): at most 1 of 255 on both sides of it, so nothing pops where the wall takes the
  glint back.
- The two head runs are the same to the pixel at all 60 steps.
- Same lamps, same stone, any camera: same list (unit test). On the switch build the names of the listed lamps were
  the same at all 36 aisle steps: fore fill, the two side fills, foot glow, carried torch.

### Frame time, one page a leg, base / trial / head / trial / base, 30 draws a leg

Fires lit (after `still('gallery.test')`), rough tier. Percent is against the mean of the two base medians.

| view | base median (least) ms | trial median (least) ms | head median (least) ms | trial | head |
| --- | --- | --- | --- | --- | --- |
| near-door walking | 1590.7 (1513.3), 1560.7 (1489.3) | 1751.7 (1712.8), 1762.7 (1710.0) | 1871.6 (1824.7) | +11.52 % | +18.78 % |
| gallery.look (rough draw) | 2307.7 (2238.7), 2324.2 (2252.1) | 2284.3 (2170.6), 2295.7 (2150.2) | 2299.9 (2207.4) | -1.12 % | -0.69 % |

Base spread 1.90 % (near-door) and 0.71 % (gallery.look). Draw calls and triangles: near-door base 145 / 356,271,
head and trial 146 / 356,325; gallery.look base 254 / 1,138,724, head and trial 254 / 1,129,754. Near the door the
trial is 114 ms a draw under the head (1871.6 to 1757.2).

Earlier runs of the same legs, for the record: the build before the clay-view fix below (code `d48304045529`, same
fragment program) read near-door +10.63 % (head +17.54 %) and gallery.look -4.59 % (head -0.88 %); the candidate
without the camera rule read near-door +12.59 % (head +18.40 %). One run was thrown away: I ran picture comparisons
on the same machine during its first base leg (base medians 1670.1 and 1645.8).

### A fault found by the tests, and its fix

`tools/still-fresh.test.mjs` (gallery.look after the clay view must equal a fresh page, film tier, 128x72) failed on
the first build of this trial (code `d48304045529`) by 7 pixels, also when run alone. Cause: which list a mesh reads
was looked up from the material the mesh wore at its first draw. The clay view swaps the materials for its own, so
when the first draw was a clay draw the wall's box stayed empty and the wall kept the fixed torches' glint. Fix, in
`loader.ts`: the list of each mesh is settled from the material it was built with, right after the meshes are made;
and the list is filled last in `onBeforeRender`, after the room capture, which draws the same stone through its own
cameras. With the fix the test run alone gives 0 pixels (twice).

After the fix the same test failed once more, inside the full `npm test` run, by 1 pixel of 9,216 (alone: 0). To
tell a carry-over from run noise I ran what the test does (scratch script, not committed) twice on each build:

| build | fresh page against a second fresh page | after clay | after camp | after king 5 |
| --- | --- | --- | --- | --- |
| trial `1cb7702338f7`, round 1 and 2 | 0, 0 | 0, 0 | 0, 0 | 0, 0 |
| head `53f9fc8e` (code `f04d41cc4388`), round 1 and 2 | 1, 0 | 0, 0 | 0, 0 | 0, 0 |

On the head build two fresh pages of gallery.look differed from each other by one pixel (x 91, y 21: red 35 against
34). So a one-pixel difference between two pages is run noise that the head has too, and the test as written can
fail by it on any build; it is not a carry-over of this trial. The test is the judge's; reported to the lead and the
judge.

### Gates

- `npm run typecheck`: clean.
- `npm test`, first full run (2:49 PM): 696 tests, 695 passed, 1 failed: `tools/still-fresh.test.mjs`, 1 pixel of
  9,216 (run noise, see above). Second full run (3:10 PM), same tree, same build: 696 passed, 0 failed. The seven
  new tests and the four lighting tests pass in both.
- `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

### A mistake of mine in this trial, and what it touched

At 1:52 PM I ran the still-fresh test alone with `dist` linked to the head build in memory. The test's own session
rebuilds `dist` when its code differs from the tree, so it rebuilt the head build in place from the working tree. A
run started after that drew "head" legs that were in truth the trial build; I found it by the code in the build
record, stopped that run, rebuilt the head build from `53f9fc8e` (code `f04d41cc4388` read back) and ran everything
above again. No number in this report comes from the spoiled run, except the four-pages-of-one-build noise figure,
which is named as such. The runs now read all three build codes before and after.

## STATED, not measured

- The gate is the judge's host, not this one. Near-door is still far over the +2.0 % target; two more cuts follow
  (the mirror read on the end wall, then the air cards), each as its own trial.
- On a graphics card the gain is likely smaller than on the software renderer.
- The one-step darkening cannot be seen by eye; the judge decides whether there is visible loss.

## UNKNOWN

- Film-tier frame time (never timed, by rule).
- Whether the judge's host shows the same share of gain.
