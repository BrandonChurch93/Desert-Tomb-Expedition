# Round 58B — Combined Rough Walking Geometry (R55B) + Local Bay 1 Sand Edge (R57B)

Completed: 2026-12-06 07:03 AM MT (well ahead of the 08:40 AM MT limit).

## Branches & Preserved Originals

- **R58B code branch**: `agent/gallery-r58b-combined` @ `1312744bbd1281fca838cd4bd3ee32651b85c4cd` (branched off `origin/main` @ `a4468e49`; typecheck, 69/69 gallery tests, and `npm run build` green).
- **R58B proof branch**: `agent/gallery-r58b-proofs` (this branch; all images unmarked).
- **Verified reference originals (unchanged)**:
  - `Look-Pick.png` (`fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`)
  - `kit/04-LOOK.md` (`5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`)
- **Prior branches kept intact (untouched)**:
  - R55B: `agent/gallery-r55b-rough-opt` (`8822a12b1caa410a4d88758e4870d5131fc98e23`), `agent/gallery-r55b-proofs` (`962ca1436427311c05d6fb138c250a3efc208546`)
  - R56B: `agent/gallery-r56b-sand-tongues` (`ad6432ecd07ba3d4b6717635e16e2c90761085a3`), `agent/gallery-r56b-proofs` (`87df7df5649567f61168dc1c3f26414853579b3a`)
  - R57B: `agent/gallery-r57b-rough-contact` (`fad54b7bc200cac88476bfe8a74444f900720e36`), `agent/gallery-r57b-proofs` (`746c7d7eb150be043123e49cc1b1765a0a6b92d3`)

## Passing-Base Visual Judgment & One Localized Refinement

