# Isolated Torch Basket Whole-World Proof (`agent/hands-torch-basket-v3`)

- Branch: `agent/hands-torch-basket-v3` (based on `lead/torch-basket-isolated-152` @ `8e691215d16bb43cf30c81514b7d921e606fb36b`, parent pre-torch shared tree `48221df37a9532f72aaa4e15593c137f922986a2`).
- Scope: Isolated torch `nearLightKnee.ts` shader fix only (`localKnee` initialized to `uNearLightKnee` before `if (uTorchBurning > 0.5)`, `mix(uNearLightKnee, 0.78, brassMask)` assigned only inside `uTorchBurning > 0.5 && uIsTorchRole > 0.5`, no outside `collarBrassBoost`). Zero prybar, camera, world, left-hand, sound, or tool scale edits.
- Verification tests: `npx tsc --noEmit` + `npx vitest run src/hands/nearLightKnee.test.ts src/hands/heroLoader.test.ts src/hands/hands.test.ts tools/torch-collar-pixels.test.mjs` — 4 files, 16 tests passed (including the 60-draw live WebGL readback confirming unlit/stowed brass reads `(78, 53, 26)`).

## Sequential Matched Whole-World Renders (`hands.test`, `2720x1530`, `tier: film`, `seed: 1`, `scene: blockout`)
All three captures ran sequentially in one renderer slot on our known-good Chromium renderer, each in a fresh browser session at the exact same camera (`hands.test`), with zero failed/aborted resources and zero black baselines:
- `base-r1` (`48221df3` pre-torch shared tree, run 1): `proofs/hands-torch-basket-v3/hands.test.base-r1.film.2720x1530.png` (`2,510,281` bytes, SHA-256 `04b4e12b0e3234aac014a5debcfa0db798bc57a199162f488b914f4a0a60d83f`)
- `base-r2` (`48221df3` pre-torch shared tree, fresh repeat run 2): `proofs/hands-torch-basket-v3/hands.test.base-r2.film.2720x1530.png` (`2,510,286` bytes, SHA-256 `b33c3cda2d053906b10f10935853a880f30ee71b9756aaf91bbeb9e1c90262f1`)
- `torch-v3` (`8e691215` isolated torch fix): `proofs/hands-torch-basket-v3/hands.test.torch-v3.film.2720x1530.png` (`2,517,302` bytes, SHA-256 `4d294b2ed1db572ecd060ed7d163600d6c58a7fb00709f56a197869a1386df4b`)
- Unmarked 1:1 close crops (`880x1150` at `(0, 380, 880, 1530)`):
  - `proofs/hands-torch-basket-v3/hands.test.base-r1.torch-close.880x1150.png` (`920,399` bytes, SHA-256 `1dca3dd08a28e89233238959df37290a43b544cab9d17a77fac3eafceefb24fa`)
  - `proofs/hands-torch-basket-v3/hands.test.torch-v3.torch-close.880x1150.png` (`927,153` bytes, SHA-256 `e71c34a731f9e65a44cb6914ef9d5a82fe77b1a6d17de036bc2030bf8f5607c4`)

## Rendering Drift & Outside-Torch Pixel Deltas (`2720x1530` = `4,161,600` px)
- **Baseline repeat drift (`base-r1` vs `base-r2`):** `1` pixel differs full-frame (`max = 1`, at `(1019, 663)`); `0` pixels differ inside `x < 950`; `0` pixels differ by `> 1` anywhere.
- **Isolated `torch-v3` vs `base-r1`:**
  - Full frame: `132,315` pixels differ (`129,474` by `> 1`, max `132`).
  - Inside torch region (`x < 950`): `132,240` pixels differ (`129,472` by `> 1`, max `132`).
  - Outside torch region (`x >= 950`, `2,708,100` pixels): **`75` pixels** (`0.0028%`) differ — `73` by `1` LSB (shader program key `v7 -> v8` compilation precision) and `2` sub-pixel silhouette-edge pixels on the right hand at `(2196, 1172)` (`d = 6`) and `(2212, 1283)` (`d = 11`).
- **Isolated `torch-v3` vs `base-r2`:** identical within the 1-pixel baseline drift (`132,314` full-frame, `74` outside `x >= 950`).

## Material Region Measurements (Zero-Based Half-Open `[left, top, right, bottom]`)
| Region | Full-Frame `2720x1530` Rect | Close-Crop `880x1150` Rect | `base-r1` Median RGB (Luma) | `torch-v3` Median RGB (Luma) |
| --- | --- | --- | --- | --- |
| `iron_vertical_strap_right` | `[608, 690, 634, 760]` | `[608, 310, 634, 380]` | `(128, 95, 61)` (`99.6`) | `(23, 20, 17)` (`20.2`) |
| `iron_horizontal_band` | `[520, 778, 600, 800]` | `[520, 398, 600, 420]` | `(114, 82, 51)` (`86.8`) | `(97, 90, 81)` (`90.8`) |
| `linen_upper_panel` | `[525, 670, 585, 730]` | `[525, 290, 585, 350]` | `(27, 16, 8)` (`17.8`) | `(71, 50, 30)` (`53.0`) |
| `linen_lower_panel` | `[525, 830, 585, 895]` | `[525, 450, 585, 515]` | `(63, 39, 19)` (`42.7`) | `(125, 88, 49)` (`93.1`) |
| `brass_collar_center` | `[520, 1020, 600, 1065]` | `[520, 640, 600, 685]` | `(115, 72, 9)` (`76.6`) | `(159, 118, 28)` (`120.2`) |
| `rolled_rim_above_collar` | `[500, 955, 620, 975]` | `[500, 575, 620, 595]` | `(57, 38, 22)` (`40.9`) | `(25, 21, 16)` (`21.4`) |
| `charred_wood_shaft` | `[525, 1140, 610, 1240]` | `[525, 760, 610, 860]` | `(24, 13, 5)` (`14.8`) | `(24, 13, 5)` (`14.8`) |
| `left_hand_skin` | `[435, 1275, 500, 1340]` | `[435, 895, 500, 960]` | `(186, 108, 71)` (`122.1`) | `(186, 108, 71)` (`122.1`) |
| `right_hand_control` | `[2040, 1020, 2240, 1220]` | n/a | `(56, 29, 19)` (`34.2`) | `(56, 29, 19)` (`34.2`) |

Note: Prior mismatched comparisons (`538` vs `V2`, `875,439` differing pixels) and lead's failed Chromium 156 black/aborted captures are not used as baselines.
