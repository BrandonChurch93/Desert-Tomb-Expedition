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
- Takes made: `3` of `4` (`work.takesPerAsset`); take 1 is kept and laid; takes 2 and 3 (rounds 14 and 15, recipes 1b and 1c below) are kept untouched and laid nowhere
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

## Round 13: the gold sheet, take 2 (Dec 3, 2026, 12:55 PM MST)

Asked by the lead (round 13, item 5): the gold reads smooth and polished in the hall where the sheet's is hammered and scratched. Take 1 (recipe 2 above) holds fine planishing marks of 5 to 10 px; they read smooth. Take 2 asks for clear hammer facets and scratches.

## 2b. `king7_gold_hammer_gen_take2.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen_take2.png`
- Size: `2048x2048`, PNG
- SHA-256: `da351a8bcee6e4248443c185bef485a3554a3c54d8de48e08f47798b320ad29d`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the gold's hammered wear and scratches
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made of this sheet: `2` of `4` (`work.takesPerAsset`); take 2 is laid; take 1 (`king7_gold_hammer_gen.png`) stays untouched beside it and is laid no more
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, of the plain gold surface of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), as it shows on his forearms, fists and foot block, with the aged gold finish of image 2: hand-beaten antique gold, clearly hammered and worn. The whole image is covered edge to edge with distinct overlapping hammer facets, each a shallow flat-bottomed dent with a soft bright ridge at its edge, about 45 facets across the image, slightly longer than wide and running mostly up and down; over them many fine straight scratches and scuffs of different lengths, mostly up and down with some slanting ones, rubbed brighter metal on the ridges, slightly darker dull metal in the dents. One even warm yellow gold tone over the whole image, no large stains, no holes, no seams, no rivets, no ornament. The texture runs on seamlessly over all four edges so that the image tiles. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: about 13 clear hammer facets across (not the 45 asked for), each with a bright ridge, fine scratches over them, one even gold; no text, no grid, no lines drawn on it.
- What is made from it: `sheets_r12.py` `hammer_tile`: the picture's light, softened by 5 px, less its own blur (110 px), read as height (STATED: a flat picture holds no height) and, turned over, as the roughness's swing; made to repeat by `wrap2` (the picture over a copy of itself shifted by half, the copy showing in the outer 12 % at each edge; no mirror picture: the first bake of this round laid it beside its mirror pictures, and each mirror line drew a shape of two like halves on the foot's front in the hall, MEASURED by look at the roughness laid flat); laid from three sides at 0.40 m to the picture (`HAMMER_SIZE`), so a facet comes to about 31 mm and a picture pixel to 0.195 mm; a map texel is 2.4 mm. In the bake (`bake_king7.py`): relief 1.0 mm full swing (`HAMMER_DEPTH`), roughness 0.14 full swing (`HAMMER_ROUGH`) about the hall's gold. Not taken: colour, metalness. The picture's scratches are 2 to 5 px broad (0.4 to 1.0 mm): under one texel of the 2048 maps, so they do not come through as scratches (STATED). Kept as a new file of its own: `generated/maps/king7_gold_hammer_relief_take2.png` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png`.

## Round 14: the robe's sheet, take 2 (Dec 3, 2026, 1:36 PM MST)

Asked by the lead (round 14, item 6): the robe's maps by the generator. Take 2 asks for the same scale inlay as take 1 with wear on it (rubbed wire, scratched enamel, dust in the wire's corners, dull stones).

