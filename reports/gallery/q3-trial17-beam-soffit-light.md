# Gallery hall, quality 3, trial 17: the aisle beams' undersides get the torch light that was baked for them (in work)

Branch `quality3/hall`, on top of `54858084624d9b7678375cc824993840b5cc3fcd` (trial 16, the aisle's flagstones).
Ordered by the lead on Dec 12, 5:59 AM MST (mail 52, item 2), from the third gap of Re-Judge 155: "the dark aisle
soffit beams flanking the starry blue coffer still read quite dark and flat; subtle warm upward torchlight bounce".
The order: by light sheets only, no triangles, no shader change.

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What was found (MEASURED, by code)

- The torch light of the two beams was baked on Dec 3-4 on the first beam (`fa1d9413`), whose second UV set unwrapped
  the beam round its girth: inner face in the upper 30 % of the beam's rectangle of the four sheets, the 2.4 m underside
  in the lower 70 %. The carved beam that replaced it on Dec 6 (`beam.glb`, 8,708 triangles) carries a second UV set
  that only follows height: the inner face spans the whole rectangle and the whole underside (82 m2) reads v 0.9618 to
  0.998, the last three rows of the rectangle (rows 162-164 for the left beam, 105-107 for the right).
- Those rows held the light of the underside's dim outer edge: about 58 thousandths of one torch's full light, against
  164 thousandths as the mean baked for the underside. So the soffits have read dark and flat.

## What changed

- `public/assets/gallery/architecture/lightmaps/pack_0.png` .. `pack_3.png` (1024 x 1024 RGBA, as before): six rows
  (105, 106, 107, 162, 163, 164), columns 2-520, 6,740 texels in all four sheets together (1,800 + 1,929 + 1,698 +
  1,313). For each beam and each torch's channel, the light baked for the underside, averaged across its width column
  by column (rows 131-160 and 74-103) and smoothed along the beam (1.5 texels), is written into the row the flat
  middle panel reads; the two rows above it, read by the shallow recessed bands along the beam's edges, get 0.74 and
  0.55 of it. Nothing else in the sheets changes; the PNGs' side chunks are carried.
- `pipeline/blender/gallery_hall/write_beam_underside_light.py` (new): the script. Fed its own output it writes the
  same bytes (the rows written are not among the rows averaged).
- `public/assets/gallery/architecture/manifest.json`: the four sheets' bytes and sha256 and the total.
- No mesh, triangle, UV, shader, loader, material, colour map, collision, timing, draw order, sound or camera change.
  No new texture. `beam.glb` keeps its bytes. The beams' upper shade (`applyGalleryUpperShade`) is as it was.

## What was measured

### Sheets

Panel row, light of the sheet's four torches together, mean along the beam, in thousandths (left beam; right beam):
pack_0 19.6 -> 68.9; 17.3 -> 42.4. pack_1 10.8 -> 22.8; 20.2 -> 44.0. pack_2 15.3 -> 31.0; 11.2 -> 28.4.
pack_3 12.5 -> 30.6; 11.1 -> 28.1. Bytes 893,796 -> 893,625; 957,958 -> 958,171; 913,652 -> 913,596;
772,129 -> 772,255. sha256 begin `b6e6f978be2b52f98ddc`, `928a7a46344cb9765e6e`, `82d1e8ace0596f8156c9`,
`ede71b59429cf36077f8`.

### Pictures: head `54858084` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| gallery.look, rough | 91,195 (9.90 %) | 52,24,15 | 1.5858, 0.7208, 0.4136 | 64,239 |
| gallery.look, film | 114,594 (12.43 %) | 52,23,15 | 1.6140, 0.7415, 0.4256 | 67,385 |
| gallery.test, rough | 71,953 (7.81 %) | 54,24,15 | 1.1299, 0.5292, 0.3161 | 48,517 |
| gallery.test, film | 87,984 (9.55 %) | 54,24,15 | 1.1487, 0.5419, 0.3233 | 50,640 |
| reverse (gallery-back), fires lit | 84,774 (9.20 %) | 35,16,10 | 0.5447, 0.2320, 0.1339 | 43,993 |
| gallery-fwd, fires lit | 62,566 (6.79 %) | 25,12,9 | 0.4124, 0.1779, 0.1040 | 34,797 |
| near-door, fires lit | 15,807 (1.72 %) | 1,1,1 | 0.0096, 0.0048, 0.0030 | 0 |
| reverse, gallery-fwd, near-door, fires out | 0 | 0 | 0 | 0 |

Head against a second head page: 0 px in all ten views. Walking view at player height looking up at the left soffit
(`[0,-1.85,-76] -> [-2.2,1.6,-82]`, from the preview folder with the same four sheets): 216,292 px, max 41,18,12.

### Time (same session, 30 draws a leg, base = head build `54858084`, trial = LINKED build of this tree)

| view | base medians (ms) | trial medians (ms) | trial against base | base spread |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 1012.1, 990.6, 994.9 | 988.6, 976.3 | -1.68 % | 2.15 % |
| gallery.look, rough | 2260.5, 2265.8, 2250.4 | 2311.8, 2265.7 | +1.32 % | 0.68 % |

Draw calls 147 and 255 and triangles 356,313 and 1,129,768, as at the head. The cap was +1.5 %.

### Tests, on the trial tree with `dist` linked to the trial build

typecheck exit 0; `npm test` 108 files, 728 of 728; `node tools/gate.mjs --start` 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE.

## STATED, not measured

- The look: the soffits beside the star ceiling read as warm brown stone lit from the torches below instead of
  near-black, brighter over each torch and dimmer between; the recessed edge bands sit a little darker than the panel.
- The sheets' size, count and format are as before, so the +1.32 % at gallery.look is taken to be the host's noise
  (the trial's two legs gave +2.34 % and +0.30 %); it is inside the cap but larger than the base's own spread.
- The light now on the underside is even across the beam's width: the nine dark ovals where the capitals meet the
  beam, which the bake holds, cannot be shown through the beam's present second UV set.

## Not done, for a ruling

Giving `beam.glb` back a second UV set that unwraps round the girth (an attribute change in the glb, no triangle
change) would show the whole baked light of the underside, with the capitals' contact shadows, and would put the inner
face's own light back on the inner face. The order was light sheets only, so it was left.
