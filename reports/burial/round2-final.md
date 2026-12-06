final

# Burial Chamber — Round 2 Final Report

- **Runtime branch**: `agent/burial-look-r2` (branched from `origin/main` `e4d96928`; zero `bpy` scripts, zero licence lines, zero changes to `parts/PARTS.json`, `world/layout.json`, threshold, mask, gameplay, or collision)
- **Archived generator script branch (never merged)**: `agent/burial-blender-r1-scripts` at `1f5a65d6c7bef8ee251214310104edbadd3322c9`
  - `pipeline/blender/burial/build_burial_r1.py` (`sha256: d14805797983b915df85c4707794c8e0596f2d59684a4edb105fb783871df1f2`)
  - `pipeline/blender/burial/build_burial_r2.py` (`sha256: 6ed9290c55bd0772464ffce8397c6d0aa465326798bcd99146ec0bc74d97dad9`)
  - Input `world/layout.json` (`sha256: fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e`)
- **Unmarked proof-only branch (never merged)**: `agent/burial-proofs-r2` at `c1b0a89543d797ee5d8aa3494a08ec4adfbf2706`

## 1. Corrected Component Separation & Independence Matrix (against `origin/main` `e4d96928`)
1. **Dust motes** (`src/world/burial/geometry.ts:1274`, `src/world/burial/materials.ts:290,292`): **strictly independent** (3-line change: size range `0.0028..0.0065`, color `0xe8be78`, opacity `0.24`). Isolated same-camera before/after proved on `e4d96928` (`burial.r2.pair.main_vs_dustonly.walker.2720x1530.png`).
2. **Offerings & wrapped body** (`public/assets/burial/mummy/{treasure_piles,mummy}.glb`, `src/world/burial/mummyLoader.ts`): **strictly independent** (already separate and untouched).
3. **Sarcophagus box & lid (`burial_sarcophagus_{base,lid}.glb`)**: **NOT independent of the chamber shell as currently packaged** — corrected from Checkpoint 1. Both `burial_chamber.glb` and `burial_sarcophagus_{base,lid}.glb` consume `burial_granite` and `burial_trim` from `public/assets/burial/chamber/manifest.json`, and both texture sets changed from `origin/main`. Landing the sarcophagus GLBs + maps without material aliases changes granite/trim surfaces on the untouched `origin/main` shell as well.
4. **Architectural unit (lit walls, barrel vault, stepped cornice, dais, raked troughs, sarcophagus & shared maps)** (`public/assets/burial/chamber/` + `src/world/burial/chamber/fire.ts` lines 22–33, 179–197, 265, 284 + `src/world/burial/geometry.ts` lines 1140–1155): **lands as one atomic 26-file unit** against `origin/main` (`e4d96928`), zero conflicts.

## 2. Measured Left-Trough Interact Reach (Code & `world/layout.json`, Unmodified)
- **Ruled walker interact point** (`world/layout.json:6736-6741`, `src/walk/state-table.json:1304`, `src/walk/simulation.ts:1002`, `src/perform/performer.ts:940,1177`): `p = [-0.25, -3.5, -105.375]`.
- **`origin/main` (`e4d96928`)** (left trough stone `z = -107.50..-105.50`, oil `z = -107.41..-105.59`, flames `z = -107.30..-105.70`, `x = -0.812`):
  - Horizontal distance to nearest trough stone `(-0.562, -105.50)`: **0.336 m**
  - Horizontal distance to nearest visible oil `(-0.672, -105.59)`: **0.474 m**
  - Horizontal distance to nearest visible flame `(-0.812, -105.70)`: **0.650 m**
- **R1/R2 architectural candidate** (shortened raked trough stone `z = -107.55..-106.56`, oil `z = -107.48..-106.62`, flames `z = -107.42..-106.66`, `x = -0.812`):
  - Horizontal distance to nearest trough stone `(-0.562, -106.56)`: **1.225 m** (`+0.889 m` farther)
  - Horizontal distance to nearest visible oil `(-0.672, -106.62)`: **1.315 m** (`+0.841 m` farther)
  - Horizontal distance to nearest visible flame `(-0.812, -106.66)`: **1.402 m** (`+0.752 m` farther)
- **Mismatch flagged honestly**: The ruled interact point was NOT moved and this reach delta was NOT hidden. At `1.315 m` horizontal distance to visible oil, the shortened raked trough requires either a lead ruling to move the interact stop forward or keeping the trough near end closer to `z = -105.50` before the architectural candidate lands.

## 3. Round 2 Sculpt & Runtime Improvements
1. **Vault without warm seams (no new lights, no doorway-hiding haze)**:
   - Fixed vertical `z = ZFAR` (`ax == 2`) `star` UV0 projection in `build_burial_r2.py` to planar `(x, y)` + `island_margin = 0.016`. Warm diagonal streaks across the dark blue starry back tympanum are completely eliminated (`burial.r2.pair.r1_vs_r2.walker.2720x1530.png`).
   - Tightened vault haze in `src/world/burial/chamber/fire.ts:265,284` to `PlaneGeometry(4.6, 5.8)` at `z = -109.4` (`z = -106.5..-112.3`), holding haze `1.5 m` clear of the doorway (`z = -105.0`).
