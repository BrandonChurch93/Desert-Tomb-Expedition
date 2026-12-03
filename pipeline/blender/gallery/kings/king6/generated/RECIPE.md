# Generated surface sheets, King 6 (gallery, left 2)

- Date: Dec 3, 2026 (Mountain Time)
- Tool and model: `generate_image` (the workspace's picture generator), model `nano_banana_pro` (named as bay 1's
  `pipeline/blender/look/generated/RECIPE.md` names it). The tool's guide says every generation is billed in the
  chat's credits (STATED there); no account was opened and no card was used. Allowed by the lead for this figure
  (Dec 3, 2026, 11:19 AM MT), under `kit/06-ASSETS.md`, Generated and working pictures.
- Every file below lies in this folder untouched, exactly as generated: no tool was run on it, its metadata is as it
  came. A map made from it is another file, written by `bake_king6.py`.

## 1. `king6_stones_gen.png`

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_stones_gen.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `6ffa703d2917a18cd4e8d08e76897798e909b62331ba59edbe0b5237136b6bbf`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the stones of the two zigzag bands and of the chevrons)
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: `1` of `4` (`work.takesPerAsset`); take 1 is kept.
- Prompt: `Flat orthographic PBR albedo material sheet, square, split into two equal horizontal halves with a clean straight boundary and no border. The TOP HALF is polished deep royal blue lapis lazuli stone, exactly like the dark blue inlay stones in the zigzag bands on the robe of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope), with tiny sparse gold pyrite flecks and faint paler blue clouding. The BOTTOM HALF is polished turquoise stone, exactly like the blue-green inlay stones of the same zigzag bands, with fine irregular darker matrix veins and gentle mottling. Match the aged tomb material finish and colour of image 2. Continuous natural stone surface filling each half from edge to edge, seamless and tileable within each half, even shadowless diffuse light, zero perspective, zero specular glare. No gold frame, no pattern of tiles, no joints, no grid, no lines, no text, no symbols, no watermark.`
- Why kept: seen by its maker beside `T-E` and `LOOK`, unmarked: lapis with sparse pyrite flecks and pale clouding
  above, turquoise with fine dark veins below; no text, no frame, no drawn line. MEASURED: sRGB medians of the halves
  [19, 29, 109] and [81, 159, 167] (the sheet's stones: [36, 44, 101] and [85, 152, 157]).
- Used by: `bake_king6.py` (`stones_picture`): each piece of stone in the bands shows its own patch of its half; each
  channel is divided by its half's median, so that the picture gives the stone's variation only. The stones' medians in the albedo
  are the sheet's own (`LAPIS_SHEET`, `TURQ_SHEET` in `bake_king6.py`): lapis [32, 40, 99], turquoise [83, 149, 154]
  (the lead's ruling in follow-up 11, Dec 3, 12:29 PM MT: a king's colours are his sheet's).
- The measure of what the hall's light lacks (kept as ruled; `LAPIS_HALL`, `TURQ_HALL` in `bake_king6.py`, used by
  nothing): in follow-up 10 the albedo was set to lapis [27, 79, 248] and turquoise [77, 168, 255], CHOSEN so that
  the stones read as the sheet's beside the fires. MEASURED in the hall, close view, sRGB medians
  (`measure_hall_colours.py`): with the sheet's medians lapis [36, 19, 22] and turquoise [65, 83, 41]; with the
  hall values [33, 44, 103] and [60, 100, 102]; the sheet's stones [36, 44, 101] and [85, 152, 157]. Blue beside
  the fire is the one light's question (the audit's task 17).

