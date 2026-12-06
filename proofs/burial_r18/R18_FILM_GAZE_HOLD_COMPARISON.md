# Burial R18: Film-Only Post-Lift Gaze Hold Comparison (0.00 s vs 0.45 s vs 0.50 s)

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Scope: Code-only comparative geometry & timing study inside the existing `1.00 s` post-lift wait (`tick 20991..21051`, `seed = 1922`, `60 Hz` sim, `30 fps` film, `70°` HFOV / `43.00°` VFOV at 16:9). Preserves R17 untouched; zero changes to `src/core/engine.ts`, playable controls, route, sound, prompt, references (`kit/04-LOOK.md`, `kit/sheets/burial.md`), settings, or `main`.

> **Epistemic distinction (preserved from R17)**: All figures below measure **unobstructed geometry in the recorded camera**, NOT proof of what a viewer perceives. Perceived appearance remains **UNKNOWN** without new rendered pixels.

## Side-by-Side Comparison (`evaluateFilmGazeHoldCandidate`)

| Metric | Unchanged (`0.00 s` hold) | Candidate A (`0.45 s` hold) | Candidate B (`0.50 s` hold) |
|---|---|---|---|
| Wait duration before walking (`tick 20991 -> 21051`) | `1.000 s` (`60` ticks) | `1.000 s` (`60` ticks) | `1.000 s` (`60` ticks) |
| Torso displacement during `1.00 s` wait | `0.000 m` | `0.000 m` | `0.000 m` |
| First visible tick / 30 fps film frame | `20991` / `10496` | `20991` / `10496` | `20991` / `10496` |
| Last visible tick / 30 fps film frame | `21010` / `10505` | `21038` / `10519` | `21052` / `10526` |
| Total unobstructed visibility | `20` ticks (`0.333 s`, `10` frames) | `48` ticks (`0.800 s`, `24` frames) | `62` ticks (`1.033 s`, `31` frames) |
| Full-view (`>= 90%` samples) duration | `17` ticks (`0.283 s`) | `45` ticks (`0.750 s`) | `48` ticks (`0.800 s`) |
| Peak unobstructed samples | `52 / 53` | `52 / 53` | `52 / 53` |
| Peak extent at `1280x720` (area % viewport) | `151 x 101 px` (`1.66%`) | `152 x 103 px` (`1.69%`) | `152 x 103 px` (`1.69%`) |
| Max yaw / pitch step per tick | `1.583°` / `1.000°` (zero snap) | `1.583°` / `1.000°` (zero snap) | `1.583°` / `1.000°` (zero snap) |
| Yaw residual at walk start (`+1.00 s`, target `-160.55°`) | `4.00°` | `30.33°` | `35.08°` |
| Pitch residual at walk start (`+1.00 s`, target `-5.73°`) | `0.59°` | `4.82°` | `6.04°` |
| Smooth recovery completion (`+deltaS` from lift) | `+1.350 s` (`0.35 s` into run) | `+1.817 s` (`0.82 s` into run) | `+1.867 s` (`0.87 s` into run) |

## Key Tradeoff & Desktop/XR Isolation

- **Visibility vs. recovery before walking**:
  - `0.45 s` hold extends unobstructed geometry in frame **2.4x** (`0.333 s -> 0.800 s`, `10 -> 24` film frames @ 30 fps) and full-view duration **2.65x** (`0.283 s -> 0.750 s`) with zero single-frame snap (`1.583°/tick`), while torso stays stationary (`0.000 m`) throughout the `1.00 s` wait.
  - Tradeoff: at the existing `95 deg/s` yaw cap, `0.45 s` leaves `30.33°` yaw residual (`4.82°` pitch residual) when `escape_burial_run` starts at `+1.00 s` (vs `4.00°` / `0.59°` unchanged), completing smooth recovery `0.82 s` into the run; `0.50 s` leaves `35.08°` / `6.04°` and spills `1` tick past walk start.
- **Desktop live & XR isolation**: `verifyDesktopAndXrIsolation()` (`tests/burial-r18-film-gaze-hold.test.ts`) and `src/walk/burial-gaze-isolation.test.ts` confirm `applyAutopilotBurialGaze` is called **only** in `stepBlockoutAutopilot` and **never** in `stepBlockoutLive` or XR `beginSession`/session paths.

## Proposed Film-Only Change (Recorded Only — Not Applied to Playable Branch)

If a distinct film-only branch trial is approved after rendered visual verification on an eligible host, the narrowest change is a `postLiftElapsedS` field on `this.autopilotBurialGaze` inside `Engine.applyAutopilotBurialGaze` (`src/core/engine.ts:635`, autopilot/film-only) holding `w.yaw`/`w.pitch` for `0.45 s` before starting the existing `easeAngle` escape recovery (and optionally pairing with a `135 deg/s` recovery cap only if `< 10°` yaw residual at walk start is required). Zero playable-branch files were modified in R18.
