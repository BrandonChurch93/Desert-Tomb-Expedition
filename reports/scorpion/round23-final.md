# Scorpion Round 23 Final Report

## Branches & Commits

- **Clean Script-Free Runtime Candidate**: `agent/scorpion-runtime-r23` at `7075ca03` (branched from `origin/main` `778e1d02`; strictly 8 files modified/added, zero `globalThis.__DTE_SCORPION_RIG__` diagnostic hook, zero `pipeline/` or `bpy` scripts).
- **Blender Source / Look Branch**: `agent/scorpion-look` at `737bda22` (plus this report commit).
- **Proof & Unmarked Stills Branch**: `agent/scorpion-look-proof-r23` at `64e6cb15` (all unmarked 2720x1530 stills, side-by-side comparisons, lead clearance result, and pre-fix/post-fix real-GLB triangle audits under `proof/scorpion-r23/`).
- **Shared Baseline**: `origin/main` at `778e1d02`.

## Real-GLB Triangle Clearance Audit (Zero Global Shrink)

### Reconciliation of R22 `+107 mm` Claim vs 240-Tick `emerge`

1. In Round 22 (`e670ff2e`), settled combat clearance (`+107 mm`) was measured after `300` emergence ticks, at which point `yaw` had settled to `0.0 deg`.
2. The actual game engine (`src/engine.ts`) runs `emerge` for `240` ticks (`config/showcase.json`). At `emerge` tick `239` on `e670ff2e`, `yaw` was still `+8.3 deg` because the lateral turn settled too late, rotating `scorpion_claw_palm_mesh_R` and `scorpion_claw_movable_mesh_R` into `Gold king, right 7` (`king8_right7`) across all subsequent combat ticks (`hiss`, `tail_lift`, `strike_0`, `strike_1`) and `fall` ticks `0..39`.
3. Independently replaying `e670ff2e` against all `32` `world/layout.json` plinth/king boxes and all `4` far-bay statue GLB meshes (`king3_left7`, `king4_left8`, `king8_right7`, `king3_right8`) reproduced every hit reported in the R23 addendum:
   - `emerge_240`: Layout broad AABB = 159 ticks, real triangle = 137 ticks (earliest tick 41 `scorpion_claw_palm_mesh_L` vs `Gold king, left 8`; `L0..L3` vs `Plinth, left 8` ticks 64..168; right palm/movable vs `Gold king, right 7` ticks 231..239). Real statue GLBs: broad AABB = 168 ticks (earliest tick 39), real triangle = 35 ticks (earliest tick 45 `scorpion_claw_palm_mesh_L` vs `king4_left8`; `king8_right7` ticks 233..239).
   - `hiss_60` / `tail_lift_60` / `strike0_60` / `strike1_60`: 60/60 real layout triangle hits every phase (`scorpion_claw_palm_mesh_R` / `movable_R` vs `Gold king, right 7`), and 54/56/60/34 real statue GLB triangle hits vs `king8_right7`.
   - `back_away_180`: Layout broad AABB = 179 ticks, real triangle = 166 ticks (earliest tick 0; `L3..L0` vs `Plinth, left 8`, left claw vs `king3_left7` / `king4_left8`). Real statue GLBs: broad AABB = 176 ticks (earliest tick 0), real triangle = 125 ticks (earliest tick 12 `scorpion_claw_movable_mesh_L` vs `king3_left7`).
   - `fall_120`: Layout broad AABB = 120 ticks, real triangle = 120 ticks (`scorpion_claw_palm_mesh_L` / `movable_L` drop below `Y = -2.80` into `Plinth, left 7` ticks 37..119); real statue GLBs: broad AABB = 120 ticks, real triangle = 40 ticks (ticks 0..39).

### Corrective Local Fixes on `agent/scorpion-runtime-r23` (`7075ca03`)

Without any global scale reduction (`~2.5-3.5 m` body scale and `stand-in` flags preserved):
- Corridor-centered emergence and retreat waypoints in `stepLocomotion()` (`src/creatures/scorpion.ts`) with smooth yaw settling to `0.0 deg` before tick 240.
- Local rest foot stance widths (`restFootXMag = [1.78, 2.16, 2.38, 2.44]`) to keep `L0..L3` clear of `Plinth, left 8` / `Plinth, right 8` during approach, combat, and retreat.
- Inward claw fold during `emerge`, `back_away`, and `fall` (`springSpread` clamped to `-0.75..1.05`) and ground-clamped claw drop on `fall`.

