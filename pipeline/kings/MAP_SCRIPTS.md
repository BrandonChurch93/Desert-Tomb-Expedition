# Gallery Kings — Map Generation & Conversion Scripts (Rule 56)

This document maps each shipping texture of `gallery.gold-kings-eight-designs` to its committed generator/converter script and records the reproduce check against the committed maps on `b9f04e81` (PNG) and `73e799b2` (WebP).

## Committed Scripts

- `pipeline/kings/bake_king7_rule56_maps.py`: Offline Rule 56 surface-tuning bake for King 7 (`king7_albedo`, `king7_orm`, `king7_fires_left2`, `king7_fires_right2`) from `a760263d` base maps and `king7.glb`.
- `pipeline/kings/bake_all_kings_rule56_maps.py`: Offline Rule 56 surface-tuning bake for Kings 1, 2, 3, 4, 5, 6, 8 (`*_albedo`, `*_orm`, `fires_*`) from `a760263d` base maps and each king's GLB.
- `pipeline/kings/bake_rubble_stone_map.py`: Generates `public/assets/gallery/kings/shared/rubble_stone_albedo.png` (offline replacement for runtime `DataTexture`).
- `pipeline/kings/bake_foot_contact_ao_map.py`: Generates `public/assets/gallery/kings/shared/foot_contact_ao.png` (offline replacement for runtime `DataTexture`).
- `tools/convert-textures-webp.mjs` and `tools/lib/webp_convert.py`: Lossless WebP conversion (`lossless=True, exact=True, quality=100, method=6`) with strict `diff_pixels == 0` decoded-RGBA identity check for all 51 Kings & Bay 1 maps.

## Reproduce Check — King 7 + 2 Shared Maps (MEASURED, Dec 14 2026)

| Output file | Script | Committed ref | Status | Bytes | SHA-256 (prefix) |
|---|---|---|---|---:|---|
| `public/assets/gallery/kings/king7/king7_albedo.png` | `bake_king7_rule56_maps.py` | `b9f04e81` | EXACT MATCH | 5,023,363 | `19ea328b910f424d` |
| `public/assets/gallery/kings/king7/king7_orm.png` | `bake_king7_rule56_maps.py` | `b9f04e81` | EXACT MATCH | 4,222,101 | `22715fcb9f608bcb` |
| `public/assets/gallery/kings/king7/king7_fires_left2.png` | `bake_king7_rule56_maps.py` | `b9f04e81` | EXACT MATCH | 1,684,001 | `cb8b19738002031e` |
| `public/assets/gallery/kings/king7/king7_fires_right2.png` | `bake_king7_rule56_maps.py` | `b9f04e81` | EXACT MATCH | 1,575,675 | `a143fc70784331a3` |
| `public/assets/gallery/kings/shared/rubble_stone_albedo.png` | `bake_rubble_stone_map.py` | `b9f04e81` / `73e799b2` | EXACT MATCH | 326,918 | `2b901124c58931fb` |
| `public/assets/gallery/kings/shared/foot_contact_ao.png` | `bake_foot_contact_ao_map.py` | `b9f04e81` / `73e799b2` | EXACT MATCH | 85,086 | `a8f81fba08f2ebb4` |
| `public/assets/gallery/kings/king7/king7_albedo.webp` | `bake_king7_rule56_maps.py` + `webp_convert.py` | `73e799b2` | EXACT MATCH | 3,799,998 | `ab9455ff03a22915` |
| `public/assets/gallery/kings/king7/king7_orm.webp` | `bake_king7_rule56_maps.py` + `webp_convert.py` | `73e799b2` | EXACT MATCH | 3,674,950 | `352f02553bdd4243` |
| `public/assets/gallery/kings/king7/king7_fires_left2.webp` | `bake_king7_rule56_maps.py` + `webp_convert.py` | `73e799b2` | EXACT MATCH | 1,380,564 | `db680ec0005dbb8a` |
| `public/assets/gallery/kings/king7/king7_fires_right2.webp` | `bake_king7_rule56_maps.py` + `webp_convert.py` | `73e799b2` | EXACT MATCH | 1,278,294 | `29b84850a6bed5e1` |

## Maps Marked "does not reproduce" (Map of Record Kept)

- Base normal maps (`king_left1_normal`, `king2_normal`..`king8_normal`, 8 maps) and unbaked `a760263d` base Cycles bakes: **does not reproduce** from standalone CLI script (originally baked inside per-king Blender/MPFB sculpt sessions on `origin/agent/king{2..8}-mpfb` and the Bay 1 sculpt session; `.blend` files are external to the runtime repo). The committed maps of record are kept, not replaced. Their lossless `.png -> .webp` conversion is deterministic via `tools/lib/webp_convert.py`.
