final — GALLERY FLOOR, WALLS AND ARCHITECTURE, ROUND 42B (03:07 PM MST)

Heads & joins:
- Own branch `agent/gallery-weathering-r20`: merged `origin/main` (`f0fcff70`) at `cd248c7f`; grey clay geometry (`pillar.glb` 1.80x flared bell capital, `plinth.glb` chipped corners) at `f1194c57` (sent at 02:03 PM MST); final architecture/maps/sand-edge-feather commit (without statue trial) at `9c740e59`; separate single-commit statue 3-value trial at `707ff1d1` (current pushed HEAD).
- Joined with light branch `origin/agent/gallery-lighting-r20` at `e323ce2e` (clean merge, throwaway worktree `/tmp/r42b-join` removed after capture).
- Untouched as ruled: `beam.glb`, `beam_*` maps, `tools/still-fresh.test.mjs`, `parts/PARTS.json` (all rows stay `stand-in`), mural structure, vault stars.

Addendum Item 1 — Hard step of light on floor middle (found by code & removed):
- Root cause: two separate mechanisms combined. (a) Side edges: in `public/assets/gallery/architecture/lightmaps/pack_0..3.png`, `sand`'s baked lightmap (`rect [0.002, 0.002, 0.064875, 0.505729]`) carries 2.7x lower `lit6` irradiance (`0.0464`) than `floor`'s (`0.1251`) at the exact same `(x, z)` along the sand-paving border, and `applySandEdgeFeather` in `src/world/gallery/architecture/loader.ts` transitioned sand alpha from 0 to 1 across only 2 cm of drift height (`smoothstep(0.002, 0.022, y)`), drawing a -22.2 L* cliff (`37.0 -> 59.2`) where the side sand met the paving. (b) Front edge on stone joint: `e3995786`'s `floor_albedo.png` had a 30-point brightness step along Z across stone courses (`122.5 -> 153.0`).
- Fix (`9c740e59`): flattened `floor_albedo.png` Z-profile to `144.3..151.7` (unified warm orange-tan), widened `applySandEdgeFeather` in `loader.ts` to 11 cm (`smoothstep(0.004, 0.115, y + (n-0.5)*0.028)`), and lifted `sand_albedo.png` (`[224, 186, 132]`) to match adjacent paving under the lower baked sand lightmap.
- Across-X floor continuity at `y=1180..1240` (`x=700..1999`, native 2720x1530 D65 L*):
  - LOOK: `43.5 42.0 43.2 53.1 54.3 52.4 50.1 50.1 49.5 53.2 55.7 51.2 48.5`
  - R41B (`e3995786`+`5fec30f4`): `37.0 59.2 58.1 52.3 50.1 45.4 48.6 46.7 56.0 61.1 53.4 44.3 42.4` (+22.2 cliff at left sand edge)
  - R42B JOIN (`9c740e59`+`e323ce2e`): `49.7 59.1 60.6 56.1 55.3 53.1 53.0 51.8 57.0 60.2 56.6 52.8 52.6` (hard step gone; paving tone runs seamlessly under feathered sand edge).

Same-box measurements (native 2720x1530, D65 CIE Lab):
1. Floor (unified warm orange-tan tone, soft sandy joints, worn edges):
- `floor_b1_front`: LOOK `L=51.7, spr=21.8, C=42.3, h=55.6` | JOIN `L=35.1, spr=9.0, C=31.5, h=54.0` | OWN `L=55.0, spr=16.1, h=61.0`
- `floor_b2_fore`: LOOK `L=47.1, spr=13.3, C=34.2, h=52.2` | JOIN `L=46.9, spr=14.1, C=38.2, h=57.6` (dL=-0.2, spread 14.1 vs 13.3) | OWN `L=72.4, spr=13.8`
- `floor_b3_mid`: LOOK `L=51.2, spr=13.9, C=36.9, h=55.8` | JOIN `L=55.8, spr=11.6, C=40.5, h=64.1` (spread 11.6 vs 13.9) | OWN `L=76.0, spr=12.9`
- `floor_b4_fires`: LOOK `L=56.6, spr=12.8, C=41.9, h=61.1` | JOIN `L=49.9, spr=26.3, C=39.2, h=68.3` | OWN `L=54.7`
- Joints vs slabs: LOOK `joint_L=34.3 vs slab_L=50.2 (delta=-15.9, joint_share=6.7%)` | JOIN `joint_L=33.8 vs slab_L=45.8 (delta=-11.9, joint_share=5.5%)` (R41B was `23.5`, `9.2%`).

