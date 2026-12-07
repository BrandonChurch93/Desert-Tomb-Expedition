# Status 205 - Burial Mask Visibility (Lift, Turn, Drop) in Ordinary Desktop Renderer

Isolated real-renderer trial of `reports/burial/desktop-mask-status204/burial-carry.patch` (preserved at `3e6165198c978cc9db41a3b8f8c4e30bd3ea0585`) applied cleanly onto its base `34f2805865899ceeb62ba966ebf72e6fbb6bc48e`. `main` is untouched; Status 203/204 checkout is untouched; no install, no deployment, no claim of a complete return or continuous walk from camp.

## Provenance

- Base commit: `34f2805865899ceeb62ba966ebf72e6fbb6bc48e`
- Applied patch: `reports/burial/desktop-mask-status204/burial-carry.patch` from `3e6165198c978cc9db41a3b8f8c4e30bd3ea0585` (zero rejects).
- Disclosed staged start: positioned inside the Burial Chamber beside the opened sarcophagus (`x = -1.30, y = -3.5, z = -111.15`, `eyeY = -1.85`, `yaw = -1.494`, `pitch = -0.6042`, `burialOilLit = true`, `sarcophagusUnlocked = true`, `sarcophagusLidOpenProgress = 1`, `key` and `prybar` holstered, lit `torch` in `holder_sarcophagus`, hands free — matching the pre-lift state of `walk.ts` line 63).
- Ordinary desktop inputs after staged start: `KeyE` (lift mask) -> smooth left-button mouse drag turning toward the open Burial Chamber doorway -> `KeyW` short carry step -> `KeyQ` (drop mask) -> smooth left-button mouse drag looking down at the exact drop coordinates.
- Renderer: Playwright Chromium WebGL2 (`ANGLE Vulkan 1.3.0 / SwiftShader`), `640x360` (16:9), unmodified `mode=live` player-eye camera (`#note` and `#xr-enter` removed, zero overlays), 60 Hz sim stepped at 30 fps (2 ticks/frame), 0 console/page errors.

## Findings: Baseline (`burial-carry.patch` Unmodified) vs Small Local Treatment

### 1. When Lifted and When Turning
- **Baseline (`baseline-lifted-cropped-f0008.png`, `telemetry-baseline.json`)**: The golden mask face IS oriented toward the player (`maskPlusZDotToCam = +0.981`) and illuminated by the burial fire troughs, so the starry crown, brow star, eyes, and nose read clearly. However, `DesktopMaskCarry.draw()` places `hand.root` too low and close (`y = -0.25, z = -0.415`), cropping the **lower half of the face (mouth, chin, beaded tassels) and the entire holding right hand** below the bottom edge of the 16:9 viewport.
- **Local treatment (`desktop-mask-treatment.diff`, `s205-01-lifted-turn-treated-f0020.png`, `telemetry-treated.json`)**: Raising and pulling out the hand/mask slightly (`hand.root.position.set(sign * (0.215 + 0.006 * stride), -0.175 + 0.009 * stride, -0.50)`, `mask.position.set(-sign * 0.095, 0.105, -0.065)`) brings the **entire golden face (crown, eyes, nose, mouth, chin, both beaded side tassels) AND the explorer's right hand/sleeve cupping the lower outer edge** cleanly into frame throughout lift, turn, and carry walk, with live firelight highlights shifting across the gold as the player turns.

### 2. When Dropped (`s205-02-dropped-unreachable-f0045.png`)
- **Result: NOT VISIBLE on the Burial Chamber floor during escape.**
- Lifting the mask immediately activates escape (`escapeActive = true`) and raises `escapeSandLevelM.burial` to `0.209 m` within `0.87 s` (exceeding `0.08 m` in `< 0.35 s`).
- Pressing `KeyQ` drops the mask at `y = floorHeightAt(dropX, dropZ) + 0.08` (`-2.92 m` at `[-1.405, -2.92, -110.015]`). On the very next tick, `simulation.ts:324` (`y < floorHeightAt(x, z) + m.escapeSandLevelM[room]`) marks `mask.location = 'unreachable'`, and `DesktopMaskCarry.release()` sets `mask.visible = false` (`location === 'ground'` is false). Looking straight down at the drop coordinates (`s205-02-dropped-unreachable-f0045.png`) therefore shows only empty floor tiles and rising sand until the 8 s auto-return.
- Secondary ground-drop fix included in `desktop-mask-treatment.diff`: when a drop does remain on `'ground'` (outside rising sand), baseline `release()` left `mask.rotation.set(0, 0, 0)` while `shareRestingMask()` applies `upright.rotation.x = +Math.PI / 2`, standing the mask vertically rather than lying face-up; `mask.rotation.set(-Math.PI / 2, 0, 0)` cancels that tilt so a reachable ground drop lies face-up (`+Y`).

## Measured Limits

- Isolated trial only (not installed on `main`, not deployed); no continuous walk from camp and no full escape run claimed.
- The dropped-mask face-up orientation fix in `release()` is verified by transform math (`+PI/2 + -PI/2 = 0`), while an in-chamber drop after `> 0.35 s` of escape sand rise is hidden by `simulation.ts:324` (`location = 'unreachable'`).
- In the treated carry frames, the scorpion's claws are visible just beyond the open Burial Chamber doorway as part of the live Gallery state.
