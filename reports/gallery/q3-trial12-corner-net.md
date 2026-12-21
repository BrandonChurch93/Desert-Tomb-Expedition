# Gallery hall, quality 3, trial 12: the small web net beside the Bay 1 column foot is taken away (in work)

Branch `quality3/hall`, on top of `20c79aaf757f0ca916ac951cdee10316f885d683` (step 7, the stone's build order).
Ordered by the lead on Dec 11, 10:58 PM MT ("the pale striped triangles in the bottom corners of the near-door
view are the mesh gallery_cobweb_drapes in your own polish file ... Fixing that is your next look trial").

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was wrong (MEASURED)

- In the near-door view (eye `[0,-1.85,-78.0]` looking at `[0,-1.6,-70.3]`, vfov 43, fires lit) a pale striped
  wedge stood in each bottom corner of the picture, about 35 px wide and 40 px high.
- Its owner by code: two triangles of `gallery_cobweb_drapes` (`createGalleryAir` in `src/world/gallery/polish.ts`),
  the "small net in the corner where the Bay 1 column meets the floor", one on each side. Its corners were
  (±3.05, floor +0.03, -73.23), (±3.5, floor +0.62, -73.51) and (±3.5, floor +0.05, -73.51). The column's face at
  x ±3.5 lies at z -73.74, so the net stood 0.23 m clear of the column and touched no wall: a web hung on nothing.
- With those two triangles collapsed in the page (no file change) the wedges go: 1917 px of the near-door
  picture change, none brighter; gallery-fwd and gallery-back with the fires out, 0 px (`net.log`).

## What changed

- `src/world/gallery/polish.ts`, 3 lines in, 6 out: the two triangles are no longer made. The other webs (the
  strands between the capitals, the low net by the Bay 1 plinth, the fans from the plinths, the net from the Bay 2
  plinth to the column foot) are as they were. No stone, light, map, collision or timing is touched.

## What was measured

### Pictures: head `20c79aaf` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean R,G,B | px over 2 of 255 | px brighter |
| --- | --- | --- | --- | --- | --- |
| near-door, fires lit | 2001 | 150,148,92 | 0.0987, 0.0937, 0.0492 | 1533 | 0 |
| near-door, fires out | 0 | 0,0,0 | 0 | 0 | 0 |
| gallery.look, rough | 187 | 1,1,1 | 0.0001, 0.0001, 0.0000 | 0 | 1 |
| gallery.look, film | 953 | 1,2,1 | 0.0005, 0.0005, 0.0002 | 0 | - |
| gallery.test, rough | 241 | 1,1,1 | 0.0001, 0.0001, 0.0000 | 0 | 1 |
| gallery.test, film | 863 | 1,2,1 | 0.0004, 0.0004, 0.0001 | 0 | - |
| gallery-fwd, fires lit | 268 | 1,1,1 | 0.0002, 0.0001, 0.0001 | 0 | 4 |
| gallery-fwd, fires out | 0 | 0,0,0 | 0 | 0 | 0 |
| gallery-back, fires lit | 202 | 1,1,1 | 0.0001, 0.0001, 0.0000 | 0 | 0 |
| gallery-back, fires out | 0 | 0,0,0 | 0 | 0 | 0 |

- Near-door, fires lit: the 1533 px over 2 of 255 are the two wedges (about half in each bottom corner); every
  changed pixel is darker or the same, none brighter.
- The other lit views change by 1 of 255 in a few hundred scattered pixels (2 in a handful of film pixels). STATED:
  the net's glow was also in the room's mirror picture, which the stone and gold read; with the net gone that read
  is a hair darker. With the fires out the webs are not drawn, so those views are 0 px.
- Head against a second head page, all 10 views: 0 px (step 7 holds).

### Frame time (same session, 30 draws a leg, base = step 6 head `10e61a20`, trial = this tree)

| view | base legs (median ms) | trial legs (median ms) | trial against base | calls | triangles |
| --- | --- | --- | --- | --- | --- |
| near-door, fires lit | 971.5, 965.6, 964.6 (0.71 % apart) | 970.8, 959.8 | -0.20 % | 147, 147 | 356,315 to 356,313 |
| gallery.look, rough | 2210.6, 2213.3, 2202.5 (0.49 % apart) | 2210.9, 2206.8 | +0.00 % | 255, 255 | 1,129,770 to 1,129,768 |

Cumulative near-door against the step 6 head: -0.20 %, inside the +1.5 % allowed for look trials.

### Checks

- `npm run typecheck`: clean. `npm test`: 108 files, 728 of 728. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.

## Limits

- One page of each build for the pictures; one host.
- STATED, by eye on unmarked pairs: the near-door picture is better (no pale wedges at the bottom corners); the
  other judge views look the same.