2. Pillars (1.80x flared Egyptian bell capital, tall bands 27.0% upper / 17.3% lower vs LOOK 27.7% / 17.9%, deeper dented/scratched bronze-gold shafts):
- `pillar_L_shaft`: LOOK `L=48.8, spr=53.9, C=40.7, h=59.1` | JOIN `L=38.1, spr=75.8, C=41.0, h=63.1` (dC=+0.3) | OWN `L=25.5, C=35.2, h=54.3`
- `pillar_R_shaft`: LOOK `L=41.9, spr=58.2, C=33.2, h=55.4` | JOIN `L=38.7, spr=77.9, C=40.5, h=62.8` (dL=-3.2) | OWN `L=23.1, C=32.5, h=53.0`

3. Walls' blue (non-violet darker greyer Egyptian slate-blue ground):
- `wall_L_blue`: LOOK `L=9.8, a=+6.5, b=-9.5` | JOIN `L=7.7, a=+12.9, b=+0.4` | OWN `L=12.6, a=+18.7, b=+0.3` (down from R41B OWN `a=+23.4`)
- `wall_R_blue`: LOOK `L=11.7, a=+8.8, b=-7.9` | JOIN `L=6.7, a=+12.5, b=-3.6` | OWN `L=13.6, a=+17.1, b=-3.8` (down from R41B OWN `a=+22.8`)

4. Plinths (chipped rough grey stone blocks with lit tops):
- `plinth_L_front`: LOOK `L=6.8 (p90 11.9)` | JOIN `L=5.6 (p90 7.6)` | OWN `L=39.2`
- `plinth_L_top`: LOOK `L=19.6 (p90 43.3)` | JOIN `L=16.1 (p90 38.4)` (up from R41B ~12) | OWN `L=28.0 (p90 47.7)`
- `plinth_R_front`: LOOK `L=10.9 (p90 16.7)` | JOIN `L=15.1 (p90 21.2)` | OWN `L=26.0`
- `plinth_R_top`: LOOK `L=23.4 (p90 49.1)` | JOIN `L=15.9 (p90 23.5)` (up from R41B ~12) | OWN `L=24.1 (p90 38.5)`
- `plinth_fr_L40 / R40`: LOOK `17.4 / 13.1` | JOIN `16.4 / 13.0` (within 1.1 L* on both sides).

5. Beams & soffits above (measured at native 2720x1530, `beam.glb` & `beam_*` untouched):
- In LOOK, the aisle soffits read as warm, soft-toned carved ochre-red stone panels with subtle recessed relief and warm fire bounce (`L=27.9..29.5` fore, `23.6..24.5` mid; `a=+19.4..+21.4, b=+17.7..+23.6, C=27.9..32.8, h=42.5..47.7`, smooth low-contrast band variation `row_std=3.4..6.1`). The inner faces of the longitudinal beams facing the starred vault read as dark warm terracotta-brown stone (`L=17.0..18.0`, `a=+14.4..+15.0, b=+10.0..+10.6, C=19.6..20.5, h=34.7..35.2`), with NO high-contrast striped awning pattern.
- In our R41B/R42B join (`beam_*` untouched), the soffits sit darker (`L=17.9..18.0` fore, `11.3..12.0` mid) with yellower hue (`h=46.3..50.6`) and the longitudinal polychrome stripes read as repeating bright/dark awning bands instead of LOOK's unified warm carved stone panels; inner beam faces sit at `L=14.1..15.4, h=49.0` (14 deg yellower than LOOK's `34.7..35.2`). Ready to repaint/rebuild on your ruling.

