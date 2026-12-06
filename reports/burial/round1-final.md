final

# Burial Chamber — Surfaces and Large Forms, Round 1 (Final Report)

- **Branch**: `agent/burial-look-r1` (fresh from `origin/main` `131f1226`; hands and Blender script branches not merged; script-free unit kept on this branch, source-only Blender script kept off-branch under git-ignored `out/work/burial_r1/`)
- **Baseline**: `origin/main` `131f12262544546743eb7855f19ac9d29bd238d3`
- **Build code hash (`dist/`)**: `4cfc7476b9c09cf9618e30de94289fe9af867ef04c6d23c423ea348e541968b1`
- **Rows**: all burial rows remain `stand-in` (`parts/PARTS.json`, `world/layout.json`, mask, door, collision, and walk events untouched).

## Verified Reference Digests (`references/approved/MANIFEST.sha256`)
- `S10` (`references/approved/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png`): `05bcbb30c773e383530938b451daf0611aa96e46b0db5ab9b1cf84cb6f142764` (match: True)
- `S11` (`references/approved/Desert Tomb Expedition - SR1 11 Mask - 2720x1530.png`): `e7cf100dd1856f6342c6db667bac965ca9025d50014219b46234dbf34af2979b` (match: True)
- `T-F` (`references/approved/Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png`): `e8fa662eae1131e116281717ea9debd2c621216736625832aa3c66822fd57c6b` (match: True)

## Camera Transforms (untouched)
- `burial.test` (original diagnostic pose, untouched): `p = [-0.01, -0.416, -102.839]`, `lookAt = [0.035, -2.619, -112.593]`, `vfovDeg = 43.94` (eye sits `0.484 m` above the `2.6 m` doorway lintel at `y = -0.9`).
- `burial.walker` (matched before/after walker pose, same plan position, heading, and lens): `p = [-0.01, -1.85, -102.839]`, `lookAt = [0.035, -2.3, -112.593]`, `vfovDeg = 43.94`.
- `burial.mummy.close` (lid-motion proof pose, closed `0.0` vs open `1.0`): `p = [-1.3, -0.8, -107.7]`, `lookAt = [-1.1, -2.8, -110.3]`, `vfovDeg = 46.0`.

## Large-Form & Surface Changes
1. **Raked stone oil troughs & visible foreground floor (`burial_chamber.glb`, `fire.ts`, `geometry.ts`)**: Replaced flat horizontal rectangular trough boxes with 4-block sloped/raked weathered stone oil troughs rising smoothly from floor (`z = -106.60`, `y = -3.41`) to dais top (`z = -107.50`, `y = -2.975`), leaving `1.60 m` of rubble-strewn stone floor between the near trough end-caps and the doorway (`z = -105.0`) so both front ends sit cleanly inside `burial.walker` with visible floor below them. Sloped both the procedural oil ribbons (`burial_oil_basins`) and front trench flame rows (`BURIAL_TRENCH_FIRE_ROWS`) to follow the exact ramp pitch.
2. **Curved starry midnight-blue barrel vault & stepped cornice (`burial_chamber.glb`, `fire.ts`)**: Replaced the flat box ceiling and blank upper band with a smooth 32-segment elliptical barrel vault springing directly out of a projecting stepped Egyptian cornice (`BAND_OUT = 0.068`, `BAND_Y0..BAND_Y1`) up to `CEIL = +0.70`, with deep midnight-indigo star texture, cool zenith bake fill, and softened cool vault haze.
3. **Grand hammered gold walls & raised sun discs (`burial_chamber.glb`, `burial_gold_*.png`)**: Replaced crinkled high-frequency foil normal noise and deep panel grooves with luminous brushed hammered gold sheets, subtle flush lap seams, and raised sun discs with clear breathing room above the sarcophagus lid.
4. **Irregular worn limestone dais, rubble & rough-hewn door piers (`burial_chamber.glb`)**: Rebuilt the dais platform and lower step from asymmetric chamfered hand-dressed limestone blocks (removing the dead-center seam), added low angular floor rubble chips for foreground grit, and replaced crisp doorway piers with 6-course irregular weathered blocks.
5. **Monolithic granite sarcophagus box & clean beveled lid (`burial_sarcophagus_base.glb`, `burial_sarcophagus_lid.glb`)**: Removed lower gold frame inlays from the box front and 5-tier wedding-cake steps from the lid; sculpted a monolithic dark speckled black granite box with one bold upper gold double-chevron zigzag frieze and a clean overhanging beveled granite lid (`height = 0.25 m`, overhang `<= 0.04 m` per side, origin at `LID_REST`).
6. **Atmosphere & dust motes (`geometry.ts`, `materials.ts`)**: Reduced oversized polka-dot dust motes (`size 0.0028..0.0065`, `opacity 0.24`) and strengthened the continuous back-wall fire row (`perMetre: 14`, `height: 0.55..0.84`).

