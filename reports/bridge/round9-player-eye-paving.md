# Blade Bridge R9 — Player's-Eye Motion Check of R8 Paving on Selected R5 Half-Disc Control

## Control & Candidate Setup
- **Base**: `origin/main` (`f83ab78e88798d1fe2c2da91823df4094b1f1d82`).
- **Selected control (`r9-control-orig-paving`)**: Reconstructed ONLY the lead-selected R5 central half-disc geometry from `f884a0444b806befd87aa765d473c99bcf93bd22` (`src/world/bridge/geometry.ts`, plus its regression test in `src/world/bridge/bridge.test.ts`) on top of `f83ab78e`, keeping original paving (`atlas.bridgeDeck`, `bumpScale: 0.08`), ribs, chains, bronze finish, lighting, deck profile, collision, abutment, route, and timing unchanged.
- **Candidate (`r9-candidate-r8-paving`)**: Exact same R5 central half-disc control + R8 limestone paving (`atlas.deckPaving` + `bumpScale: 0.15` in `src/world/bridge/textures.ts` and `src/world/bridge/materials.ts` from `agent/bridge-r8` `2087e053`), holding deck color (`0xd0c8ba`), roughness (`0.86`), environment response (`0.28 * f`), neighbouring ledges (`ledgeStone`), lighting, and geometry unchanged.
- **Reference copies reused**: Verified ignored copies of `S06.png` (`01a5a843…44`) and `kit/04-LOOK.md` (`5c907eba…6d`); no repeat transfer. No R8 film captures were remade.

## How the Start Was Reached (Initialized Room, Not Full Playthrough)
- In the current codebase, the Hall of Pillars sunbeam door (`pillarsFarDoorOpenProgress`) and Blade Bridge chain (`bridgeChainPulled` → `bridgeSwingProgress`) have no live hand or keyboard interactable yet.
- Therefore, to reach the deployed Blade Bridge threshold (`Area 5`, carried lit torch active, oil basin and far fire bowls lit, `bridgeSwingProgress = 1`), the harness opened `?mode=live&tier=rough&scene=blockout`, stepped the scripted walkthrough via `window.__DTE__.step(...)` to the Area 5 bridge threshold (`x = 0, z = -56.04, yaw = 0`), and then released `FixedClock` (`clock.release()`) via a harness-only Playwright route hook so the unmodified live `requestAnimationFrame` loop and real keyboard/mouse listeners drove the player.
- **Honest status**: This is an **initialized room**, not a full manual playthrough from Dig Camp.

## Live-Play Collider Finding (Unmodified Collision)
- During actual live keyboard walking (`KeyW`) forward from the near threshold (`z = -56.04`) onto the bridge deck, horizontal movement stops at `z = -57.16`.
- Cause (verified in `src/scenes/colliders.ts` and `world/layout.json`): `colliders.ts` builds static non-moving `BoxCollider` volumes for `Bronze blade 1..4` at their rest centres (`z = -57.4, -58.9, -60.4, -61.9`, width `1.5 m`); `z = -57.4 + 0.04 + 0.20 = -57.16`.
- Per brief, collision was left untouched. To test both threshold crossing/return AND true midspan pause/look-down/look-back, the offline matched test runs two sequences:
  1. **Threshold sequence** (`tick 15048`, `z = -56.04 → -57.16 → -55.21`): walk onto deck, pause, look down underfoot, look back up, turn 180°, return across threshold.
  2. **True midspan sequence** (`tick 15255`, `z = -59.00 → -60.16 → -59.14`, initialized via autopilot past Blade 2 into the bay between Blade 2 at `-58.9` and Blade 3 at `-60.4`): walk across midspan bay, pause midspan, look down (`pitch = -0.94 rad`) underfoot, look back up (`pitch = -0.10 rad`), turn 180° (`yaw = -3.1416 rad`) to look straight back at Blade 2 & Blade 1, and walk back toward Blade 2.

## Separated Real-Time Live Rate vs Offline Fixed-Tick Footage

### Phase A — Real-Time Live Keyboard & Mouse Playtest (`?mode=live`, `KeyW`, `ArrowRight`, mouse drag)
The headless Chromium SwiftShader runner **cannot keep 60 Hz real time**:

| Build | Wall Time | rAF Frames | Measured FPS | Sim Ticks | Sim Ticks/s | Real-Time Ratio | Kept Real Time? |
|---|---:|---:|---:|---:|---:|---:|---|
| Control (R5 hub + original paving) | 187.40 s | 110 | 0.59 fps | 414 | 2.21 ticks/s | 3.7% | No |
| Candidate (R5 hub + R8 paving) | 182.23 s | 110 | 0.60 fps | 406 | 2.23 ticks/s | 3.7% | No |

- R8 paving adds **zero frame-rate penalty** (`0.59 → 0.60 fps`, `+0` draw calls).
- Live unmarked stills saved separately under `live-realtime/` in `agent/bridge-r9-proof`.

### Phase B — Deterministic Fixed-Tick Offline Playback (`1.00×` speed, `10 fps` × `6 ticks/frame`)
Because real-time live mode runs at ~3.7% real-time on headless SwiftShader, exact side-by-side comparison uses deterministic 60 Hz fixed-tick playback feeding the **exact same `stepBlockoutLive` input sequence** (`0.0000 m`, `0.0000 rad`, `0` tick delta, `+0` draw calls across all 9 matched key stills). This is **offline fixed-tick footage** and is not claimed as ordinary real-time play.

