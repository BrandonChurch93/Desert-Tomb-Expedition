# Treasury Fallen Figure — R13 Clean Two-Alternative Trial on Current Main

## Scope, References & Controls
- **Base**: Current `origin/main` (`b80da819`; Area 4a room, lighting, shaders, and installed figure are byte-identical to R12 `85b93670`, so untouched R12 controls were reused without recapture).
- **Preserved untouched**: `main`, R11 (`e62469c1` / `2e6b8451`), R11 pure port (`09070fb2` / `e921e8ee`), R12 (`6bcda1e0` / `87c65f4a`), plus rejected R13A trials archived under `out/work/treasury_figure_r13/rejected/{r13a_t1,r13a_t2,r13a_t3}/`.
- **Art branch**: `agent/treasury-figure-r13-art` (`53439bf9ffb047502846d712bfd2780678fd917e`) — `pipeline/blender/treasury/build_treasury_figure_r13.py`.
- **Proof branch**: `agent/treasury-figure-r13-proofs`.
- **Verified reference hashes**:
  - `S05.png`: `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (exact match)
  - `04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (exact match)
- **Strict isolation**: Alternative A (`r13a_seam`) and Alternative B (`r13b_head`) were built and evaluated independently on untouched R12 and were **not combined**.

## Alternative A — Left/Chest-Side Shoulder Seam Isolation (`r13a_seam`)
- **Root cause found**: After rough decimation, smooth shading averaged front-facing left-shoulder normals with back-facing rim normals across sharp `> 65°` folds (producing 84 opposing-normal triangles in R12 rough vs 12 in R12 film and 147 literal `[0, 0, 0]` black pixels on the top edge of the left shoulder).
- **Fix**: Split only `53` `> 65°` fold edges strictly inside the left/chest-side shoulder rim (`x > 9.55, -2.60 <= y <= -2.28`) on `rough_13k` (`6,949` verts, `13,000` tris). `r13a_seam_film.glb` is byte-identical to R12 film (`79a262c5`).
- **Result**: Dark seam pixels dropped from `147` (`min_luma = 0.00`) to `0` (`min_luma = 30.84`, matching R12 film's `31.27`), with crown, face, collar, waist sash, robe folds, footing, and body pitch 100% identical to untouched R12.
- **Metrics**: `13,000` tris (`30,951` room tris, `+4,049` headroom vs `35,000`), `0` BVH overlaps, `+0.080 mm` floor (`19` verts `<= 3 mm`), `+0.079 mm` wall (`14` verts `<= 3 mm`), `17.575 cm` crown top-10 cm wall clearance, `12.222 cm` wheel clearance. Chest pickup verified live (`pry_treasury_chest` -> `open: true`, `take_treasury_jewel` -> `taken: true`, `roomTris` `30,951 -> 28,891`).

## Alternative B — Head/Neck-Only Approach Visibility (`r13b_head`)
- **Adjustment**: Built directly on untouched R12 (uncombined with A). Only `neck01` and `head` were adjusted from R9's chin-tucked/east-turned pose (`neck01=(+3.0, -2.0, -2.0)`, `head=(+3.5, -3.0, -3.5)`) to `neck01=(-1.0, -2.0, +2.0)`, `head=(-1.5, -3.0, +3.0)` (`-9.0°` chin lift, `+10.5°` gentle yaw toward the west approach path, preserving the `-5.0°` slump roll). Spine, shoulders, collar, robe, legs, feet, body pitch (`[-19.48°, -5.16°, 19.48°]`), textures, and exposure are unchanged.
- **Exposure-neutral face visibility** (identical north-wall reference luma across all variants):
  - **Approach (`wall = 116.59`)**: `face/wall` improves from `0.676` (R12 rough) to `0.693` (R13B rough) and `0.719` (R13B film, above Installed's `0.712`); `p15 shadow/wall` lifts from `0.439` to `0.477` rough / `0.492` film (recovering 61%–85% of the shadow gap to Installed's `0.501`).
  - **Pass (`wall = 108.79`)**: `face/wall` improves from `0.975` (R12 rough) to `1.024` (R13B rough, matching Installed's `1.030`) and `1.043` (R13B film).
  - **Look-Back (`wall = 134.97`)**: `face/wall` stays natural at `0.690` rough / `0.689` film (above Installed's `0.672`).
- **Metrics**: `12,999` tris (`30,950` room tris, `+4,050` headroom vs `35,000`), `0` BVH overlaps, `+0.080 mm` floor (`19` verts `<= 3 mm`), `+0.079 mm` wall (`14` verts `<= 3 mm`), `10.999 cm` crown top-10 cm wall clearance (exceeds Installed's `10.095 cm`), `13.798 cm` wheel clearance. Chest pickup verified live (`pry_treasury_chest` -> `open: true`, `take_treasury_jewel` -> `taken: true`, `roomTris` `30,950 -> 28,890`).

## Recommendation
Both alternatives independently read better than untouched R12 at true walking size with zero regressions to posture, contacts, clearances, or chest interaction. Ready to combine `R13A + R13B` in the next step if approved.
