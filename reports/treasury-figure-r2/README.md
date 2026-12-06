# Treasury Fallen Figure — Round 2 Proofs

## Branches and Commits (no main changes)

- Clay source + GLB branch: `agent/treasury-figure-r2` @ `dc3b3eae5dbcc9411ad04ac9e7f9803ae875b1a5`
- Distinct trial loader branch: `agent/treasury-figure-r2-trial` @ `ee6dad83c200dcb89c6a0ab85e0bbf04e1a66867`
- Preserved Round 1 branches (untouched):
  - `agent/treasury-figure-clay` @ `142784be`
  - `agent/treasury-figure-loader-trial` @ `d6452e0e`
  - `agent/treasury-figure-clay-proofs` @ `29c7f305`

## Provenance and Scope

- Base human mesh & rig: pinned MPFB v2.0.18 (`mpfb2-v2.0.18.tar.gz`, sha256 `2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8`), CC0 1.0 assets, zero external MakeHuman asset packs.
- Blender: `.tools/blender-4.5.17-linux-x64/blender` (`4.5.17 LTS`, hash `2f5ec98689b8`).
- Disk measured before writing (`1.4 GB` free on `/dev/root`); no Cycles texture bakes performed.
- Existing room light only: zero compensating lights and zero exposure overrides across all six renders.
- Untouched scope: chests, jars, shared walk, gallery kings, and `main` untouched; Round 1 `build_treasury_figure.py`, `treasury_statue_clay.glb`, and `figureClayTrial.ts` preserved unchanged.

## Sculptural Refinements (Clay R2 vs R1 Baseline)

- Neck/collar/chest transition: replaced flat upper chest with anatomical pectoral relief beneath a 4-tier stepped semicircular broad collar (`usekh`) with scalloped outer rim and diagonal gathered tunic pleats.
- Sleeves: replaced straight tubes with short, softly tapered pleated shoulder sleeves draping naturally over the deltoids.
- Arms, wrists, and hands: asymmetric gravity-weighted pose matching the `+26 deg` diagonal lean toward the wheel; every fingertip verified clear of the skirt (`hand_L_to_skirt_m = 0.1339 m`, `hand_R_to_skirt_m = 0.1123 m`).
- Belt and skirt drapery: replaced the flat pendant-like central panel with a multi-band sculpted royal waist belt/sash and central clasp flowing into larger, organically grouped vertical and diagonal sculptural drapery folds.
- Mesh integrity: `15,375` vertices, `29,906` triangles, exact `1.600 m` stature including 11-rayed sun crown (`901,344` bytes GLB), zero holes or calf poke-through, flush crown seating, separated feet (`foot_inner_gap_m = 0.2567 m`).

## Code-Verified Lean Support Contacts

Measured in Three.js world space on `treasury_statue_clay_r2.glb` at `footPivot = [9.720, -3.4248, -41.7461]`, `rotationOrder = 'YXZ'`, `pitchX = -14 deg`, `yawY = -14 deg`, `rollZ = +26 deg`:

- Ground contact (floor `y = -3.5000 m`): downhill foot sole `min_y = -3.5000 m` (exact flush contact, zero sinking, zero floating).
- Wall contact (carved north wall `z = -42.2500 m`): rear crown `min_z = -42.2400 m` (`1.0 cm` resting gap), upper back/shoulder `min_z = -42.2147 m` (`3.5 cm` resting gap), zero wall interpenetration.
- Spoked wheel clearance: shifted `+0.12 m` in X from `9.60` to `9.72` after the first `treasury.walker` check caught right-arm/rim contact; verified clean clearance beside the bronze rim in both `treasury.s05` and `treasury.walker`.
- Feet and crown: zero interpenetrating feet (`foot_inner_gap_m = 0.2567 m`), zero floating crown gap.

## Restrained Satin Aged-Gold PBR Trial (Existing Room Light Only)

- Material: `MeshStandardMaterial` reusing the room's existing procedural `atlas.hammeredGold.{map, roughnessMap, bumpMap}` (`color: #f2cc64`, `metalness: 0.50`, `roughness: 0.38`, `bumpScale: 0.016`).
- An initial `metalness: 0.84` trial read too dark brown on shaded surfaces under the single room sconce (matching the failure mode noted in `kit/04-LOOK.md`); reducing metalness to `0.50` restored warm satin aged-gold diffuse/specular balance consistent with the adjacent gold vessels and `S05` without adding any light or changing exposure.

## Unmarked Proof Plates

