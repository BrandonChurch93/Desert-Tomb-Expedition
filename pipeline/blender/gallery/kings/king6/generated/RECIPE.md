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
  channel is divided by its half's median, so that the picture gives the stone's variation and the albedo's medians
  stay the sheet's.

## Maps made from it

- `public/assets/gallery/kings/king6/king6_albedo.png` (2048x2048): written by `bake_king6.py`; the stones' texels
  (about 31,000) take their variation from `king6_stones_gen.png`; everything else in the map is composed by code.
  Blender's PNG writing keeps no metadata of the source; the untouched original stays in this folder.
