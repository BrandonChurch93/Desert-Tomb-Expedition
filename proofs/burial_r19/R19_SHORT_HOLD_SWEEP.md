# Burial R19: Shorter Film-Only Gaze Hold Sweep & First-Moving-Second Angular Trace

Date: 2026-12-06  
Branch: `agent/burial-r9-drag-look-isolation`  
Scope: Code-only sweep preserving R17 and R18 untouched; holds route ticks (`liftTick = 20991`, `walkResumeTick = 21051`), take duration, desktop live, XR, sound, prompts, references (`kit/04-LOOK.md`, `kit/sheets/burial.md`), settings, and `main` strictly fixed. Zero renders, clones, or playable-branch edits.

> **Epistemic boundary**: All visibility figures measure **unobstructed geometry in the recorded camera** (53-point wrapped-forehead sample, `70°` HFOV / `43.00°` VFOV at 16:9, `60 Hz` sim, `30 fps` film, `seed = 1922`), NOT viewer perception; perceived appearance remains **UNKNOWN**.

## Sweep Results (`runShortHoldSweep`)

| Candidate | Hold (s) | Recov cap / rate | Visible (s / 30fps fr) | Full-view (s) | Step before / onset / 1st moving s (°/tick) | Yaw / Pitch @ walk start (+1.00 s) | Yaw @ +0.25 s / +0.50 s / +1.00 s moving | Full recovery (+deltaS) |
|---|---|---|---|---|---|---|---|---|
| `unchanged_0.00s` | `0.00` | `95°/s`, `4.5 Hz` | `0.333 s` (`10` fr) | `0.283 s` | `0.000°` / `1.583°` / `0.893°` | `4.00°` / `0.59°` | `1.30°` / `0.00°` / `0.00°` | `+1.350 s` |
| `hold_0.10s_95dps` | `0.10` | `95°/s`, `4.5 Hz` | `0.450 s` (`14` fr) | `0.400 s` | `0.000°` / `1.583°` / `0.893°` | `6.76°` / `1.00°` | `2.20°` / `0.00°` / `0.00°` | `+1.467 s` |
| `hold_0.15s_95dps` | `0.15` | `95°/s`, `4.5 Hz` | `0.483 s` (`15` fr) | `0.433 s` | `0.000°` / `1.583°` / `0.893°` | `7.86°` / `1.16°` | `2.55°` / `0.00°` / `0.00°` | `+1.500 s` |
| `hold_0.20s_95dps` | `0.20` | `95°/s`, `4.5 Hz` | `0.550 s` (`17` fr) | `0.500 s` | `0.000°` / `1.583°` / `0.893°` | `10.61°` / `1.57°` | `3.44°` / `1.12°` / `0.00°` | `+1.567 s` |
| `hold_0.25s_95dps` | `0.25` | `95°/s`, `4.5 Hz` | `0.600 s` (`18` fr) | `0.550 s` | `0.000°` / `1.583°` / `0.960°` | `13.28°` / `1.96°` | `4.31°` / `1.40°` / `0.00°` | `+1.617 s` |
| `hold_0.20s_120dps` | `0.20` | `120°/s`, `5.5 Hz` | `0.533 s` (`16` fr) | `0.467 s` | `0.000°` / `2.000°` / `0.913°` | `4.34°` / `0.99°` | `1.10°` / `0.00°` / `0.00°` | `+1.300 s` |

## Plain Tradeoff Assessment

1. **Pure shorter hold at unchanged `95 deg/s`, `4.5 Hz`**:
   - Tradeoff remains monotonic: `0.10–0.15 s` adds only `4–5` film frames (`0.333 s -> 0.450–0.483 s`) while lifting first-return-step yaw residual from `4.00°` to `6.76°–7.86°` (and `0.20 s` crosses `10.61°`). First-moving-second peak step stays identical (`0.893°/tick`) and yaw reaches `0.00°` by `+0.50 s` of running for `<= 0.15 s` holds.
2. **Paired `0.20 s` hold + mildly brisker `120 deg/s`, `5.5 Hz` film-only recovery**:
   - Extends unobstructed geometry in frame by **+60%** (`0.333 s -> 0.533 s`, `10 -> 16` frames @ 30 fps) without materially worsening first-return-step angle (`4.34°` yaw / `0.99°` pitch vs `4.00°` / `0.59°` unchanged) and finishes full recovery `0.05 s` earlier (`+1.300 s` vs `+1.350 s`).
   - Remaining tradeoff: turn-onset yaw speed increases by 26% (`2.000°/tick` vs `1.583°/tick`), while first-moving-second peak step remains essentially unchanged (`0.913°/tick` vs `0.893°/tick`).
3. **Recommendation**: Keep the playable/recorded timing **unchanged** until rendered pixels on an eligible host show whether the `0.333 s` (`10`-frame) reveal is actually too short visually; if it is, `hold_0.20s_120dps` is the cleanest film-only option on the table.
