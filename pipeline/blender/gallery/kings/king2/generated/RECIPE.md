# King 2: generated surface sheets and their recipes (follow-ups 11 to 13, Dec 3, 2026, Mountain Time)

- Tool and model: `generate_image` (the workspace's picture generator), model `nano_banana_pro`, aspect ratio 1:1.
- Each file below is kept in this folder untouched, exactly as it came. Nothing was drawn on it and no tool was run on it.
- Inputs passed as references to each: image 1 (`T-D`) `references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`;
  image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`.
- What is made of them: `pipeline/blender/gallery/kings/king2/bake_king2.py` reads the files it names (`GEN_STONES`, `GEN_GOLD`, `GEN_BEARD`, `GEN_STEEL`) and bakes
  `public/assets/gallery/kings/king2/king2_albedo.png`, `king2_normal.png` and `king2_orm.png` (their sha256 in
  `manifest.json`). Blender's PNG writer keeps none of the source's metadata; the untouched originals stay here.

## 1. `king2_scale_stones_gen_take1.png`

- Size 2048x2048, RGB PNG. SHA-256 `e570baa87d6ee7d301d39f069c3292909d77a41fb1e7e985acf89351b40a50cb`.
- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the scales of the cape and the robe.
- Takes made: 1 of 4 (`work.takesPerAsset`). Kept: take 1.
- Prompt: `Flat orthographic PBR albedo texture sheet, square, evenly lit with no shadows and no perspective, of the three inlay stones of the scale robe worn by the second golden king statue from the left in image 1 (the king with curled ram horns and a blue beard), in the aged tomb material finish of image 2. The square is divided into exactly three equal horizontal bands that each fill the full width edge to edge: TOP BAND is deep carnelian red stone, MIDDLE BAND is deep malachite green stone, BOTTOM BAND is deep lapis-lazuli blue stone with tiny gold pyrite flecks. Each band is a continuous flat polished stone surface seen straight on: soft cloudy mottling, with paler lighter patches and fine natural veins, matt like old polished stone, slightly worn. No scales drawn, no gold, no borders, no frames, no objects, no figures, no text, no watermark, no grid.`
- Use: each stone takes its own band (red top, green middle, blue bottom), laid in the king's own space and mirrored at
  its ends; the band's tone over the band's mean multiplies the colour named from `T-D` (`STONE`), so the sheet's
  colour stays and the stone gets the picture's cloud, veins and flecks. The lighter heart inside the gold rim is the
  script's (`HEART`), from the scale's own edge mark.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: three clean bands, deep red, green and lapis with flecks,
  cloud and veins, no scales, no text, no mark.

## 2. The gold's wear: `king2_gold_wear_gen_take1.png`, `..._take2.png`, `..._take3.png`

- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the gold.
- Takes made: 3 of 4 (`work.takesPerAsset`). Kept and used: take 3 (follow-up 13). Takes 1 and 2 stay untouched beside it.
- Tool, model and inputs for each take: `generate_image`, `nano_banana_pro`, aspect 1:1, references `T-D` (image 1) and `LOOK` (image 2).

Take 1 (follow-up 11; used until follow-up 13):
- 2048x2048, RGB PNG. SHA-256 `d8b820fb29d986ed362145f40529852175509708afc85e9fdc49a0db160aef7c`.
- Prompt: `Flat orthographic seamless tileable PBR texture, square, evenly lit with no shadows, no highlights and no perspective, of the aged burnished gold surface of the golden king statues in image 1, in the tomb material finish of image 2: one continuous sheet of old polished yellow gold with fine wear only: faint shallow hammer marks, many fine hairline scratches in several directions, a few small dents and soft darker tarnish patches. Uniform across the whole square, edge to edge. No objects, no figures, no pattern, no borders, no text, no watermark, no grid.`
- Why no longer used: the lead, follow-up 13: "The gold reads smooth and polished where the sheet's is worn, with dark hollows."

Take 2 (follow-up 13; not used):
- 2048x2048, RGB PNG. SHA-256 `2aa991e77e1f5b9bb0e75da9f05e74ae95591aee273671d7cdf2d3fc714ebd05`.
- Prompt: `Flat orthographic seamless tileable PBR texture, square, evenly lit with no shadows, no highlights and no perspective, of the worn old gold surface of the golden king statues in image 1, in the aged tomb material finish of image 2: one continuous sheet of ancient hammered yellow gold that is worn, not freshly polished: the raised parts rubbed brighter, the many small shallow hollows, pits and dents filled with dark brown-black tarnish and grime, soft darker patina patches of different sizes, many fine hairline scratches in several directions and faint hammer marks. Strong contrast between worn bright gold and dark hollows, evenly spread. Uniform across the whole square, edge to edge. No objects, no figures, no pattern, no borders, no text, no watermark, no grid.`
- Why not used: bright gold with many small sharp pits (its tone: mean 0.556, spread 0.191); on a 3.5 m statue the pits would read as pox, not as the sheet's soft dark hollows.

Take 3 (follow-up 13; kept and used):
- 2048x2048, RGB PNG. SHA-256 `4450af2cd748af9e7de29f74c9a3ec428b3f811ab36ad133a5e8df3c26326dfc`.
- Prompt: `Flat orthographic seamless tileable PBR texture, square, evenly lit with no shadows, no highlights and no perspective, of the aged gold of the golden king statues in image 1 as it looks in the old tomb of image 2: one continuous sheet of ancient beaten gold with heavy wear: broad soft areas of dull darkened gold, dark sooty tarnish gathered in shallow dents and creases, brighter rubbed gold on the high spots, scattered small pits, fine scratches and faint dust-coloured stains. Matt and old, no mirror shine. Uniform across the whole square, edge to edge. No objects, no figures, no pattern, no borders, no text, no watermark, no grid.`
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: dull worn gold with sooty patches in soft hollows and rubbed
  high spots (its tone: mean 0.414, spread 0.092), the nearest of the three to the sheet's satin, worn gold; no
  highlight, no text, no mark, no grid.
- Use (`bake_king2.py`), by box projection in the king's own space (one tile to 0.6 m), its tone only: where the
  sheet is dark the gold carries a dark patina in the albedo (in its darker half, up to 0.60 toward the folds' patina
  colour) and is rougher (up to +0.32); in the normal map a bump of 0.30 over 1.5 mm (0.60 over 3 mm crinkled it). The gold under the patina stays metal. No dust
  colour goes into the albedo.

## 3. The beard: `king2_beard_lapis_gen_take1.png` (follow-up 12), `king2_beard_lapis_gen_take2.png` (follow-up 13)

Takes made: 2 of 4 (`work.takesPerAsset`). Kept and used: take 2. Take 1 stays untouched beside it.

Take 1 (used until follow-up 13):


- Size 2048x2048, RGB PNG. SHA-256 `8808fb1cbe9b70eec7b34d9199f04f9d278fe538623c09bf411c8aea05fffa27`.
- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the beard and the moustache.
- Prompt: `Flat orthographic seamless tileable PBR albedo texture, square, evenly lit with no shadows, no highlights and no perspective, of the carved lapis-lazuli blue beard of the second golden king statue from the left in image 1 (the king with curled ram horns and a blue beard), in the aged tomb material finish of image 2: one continuous sheet of deep lapis blue stone carved into fine parallel vertical hair strands running straight from the top edge to the bottom edge, each strand a narrow rounded ridge that is lighter blue along its crest with a darker blue groove between strands, with tiny gold pyrite flecks and faint paler veins in the stone, matt like old polished stone, slightly worn. Uniform across the whole square, edge to edge. No face, no figure, no gold, no objects, no borders, no text, no watermark, no grid.`
- Use: its tone only (lightness over its mean), by box projection in the king's own space (one tile to 0.5 m, strands
  upright): it scales the beard's colour by 0.75 of its swing and goes into the normal map (bump 0.5, 3 mm) over the
  script's broad waves. The colour itself stays the one measured on `T-D`: after the bake the beard's lit ridges are
  brought to the sheet's ridges (99, 100, 139) as before.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: upright lapis strands with lighter crests, flecks and pale
  veins, even from edge to edge, no face, no gold, no text, no mark.
- Why no longer used: its strands run straight as reeds; the sheet's beard is carved in fine wavy strands, matt, the
  ridges a lighter blue.

Take 2 (follow-up 13; kept and used):
- Size 2048x2048, RGB PNG. SHA-256 `b9b44e16d6912f94ba64a8b48092ffeba9e76a895b420827f48c2f25bbffc5d0`.
- Tool, model, inputs: `generate_image`, `nano_banana_pro`, aspect 1:1, references `T-D` (image 1) and `LOOK` (image 2).
- Prompt: `Flat orthographic seamless tileable PBR texture, square, evenly lit with no shadows, no highlights and no perspective, of the carved blue stone beard of the second golden king statue from the left in image 1, in the aged tomb material finish of image 2: one continuous sheet of matt lapis blue stone carved into many fine long strands of hair that run from top to bottom in soft shallow waves, close together, each strand a narrow rounded ridge with a darker groove beside it, the ridges a lighter dusty periwinkle blue where they are worn, the grooves deep blue, a few faint pale veins and tiny gold flecks of the stone. Old, matt, a little worn, no shine. Uniform across the whole square, edge to edge. No objects, no figures, no face, no borders, no text, no watermark, no grid.`
- Use: as take 1's (its tone only, over its mean; the colour stays the one measured on `T-D`), one tile to 0.8 m, so
  that a strand is about 15 mm wide on the statue.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: fine wavy strands from top to bottom, matt, lighter
  ridges and dark grooves, even from edge to edge; the strands are the picture's own carving, nothing is drawn on it;
  no face, no gold, no text, no mark, no grid.

## 4. `king2_blade_steel_gen_take1.png` (follow-up 12)

- Size 2048x2048, RGB PNG. SHA-256 `9602d53962ae4868342f06ac956cf75947a9aa60fcdb58d92b78874dc55200ad`.
- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the sickle's blade.
- Takes made: 1 of 4 (`work.takesPerAsset`). Kept: take 1.
- Prompt: `Flat orthographic seamless tileable PBR albedo texture, square, evenly lit with no shadows, no highlights and no perspective, of the worn grey steel of the sickle blade held by the second golden king statue from the left in image 1 (the king with curled ram horns and a blue beard), in the aged tomb material finish of image 2: one continuous sheet of old pale grey forged steel with fine wear only: many fine hairline scratches running mostly left to right, faint shallow forging marks, small dark pits and a few soft darker tarnish stains, neutral grey with no colour cast. Uniform across the whole square, edge to edge. No blade shape, no objects, no figures, no pattern, no borders, no text, no watermark, no grid.`
- Use: its tone only, by box projection in the king's own space (one tile to 0.5 m): it scales the blade's own grey by
  0.8 of its swing, makes the stains and pits rougher (+0.5 of the tone's fall) and goes into the normal map (bump 0.5,
  1.5 mm) over the script's scratches. The blade's albedo, metalness and roughness set in follow-up 10 are its base.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: one even sheet of pale grey steel with hairline scratches,
  pits and stains, no colour cast, no blade's outline, no text, no mark.
