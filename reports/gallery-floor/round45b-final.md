# Round 45B Final Report — Gallery Weathering & Portable Architecture Fixes

- **Timestamp**: 2026-12-05 11:00 PM MST (finished 52 minutes ahead of 11:52 PM MST 120-minute limit)
- **Integrated branch**: `agent/gallery-weathering-r20` (merged with `origin/main` `5fa7c86c`; latest asset commit `f1c27634`, film commit `7fb65a62`)
- **Script-only recipe branch**: `agent/blender-gallery-bay1` @ `cccf3e4fa3385ab48bc06a33fdbfb9b6ea0dfc32` (`pipeline/blender/gallery/recipes/r45b_build.py` + `RECIPE.md`; zero `bpy` on `main` or `agent/gallery-weathering-r20`)

## Summary of Deliverables

1. **Round 44B Preservation**: All six Round 44B original renders (`e5d904ab` + `f2369fc7`) preserved on immutable proof-only orphan branch `agent/gallery-weathering-r44b-proofs` @ `ea641645f5f3c5e4751fdf01de2c102ce706da06` with `MANIFEST.txt`.
2. **Portable Beam-Only Candidate**: `agent/gallery-r45b-beam` @ `a43b791b6b5a72c2d0ea58a228ab2d5725692ba6` (5 files on `dedc068e`: `beam.glb`, `beam_{albedo,normal,orm}.png`, `manifest.json`). Red coffered soffit removed, both white corner lines sealed; same-camera/light/capital before/after (`254,705` / `257,237` changed px >= 8 in top 560 rows) and unmarked native left/right corner closes verified; `architecture.test.ts` 12/12 PASS.
3. **Portable Pillar-Only Candidate**: `agent/gallery-r45b-pillar` @ `dc932513fa3694d8e8f727434b3d236d51ad5425` (5 files on `dedc068e`: `pillar.glb` with `TEXCOORD_1`, `pillar_{albedo,normal,orm}.png`, `manifest.json`; `placement.json` untouched = fixed main yaw `0`/`180`; no terracotta sill). Symmetric lighting verified; `architecture.test.ts` 12/12 PASS.
4. **Portable Natural Light Limestone Sill Candidate**: `agent/gallery-r45b-sill` @ `4a662be0f95b8796dcf41291a4de0c26c800067e` (4 files on `dedc068e`: `end_wall.glb` 20 tris / 38 verts / 2,824 B, `end_wall_albedo.png`, `end_wall_orm.png`, `manifest.json`). Visual QA caught that initial `37ffe824` UV0 sampled the top gold-leaf trim (`metalness=1.0` in `end_wall_orm.png`), which rendered black under overhead tomb lighting. Fixed in `4a662be0` by painting matte weathered light limestone (mean RGB `[183.2, 151.6, 106.2]`, ORM `[243.5, 221.2, 0.0]`) inside the completely unused doorway cutout (`u ∈ [0.395, 0.605], v ∈ [0.660, 0.995]`), leaving every pixel of all 14 original painted wall triangles bit-for-bit unchanged. Clearances preserved: `X [-1.10, +1.10]`, `Y [-3.545, -3.500]`, `Z [-104.998, -104.502]` (`2.00 mm` both ends, `0` coincident top faces). Same-exposure doorway close-up before/after verified visually: open white floor seam sealed cleanly with natural light limestone (`22,894` changed px >= 8, `max_diff 159`, mean RGB `[131.9, 49.8, 7.3]` -> `[149.4, 55.9, 4.2]`).
5. **Under-200k Live Floor/Sand Reduction**: `agent/gallery-weathering-r20` reduced total placed gallery triangles from `295,631` (44B) to **`177,961`** (`-117,670` tris / `-39.8%` vs 44B; **`22,039` below the `200,000` limit**), without changing film geometry or removing rooms, kings, interactions, or reference detail.
   - Root-caused and fixed bright-column bands by correcting the 90°-rotated `floor.glb` `TEXCOORD_1` (now aligned with `Z` length `U` and `X` width `V`).
   - Built irregular, softly chipped sandstone paving (`floor.glb`: `60,200` tris, `2048×1024` maps) and raised loose side drifts (`sand.glb`: `40,320` tris, `1024×1024` maps) against `LOOK`, `kit/04-LOOK.md`, and `kit/sheets/gallery.md`.
   - Restored `plinth.glb` from `origin/main` (`30` tris × `15` = `450` placed tris, WITH `TEXCOORD_1`); missing-UV1 plinth stays off main.
   - All 13 gallery architecture GLBs verified `TEXCOORD_1 = True`.

