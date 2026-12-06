# Hands R24 — Right-Hand Pry Bar Grip Alignment (`b1958254` vs `827b62da`)

## Branches & Exact Revisions
- **Code branch:** `agent/hands-r24-prybar-grip` @ `b1958254ba291ad36e629f730a2a67e6079342d1` (3 files, +16/-12 lines: `src/core/engine.ts`, `src/hands/loader.ts`, `src/hands/models.ts`)
- **Base (immutable R22):** `agent/hands-r22-install-risks-fix` @ `827b62da15b705a7ea6b5e87d988c47b9cb93ede`
- **Upstream `origin/main`:** `9cb5c2e918a0f2727cfc088f86805d75da88e106`
- **Proof branch:** `agent/hands-r24-prybar-grip-proofs`

## Scope & Unchanged Systems
- Only the desktop right-hand `prybar` mount transform (`syncDesktopHeldHands()` in `src/core/engine.ts`) and an optional desktop-only `curlBias` parameter (defaulting to `0` in `src/hands/models.ts` and `src/hands/loader.ts`) were changed.
- Left torch, materials, lights, sleeve, player body, film (`mountToolsInHands`, `hands.test`, `performerClip`), and XR (`applyVrHandPoses`) are 100% unchanged.
- All captures use the same genuine desktop camp pickup sequence (`walkTo` + native `KeyE` for torch, pry bar, and oil-lamp lighting) at rest (`yaw = -0.082 rad`) and through a genuine `ArrowLeft` turn (`yaw = +0.546 rad` mid-turn, `+1.384..+1.489 rad` after turn), 1280x720 unmarked native whole-frame PNGs, 0 console/page errors.

## Measured Bone-to-Prybar Cord Radius (Cord Radius = `12.9 mm`)
| Take | Mount Pos (`m`) / Rot (`rad`) / `curlBias` | `thumb_03_r` | `index_03_r` | `middle_03_r` | `ring_03_r` | `pinky_03_r` | Visual Verdict vs `T-B` & `kit/04-LOOK.md` §2.12 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Control (R22 `827b62da`)** | `[-0.018, 0.025, 0]` / `[-0.24, -0.35, -0.10]` / `0` | `27.5 mm` | `19.7 mm` | `21.5 mm` | `25.4 mm` | `28.2 mm` | Wide air gap on thumb/palm side; bar offset `-18 mm` left of fist |
| **Failed Take 1 (`failed_take1_zero_offset`)** | `[0, 0, 0]` / `[-0.24, -0.35, -0.10]` / `0` | **`6.7 mm` (PASS-THROUGH)** | `25.9 mm` | `29.5 mm` | `25.5 mm` | `17.5 mm` | **FAILED:** thumb buried `6.2 mm` inside solid cord wrap while fingers hover left |
| **Intermediate Take 2 (`failed_take2_mount_only`)** | `[-0.0004, -0.0015, -0.0075]` / `[-0.14, -0.35, 0.18]` / `0` | `18.8 mm` | `17.3 mm` | `27.0 mm` | `24.7 mm` | `15.5 mm` | Thumb snug, but middle/ring fingers still show visible daylight gap on left |
| **Intermediate Take 3 (`failed_take3_uniform_curl`)** | `[-0.0004, -0.0015, -0.0075]` / `[-0.14, -0.35, 0.18]` / `0.26` uniform | `18.8 mm` | `11.0 mm` | `18.7 mm` | `15.6 mm` | **`8.8 mm`** | Gap closed, but uniform curl pulls index/pinky tips slightly into cord ridges |
| **Passing Take 4 (`passing_take4_refined_grip`, `b1958254`)** | `[-0.0004, -0.0015, -0.0095]` / `[-0.14, -0.35, 0.18]` / `0.20` weighted `[0.55, 1.0, 0.90, 0.35]` | **`19.5 mm`** | **`14.2 mm`** | **`20.7 mm`** | **`17.9 mm`** | **`12.7 mm`** | **PASS:** thumb and all four fingers close snugly around the cord wrap with zero daylight gap and zero pass-through, stable at rest and through turn |

## Automated Checks
- `npx tsc --noEmit`: PASS (0 errors).
- `npx vitest run`: 99/100 test files passed (651/652 tests), including all hands (`src/hands/*`), desktop hands wiring, install-risks, performer prop placement, and torch-collar-pixels tests. (Sole unrelated failure: `tools/still-fresh.test.mjs` 1-pixel SwiftShader diff on `gallery.look` where hands are not drawn.)
