# First-Person Right-Hand Pry Bar Grip — Checkpoint 1

- **Branch:** `agent/hands-prybar-grip` (branched from `origin/main` `5fa7c86c`, descendant of `1a764b99`)
- **Unmarked proofs branch (never merged):** `origin/agent/hands-prybar-grip-proofs` (`ad497658b6e7121e999c19b8f496734c340e3e8b`)
- **Scope:** Right-hand pry bar grip pose and local `prybarRoot` mount transform only. Camera (`[0, -1.85, -78.2]` -> `[0, -2.02, -88.2]`), walker, left-hand torch, world geometry, and reference assets are untouched.

## Verified Reference & Baseline Hashes

- `T-A` (`references/stills/Desert Tomb Expedition - DS T1 - 2720x1530.png`): `5a2ac249fc2d60682c2ab25777758d61dae9f1a808847c21b5e91b14adcb8755` (matches `config/showcase.json`)
- `T-B` (`references/stills/Desert Tomb Expedition - DS P1 - 2720x1530.png`): `bb84647b2bf8ec40e45fdb97fce93c5dd73c9584d08b659c163624103da09df0` (matches `config/showcase.json`)
- Shared baseline `hands.test` (`origin/agent/still-fresh-shared-proofs` `d9ae7d47`, `proofs/shared/hands.test.film.2720x1530.png`): `2,510,986` bytes, SHA-256 `677f7d3a08ef33c4427b676d9e04156f2023879667e0abbb3eb26c8ec0608123` (original untouched)

## 3D Root-Cause Diagnosis (Real GLB Meshes)

Measured directly on the real skinned `public/assets/hands/hand_right.glb` (`explorer_hand_skin_right`, 7,834 vertices) against the real `public/assets/tools/prybar.glb` (4,627 vertices, cord-wrap radius `13.9 mm` across `y in [-0.105, +0.075]`):

1. **Combined gap and hidden penetration on baseline `5fa7c86c`:**
   - The `prybarRoot` local mount (`position (0, -0.06, 0)`, `rotation (-0.24, -0.35, -0.10)`) tilted the forged rod through the radial side of the palm and thumb (`690 / 7,834` penetrating skin vertices: `hand_r` `-12.1 mm`, `thumb_03_r` `-10.6 mm`, `pinky_03_r` `-0.8 mm`) while leaving the curled fingertip pads floating up to `+19.0 mm` away from the cord wrap (`index_03_r` `+17.3 mm`, `middle_03_r` `+19.0 mm`, `ring_03_r` `+11.5 mm`).
   - Additionally, `src/core/engine.ts` had two inconsistent `prybarRoot` mount transforms across its three mount sites (`(-0.24, -0.35, -0.10)` at lines 752-754 and 1139-1140 vs `(-0.26, -0.45, -0.08)` at line 1445).

## Code Changes

- `src/hands/loader.ts`:
  - Updated `MPFB_GRIP_SPECS.prybar` finger/thumb curl angles, splay, and local right-hand grip offset/rotation so all four fingers and the thumb wrap cleanly around the real `13.9 mm` cord-wrapped shaft with positive skin clearance and zero penetration.
- `src/core/engine.ts`:
  - Unified all three `prybarRoot` mount sites (lines `752-754`, `1139-1140`, `1444-1445`) to `position.set(0, -0.025, 0)` and `rotation.set(-0.08, -0.35, -0.04)` so the cord wrap sits squarely inside the closed hand while keeping the full forged shaft, leather keeper, and split claw visible above the fist without enlarging the tool.
- `src/hands/prybarGripProximity.test.ts`:
  - Added a real-GLB geometric regression test verifying zero penetrating skin vertices (`0 / 7,834`) and tight fingertip/thumb/palm proximity (`0.4 mm` to `4.5 mm`) across 5 stride animation phases (`phaseS = 0.0, 0.14, 0.27, 0.41, 0.54`).