## Threshold Seam Check
- Confirmed by code (`world/layout.json` / `burial_chamber.glb` `BURIAL_BOUNDS`): burial floor begins at `z = -105.0` and was not extended; no second threshold stone was added (Gallery owns the single threshold stone in `z = -104.5..-105.0`). As of `origin/main` `87c5db46`, Gallery's threshold stone commit has not yet landed on `origin/main`; ready to verify from the burial side once it lands.

## Budgets & Verification Gates
- **Chamber runtime bundle (`public/assets/burial/chamber/manifest.json`)**: `6,584` triangles (budget `<= 40,000`), `7.887 MB` total across 3 GLBs + 6 PBR map sets + `burial_light_fires.png` + `manifest.json` (budget `< 15 MB`).
- **`npx vitest run src/world/burial/`**: 5 test files, 29/29 passed (manifest byte/sha256 integrity, exact `BURIAL_BOUNDS`, lid overhang/origin/slide, fire bounds/haze, determinism, budgets).
- **`npx vitest run src/walk/ src/scene/roomCulling.test.ts`**: 5 test files, 112/112 passed (including burial door route, oil ignition, sarcophagus lid slide, and room culling for `burial.test` and `burial.walker`).
- **`npm run typecheck`**, **`npm run build`**, **`npm run dist-check`**: all PASS.

## Remaining Shortfalls (for Round 2)
1. **Back arched tympanum lightmap tint**: A subtle warm-gold seam artifact remains faintly visible in the dark blue back lunette above the cornice; giving the lunette its own dedicated non-adjacent UV region or higher margin in `smart_project` will eliminate it completely.
2. **Doorway piers luminance & framing**: The interior stone faces of the doorway piers still catch slightly warmer fire bounce than `S10`'s cooler charcoal-shadow framing; darkening pier albedo or baking stronger shadow falloff near `z = -105.0` will sharpen the framing contrast.
3. **Treasure tiers & lone dais props**: The spindly stand on the back-left and lone amphora on the back-right of the dais come from the reused `treasure_piles.glb` asset; relocating or clustering those in a future offering-mounds pass will further open `S10`'s dais negative space and massed side-wall treasure silhouettes.
4. **Rising smoke volume & back-wall glare**: `S10` has taller billowing smoke plumes rising through the upper golden wall into the blue vault and brighter specular fire reflection along the lower gold sheets; adding vertical billow cards or stronger golden fire-rim reflection on the lower back wall would bring the lit film frame even closer.

## Unmarked `2720x1530` Copies (`out/work/burial_r1/attach/`, sha256 in place)
- `burial.pair.S10_vs_r1_clay.2720x1530.png`: `3be9ef3649797de7cd7a84ae0405ea363cb460f13028424aa902a99545406da7`
- `burial.pair.S10_vs_r1_film.2720x1530.png`: `25c9c129baa0d51541491e9c75a6e6d49640bd838a63227845849b0172e9cabc`
- `burial.pair.walker_before_after_film.2720x1530.png`: `dd37d51b48b019a10bf3b3240e5f98b4929025e5c6be24a3c5f8f6b82d0d71ac`
- `burial.r1.test.film.2720x1530.png`: `4dd7766016e8b07149794448bf96efb995b4e22efebdf475c7c232d8aa365bbf`
- `burial.r1.lid_proof.2720x1530.png`: `83057869a0186482d913aaf6217e7105f548f73a5963b5808442200a9cf59068`