| Sequence / Phase (Deck or Blade ROI) | Lum (Ctrl → R8) | Grad (Ctrl → R8) | Grad CV (Ctrl → R8) | Laplacian (Ctrl → R8) | Frame-to-Frame Mean (Ctrl → R8) |
|---|---:|---:|---:|---:|---:|
| Threshold: walk onto deck (`f0..9`) | 80.09 → 81.55 (+1.46) | 5.44 → 5.55 (1.02×) | 0.136 → 0.133 | 15.87 → 16.11 | 21.79 → 22.60 |
| Threshold: pitch down underfoot (`f14..23`) | 115.90 → 121.04 (+5.14) | 2.48 → 2.54 (1.03×) | 0.792 → 0.774 | 6.75 → 6.83 | 23.05 → 23.86 |
| Threshold: hold look-down (`f19..23`) | 128.69 → 135.10 (+6.42) | 1.11 → 1.14 (1.03×) | 0.001 → 0.000 | 2.55 → 2.58 | 0.03 → 0.01 |
| Threshold: pitch back up (`f23..28`) | 109.62 → 114.17 (+4.55) | 2.96 → 3.04 (1.03×) | 0.709 → 0.687 | 8.19 → 8.30 | 37.17 → 38.68 |
| Threshold: return across threshold (`f48..63`) | 123.04 → 123.04 (-0.00) | 1.48 → 1.48 (1.00×) | 0.210 → 0.209 | 4.15 → 4.16 | 8.74 → 8.74 |
| Midspan: walk forward (`f0..8`) | 94.24 → 94.39 (+0.16) | 5.34 → 5.35 (1.00×) | 0.245 → 0.247 | 14.82 → 14.83 | 35.06 → 35.23 |
| Midspan: pitch down underfoot (`f12..21`) | 116.81 → 120.61 (+3.79) | 2.60 → 2.63 (1.01×) | 0.482 → 0.478 | 7.19 → 7.25 | 28.27 → 29.10 |
| Midspan: hold look-down (`f17..21`) | 131.72 → 137.75 (+6.03) | 1.45 → 1.47 (1.01×) | 0.000 → 0.000 | 3.61 → 3.63 | 0.02 → 0.01 |
| Midspan: pitch back up (`f22..27`) | 103.35 → 105.94 (+2.58) | 3.18 → 3.21 (1.01×) | 0.414 → 0.409 | 8.88 → 8.97 | 53.14 → 54.91 |
| Midspan: look back at blade upper edge (`f51..58`) | 98.78 → 98.76 (-0.02) | 5.71 → 5.72 (1.00×) | 0.000 → 0.000 | 15.68 → 15.71 | 0.01 → 0.01 |

## Findings & Answers to R9 Questions
1. **Do the fine pits shimmer or disappear underfoot?** **No.** Side-by-side unmarked visual inspection (`live-03-deck-look-down.png`, `mid-02-look-down.png`) confirms that R8 paving replaces the original paving's straight diagonal ruler scratches with natural multi-scale limestone mottling, clustered mineral pits, and organic branching fissures that remain crisp and properly scaled directly underfoot. Across all walking and pitch-tilt phases, gradient coefficient of variation (`0.136 → 0.133`, `0.792 → 0.774`), high-frequency Laplacian energy (`15.87 → 16.11`), and static hold frame-to-frame delta (`0.01`) show zero shimmer, crawl, or mip collapse. Because the surface holds cleanly in motion, no gentler fallback relief treatment was needed.
2. **Does the blade's straight upper edge stay clear while looking back?** **Yes.** Both looking forward (`live-02-deck-pause.png`, `mid-03-look-up.png`) and looking back across the bridge toward the threshold (`mid-04-look-back-blades.png`), the selected R5 semicircular half-disc hub tucks flush beneath the straight top spine bar on both blade faces, keeping the straight upper edge crisp and unbroken (`lum 98.78 → 98.76`, `grad 5.71 → 5.72`).
3. **Threshold & neighbouring ledge invariance**: Returning across the threshold (`return-across-threshold`) shows `0.00` luminance delta and `1.00×` gradient ratio, confirming `ledgeStone` (`atlas.bridgeDeck`) is untouched.

## Verification
- `npm run typecheck`: PASS
- `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts`: PASS (16/16 tests, including R5 central sun-boss regression and R8 deck relief tests)
- `npm run walk`: PASS (`24532` ticks, `408.87 s`, all 10 areas & escape checks)

## Proof Artifacts (`agent/bridge-r9-proof`)
- `control-orig-paving/live-realtime/` (6 unmarked live PNGs) & `control-orig-paving/offline-fixed-tick/` (9 matched PNGs + `r9-control-orig-paving-offline-threshold-1x.mp4` + `r9-control-orig-paving-offline-midspan-1x.mp4`) + `r9-control-orig-paving-metrics.json`
- `candidate-r8-paving/live-realtime/` (6 unmarked live PNGs) & `candidate-r8-paving/offline-fixed-tick/` (9 matched PNGs + `r9-candidate-r8-paving-offline-threshold-1x.mp4` + `r9-candidate-r8-paving-offline-midspan-1x.mp4`) + `r9-candidate-r8-paving-metrics.json`
- `round9-player-eye-paving.md`
