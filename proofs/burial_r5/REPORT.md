# Burial R5 Technical Report — Ordinary Desktop Live Turn-Away & Walk-Back

## Summary

On branch `agent/burial-r5-live-proof` (branched off `agent/burial-r4-gaze-timing` `8c503597` with `origin/main` merged), we demonstrated one ordinary desktop player standing beside the open sarcophagus inside Area 8 (Burial Chamber) deliberately turning away via real desktop mouse drag and walking back toward the doorway via real `KeyW` input, with zero camera or finish changes.

- **Entry method (clearly identified test-only engine initializer)**: `?mode=live&tier=rough&scene=blockout&seed=1922&liveStart=burial_open` invokes `Engine.initLiveBurialOpenForTest()` (`src/core/engine.ts`, wired in `src/main.ts` only when `mode === 'live' && sceneKind === 'blockout'`). It initializes the real `WalkSimulation` state in Area 8 (`[-1.312, -3.0, -110.25]`, `yaw = -0.95 rad`, `pitch = -0.58 rad`, `burialOilLit = true`, `sarcophagusUnlocked = true`, `sarcophagusLidOpenProgress = 1.0`, `maskLifted = false`) and syncs `blockout.burialUnit.setLidSlide(1)` + `syncBlockoutVisuals()`. Every subsequent tick executes through the standard desktop `requestAnimationFrame -> stepBlockoutLive() -> stepLiveTicks()` loop.
- **Mouse-input accounting**: Exact 1:1 match (`0.000000 rad` yaw error, `0.000000 rad` pitch error) across 30 `mousemove` drag events (`+740 px` X, `-192 px` Y at `0.0025 rad/px` -> `-1.85 rad` yaw, `+0.48 rad` pitch).
- **Zero forced gaze / pull-back**: `0.000000 rad` drift during the 17-tick hold beside the open sarcophagus, `0.000000 rad` pull-back during the 12-tick hold turned away, and `0.000000 rad` drift during the 56-tick `KeyW` walk back (`0.9534 m` along `[+0.3194, 0, +0.8983]` toward the Area 8 exit doorway).
- **Visual assessment & decision on finish/camera**: No camera or burial-finish change was warranted or applied.

## Stage-by-Stage Evidence

Full numeric telemetry and mouse accounting are recorded in `proofs/burial_r5/LIVE_RECEIPT.txt`. All 5 frames in `proofs/burial_r5/stills/` are small (960x540 PNG, `3.5 MB` total), unmarked renders from the real desktop live canvas:

| Frame | Tick | Area | Position (m) | Yaw / Pitch (deg) | Key Check |
|---|---:|---:|---|---|---|
| `live_01_beside_open_sarcophagus.png` | 4 | 8 | `[-1.312, -3.0, -110.25]` | `-54.431° / -33.232°` | Open sarcophagus, gold mask, mummy, lit oil troughs, sun disc visible |
| `live_02_hold_zero_input.png` | 21 | 8 | `[-1.312, -3.0, -110.25]` | `-54.431° / -33.232°` | `+17` ticks, `0.000000 rad` drift, `0.000000 m` drift |
| `live_03_deliberate_turn_away.png` | 164 | 8 | `[-1.312, -3.0, -110.25]` | `-160.428° / -5.730°` | 30 mouse events (`+740px, -192px`), `0.000000 rad` yaw/pitch error; facing burial doorway |
| `live_04_hold_turned_away.png` | 176 | 8 | `[-1.312, -3.0, -110.25]` | `-160.428° / -5.730°` | `+12` ticks turned away, `0.000000 rad` pull-back |
| `live_05_walk_back_away.png` | 232 | 8 | `[-0.9926, -3.0, -109.3517]` | `-160.428° / -5.730°` | `+56` ticks of `KeyW`, walked `0.9534 m` toward doorway, sarcophagus corner clears frame, `0.000000 rad` yaw/pitch drift |

## Honest Visual Evaluation Against Immutable References

Compared side by side (unmarked) against immutable `S10.png`, `T-F.png`, and `kit/04-LOOK.md`:

- **Area 8 burial view (`live_01`, `live_02`)**: The gold burial mask reads clearly with warm burnished gold, lapis-blue and gold Nemes stripes, dark inlaid kohl eyes, and polychrome beaded collar; the woven linen mummy wrappings and polychrome enamel pectoral/bands sit cleanly inside the open speckled black-granite sarcophagus with gold trim and slid lid cartouche; warm oil-trough flames and the embossed gold back-wall sun disc frame the chamber cleanly. No clipping, z-fighting, or finish defect appears in the real live view, so no burial camera or finish change is warranted.
- **Turned-away doorway view (`live_03`, `live_04`, `live_05`)**: Looking back out through the Area 8 stone doorway into Area 7 (Hall of Statues), two horizontal black jackal-head guardian meshes protrude across the Area 7 doorway threshold. That geometry belongs to Area 7 (outside Burial R5 scope) and is noted factually without modifying Area 7.

## Verification & Constraints

- `npx vitest run src/walk/burial-gaze-isolation.test.ts src/capture/filmShots.test.ts`: 8/8 passed.
- `npx tsc --noEmit`: passed (exit 0).
- Disk budget respected: `3.5 MB` total for the 5 unmarked frames (`140 MB` free on `/dev/root`); no repeat of completed film or native MP4 clips.
- Preserved all prior branches, sound stop, full-resolution render hold, no public deploy, no paid calls, and immutable reference SHA-256s verified in `proofs/burial_r5/MANIFEST.txt`.
