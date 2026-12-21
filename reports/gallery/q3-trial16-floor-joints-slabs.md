# Gallery hall, quality 3, trial 16: the aisle's flagstones get dark recessed joints and a tone of their own (in work)

Branch `quality3/hall`, on top of `be1938ed903bf49463081b7752c7de5a6a9b5a71` (trial 15, the pool of light at the doorway).
Ordered by the lead on Dec 12, 1:45 AM MT and after: the third of the judge's three gaps (Re-Judge 134 and 147),
"Central aisle floor flagstones and sand drifts read slightly uniform warm tan; sharpening recessed flagstone mortar
joints, subtle per-slab limestone tonal variation".

Every figure below was taken on this unit's own host (Chromium with SwiftShader, 1280x720, builds served from
`/dev/shm/q3` by the scratch serve helper, one browser job at a time). **Only the judge's host decides.**

## What changed

- `public/assets/gallery/architecture/maps/floor_albedo.png` (2048 x 1024, RGB, as before): the joints between the
  flagstones go from a thin sand-tan line to dark packed dirt, one texel wider and soft-edged; dirt gathers along
  each slab's edges (depth 0.20, e-fold 12 texels, about 5 cm); each of the 33 slabs takes its own lightness
  (0.80 to 1.07) and a shade of warmth or coolness (up to 3.5 %), and the tone differences the sheet already had are
  spread by 1.5. The sand drifts at both sides keep their bytes (316,407 texels).
- `pipeline/blender/gallery_hall/weather_floor_albedo.py` (new): the script that does it, once, from the sheet as at
  `be1938ed` and `floor_orm.png` (joints and drifts are read from that sheet's hollow and roughness; it is not changed).
- `public/assets/gallery/architecture/manifest.json`: the sheet's bytes and sha256, by
  `node tools/gallery-architecture-inventory.mjs --write`.
- No mesh, triangle, shader, loader, material, light sheet, collision, timing, draw order, sound or camera change.
  No new texture. `floor_normal.png` and `floor_orm.png` are as they were.

## What was measured

### Sheet

Texels changed 1,779,465 of 2,097,152; joint texels 120,114; slabs 33 (and 7 chips under 4,000 texels, which keep the
sheet's own tone). Mean R,G,B 172.4, 160.6, 143.5 -> 155.3, 144.4, 128.7; least after 70, 58, 47.
Bytes 1,559,031 -> 1,643,068; sha256 begins `71ce75a080348923710e`. The script fed the head's sheet gives the
committed sheet byte for byte.

### Pictures: head `be1938ed` against the trial (one page each), and head against a second head page

| view | px that differ | max R,G,B | mean abs R,G,B | px over 2 of 255 |
| --- | --- | --- | --- | --- |
| gallery.look, rough | 363,822 (39.48 %) | 94,82,60 | 2.2624, 1.8994, 1.1743 | 123,052 |
| gallery.look, film | 410,428 (44.53 %) | 92,79,57 | 2.2813, 1.9127, 1.1842 | 124,091 |
| gallery.test, rough | 380,757 (41.31 %) | 93,79,55 | 2.8057, 2.0347, 1.1786 | 151,041 |
| gallery.test, film | 417,385 (45.29 %) | 92,76,55 | 2.8218, 2.0469, 1.1894 | 153,091 |
| reverse (gallery-back), fires lit | 345,780 (37.52 %) | 78,59,37 | 1.9717, 1.0632, 0.5270 | 142,977 |
| reverse, fires out | 147,276 (15.98 %) | 88,67,35 | 3.4267, 2.5670, 1.2787 | 130,713 |
| gallery-fwd, fires lit | 319,377 (34.65 %) | 99,93,66 | 2.2039, 2.6110, 2.0301 | 137,311 |
| gallery-fwd, fires out | 139,926 (15.18 %) | 95,71,35 | 3.2472, 2.4698, 1.2235 | 126,636 |
| near-door, fires lit | 291,287 (31.61 %) | 68,25,7 | 1.1648, 0.4633, 0.1260 | 61,993 |
| near-door, fires out | 81,106 (8.80 %) | 69,44,20 | 1.5128, 0.9592, 0.4347 | 68,531 |

Head against a second head page: 0 px in all ten views. Walking view looking down at the aisle: 523,892 px,
max 97,78,47.

The floor is a little darker on the whole (mean change in gallery.look rough -1.44, -1.21, -0.77 of 255). Px beyond
the floor itself change because the figures and pillars take reflections and bounce from it.

### Time (same session, 30 draws a leg, base = step 6 build `10e61a20`, trial = LINKED build of this tree)

| view | base medians (ms) | trial medians (ms) | trial against base | base spread |
| --- | --- | --- | --- | --- |
| near-door, fires lit | 968.7, 978.7, 969.2 | 970.0, 955.2 | -0.99 % | 1.03 % |
| gallery.look, rough | 2170.5, 2193.6, 2213.0 | 2207.0, 2203.7 | +0.59 % | 1.94 % |

Draw calls 147 and 255 and triangles as at the head.

### Tests, on the trial tree with `dist` linked to the trial build

typecheck exit 0; `npm test` 108 files, 728 of 728; `node tools/gate.mjs --start` 14 PASS, 0 FAIL, 0 LOOK, 0 WARN, 1 NOTE.

## STATED, not measured

- The look: the joints now read as dark recesses between the stones instead of pale lines, and neighbouring slabs
  differ in tone, so the aisle no longer reads as one even warm tan (gallery.look, gallery.test, reverse view).
- Not done in this trial (one change a trial): the sand's edge against the plinth bases. That is a shader matter
  (`applySandEdgeFeather` in the loader) and would be a trial of its own.

Pictures: branch `pictures/hall`, `pictures/hall/t16-floor-joints-gallery-look.jpg` (before left, after right).
Only the judge's score counts.
