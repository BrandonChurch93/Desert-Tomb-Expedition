# Round 49B Final Report — Gallery Plinth Grounding, Chipped Edges, Accumulated Sand & Integration Check

Completed: 2026-12-06 01:57 AM MST (within 03:10 AM MST hard limit)
Approved LOOK reference: `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` (verified `OK` against `references/approved/MANIFEST.sha256`).

## Branches and Commits (All Prior R45B–R48B Branches Preserved Intact)

- **Candidate branch**: `agent/gallery-r49b-plinth-ground` (branched from `d9f40842` on `origin/main` `612aad35`):
  - `016fa8c5` — R49B baseline: ported confirmed final R48B floor/sand art & loader from `e9f8d714` onto on-main `d9f40842`, replacing the undefined reversed GLSL `smoothstep(0.08, 0.015, ...)` with the defined equivalent `1.0 - smoothstep(0.015, 0.08, ...)`.
  - `ffc9c2cf` — **Treatment A (Material/UV ONLY — zero geometry changes)**: procedural chipped-limestone plinth maps (`plinth_albedo/normal/orm.png`) + soft two-scale contact AO (`plinthContactKeep: 0.46`) in `src/world/gallery/polish.ts`.
  - `3da857f9` — **Treatment B Step 1 (Material/UV ONLY — zero geometry changes)**: restores and enhances the `016fa8c5` carved-limestone plinth maps (`plinth_albedo/normal/orm.png`), preserving 100% of the masonry striations/pitting while layering 3D-rasterized chipped-stone arris wear and warm lower sand-dust lap onto the lower 17–20 cm of vertical plinth faces (fixing Treatment A's overly-smooth face regression and lower corner blotch).
  - `f57fa66f` — **Treatment B Step 2 (Geometry ONLY — zero material/UV/shader changes)**: in-place sculpted asymmetric wind-banked 3D sand collars around all 16 plinth footprints in `sand.glb` (exact `29,568` film tris) and `sand_rough.glb` (exact `4,512` rough tris), preserving the central sand cone, bright-interior UV1, smooth area-weighted vertex normals, and exact triangle budgets (`147,590 / 200,000` film tris; `8,608` rough tris).
- **Proof branch (orphan, 51 files + `MANIFEST.txt`)**: `agent/gallery-r49b-proofs` @ `efb653b0` (incremental Heartbeat #2 commit `1bfffe1a` preserved in history).
- **Blender/Python recipe branch (no recipe scripts on `main` or asset branches)**: `agent/blender-gallery-r49b` @ `7dd899c3` (branched from `agent/blender-gallery-r48b` @ `ac033f6a`, archiving `pipeline/blender/gallery/recipes/r49b_plinth_ground.py`).

## 3-Way Source Comparison (`d9f40842` vs `e9f8d714` vs R49B Candidate `f57fa66f`)

As flagged in the 01:16 AM MST integration check, `d9f40842` (main-based) differed from `e9f8d714` (R48B final floor art) by 51 lines in `loader.ts`, 6 map PNGs, `sand.glb` (+8 B), and `sand_rough.glb` (same 126,856 B size, different SHA-256). R49B baseline `016fa8c5` ported all confirmed R48B art from `e9f8d714` onto `d9f40842` while retaining `d9f40842`'s on-main `lighting.ts` and `mirrorRetake.test.ts`, and `f57fa66f` layers R49B Treatment B cleanly on top:

| File | `d9f40842` (R48B-integ-main) | `e9f8d714` (R48B-floor-art) | `016fa8c5` (R49B-base) | `f57fa66f` (R49B-treatB) |
| --- | --- | --- | --- | --- |
| `src/world/gallery/architecture/loader.ts` | 31,299 B (`f8d211e9dc1c`) | 31,866 B (`7dba2005cd6c`) | 31,880 B (`522132210dc7`) | 31,880 B (`522132210dc7`) |
| `src/world/gallery/polish.ts` | 60,120 B (`e663282e98dd`) | 60,120 B (`e663282e98dd`) | 60,120 B (`e663282e98dd`) | 60,496 B (`a9a8901bf600`) |
| `public/assets/gallery/architecture/floor.glb` | 866,000 B (`83fd9bd6cdeb`) | 866,000 B (`83fd9bd6cdeb`) | 866,000 B (`83fd9bd6cdeb`) | 866,000 B (`83fd9bd6cdeb`) |
| `public/assets/gallery/architecture/floor_rough.glb` | 111,564 B (`c392ca9fe57d`) | 111,564 B (`c392ca9fe57d`) | 111,564 B (`c392ca9fe57d`) | 111,564 B (`c392ca9fe57d`) |
| `public/assets/gallery/architecture/sand.glb` | 791,036 B (`ab8006a94ce2`) | 791,044 B (`d0e5d60e40a6`) | 791,044 B (`d0e5d60e40a6`) | 791,176 B (`3141e413dbc6`) |
| `public/assets/gallery/architecture/sand_rough.glb` | 126,856 B (`79de32448077`) | 126,856 B (`5fe1023ca786`) | 126,856 B (`5fe1023ca786`) | 126,988 B (`b26f20614e8f`) |
| `public/assets/gallery/architecture/plinth.glb` | 3,244 B (`e5216a037bfc`) | 3,244 B (`e5216a037bfc`) | 3,244 B (`e5216a037bfc`) | 3,244 B (`e5216a037bfc`) |
| `maps/floor_albedo.png` | 2,325,951 B (`a1a52c16baee`) | 2,571,348 B (`08c6766e996d`) | 2,571,348 B (`08c6766e996d`) | 2,571,348 B (`08c6766e996d`) |
| `maps/floor_normal.png` | 3,017,492 B (`7b49c180c2a2`) | 3,563,764 B (`8c9beb7a7a19`) | 3,563,764 B (`8c9beb7a7a19`) | 3,563,764 B (`8c9beb7a7a19`) |
| `maps/floor_orm.png` | 1,784,320 B (`9d448be17cab`) | 817,052 B (`f7d67717a923`) | 817,052 B (`f7d67717a923`) | 817,052 B (`f7d67717a923`) |
| `maps/sand_albedo.png` | 1,111,263 B (`14435917d3f1`) | 1,105,008 B (`57ed0a3b5960`) | 1,105,008 B (`57ed0a3b5960`) | 1,105,008 B (`57ed0a3b5960`) |
| `maps/sand_normal.png` | 1,696,430 B (`d248d75760e4`) | 194,898 B (`c5eed0802857`) | 194,898 B (`c5eed0802857`) | 194,898 B (`c5eed0802857`) |
| `maps/sand_orm.png` | 1,021,487 B (`c03063fe2094`) | 369,467 B (`ac700925cc43`) | 369,467 B (`ac700925cc43`) | 369,467 B (`ac700925cc43`) |
| `maps/plinth_albedo.png` | 494,503 B (`9d68327260c9`) | 494,503 B (`9d68327260c9`) | 494,503 B (`9d68327260c9`) | 506,713 B (`acede4835dbc`) |
| `maps/plinth_normal.png` | 797,676 B (`cb2bac1e5da0`) | 797,676 B (`cb2bac1e5da0`) | 797,676 B (`cb2bac1e5da0`) | 780,218 B (`baf83c8da060`) |
| `maps/plinth_orm.png` | 533,620 B (`1185a31832cb`) | 533,620 B (`1185a31832cb`) | 533,620 B (`1185a31832cb`) | 521,771 B (`bd58903f56ca`) |
| `manifest.json` | 15,343 B (`8211ba437733`) | 15,340 B (`03d302ce0111`) | 15,340 B (`03d302ce0111`) | 15,340 B (`a99748db139c`) |

## Independent 1-Pixel `still-fresh` & GLSL `smoothstep` Reproduction

- **Camera**: `gallery.look` (`p=[0, -2.014, -71.277]`, `lookAt=[0, -0.918, -81.217]`, `vfov=61.84 deg`, `128x72`, `tier: 'film'`, `time=120`, `samples=16`).
- **Sample location & 3D ray**: pixel `(x=91, y=21)` (`ndcX=+0.42969, ndcY=+0.40278`), world ray `[+0.4064, +0.3103, -0.8594]` passing near `Wall torch on pillar, right 2` in the upper-right wall/pillar/beam region (`y > 0`, more than 3.7 m above floor/sand/plinth).
- **Pixel values & hashes**:
  - `fresh`: RGBA `[33, 10, 3, 255]`, `freshSha=11132123fa5bd731eb4d9c8bcbe510421fd871fd9b92acab3dba944f2e35cd8d`
  - `reused` (after `gallery.look.clay`): RGBA `[34, 10, 3, 255]`, `delta=[+1, 0, 0, 0]`, `reusedSha=f1710aed4254795ba4e5618761c6ca0cdd1a6a60c3c8ae39ef10ebe53b28dbef`
- **GLSL `smoothstep` test**: Comparing reversed `smoothstep(0.08, 0.015, length(fwidth(vSandWorldXZ)))` (build `cf7c7be162f7`) against the defined equivalent `1.0 - smoothstep(0.015, 0.08, length(fwidth(vSandWorldXZ)))` (build `3438757b70aa`) produced bit-for-bit identical `freshSha` and did **not** eliminate the 1-pixel `clay`-first difference. The defined `1.0 - smoothstep(0.015, 0.08, ...)` is kept in `016fa8c5`..`f57fa66f` for GLSL spec compliance, and no unsupported cause is claimed.
- **Repeat-order behavior**: Running `gallery.look.clay` before `gallery.look` reproduces `diffCount=1` (persisting on subsequent `gallery.look` repeats); running `gallery.look` first before `gallery.look.clay` produces `diffCount=0` across all subsequent transitions.

## Honest Visual Comparison: What Is Better and What Is Worse

### Treatment A (`ffc9c2cf` — Material/UV ONLY, zero geometry changes)
- **Better**: Soft two-scale contact AO (`plinthContactKeep: 0.46`) adds heavier warm-umber grounding beneath the plinth bases without black outlines (`nearBlack(<12)` on `plinth_left_1` 0.15%, `plinth_right_1` 0.47%, unchanged from `base`) or uniform stippled noise (`hfLap` 3.66 vs 3.65). Improved R48B aisle flagstone joints remain 100% intact.
- **Worse**: Generating `plinth_albedo`/`plinth_normal` procedurally from scratch stripped away the carved-limestone striations and pitting from `016fa8c5`, leaving overly smooth, putty-like plinth side faces and a small dark blotch at the lower UV island corner; and without sand geometry change, the plinth base still meets the sand along a straight ruler edge.

### Treatment B (`3da857f9` Material/UV + `f57fa66f` Geometry — Recommended R49B Candidate)
- **Better**:
  - Restores 100% of the `016fa8c5` carved-limestone masonry grain on plinth faces while adding subtle pale chipped-limestone arris wear and warm lower sand-dust lap — eliminating both the putty-like smoothness and the lower-corner blotch seen in Treatment A.
  - Sculpted asymmetric wind-banked 3D sand collars in `sand.glb` and `sand_rough.glb` physically rise `+0.06..+0.16 m` up against the lower plinth faces and front corners (strongest on nearest Left/Right Plinths 1–2, gentler on `plinth_broken` so rubble stays crisp), breaking the straight box-on-plane intersection line during both stills and the 3.0s eye-height silent traverse.
  - Preserves exact triangle budgets (`147,590 / 200,000` film tris; `8,608` rough tris), central sand cone, bright-interior UV1, improved R48B aisle flagstone joints, and zero black outlines or uniform stippling (`nearBlack(<12)` drops slightly vs `base` on all views: `look` 6.73% vs 6.86%, `plinth_left_1` 0.14% vs 0.15%, `plinth_right_1` 0.46% vs 0.48%; `hfLap` 3.66 vs 3.65 / 4.40 vs 4.39).
- **Worse / remaining gaps vs approved `LOOK`**:
  - Because `plinth.glb` has only 30 triangles (48 vertices), chipped stone edges are expressed through albedo/normal/ORM rather than physical geometric corner-spall cutouts in the silhouette; approved `LOOK` has slightly cooler, greyer weathered ashlar limestone and physically chipped corner silhouettes on the nearest plinths.
  - The `+0.10..+0.16 m` wind-banked sand collars bury roughly 15–20% of the plinth base height on `L1`/`R1`, which feels natural for accumulated tomb sand but slightly reduces the visible vertical face height of the nearest plinths compared to `base`.
  - Pre-existing dark baked-lightmap shadow patches on the inner sand edge near `L2`/`R2` (from `layer_01.png`) remain untouched because global lighting was not edited.

## Guard & Test Verification (`f57fa66f`)

- `node tools/gallery-architecture-inventory.mjs`: `147,590` placed film tris (limit `200,000`), 70 placements; `sand_rough.glb` exact `4,512` tris (`8,608` total rough tris).
- `npm run typecheck`: PASS.
- `npx vitest run src/world/gallery/ tools/gallery-output-manifest.test.mjs`: `10/10` files, `55/55` tests PASS (including `polish.test.ts`, `lighting.test.ts`, `mirrorRetake.test.ts`, `gallery.test.ts`, `architecture.test.ts`).
- `npx vitest run src/walk/*.test.ts`: `5/5` files, `92/92` tests PASS (walk collision & door-seal gates intact).
- `npm run build` (`c91e126c43c8`) & `npm run dist-check`: PASS (380 files, 0 forbidden strings, 0 disallowed hosts).
- Guard stills visually inspected and archived on `agent/gallery-r49b-proofs`:
  - `guards/r49b_treatB_rough_look.png` — 1,440,320 B — `44a1ed9dd2c3aaae7e34d73178fe700fabd9f1c08099b60f16325f4814c51c27` (rough tier boundary + `sand_rough.glb` collars clean).
  - `guards/r49b_treatB_end_wall_sill.png` — 721,095 B — `4911b5e7c0ee3810a59aeb996062327102cf955dfb63505e614a01c7bcbbc304` (end-wall doorway sill intact).
  - `guards/r49b_treatB_keyroom_test.png` — 1,133,940 B — `fc09e78e4f482f489307838be8956e6d8390c13f118ff0b2dd063df282888cac` (neighboring room 1 intact).
  - `guards/r49b_treatB_burial_test.png` — 509,456 B — `d4d9bf37518a842f2c78a149f9e9797b5750e2aa40844b3f3f3c1b32f43c0fbd` (neighboring room 2 intact).

## Key Proof Artifacts (`agent/gallery-r49b-proofs` @ `efb653b0`)

- `comparisons/r49b_base_vs_treatB_traverse.mp4` — 1,853,973 B — `a1c56e2b3e40be51377092c0cab60900215639829ee5328f84af9a336afa3d59` (unmarked 3.0s eye-height silent traverse, `base` left | `treatB` right)
- `comparisons/r49b_cmp_LOOK_vs_treatB_look.png` — 2,773,183 B — `7cc7f02e23c342c9fafd984d347f64548b4eda0ca2e32add7464b752dd6680e0`
- `comparisons/r49b_cmp_base_vs_treatB_look.png` — 1,965,248 B — `ed0f854068ae7cd44eeca78ea2c1f1608f4bbf17d735e2bbd5f5c9147a185617`
- `comparisons/r49b_cmp_base_vs_treatB_plinth_left_1.png` — 1,953,827 B — `0533a1ce06713a227832d95662144b280dd3fabd647053471d8260f96e4d52b7`
- `comparisons/r49b_cmp_base_vs_treatB_plinth_right_1.png` — 1,923,392 B — `03f5f712bc422ad8c1da7f4fb16b99063de546b7be5eaf668c293a5135ed6431`
- `comparisons/r49b_cmp_base_vs_treatB_plinth_right_2.png` — 1,962,309 B — `446f26acfa58132d92cd7fec8325524ea40640f24289eb564d53ce5049787d3d`
- `comparisons/r49b_cmp_base_vs_treatB_traverse_mid.png` — 1,906,840 B — `8ce4def325b732ae66e3e9cc63d7549033d69c1a91a6d2cecbb511d938a001eb`
- `comparisons/r49b_cmp_3way_plinth_right_1.png` — 2,356,032 B — `784df2552fd192188707b922428b3db833408f4a39e31d4fa91376bf89b57687`
- `treatB/r49b_treatB_traverse.mp4` — 1,753,862 B — `c27beec195df44e8269eb2d122656304f95b32205b608e96dc3888a2a8d9965b`
