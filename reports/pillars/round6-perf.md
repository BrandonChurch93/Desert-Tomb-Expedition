# Hall of Pillars R6 — Workstream A: Rough Walking View Draw-Call Isolation & 100-Draw Recovery

- **Branch:** `agent/pillars-r6-perf` (branched off `agent/pillars-r5-art-main` @ `faa8cb36`; both R5 branches preserved untouched)
- **Scope:** Pure performance work ONLY — zero material/lighting changes (material experiment lives separately on `agent/pillars-r6-materials`).

## Isolated Component Draw Costs (Rough Walking View, `y = -1.85 m`, `1280x720`)

Measured by toggling each component's visibility one at a time in steady-state `rough` capture (`out/work/r6-perf/audit_draws_clean.mjs`):

| Component | R5 Baseline Solved | R5 Baseline Unsolved | `agent/pillars-r6-perf` Solved | `agent/pillars-r6-perf` Unsolved | Delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mirror rim (`pillars_mirror_*_bezel` -> `pillars_mirror_bezels`) | 4 | 4 | 1 | 1 | -3 |
| Mirror face (`pillars_mirror_*_face` -> `pillars_mirror_faces`) | 4 | 4 | 1 | 1 | -3 |
| Sculpted solar seal (`pillars_sun_seal_{left,right}`) | 2 | 2 | 2 | 2 | 0 (kept visible & sliding) |
| Seal hit glow (`pillars_seal_hit_glow`) | 2 | 0 | 1 | 0 | -1 (`FrontSide`) |
| **Total rough walking view draw calls** | **107** | **102** | **100** | **96** | **-7 solved / -6 unsolved** |

## Changes

1. **Instanced mirror heads (`src/world/pillars/geometry.ts`, `index.ts`, `src/parts/register.ts`):**
   - Consolidated the 4 identical mirror bezels into `pillars_mirror_bezels` (`THREE.InstancedMesh`, count = 4) and the 4 identical mirror faces into `pillars_mirror_faces` (`THREE.InstancedMesh`, count = 4), preserving 100% of the double-bevelled torus, inner lip, backing plate, yoke, and proud face geometry across `rough`, `preview`, and `film` tiers.
   - Retained `mirrorHeadPivots` (`pillars_mirror_*_pivot`) and updated `setMirrorAngle(index, yawRad)` to sync both the pivot and instance matrices while invalidating BOTH `boundingSphere` and `boundingBox` (portal-culling safe).
2. **Single-sided hit glow (`src/world/pillars/materials.ts`):**
   - Changed `pillars_seal_hit_glow` from `THREE.DoubleSide` to `THREE.FrontSide`, eliminating its extra draw (`glowCost: 2 -> 1`) while facing `+z` down the nave.
3. **Tests (`src/world/pillars/pillars.test.ts`):**
   - Updated the dark/solved regression test to verify `pillars_mirror_bezels` and `pillars_mirror_faces` (`count === 4`).

## Verification

- `npm run typecheck`: PASS
- `npx vitest run src/world/pillars/pillars.test.ts src/world/mechanisms/mechanismLoader.test.ts src/scene/roomCulling.test.ts`: 40/40 PASS
- `npm run walk`: PASS (42/42)

## Unmarked Original Artifacts (Bytes & SHA-256)

| File | Resolution | Draw Calls | Bytes | File SHA-256 |
| --- | --- | ---: | ---: | --- |
| `r6perf-pillars.s04-rough.png` | 1280×720 | 923 (first-frame) | 825,380 | `149e922363729ee68dd1d73470f9dac575f812da3ba6da41fa9da07ad44391f8` |
| `r6perf-walker-solved-rough.png` | 1280×720 | 100 | 813,561 | `786f2be60977e6e1db1ce61886adf0565e0e0e9821002b32bbcb1098db841d0e` |
| `r6perf-walker-unsolved-dark-rough.png` | 1280×720 | 96 | 662,664 | `e920a9281d6910c5168826f97ea8afb015be0c60a8ee60aef72f0e3560092e8b` |
