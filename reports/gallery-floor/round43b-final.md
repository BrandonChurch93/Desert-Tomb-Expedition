final

Gallery floor, walls and architecture, Round 43B (`20:21 PM MST`, branch `agent/gallery-weathering-r20`, pushed head `41413412`; merged `origin/main` `f0fcff70`; joined with light's newest pushed head `091461c5`).

Commits on `agent/gallery-weathering-r20` in Round 43B:
- `851387ad`: archived Round 42B final report word-for-word at `reports/gallery-floor/round42b-final.md`.
- `254fde3a`: rebuilt `beam.glb` (8,708 tris), `floor.glb` (91,980 tris), `sand.glb` (80,580 tris), `plinth.glb` (3,072 tris).
- `f9fe83d0`: archived Round 43B grey clay checkpoint report at `reports/gallery-floor/round43b-clay.md` (sent at `19:48 PM MST` with `gallery_look_r43b_clay_254fde3a.png`, sha256 `83324b32dc8ef20844576807e610529dbe6738f4856208c915009f8a1e467893`).
- `cae6d7c4`: Round 43B maps pass (pillars, beams/soffits, floor/sand, plinths, wall blue).
- `87736963`: standalone statue trial commit — removed `left_1` from `src/world/gallery/kings/surface.ts` and restored `expect(kingTuneForSlot('left_1')).toBe(KING_TUNE_DEFAULT)` in `surface.test.ts` so the trial holds two values (`left_2` exposure `0.55` and `roughnessFloor` `0.27`).
- `41413412`: refined beam ochre-red/terracotta depth, lifted cool grey-brown plinths, crisper floor specular glints, brighter capital lotus petals, cooler greyer wall blue.

Unmarked stills attached from `out/work/gallery_weathering_r43b/attach/` (with sha256 in place):
- `gallery_look_r43b_pair_LOOK_vs_41413412_091461c5.png` (5440x1530, full height, zero black bars, LOOK left / JOIN right): `43d6f28737fc8506b05e9ba3469e56184517152f5b3d849a7684992472ccc816`
- `gallery_look_r43b_final_join_41413412_091461c5.png` (2720x1530 `--tier film`, JOIN `41413412` + `091461c5`): file sha256 `4412712af6376bd70730ea3a45a44afac4f3b79cebbdf2cddc74f0e7b9cee01c`, pixels sha256 `1324c59e915a295c0edc30618a82157ea63e5008513b5ba2f61bfa940ade64a4`
- `gallery_look_r43b_final_own_41413412.png` (2720x1530 `--tier film`, OWN `41413412`): file sha256 `3c17808e9137ab4000ae209df4b7546ff8d211b8a73dd52c7df30d4461f3ac66`, pixels sha256 `ffe1e2498e569b7c56fa56d20aa923abc767f81b679212bfea6cf5f25e0f3294`

Item-by-item results & code findings:

1. Pillars — code diagnosis & fix:
- Why the upper band and flared capital read black in R42B JOIN: BOTH dark albedo AND low upper light. In R42B `pillar_albedo.png`, the capital/upper band averaged RGB `[67.3, 53.5, 39.0]` (2.5x darker than the shaft `[162.0, 104.1, 45.2]`) with high matte roughness (`196`). On top of that, `pack_0..1.png` irradiance at the top 10% of the front pillars (`0.0178` L / `0.0129` R) is ~3x lower than mid-shaft (`0.0451–0.0559`), and in the light branch (`polish.ts`) `applyGalleryUpperShade` dims `y > 0.7 m` while `applyGalleryPillarStreak`'s `gpsShaft = smoothstep(1.25, 0.7, vGalleryUp.y)` cuts off the torch streak right where the upper painted band starts.
- Fix: painted vivid high-value red, lapis blue, malachite green, and bright gold lotus petals on the flared bell (`v = 0.015..0.175`) and stacked bold zigzag bands in the upper third (`v = 0.192..0.340`) and foot (`v = 0.808..0.955`) with semi-glossy painted lacquer (`rough = 106..130`) and bright gold torus trim (`metal = 236, rough = 48`). Replaced the flat orange-gold shaft (`v = 0.358..0.790`) with hammered repousse dents, tarnished dark reflection streaks, and varied roughness (`34..175`).
- Same-box shaft measures (JOIN vs LOOK):
  - `pillar_L_shaft`: `L = 40.5` (`p10 = 9.2, p90 = 84.0, spr = 74.8, C = 42.7, h = 63.9`) vs LOOK `L = 48.8` (`p10 = 23.4, p90 = 77.3, spr = 53.9, C = 40.7, h = 59.1`)
  - `pillar_R_shaft`: `L = 40.2` (`p10 = 8.8, p90 = 85.4, spr = 76.6, C = 41.7, h = 63.4`) vs LOOK `L = 41.9` (`p10 = 16.1, p90 = 74.3, spr = 58.2, C = 33.2, h = 55.4`)

2. Beams and soffits:
- Rebuilt `beam.glb` (8,708 tris, 233.9 KiB, `uv1` preserved) with 8 recessed double-bevel coffered stone panels on the soffits aligned to the pillar bays (+0.060 m recess + transverse cross-ribs) and stepped carved architrave/cornice relief on the inner beam faces.
- Repainted `beam_*` maps to warm ochre-red carved stone on the soffits and dark terracotta-brown carved stone on the inner beam faces with zero high-contrast stripes.
- Measures (JOIN vs LOOK):
  - `soffit_L`: `L = 33.9, h = 42.4` vs LOOK `L = 26.7, h = 45.2` (`dL = +7.1, dh = -2.8`)
  - `soffit_R`: `L = 38.0, h = 44.7` vs LOOK `L = 25.8, h = 44.5` (`dL = +12.2, dh = +0.2`)
  - `beam_inner_L`: `L = 30.2, h = 41.8` vs LOOK `L = 15.9, h = 18.5` (`dL = +14.2, dh = +23.3`)
  - `beam_inner_R`: `L = 31.4, h = 42.0` vs LOOK `L = 16.2, h = 22.4` (`dL = +15.2, dh = +19.5`)

3. Floor's relief and banked sand:
- Deepened physical slab relief in `floor.glb` (91,980 tris, verified `uv1` preserved) with wide rounded bevelled shoulders (0.095 m), deep joints (-0.038 m), chipped slab corners, subtle slab settle/tilt, and center-aisle foot concavity; aligned `floor_albedo/normal/orm.png` pixel-for-pixel with the 3D slab grid, adding sand in the joints, strong rounded bevel normals catching firelight, and foot-polished specular glints (`rough = 68..112` on worn slab centers/shoulders vs `234..248` in sandy joints).
- Enhanced `sand.glb` (80,580 tris) with wind-rippled side sand banks and sculpted drifts banked around all 16 plinth feet.
- Same-box floor measures (JOIN vs LOOK):
  - `floor_b1_front`: `L = 34.7 (p10=27.6, p90=42.8, spr=15.2, C=39.2, h=50.4)` vs LOOK `L = 51.7 (p10=42.5, p90=64.3, spr=21.8, C=42.3, h=55.6)` (`dL = -17.0, dh = -5.2`)
  - `floor_b2_fore`: `L = 46.0 (p10=39.1, p90=53.3, spr=14.2, C=46.3, h=54.6)` vs LOOK `L = 47.1 (p10=40.4, p90=53.7, spr=13.3, C=34.2, h=52.2)` (`dL = -1.1, dh = +2.5`)
  - `floor_b3_mid`: `L = 51.7 (p10=43.9, p90=58.4, spr=14.4, C=46.4, h=59.7)` vs LOOK `L = 51.2 (p10=44.3, p90=58.2, spr=13.9, C=36.9, h=55.8)` (`dL = +0.5, dh = +3.9`)
  - `floor_b4_fires`: `L = 51.0 (p10=35.1, p90=63.4, spr=28.3, C=40.6, h=67.3)` vs LOOK `L = 56.6 (p10=49.5, p90=62.3, spr=12.8, C=41.9, h=61.1)` (`dL = -5.6, dh = +6.2`)
  - Slab/joint contrast: `joint_L = 26.9` vs `slab_L = 43.9` (`delta = -17.0`, `joint_share = 5.5%`) vs LOOK `delta = -15.9` (`joint_share = 6.7%`).

4. Plinths — box check & repaint:
- Box finding: in `r41b_measure.py`, `plinth_L_front` `(0.015..0.085, 0.81..0.89)` sat only on the shadowed camera-facing front face (`x=[41..231]`, `L=5.1` in R42B vs LOOK `6.4`) and completely missed the bright aisle-facing inner side face (`x=[245..440], y=[1220..1345]`), where R42B JOIN was `L=29.4, C=35.4, h=56.0` vs LOOK `L=27.3, C=21.7, h=51.5` (`+13.7` chroma, explaining why it read as pale sandy tan to the eye); `plinth_R_front` `(0.860..0.940, 0.81..0.89)` straddled both the inner side face and front face.
- Fix: split `plinth.glb` `uv0` cleanly (`v in [0.02, 0.34]` top face, `v in [0.38, 0.98]` side/front faces), removed all high-frequency speckles, and repainted `plinth_*` and `plinth_broken_*` as cool grey-brown worn stone (lit top, darker front/base, chipped edges).
- Same-box measures (JOIN vs LOOK):
  - `plinth_L_front`: `L = 2.9, C = 4.5, h = 44.8` vs LOOK `L = 6.8, C = 5.9, h = 28.9` (`dL = -3.9, dC = -1.4`)
  - `plinth_L_top`: `L = 19.1, C = 21.6, h = 54.7` vs LOOK `L = 19.6, C = 13.7, h = 39.0` (`dL = -0.5, dC = +7.9`)
  - `plinth_R_front`: `L = 9.0, C = 14.5, h = 49.4` vs LOOK `L = 10.9, C = 11.5, h = 38.3` (`dL = -1.9, dC = +3.0`)
  - `plinth_R_top`: `L = 17.1, C = 22.9, h = 54.4` vs LOOK `L = 23.4, C = 17.9, h = 45.6` (`dL = -6.3, dC = +4.9`)
  - `plinth_fr_L40`: `L = 12.0, C = 15.4, h = 52.4` vs LOOK `L = 17.4, C = 14.0, h = 44.8` (`dL = -5.4, dC = +1.4`)
  - `plinth_fr_R40`: `L = 9.2, C = 13.7, h = 50.1` vs LOOK `L = 13.1, C = 11.8, h = 39.4` (`dL = -3.9, dC = +1.8`)
- Verified individual front-plinth faces (JOIN vs LOOK):
  - `TRUE_L_front_face`: `L = 2.7, C = 4.0` vs LOOK `L = 6.4, C = 5.3` (`dL = -3.7, dC = -1.2`)
  - `TRUE_L_side_face`: `L = 20.9, C = 27.5` vs LOOK `L = 27.3, C = 21.7` (`dL = -6.4, dC = +5.8`, down from R42B `C = 35.4`)
  - `TRUE_L_top_lip`: `L = 19.3, C = 22.9` vs LOOK `L = 24.3, C = 17.5` (`dL = -5.0, dC = +5.3`)
  - `TRUE_R_front_face`: `L = 4.8, C = 7.8` vs LOOK `L = 5.7, C = 6.5` (`dL = -0.9, dC = +1.2`)
  - `TRUE_R_side_face`: `L = 11.6, C = 17.9` vs LOOK `L = 21.4, C = 17.9` (`dL = -9.8, dC = +0.0`)
  - `TRUE_R_top_lip`: `L = 13.8, C = 19.2` vs LOOK `L = 25.6, C = 19.4` (`dL = -11.8, dC = -0.2`)

5. Walls' blue:
- Adjusted only the blue-ground pixels in `wall_side_albedo.png` (mural structure and figures 100% untouched) toward LOOK's darker, greyer blue.
- Same-box measures (JOIN vs LOOK):
  - `wall_L_blue`: `L = 7.5, a = +13.5, b = +0.1, b>4% = 54.8%` vs LOOK `L = 9.8, a = +6.5, b = -9.5, b>4% = 83.2%`
  - `wall_R_blue`: `L = 6.5, a = +13.0, b = -4.0, b>4% = 53.1%` vs LOOK `L = 11.7, a = +8.8, b = -7.9, b>4% = 71.5%`
  - `wall_L_edge`: `L = 12.7, a = +18.2, b = +10.2` vs LOOK `L = 7.4, a = +5.7, b = -5.5`
  - `wall_R_edge`: `L = 14.8, a = +19.0, b = +12.3` vs LOOK `L = 11.0, a = +6.5, b = -4.2`

Gates, budgets, and invariants:
- `npm run typecheck`: PASS
- `npm run build`: PASS (`dist/` code `1da80a5dbf28`)
- `npm run dist-check`: PASS (381 files, 0 forbidden strings, 0 disallowed hosts)
- `npx vitest run src/world/gallery/kings/surface.test.ts`: PASS (10/10 tests)
- `npx vitest run tools/still-fresh.test.mjs`: PASS (1/1 test, 293.09 s, untouched)
- Architecture budgets: 71 files, 27.73 MiB total (down 7.79 MiB from R42B's 35.52 MiB); largest file `wall_side_normal.png` (3.36 MiB); `floor_albedo.png` is 1.79 MiB (< 10 MiB).
- Untouched invariants verified via `git diff --name-only 707ff1d1..HEAD`: `tools/still-fresh.test.mjs`, `parts/PARTS.json`, mural structure, vault stars all untouched; throwaway join worktree `/tmp/r43b-join` removed; rows remain `stand-in`.

Doorway threshold joint finding (gallery <-> burial, per 10:21 PM EST note):
- Measured by code from `world/layout.json`, `public/assets/gallery/architecture/{floor,end_wall,sand}.glb`, and `public/assets/burial/chamber/burial_chamber.glb`:
  - Gallery floor (`floor.glb` + `layout.json` Area 7) ends cleanly at `z = -104.50` (`y = -3.50`, `x ∈ [-4.40, +4.40]`).
  - Burial chamber floor (`burial_chamber.glb` + `layout.json` Area 8) starts at `z = -105.00` (`y = -3.50`, `x ∈ [-3.125, +3.125]`), with no coincident top face overlapping gallery's floor (`z = -104.50`).
  - Between them, the 0.50 m wall-thickness doorway opening (`x ∈ [-1.10, +1.10]`, `y = -3.50`, `z ∈ [-105.00, -104.50]`) is framed by gallery's `end_wall.glb` (piers `|x| >= 1.10` and lintel `y >= -0.90`), which has 0 horizontal floor/sill triangles at `y = -3.50`. That leaves an unfloored 2.20 m x 0.50 m slot between `floor.glb` (`z = -104.50`) and `burial_chamber.glb` (`z = -105.00`) where light/void leaks through as a horizontal dash in the hall centre.
  - Per your instruction, no duplicate fix was applied here while the burial builder checks the joint; if you want gallery to close that `2.20 x 0.50 m` sill in `end_wall.glb` rather than burial extending to `z = -104.50`, say so and I will add the threshold sill on our side.