Statue 3-value trial (`707ff1d1` on `9c740e59`, joined with `e323ce2e`):
- Single isolated commit `707ff1d1` changes `KING_SATIN.roughnessFloor: 0.31 -> 0.27`, adds `KING_TUNE_BY_SLOT.left_1` (`contrast: 1.25`), changes `KING_TUNE_BY_SLOT.left_2.exposure: 0.36 -> 0.55`, and updates the matching pins in `src/world/gallery/kings/surface.test.ts` (10/10 tests pass).
- Both 2720x1530 joined stills attached: without trial (`gallery_look_r42b_final_join_9c740e59_e323ce2e.png`) and with trial (`gallery_look_r42b_trial_join_707ff1d1_e323ce2e.png`). Ready to keep or revert cleanly via one revert commit on your ruling.

Gates (exit codes):
- `npm run typecheck`: 0
- `npm run build`: 0
- `npm run dist-check`: 0
- `npm test`: 1 (76/77 files passed, 550/551 tests passed; only `tools/still-fresh.test.mjs` hit its 300s timeout under parallel SwiftShader CPU contention)
- Solo `npx vitest run tools/still-fresh.test.mjs`: 0 (1/1 passed in 279.2s)

Budgets:
- Architecture assets (`manifest.json`): 67 files, 35.52 MiB total; largest `floor_albedo.png` 5.43 MiB (< 10 MiB limit).
- Meshes: `pillar.glb` 4,256 tris, `plinth.glb` 3,072 tris, `floor.glb` 91,980 tris, `sand.glb` 80,580 tris.
- Free disk: 3.7 GB.

Attached unmarked copies in `out/work/gallery_weathering_r42b/attach/` (with sha256 in place):
- `gallery_look_r42b_final_join_9c740e59_e323ce2e.png` (2720x1530, JOIN without statue trial) — sha256 `76b9e999fb323d77933494e4b81051bfcc13ba5373e89ae80814c14a30cbc88d`
- `gallery_look_r42b_final_own_9c740e59.png` (2720x1530, OWN) — sha256 `08f91cc117e220350af42f9bb4e07aba5d8a462a4eae812fd115aec4d4251a04`
- `gallery_look_r42b_final_pair_LOOK_vs_9c740e59_e323ce2e.png` (5440x1530, unmarked LOOK left + JOIN right, LOOK fills 100% height, zero black bars) — sha256 `6f2c85d9138a94526aedb56cdf43f389ce2d944dc47fa0eed29e614d614c041f`
- `gallery_look_r42b_trial_join_707ff1d1_e323ce2e.png` (2720x1530, JOIN with 3-value statue trial) — sha256 `a6817efa83aa09a378a8592a172fb4063393d2a06fc20db4130c6d64fbe69898`
- (Previously sent at 02:03 PM MST: `gallery_look_r42b_clay_f1194c57.png`, 2720x1530 — sha256 `06b18b6862b94631ade88f09959eb3206fd878220360c9ec268fd2130265fb89`)

Plainly what is not reached:
- Wall blue `a*` in OWN (`+18.7 / +17.1`) and JOIN (`+12.9 / +12.5`) is much less violet than R41B (`+23.4 / +22.8` in OWN), and `wall_R_blue` crossed into negative blue `b*` (`-3.6`), but both boxes still sit 4-6 points redder in `a*` and 4-10 points less negative in `b*` than LOOK (`a=+6.5/+8.8, b=-9.5/-7.9`), largely because warm orange-red baked torchlight dominates the dark wall blue (`RGB ~[6, 56, 171]` in map).
- Floor `b3_mid` and `b4_fires` hue (`64.1 / 68.3`) still sits 7-8 deg yellower than LOOK (`55.8 / 61.1`), and `b1_front` stays darker in JOIN (`35.1` vs LOOK `51.7`, OWN `55.0`).
- Pillar shafts in JOIN (`L=38.1 / 38.7`, `h=63.1 / 62.8`) sit slightly darker on the left than LOOK (`48.8`) and 4-7 deg yellower (`LOOK 59.1 / 55.4`), and plinth right top (`15.9`) sits below LOOK (`23.4`).
- Beams and soffits remain untouched as instructed pending your ruling on Item 5.
