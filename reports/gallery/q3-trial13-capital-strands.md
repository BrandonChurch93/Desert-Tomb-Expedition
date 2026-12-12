# Gallery hall, quality 3, trial 13: the web strands between the capitals no longer add up to pale blades (in work)

Branch `quality3/hall`, on top of `4301757127cebe8b3b988dd84c45c07d9cb7fe1a` (trial 12, the corner net).
Ordered by the lead on Dec 11, 10:58 PM MT and Dec 12, 1:45 AM MT: the first of the judge's three gaps from
Re-Judge 134, "bright pale-cream slivers right behind the upper lotus capitals".

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was wrong (MEASURED)

- The pale slivers are not beam or architrave stone. Their owner by code is the mesh `gallery_cobweb_drapes`
  (`createGalleryAir` in `src/world/gallery/polish.ts`): the 12 triangles of the high strands that hang between the
  capitals.
- With those 12 triangles collapsed in the page (no file change) the slivers go: 10,064 px of gallery.look change
  (max 227 of 255, none brighter), 8,860 px of gallery.test, 4,781 px of the reverse view; the same page taken twice
  as it is, 0 px.
- Why they read as stone: each thread is held at two pixels wide however far off it is. Seen from the aisle the
  strands of one span fall almost on top of each other, so the two-pixel threads close into one solid pale blade.

## What changed

- `src/world/gallery/polish.ts`, 3 lines in (one line of shader and its comment), in the strand branch of the web
  shader: for the strands above y 0.5 (the ones between the capitals; never nearer the eye than about 4.5 m) a
  thread finer than a pixel is now drawn dimmer instead of wider. The strands are still there, as faint threads.
- The low webs (the net by the Bay 1 plinth, the fans from the plinths, the net from the Bay 2 plinth to the column
  foot) are as they were. No stone, light, map, mesh, collision, timing or draw order is touched; triangle and
  draw-call counts are the same.

## What was measured

### Pictures: head `43017571` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean R,G,B | px over 2 of 255 | px brighter by over 2 |
| --- | --- | --- | --- | --- | --- |
| gallery.look, rough | 88,991 | 206,195,145 | 0.7713, 0.7239, 0.4316 | 9,980 | 0 |
| gallery.look, film | 128,811 | 203,192,144 | 0.8626, 0.8258, 0.4743 | 19,907 | 0 |
| gallery.test, rough | 81,279 | 200,190,140 | 0.6409, 0.6070, 0.3574 | 8,769 | 0 |
| gallery.test, film | 109,120 | 198,189,139 | 0.6938, 0.6629, 0.3814 | 13,508 | 0 |
| gallery-fwd, fires lit | 63,973 | 187,169,122 | 0.4587, 0.4148, 0.2242 | 6,937 | 0 |
| gallery-back, fires lit | 109,596 | 189,162,94 | 0.3569, 0.3128, 0.1574 | 4,740 | 0 |
| near-door, fires lit | 66,076 | 1,1,1 | 0.0373, 0.0278, 0.0097 | 0 | 0 |
| gallery-fwd, gallery-back, near-door, fires out | 0 | 0,0,0 | 0 | 0 | 0 |
| head against a second head page, all ten views | 0 | 0,0,0 | 0 | 0 | 0 |

- Most of the pixels that differ move by one level only (the glow round the bright blades is gone with them); the
  pixels that move by more than 2 are the blades themselves, and every one of them is darker.
- Pale pixels in the top 300 rows (mean over 150 and blue over 90): gallery.look 10,370 to 8,170; gallery.test
  11,211 to 9,460; gallery-fwd 19,772 to 18,949; gallery-back 3,813 to 3,372; near-door 33 to 33.

### Frame time: same session, base / trial / base / trial / base, 30 draws per leg

Base is the build of step 6 (`10e61a2058373556c1154efb313221c72d07c444`), as ordered for look trials.

| view | base medians (ms) | trial medians (ms) | trial against base | spread of the base legs |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 998.6, 982.3, 976.9 | 962.7, 973.2 | -1.82 % | 2.20 % |
| gallery.look, rough | 2223.2, 2231.9, 2196.8 | 2245.1, 2253.7 | +1.45 % | 1.58 % |

- Near-door draw calls 147 and 147; triangles 356,315 (step 6) and 356,313 (trial; two fewer since trial 12).
- The near-door view stays inside the ordered limit (within plus 1.5 % of step 6, cumulatively): -1.82 %.
- gallery.look reads +1.45 %, inside the spread of its own base legs (1.58 %). STATED: this is noise or the sum of
  step 7 and trials 12 and 13, not this line of shader alone; it was not split further.

### Tests

- `npm run typecheck` exit 0; `npm test` 728 of 728 in 108 files; `node tools/gate.mjs --start` 14 PASS, 0 FAIL.

## Which builds served the run

- Trial legs: a LINKED build (`/dev/shm/q3/dist_t13`, code `eb95e8ce65f7`; 2 files of its own, the rest hard links
  to the whole build of the head inside `/dev/shm`). Head pictures: the whole build `dist_t12`. Timing base: the
  whole build `dist_w6`. The SHA-256 list of `dist_t12` was the same after the linked build as before it.

## STATED

- The slivers behind the capitals now read as faint threads and the dark soffits read as dark stone. My own score
  for the hall is unchanged (stated only); the judge's score is the one that counts.
