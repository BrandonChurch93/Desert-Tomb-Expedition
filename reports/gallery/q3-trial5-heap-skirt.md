# Gallery hall, quality 3, trial 5: the sand heap's outline (in work)

Branch `quality3/hall`, on top of `7af85b55d61cf5632f0f93d49b3da2f321377952` (trial 4). One subject: the outline of
the heap of sand in the aisle at (0, -3.5, -85). Looks only: no collision, route, timing, sound or camera is touched.

Why: after trial 4 the lead saw the heap from the far end as "a small, dark, hard-edged pyramid". Checked in the
game's own light at walking height from the far end (the game's walk to the far end, wall torches lit, and the same
view with the fires out): the hard foot line and the straight-sided pyramid showed there too. So this trial is the
outline; the ceiling soot is the trial after.

## What changed

- `src/world/gallery/polish.ts`, numbers of `GALLERY_SAND_HEAP` and `gallerySandHeapHeight()`:
  - The slope now bends out hollow into a long low skirt (`footSoftM` 0.03 -> 0.11 m; tip a little rounder,
    `tipRoundM` 0.035 -> 0.05 m). Crown and slope of rest are as before (0.652 m, 0.84).
    Height of the heap by distance from its middle, trial 4 -> trial 5 (m): at 0.4 m 0.344 -> 0.360; at 0.6 m
    0.177 -> 0.207; at 0.78 m 0.036 -> 0.097; at 0.9 m 0.002 -> 0.049; at 1.0 m 0.000 -> 0.026; at 1.2 m 0 -> 0.006.
  - A thin apron (at most 0.03 m, uneven round the heap, gone by 1.78 m) lies where the heap itself has thinned; none
    of it under the crown or the slope.
  - Sand thinner than 0.06 m lets the flagstones show through and under 3 mm is not drawn (was 0.026 m), so the skirt
    runs out into the floor with no foot line. The foot is no longer toned down as much (0.74 -> 0.86).
  - Same grid (120 turns, 32 rings), now out to 1.9 m with the rings closer near the crown; the depth-only core follows
    16 rings where it followed 21 (it still ends about 0.8 m out, under solid sand). Same one draw, same mesh names.
- `src/world/gallery/polish.test.ts`: the heap's test now also holds the hollow skirt, the apron (thin, never over the
  crown, gone at the rim) and the fade.

## MEASURED

Software renderer, 1280x720, page `?mode=capture&tier=rough&scene=blockout`, sites served from memory (/dev/shm).
Before = trial 4 (`7af85b55`, build code 6b8eadf7068a), after = this trial (build code f04d41cc4388).

Pixels that differ from before by more than 8 of 255, and the box that holds every one of them:

| view | pixels | box (x, y) |
|---|---|---|
| `gallery-back-rough` (fires out, far end, walking height) | 3,321 | (527, 452) to (730, 521): the heap |
| `gallery-fwd-rough` (fires out) | 2,326 | (560, 447) to (749, 511): the heap |
| `walk-back-mid-rough` | 885 | (621, 666) to (881, 719): the heap |
| `gallery-s08-rough` (fires lit) | 373 | (591, 416) to (692, 453): the heap |
| `gallery-s08-film`, `gallery-look-film` | 377, 312 | the heap |
| `walk-door-close-rough` | 0 | |
| `walk-back-near-rough` | 1 | (1157, 300): run to run, not the trial (below) |

The one pixel of the near view: in the timing run the near view of this trial gave pixel hash d88998fa5d4b on both
of its pages; trial 4 gave d88998fa5d4b on one page and 95bbac122a21 on the other. Same build, two pictures: noise.

Frame time, six legs in one run, a fresh page each, 30 draws a view after 2 to settle, median ms (least):

| view | ccb370ec | trial 4 | trial 5 | trial 4 | trial 5 | ccb370ec | 5 vs 4 | 5 vs ccb370ec |
|---|---|---|---|---|---|---|---|---|
| `gallery-back-rough` | 1731.4 (1662.3) | 1599.4 (1502.8) | 1606.0 (1501.6) | 1611.1 (1525.4) | 1622.9 (1536.3) | 1735.7 (1653.4) | +0.57 % | -6.87 % |
| `gallery-fwd-rough` | 1876.8 (1803.7) | 1716.3 (1629.2) | 1735.0 (1630.8) | 1745.2 (1666.7) | 1733.5 (1664.2) | 1877.9 (1797.5) | +0.20 % | -7.62 % |
| `walk-back-near-rough` | 1037.5 (976.2) | 1147.2 (1058.7) | 1136.2 (1064.4) | 1144.9 (1068.0) | 1131.3 (1067.4) | 1033.2 (961.5) | -1.07 % | +9.50 % |
| `walk-back-mid-rough` | 1807.4 (1755.7) | 1747.5 (1665.2) | 1754.0 (1673.6) | 1773.2 (1684.3) | 1739.3 (1679.1) | 1833.2 (1757.1) | -0.78 % | -4.05 % |

Draw calls a draw: 158 / 133 / 126 / 150, the same as trial 4 at every view (ccb370ec 158 / 133 / 125 / 150).
Triangles a draw (ccb370ec / trial 4 / trial 5): back 922,923 / 915,153 / 913,953; forward 1,090,390 / 1,082,620 /
1,081,420; near 356,219 / 356,273 / 356,273; mid 628,559 / 620,789 / 619,589 (1,200 fewer where the heap is in view:
the shorter core). Two legs of the same build were at most 1.68 % apart.
The near-door walking view stands over ccb370ec as it did before this trial (trial 4 in this run: +10.7 %); it carries
the end wall and hood of trials 1 and 2 and draws the same picture and the same triangles here as trial 4.

Checks on this tree (the built site lay in memory, /dev/shm, linked as `dist` for the run and unlinked after):
`npm run typecheck` 0 errors; `npm test` 104 files, 689 tests, all green, the still-fresh test among them (277 s);
the still-fresh test alone once more: green; `node tools/gate.mjs --start` 14 PASS, 0 FAIL.

## STATED (not measured)

- By eye, from the far end at walking height, with the wall torches lit and with the fires out, and from 6 m and 3 m:
  the foot line is gone, the lower slope runs out hollow into the floor, and the heap no longer reads as a pyramid.
- With the fires out the heap is still a deeper orange than the pale flagstones round it (it is the drifts' colour);
  its colour is not part of this trial. Its upper half is still straight-sided, as sand at rest is.
- At `gallery.test` the heap is a little wider at the foot than the approved SR3 08 picture draws it.

## UNKNOWN

- The judge's reading. Frame time on a headset or any hardware renderer.