### Post-Fix Verification (`7075ca03`)

- **Lead probe (`tools/scorpion-gallery-clearance.ts` from `origin/main` `778e1d02`)**: `intersections: {}` across all 6 phases (`approach` 240, `hiss` 90, `tail lift` 90, `overhead strike` 60, `sweep strike` 60, `back away` 90; `3,429` overlapping-bound checks, `0` real triangle intersections).
- **780-tick real-GLB triangle audit (`triangle_audit.json`)**: `0 / 780` real triangle intersections against both the `32` layout boxes and the `4` real far-bay king GLB meshes across `emerge_240`, `hiss_60`, `tail_lift_60`, `strike0_60`, `strike1_60`, `back_away_180`, and `fall_120`.
- **Broad AABB vs Real Triangle Gap (`7075ca03`)**:
  - `emerge_240`: Layout broad AABB = `3` ticks (earliest tick `66`, `scorpion_claw_palm_mesh_L` vs `Gold king, right 8`) vs `0` real triangle hits; Real statue GLBs broad AABB = `10` ticks (earliest tick `65`, `scorpion_claw_palm_mesh_L` vs `king3_right8`) vs `0` real triangle hits.
  - `hiss_60` / `tail_lift_60` / `strike0_60` / `strike1_60`: Real statue GLBs broad AABB = `40 / 40 / 2 / 47` ticks (`scorpion_claw_palm_mesh_L` vs `king3_left7`, earliest ticks `20 / 0 / 0 / 4`) vs `0` real triangle hits.
  - `back_away_180` and `fall_120`: `0` broad AABB hits and `0` real triangle hits.
- **Checks**: `npm run typecheck`, `npx vitest run src/creatures/` (7/7 passed), and `npm run build` all pass cleanly on `7075ca03`.

## Graphics Pass & R22 Image Provenance

- **Baking & Material Refinements** (no hall light or exposure changes): Re-baked from `out/work/scorpion_r17/clay/scorpion_r4.blend` (`20,016` instanced tris) in `pipeline/blender/scorpion/bake_scorpion.py` (`737bda22`) and tuned in `src/creatures/scorpionLoader.ts` (`7075ca03`):
  - Articulated amber-black chitin base with warm amber-mahogany specular highlights along carapace/tail ridges, telson, and pincer tips, plus subtle dorsal plate-seam ochre dust (`S09` / `T-G` / `T-H` / `kit/04-LOOK.md`).
  - Readable overhead tail/telson and pincers under the real gallery torch lights without washing out the corridor.
  - Crisp contact shadows beneath the tucked feet on the limestone floor (`scorpionLoader.ts`).
- **Matched Unmarked Comparisons (`2720x1530` film tier, 16 samples)**:
  - `r23_baseline_vs_candidate_fit_52.png`: `origin/main` (`778e1d02`) vs `agent/scorpion-runtime-r23` (`7075ca03`) at `scorpion.fit` (`52.0 deg`).
  - `r23_s09_vs_candidate_fit_52.png`, `r23_th_vs_candidate_fit_52.png`, and `r23_tg_vs_candidate_test_54.png` (`scorpion.test` `54.0 deg`).
- **R22 Image Provenance (Pre-Tuck vs Post-Tuck)**:
  - **Predated final tuck** (`2cf1e551`, `7.0715 m` stance width): `scorpion_r22_after_port_fit_52.png` and the right half of `scorpion_r22_before_after_port_fit_52.png`.
  - **Post-tuck** (`e670ff2e`, `6.5975 m` stance width): `scorpion_r22_fit_52.png`, `scorpion_r22_fit_52_beside_s09.png`, `scorpion_r22_test.png`, `scorpion_r22_low_idle.png`, `scorpion_r22_plant_tick24.png`, `scorpion_r22_plant_tick25.png`, and `scorpion_r22_consecutive_plant_pair.png`.
