# Treasury Fallen Figure — Round 4 Report

## Branches & Commits (R1–R3 Preserved Untouched)
- **Clean current-main integration branch (no `bpy` files, no licence lines)**: `agent/treasury-figure-r4-install` @ `aa66fd91` (branched from `7d39eb28`, merged cleanly with latest `origin/main` `f67fbcf8`)
  - Files: `public/assets/pillars_treasury/treasury_fallen_figure.glb` (`1,136,996` bytes, sha256 `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11`), `src/world/treasury/fallenFigureAsset.ts`, `src/world/treasury/fallenFigureAsset.test.ts`, `src/world/treasury/index.ts`, `src/world/pillarsTreasury/blenderAssets.test.ts`, `tools/treasury-exhibit-check.mjs`.
- **Art source branch (separate from install)**: `agent/treasury-figure-r4-art` @ `84b2eea9` (branched from `agent/treasury-figure-r3` `d9aa1cb2`)
  - Files: `pipeline/blender/treasury/build_treasury_figure_r4.py`, `public/assets/pillars_treasury/treasury_fallen_figure.glb`.
- **Proofs branch**: `agent/treasury-figure-r4-proofs` (branched from `7d39eb28`, holds unmarked plates, telemetry, collision audit, and this report).
- **Preserved R1–R3 branches**: `agent/treasury-figure-clay` (`142784be`), `agent/treasury-figure-loader-trial` (`d6452e0e`), `agent/treasury-figure-clay-proofs` (`29c7f305`), `agent/treasury-figure-r2` (`dc3b3eae`), `agent/treasury-figure-r2-trial` (`ee6dad83`), `agent/treasury-figure-r2-proofs` (`82e062ba`), `agent/treasury-figure-r3` (`d9aa1cb2`), `agent/treasury-figure-r3-trial` (`c4a4fa63`), `agent/treasury-figure-r3-proofs` (`159fdab8`).

## Drop-In Installation & Verification
- **Replaces only `treasury_toppled_statue`**: `attachTreasuryFallenFigure` hides only `treasury_toppled_statue` (`visible = false`, `replacedByBlenderAsset = 'treasury_fallen_figure'`) after a clean load; `standinStatueInView: false`.
- **Retains working chest/jewel, floor, walls, vessels, and wheel**:
  - `npx vitest run src/world/pillarsTreasury/blenderAssets.test.ts src/world/treasury/fallenFigureAsset.test.ts src/world/treasury/treasury.test.ts` -> **17/17 passed** (verifies single load, single idempotent dispose including mid-load disposal, safe fallback on 404/empty/`blenderAssets: false`, zero emissive, and working `setChestOpen(1)` / `setJewelTaken`).
  - `node tools/treasury-exhibit-check.mjs` -> **passed with 0 misses, 0 errors**: `closed` (`calls: 14`, `49,773` room tris, `19` batches) -> `open (pry_treasury_chest)` (`calls: 14`) -> `taken (take_treasury_jewel)` (`calls: 12`, `47,713` room tris).
  - Live browser 404 safe-fallback run (`--block-figure`) -> `treasury.glb` loaded cleanly, `treasury_toppled_statue` remained visible as fallback with zero crash.
- **No lighting, exposure, global material, or gameplay changes**: Only the figure's own `MeshStandardMaterial` uses existing `atlas.hammeredGold` maps (`roughness: 0.48`, `metalness: 0.56`, `bumpScale: 0.024`, `vertexColors: true`, `emissive: 0x000000`).