## 1b. `king7_scale_inlay_gen_take2.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_scale_inlay_gen_take2.png`
- Size: `2048x2048`, PNG
- SHA-256: `ef902dec9d2a993a553b9381db497907fc25057598fe1c50cedf964edb0c22b3`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the robe's scale inlay
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made of this sheet: `2` of `4` (`work.takesPerAsset`); take 1 (`king7_scale_inlay_gen.png`) stays the one that is laid; take 2 is kept untouched beside it and is laid nowhere
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, reproducing the inlaid scale pattern on the robe of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), with the aged, worn gold finish of image 2. The pattern: rows of overlapping rounded U-shaped scales, like fish scales with the round end down; each scale is a field of matte black enamel inlay outlined by a thin double line of raised antique gold wire; each row is shifted sideways by half a scale against the row above; in the middle of the upper half of every scale sits one small round dark-red carnelian cabochon in a thin gold setting. Exactly 6 scales across and 6 rows down; every row has exactly the same height and every scale exactly the same size, each scale a little taller than wide, evenly spaced, the pattern running on seamlessly over all four edges so that the image tiles. Old and handled: the gold wire is rubbed, with small nicks and dents and fine scratches, brighter on its crown and dull in its grooves; the black enamel is matte with fine scratches, a few tiny chips at the wire and pale tomb dust lying in the corners of the wire; the red stones are dull and matte, with no glint and no highlight on them. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlights from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why it is not laid: looked at unmarked (no text, no grid, no lines drawn on it): the wear asked for is there (scratches on the enamel, chips at the wire), but the scales have two sizes in the one picture. MEASURED by code (the strongest period of the light across, upper half / lower half): 256 px / 205 px, so 4 scales across above and 5 below; take 1 holds one period (205 px / 205 px). `sheet_tile.py` cuts one scale as the tile; a sheet with two scale sizes gives no one tile. Its stones are also glossy, with a highlight each, against the prompt.
- What is made from it: nothing.

## Round 15: the gold sheet, take 3, and the robe's sheet, take 3 (Dec 3, 2026, 2:21 PM MST)

Asked by the lead (round 15, items 2 and 6): a finer beaten and brushed gold with wear as the sheet's, in place of take 2's 31 mm facets, which read as scales; and a robe sheet with one scale size.

## 2c. `king7_gold_hammer_gen_take3.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen_take3.png`
- Size: `2048x2048`, PNG
- SHA-256: `be583b3598c6e6ce2c5feba210dfef11cc2b8d10d6acabefb2b64f52608c9d0b`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the gold's brushed, worn surface
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made of this sheet: `3` of `4` (`work.takesPerAsset`); take 3 is laid; takes 1 and 2 stay untouched beside it and are laid no more
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, of the plain gold surface of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), as it shows on his chest, forearms and foot block, with the aged gold finish of image 2: old hand-beaten gold sheet that was afterwards brushed smooth and has been worn by centuries. The surface is finely and softly beaten: a great many very small, very shallow, irregular dimples of different sizes that melt into each other, about 60 across the image, with no outline, no bright rim and no ridge round any of them, so that nothing reads as a cell, a scale, a pebble or a honeycomb. Over the whole image a dense satin brushing of very fine long straight hairlines running up and down, and scattered wear as on the statue: a few longer slanting scratches, small nicks, some shallow dents, dull rubbed patches and slightly brighter rubbed patches. One even warm yellow gold tone over the whole image, no large stains, no holes, no seams, no rivets, no ornament. The texture runs on seamlessly over all four edges so that the image tiles. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlight from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: a satin brushing of fine upright hairlines, small soft dents, a few slanting scratches and nicks, dull and brighter patches, no cell and no facet; no text, no grid, no lines drawn on it. MEASURED on it: its marks are 1.8 px broad and 32 px long (take 2: 14 px by 30 px).
- What is made from it: `sheets_r12.py` `hammer_tile`: height = the picture's light softened by 3 px, less its own blur over 40 px (STATED: a flat picture holds no height); roughness = the same with the picture's broad dull and rubbed patches laid over it (softened by 30 px, less its blur over 400 px); made to repeat by `wrap2`; laid from three sides at 0.80 m to the picture (`HAMMER_SIZE`): a picture pixel comes to 0.39 mm, a dent to 8 to 16 mm, a map texel (2.4 mm) is 6 px. In the bake (`bake_king7.py`): relief 0.5 mm full swing (`HAMMER_DEPTH`), roughness 0.22 full swing (`HAMMER_ROUGH`) about the hall's gold. Not taken: colour, metalness. The hairlines themselves (0.7 mm) lie under one texel of the 2048 maps: what comes through is their streaks, softened (STATED). Kept as a new file of its own: `generated/maps/king7_gold_hammer_relief_take3.png` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_albedo.png`, `king7_normal.png`, `king7_orm.png`.