- `s05_compare_unmarked.png`: 2x2 unmarked comparison — top-left original `S05`, top-right `treasury.s05` clay baseline (R1), bottom-left `treasury.s05` clay R2, bottom-right `treasury.s05` satin aged-gold trial.
- `walker_compare_unmarked.png`: 1x3 unmarked `treasury.walker` comparison (`p = [7.6, -1.85, -39.75]`, `eye_height_m = 1.65 m` on Area 4a path) — clay baseline | clay R2 | satin aged-gold trial.
- `clay_r2_studio_unmarked.png`: 1x3 unmarked Cycles studio clay R2 views — front | three-quarter | close-up.

## Source Paths, Original Sizes, and SHA-256

| Path | Bytes | SHA-256 |
| --- | ---: | --- |
| `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` | 7027206 | `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` |
| `pipeline/blender/treasury/build_treasury_figure.py` (R1 preserved) | 30723 | `e639fda9ca077b4dacc53591d6c66481dacabc34c27fdb089a1abde2db82e180` |
| `public/assets/pillars_treasury/treasury_statue_clay.glb` (R1 preserved) | 730228 | `4c6f3d0b89eff6adc5821a44c1400ba6e97a847f686e6519599d20cadaadb58d` |
| `pipeline/blender/treasury/build_treasury_figure_r2.py` | 38729 | `4ad1c71d88679b2f7b7242e3e74e656677166974b2c63542fce2fb64fd3b72a8` |
| `public/assets/pillars_treasury/treasury_statue_clay_r2.glb` | 901344 | `ce7f8ddfc9aa10f372b8a0caac73e6c28bf5aa55a437671481a8e2bb962b658b` |
| `src/world/treasury/figureClayTrial.ts` (R1 preserved) | 3433 | `fd60fd0604467098c0e58860afa3a3f06246f03b69d441793b2cd161fb0ce543` |
| `src/world/treasury/figureR2Trial.ts` | 5403 | `c6a962323169165cdc98ad9efebedafb2ed4e1c6f6088fe9931d32732faa89b8` |
| `out/work/treasury_figure_r2/renders/clay_r2_front.png` | 1027987 | `2b776c52f100af4e81ac72f3f12c4a6f692e73c5958512e9cd597d46dba32ed6` |
| `out/work/treasury_figure_r2/renders/clay_r2_three_quarter.png` | 1002133 | `fc86d2f459d965a5be85593eb5a33869e9293aa8a16f0d113bcc9319a8578190` |
| `out/work/treasury_figure_r2/renders/clay_r2_closeup.png` | 1118624 | `5cc29f9450a8ab27796072745b6cfdd141bda1a81512f307713aa6cbd620bfd9` |
| `out/work/stills/treasury.s05.baseline.film.1600x900.png` | 1375831 | `e565fad1397ec5390f82ad5ccd4bf24595df721c8cf9dfb5aa2289909a199a6f` |
| `out/work/stills/treasury.s05.film.1600x900.png` | 1378725 | `9593204ae3b1a6c24d6a1d7394538555e61cae90c7f502cb25ca1c0c0329d0eb` |
| `out/work/stills/treasury.s05.gold.film.1600x900.png` | 1379767 | `c27c998c46ffffd81385494d78007f37fe1a6c83676a8938fa5f9eca17297283` |
| `out/work/stills/treasury.walker.baseline.film.1600x900.png` | 1492002 | `b0f6939652b85054420e0e2df47fd4525e828712978416546a64865f28f82007` |
| `out/work/stills/treasury.walker.film.1600x900.png` | 1498698 | `5058fed3262cc91caea0f320789f133e43f02c9bfa98211ea423f112b720d6f1` |
| `out/work/stills/treasury.walker.gold.film.1600x900.png` | 1496857 | `86ac6341c25bd986fb3c5bca0f350964147627b44819f9bbaf05e54b9e4eed8f` |
| `reports/treasury-figure-r2/s05_compare_unmarked.png` | 3362554 | `1c83db0687c28d4e8ae8069c9aec54103a86a85aae7e891ce3ffe42450b34c62` |
| `reports/treasury-figure-r2/walker_compare_unmarked.png` | 683161 | `cef29e0d67d6c25d00b410c02ca50406444dfa9f577a6073706aa0235657244c` |
| `reports/treasury-figure-r2/clay_r2_studio_unmarked.png` | 1242955 | `9862cd649d03d168241232cdfaf3e4e2e78066501001d9e89f29deecd7c6d055` |
