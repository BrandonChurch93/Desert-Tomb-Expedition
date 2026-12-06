# Pillar Hall R3 — Rough-Renderer Allocation Audit, Static Batching & Visual Polish

- **New Branch**: `agent/pillars-r3` (branched from `agent/pillars-r2-art` @ `b9e65f1c`; all R1/R2 branches, all 9 culling controls, and both final R2 hall views preserved untouched)
- **Before-Art Baseline**: `agent/pillars-r2-horizon-cull` @ `51739d5539e2592ad8f413f82775eef9dd31b924`
- **Reference**: `references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` and `kit/04-LOOK.md`

## 1. Live Rough Renderer (`tier=rough`, `1280x720`, seed 42): Loaded Scene vs Submitted Per Visible Frame

Shadow maps submit `0` calls on `rough` tier in all four views; 100% of submitted calls and triangles are main-pass WebGL draws.

### Loaded Scene Totals (`window.__DTE__.info().stats`, all 9 rooms + Blender GLBs in memory)

| Build | Loaded Triangles | Loaded Meshes | Texture Memory | Lights |
| --- | ---: | ---: | ---: | ---: |
| Before art (`51739d55`) | 235,146 | 486 | 49.755 MB | 42 |
| After R2 art (`b9e65f1c`) | 235,782 (+636) | 491 (+5) | 49.818 MB | 42 |
| After R3 Stage 1 batch (`f68e46fc`) & Stage 2 polish | 235,782 (+0 vs R2) | 490 (-1 vs R2) | 49.818 MB | 42 |

### Submitted Per Visible Frame (`renderer.info.render.calls` / `triangles` per sample)

| Camera & Door State | Before Art (`51739d55`) | After R2 Art (`b9e65f1c`) | After R3 Batch (`f68e46fc`) | Delta vs R2 Art | `pillars` Share (R3) |
| --- | --- | --- | --- | --- | --- |
| `corridors.pillars` (regular, door shut) | 75 calls / 98,073 tris | 77 calls / 98,173 tris | **74 calls / 98,153 tris** | **-3 calls** (-1 vs before-art) | 20 calls / 31,046 tris (27.0% calls) |
| `corridors.pillars` (regular, door open) | 77 calls / 182,389 tris | 79 calls / 182,497 tris | **76 calls / 182,477 tris** | **-3 calls** (-1 vs before-art) | 21 calls / 31,134 tris (27.6% calls) |
| `pillars.s04` (S04, door shut) | 96 calls / 100,067 tris | 103 calls / 100,629 tris | **99 calls / 100,607 tris** | **-4 calls** (under 100 budget) | 31 calls / 32,558 tris (31.3% calls) |
| `pillars.s04` (S04, door open) | 374 calls / 1,222,709 tris | 381 calls / 1,223,271 tris | **377 calls / 1,223,249 tris** | **-4 calls** | 31 calls / 32,558 tris (8.2% calls, 2.7% tris) |

## 2. Per-Room Allocation Breakdown (Other Rooms Still Submitted)

Only `20–31` calls (`31k–32.6k` tris) belong to `pillars`. The remaining calls come from other rooms still submitted in the frustum:

- **`pillars.s04` (door shut, 99 calls / 100,607 tris total; active rooms `front, ramp, pillars, treasury, bridge`)**:
  - `pillars`: 31 calls / 32,558 tris
  - `bridge`: 26 calls / 31,484 tris (behind the closed far door; `bridge` remains unculled in `roomCulling.ts` when standing in `pillars`)
  - `treasury`: 16 calls / 11,939 tris (adjacent side room off the right arch)
  - `hands`: 7 calls / 3,416 tris; `props`: 6 calls / 13,548 tris; `ramp`: 5 calls / 1,092 tris; `bridge_keyroom`: 2 calls / 1,674 tris; `corridors`: 2 calls / 4,639 tris; plus 4 multi-pass/other calls
- **`pillars.s04` (door open, 377 calls / 1,223,249 tris total; active rooms add `keyroom, gallery, burial`)**:
  - `gallery`: **176 calls / 1,026,299 tris** (83.9% of all submitted triangles, driven by high-count instanced/statue geometry)
  - `scorpion`: 34 calls / 15,996 tris
  - `pillars`: 31 calls / 32,558 tris (only 8.2% of calls / 2.7% of tris)
  - `bridge`: 26 calls / 31,484 tris; `burial`: 21 calls / 45,382 tris; `treasury`: 16 calls / 11,939 tris; `keyroom`: 16 calls / 25,788 tris; `hands`: 7; `bridge_keyroom`: 7; `props`: 6; `ramp`: 5; `corridors`: 2
