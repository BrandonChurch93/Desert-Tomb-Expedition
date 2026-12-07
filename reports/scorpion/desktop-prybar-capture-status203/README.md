# Status 203 - Ordinary Desktop Gallery Pry-Bar Swing Evidence

Isolated real-renderer trial of `main` `34f2805865899ceeb62ba966ebf72e6fbb6bc48e` with the Status 198 guard/integration (`reports/scorpion/desktop-prybar-onset-status198/integration.mjs` + `guard/desktop-prybar-guard.ts`) and Status 201 eye-space right-wrist lift patch (`ARC_LIFT = 0.5` rad around `+X`). No code trial files are included in this evidence commit; `main` is unchanged.

## Provenance

- Base commit: `34f2805865899ceeb62ba966ebf72e6fbb6bc48e`
- Trial patched sources (kept out of this evidence branch):
  - `src/walk/desktop-prybar.ts` SHA256 `c89ed871a9eb6a7f1c3a66074957c6374147f8c662207054bbfabe878fc8ec5f`
  - `src/core/engine.ts` SHA256 `8d9ce8593c5101e8370fc33e741223b8c70c1eb3754a586ce031ee4f6db069d4`
  - `src/scenes/blockout.ts` SHA256 `27f431719e8bd3df5c5e0333b436b9edd1cf931c7e090ffad6e5d5469d1af7aa`
  - `src/walk/live-step.ts` SHA256 `a171cf3d50e2ed1e6b17ff2eb551d175f352c20d5d119de9a300e5396df63ad3`
- Renderer: Playwright Chromium WebGL2 (`ANGLE Vulkan 1.3.0 / SwiftShader`), `640x360` (16:9, `fov = 42.996 deg`), unmodified `mode=live` `drawLive(false)` player-eye camera (`customCamera: null`, `#note` dismissed `display: none`, no `#xr-enter`, zero overlays), real `public/` Gallery of Kings art/textures, hero scorpion GLB, hero hands GLB, and hero torch + pry bar GLBs.
- Timing: 60 Hz simulation, 30 fps capture (2 simulation ticks per rendered frame), 96 frames (`3.20 s` normal-speed silent H.264 MP4), 0 console/page errors.
- Setup vs recorded ordinary controls: setup placed the walker at camp/key tool coordinates for `KeyE` pickups (torch, camp oil lamp light, pry bar, key) and entered Area 7 at `x = 0.561, y = -3.5, z = -96.765, eyeY = -1.85, yaw = 0.232, pitch = 0`, warming up 232 live ticks (`tick = 239`) so the scorpion emerged naturally. All 96 recorded frames used only ordinary desktop DOM controls via `bindDesktopControls`.

## Key Tick and Frame Map

Full 96-frame record is in `telemetry.json`.

| Frame | Tick | Elapsed (s) | Phase | Input / Event | Scorpion pose | Walker `(x, z, pitch)` | Hits | Still |
|---:|---:|---:|---|---|---|---|---:|---|
| 0 | 241 | 4.017 | `pre_draw` | Standing level gaze | `rest` | `(0.5610, -96.7650, 0)` | 0 | — |
| 10 | 261 | 4.350 | `draw` | After `KeyE` draw | `rest` | `(0.5610, -96.7650, 0)` | 0 | — |
| 15 | 271 | 4.517 | `drawn_level` | Drawn at level gaze | `hiss` | `(0.5610, -96.7650, 0)` | 0 | `s203-01-drawn-level-f0015.png` |
| 34 | 309 | 5.150 | `aimed_hold` | After 200 px downward mouse drag | `hiss` | `(0.5610, -96.7650, -0.5)` | 0 | `s203-02-aimed-down-f0034.png` |
| 45 | 331 | 5.517 | `hit_drive` | Clean click swing, 1 tick before contact | `strike` | `(0.5610, -96.7650, -0.5)` | 0 | — |
| 46 | 333 | 5.550 | `hit_drive` | Tick 332: `Desktop pry bar: 1 touched scorpion_claw_upper_mesh_L` | `strike` | `(0.5610, -96.7650, -0.5)` | 1 | `s203-03-hit-drive-f0046.png` |
| 55 | 351 | 5.850 | `hit_recover` | Swing 1 recovered | `rest` | `(0.5610, -96.7650, -0.5)` | 1 | `s203-04-hit-recover-f0055.png` |
| 67 | 376 | 6.267 | `miss_hold` | After `KeyD` sidestep | `rest` | `(0.7719, -96.8148, -0.5)` | 1 | — |
| 80 | 402 | 6.700 | `miss_drive` | `KeyE` swing 2 (deliberate miss) | `rest` | `(0.7719, -96.8148, -0.5)` | 1 | `s203-05-miss-drive-f0080.png` |
| 95 | 432 | 7.200 | `miss_settled` | Swing 2 recovered, no extra damage | `rest` | `(0.7719, -96.8148, -0.5)` | 1 | — |

## What the Images Prove vs Simulation Telemetry

- Proved by images: real painted Gallery of Kings mural/pillar and burial doorway behind the emerged hero scorpion; both explorer hands gripping the burning torch (left) and forged pry bar (right) appear on draw (`f0015`), follow the downward mouse-drag gaze (`f0034`), swing the raised right-hand arc across the lower-center frame in player view (`f0046`), and return to resting hold on recovery (`f0055`).
- Visual limitations: dark forged pry bar over dark glossy chitin has low contrast at the contact moment (`f0046`), the right forearm end is visible at the bottom edge during full drive (`f0046`, `f0080`), and without hit recoil or hit feedback the hit drive (`f0046`) and miss drive (`f0080`) look nearly indistinguishable in stills alone; the hit vs miss outcome is established by `telemetry.json`.
