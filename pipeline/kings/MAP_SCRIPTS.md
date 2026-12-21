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

## 8 Base Normal Maps — "does not reproduce from the repo: source held outside" (Map of Record Kept)

Each row below is marked **does not reproduce from the repo: source held outside** (the committed map of record is kept, not replaced; lossless `.png -> .webp` conversion via `tools/lib/webp_convert.py` is deterministic).

| King | Status | File (PNG on `a760263d` / WebP on `73e799b2`) | Bytes | SHA-256 | Remake command | Reproduce check from held sources |
|---|---|---|---:|---|---|---|
| King 1 | does not reproduce from the repo: source held outside | `public/assets/gallery/bay1/maps/king_left1_normal.png` (`king_left1_normal.webp`) | 3,763,459 (2,883,576) | `e627bb495b613f1545bbeb89fead3fe319ab3384bbe7ac86b8356c70ebeed55d` (`d16fcd3ed19adb8bdfc748293bcb1cd3a5dee2914bb299427cd4518b583dcd5d`) | `.tools/blender-4.5.17-linux-x64/blender --background out/work/bay1_scene.blend --python-expr "<Cycles NORMAL bake king_left1_high -> king_left1>"` followed by Q3 passes `refine_king1_t32..t55.py` (`origin/agent/q3-kings-blender-sources @ 5c07bd4f`) | **NO MATCH** (re-baked from held `bay1_scene.blend`: 1,479,008 B, `5ccc18f43166e483...`; unpacked external `pipeline/blender/look/{sources,generated}` micro-bump textures missing + predates Q3 passes) |
| King 2 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king2/king2_normal.png` (`king2_normal.webp`) | 6,375,294 (6,008,876) | `bbd0d09e76a753fe3592a864c3d2a1eca4ed56dbffcc66c75e9dc5b77d2f6e4c` (`c91e85a8446290237958293584de7727345d4ee241f132c3c0784ec5c427c29a`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king2-mpfb @ 65ce467`) + `scripts/trial12_king2/refine_king2_maps.py` & `refine_king2_t51.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 3 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king3/maps/king3_normal.png` (`king3_normal.webp`) | 6,295,167 (5,470,160) | `43e485ea5cfbb259e43d508232a694f519f51efd314965bfc5c9f30eed53919f` (`bec68ae41273a8d405abb4a32d0cb413b77847becd102444fc5e7cc434af38e7`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king3-mpfb @ de37ed9`) + `refine_king3_{head,robe,arm,t29,t33,t34,t45}.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 4 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king4/maps/king4_normal.png` (`king4_normal.webp`) | 4,223,654 (3,412,200) | `853bda6907e8b7257ffa8c40fa9dd971f8224cd5bc0bcd1d38f64935bdbf9d4e` (`f1f11f9f8a029b56fd14a930d0a448d81b7308bb699e4ca902fd1db2cd3f1dd9`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king4-mpfb @ dd85b59`) + `scripts/trial13_king4/refine_king4_maps.py` & `refine_king4_{t35,t47}.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 5 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king5/maps/king5_normal.png` (`king5_normal.webp`) | 4,841,323 (4,189,646) | `f5f906128e85bb48b30586032a59fc3f4fbf46736b22d765cc81a45ac78d8ccf` (`474840a57d1787283b82d16e9527716fda086a9b2e25e21708a4f3ac1f318370`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king5-mpfb`) + `scripts/trial14_king5/refine_king5_maps.py` & `refine_king5_{t36,t42,t50}.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 6 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king6/king6_normal.png` (`king6_normal.webp`) | 7,296,452 (6,581,632) | `568a5e55442d0dbc047e3d351709a893c42d481cda4f4f144217f31a0eb82100` (`4e578b3126bd5cae324fcf5c51894b256f0875699d4bc47ac56c4d4ce5114d36`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king6-mpfb @ 1e65f4e`) + `refine_king6_{maps,crown_patina,t31,t40,t43}.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 7 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king7/king7_normal.png` (`king7_normal.webp`) | 4,869,280 (4,103,700) | `8e9177002ebcab21fb203f7439f923c1c5d63b61b4c748cc87d14d66a10a74eb` (`0af7fc83552625516c5a1e8b3a181e4d9986eeca263a60e5282365f73c22f41f`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king7-mpfb @ 9815250`) + `scripts/trial11_king7/refine_king7_maps.py` & `refine_king7_{t27,t38,t46}.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |
| King 8 | does not reproduce from the repo: source held outside | `public/assets/gallery/kings/king8/king8_normal.png` (`king8_normal.webp`) | 5,371,273 (4,777,972) | `efb51a4973af7ef62b6f3ed2ad1f717f0ab3a90863cf130372d121956da2d6ba` (`cf6cb66c9bc11151a1bf32b841cf5cdec54a48065d02f1d74a2b457e4daaf26b`) | Original MPFB Blender Cycles NORMAL bake (`origin/agent/king8-mpfb`) + `refine_king8_{lapis,robe,t28,t56}.py` & `refine_king8_constellations.py` (`5c07bd4f`) | **NO MATCH** (base `.blend` not held locally; 0 B on disk) |

## Held Sources Inventory (Untouched, Not Deleted)

- `/home/user/workspace/Desert-Tomb-Expedition/out/work/bay1_scene.blend`: 19,033,376 B
- `/home/user/workspace/Desert-Tomb-Expedition/out/work/bay1_scene.blend1`: 18,999,164 B
- `origin/agent/q3-kings-blender-sources @ 5c07bd4f` (48 Q3 Python refinement scripts): 472,398 B
- **Total bytes of held sources**: **38,504,938 B** (36.72 MB). Base `.blend` files for Kings 2–8 are not present on this machine (0 B).
