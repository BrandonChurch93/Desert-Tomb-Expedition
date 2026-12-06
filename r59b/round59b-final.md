# Round 59B — Distance-Only Rough Geometry Reduction & 4-Way Comparison

Completed: 2026-12-06 07:22 AM MT (101 min ahead of the 09:03 AM MT limit).

## Branches & Preserved Originals

- **R59B code branch**: `agent/gallery-r59b-distance-opt` @ `6f3ce0d3b85971f6eeb3541f58c9155b9f395030` (branched off `agent/gallery-r58b-combined` @ `1312744bbd1281fca838cd4bd3ee32651b85c4cd`; `npm run typecheck`, `70/70` gallery tests, and `npm run build` green).
- **R59B proof branch**: `agent/gallery-r59b-proofs` (this branch; all images unmarked).
- **Preserved intact (untouched)**:
  - R58B: `agent/gallery-r58b-combined` (`1312744bbd1281fca838cd4bd3ee32651b85c4cd`), `agent/gallery-r58b-proofs` (`08f5f47c736b405da8041d328e0a2429b3b20bb4`)
  - R55B/R56B/R57B code & proof branches at their exact original commits
  - `Look-Pick.png` (`fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`) and `kit/04-LOOK.md` (`5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`)

## Largest Visible Cost Contributors in the Long Gallery (`entry_walk` on R58B, `826,924` rough tris)

