# Gallery R63B — Real Playable Keyboard Walk (`main` vs C vs D) & Occluded/Distant Scene-Code Profile

**Date / Time**: Sun Dec 6, 2026 (`09:24 AM MT`)
**Verdict**: **Promote Candidate D (`agent/gallery-r63b-occluded-save` @ `a8f395517af4dcaaa08a1ec60f182d950ffcbe34`) over Control C (`61780325`)**. On the actual ordinary playable world (`?mode=live&tier=rough`, 1280×720) free keyboard walk starting in Area 6 (Key Room), passing both near bases, turning 180° toward the doorway, and walking back, Candidate D cuts an additional **`-27,068` mean triangles (`-5.7%`)** below C (**`-37.7%` below `main`**), up to **`-62,612` mean triangles (`-24.1%`)** walking back toward the doorway and **`-59,904` triangles (`-28.2%`) / `-3` draw calls** at `07_lookback_bases`, improves real viewport frame interval (`rafDeltaMs` median `1710.8 -> 1682.4 ms`, p95 `1921.3 -> 1822.8 ms`), and is **bit-for-bit pixel-identical (`0.0000` mean / `0` max pixel diff)** to C across all 7 matched poses while leaving torchlit figures, near detail, standing `film` tier, and room lighting completely unchanged.

---

## Immutable Revisions & Preserved Branches

- **Config A (`A_main`, untouched `origin/main`)**: `f83ab78e88798d1fe2c2da91823df4094b1f1d82`
- **Config C (`C_r62b`, preserved R62B control)**: `agent/gallery-r62b-coexist` @ `617803250ce8fe5261ab5e5005d0ffd35092c3e5` (proofs preserved on `agent/gallery-r62b-proofs` @ `35ca02ab94e38fc91d61e3955594f25c85a574a2`; no R62B files resent)
- **Config D (`D_r63b`, isolated gallery-only candidate off C)**: `agent/gallery-r63b-occluded-save` @ `a8f395517af4dcaaa08a1ec60f182d950ffcbe34`
- **R63B Proofs Branch**: `agent/gallery-r63b-proofs` (updated with final report, JSON telemetry, and unmarked side-by-side comparisons)
- **Verification**: `npm run typecheck` clean; `npx vitest run src/world/gallery/` passes **15/15 test files (74/74 tests)** including new `src/world/gallery/architecture/roughFrustum.test.ts`.
- **Verified reference originals**: `LOOK` (`fc67a056...`), `S08` (`52c5393d...`), `kit/04-LOOK.md` (`5c907eba...`) unchanged.

---

## Real Playable Free Keyboard Walk (Separated from Offline Capture)

Route in `?mode=live&tier=rough` (`1280×720`, real `requestAnimationFrame` loop, real `engine.clock.followRealTime`, real Playwright `KeyW`/`KeyA`/`KeyD`/`ArrowRight` key events, **zero pixel readback during movement**):
1. `leg1_keyroom_to_gallery`: Start in adjoining Area 6 Key Room `(0.0, -68.8, yaw=0)` -> walk `KeyW` through doorway (`z=-70.1`) to `z <= -71.8`.
2. `leg2_pass_left1_base`: `KeyW+KeyA` toward Left 1 base (`x <= -1.0`), then `KeyW` past Left 1 plinth (`z <= -75.4`).
3. `leg3_pass_right1_base`: `KeyW+KeyD` across aisle past Right 1 base (`x >= +1.0`), then `KeyW+KeyA` back to center (`x <= 0.15`).
4. `leg4_turn_to_doorway`: `ArrowRight` 180° turn to face the bright doorway (`yaw ≈ π`).
5. `leg5_lookback_walk`: `KeyW` walking back toward the doorway (`z >= -73.8`), passing both bases in reverse.

Note: Headless Chromium uses software WebGL (SwiftShader); real viewport `rafDeltaMs` below is reported strictly as headless software viewport timing (separated from offline PNG readback `offlineCaptureMs`), never as a playable hardware frame rate.

### Overall Real Movement & Viewport Frame Timing

| Config | Live rAF Frames | Distance Walked | Real Walk Wall Time | Real `rafDeltaMs` (median / mean / p95) | Real `drawLiveMs` (median) | Triangles (median / mean / min / max) | Draw Calls (median / mean / min) | Errors |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `A_main` (`f83ab78e`) | 217 | 15.88 m | 342.5 s | 1808.6 / 1575.5 / 2004.2 ms | 4.5 ms | 896,039 / 722,541 / 211,346 / 1,114,967 | 132 / 127.6 / 44 | 0 |
| `C_r62b` (`61780325`) | 218 | 16.03 m | 334.9 s | 1710.8 / 1533.4 / 1921.3 ms | 4.8 ms | 555,953 / 477,405 / 212,312 / 668,441 | 132 / 128.3 / 45 | 0 |
| `D_r63b` (`a8f39551`) | 218 | 16.03 m | 328.6 s | 1682.4 / 1503.9 / 1822.8 ms | 4.1 ms | 554,866 / 450,337 / 146,328 / 653,953 | 131 / 127.1 / 42 | 0 |

### Per-Leg Mean Triangles, Calls & Real Viewport `rafDeltaMs`

