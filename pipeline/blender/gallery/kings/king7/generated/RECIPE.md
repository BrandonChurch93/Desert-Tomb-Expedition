# Generated surface sheets, King 7 (in work)

- Date: Dec 3, 2026 (Mountain Time), round 11
- Tool and model: `generate_image` (the workspace's own picture generator), model `nano_banana_pro`. Allowed by the lead's ruling of 11:19 AM and 11:20 AM MST (`kit/06-ASSETS.md`: the kit's planned spend, at most `work.takesPerAsset` = 4 takes of one sheet). No bought service.
- Every file below lies in this folder untouched, exactly as generated: no tool run on it, no metadata stripped. What is made from it is a new file, written by a script that only reads it.
- No picture here has a grid, cells or lines drawn on it.

## 1. `king7_scale_inlay_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_scale_inlay_gen.png`
- Size: `2048x2048`, PNG
- SHA-256: `b1b73dd7227461a0e62baa6335ea963e0537b6732dd5748dc13b218ef21273ba`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the robe's scale inlay
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made: `1` of `4` (`work.takesPerAsset`); take 1 is kept
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, reproducing the inlaid scale pattern on the robe of the third golden king statue from the left in image 1 (the king with the skull cap and two crossed daggers), with the aged burnished gold finish of image 2. The pattern: rows of overlapping rounded U-shaped scales, like fish scales with the round end down; each scale is a field of matte black enamel inlay outlined by a thin double line of raised antique gold wire; each row is shifted sideways by half a scale against the row above; in the middle of the upper half of every scale sits one small round domed dark-red carnelian cabochon in a thin gold setting. Exactly 6 scales across and 6 rows down, all scales the same size and evenly spaced, the pattern running on seamlessly over all four edges so that the image tiles. Fine wear only: a little dust in the wire's corners, slight rubbing on the gold. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlights from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: U-shaped scales in rows set off by half a scale, a double gold wire, a black field, one round dark red stone in a gold setting in each scale, as the sheet has them; no text, no watermark, no grid, no lines drawn on it.
- What it does not hold (MEASURED on it by `sheet_tile.py`): its rows are not all alike (four short rows above, three tall rows below; the tall ones are used, pitch 346.5 px to a breadth of 402.0 px, 0.862; the bake lays the tile at the sheet's 0.0237 to 0.0265 H, 0.894, so the cut is stretched by 4 % in height); it does not repeat over its edges (the cut's last rows and columns are faded into each other); each stone carries a lamp's glint (closed in the cut).
- What it holds beside the sheet (MEASURED): its stone is 0.197 of a scale's breadth; the sheet's is 0.198 (`SCALES.md`: 0.0051 H to 0.0258 H); the tile drawn by code had 0.27.

### What is made from it

- `pipeline/blender/gallery/kings/king7/sheet_tile.py` reads it (never writes it) and cuts one period out of its tall rows: one scale wide, two rows high, 371 x 664 px at 4000 px to the metre, a stone's centre set where the bake's own tile has it, the last rows and columns faded so that the tile repeats.
- From the cut: where gold lies (a soft mask: metalness and relief), where the red stone lies (a whole disc, the glint closed) and how its colour runs, the black field.
- Not taken from it: the gold's colour, metalness and roughness. They stay the hall's one gold (`GOLD_LIN`, `GOLD_METAL` in `bake_king7.py`).
- `bake_king7.py` lays that tile on the robe (`K7_SHEET_TILE`, on by default; `K7_SHEET_TILE=0` gives the pattern drawn by code) and bakes it into `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (2048 each; Blender's PNG writer keeps no source metadata, the untouched original stays here).

## Round 12: five more sheets (Dec 3, 2026, 12:00 PM MST)

All five: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`; no other setting than the aspect ratio. Takes made: `1` of `4` each (`work.takesPerAsset`); take 1 is kept in each case. Each was looked at unmarked before use.

## 2. `king7_gold_hammer_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen.png`
- Size: `2048x2048`, PNG
- SHA-256: `daac50c9b4f60fb0de542b68eaeafdf86ddf3804ada849d21b7c91f93f3a6215`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the gold's hammer marks and brushing
- Other settings: `aspect_ratio` `1:1`
- Takes made: `1` of `4`; take 1 is kept
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, of the plain gold surface of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), with the aged burnished gold finish of image 2: hand-worked antique gold sheet, covered evenly edge to edge with very fine, shallow, small planishing hammer marks and fine short brush strokes running mostly up and down, a few hairline scratches, slight rubbed wear; one even warm yellow gold tone over the whole image, no large stains, no dents, no seams, no rivets, no ornament. The texture runs on seamlessly over all four edges so that the image tiles. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: fine upright brushing and soft planishing marks over one even gold; no text, no grid, no lines drawn on it.
- What is made from it: `sheets_r12.py` `hammer_tile`: the picture's light, softened by 2 px, less its own blur (40 px), read as height (STATED: a flat picture holds no height) and, turned over, as the roughness's swing; the picture beside its mirror pictures, so that it repeats; laid from three sides at 1.5 m to the picture (its marks of 5 to 10 px come to 4 to 7 mm; a map texel is 2.4 mm). In the bake: relief 0.4 mm full swing, roughness 0.10 full swing about the hall's gold. Not taken: colour, metalness. Kept as a new file of its own in `generated/maps/` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (`bake_king7.py`, `K7_SHEETS_R12`, on by default; `K7_SHEETS_R12=0` gives the surfaces drawn by code).

## 3. `king7_dust_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_dust_gen.png`
- Size: `2048x2048`, PNG
- SHA-256: `23438d14ab86b040d25e0e4440213b58714f9793bd7bc36c644e4372ec1cc06f`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the dust on faces that look up
- Other settings: `aspect_ratio` `1:1`
- Takes made: `1` of `4`; take 1 is kept
- Prompt: `Flat orthographic seamless tileable texture sheet, square: pale sand-coloured tomb dust settled over centuries on the smooth dark gold of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), in the dry hall of image 2. Dust lies as soft uneven drifts, fine speckles and a few thin wiped streaks; about half of the area is thinly dusted pale beige, the rest is clean dark burnished gold showing through; evenly spread over the whole image, no large empty area, no footprints, no objects, no cobwebs. The texture runs on seamlessly over all four edges so that the image tiles. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: soft drifts, speckles and a few wiped streaks of pale dust over dark gold; no text, no grid, no lines drawn on it.
- What is made from it: `sheets_r12.py` `dust_tile`: how much dust lies (the picture's light between its 10th and 90th percentile), mirrored to repeat, laid from three sides at 1.2 m to the picture. In the bake it takes the place of the noise drawn by code: dust = (how far a face looks up) x (0.10 + 0.95 x the sheet's cover). The dust's own colour stays `DUST_LIN`. Kept as a new file of its own in `generated/maps/` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (`bake_king7.py`, `K7_SHEETS_R12`, on by default; `K7_SHEETS_R12=0` gives the surfaces drawn by code).

## 4. `king7_collar_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_collar_gen.png`
- Size: `2752x1536`, PNG
- SHA-256: `b4d3dbf57745d93dde3e46be0c6368fc6aacc27eba4e89cb8657d7bb1516a38c`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the neck band (collar)
- Other settings: `aspect_ratio` `16:9`
- Takes made: `1` of `4`; take 1 is kept
- Prompt: `Flat orthographic texture strip, wide: the broad plain gold collar band that lies round the base of the neck of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), unrolled into one straight horizontal band that fills the whole image from the left edge to the right edge, with the aged burnished gold finish of image 2. The band from top to bottom: a narrow raised rounded rim at the top (the neck side), a broad plain smooth field of gold with very fine brushing running along the band's length, then near the bottom two thin raised parallel rim lines close together, then a narrow plain edge. No stones, no ornament, no letters. The band is identical along its whole length and runs on seamlessly over the left and right edges so that the strip tiles sideways. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: one plain band with a raised rim at the neck side, a broad field and raised rim lines at the outer edge, as the sheet's band has them; no text, no grid; the rims are the band's own, not lines drawn on the picture.
- What is made from it: `sheets_r12.py` `band_profile`: each row's median light along the band, less its own blur: the band's relief across its breadth (512 steps, neck side first). In the bake it lies across the neck band by each vertex's distance from the neck's axis (`k7_rad`), 2.0 mm full swing, beside the brushing drawn by code. Not taken: colour, metalness, roughness. Kept as a new file of its own in `generated/maps/` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (`bake_king7.py`, `K7_SHEETS_R12`, on by default; `K7_SHEETS_R12=0` gives the surfaces drawn by code).

