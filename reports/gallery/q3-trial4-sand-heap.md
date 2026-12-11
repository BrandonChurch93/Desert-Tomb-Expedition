# Gallery hall, quality 3, trial 4: the sand heap under the ceiling crack (in work)

Branch `quality3/hall`, on top of `91d9990ba22e5d6f315b99f6bda7f1cbc8155fd2`. One subject: the heap of sand in the
aisle at (0, -3.5, -85). Looks only: no collision, route, timing, sound or camera is touched.

## What changed

- `src/world/gallery/polish.ts`: the heap and its depth-only core are built by `buildGallerySandHeap()` from the
  numbers in `GALLERY_SAND_HEAP`, in place of the turned bell (0.64 m high, 2.3 m skirt) there before.
  - Shape: a cone at rest. Crown 0.652 m (as before), straight slopes of 0.84 (about 40 degrees), a foot about
    0.78 m out, a faded rim at 1.2 m. Fine channels run down the slopes; the outline is slightly uneven.
  - Colour: no texture map. Base colour 0.41 / 0.238 / 0.126 with a per-point grain and an alpha fade at the foot.
  - Fires lit: the heap takes no light from the hall's fire law (it is not one of the baked stone meshes), so its
    firelight is baked per point from the wall torches (`aBake`, against a flat floor at the same spot), tinted by the
    grain, leaning to the left side as the hall's own side fills do (5.0 left, 1.5 right), and scaled by the share of
    torches lit. With no torch lit it is exactly 0.
  - One draw instead of two (front faces only); 7,560 triangles where the bell had 7,680; core 5,160 where it had 5,184.
  - Mesh names and places are the same (`gallery_sand_mound`, `gallery_sand_mound_core`).
- `src/world/gallery/polish.test.ts`: one test of the heap (crown, slope at seven turns, solid foot inside 1 m, rim
  alpha 0, no folded face, triangle caps, core under the surface at every point, same heap every build, no light of
  its own with torches out).

## MEASURED

Software renderer, 1280x720, page `?mode=capture&tier=rough&scene=blockout`, site served from memory (/dev/shm).
Before = `91d9990b` (build code a9c758f926c9), after = this trial (build code 48c5ab121c22).

Size on screen at `gallery.test` (fires lit), from each build with and without the heap drawn:
before 157 x 46 px, after 70 x 34 px. The cone in the approved SR3 08 picture is about 70 x 34 px at this scale.

Mean colour (R/G/B of 255), same pixel boxes before and after:

| state, view | heap before (left and right slope) | heap after (left and right slope) | floor beside | drift beside |
|---|---|---|---|---|
| fires out, `gallery-back-rough` | 211/174/90 and 181/138/64 | 174/114/49 and 122/71/29 | 140/87/37 | 143/95/44 |
| fires lit, `gallery-s08-rough` | 148/85/32 and 149/89/37 | 189/138/79 and 169/120/68 | 189/131/82 | 180/123/76 |

Spread inside the heap box (grain), fires out, forward view: before sd 1-3, after sd 13/10/4; the drift beside it 18/15/8.

Pixels that differ from before (any channel, any amount):

| view | pixels | where |
|---|---|---|
| `gallery-back-rough` (fires out) | 15,671 | all inside x 447-790, y 452-533: the heap |
| `gallery-fwd-rough` (fires out) | 15,291 | all inside x 499-841, y 447-536: the heap |
| `walk-back-mid-rough` | 43,979 | all inside x 301-1067, y 623-719: the heap |
| `walk-back-near-rough`, `walk-door-close-rough` | 0 | |
| `gallery-s08-rough` (fires lit) | 128,291 | the heap, and see below |

Outside the heap in the lit still, 1,335 pixels differ by more than 8 of 255 (greatest 35), every one brighter: thin
glints on the south wall's painted edge at the frame's sides and on the gold. Cause, measured: a lit still is six
faces of the room mirror (256 px cube at 0, -1.85, -80.85) and then the picture, and the mirror sees the heap.
With the heap not drawn, before and after are the same outside the heap (no pixel over 1). The after picture is
within 18 pixels over 8 (greatest 12) of the before picture with its heap not drawn. So the dark bell was dimming the
mirror; the new heap reflects as the sand floor round it does.

Frame time, six legs in one run, a fresh page each, 30 draws a view after 2 to settle, median ms (least):

| view | ccb370ec | trial 3 | trial 4 | trial 3 | trial 4 | ccb370ec | 4 vs 3 | 4 vs ccb370ec |
|---|---|---|---|---|---|---|---|---|
| `gallery-back-rough` | 1712.5 (1613.3) | 1606.8 (1507.1) | 1617.5 (1539.8) | 1669.0 (1514.1) | 1601.3 (1492.4) | 1735.8 (1648.0) | -1.74 % | -6.66 % |
| `gallery-fwd-rough` | 1848.8 (1767.3) | 1734.7 (1688.1) | 1726.9 (1632.2) | 1739.5 (1666.6) | 1719.2 (1644.7) | 1899.4 (1809.8) | -0.81 % | -8.06 % |
| `walk-back-near-rough` | 1037.5 (969.8) | 1133.0 (1066.0) | 1123.4 (1052.1) | 1119.2 (1064.0) | 1112.6 (1050.7) | 1033.2 (958.6) | -0.72 % | +7.98 % |
| `walk-back-mid-rough` | 1798.5 (1749.1) | 1800.8 (1687.5) | 1730.4 (1643.5) | 1740.9 (1674.9) | 1732.6 (1670.5) | 1860.7 (1770.7) | -2.22 % | -5.36 % |

Draw calls and triangles a draw (ccb370ec / trial 3 / trial 4): back 158 / 159 / 158 and 922,923 / 922,977 / 915,153;
forward 133 / 134 / 133 and 1,090,390 / 1,090,444 / 1,082,620; near 125 / 126 / 126 and 356,219 / 356,273 / 356,273;
mid 150 / 151 / 150 and 628,559 / 628,613 / 620,789. Two legs of the same build were up to 3.9 % apart.
The near-door view carries the end wall and hood of trials 1 and 2; this trial draws the same there as trial 3.

Run to run, with nothing changed: of four fresh pages of this build, the back view differed in 1 pixel (991, 121)
once and the forward view in 1 to 3 pixels (y 48 to 230); none at the heap. The film stills differ from run to run
across the frame on trial 3 as well, so only the rough still is compared pixel for pixel.

Checks on this tree (the built site lay in memory, /dev/shm, linked as `dist` for the run and unlinked after):
`npm run typecheck` 0 errors; `npm test` 104 files, 689 tests, all green, the still-fresh test among them;
`node tools/gate.mjs --start` 14 PASS, 0 FAIL. The still-fresh test run alone three more times: green twice, and
once red by one pixel of 9,216 (`gallery.look` after `gallery.look.clay` against a fresh engine, film, 128x72). The
same steps by hand on five fresh pages of this build gave one and the same picture ten times out of ten.

## STATED (not measured)

- The slope (40 degrees), the left lean of the firelight and the grain are choices made by eye against the approved
  SR3 08 and R2 1B pictures.
- The heap's grain is per point, not the drifts' texture map; closer than about 2 m the two are not the same sand.
- The floor mist round the heap and the flagstones are not part of this trial.

## UNKNOWN

- Whether that one-pixel miss of the still-fresh test happens more, less or as often as before this trial.
- The judge's reading. Frame time on a headset or any hardware renderer.
