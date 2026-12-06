# R4 Cuff-Only Port & Tapered Sleeve-Hem Comparison Report

## Branches Retained (No Mount or Shading Mix-In; No Registry Promotion)
- Shared baseline: `origin/main` @ `b48adca2185160ea154422a134f8c76b31ca4f31`
- Option A (clean cuff-only port of R3 Commit 1): `agent/hands-r4-cuff-only` @ `52212cd3` — touches only `src/hands/loader.ts` (`+166 / -3`, 19,072 bytes).
- Option B (independent tapered & naturally creased sleeve-hem alternative, recommended winner): `agent/hands-r4-cuff-tapered-hem` @ `f823fc0a6ed834e3c22410e49d58980df4e24de1` — touches only `src/hands/loader.ts` (`+177 / -3`, 19,916 bytes).
- Retained prior R3 branches (untouched): `agent/hands-r3-cuff-and-thumb` (`6f34f810`), `agent/hands-r3-cuff-and-thumb-proofs` (`e798d695`), plus all earlier R1/R2/CP2b branches.
- Look targets referenced: `T-A` (`references/approved/Desert Tomb Expedition - DS T1 - 2720x1530.png`), `LOOK` (`references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`), `kit/04-LOOK.md`, and `kit/sheets/hands.md`.

## Full-World Player Comparison (Matched Stills + Silent 3 s Motion Clips)
All three builds (`current-main`, `cuff-only`, `tapered-hem`) were captured at identical cameras, poses, and ticks across:
1. `01_keyroom_exit_carry.png` — carrying torch out of the key room doorway
2. `02_burial_fire_raise.png` — raising torch above the burial chamber oil trough
3. `03_burial_fire_lower.png` — dipping torch toward the burial chamber oil trough
4. `04_gallery_turn.png` — turning through the gallery of kings
5. `05_reverse_left_wrist.png` and `06_reverse_right_wrist.png` — reverse close checks on both wrists
6. `07_procedural_fallback_both.png` — live Chromium procedural fallback (`createExplorerHands`, aborting `/assets/hands/*.glb`)
7. `r4_motion_<label>.mp4` — silent 3.0 s H.264 clip (48 frames @ 16 fps) spanning keyroom exit carry, burial raise/lower, and gallery turn.

### Quantitative Silhouette & Defect Summary

| View | `current-main` (`b48adca2`) | `cuff-only` (`52212cd3`) | `tapered-hem` (`f823fc0a`) |
| --- | --- | --- | --- |
| `01_keyroom_exit_carry` (L / R area%, `maxY`) | 6.11% (`-0.517`) / 8.62% (`-0.205`) — open loops & stumps both wrists | 6.15% (`-0.517`) / 9.71% (`-0.205`) — closed, 0 doorway occlusion | 6.15% (`-0.517`) / 9.31% (`-0.205`) — closed, slimmer R hem, 0 doorway occlusion |
| `02_burial_fire_raise` (L / R area%, `maxY`) | 8.45% (`-0.295`) / 7.74% (`-0.250`) — open loops & stumps | 8.45% (`-0.295`) / 8.36% (`-0.250`) — closed, clean | 8.45% (`-0.295`) / 8.32% (`-0.250`) — closed, clean |
| `03_burial_fire_lower` (L / R area%, `maxY`) | 3.84% (`-0.612`) / 9.03% (`-0.177`) — open loops & stumps | 9.01% (`-0.375`) / 10.76% (`-0.177`) — longer tube rises into lower-left tile edge | 5.31% (`-0.512`) / 9.80% (`-0.177`) — 41% less lower-left footprint than `cuff-only` |
| `04_gallery_turn` (L / R area%, `maxY`) | 6.60% (`-0.496`) / 8.85% (`-0.274`) — open loops & stumps | 6.60% (`-0.496`) / 8.85% (`-0.274`) — closed, 0 pillar occlusion | 6.70% (`-0.496`) / 8.90% (`-0.274`) — closed, natural creases, 0 pillar occlusion |
| `05` & `06` Reverse wrists | Open single-sided cuff loops + bare skin stumps both wrists | 0 open loops, 0 skin poke-through | 0 open loops, 0 skin poke-through (after +3 mm mid-forearm clearance in `f823fc0a`) |

## Specific Defect Checks Requested
- **Elongated tube:** Visible trade-off on `cuff-only` (`z = 0.145..0.376 m`) in `03_burial_fire_lower.png`, where the longer uniform-radius extension tips up into the lower-left corner (`9.01%` area, `maxY_ndc = -0.375`). `tapered-hem` (`z = 0.148..0.312 m`, 6.4 cm shorter with gathered creases and soft underside drape) cuts that burial-dip footprint by 41% (`5.31%`, `maxY_ndc = -0.512`).
- **Exposed inner cap:** Neither GLB cuff option exposes the interior lining cap (`explorer_cuff_lining_{left,right}`). Under the steep `-0.44 rad` burial dip (`03_burial_fire_lower.png`), `tapered-hem`'s outer proximal closure (`z = 0.312 m`) has `34` vertices entering the extreme bottom-left corner of the frustum (`maxY_ndc = -0.512`), visibly smaller and lower than `cuff-only`'s dome (`maxY_ndc = -0.375`).
- **Intersections:** An initial `tapered-hem` draft (`59339660`) showed a bare-skin poke-through sliver on both wrists at `z ≈ 0.266 m` in `05`/`06`; adding +3 mm mid-forearm radial clearance (`f823fc0a`) eliminated it completely on both wrists (`0` intersections confirmed in `05_reverse_left_wrist.png` and `06_reverse_right_wrist.png`).
- **Hidden stone / doorway silhouettes:** `0` doorway jamb, lintel, or gallery pillar occlusion on either option (`01_keyroom_exit_carry.png` and `04_gallery_turn.png` preserve identical `maxY_ndc` to `current-main`). In `03_burial_fire_lower.png`, `tapered-hem` preserves noticeably more of the lower-left burial stone tile seam than `cuff-only`.
- **Procedural fallback (`07_procedural_fallback_both.png`, both wrists):** Verified live in Chromium by aborting `/assets/hands/*.glb`. Neither cuff-only branch alters or regresses the procedural fallback (`8.24%` L / `8.95%` R identical to `current-main`). Note for follow-up: `main`'s existing procedural fallback in `src/hands/models.ts` itself exhibits an exposed flat circular cylinder end cap on the left wrist; left untouched here to keep R4 strictly scoped to the GLB cuff-only port.

## Recommendation
Prefer **`agent/hands-r4-cuff-tapered-hem` (`f823fc0a`)** over `agent/hands-r4-cuff-only` (`52212cd3`): both eliminate all open cuff loops, holes, bare stumps, and skin poke-through on both wrists with zero mount/shading mix-in and 23/23 passing `src/hands/` tests, while `tapered-hem` avoids the elongated-tube look and reduces lower-left burial-dip occlusion by 41%. Both branches are retained on `origin`.
