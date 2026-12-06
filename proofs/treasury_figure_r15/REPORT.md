# Round 15 — Production Walk Verification & Isolated Lower-Hem Negative Comparison

Work branches only; nothing merged to `main`. R14 remains **unchanged** (`agent/treasury-figure-r14-port` `49fa36682a6474f91be23096b75086c63abd2473`, `agent/treasury-figure-r14-art` `423c4cb9a2b7f03aefcb6d0548caee88b905bb7d`).

## Verified References & Branches
- `S05.png` (attachment & repo original `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png`): `12e265ee3aa920b6f2beb6c162be66a9c7701579450b0d3688117ed499661ef6` (verified match)
- `04-LOOK.md` (attachment & repo original `kit/04-LOOK.md`): `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (verified match)
- Unit sheet read: `kit/sheets/treasury.md`
- Base `origin/main` build: `5a5d81f4`
- Preserved R15 rejected art branch/commit: `agent/treasury-figure-r15-art` (`45c177204b105661ce3dc1925fe31ba5ffbd844f`) — `pipeline/blender/treasury/build_treasury_figure_r15.py`
- Unchanged R14 port branch/commit: `agent/treasury-figure-r14-port` (`49fa36682a6474f91be23096b75086c63abd2473`)

## Production Walk Driver Ticks & Camera Transforms (`window.__DTE__`, seed 1922, 60 Hz, carried torch active)
Captured directly from the actual production walk (`Engine.stepBlockoutAutopilot` / `buildFullRouteScript({ includeTreasury: true, escapeRun: true })`) with zero separate `evalPath` reconstruction.

| Beat | Tick | Area / State | Camera Pos `[x, eyeY, z]` (m) | Camera Rot YXZ `[pitch, yaw, roll]` (rad) | Chest / Jewel / Wall | Torch |
| --- | ---: | --- | --- | --- | --- | --- |
| `00_doorway` (Doorway threshold into treasury) | `9242` | `4` / `pillars_lit` | `[5.3, -1.85, -39.75]` | `[-0.1, -1.5708, 0]` | `open=False, jewel=False, brushed=False` | lit=True (`other_hand`) |
| `01_just_in` (Just inside doorway, full figure + hem visible) | `9260` | `4` / `pillars_lit` | `[5.689, -1.85, -39.784]` | `[-0.1, -1.4834, 0]` | `open=False, jewel=False, brushed=False` | lit=True (`other_hand`) |
| `01_enter` (Entering treasury from doorway) | `9280` | `4` / `pillars_lit` | `[6.12, -1.85, -39.822]` | `[-0.1, -1.4834, 0]` | `open=False, jewel=False, brushed=False` | lit=True (`other_hand`) |
| `02_approach` (Walking past figure toward hero chest) | `9340` | `4` / `pillars_lit` | `[7.415, -1.85, -39.935]` | `[-0.1, -1.4834, 0]` | `open=False, jewel=False, brushed=False` | lit=True (`other_hand`) |
| `03_chest_pry` (Real chest interaction: pry_treasury_chest) | `9461` | `4a` / `treasury_chest_opened` | `[10, -1.85, -40.162]` | `[-0.1, -1.4834, 0]` | `open=True, jewel=False, brushed=False` | lit=True (`other_hand`) |
| `04_chest_jewel` (Real chest interaction: take_treasury_jewel) | `9762` | `4a` / `treasury_chest_opened` | `[10, -1.85, -40.162]` | `[-0.1, -1.4834, 0]` | `open=True, jewel=True, brushed=False` | lit=True (`other_hand`) |
| `05_pass_return` (Turning NW past figure toward carved wall) | `10150` | `4a` / `treasury_chest_opened` | `[9.446, -1.85, -40.459]` | `[-0.1, 1.0782, 0]` | `open=True, jewel=True, brushed=False` | lit=True (`other_hand`) |
| `06_pass_close` (Passing close to figure toward carved wall) | `10190` | `4a` / `treasury_chest_opened` | `[8.683, -1.85, -40.869]` | `[-0.1, 1.0782, 0]` | `open=True, jewel=True, brushed=False` | lit=True (`other_hand`) |
| `07_exit` (Exiting treasury back toward doorway) | `10660` | `4a` / `treasury_wall_cleared` | `[6.694, -1.85, -40.78]` | `[-0.1, 2.2073, 0]` | `open=True, jewel=True, brushed=True` | lit=True (`other_hand`) |

## Isolated Lower-Hem Trial (`r15_hem`) — Negative Comparison & Decision
- **Single isolated change tested**: On a clean derivative of R14 (`build_treasury_figure_r15.py`), sculpted one broad gravity tuck/break (`+3.2 cm` radial ridge peaking `~6 cm` above hem lip, `-2.0 cm` contact drop onto front-left instep, `427` verts adjusted, `max_displacement_mm = 18.95`) within the bottom `22 cm` of the robe skirt. Zero new stripes; pose, head, crown, shoulders, collar, wheel, chest, light, exposure, and camera held fixed.
- **Control verification (fixed everything outside figure)**: Across all 5 ticks where the figure is outside the frustum (`03_chest_pry`, `04_chest_jewel`, `05_pass_return`, `06_pass_close`, `07_exit`), R14 vs `r15_hem` are **bit-identical** (`max_diff = 0`, `px_gt5 = 0`, `mean_diff = 0.0000`).
- **Why negative**: On the actual production walk into the treasury, the figure is in frame only briefly during doorway entry (`Ticks 9242..9280`), where the carried torch handle in the walker's left hand occludes almost the entire lower robe and planted feet. In the unoccluded sliver of the lower hem beside the torch grip (`y=350..470, x=210..290`), the mean RGB delta is only `0.00` (Tick `9242`), `2.95` (Tick `9260`), and `1.02` (Tick `9280`) — not readable at walking scale — while re-running global 13k decimation perturbed `726..1179` upper-figure pixels and nudged a wall vertex to `-0.126 mm`.
- **Decision**: Record negative comparison, preserve `r15_hem` source (`45c17720`) and GLBs/receipts under `out/work/treasury_figure_r15/trials/`, skip film-tier render (cheap rough trial already resolved the question), and **leave R14 unchanged**.

## Proof Artifacts, Byte Sizes & SHA-256 Hashes
- `proofs/treasury_figure_r15/r15_first_prod_walk_installed_vs_r14.png`: `1004371` bytes | sha256 `0087250c5ab0583e81119590a090fd43ddbbd965dbb53261a21e32f5594f5287`
- `proofs/treasury_figure_r15/r15_prod_walk_full_sequence_and_hem_negative.png`: `1085347` bytes | sha256 `ae1796afd8486710038e44f1a07ad8d3ff6b05b859b4c72f4617b4b0ea443846`
- `proofs/treasury_figure_r15/prod_walk_manifest.json`: `22828` bytes | sha256 `9f94a6beb59a7493cf6608a977626628c3e2f885540c6ec38030bf513228cdc9`
- `proofs/treasury_figure_r15/r15_build_metrics.json`: `2240` bytes | sha256 `f7827c2de417a7bef33b283460b2a2117c28445b7735b47472d8f8f108dff02c`
- `proofs/treasury_figure_r15/capture_r15_prod_walk.mjs`: `4955` bytes | sha256 `ab71eb57b3245b08fe25b77ad6aeabb4207de798fa0f88550a3e3a55f6f67559`
- `out/work/treasury_figure_r15/trials/treasury_fallen_figure_r15_hem_rough_13k.glb`: `564588` bytes | sha256 `9ef38aa151324139b84c051d891d613b51dc283ec00ae82b14d8ce76cbc0710a`
- `out/work/treasury_figure_r15/trials/treasury_fallen_figure_r15_hem_film.glb`: `1166924` bytes | sha256 `ea5e8c3a5b9bead5792e98b299aafe15e46b4a20e97ccfe81cd6a5d6821593f9`