## 2. `king6_gold_gen.png`

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_gold_gen.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `a25d10ed64bdafc1e2285c3287ac3f3ec9e295baf9d9f89642f5a49fcba6e9b8`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the hammered gold of the whole figure)
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: `2` of `4` (`work.takesPerAsset`); take 1 is kept (take 2: section 5).
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of aged hand-hammered gold sheet metal, exactly like the gold of the robe of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope): beaten gold with many soft rounded hammer facets of uneven size, a few broad shallow dents, fine short scratches, and darker hollows where the surface dips. Match the aged tomb gold finish and colour of image 2. The surface fills the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the relief of the hammer marks reads clearly, zero perspective, no hot specular glare, no reflections of a room. No figure, no pattern, no ornament, no stones, no joints, no seams, no frame, no border, no grid, no lines, no text, no symbols, no watermark.`
- Why kept: seen by its maker beside `T-E` and `LOOK`, unmarked: hammer facets of uneven size, soft dents, fine
  scratches, darker hollows and dark specks; no text, no frame, no grid, no drawn line. MEASURED: sRGB median
  [166, 125, 66].
- Used by: `bake_king6.py` (`gold_picture`): the picture's brightness, split by blur into bands, gives the relief of
  the hammer marks (into the normal map), the dark specks and the hollows (into the roughness) and the hollows (into
  the occlusion). Nothing of it goes into the albedo, which holds no dust and no dirt. It is laid on the figure by
  position (three mirrored projections, tile `GOLD_TILE`), so no seam of the UV shows.

## 3. `king6_beard_gen.png`

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_beard_gen.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `36d9c25b4017cbeea9971fb2a90fc72553928576eba92d4c84e34f0561b51596`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the curls of the beard)
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: `1` of `4` (`work.takesPerAsset`); take 1 is kept.
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of a carved gold beard: many small tight round snail-shell curls set close together in level horizontal rows, every curl a little raised dome with a spiral groove, in aged hand-hammered gold, exactly like the curled beard of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope). Match the aged tomb gold finish and colour of image 2. The curls fill the whole square from edge to edge, about fourteen curls across and fourteen rows down, all of one size, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the relief of the curls reads clearly, zero perspective, no hot specular glare, no reflections of a room. No face, no mouth, no figure, no stones, no frame, no border, no grid, no drawn lines, no text, no symbols, no watermark.`
- Why kept: seen by its maker beside `T-E` and `LOOK`, unmarked: small round curls of gold, each a raised spiral,
  twelve across and twelve down, of one size, in level rows; no text, no frame, no drawn line. The prompt asked for
  about fourteen; the picture holds twelve (MEASURED by count), and the bake lays twelve to the tile. MEASURED: sRGB
  median [141, 95, 42].
- Used by: `bake_king6.py` (`gold_picture("king6_beard_gen.png", ...)`): the picture's brightness gives the curls'
  relief (into the normal map), its specks and hollows the roughness, its hollows a little of the occlusion, on the
  beard's texels. From follow-up 13 one curl is 0.0032 H across and 0.0035 H down (CHOSEN nearer the sheet's; 0.0050
  and 0.0056 H to follow-up 12), each row stands half a curl aside of the one above and the rows run in waves, on the
  same lattice as the built knobs (`beard_axis.json`); no curl is drawn on the cheeks' skin over the beard's edge any
  more (from follow-up 12). The form carries each curl's place, size and the rows' waves; this picture carries each
  curl's turns. Nothing of it goes into the albedo.