## 5. `king7_ring_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_ring_gen.png`
- Size: `2752x1536`, PNG
- SHA-256: `969092025298d0477679f2690cf931aa0189ed3877521add85ec935906708ddc`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the cap's studded ring
- Other settings: `aspect_ratio` `16:9`
- Takes made: `1` of `4`; take 1 is kept
- Prompt: `Flat orthographic texture strip, wide: the narrow studded gold ring round the skull cap of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), unrolled into one straight horizontal band that fills the whole image from the left edge to the right edge, with the aged burnished gold finish of image 2. The band from top to bottom: a thin raised rounded gold rim, a plain gold field, a thin raised rounded gold rim. Along the middle of the field one single evenly spaced row of exactly 8 small round studs, alternating: a domed dark red carnelian cabochon in a thin gold setting, then a domed black stone cabochon in a thin gold setting, and so on; all studs the same size, spaced the same. The band is identical along its whole length and runs on seamlessly over the left and right edges so that the strip tiles sideways. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: a band between two raised rims with one row of eight round stones, red and black by turns, as the sheet's ring has them; no text, no grid; the rims are the band's own.
- What is made from it: `sheets_r12.py` `band_profile` (the rims' relief across the band, lower edge first; the stones fall out of the median) and `stone_colours` (the medians of the strip's red and black pixels: sRGB 110, 23, 13 and 13, 10, 7). In the bake the relief lies across the ring's band (`k7_part` 4, `k7_gp`), 1.6 mm full swing, and the built studs take the two stones' colours. The studs' count and place stay the build's (13 round the band, none under the scorpion's tail). Kept as a new file of its own in `generated/maps/` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (`bake_king7.py`, `K7_SHEETS_R12`, on by default; `K7_SHEETS_R12=0` gives the surfaces drawn by code).

## 6. `king7_dagger_gen.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_dagger_gen.png`
- Size: `1536x2752`, PNG
- SHA-256: `46f36e5ac33c9aab7e7946a682c545544e3791c01de9cad32b4a81f238027c8b`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the daggers' blades
- Other settings: `aspect_ratio` `9:16`
- Takes made: `1` of `4`; take 1 is kept
- Prompt: `Flat orthographic texture sheet, tall: the surface of one broad leaf-shaped gold dagger blade as held by the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), with the aged satin gold finish of image 2, filling the whole image from edge to edge (the blade's outline itself is not shown, only its surface). A single straight raised midrib runs up the exact centre of the image from the bottom edge to the top edge; to both sides of it the flat of the blade is satin gold with very fine long brush strokes running up and down along the blade, a few fine nicks and hairline scratches, slightly brighter rubbed metal along the left and right edges where the cutting edges are. One even warm yellow gold tone, no ornament, no letters, no handle, no guard. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: satin gold with long brushing up the blade, one midrib up the centre, fine nicks; no text, no grid; the midrib is the blade's own.
- What is made from it: `sheets_r12.py` `blade_tile`: the picture's light, softened by 9 px (a map texel is 17 px of it), less its own blur (120 px), as height and as the roughness's swing. In the bake it lies along each blade by the build's metres along and across it (`k7_ga`, `k7_gp` on the blade's vertices): the picture's breadth is the blade's greatest breadth, its height the blade's length, its midrib on the mesh's ridge; relief 1.2 mm, roughness 0.12 full swing about the blades' 0.46. Not taken: colour, metalness. Kept as a new file of its own in `generated/maps/` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png` (`bake_king7.py`, `K7_SHEETS_R12`, on by default; `K7_SHEETS_R12=0` gives the surfaces drawn by code).
