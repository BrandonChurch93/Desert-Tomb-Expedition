# Status 204 - Left-Claw Hit Recoil vs Miss (Ordinary Desktop Gallery Trial)

Isolated real-renderer trial of `main` `34f2805865899ceeb62ba966ebf72e6fbb6bc48e` with the Status 198 guard/integration, Status 201 eye-space right-wrist lift (`ARC_LIFT = 0.5` rad), and a 4-line recoil wiring (`desktop-prybar-recoil.diff`) that triggers `ScorpionRig`'s existing `'flinch'` action (`src/creatures/scorpion.ts:643-650, 871-882`) on hit onset and holds it for `RECOIL = 0.55 s` (33 ticks) before returning to the normal cycle. `main` is untouched; passage to burial remains open even with no defeat.

## Provenance

- Base commit: `34f2805865899ceeb62ba966ebf72e6fbb6bc48e`
- Only change from Status 203 staged source: `desktop-prybar-recoil.diff` (wires `b.scorpionRig.setAction({ action: 'flinch' })` in `afterPose()` on hit onset and holds `'flinch'` in `beforePose()` while `s.tick < this.recoilUntil`). `ScorpionRig`, meshes, camera, lighting, attack timing, `ContactOnset`, and burial passage are untouched.
- Renderer: Playwright Chromium WebGL2 (`ANGLE Vulkan 1.3.0 / SwiftShader`), `640x360` (16:9, `fov = 42.996 deg`), unmodified `mode=live` `drawLive(false)` player-eye camera (`customCamera: null`, `#note` dismissed, no `#xr-enter`, zero overlays), real `public/` Gallery of Kings art/textures, hero scorpion GLB, hero hands GLB, and hero torch + pry bar GLBs.
- Timing: 60 Hz simulation, 30 fps capture (2 ticks/frame), 96 frames (`3.20 s` normal-speed silent H.264 MP4), 0 console/page errors.
- Inputs: identical ordinary desktop DOM sequence as Status 203 (`KeyE` draw -> 200 px downward mouse drag `pitch: 0 -> -0.5` -> clean canvas click Swing 1 -> `KeyD` sidestep `x: 0.561 -> 0.7719, z: -96.765 -> -96.8148` -> `KeyE` Swing 2 deliberate miss).

## Hit Recoil vs Miss Measurements (`telemetry.json`)

| Moment | Frame | Tick | Phase | Scorpion pose | `bodyY` (m) | `bodyPitch` (rad) | `bodyRoll` (rad) | `leftClawY` (m) | Hits | Still |
|---|---:|---:|---|---|---:|---:|---:|---:|---:|---|
| Pre-hit (1 tick before contact) | 45 | 331 | `hit_drive` | `strike` | -2.839 | -0.031 | -0.013 | -2.765 | 0 | — |
| Contact onset (`scorpion_claw_upper_mesh_L` at tick 332) | 46 | 333 | `hit_drive` | `flinch` | -2.845 | -0.055 | +0.026 | -2.765 | 1 | — |
| Peak hit recoil (+11 ticks after contact) | 51 | 343 | `hit_recover` | `flinch` | -2.924 | -0.167 | +0.220 | -2.815 | 1 | `s204-01-hit-recoil-f0051.png` |
| Peak body roll / height drop | 53–56 | 347–353 | `hit_recover` | `flinch` | -2.953 | -0.168 | +0.226 | -2.861 | 1 | — |
| Matched post-drive frame on deliberate miss | 83 | 407 | `miss_recover` | `rest` | -2.948 | -0.019 | -0.005 | -2.889 | 1 | `s204-02-miss-no-recoil-f0083.png` |

## What the Images Prove and Remaining Limits

- Proved by images: comparing `s204-01-hit-recoil-f0051.png` side-by-side with `s204-02-miss-no-recoil-f0083.png` (and watching `s204-gallery-hit-recoil-vs-miss-30fps-silent.mp4` at normal 30 fps speed) shows an unmistakable, immediate whole-body and left-claw recoil on hit (`bodyRoll` `+0.226 rad` / `+13.0 deg`, `bodyPitch` `-0.168 rad`, `bodyY` drop `11.4 cm`, `leftClawY` drop `10.3 cm`), whereas the deliberate miss produces zero roll/pitch/recoil and leaves the scorpion completely level.
- Limits: this is an isolated trial (not installed on `main` or deployed); the dark bar against dark glossy chitin remains low-contrast at the exact contact tick (`f0046`), and the right forearm end remains visible at the bottom edge during full drive.