## 4. `king6_tower_gen.png`

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_tower_gen.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `a23586d359ef3defaaa36bfc453db4118f3804ecac9202352003820daccbc02f`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the gold walls of the tower on the crown)
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: `1` of `4` (`work.takesPerAsset`); take 1 is kept.
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of aged beaten gold plate, exactly like the gold walls of the small tower with battlements that stands on top of the crown of the second golden king statue from the left in image 1 (the king who holds a measuring rod and a coiled rope): calm bright yellow gold sheet laid over a wall, broad flat planes with very soft shallow hammer facets, slightly worn and burnished, a few faint dents, lighter and smoother than a robe. Match the aged tomb gold finish and colour of image 2. The surface fills the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the low relief reads, zero perspective, no hot specular glare, no reflections of a room. No bricks, no joints, no windows, no doors, no battlements, no figure, no pattern, no ornament, no stones, no frame, no border, no grid, no lines, no text, no symbols, no watermark.`
- Why kept: seen by its maker beside `T-E` and `LOOK`, unmarked: calm beaten gold with soft creases and a few small
  dents; no text, no frame, no drawn line. The picture shows broad lighter and darker leaves of gold, about four
  across; the bake takes the slow tone out over a twentieth of the width, so that they do not stand on the tower as
  blocks. MEASURED: sRGB median [171, 128, 67].
- Used by: `bake_king6.py` (`gold_picture("king6_tower_gen.png", TOWER_TILE, TOWER_TILT, slow=20.0)`): relief into the
  normal map on the tower's texels (in the place of the robe's sheet), specks and hollows into the roughness, hollows
  into the occlusion. Nothing of it goes into the albedo: the tower's albedo is the figure's gold.

## 5. `king6_gold_gen_take2.png` (not used)

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_gold_gen_take2.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `13d878df53a41dc0f6394b2db991c377ea80f41e46e25b9437263111e3a29e8c`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the hammered gold of the whole figure)
- Model and tool: `nano_banana_pro`, `generate_image`
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: take `2` of `4` of the gold's sheet (Dec 3, 2026, follow-up 12: the gold's hammer marks and wear).
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of ancient hand-hammered gold sheet metal that is heavily worn, exactly like the gold of the robe of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope): beaten gold covered edge to edge with distinct rounded hammer facets of uneven size, each facet clearly dished with a soft raised rim, many broad shallow dents, the high rims rubbed bright and the hollows dull, matte and darker with age, fine short scratches in every direction, small pits. Nothing polished, nothing mirror smooth. Match the aged tomb gold finish and colour of image 2. The surface fills the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the relief of the hammer marks reads clearly, zero perspective, no hot specular glare, no reflections of a room. No figure, no pattern, no ornament, no stones, no joints, no seams, no frame, no border, no grid, no lines, no text, no symbols, no watermark.`
- Not used; take 1 is kept. Seen by its maker beside take 1, `T-E` and `LOOK`, unmarked (STATED): separate round
  dished pits with dull hollows, unlike the sheet's dense hammer marks; take 1's facets stand closer to the sheet's.
  MEASURED: sRGB median [155, 120, 68] (take 1 [166, 125, 66]); the brightness's step at its 99th percentile 0.150
  (take 1 0.105); share of dark texels 0.040 (take 1 0.015).
- Untouched as generated. No map is made from it.

