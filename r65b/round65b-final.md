# Gallery R65B Final Report — R63B D Alone vs R63B D + Right 1 Sand Fix (v2)

Timestamp: Sunday, December 6, 2026, 11:19 AM MST (`America/Boise`)

## 1. Immutable Branches & Commits

R63B D and R64B v2 remain separate and intact. `main` was not modified.

| Role | Branch | Immutable Commit SHA | Status |
|---|---|---|---|
| Upstream baseline (`main` film control reused) | `origin/main` | `9cb5c2e918a0f2727cfc088f86805d75da88e106` | Untouched |
| R63B D alone (lighter gallery) | `agent/gallery-r63b-occluded-save` | `a8f395517af4dcaaa08a1ec60f182d950ffcbe34` | Intact, unmodified |
| R64B v2 alone (Right 1 sand fix) | `agent/gallery-r64b-right-sand` | `78c5d481f5ed3106f17d296453cd6392cc10d882` | Intact, unmodified |
| R65B v1 (failed take — double-lift / double-subdiv) | `agent/gallery-r65b-d-plus-sand` (parent) | `8d83c28fa0610ac61f543ee872cd44d4e0ed5edb` | Retained as failed take |
| R65B v2 (clean non-stacking composition) | `agent/gallery-r65b-d-plus-sand` | `d651878ebb5da1eec1f37196a07c39cbaab83d79` | Verified PASS (`typecheck` + 16/16 gallery test files / 75/75 tests) |
| R65B proofs archive | `agent/gallery-r65b-proofs` | See push SHA in delivery message (appended on `074ef3bc` -> `f7e75977` -> final) | Pushed (no force-push) |

