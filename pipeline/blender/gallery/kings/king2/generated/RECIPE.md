# King 2: generated surface sheets and their recipes (follow-ups 11 and 12, Dec 3, 2026, Mountain Time)

- Tool and model: `generate_image` (the workspace's picture generator), model `nano_banana_pro`, aspect ratio 1:1.
- Each file below is kept in this folder untouched, exactly as it came. Nothing was drawn on it and no tool was run on it.
- Inputs passed as references to each: image 1 (`T-D`) `references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png`;
  image 2 (`LOOK`) `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`.
- What is made of them: `pipeline/blender/gallery/kings/king2/bake_king2.py` reads the four files and bakes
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

## 2. `king2_gold_wear_gen_take1.png`

- Size 2048x2048, RGB PNG. SHA-256 `d8b820fb29d986ed362145f40529852175509708afc85e9fdc49a0db160aef7c`.
- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the gold.
- Takes made: 1 of 4 (`work.takesPerAsset`). Kept: take 1.
- Prompt: `Flat orthographic seamless tileable PBR texture, square, evenly lit with no shadows, no highlights and no perspective, of the aged burnished gold surface of the golden king statues in image 1, in the tomb material finish of image 2: one continuous sheet of old polished yellow gold with fine wear only: faint shallow hammer marks, many fine hairline scratches in several directions, a few small dents and soft darker tarnish patches. Uniform across the whole square, edge to edge. No objects, no figures, no pattern, no borders, no text, no watermark, no grid.`
- Use: its tone only, by box projection in the king's own space (one tile to 0.6 m): into the roughness (tarnished
  patches rougher, +-0.07) and into the normal map (bump 0.45, 2 mm). Nothing of it goes into the albedo.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: one even sheet of old gold with hairline scratches, small
  dents and tarnish, no highlight, no text, no mark.

## 3. `king2_beard_lapis_gen_take1.png` (follow-up 12)

- Size 2048x2048, RGB PNG. SHA-256 `8808fb1cbe9b70eec7b34d9199f04f9d278fe538623c09bf411c8aea05fffa27`.
- Target part: `gallery.gold-kings-eight-designs` (King 2, `king_right2`), the beard and the moustache.
- Takes made: 1 of 4 (`work.takesPerAsset`). Kept: take 1.
- Prompt: `Flat orthographic seamless tileable PBR albedo texture, square, evenly lit with no shadows, no highlights and no perspective, of the carved lapis-lazuli blue beard of the second golden king statue from the left in image 1 (the king with curled ram horns and a blue beard), in the aged tomb material finish of image 2: one continuous sheet of deep lapis blue stone carved into fine parallel vertical hair strands running straight from the top edge to the bottom edge, each strand a narrow rounded ridge that is lighter blue along its crest with a darker blue groove between strands, with tiny gold pyrite flecks and faint paler veins in the stone, matt like old polished stone, slightly worn. Uniform across the whole square, edge to edge. No face, no figure, no gold, no objects, no borders, no text, no watermark, no grid.`
- Use: its tone only (lightness over its mean), by box projection in the king's own space (one tile to 0.5 m, strands
  upright): it scales the beard's colour by 0.75 of its swing and goes into the normal map (bump 0.5, 3 mm) over the
  script's broad waves. The colour itself stays the one measured on `T-D`: after the bake the beard's lit ridges are
  brought to the sheet's ridges (99, 100, 139) as before.
- Why kept: seen by its maker's eye beside `T-D` and `LOOK`: upright lapis strands with lighter crests, flecks and pale
  veins, even from edge to edge, no face, no gold, no text, no mark.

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