| Walk Leg | `A_main` (tris / calls / med rAF) | `C_r62b` (tris / calls / med rAF) | `D_r63b` (tris / calls / med rAF) | `D - C` Triangles |
|---|---:|---:|---:|---:|
| `leg1_keyroom_to_gallery` | 1,107,530 / 145.0 / 1846.1 ms | 606,368 / 145.2 / 1770.1 ms | 606,368 / 145.2 / 1701.9 ms | `0` |
| `leg2_pass_left1_base` | 999,421 / 132.4 / 1878.4 ms | 575,315 / 132.3 / 1787.8 ms | 569,047 / 132.3 / 1725.9 ms | `-6,268` |
| `leg3_pass_right1_base` | 906,928 / 129.8 / 1874.0 ms | 595,404 / 129.7 / 1804.6 ms | 581,595 / 129.7 / 1737.3 ms | `-13,809` |
| `leg4_turn_to_doorway` | 410,242 / 85.6 / 1326.2 ms | 370,938 / 86.5 / 1273.1 ms | 321,406 / 83.8 / 1277.2 ms | `-49,532` (`-13.4%`) |
| `leg5_lookback_walk` | 249,774 / 135.1 / 1050.3 ms | 259,926 / 135.0 / 1068.5 ms | 197,314 / 131.9 / 1078.5 ms | `-62,612` (`-24.1%`) |

---

## Scene-Code Identification of Largest Still-Rendered Distant / Occluded Contributions (in Control C)

Measured directly from the live Three.js scene graph across all 7 matched poses on `C_r62b`:

1. **Largest gallery-only off-frustum / behind-camera contribution (targeted by Candidate D)**:
   - `arch_pillar` (`18` instances × `3,040` tris = **`54,720` tris**), `arch_torch` (`16` instances × `584` tris = **`9,344` tris**), and `arch_cobweb` (`10` instances × `96` tris = **`960` tris**) = **`65,024` tris** across 3 `InstancedMesh`es with `frustumCulled = false`.
   - Because all instances stayed active unconditionally, 14–16 of 18 pillars, 14–16 of 16 torches, and 8–10 of 10 cobwebs remained rendered even when 100% behind the camera during `leg4_turn_to_doorway` and `leg5_lookback_walk`.
2. **Non-gallery distant / occluded contributions (measured and left untouched per gallery-only scope)**:
   - `burial` (`src/world/burial/`): **`45,382` tris, 21 meshes** at `31–43 m` distance (including `burial_mask` `18,338` tris & `burial_mummy` `10,410` tris).
   - `pillars` (`32,950` tris, 21 meshes) + `bridge` (`31,468` tris, 27 meshes) + `hands` camp tools (`18,484` tris at `132–136 m` distance!) when facing south toward the doorway (`roomCulling.ts` keeps the full straight tomb axis visible).
   - `scorpion` (`src/creatures/scorpion/`): `15,996` tris, 34 meshes at `21–33 m` in the dark end bay.

---

## Candidate D Design (Gallery-Only, Conservative, Isolated)

- Added `src/world/gallery/architecture/roughFrustum.ts` (+ unit tests `roughFrustum.test.ts`), wired only into `src/world/gallery/architecture/loader.ts` and `src/world/gallery/index.ts`.
- In `rough` tier only, packs only frustum-intersecting instances of `arch_pillar`, `arch_torch`, and `arch_cobweb` (using each instance's world `Box3` expanded by a conservative `+0.65 m` safety margin) into slots `0 .. visibleCount - 1` of `instanceMatrix`, `aLmRect`, and `aUvOff`, skipping uploads when the visible bitmask is unchanged.
- In `film` tier and before any `GalleryEnvCapture` 360° room refresh, restores all instances bit-for-bit from immutable snapshots.

---

## Matched-Pose Triangles, Calls, Pixel Diff (`D vs C`) & Separate Offline Capture Time

| Pose | `A_main` (tris/calls) | `C_r62b` (tris/calls) | `D_r63b` (tris/calls) | `D - C` | `D vs C` Pixel Diff (mean / max / >5) | Offline Capture Ms (`C` / `D`) |
|---|---:|---:|---:|---:|---:|---:|
| `01_keyroom_approach` | 1,115,475 / 155 | 556,725 / 155 | 556,725 / 155 | `0` (0.0%) | `0.0000` / `0` / `0.0000%` | 15,972 / 16,256 ms |
| `02_gallery_entry` | 1,090,393 / 133 | 628,965 / 133 | 622,885 / 133 | `-6,080` (-1.0%) | `0.0000` / `0` / `0.0000%` | 2,090 / 2,070 ms |
| `03_pass_left1_base` | 939,023 / 131 | 563,362 / 131 | 549,458 / 131 | `-13,904` (-2.5%) | `0.0000` / `0` / `0.0000%` | 2,102 / 2,147 ms |
| `04_pass_right1_base` | 1,004,945 / 131 | 629,284 / 131 | 615,380 / 131 | `-13,904` (-2.2%) | `0.0000` / `0` / `0.0000%` | 2,053 / 2,032 ms |
| `05_mid_hall_north` | 853,571 / 127 | 625,975 / 127 | 604,631 / 127 | `-21,344` (-3.4%) | `0.0000` / `0` / `0.0000%` | 2,170 / 2,039 ms |
| `06_turn_doorway_mid` | 365,996 / 145 | 367,038 / 145 | 313,214 / 142 | `-53,824` (-14.7%), `-3` calls | `0.0000` / `0` / `0.0000%` | 1,583 / 1,571 ms |
| `07_lookback_bases` | 211,400 / 136 | 212,442 / 136 | 152,538 / 133 | `-59,904` (-28.2%), `-3` calls | `0.0000` / `0` / `0.0000%` | 1,470 / 1,292 ms |

- **Standing `film` control (`gallery.look`, `tier=film`)**: `D` vs untouched `main` `film` mean pixel diff = **`0.000014`** (SHA-256 `960e89e21a2ed2ea...`, pixels `b5a656f10d3c630e...`).
- **Live `rough -> film -> rough` tier switch at `07_lookback_bases`**: round-trip pixel diff = **`0.000000` mean / `0` max**.