2. **Broken, natural negative space on the dais**:
   - Replaced R1's uniform 5x3 heavily beveled patio grid with staggered running-bond weathered limestone courses (`bevel = 0.009..0.010`, hairline joints, `0.004 m` max micro-variation) and 16 low weathered stone chips along the dais front lip, lower step corners, and sarcophagus plinth corners.
3. **Budgets**: `6,756` triangles (`<= 40,000`), `7.806 MB` (`< 15 MB`), exact `BURIAL_BOUNDS` (`z = -112.5..-105.0`, no second threshold stone).

## 4. Narrow Tests & Checks
- `npx vitest run src/world/burial/ src/scene/roomCulling.test.ts`: **6 files, 58/58 passed** (including all 29 burial tests + 29 room-culling tests).
- `npm run typecheck`: **PASS**.
- `npm run build`: **PASS** (`code 0192a3526bc8`).
- `npm run dist-check`: **PASS** (378 files, 0 forbidden strings, 0 disallowed hosts).

## 5. Unmarked Proof Stills on `agent/burial-proofs-r2` (`c1b0a89543d797ee5d8aa3494a08ec4adfbf2706`)
Untouched cameras (`burial.test`: `p=[-0.01,-0.416,-102.839]`, `lookAt=[0.035,-2.619,-112.593]`, `vfov=43.94`; `burial.walker`: `p=[-0.01,-1.85,-102.839]`, `lookAt=[0.035,-2.3,-112.593]`, `vfov=43.94`):
- `proofs/burial/r2/burial.r1.test.film.2720x1530.png` — 1,857,301 B — `4dd7766016e8b07149794448bf96efb995b4e22efebdf475c7c232d8aa365bbf`
- `proofs/burial/r2/burial.r2.dust_only.walker.film.2720x1530.png` — 4,755,891 B — `1de140b6a7a2c4842035a804373ebb894d6ae7ace428b65b35303e3228ea2574`
- `proofs/burial/r2/burial.r2.pair.main_vs_dustonly.walker.2720x1530.png` — 1,335,341 B — `a25272ba346890499ce5b742f7ae563d9256bb0cf02da4e5b4fd373b6b9aa7b3`
- `proofs/burial/r2/burial.r2.main_vs_r1subset.test.2720x1530.png` — 867,655 B — `505a8fa357ea21a16a308ccd21eeb73fe3c3727f2c993bb19f0f86eb83fd40c1`
- `proofs/burial/r2/burial.r2.main_vs_r1subset.walker.2720x1530.png` — 2,192,534 B — `f1c669cb14afb4c489e27c3ea2d89471a056582a8f08ed5a9492cf66ded8b8bd`
- `proofs/burial/r2/burial.r2.pair.r1_vs_r2.walker.2720x1530.png` — 2,129,760 B — `5499d96bf0d2ac2150fe4f9b52135ea71b87ca554794c43cfb1864d93e60d821`
- `proofs/burial/r2/burial.r2.pair.main_vs_r2.walker.2720x1530.png` — 2,182,045 B — `26245b52d75cb6469601051a316117ee10ec4b95df644dffa5cf4869c8575840`
- `proofs/burial/r2/burial.r2.pair.main_vs_r2.test.2720x1530.png` — 867,137 B — `672b3ff3e796973e68869c03990a3f296d89deb1721839db79ffc2374d30144a`
- `proofs/burial/r2/burial.r2.final.walker.film.2720x1530.png` — 4,522,593 B — `657c95663de557e70a522b256d083dbe4f6adfce163aff66950bd2b16898bd16`
- `proofs/burial/r2/burial.r2.final.test.film.2720x1530.png` — 1,858,826 B — `8d3f6c6717319d2c4e30d5049462a6248d56173943f5c7ab1e879af6e65ce0a5`

## 6. Known Misses
1. **`burial.test` lintel occlusion**: `burial.test` (`y = -0.416`, `0.484 m` above the `2.6 m` doorway lintel) still clips the upper half of the frame on both `origin/main` and R2 (camera untouched per rule).
2. **Left-trough interact reach delta**: Shortened raked troughs (`z = -106.56`) sit `1.315 m` horizontally from the ruled interact point `[-0.25, -3.5, -105.375]` vs `0.474 m` on `origin/main` (flagged above, unhidden).
3. **Sarcophagus material coupling**: `burial_sarcophagus_{base,lid}.glb` still share `burial_granite` and `burial_trim` with `burial_chamber.glb` (would need material aliases if a sarcophagus-only landing is ever requested).
4. **Offerings & wrapped body**: Untouched in this round; stand-in row status unchanged.
