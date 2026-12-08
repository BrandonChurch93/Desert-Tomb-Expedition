# Status 246 · First-Person Desktop Live-Loop Hall Oil Interaction

- **Branch:** `agent/pillars` (isolated trial; not merged to `main`)
- **Patch tested:** `reports/status-245-hall-oil-spread-trial/hall-oil-progressive-spread.patch` applied to `origin/main` `735f40338a9c99cea81f75afc6545f7b38cd1514`
- **Loop & harness:** Actual playable page (`/?mode=live&scene=blockout&tier=rough&checkpoint=hall-near-trough`) driven by `requestAnimationFrame` (`stepBlockoutLive` + `drawDesktopLive`) and `bindDesktopControls` in headless Chromium (960×540, SwiftShader).
- **Disclosed starting prerequisites only:** `?checkpoint=hall-near-trough` placed the walker at `[-1.55, -3.5, -29.8]` (beside the near-left oil trough, `yaw = 0, pitch = 0`) with a lit torch in `other_hand` (`pickUpTool` + `lightWalkerTorch`). Zero oil state, progress, origin, or flame/light visibility was injected, and neither `setOilFireProgress` nor `interactBlockout` was called directly. (Because `@fontsource/gelasio` is absent from the sandbox's pre-installed `node_modules`, the Vite dev-server harness stubbed `src/hands/font.ts` so the page could boot without modifying game source.)

## What the Player Actually Did (`trace.json`)

1. **Start (`01-start-dark.png`, tick 8):** Walker at `[-1.55, -3.5, -29.8]`, `yaw = 0, pitch = 0`, lit torch in `other_hand`. `oil = { lit: false, progress: 0, origin: null }`, `activeFlames = 0`, all 4 `trough_light_*` intensities `0`.
2. **Deliberate miss (`02-miss-press.png`, tick 32):** Real `keyboard.press('KeyE')` while facing straight ahead down the aisle. Oil stayed unlit (`lit: false, progress: 0, origin: null, activeFlames: 0`); frame is bit-identical to `01-start-dark.png`.
3. **Normal mouse-drag look onto near-left trough (`03-aimed-at-trough.png`, tick 135):** Left-button mouse drag `(-512 px, +316 px)` over 16 steps rotated view to `yaw = 1.28, pitch = -0.79`, looking directly into the dark recessed near-left oil bed (`lit: false, activeFlames: 0`).
4. **Deliberate contact (`04-onset.png`, tick 163):** Real `keyboard.press('KeyE')` while aimed at the near-left recessed oil surface. Oil ignited natively via `bindDesktopControls` -> `interactLive`: `lit: true, progress: 0.0111, origin: [-2.552, -2.906, -30.1]`, `activeFlames: 1` right at the aimed spot.
5. **Natural live progression (`05-middle.png` tick 325, `06-end.png` tick 497):** Mouse drag `(+512 px, -316 px)` returned view to `yaw = 0, pitch = 0`. Live `requestAnimationFrame` ticks advanced progression naturally without external stepping:
   - Middle (`tick 325`): `progress = 0.4611`, `activeFlames = 22/42`; flames advance down the left trough, catch the near-right trough and near-left sconce, while the far-right trough and far tripod brazier stay dark.
   - Near-end (`tick 497`, 45 s SwiftShader watch cap): `progress = 0.9389`, `activeFlames = 42/42`; both full troughs and the far tripod brazier beside the far door are blazing.
6. **Natural reset via restart (`07-after-restart.png`, tick 5):** No in-game restart keybind exists in `bindDesktopControls` / `src/main.ts`; natural browser reload (`page.reload()`) reset `oil = { lit: false, progress: 0, origin: null }`, `activeFlames = 0`, and all 4 trough lights to `0` (frame bit-identical to `01-start-dark.png`).

## Honest Visual & Gameplay Observations

- **Desktop hand/torch and dip visibility:** The carried torch/hand mesh is **not visible in frame** in ordinary desktop `mode=live` (`drawDesktopLive` only mounts the desktop prybar during the scorpion encounter). Only the carried torch's warm point light is present (which warmly lights the foreground columns/floor even while the oil is unlit). Consequently, desktop ignition currently occurs by **eye-aim gaze + reach + `KeyE`/click** with no visible torch-dip animation.
- **Close-up flame card seam:** In `04-onset.png`, looking sharply down into the recessed trough reveals the crossed-quad intersection seam of the flame sprite at close range.
- **No in-game restart keybind:** Reset works cleanly via full page reload, not via an in-game key.

## Original File Hashes (SHA-256)

- `01-start-dark.png`: `5f6cb5b37497a17e0395455904ee7eac9db363bd6fd97b0c88b783cfd236dc38`
- `02-miss-press.png`: `5f6cb5b37497a17e0395455904ee7eac9db363bd6fd97b0c88b783cfd236dc38`
- `03-aimed-at-trough.png`: `c49343c05d00d7f8f9b7dbdaeb8e183395124dcb714002c94a227ec7b7481727`
- `04-onset.png`: `836519fb7696975b0c873a0e8b9ac875569bfcc98c44872d38da100b22e8621f`
- `05-middle.png`: `ca9ec94641ba1c7656aa9caab227e914c30afb17d7040045d01e356f3ea06f7a`
- `06-end.png`: `99388e53ad2437ac2102d6220360794fca2b5460cdbf7e217ce25e06c6fbc4ad`
- `07-after-restart.png`: `5f6cb5b37497a17e0395455904ee7eac9db363bd6fd97b0c88b783cfd236dc38`
- `hall-oil-fpv-live.mp4`: `ce686023fe31ae93ea7ef3e6f5e3e53cce89120257adaec053c64c85b31c8378`
- `trace.json`: `6da68c0b56bb54f99d39e54c3664801c9079eda06c010f0584fb00abed710b22`