## 1c. `king7_scale_inlay_gen_take3.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_scale_inlay_gen_take3.png`
- Size: `2048x2048`, PNG
- SHA-256: `cb8e35c8c87292c8feed1a092c782053621855a3e0c3f057ba324ecde276a7db`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the robe's scale inlay
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made of this sheet: `3` of `4` (`work.takesPerAsset`); take 1 (`king7_scale_inlay_gen.png`) stays the one that is laid; takes 2 and 3 are kept untouched beside it and are laid nowhere
- Prompt: `Flat orthographic seamless tileable PBR albedo texture sheet, square, reproducing the inlaid scale pattern on the robe of the third golden king statue from the left in image 1 (the king with the skull cap, the scorpion on it and two crossed daggers), with the aged, worn gold finish of image 2. The pattern is one perfectly regular repeat, like a printed pattern: rows of overlapping rounded U-shaped scales, like fish scales with the round end down; each scale is a field of matte black enamel inlay outlined by a thin double line of raised antique gold wire; each row is shifted sideways by half a scale against the row above; in the middle of the upper half of every scale sits one small round dark-red carnelian cabochon in a thin gold setting. Exactly 5 scales across in every row and exactly 5 rows down: the scales of the top row, of the middle rows and of the bottom row all have exactly the same width and the same height, every row is as tall as every other row, and each scale is a little taller than wide. The pattern runs on seamlessly over all four edges so that the image tiles. Old and handled: the gold wire is rubbed, with small nicks and fine scratches, brighter on its crown and dull in its grooves; the black enamel is matte with fine scratches, a few tiny chips at the wire and pale tomb dust lying in the corners of the wire; the red stones are dull, matte and evenly coloured, with no glint, no reflection and no highlight on them. Seen straight on, completely flat and evenly lit: no perspective, no curvature, no cast shadows, no highlights from a lamp, no vignette, no statue, no background, no border, no text, no watermark, no grid lines and no guide marks.`
- Why it is not laid: looked at unmarked (no text, no grid, no lines drawn on it): one scale size over the picture but for its top quarter, with scratched enamel and rubbed wire as asked. MEASURED by code (the strongest period of the light across, upper half / lower half): 171 px / 171 px, a scale 342 px broad (the top quarter alone: 341 px, where two scales run into one); rows 205 px apart. So a row is 0.60 of a scale's breadth; the sheet `T-E` has 0.894 (`SCALES.md`), take 1's tall rows 0.862. Laid at the sheet's proportion it would be drawn out by 49 % in height, and its round stones with it. Its stones also carry a soft highlight each.
- What is made from it: nothing.

## Round 16: the gold sheet, take 4, and the robe's sheet, take 4 (Dec 3, 2026, about 3:26 PM MST)