## 6. `king6_beard_gen_take2.png` (not used)

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_beard_gen_take2.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `51d5d788214f8da9a7b310abe5ac0d7dcb93560238b910898278c37d2c984fa8`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the curls of the beard)
- Model and tool: `nano_banana_pro`, `generate_image`
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: take `2` of `4` of this sheet (Dec 3, 2026, follow-up 13, item 6).
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of a carved gold beard: very many tiny tight round snail-shell curls packed close together, every curl a little raised dome with a spiral groove, in aged hand-hammered worn gold, exactly like the curled beard of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope). The curls stand in horizontal rows and each row is set half a curl sideways against the row above it, like fish scales or brickwork, exactly twelve curls across and exactly twelve rows down, all curls of one size. Match the aged tomb gold finish and colour of image 2. The curls fill the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the relief of the curls reads clearly, zero perspective, no hot specular glare, no reflections of a room. No face, no mouth, no figure, no stones, no frame, no border, no grid, no drawn lines, no text, no symbols, no watermark.`
- Not used; take 1 is kept. Seen by its maker beside take 1, `T-E` and `LOOK`, unmarked (STATED): twelve curls
  across, the rows set half a curl against each other as asked, but each curl stands in a deep dark ground, where the
  sheet's curls lie close in bright gold (the lead, Dec 3, 9:12 AM MT: no dark gaps). MEASURED: sRGB median
  [89, 55, 23] (take 1 [141, 95, 43]); share of dark texels 0.203 (take 1 0.156). No map is made from it.
- Untouched as generated.

## 7. `king6_tower_gen_take2.png` (used from follow-up 13)

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_tower_gen_take2.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `79c9bf14b4b15c25e9f1f29b778c2aad806fdc36a64bdf0cf51ecd05d1346caf`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the gold walls of the tower on the crown)
- Model and tool: `nano_banana_pro`, `generate_image`
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: take `2` of `4` of this sheet (Dec 3, 2026, follow-up 13, item 6).
- Prompt: `Flat orthographic PBR material sheet, square, of one continuous surface of ancient beaten gold plate that is worn with age, exactly like the gold walls of the small tower with battlements and the gold of the crown under it on the second golden king statue from the left in image 1 (the king who holds a measuring rod and a coiled rope): gold sheet beaten by hand over a wall, covered edge to edge with small soft hammer facets of uneven size, each one slightly dished, the high places rubbed and a little brighter, the hollows dull and matte, a few shallow dents, fine short scratches. Nothing polished, nothing mirror smooth, one even tone of gold all over without lighter or darker patches. Match the aged tomb gold finish and colour of image 2. The surface fills the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the low relief reads, zero perspective, no hot specular glare, no reflections of a room. No bricks, no joints, no windows, no doors, no battlements, no figure, no pattern, no ornament, no stones, no frame, no border, no grid, no lines, no text, no symbols, no watermark.`
- Kept as the best take of the tower's sheet (CHOSEN by the lead's word in follow-up 13 that the crown's gold reads
  smooth and polished where the sheet's is beaten and worn). Seen by its maker beside take 1, `T-E` and `LOOK`,
  unmarked (STATED): small dished hammer facets edge to edge, a few scratches; no text, no frame, no drawn line; take
  1 is calm with broad leaves. MEASURED: sRGB median [164, 128, 71] (take 1 [171, 129, 68]); the brightness's step
  at its 99th percentile 0.113 (take 1 0.036; the robe's gold sheet 0.105); slow tone's spread over the median 0.156
  (take 1 0.212).
- Used by: `bake_king6.py` (`gold_picture("king6_tower_gen_take2.png", TOWER_TILE, TOWER_TILT, slow=8.0)`): relief into
  the normal map on the tower's texels, specks and hollows into the roughness, hollows into the occlusion. Nothing of
  it goes into the albedo. `TOWER_TILT` 0.09 (0.07 with take 1), CHOSEN. Take 1 (`king6_tower_gen.png`) stays in this
  folder, untouched, and is used by nothing now.
- Untouched as generated.

## 8. `king6_stones_gen_take2.png` (not used)

- Path: `pipeline/blender/gallery/kings/king6/generated/king6_stones_gen_take2.png`
- Size: `2048x2048`, RGB PNG
- SHA-256: `86f855e0d3638eda332f516acc7f197abdb6eb0289a21486b581d52982ef4b08`
- Target part: `gallery.gold-kings-eight-designs` (King 6, the stones of the two zigzag bands and of the chevrons)
- Model and tool: `nano_banana_pro`, `generate_image`
- Inputs passed as references:
  - Image 1 (`T-E`): `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  - Image 2 (`LOOK`): `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
- Aspect ratio asked: `1:1`
- Takes made: take `2` of `4` of this sheet (Dec 3, 2026, follow-up 13, item 6).
- Prompt: `Flat orthographic PBR albedo material sheet, square, split into two equal horizontal halves with a clean straight boundary and no border. The TOP HALF is polished deep blue lapis lazuli stone, a slightly greyed dark royal blue, exactly the colour of the dark blue inlay stones in the zigzag bands on the robe of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope), with tiny sparse gold pyrite flecks and faint paler blue clouding. The BOTTOM HALF is polished turquoise stone, exactly the colour of the blue-green inlay stones of the same zigzag bands, with fine irregular darker matrix veins and gentle mottling. Match the aged tomb material finish and colour of image 2. Continuous natural stone surface filling each half from edge to edge, seamless and tileable within each half, even shadowless diffuse light, zero perspective, zero specular glare. No gold frame, no pattern of tiles, no joints, no grid, no lines, no text, no symbols, no watermark.`
- Not used; take 1 is kept. MEASURED: sRGB medians of the halves [26, 36, 111] and [71, 166, 176] (take 1
  [20, 31, 111] and [82, 160, 168]; the sheet's stones [36, 44, 101] and [85, 152, 157]): the lapis stands nearer the
  sheet's, the turquoise farther. The bake takes only the variation within each half and sets the medians to the
  sheet's own, so the takes differ in the clouding alone; seen by its maker beside take 1, unmarked (STATED): the same
  kind of clouding, fewer pyrite flecks. No map is made from it.
- Untouched as generated.

## 9. `king6_gold_gen_take3.png` (used on the head and the cap from follow-up 14)

- Take 3 of 4 of the gold's sheet (the lead, follow-up 14, item 5, Dec 3, 2:43 PM MT: "one more take by the generator
  (the third of 4) for a hammered surface with dents of the sheet's size").
- Model: `nano_banana_pro` (Perplexity Computer's image generator, no paid call, no sign-up), aspect ratio 1:1,
  2048x2048.
- Inputs (references passed): image 1 `references/approved/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png`
  (the sheet `T-E`), image 2 `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (`LOOK`). Nothing
  from `planning/` or `references/drafts/`.