- **`corridors.pillars` (regular, door open, 76 calls / 182,477 tris)**:
  - Even while looking back toward the ramp, opening the far door leaks `gallery` (**15 calls / 87,454 tris**) and `keyroom` (**4 calls / 11,524 tris**) into the frustum.

## 3. Stage 1 Batching (`f68e46fc`) — Zero Deleted Parts, Bit-Exact Pixels

Hall trough curbs, architraves, plinths, and lintels were already merged into `pillars_carved_stonework`, oil beds into `pillars_oil_beds`, columns+floor into `hall_pillars.glb`, and flames/motes into `InstancedMesh`es. Stage 1 applied two zero-degradation optimizations while keeping all lamp positions, all 4 moving mirrors, and both moving door leaves separate:
1. Batched static repeated floor debris (`pillars_floor_debris`, 44 sandstone chips sharing `materials.carvedSandstone`) directly into `pillars_carved_stonework`, preserving the exact PRNG sequence and transforms (**-1 draw call**, 0 deleted triangles).
2. Removed Three.js double-pass transparent draw splits (`BackSide` + `FrontSide` on `transparent: true, side: THREE.DoubleSide`) by switching single-sided floor/door decals (`daylightFloorPool`, `sealHitGlow`) to `THREE.FrontSide` and adding `forceSinglePass: true` to commutative `AdditiveBlending` / gossamer FX (`cobweb`, `softFx.ts`).

Fixed-camera pixel diff (`b9e65f1c` vs `f68e46fc`, `1280x720` rough): **`max_diff = 0`, `mean_abs = 0.00000`, `changed_px = 0.000%`** across all 4 cameras (`regular-shut`, `regular-open`, `s04-shut`, `s04-open`).

## 4. Stage 2 Separate Visual Polish (Weakest Remaining Feature vs `S04` & `kit/04-LOOK.md`)

Comparing R2 finals against `S04` and `kit/04-LOOK.md`, the weakest remaining visual feature in both `pillars.s04` and `corridors.pillars` was the small, repetitive warm-orange brick tiling on the fire-trough curbs (`atlas.sandstoneFloor` at `repeat 6x14`) and hall walls (`atlas.sandstoneWallRelief` at `repeat 5x2`, `6x8` bricks).
- Updated `src/world/pillars/textures.ts` (0 extra draw calls, 0 extra memory, 0 global exposure/lamp edits):
  - **Fire-trough curbs (`sandstoneFloor` -> `carvedSandstone`)**: scaled from `6x14` small bricks to `2x2` monumental weathered cool-buff sandstone ashlar slabs (`rows=3, cols=2..3`) with narrower dusty joints (`0.009/0.012`), pitted stone micro-grain, and mineral weathering matching `S04`.
  - **Hall walls (`sandstoneWallRelief`)**: scaled from `5x2` (`6x8` bricks) to `2x1` (`4x5` monumental ashlar courses) with deeper weathered umber-sandstone tone and stronger fire-soot darkening (`sootPlume * 0.78`) behind the troughs so gilded columns, bay flames, and the carved ramp doorway pop with film-grade contrast.

## 5. Final `2720x1530` `film` Stills (Seed 42, Code `dc36a2a183c5`) & Checks

- `pillars.s04`: `r3-final-pillars.s04-film.png` (`2720x1530`, 16 samples, 138.48 s) — file sha256 `65e61942a7897e8d6a0d077dd6ea9263b7d51befded2ecb32aff169173bc1d6c`, pixels sha256 `e459f0e54979df17a0ddf8ca7f1d35028639498b765a0b17b33584c933e65d3e`.
- `corridors.pillars`: `r3-final-corridors.pillars-film.png` (`2720x1530`, 16 samples, 57.30 s) — file sha256 `567520bc9a8cea66a0f8ae50d1ecc94b3f6961e50b76860016d4f3630da7b231`, pixels sha256 `599ec10fd21f515d8d463e08ff88b7059d1b68a8bcecc3c49404a30407d0e39b`.
- Checks: `npm run typecheck` PASS; 44/44 vitest (`roomCulling`, `pillars`, `blenderAssets`, `horizonLoader`) PASS; `npm run walk` PASS. Zero paid calls, audio, reference edits, or `main` writes.
