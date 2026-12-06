# final — Gallery Weathering Round 44B

- Timestamp: `09:51 PM MST` (deadline `10:25 PM MST`, 34 min early)
- Architecture branch: `agent/gallery-weathering-r20` (code/assets commit **`e5d904ab`**, merged with `origin/main` `131f1226` at `bf617e21`)
- Script-only recipe branch: `agent/blender-gallery-bay1` at **`7e9e2150`** (`pipeline/blender/gallery/recipes/`: `RECIPE.md` + `r41b..r44b` scripts; zero Blender/Python scripts on `agent/gallery-weathering-r20` or `main`)
- Joined lighting branch: `origin/agent/gallery-lighting-r20` at **`f2369fc7`** (disposable `/tmp/r44b-join`, deleted immediately after render)
- Exact config references (`config/showcase.json`):
  - `LOOK`: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png`
  - `S08`: `references/approved/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png`
- Rows status: unchanged (`parts/PARTS.json` 0 diff vs `origin/main`, rows stay `stand-in`).

## 1. Fixes & Isolations Delivered in Round 44B

1. **Thin white corner line near each first capital — ISOLATED BY CODE & SEALED (`e5d904ab`)**:
   - Same-camera 3-way isolation (`origin/main` `e149f3fd` -> 0 line; beam-only `70abc357` -> line appears; 44B `3f10d0c3` -> identical line) proved it came from `beam.glb` geometry, matching `/root/gallery_architecture_builder`'s independent measurement (`y ≈ 2.00–2.02 m` on `x = ±4.4`).
   - Code inspection of `beam.glb` found the exact cause: the bottom soffit's outermost vertices (`|x| = 1.2000`, `260` verts) were displaced upward to `y = +0.025..+0.035` instead of `y = 0.0000`, opening a 2.5–3.5 cm light-leak slit above `wall_side.glb`.
   - Fix (`e5d904ab`): clamped all `260` outer-rim bottom vertices (`|x| >= 1.19, y < 0.06`) to exact `y = 0.0000` (verified `y_min = 0.00000, y_max = 0.00000`), smoothly stepping `|x| = 1.08` (`y *= 0.25`). Before/after fixed-camera crops (`3f10d0c3` vs `e5d904ab`) confirm the white corner line is **100% gone** behind both first capitals.

2. **Architecture `manifest.json` byte-for-byte mismatch — REPAIRED (`e5d904ab`)**:
   - Identified all `23 / 67` mismatched entries in `public/assets/gallery/architecture/manifest.json` (including `beam.glb` declared `6,836` vs real `239,544` bytes).
   - Repaired `manifest.json` (`ea82aad14d3e...`) from real in-place byte sizes and SHA-256 hashes. `npx vitest run src/world/gallery/architecture/architecture.test.ts` now passes **12 / 12** (`matches its manifest byte for byte` PASS).

3. **Pillar `TEXCOORD_1` repair, `origin/main` yaw restoration & baked atlas local-variation check (`fb508948`, `3f10d0c3`)**:
   - Rebuilt `pillar.glb` (`1,372 verts`, `2,592 tris`, `71,652 bytes`, `47265d69a714...`) with all 4 attributes `['NORMAL', 'POSITION', 'TEXCOORD_0', 'TEXCOORD_1']`.
   - Verified `TEXCOORD_1` matches `origin/main:pillar.glb` with `0.0000` angular error: `-X` seam (`u1 = 0.0040 / 0.9960`), CW winding (`+Z -> 0.2520`, `+X -> 0.5000`, `-Z -> 0.7480`), vertical `v1 ∈ [0.0040, 0.9960]`.
   - Restored `public/assets/gallery/architecture/placement.json` to match `origin/main` 100% (`0` diff): `left 1..9` at `turnYDeg = 0`, `right 1..9` at `turnYDeg = 180`, so baked world-space torch spots stay aligned on both rows.
   - **Baked atlas local-variation check (`pack_0.png`, exact GPU UV formula `lighting.ts:249`, `flipY=false`)**:
     - `Painted gilded pillar, left 2` (`ch=0`, `turnYDeg=0`, crop `185x95`): atlas `min=76, max=168, mean=97.8, std=20.6`; 8-bin u-profile at mid-height `[165.5, 117.8, 103.5, 79.8, 80.8, 94.5, 105.4, 165.7]`. Our 44B `pillar.glb` samples `hall-facing raw=85.8 (lin 0.163) / wall-facing raw=140.9 (lin 1.343) / capital raw=92.1 (max 133.0)` vs `origin/main` `84.8 / 143.0 / 90.8`.
     - `Painted gilded pillar, right 2` (`ch=3`, `turnYDeg=180`, crop `185x95`): atlas `min=76, max=168, mean=98.0, std=20.7`; 8-bin u-profile `[163.8, 103.5, 94.8, 80.2, 81.2, 106.0, 122.4, 166.7]`. Our 44B `pillar.glb` samples `hall-facing raw=85.7 (lin 0.163) / wall-facing raw=145.7 (lin 1.773) / capital raw=91.1 (max 151.0)` vs `origin/main` `85.3 / 148.3 / 91.5`.
   - **Fixed-lit close render proof (`pillar_uv1_fixedlit_f66a0ba8_vs_e5d904ab.png`)**: proves by render (not inference) that missing `TEXCOORD_1` caused the dark/muddy front capitals and shafts in `f66a0ba8`; with `TEXCOORD_1` repaired and `origin/main` yaw restored, the broad overlapping flame-shaped painted petals (blue, red, gold, green) and gold shafts light cleanly from the baked atlas.

4. **Floor slabs, side sand skirts & carved shadowed beams**:
   - `floor.glb` (`46,452 verts`, `91,980 tris`, `2,411,228 bytes`, `TEXCOORD_1` verified) + `floor_*` maps: flatter broad slab faces (no uniform molded rolls), varied per-edge flush and locally broken/chipped joints, dark crevices with compact pale sand, crisp stone grain, restrained glints, no room brightening.
   - `sand.glb` (`40,992 verts`, `80,580 tris`, `2,124,420 bytes`, `TEXCOORD_1` verified) + isotropic `sand_*` maps: loose irregular sand skirts around plinths, parallel grooves eliminated.
   - `beam.glb` (`4,652 verts`, `8,708 tris`, `239,544 bytes`, `TEXCOORD_1` verified, outer rim sealed at `y = 0.0000`) + darkened `beam_*` maps: carved stone beams retreat into shadow like `LOOK` with no orange-red glow, no repeated panel outlines, and no blue edging.

5. **Threshold stone sill (`end_wall.glb`) — verified by code & same-exposure hall before/after**:
   - `end_wall.glb`: `38 verts, 20 tris, 2,824 bytes` (`+6 tris` over `origin/main`'s `14 tris`), `6e523129c1f6...`.
   - Verified world bounds: `X ∈ [-1.1000, +1.1000]`, `Y ∈ [-3.5450, -3.5000]`, `Z ∈ [-104.9980, -104.5020]`.
   - Clearances: **`2.00 mm`** to gallery floor (`z = -104.5000`), **`2.00 mm`** to burial floor (`z = -105.0000`), **`0` coincident top faces**, doorway opening (`y ∈ [-3.50, -0.90]`) and physics untouched.
   - Same-exposure hall before/after (`sill_before_vs_after_e5d904ab.png`, camera `[0, -2.50, -103.45] -> [0, -3.50, -104.80]`, `gallery.look` lighting/exposure locked): closes the bright crack line at `z = -105.0` across the unfloored strip. (Honest visual note: sill reads dark terracotta-red because it maps onto the bottom dado region of `end_wall_albedo.png`; future pass can give it a neutral limestone UV patch if desired.)

6. **Beam-only check wording correction (`3f10d0c3`)**:
   - Corrected `reports/gallery-floor/round44b-beam-check.md` per `/root` review: replaced `'100% unchanged'` with exact scene-input vs pixel-diff statement (`346,574` of `354,743` pixels with max RGB diff >= 8 in top 560 rows; `2,385` in lower half, cause not isolated).

## 2. Exact Safe Landing Subset & Placed-Triangle Audit

- **Live placed triangles on full 44B tree (`e5d904ab`)**: `295,631` placed tris across 70 placements (`floor` 91,980 + `sand` 80,580 + `pillar` 18×2,592=46,656 + `plinth` 15×3,072=46,080 + `beam` 2×8,708=17,416 + `torch` 16×584=9,344 + `plinth_broken` 1,947 + `cobweb` 960 + `ceiling_crack` 352 + `torch_holder` 290 + `end_wall` 20 + `wall_side` 4 + `ceiling` 2).
- **Remaining caveat for `main` landing**:
  - Full 44B exceeds `main`'s 200,000 placed-triangle live check due to high-poly `floor.glb` (91,980) and `sand.glb` (80,580).
  - `plinth.glb` (`3,072 tris`, from an earlier round) still lacks `TEXCOORD_1` (`['NORMAL', 'POSITION', 'TEXCOORD_0']`) and must remain **excluded** from any landing subset.
  - **Safe under-budget subset ready for `main` immediately** (all have verified `TEXCOORD_1`, `placement.json` 0 diff vs `origin/main`, zero corner line, manifest bytes verified):
    - `public/assets/gallery/architecture/pillar.glb` (`71,652` bytes, `47265d69a7142c1ac21093aca616bd1d8fed453a69a295895301f3fbe9e7f44c`) + `maps/pillar_{albedo,normal,orm}.png`
    - `public/assets/gallery/architecture/beam.glb` (`239,544` bytes, `7484d4c7c7c69efffef7ed3155a9425e4985a749f803511c24d7bb29546d6d19`) + `maps/beam_{albedo,normal,orm}.png`
    - `public/assets/gallery/architecture/end_wall.glb` (`2,824` bytes, `6e523129c1f69ae77371eba7c68917efa25d4dcde14f5c38bedd54a013530077`)
    - Updated entries in `public/assets/gallery/architecture/manifest.json` (`14,964` bytes, `ea82aad14d3ed406a3417b6b68408f937c7bfbde743bcce4450a4a6d90f99f98`).
  - **Untouched invariants verified (`git diff origin/main` = EMPTY)**: `parts/PARTS.json`, `src/world/gallery/kings/surface.ts`, `public/assets/gallery/architecture/placement.json`, `ceiling.glb`, `wall_side.glb`.

## 3. Build, Test & Render Verification (`e5d904ab`)

- `npm run typecheck`: **PASS**
- `npx vitest run src/world/gallery/architecture/architecture.test.ts`: **PASS (12/12, including `matches its manifest byte for byte`)**
- `npx vitest run src/world/gallery/kings/surface.test.ts src/world/gallery/lighting.test.ts src/world/gallery/gallery.test.ts`: **PASS (19/19)**
- `npm run build`: **PASS** (`61.5 s`, code `9db137385f38`)
- `npm run dist-check`: **PASS** (`381` files, `383,423,471` bytes, `0` forbidden strings, `0` disallowed hosts)
- `npx vitest run tools/still-fresh.test.mjs` (solo): **PASS** (`298.6 s`, pixel-for-pixel match)

## 4. Final Stills & Unmarked Proof Copies (`out/work/gallery_weathering_r44b/attach/`)

- Final **OWN** (`e5d904ab`, `gallery.look`, 2720×1530 `--tier film`, 16 samples, `212.84 s`):
  - `gallery_look_r44b_final_own_e5d904ab.png`
  - file sha256: `08fac80c7ab6d52a521a106434dcdeeafe04c0c39e4ec513d92d3777fefcd616`
  - pixels sha256: `f8af7a0c0342842bc313e01142da977ca5c96c5f639e8bc604925ca33e7b7187`
- Final **JOIN** (`e5d904ab` + `origin/agent/gallery-lighting-r20` `f2369fc7`, `gallery.look`, 2720×1530 `--tier film`, 16 samples, `269.52 s`):
  - `gallery_look_r44b_final_join_e5d904ab_f2369fc7.png`
  - file sha256: `9de5278697fb5cd93be5a07e392e4b93d8ab5877f19bf17dcfe2b42d8e2399fc`
  - pixels sha256: `56b6b57e84f23779792d5ace0e972f5cbdf4da09d96b9ea5e577a2753692753e`
- Side-by-side **LOOK vs Final JOIN** (5440×1530 unmarked):
  - `look_vs_r44b_final_join_e5d904ab_f2369fc7.png`
  - file sha256: `70249022fa2067870b2a8e5af0aa6303b17cc33bc0da91f7f6d790e9ec81c585`
- Native-scale **3-slab floor crop vs LOOK** (`x=560..2160, y=1080..1530`, 3200×450 unmarked):
  - `floor_3slab_native_look_vs_r44b_join_e5d904ab.png`
  - file sha256: `62b384cf10f950c09bdb464560a34b7847afc8ea1a4bae8838f7b84f9c367064`
- Fixed-lit **pillar `TEXCOORD_1` + sealed corner line before/after** (`f66a0ba8` vs `e5d904ab`, 2000×1240 unmarked):
  - `pillar_uv1_fixedlit_f66a0ba8_vs_e5d904ab.png`
  - file sha256: `58eedff1c3d00848758341241102f9988adcb55ec1e2f8468865dcdb11eb392d`
- Same-exposure hall **threshold sill before/after** (`origin/main end_wall.glb` vs `e5d904ab`, 2720×765 unmarked):
  - `sill_before_vs_after_e5d904ab.png`
  - file sha256: `bba0e7d4c22562dfa92b487f1f64c98a6f75c33faa710cb206df49496110c5a4`