Asked by the lead (round 16, items 3 and 4): the gold hammered in short marks (the sheet's 6 mm, ours 16), and the robe's last take for the rows at the sheet's 0.894 of a scale's breadth. These are the fourth and last takes of both sheets.

STATED, a gap in these two recipes: the prompts' full wording was not written to a file before the builder's memory was cut. What is given below under "Prompt" is the part of each that was kept, word for word where it stands in quotation marks. Model, inputs, settings and the pictures themselves are whole.

## 2d. `king7_gold_hammer_gen_take4.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_gold_hammer_gen_take4.png`
- Size: `2048x2048`, PNG
- SHA-256: `932bf7ddcc3c47b318d782cfaeb921c0524971992bd4c03d2236b81beaba20dc`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the gold's hammered surface
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `1:1`
- Takes made of this sheet: `4` of `4` (`work.takesPerAsset`); take 4 is laid; takes 1, 2 and 3 stay untouched beside it and are laid no more. No further take.
- Prompt (the kept parts; the frame was that of 2c: a flat, seamless, tileable sheet of the plain gold of the third king from the left in image 1, with the aged finish of image 2, seen straight on, evenly lit, no text, no grid lines, no guide marks): "old gold sheet beaten by hand with a small hammer"; "short hammer marks: a great many small, shallow, soft dents, each about as broad as it is long"; "about 120 of them across"; "No long lines, no brushing, no hairlines"; "dull rubbed patches and" "brighter rubbed patches".
- Why kept: looked at beside `T-E` and `LOOK`, unmarked: small round dents on a softly waved satin ground with pale worn patches, some dents standing in loose rows; no text, no grid, no lines drawn on it. MEASURED on it: a mark's half breadth 9 px across and 7 px up (take 3: 1 px and 17 px).
- What is made from it: `sheets_r12.py` `hammer_tile`: height = the picture's light softened by 2 px, less its own blur over 15 px (round 18, no new take; round 17: over 22 px; round 16: over 12 px, the marks alone; STATED: a flat picture holds no height); roughness = the same with the picture's broad worn patches laid over it (softened by 120 px, less its blur over 400 px); made to repeat by `wrap2`; laid from three sides at 0.85 m to the picture (`HAMMER_SIZE`): a pixel comes to 0.415 mm. Round 19 (no new take): the height is softened across alone by 3.5 px more (`K7_FINE_ACROSS`), less its blur over 16 px, and the sheet is laid 1 to 1 again (`HAMMER_ACROSS` 1.0), relief 1.27 mm, roughness 0.44 full swing: marks 7.4 mm across and 5.7 mm up, swing 0.0618, facets' share 0.225 (the sheet: 8.1 and 6.0, 0.0593, 0.233). Before that, in the bake (`bake_king7.py`): round 18: drawn out sideways on the figure by 1.23 (`HAMMER_ACROSS`), relief 0.72 mm full swing (`HAMMER_DEPTH`; round 17: 1.2; round 16: 1.1), roughness 0.25 full swing (`HAMMER_ROUGH`; round 17: 0.42; round 16: 0.38). Not taken: colour, metalness. MEASURED on the front maps still (`measure_gold_grain.py`), round 18: marks 7.3 mm across and 6.3 mm up (sheet 8.1 and 6.0), swing 0.0542 (sheet 0.0593), facets' share 0.318 (sheet 0.233); round 17: 6.6 and 6.3 mm, 0.0582, 0.239; round 16: 5.9 and 5.7 mm, 0.0594, 0.130. Kept as a new file of its own: `generated/maps/king7_gold_hammer_relief_take4.png` (`MAPS.md` there). The baked maps it goes into: `public/assets/gallery/kings/king7/king7_normal.png`, `king7_orm.png`.

## 1d. `king7_scale_inlay_gen_take4.png`

- Path: `pipeline/blender/gallery/kings/king7/generated/king7_scale_inlay_gen_take4.png`
- Size: `1792x2400`, PNG
- SHA-256: `df1436812f962faadaa8076b751a75b2d0ce36ae538b9f6e6a7a58def52bae2e`
- Target part: `gallery.gold-kings-eight-designs` (King 7, right 1): the robe's scale inlay
- Tool and model: `generate_image`, model `nano_banana_pro`; inputs passed as references, in this order: image 1 (`T-E`) `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`, image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Other settings: `aspect_ratio` `3:4`
- Takes made of this sheet: `4` of `4` (`work.takesPerAsset`); take 1 (`king7_scale_inlay_gen.png`) stays the one that is laid; takes 2, 3 and 4 are kept untouched beside it and are laid nowhere. No further take.
- Prompt (the kept parts; the rest was as 1c's): "upright format"; "Exactly 4 scales across in every row and exactly 6 rows down"; "the step from one row down to the next is nine tenths of a scale's width".
- Why it is not laid: looked at unmarked (no text, no grid, no lines drawn on it): 6 scales across where 4 were asked for, about 13 rows down, a break in the rows' overlap at mid height. MEASURED by code (the light's likeness to itself across and down, upper half / lower half): a scale 300 px broad; rows 180 px / 200 px apart. So a row is 0.60 / 0.67 of a scale's breadth; the sheet `T-E` has 0.894, take 1's tall rows 0.862. Not nearer the sheet than the take that lies.
- What is made from it: nothing.