## Real-Walk Evaluation & Local Art Refinement (R3 -> R4)
- **What the walk into Area 4a showed on R3 installed**: Across doorway (`[5.90, -1.85, -39.65]`), mid-room (`[7.35, -1.85, -40.15]`), approach (`[8.50, -1.85, -40.65]`), and side load path (`[10.95, -2.68, -40.95]`), the figure's asymmetry, broad 4-tier collar, and adjacent spoked wheel clearly explained the resting load on the planted right sole and upper back.
- **Single clearly visible failing cloth fold / highlight**: Below the triple waist sash, R3's lower skirt read too smooth and glossy, catching a broad vertical glare stripe down the thigh/side instead of the bold sculpted pleated royal drapery flutes visible in approved S05. Additionally, Blender 4.5's default `export_vertex_color="MATERIAL"` had omitted `COLOR_0` from the R3 GLB.
- **Targeted local R4 fix**:
  1. Sculpted crisp 14-fold vertical-diagonal royal pleats + a subtly raised central pleated royal apron/lappet panel below the waist sash (`torso_segs = 96`), keeping the clean split-normal hem (zero dark hem dent) and all upper-body/limb clearances intact (`hand_L_to_skirt: 9.86 cm`, `hand_R_to_skirt: 7.99 cm`).
  2. Exported active `COLOR_0` (`export_vertex_color="ACTIVE"`) with deepened antique patina in skirt pleat grooves and warm burnished highlights on crests, paired with localized figure-only satin roughness (`0.48`) and bump scale (`0.024`).

## Actual Shell Collision & Adjacent Objects (BVH Audit vs `treasury.glb`)
- **Production shell `treasury.glb` triangle-triangle overlaps**: **`0`** (`overlapping_shell_meshes: []`) at exact Three.js pose `footPivot: [9.76, -3.4629, -41.8606]`, `rotationOrder: 'XYZ'`, `rotRad: [-0.22, -0.12, 0.32]`.
- **Floor (`y = -3.5000 m`)**: `figure_min_y = -3.49992 m` (`+0.08 mm` clearance; `25` sole verts within `3 mm`, `40` within `6 mm`).
- **North carved wall (`z = -42.2500 m`)**: `figure_min_z = -42.24995 m` (`+0.05 mm` flush upper-back/scapula contact; `24` verts within `3 mm`); crown wall clearance `+2.03 cm` (`0.02028 m`).
- **Adjacent objects**:
  - Spoked wheel torus (`[8.832, -3.0, -41.95]`, `R = 0.455 m`, `r = 0.045 m`, `tiltX = -0.18 rad`): `+3.94 cm` (`0.03938 m`) surface clearance.
  - Gold offering vessels mound: `+0.899 m` AABB clearance.
  - Wooden chests (`treasury.glb` baked shell) & working hero chest/jewel: `0` triangle overlaps, full lid/jewel clearance verified live.

## Scene-Load Order & Counts at Rough and Film (`treasury.s05`, 1600x900)
- **Live Chromium `pillars_treasury` load order** (same in `rough` and `film`):
  1. `/assets/pillars_treasury/hall_pillars.glb (200)`
  2. `/assets/pillars_treasury/treasury.glb (200)`
  3. `/assets/pillars_treasury/treasury_fallen_figure.glb (200)` — **requested exactly once**
  4. `/assets/pillars_treasury/hall_pillars_{albedo,normal,orm}.png (200)`
  5. `/assets/pillars_treasury/treasury_{albedo,normal,orm}.png (200)`
- **Rough tier (`1` sample, `treasury.s05`)**: `48` draw calls/sample (`878` total incl. shadow/env), `98,425` triangles/sample (`241,242` total scene tris, `488` meshes, `42` lights).
- **Film tier (`16` samples, `treasury.s05`)**: `48` draw calls/sample (`1,613` total across 16 samples), `98,425` triangles/sample (`241,242` total scene tris).
- **Fallen figure asset contribution**: `31,822` triangles, `1` material, `1` draw call (replacing `334`-tri `treasury_toppled_statue` stand-in).

## Data Provenance
- **MPFB base**: MPFB v2.0.18 (CC0, `mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), Blender `4.5.17 LTS`, external MakeHuman packs: `none`.
- **Approved S05 key**: `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` (`7,027,206` bytes, sha256 `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6`), preserved unchanged.
- **Look contract**: `kit/04-LOOK.md`, preserved unchanged.
- **R4 GLB**: `public/assets/pillars_treasury/treasury_fallen_figure.glb` (`1,136,996` bytes, sha256 `4e72a8ec0d697201b0fb9f6f7370dc905db89609044db2bcd186e4b922031f11`, `POSITION`, `NORMAL`, `TEXCOORD_0`, `COLOR_0`).
