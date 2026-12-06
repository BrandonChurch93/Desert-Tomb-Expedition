checkpoint 1 (R1 archive + portable R1 landing recipe against origin/main e4d96928)

# Burial Chamber — Round 2, Checkpoint 1: R1 Script Archive & Portable R1 Landing Recipe

- **Runtime branch**: `agent/burial-look-r2` (fresh from current `origin/main` `e4d96928`; script-free)
- **Archived script-only branch (never merged)**: `agent/burial-blender-r1-scripts` at `d2d571f0c5a25aa1237215905df2b5ed78d05710`
  - `pipeline/blender/burial/build_burial_r1.py` (`sha256: d14805797983b915df85c4707794c8e0596f2d59684a4edb105fb783871df1f2`)
  - Input `world/layout.json` (`sha256: fdea3955bcf55985610412e52e3affc91f98e8cb96579e3e20d25ab2d31a906e`)
  - `pipeline/blender/burial/README.md` (Blender `4.5.17 LTS`, runtime outputs under `public/assets/burial/chamber/`).

## Portable R1 Landing Recipe Against Current `origin/main` (`e4d96928`)
Exact, self-contained 26-file subset (zero conflicts against `e4d96928`, zero `bpy` scripts, zero licence lines, zero edits to threshold/mask/gameplay/collision/`parts/PARTS.json`/`world/layout.json`):
```bash
git checkout agent/burial-look-r1 -- \
  public/assets/burial/chamber/ \
  src/world/burial/chamber/fire.ts \
  src/world/burial/geometry.ts \
  src/world/burial/materials.ts
```

## Component Separation & Independent Landability
1. **Sarcophagus box & lid** (`public/assets/burial/chamber/burial_sarcophagus_{base,lid}.glb`, `burial_granite_*.png`, `burial_trim_*.png`, manifest entries): **can land completely independently** of the room shell and runtime code. Preserves `LID_REST`, lid height `0.25 m`, overhang `<= 0.04 m`, and `setLidSlide(0..1)` contract with zero TypeScript changes.
2. **Lit walls, barrel vault, stepped cornice, dais & raked troughs** (`public/assets/burial/chamber/burial_chamber.glb`, `burial_light_fires.png`, `burial_{gold,stone,star,trim,bronze}_*.png`, `manifest.json`) **coupled with** `src/world/burial/chamber/fire.ts` (lines 22–33, 179–197, 265, 275: sloped front trench flame rows + vault haze height/width) and `src/world/burial/geometry.ts` (lines 1140–1155: sloped `burial_oil_basins` ribbons inside `z = -107.48..-106.62`): **lands as one atomic architectural unit** (if `burial_chamber.glb`'s shortened raked troughs land without `fire.ts` and `geometry.ts`, the old flat oil strips and horizontal flames extend out past the shortened stone curbs to `z = -105.59`).
3. **Dust motes** (`src/world/burial/geometry.ts` line 1274, `src/world/burial/materials.ts` lines 290–292): **can land completely independently** (2-line size/opacity reduction).
4. **Offerings & wrapped body** (`public/assets/burial/mummy/{treasure_piles,mummy}.glb`, `src/world/burial/mummyLoader.ts`): **already separate and untouched**; can land or iterate independently at any time.

## Narrow Tests & Build Verification (isolated R1 subset on `origin/main` `e4d96928`)
- `npx vitest run src/world/burial/`: 5 test files, 29/29 passed.
- `npm run build`: PASS (`code 7dd398d8270e`).
- Chamber bundle: `6,584` triangles (`<= 40,000`), `7.887 MB` (`< 15 MB`), exact `BURIAL_BOUNDS` (`z = -112.5..-105.0`, no second threshold stone).

## Matched Before/After Stills Isolating R1 Subset on `origin/main` (`e4d96928`)
Untouched cameras (`burial.test`: `p=[-0.01,-0.416,-102.839]`, `lookAt=[0.035,-2.619,-112.593]`, `vfov=43.94`; `burial.walker`: `p=[-0.01,-1.85,-102.839]`, `lookAt=[0.035,-2.3,-112.593]`, `vfov=43.94`):
- `burial.r2.main_vs_r1subset.test.2720x1530.png`: `505a8fa357ea21a16a308ccd21eeb73fe3c3727f2c993bb19f0f86eb83fd40c1`
- `burial.r2.main_vs_r1subset.walker.2720x1530.png`: `f1c669cb14afb4c489e27c3ea2d89471a056582a8f08ed5a9492cf66ded8b8bd`

## Root-Cause Diagnosis for Next Step (Round 2 Sculpt Pass)
- **Warm seam ribbons in arched back tympanum**: Traced to `build_burial_r1.py` lines 567–570 (`elif m == 'star': v = z / TILE['star']`). Because the vertical back tympanum sits at constant `z = ZFAR = -112.5`, every vertex got the same `v`, stretching a 1-pixel slice of golden stars diagonally across the dark blue arch. Fixing `ax == 2` to planar `(x, y)` UV unwrap plus `island_margin = 0.016` removes it completely without adding any lights or haze.
- **Regular tiled dais grid**: Replacing the uniform 5x3 rectangular dais paver grid with staggered running-bond weathered limestone slabs and low natural edge/plinth stone chips breaks up the patio grid while keeping the broad dais negative space open and uncluttered.
- **Doorway-safe haze**: Tightening `hazeGeometry` depth in `fire.ts` from `7.1 m` (`z = -105.2`) to `5.8 m` centered at `z = -109.4` (`z = -106.5..-112.3`) keeps haze `1.5 m` clear of the doorway opening.