## Measured Before vs. After (Real GLB Skin to Pry Bar Cord Wrap)

| Bone / Region | Baseline `5fa7c86c` min signed dist | Baseline penetrating verts | Candidate v1 min signed dist | Candidate v1 penetrating verts |
| --- | --- | --- | --- | --- |
| `hand_r` (palm) | `-12.1 mm` | `139 / 985` | `+2.15 mm` | `0 / 985` |
| `index_03_r` (tip) | `+17.3 mm` | `0 / 474` | `+0.85 mm` | `0 / 474` |
| `middle_03_r` (tip) | `+19.0 mm` | `0 / 509` | `+0.69 mm` | `0 / 509` |
| `ring_03_r` (tip) | `+11.5 mm` | `0 / 483` | `+0.92 mm` | `0 / 483` |
| `pinky_03_r` (tip) | `-0.8 mm` | `6 / 477` | `+0.50 mm` | `0 / 477` |
| `thumb_03_r` (tip) | `-10.6 mm` | `142 / 439` | `+0.73 mm` | `0 / 439` |
| **Total right hand skin** | **`-12.1 mm` to `+19.0 mm`** | **`690 / 7,834`** | **`+0.50 mm` to `+2.15 mm`** | **`0 / 7,834`** |

Because `prybarRoot` is parented under `rightHandAnchor` alongside the right-hand mesh, these exact contact clearances are preserved identically across all five tested stride bob and wrist sway phases (`0.0, 0.14, 0.27, 0.41, 0.54`).

## Verification

- `npx tsc --noEmit`: PASS
- `npx vitest run src/hands/prybarGripProximity.test.ts src/hands/heroLoader.test.ts src/hands/nearLightKnee.test.ts src/world/camp/crate-tools.test.ts`: PASS (`4/4` files, `14/14` tests)
- `npm run build`: PASS (`built dist/ in 19.2 s`)

## Unmarked Proof Stills (`origin/agent/hands-prybar-grip-proofs` @ `ad497658b6e7121e999c19b8f496734c340e3e8b`)

| Proof Path | Dimensions | Bytes | File SHA-256 |
| --- | --- | --- | --- |
| `proofs/hands-prybar-grip/hands.test.prybar-v1.film.2720x1530.png` | `2720x1530` | `2,517,124` | `e61d733ad0125cef048edb8a1277da7697ae6031f54d0d5e690ac64cab645123` |
| `proofs/hands-prybar-grip/hands.test.before.close.920x950.png` | `920x950` | `728,696` | `5093d79b29494c24df622c3f03c68adefa2e3fd76b968f97399bbad8dd994a94` |
| `proofs/hands-prybar-grip/hands.test.after-v1.close.920x950.png` | `920x950` | `731,392` | `67d0aef236644884ec12607a5c8f17955a9627fbe9d505584aa000ea0fd72da3` |
| `proofs/hands-prybar-grip/hands.test.prybar-v1.phase-0.14.1280x720.png` | `1280x720` | `671,204` | `7055a382d0f2600ecbe16770503f47a70c739ae58dd9755f9819118b8ce092c0` |
| `proofs/hands-prybar-grip/hands.test.prybar-v1.phase-0.27.1280x720.png` | `1280x720` | `677,181` | `3b8a265e15c108a66336cfc5cae53b9b585ed2fd83349d115a817a6ed8696d97` |
| `proofs/hands-prybar-grip/hands.test.prybar-v1.phase-0.41.1280x720.png` | `1280x720` | `675,357` | `3127f7489b316d361948973dd99f055825fdf370ba8a3ed44ff8ba27d47c7289` |

## Next Step

With `1.9 GB` free on `/` and the right-hand pry bar candidate complete and verified, the next step is to branch a wholly separate candidate (`agent/hands-torch-basket`) cleanly from `origin/main` (`5fa7c86c`) to address the left-hand torch iron cage / oil-soaked linen vs. bright brass collar contrast against `T-A`.