- Prompt, word for word:
  `Flat orthographic PBR material sheet, square, of one continuous surface of ancient hand-beaten gold sheet metal with a soft satin sheen, exactly like the gold of the face and of the tall crown of the second golden king statue from the left in image 1 (the king with the tall tower crown who holds a measuring rod and a coiled rope): the whole surface densely planished, covered edge to edge with very many small shallow hammer dents set close together, each dent small, about one fortieth of the sheet's width, of slightly uneven size and shape, with soft low ridges between them, a fine even grain of wear, a few slightly larger shallow dents, fine short scratches, the hollows a little duller and darker. Satin, not polished, nothing mirror smooth, no large smooth areas, no broad folds, no creases. Match the aged tomb gold finish and colour of image 2. The surface fills the whole square from edge to edge, seamless and tileable, seen straight on, lit by soft even light from the upper left so that the relief of the hammer marks reads clearly, zero perspective, no hot specular glare, no reflections of a room. No figure, no pattern, no ornament, no stones, no joints, no seams, no frame, no border, no grid, no lines, no text, no symbols, no watermark.`
- sha256 `167308bdb0219484236a967b9d6ece6490b9bec615eeb332de8527692dcdd6d6`.
- Seen by its maker beside take 1, unmarked (STATED): small round dents edge to edge, each about a 35th to a 40th of
  the width, a few larger dents and fine scratches, a darker satin gold; no text, no frame, no lines.
- Used: `bake_king6.py` lays it on the head and the cap, 0.36 m to its width (a dent about 10 mm, 0.0028 H, across:
  CHOSEN), its light and shade read as relief (normal map), its specks and hollows into the roughness, its hollows
  into the occlusion; nothing of its colour goes into the albedo. The robe, the fists and the arms keep take 1.
- Untouched as generated.

## Maps made from the pictures

- `public/assets/gallery/kings/king6/king6_albedo.png` (2048x2048): written by `bake_king6.py`; the stones' texels
  (about 31,000) take their variation from `king6_stones_gen.png`; everything else in the map is composed by code.
- `public/assets/gallery/kings/king6/king6_normal.png` (2048x2048): written by `bake_king6.py`; the gold's hammer
  marks come from `king6_gold_gen.png` (robe, fists, arms) and `king6_gold_gen_take3.png` (head and cap, from follow-up 14), the tower's from `king6_tower_gen_take2.png` (take 1 to follow-up 12), the beard's curls from
  `king6_beard_gen.png`; the dents, scratches, zigzag, rope, the tower's door
  and slits are composed by code.
- `public/assets/gallery/kings/king6/king6_orm.png` (2048x2048): written by `bake_king6.py`; the gold's roughness
  takes the specks and hollows of `king6_gold_gen.png` and, on the head and the cap, of `king6_gold_gen_take3.png`, the tower's those of `king6_tower_gen_take2.png`, the beard's those
  of `king6_beard_gen.png`, the occlusion their hollows; all else composed by code.
- Blender's PNG writing keeps no metadata of the sources; the untouched originals stay in this folder.