Verified references (reused, unchanged):
- `LOOK`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
- `S08`: `52c5393d00997e1df23b66484790e74402c8ab1b3ca3eeb3439ec668a621d4ea`
- `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## 2. Verdict Summary

- **Right 1 sand notch while passing**: Gone in `D_plus_sand_v2` (`d651878e`) across the entire approach, passing, beside, and lookback sweep (confirmed in unmarked side-by-side stills `compare_matched_right1_notch_v2.png`, 6-frame motion strip `compare_clip_6frame_strip_v2.png`, and Phase 1 keyboard walk `compare_walk_D_vs_Dsand_v2.png`).
- **Failed v1 double-lift hump**: Eliminated in v2 (`compare_failed_v1_vs_v2.png`); sand meets the Right 1 plinth face smoothly without surging into the bevel.
- **Near king and torch silhouettes**: Preserved cleanly (`compare_silhouettes_and_controls_v2.png`). Right 1 silhouette differs only on the floor sand apron (`1.272%` of pixels > 8/255); Left 1 silhouette is pixel-identical (`0.000%` > 2/255).
- **Opposite base (Left 1)**: Untouched (`0.000%` of pixels > 2/255, `max_abs = 2`, `mean_abs = 0.0013`).
- **Standing `film` control**: Untouched (`0.000%` of pixels > 2/255 vs both `D_alone` and `origin/main` `9cb5c2e9`).
- **Geometry & draw-call cost on actual keyboard walk**: `+339` triangles (`547,452` vs `547,113` median; `687,014` vs `686,675` max) and `+0` draw calls (`225` median, `289` max, `207.01` mean — identical to `D_alone`).

## 3. Methodology Distinctions

### 3.1 Ordinary Play vs Initialized Camera
- **Phase 1 (Ordinary Play)**: Runs with `mode=live`, `customCamera=null`, `clock.stepped=false`, and real DOM keyboard events (`KeyW`, `KeyA`, `KeyD`, `ArrowRight`) driven by `out/work/gallery_weathering_r65b/r65b_walk_capture.mjs`. Starts in the neighbouring Key Room (Area 6) at `(0, -68.8)`, walks through the doorway into the Gallery (Area 7), passes Left 1 (`walk_03`), strafes across and approaches Right 1 (`walk_04`), passes beside Right 1 (`walk_05`), clears Right 1 (`walk_06`), turns 180° back toward the doorway (`walk_07`), and walks back toward the doorway (`walk_08`). Both `D_alone` and `D_plus_sand_v2` recorded identical trajectories (`240` frames, `15.43 m`, exact matching `(x, z, yaw)` on all 8 snapshots).
- **Phase 2 (Initialized Camera)**: Uses deterministic `still('gallery.look')` (with `setTier('film')` and `setTier('rough')`) and `setCamera` for exact pixel-diffed comparisons of the standing `film` control, standing `rough` look, Right 1 approach/passing/beside/lookback/silhouette, Left 1 opposite/silhouette, and the 36-frame `right1_pass_clip.mp4` motion sweep.

### 3.2 Software WebGL Times vs Hardware GPU Performance
All renders and walks ran in headless Chromium with SwiftShader software WebGL (`--use-angle=swiftshader`). Software frame times (`softwareDrawLiveMs`, `softwareRafDeltaMs`) reflect CPU software rasterization and **cannot** be extrapolated to hardware GPU FPS. Hardware-independent cost is measured via WebGL `triangles` and `calls` counts from `renderer.info.render`.

| Build | Mode | Walk Frames | Distance (m) | Triangles (min / med / max) | Draw Calls (min / med / max) | SwiftShader `drawLiveMs` med / p95 (software only) | SwiftShader `rafDeltaMs` med (software only) | Errors |
|---|---|---:|---:|---|---:|---:|---:|---:|
| `D_alone` (`a8f39551`) | Phase 1 ordinary play | 240 | 15.43 | 146,378 / 547,113 / 686,675 | 58 / 225 / 289 | 5.9 / 12.9 ms | 2401.3 ms | 0 |
| `D_plus_sand_v1_failed` (`8d83c28f`) | Phase 1 ordinary play | 243 | 15.38 | 149,245 / 549,980 / 689,542 | 58 / 225 / 289 | 5.4 / 11.5 ms | 2399.1 ms | 0 |
| `D_plus_sand_v2` (`d651878e`) | Phase 1 ordinary play | 240 | 15.43 | 146,717 / 547,452 / 687,014 | 58 / 225 / 289 | 5.7 / 12.5 ms | 2472.8 ms | 0 |

Delta (`D_plus_sand_v2` minus `D_alone`): **+339 triangles** (compared to `+2,867` in failed v1), **+0 draw calls**, **0 runtime/console errors**.

## 4. Phase 2 Pixel Diffs (Initialized-Camera Controls)

### 4.1 `D_plus_sand_v2` (`d651878e`) vs `D_alone` (`a8f39551`)

| Matched Still | Mean Abs Diff (/255) | Max Abs Diff (/255) | Pixels > 2/255 | Pixels > 8/255 | Assessment |
|---|---:|---:|---:|---:|---|
| `matched_standing_look_film.png` | 0.0000 | 11 | 0.000% | 0.000% | Standing `film` control untouched |
| `matched_left1_opposite.png` | 0.0013 | 2 | 0.000% | 0.000% | Opposite base (Left 1) untouched |
| `matched_left1_silhouette.png` | 0.0005 | 2 | 0.000% | 0.000% | Left 1 king & torch silhouette untouched |
| `matched_standing_look_rough.png` | 0.2260 | 167 | 3.211% | 1.170% | Localized to Right 1 rough sand apron |
| `matched_right1_silhouette.png` | 0.2638 | 108 | 3.515% | 1.272% | Near right king & torch silhouettes intact; floor sand apron smoothed |
| `matched_right1_approach.png` | 0.8068 | 124 | 11.291% | 4.703% | Angular notch softened on approach |
| `matched_right1_passing.png` | 0.7757 | 150 | 12.676% | 5.223% | Angular notch gone while passing |
| `matched_right1_beside.png` | 1.1030 | 118 | 13.205% | 5.839% | Sand apron feathered beside Right 1; no hump |
| `matched_right1_lookback.png` | 0.3780 | 86 | 5.711% | 2.023% | Clean sand-to-stone transition looking back |

### 4.2 Standing `film` Control vs `origin/main` (`9cb5c2e9`)

| Comparison | Mean Abs Diff (/255) | Max Abs Diff (/255) | Pixels > 2/255 | Pixels > 8/255 |
|---|---:|---:|---:|---:|
| `D_alone` `film` vs `origin/main` `film` | 0.0000 | 1 | 0.000% | 0.000% |
| `D_plus_sand_v2` `film` vs `origin/main` `film` | 0.0000 | 11 | 0.000% | 0.000% |
| `D_alone` `film` vs `D_plus_sand_v2` `film` | 0.0000 | 11 | 0.000% | 0.000% |

## 5. Observed Faults vs Proposed Remedies

1. **Observed fault — R65B v1 double-subdivision and double-lift sand hump (RESOLVED in v2, failed take retained)**:
   - Fault: In v1 (`8d83c28fa0610ac61f543ee872cd44d4e0ed5edb`), running `buildRight1SandEdgeGeometry` on top of R63B D's `buildDeformedBay1SandGeometry` subdivided Right 1 twice (`+2,867` tris) and stacked two vertical sand lifts, producing a visible brown sand hump surging up Right 1's front-left plinth bevel (`r65b/D_plus_sand_v1_failed_double_lift/`, visible in middle column of `compare_failed_v1_vs_v2.png`).
   - Remedy (implemented in v2 `d651878e`): Added optional `skipRight1 = false` to `buildDeformedBay1SandGeometry` in `src/world/gallery/architecture/nearBaseContact.ts` and passed `skipRight1 = true` from `src/world/gallery/architecture/loader.ts` so Left 1 keeps D's exact deformation and Right 1 runs `buildRight1SandEdgeGeometry` once. Verified clean in v2 (`+339` tris, hump gone).

2. **Observed fault — Phase 2 harness `film` control switch (RESOLVED in harness)**:
   - Fault: Calling `setTier('film')` followed by `setDiagnostic('gallery.look')` did not forward `setTier('film')` to `galleryUnit`, causing the initial v1 `matched_standing_look_film.png` to capture `rough`.
   - Remedy (implemented in `r65b_walk_capture.mjs`): Switched to `still('gallery.look')` after `setTier('film')` and refreshed `D_alone` Phase 2. Verified `0.000%` > 2/255 against `origin/main` `9cb5c2e9`.

3. **Observed pre-existing fault — Missing/culled Gallery south/doorway back wall when looking `+Z` toward Key Room (NOT introduced by R64B/R65B; NOT modified in this round)**:
   - Fault: On `walk_07_turnback_both_bases.png`, `walk_08_doorway_return.png`, and the far-right edge of `matched_right1_passing.png` / `matched_right1_lookback.png`, the Gallery's south wall framing the Key Room doorway is missing/culled into bright beige void. This occurs identically in both `D_alone` (`a8f39551`) and `D_plus_sand_v2` (`d651878e`).
   - Proposed remedy (out of scope for R65B; do not conflate with the Right 1 sand fix): In a dedicated follow-up round, inspect the Gallery south-wall mesh face winding / `DoubleSide` material setting and Key Room <-> Gallery portal culling around `z ≈ -71.5`.

## 6. Key Proof Artifacts & SHA-256 Checksums

All files below are archived under `r65b/` on `agent/gallery-r65b-proofs` (unmarked side-by-side panels contain no grids, cells, rulers, or lines):

- `r65b/D_alone/live_walk_metrics.json`: `af1d9d2b764dac740a326cb67d378d3799fff54b56eed1b51359f33ca43f5418`
- `r65b/D_alone/matched_manifest.json`: `73f3a8f7a8879276f45797825118e09f6c3c0af200c1825a7dbbbb8edee4984b`
- `r65b/D_alone/right1_pass_clip.mp4`: `d2092d22d76123f57283edb54b4254c5801d8735eee316d58b01fe7818769051`
- `r65b/D_alone/matched_standing_look_film.png`: `6ca77079528c551ac622bb7c76320e8c4b9f09274a6a8c9373536694b9b07b60`
- `r65b/D_alone/matched_right1_beside.png`: `370daacf794d65ae484b1d23c030f258aedf5ea655a1a73d2b9aa30a21e4271b`
- `r65b/D_alone/matched_left1_opposite.png`: `7c188fe007b22e716e07c42c454f875803900fa8f8e3dfc8f89f1f0db6b7506e`
- `r65b/D_plus_sand_v2/live_walk_metrics.json`: `20219ca1511ef4011a171f0a4d0b0d3595a43297fe276ad2275ac02bd69a0e58`
- `r65b/D_plus_sand_v2/matched_manifest.json`: `a3888724585e22bd586710fd7eaac990ae12a101ebee5ce6c48e5c3cb3e432c2`
- `r65b/D_plus_sand_v2/right1_pass_clip.mp4`: `c6d3ad6db7143784f3e8262e6bdf24d240ae77ffdd271f655be3df807c5c4656`
- `r65b/D_plus_sand_v2/matched_standing_look_film.png`: `c744dba056eba81b491522093d30dda1ac8d7da229b5de5007ef6065ef355975`
- `r65b/D_plus_sand_v2/matched_right1_beside.png`: `80b08dee0200bbb3f2c6c32d129edee92137d93520c3a95bfa9750a5440c30ea`
- `r65b/D_plus_sand_v2/matched_left1_opposite.png`: `d11e341d70896ac7c4f0a17b2e4099b1f3b7edf3b21d39fe56a654dcc7327db9`
- `r65b/comparisons_v2/compare_walk_D_vs_Dsand_v2.png`: `a1ac674182ff9d7c0b84fcd44fd2eb1aa324fa953b0411f6b6ad26fd23bc638e`
- `r65b/comparisons_v2/compare_matched_right1_notch_v2.png`: `9ba500300f37404a6b9d0d9def9a2a0d6de39178d7ecd3c1cfcbef3d42f57ce8`
- `r65b/comparisons_v2/compare_silhouettes_and_controls_v2.png`: `f4f3a0d5d6ca41d1f2f1bbe424c83c289951ad1de2fd533acb5d9318882923fc`
- `r65b/comparisons_v2/compare_failed_v1_vs_v2.png`: `b089de984b27f3286963d68d018988f113db4b98a0445216529cf671d51eb7ae`
- `r65b/comparisons_v2/compare_clip_6frame_strip_v2.png`: `e01ed7094067c0c4ac0cb13871c1702ab6804e5047378d45d848343562c416b3`
- Retained failed v1 take: `r65b/D_plus_sand_v1_failed_double_lift/` and `r65b/comparisons_v1/` (archived in Checkpoint 2 `f7e75977`).