## Placed Triangle & UV1 Comparison (`origin/main` vs 44B vs 45B)

| Asset | Inst | `origin/main` tris | `main` UV1 | 44B (`e5d904ab`) tris | 44B UV1 | 45B (`f1c27634`) tris | 45B bytes | 45B UV1 | 45B placed tris |
|---|---:|---:|:---:|---:|:---:|---:|---:|:---:|---:|
| `pillar` | 18 | 3,040 | True | 2,592 | True | 2,592 | 71,652 | True | 46,656 |
| `plinth` | 15 | 30 | True | 3,072 | False | 30 | 3,244 | True | 450 |
| `plinth_broken` | 1 | 2,020 | True | 1,947 | True | 1,947 | 110,936 | True | 1,947 |
| `torch` | 16 | 584 | True | 584 | True | 584 | 24,988 | True | 9,344 |
| `wall_side` | 2 | 2 | True | 2 | True | 2 | 1,240 | True | 4 |
| `floor` | 1 | 2 | True | 91,980 | True | 60,200 | 1,583,948 | True | 60,200 |
| `ceiling` | 1 | 2 | True | 2 | True | 2 | 1,232 | True | 2 |
| `ceiling_crack` | 1 | 28 | True | 352 | True | 352 | 12,676 | True | 352 |
| `beam` | 2 | 8,708 | True | 8,708 | True | 8,708 | 239,544 | True | 17,416 |
| `end_wall` | 1 | 14 | True | 20 | True | 20 | 2,824 | True | 20 |
| `torch_holder` | 1 | 290 | True | 290 | True | 290 | 16,496 | True | 290 |
| `sand` | 1 | 1,722 | True | 80,580 | True | 40,320 | 1,063,700 | True | 40,320 |
| `cobweb` | 10 | 96 | True | 96 | True | 96 | 4,276 | True | 960 |
| **TOTAL** | **70** | **86,972** | **13/13** | **295,631** | **12/13** | **177,961** | — | **13/13** | **177,961** |

- **Delta vs 44B**: `-117,670` placed triangles (`-39.8%`)
- **Headroom under `200,000` limit**: `22,039` placed triangles

## Immutable Proof-Only Orphan Branches (All Pushed to `origin`)

### 1. `agent/gallery-weathering-r44b-proofs` @ `ea641645f5f3c5e4751fdf01de2c102ce706da06`
- `proofs/round44b/gallery_look_r44b_final_own_e5d904ab.png` (`4,463,451` B, `sha256 08fac80c7ab6d52a521a106434dcdeeafe04c0c39e4ec513d92d3777fefcd616`)
- `proofs/round44b/gallery_look_r44b_final_join_e5d904ab_f2369fc7.png` (`4,880,771` B, `sha256 9de5278697fb5cd93be5a07e392e4b93d8ab5877f19bf17dcfe2b42d8e2399fc`)
- `proofs/round44b/look_vs_r44b_final_join_e5d904ab_f2369fc7.png` (`11,765,342` B, `sha256 70249022fa2067870b2a8e5af0aa6303b17cc33bc0da91f7f6d790e9ec81c585`)
- `proofs/round44b/floor_3slab_native_look_vs_r44b_join_e5d904ab.png` (`1,923,353` B, `sha256 62b384cf10f950c09bdb464560a34b7847afc8ea1a4bae8838f7b84f9c367064`)
- `proofs/round44b/pillar_uv1_fixedlit_f66a0ba8_vs_e5d904ab.png` (`2,262,322` B, `sha256 58eedff1c3d00848758341241102f9988adcb55ec1e2f8468865dcdb11eb392d`)
- `proofs/round44b/sill_before_vs_after_e5d904ab.png` (`982,326` B, `sha256 bba0e7d4c22562dfa92b487f1f64c98a6f75c33faa710cb206df49496110c5a4`)
- `proofs/round44b/MANIFEST.txt`