1. **16 sculpted gallery kings — `573,128` tris (`69.3%` of `entry_walk`)**:
   - Bay 1 (`left_1`, `right_1`, `5.4 m`, pinned full): `154,514` tris
   - Bay 2 (`left_2`, `right_2`, `8.4 m`, brightly lit): `90,664` tris
   - Bay 3 (`left_3`, `right_3`, `11.7 m`, brightly lit): `98,674` tris
   - Bay 4 (`left_4`, `right_4`, `15.1 m` — missed R55B's `15.5 m` cutoff by `0.4 m`): `97,408` tris
   - Bays 5–8 (`8` kings in the dark far corridor, `18.5–28.9 m`, R55B LOD1 @ `0.032 m`): `131,868` tris (`~16.5k` tris each)
2. **Gallery architecture — `~88,500` tris (`10.7%`)**: 18 pillars (`54,720`), 2 beams (`17,416`), 16 torches (`9,344`), broken plinth (`2,020`), sand + Bay 1 tongues (`2,106`), 15 plinths (`~1,290`), cobwebs (`960`).
3. **Adjacent/occluded & room-culled visibility (`roomVisibility: ["pillars","bridge","keyroom","gallery","burial"]`) — `~165,300` tris (`20.0%`)**, including the occluded burial chamber behind the solid gallery end wall (`41,220` GLB tris) plus scorpion/rubble/dust.

## Isolated One Distance-Only Geometry Reduction (`src/world/gallery/kings/roughLod.ts`)

- Added a **two-tier distance king LOD** strictly in `rough` play (zero change to `film`, zero change to near bases, zero light/camera/texture/sound change):
  - **LOD1** (`cellSizeM = 0.032 m`, `farSwitchM = 14.2 m`, `nearSwitchM = 12.8 m`): picks up dim Bay 4 (`15.1 m` at entry) while keeping brightly lit Bays 1, 2, and 3 at 100% full sculpt.
  - **LOD2** (`deepCellSizeM = 0.078 m`, `deepFarSwitchM = 17.8 m`, `deepNearSwitchM = 16.2 m`): simplifies dark, crowded far Bays 5–8 (`18.5–28.9 m` at entry), preserving their dark outer silhouettes while upgrading smoothly through `LOD2 -> LOD1 -> LOD0` with hysteresis as the viewer walks forward.

## What the Viewer Sees (4-Way Unmarked Comparisons & Walking Switch)

- **Entry (`r59b/comparisons/r59b_4way_entry_walk.png`)**: `R59B v1` (BL) is visually indistinguishable from `R58B` (TR) across Bay 1–3, the front-right base, and the far crowded silhouette (`mean_abs_diff = 0.01965`, `99.86%` of pixels within `<=4/255`). By contrast, `R59B too-cheap` (BR, `cellSizeM = 0.16, farSwitchM = 7.5 m`) cracks open brightly lit Bay 2 Left (`King 6`), Bay 2 Right (`King 2`), and Bay 3 Left (`King 3`) with black seams and torn limbs.
- **Far bay (`r59b/comparisons/r59b_4way_control_bay2_far.png`)**: `R59B v1` (BL) holds Bay 3, Bay 4, and the dark far silhouettes clean (`mean_abs_diff = 0.00226`, `99.98%` identical to `R58B`), while `too-cheap` (BR) tears open Bay 4 Left (`King 8`) and Bay 4 Right (`King 5`) right beside the torch.
- **Both passing sides & front-right notch (`r59b/comparisons/r59b_4way_passing_left.png`, `r59b_4way_passing_right.png`)**: `R59B v1` is bit-stable against `R58B` (`0.0000%` pixels `>4` diff, `+0` tris) — zero blind reduction at the near bases; the small front-right corner crease where `R1` meets the chamfered lower corner is visible identically on `R58B` and `R59B v1` and clearly separated from unchanged `main`'s straight box-cut corner.
- **Actual walking switch & look-back (`r59b/motion/r59b_v1_walk_switch_lookback_18fps.mp4`, `960x540 @ 18 fps`, 90 frames; strip `r59b_v1_walk_switch_6frame_strip.png`)**: Walking from `z = -71.2` to `-82.0` crosses both `LOD2 -> LOD1` and `LOD1 -> LOD0` thresholds with zero visible popping, and turning around to look back toward Bay 1–2 (`z = -79.4`) keeps statues and near bases stable (`335,275–747,993` tris, `154–251` calls).
- **Live switch back to `film` (`r59b/switch_check/`, `r59b/comparisons/r59b_film_switch_control.png`)**:
  - `01_rough_initial`: `677,478` tris, `251` calls
  - `02_switched_to_film`: `1,138,724` tris, `251` calls (`mean_abs_diff = 0.000009` vs unchanged `main` film)
  - `03_switched_back_rough`: `677,478` tris, `251` calls (`mean_abs_diff = 0.000000`, `max_abs_diff = 0` exact restoration)

## Rough Cost Breakdown (Incremental vs R58B & Overall vs Unchanged `main`, 1280×720)

Draw calls are **+0 across every view and every comparison**.

| View | Unchanged `main` | R58B | R59B v1 | R59B too-cheap (poor) | Incr: R59B v1 vs R58B | Overall: R59B v1 vs `main` | Calls |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gallery_look_rough` | 1,138,724 | 832,034 | 677,478 | 435,568 | -154,556 (-18.58%) | -461,246 (-40.51%) | 251 (+0) |
| `entry_walk` | 1,133,614 | 826,924 | 672,368 | 430,458 | -154,556 (-18.69%) | -461,246 (-40.69%) | 250 (+0) |
| `side_left` | 361,316 | 324,776 | 324,776 | 220,097 | +0 (0.00%) | -36,540 (-10.11%) | 75 (+0) |
| `side_right` | 487,678 | 402,161 | 402,161 | 286,752 | +0 (0.00%) | -85,517 (-17.54%) | 75 (+0) |
| `passing_left` | 258,560 | 259,784 | 259,784 | 217,577 | +0 (0.00%) | +1,224 (+0.47%) | 67 (+0) |
| `passing_right` | 323,580 | 324,804 | 324,804 | 268,565 | +0 (0.00%) | +1,224 (+0.38%) | 63 (+0) |
| `reverse_lookback` | 360,103 | 361,327 | 361,327 | 361,327 | +0 (0.00%) | +1,224 (+0.34%) | 154 (+0) |
| `control_bay2_far` | 966,334 | 784,149 | 738,920 | 448,744 | -45,229 (-5.77%) | -227,414 (-23.53%) | 223 (+0) |

(Note: Reaching the 200,000-triangle rough direction cleanly without visual defects will require future isolated work on occluded cross-room culling — e.g. `burial` behind the closed end wall — and/or authored multi-LOD king assets rather than coarser runtime clustering, which `r59b_too_cheap` proves breaks lit statue silhouettes.)
