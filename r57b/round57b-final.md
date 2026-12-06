# Gallery of Kings — R57B Final Report

- **Timestamp**: Sunday, December 6, 2026 (`06:40 AM MST`)
- **Clean candidate branch** (off `origin/main` @ `de24d5d3`, 5 files):
  - `agent/gallery-r57b-rough-contact` @ `fad54b7bc200cac88476bfe8a74444f900720e36`
  - Files: `src/world/gallery/architecture/nearBaseContact.ts`, `nearBaseContact.test.ts`, `loader.ts`, `polish.ts`, `src/world/gallery/index.ts`
  - Verification: `npm run typecheck` PASS; `npx vitest run src/world/gallery/` (13 files / 67 tests) PASS; `npm run build` PASS.
- **Proof branch** (separate, off `origin/main`): `agent/gallery-r57b-proofs` (immutable commit hash recorded in handoff message).
- **Preserved prior branches (100% untouched)**:
  - R56B contact & both failure proofs: `agent/gallery-r56b-sand-tongues` @ `ad6432ecd07ba3d4b6717635e16e2c90761085a3`, `agent/gallery-r56b-proofs` @ `87df7df5649567f61168dc1c3f26414853579b3a`.
  - R55B lighter distant-king rough LOD (kept separate, no claim it is installed): `agent/gallery-r55b-rough-opt` @ `8822a12b1caa410a4d88758e4870d5131fc98e23`, `agent/gallery-r55b-proofs` @ `962ca1436427311c05d6fb138c250a3efc208546`.
- **Verified reference originals (SHA-256, rechecked against `kit/04-LOOK.md`)**:
  - `Look-Pick.png`: `fc67a056c39a2b079e0b70def544ccb4212da34ea86d6f2ef0b789e2b23b3c65`
  - `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`

## 1. Zero-Extra-Draw-Call Rough-Tier Architecture & Preserved Film Control
- **Zero (`+0`) added gallery draw calls on `rough` tier**:
  1. `arch_sand`: 5 lean rough-tier Bay 1 windward sand tongues (`segU = 8, segV = 4`, `320` tris total vs `2,160` in R56B) are merged directly into `arch_sand`'s `BufferGeometry` in sand-local space (`mergeSandWithNearTonguesGeometry`), drawn after `sand.glb`'s own triangles inside the exact same single draw call and material.
  2. `arch_plinth`: all 15 static plinths (13 untouched Bays 2–8 plinths + 2 lean 2-pass worn Bay 1 plinths, `+840` tris vs `+3,312` in R56B) are merged into one 1-instance `InstancedMesh` (`buildMergedAllPlinthsGeometry`) carrying per-vertex `aLmRect` and `aUvOff` attributes — keeping all 15 plinths inside **1 draw call** (`+0` added draw calls).
- **Zero geometry removed elsewhere**: Bays 2–8, pillars, walls, kings, ceiling, and dust are completely untouched (`control_bay2_far` `installed` vs `R57B rough`: `mean_abs = 0.00263`, `>8 = 0.0000%`, `max_abs = 4`; upper `gallery_look_rough` `y in [0..480]`: `mean_abs = 0.00365`, `>8 = 0.0000%`, `max_abs = 3`).
- **Film tier preserved as a separate control**: `setTier('film')` switches cleanly to the full R56B high-detail Bay 1 worn plinths + opaque sand tongues + Bays 2–8 instanced plinths (`1,144,196` tris / `254` calls, `mean_abs = 0.00001` vs `R56B` film).

## 2. Like-for-Like Comparison (`1280×720`, Exact Same Cameras)

| Camera (`1280×720`) | `installed` (`origin/main`) | `R55B` (lighter base) | `R56B` (full contact) | `R57B rough` (zero added calls) | `R57B too_cheap` (failure) |
|---|---:|---:|---:|---:|---:|
| `gallery_look_rough` | 1,138,724 / 251 | 830,810 / 251 | 1,144,196 (+5,472) / 254 (+3) | **1,139,884 (+1,160) / 251 (+0)** | 1,138,912 (+188) / 251 (+0) |
| `entry_walk` | 1,133,614 / 250 | 825,700 / 250 | 1,139,086 (+5,472) / 253 (+3) | **1,134,774 (+1,160) / 250 (+0)** | 1,133,802 (+188) / 250 (+0) |
| `side_left` | 361,316 / 75 | 323,552 / 75 | 366,788 (+5,472) / 78 (+3) | **362,476 (+1,160) / 75 (+0)** | 361,504 (+188) / 75 (+0) |
| `side_right` | 487,678 / 75 | 400,937 / 75 | 493,150 (+5,472) / 78 (+3) | **488,838 (+1,160) / 75 (+0)** | 487,866 (+188) / 75 (+0) |
| `passing_bay1` | 258,560 / 67 | 258,560 / 67 | 264,032 (+5,472) / 70 (+3) | **259,720 (+1,160) / 67 (+0)** | 258,748 (+188) / 67 (+0) |
| `reverse_lookback` | 360,103 / 154 | 360,103 / 154 | 365,575 (+5,472) / 157 (+3) | **361,263 (+1,160) / 154 (+0)** | 360,291 (+188) / 154 (+0) |
| `control_bay2_far` | 966,334 / 223 | 782,925 / 223 | 971,806 (+5,472) / 226 (+3) | **967,494 (+1,160) / 223 (+0)** | 966,522 (+188) / 223 (+0) |
| `gallery_look_film` | 1,138,724 / 251 | — | 1,144,196 (+5,472) / 254 (+3) | **1,144,196 / 254 (film control)** | — |

- Total rough contact triangle cost dropped **78.8%** vs R56B (`+5,472 -> +1,160` tris, `+0.10%` of gallery) while eliminating **100%** of added draw calls (`+3 -> +0`).
- Visual match vs `R56B` across `side_left`, `side_right`, and `passing_bay1`: `mean_abs = 0.24–0.37` (out of 255); both irregular contacts remain clearly legible from entry, both sides, and while passing (`r57b/comparisons/cmp_4way_{entry_walk,side_left,side_right,passing_bay1}.png`, `r57b/motion/r57b_rough_walk_165m.mp4`, `r57b/comparisons/r57b_walk_strip.png`).

## 3. Honest Failure Check: Where Cheaper Geometry Degrades the Join (`r57b_too_cheap`)
- Tested `too_cheap` (`plinthSubdivPasses = 1`, `tongueSegU = 2, tongueSegV = 1`, `+188` tris, `+0` calls) and compared unmarked side by side (`r57b/comparisons/cmp_r57b_rough_vs_too_cheap.png`, `r57b/originals/r57b_too_cheap/`).
- At `too_cheap`, the 1-pass plinth faces and 2×1 sand wedges collapse back toward a sharp, straight V-corner and lose both the concave windward drift wrap and the chipped lower stone relief (`side_left` diff vs `R57B rough`: `mean_abs = 0.63`, `>8 = 4.06%`). Thus `+1,160` tris (`+0` draw calls) is the verified minimum playable floor; pushing cheaper degrades the join.