### 2. `agent/gallery-weathering-r45b-proofs-part1` @ `064d6e92e265da3b7b3263c6d40d38e81ffdb778`
- `proofs/round45b-part1/main_baseline_dedc068e.png` (`5,447,757` B, `sha256 e28ae39e0d1cb07e920b32c87c34d06a9206c0dff55f4dded77d45bfa7fdd756`)
- `proofs/round45b-part1/beam_after_a43b791b.png` (`5,401,663` B, `sha256 619fc09df9eb55f2868b3956e1a65b244c30cc3fd3a94147c21aa258199f22a3`)
- `proofs/round45b-part1/beam_full_pair_dedc068e_vs_a43b791b.png` (`1,992,112` B, `sha256 3f870ba83992fd18dd01bc87122c3df5a62bada32c0ba73ade9b49cd49a56e7f`)
- `proofs/round45b-part1/beam_corner_left_dedc068e_vs_a43b791b.png` (`428,165` B, `sha256 88e5ed00373d5528a1cf88cca92d0bc34c97e932460d14eec829894f46e9f86b`)
- `proofs/round45b-part1/beam_corner_right_dedc068e_vs_a43b791b.png` (`426,578` B, `sha256 19b03e956c335d067fac9f7e8990b1874287dde160906d0294f192b8d28e8b09`)
- `proofs/round45b-part1/pillar_after_dc932513.png` (`5,135,837` B, `sha256 a7d07ab60f1bc1147afb541b8912fe2cc6ac2ebc18e116d06e897bb6e2383c16`)
- `proofs/round45b-part1/pillar_full_pair_dedc068e_vs_dc932513.png` (`2,712,437` B, `sha256 c4d49372f71a9c3a467d5a4b2b1ac49165a5691f64002ce246434f142d059640`)
- `proofs/round45b-part1/MANIFEST.txt`

### 3. `agent/gallery-weathering-r45b-proofs-part2` @ `df914fb24d9a7509d2f07dfdf7b711898ec15807`
- `proofs/round45b-part2/r45b_own_full_7fb65a62.png` (`4,566,966` B, `sha256 e823a51ceab7e6da412ab49053bb9c5dc1dffd71fc2495ceb0be665e855868fd`)
- `proofs/round45b-part2/r45b_floor_crop_7fb65a62.png` (`934,122` B, `sha256 3c0ea227c2d5a4daa7edfe594d51b661c9a25957b85ec5cdc86d5c4af0841c5d`)
- `proofs/round45b-part2/r45b_look_vs_own_7fb65a62.png` (`3,110,497` B, `sha256 08254abfa0fe7986d46ec8b20097c378612a41064bdd8a548aa8e3c1edc331da`)
- `proofs/round45b-part2/r45b_main_vs_own_7fb65a62.png` (`2,813,847` B, `sha256 a65d91a545860277466c6e6e1f862282e043ea6a895490a26ae4772c93d99b79`)
- `proofs/round45b-part2/MANIFEST.txt`

### 4. `agent/gallery-weathering-r45b-proofs-sill` @ `a9463c9e9171c87e993936650b70fbf5398459ee`
- `proofs/r45b-sill/sill_before_main_close.png` (`808,640` B, `sha256 d23592fde251651ce4a6a0b248d6346cfc888ee66752690aa107d0f278329641`)
- `proofs/r45b-sill/sill_after_4a662be0_close.png` (`801,739` B, `sha256 0b00654e5f9a147478877be20e616730606be04d1571fc7b7917801827e98d98`)
- `proofs/r45b-sill/sill_before_after_main_vs_4a662be0.png` (`794,167` B, `sha256 4c80c0806d2203792681cac51a67e4cffb5af236d3ba911d0075cf8655d358c1`)
- `proofs/r45b-sill/MANIFEST.txt`

## Verification Gates on `agent/gallery-weathering-r20` (`f1c27634`)

- `node tools/gallery-architecture-inventory.mjs`: **PASS** (`177,961` placed triangles; limit `200,000`; `70` placements)
- `npm run typecheck`: **PASS** (`tsc --noEmit`)
- `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs`: **PASS** (`9` test files, `52/52` tests)
- `npm run build`: **PASS** (`built dist/ in 35.1 s`, `code c7160fa48b68`)
- `npm run dist-check`: **PASS** (`381` files, `388,224,063` B, `0` forbidden strings, `0` disallowed hosts, valid `THIRD-PARTY-NOTICES.txt`)
- `npx vitest run tools/still-fresh.test.mjs` (solo): **PASS** (`1/1`, `249.37 s`, pixel-for-pixel match)

## Disk, Render & Push Cost Telemetry

- Steady-state free disk on `/`: **`2.3 GB`** (`25G` total, `23G` used, `91%`)
- Peak in-place render + Vite build: `2.2–2.3 GB` free (`~0.1–0.4 GB` working delta)
- Peak disposable worktree (without `node_modules`) + commit/push: `~1.1–1.4 GB` free (`~1.3–1.6 GB` peak cost when combined with `dist/` build)
- Concurrency: never exceeded 1–2 renders on this machine; zero paid calls, zero sound calls, zero force-pushes, zero pushes to `main`.
