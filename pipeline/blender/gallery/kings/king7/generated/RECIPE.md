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