- **Raw combination (`r58b_v0`, preserved in `r58b/failures/`)**: Combining R55B's distance-switched rough king LOD (`roughLod.ts`) with R57B's zero-extra-draw-call Bay 1 contact (`nearBaseContact.ts`) kept Left 1's uneven pockets intact as you pass (`r58b_v0_passing_left.png`), but judging Right 1 as you pass (`r58b_v0_passing_right.png`) showed that Right 1's aisle-facing lower edge still read too close to a straight exposed corner because R57B had no aisle pocket on Right 1, and both front-aisle tips showed a small corner notch.
- **One localized refinement (`r58b_v1`, current `agent/gallery-r58b-combined`)**: Added one asymmetric Right 1 mid-aisle pocket (`R3_aisle_mid_pocket`, anchored at `z = -75.26` vs Left 1's `L3` at `z = -75.54`, `reachM = 0.34`, `peakRiseM = 0.068`, `+64` tris, `+0` draw calls) and slightly softened `L1`/`R1` front-aisle corner wrap (`tuckInM = 0.16`, `spanM = 0.94`).
- **Passing judgment on `r58b_v1`**: On both Left 1 (`r58b/originals/passing_left.png`) and Right 1 (`r58b/originals/passing_right.png`), sand now gathers in genuinely asymmetric, uneven pockets against worn stone — neither a uniform ring nor a straight corner — with exposed worn lower stone visible between pockets on both sides.
- **Ordinary-speed 1.65 m walking (`r58b/motion/r58b_v1_walk_165m_18fps.mp4`, `960x540 @ 18 fps`, 90 frames = 5.00 s; strip `r58b/motion/r58b_v1_walk_6frame_strip.png`)**: Smooth walking from entry past Right 1 and Left 1 to reverse look-back with zero floating sand strips, zero z-fighting, zero king LOD pops, and `259,782–826,924` tris (`66–250` draw calls).

## Controls & Live Switch Back to Film

- **Existing film view unchanged**: `gallery_look_film` renders at `1,138,724` tris and `251` draw calls — exact match to `origin/main` (`mean_abs_diff = 0.000001`, `max_abs_diff = 1`, `0.0002%` pixels changed).
- **Live runtime `rough -> film -> rough` switch (`r58b/switch_check/`)**:
  - `01_rough_initial.png`: `832,034` tris, `251` calls.
  - `02_switched_to_film.png` (after `setTier('film')`): `1,138,724` tris, `251` calls (`mean_abs_diff = 0.000008` vs `installed` film).
  - `03_switched_back_rough.png` (after `setTier('rough')`): `832,034` tris, `251` calls (`mean_abs_diff = 0.000000`, `max_abs_diff = 0` vs `01_rough_initial.png`).
- **Reverse look-back & neighboring Bay 2–4 control (`r58b/comparisons/r58b_controls_reverse_bay2_film.png`)**: Bay 1 rear corners sit cleanly in sand (the entrance-wall doorway void behind the entrance is pre-existing on `installed/reverse_lookback.png`), and Bays 2–8, broken Bay 3 plinth/rubble, statues, torches, and room lighting are untouched.

## Rough Cost Breakdown (Incremental vs Each Parent & Overall vs Installed, 1280×720)

Draw calls are **+0 across every single view and every comparison**.

| View | Installed | R55B parent | R57B parent | R58B v0 (raw) | R58B v1 (final) | Incr: R58B v1 vs R55B | Incr: R58B v1 vs R57B | Incr: v1 vs v0 | Overall: R58B v1 vs Installed | Calls |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `gallery_look_rough` | 1,138,724 | 830,810 | 1,139,884 | 831,970 | 832,034 | +1,224 | -307,850 | +64 | -306,690 (-26.93%) | 251 (+0) |
| `entry_walk` | 1,133,614 | 825,700 | 1,134,774 | 826,860 | 826,924 | +1,224 | -307,850 | +64 | -306,690 (-27.05%) | 250 (+0) |
| `side_left` | 361,316 | 323,552 | 362,476 | 324,712 | 324,776 | +1,224 | -37,700 | +64 | -36,540 (-10.11%) | 75 (+0) |
| `side_right` | 487,678 | 400,937 | 488,838 | 402,097 | 402,161 | +1,224 | -86,677 | +64 | -85,517 (-17.54%) | 75 (+0) |
| `passing_left` | 258,560 | 258,560 | 259,720 | 259,720 | 259,784 | +1,224 | +64 | +64 | +1,224 (+0.47%) | 67 (+0) |
| `passing_right` | 323,580 | 323,580 | 324,740 | 324,740 | 324,804 | +1,224 | +64 | +64 | +1,224 (+0.38%) | 63 (+0) |
| `reverse_lookback` | 360,103 | 360,103 | 361,263 | 361,263 | 361,327 | +1,224 | +64 | +64 | +1,224 (+0.34%) | 154 (+0) |
| `control_bay2_far` | 966,334 | 782,925 | 967,494 | 784,085 | 784,149 | +1,224 | -183,345 | +64 | -182,185 (-18.85%) | 223 (+0) |

## Proof Index (Unmarked)

- `r58b/comparisons/r58b_vs_r55b_entry_and_passing.png` — R55B (left) vs R58B v1 (right): `entry_walk`, `passing_left`, `passing_right`.
- `r58b/comparisons/r58b_vs_r57b_entry_and_passing.png` — R57B (left) vs R58B v1 (right): `entry_walk`, `passing_left`, `passing_right`.
- `r58b/comparisons/r58b_v0_vs_v1_passing_both.png` — Preserved raw `r58b_v0` failure (left) vs refined `r58b_v1` (right): `passing_left`, `passing_right`.
- `r58b/comparisons/r58b_vs_installed_sides.png` — `installed` (left) vs R58B v1 (right): `side_left`, `side_right`.
- `r58b/comparisons/r58b_controls_reverse_bay2_film.png` — `installed` (left) vs R58B v1 (right): `reverse_lookback`, `control_bay2_far`, live `02_switched_to_film`.
- `r58b/motion/r58b_v1_walk_165m_18fps.mp4` + `r58b/motion/r58b_v1_walk_6frame_strip.png` — Ordinary-speed 1.65 m walk.
- `r58b/failures/` — Preserved `r58b_v0` passing/side stills (`r58b_v0_passing_left.png`, `r58b_v0_passing_right.png`, `r58b_v0_side_left.png`, `r58b_v0_side_right.png`).
- `r58b/originals/` — All 9 `r58b_v1` 1280×720 originals plus `installed`, `r55b`, and `r57b` `passing_right` originals.
- `r58b/switch_check/` — Live single-session `rough -> film -> rough` stills and `switch_report.json`.
- `r58b/metrics.json` — Full structured metrics.
