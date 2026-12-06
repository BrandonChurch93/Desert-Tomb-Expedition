# Area 7 Live Scorpion Emergence Fix & Parity Report

Evidence class: deterministic source-level simulation (`src/walk/camp-to-scorpion-trigger-trace.test.ts`). This is NOT browser or visible-pixel proof.

No edits were made to `src/creatures/scorpion.ts` (geometry, rest pose, or clearance), gallery layout, route scripts, camera, lights, sound, settings, references, or existing Area 4/5/6/7 gallery-torch tests.

## 1. Single-Clock, Single-Owner Emergence Path

- Authoritative clock: `MechanismState.scorpionEmergeTicks` (`src/scenes/mechanisms.ts`) starts at `0`, increments by `1` per `stepMechanisms()` tick once `m.scorpionEmerged && !m.scorpionDefeated`, and resets to `0` in `resetScorpionAfterSetBack()`. `stepMechanisms()` no longer teleports `m.scorpionPosition` to `SCORPION_FIGHT_POS` on the trigger tick.
- Authoritative transform owner: `BlockoutScene.syncScorpionRig(m)` (`src/scenes/blockout.ts`, called from `syncFromMechanisms()`) is the sole code path driving `ScorpionRig` from `m.scorpionEmergeTicks`:
  - Before emergence (`!m.scorpionEmerged`): keeps `ScorpionRig` at rest (`tick = 0`, `action = 'rest'`, `yaw = +1.571 rad`).
  - On `m.scorpionEmerged`: steps `ScorpionRig` from its current `rig.readTelemetry().tick` up to `m.scorpionEmergeTicks`, issuing `setAction({ action: 'emerge', targetXZ: [0.0, -98.8] })` at tick `0` and `setAction({ action: 'hiss' })` at `SCORPION_EMERGE_HISS_TICK = 240`.
  - Copies `ScorpionRig.bodyGroup.position` back to `m.scorpionPosition` so mechanism telemetry reflects the rig's true continuous world position.
  - Idempotent / zero double-step: repeated `syncFromMechanisms(m)` calls on the same simulation tick execute `0` extra `rig.step()` calls.

## 2. Ordinary Walking vs Inspection Parity

`src/core/engine.ts` (`setPhase3View('scorpion.test')` at `scorpionEmergeTicks = 300` and `corridors.gallery` at `scorpionEmergeTicks = 240`) now runs through the exact same `syncBlockoutVisuals()` -> `syncScorpionRig()` state transitions as ordinary live walking, producing bit-for-bit identical `tick`, `action`, `bodyWorld`, and `bodyYawRad` without changing the existing film take.

## 3. Verification Summary (Simulation Only)

- Negative control (legacy overwrite bug): overwriting `bodyGroup.position` directly without stepping `ScorpionRig` produces the `5.143 m` single-tick jump while `tick = 0`, `action = 'rest'`, and `bodyYawRad = +1.571 rad`.
- Positive unseeded walk (`tick = 0` at Area 1 Camp -> Area 6 -> Area 7 left pillar 2 -> right pillar 7 trigger):
  - Starts at rest (`tick = 0`, `action = 'rest'`).
  - Advances continuously with `maxSingleTickStepM = 0.0276 m` (`< 0.035 m`).
  - Arrives at `[-0.005, -2.879, -98.809]` facing the aisle `+Z` (`bodyYawRad = 0.145 rad`) at tick `240` (`action = 'emerge'`), transitions to `action = 'hiss'` at tick `241`, and holds `[-0.005, -2.805, -98.808]` at tick `300`.
  - 5 repeated `syncFromMechanisms()` calls on tick `300` keep `tick = 300` and identical `bodyWorld` (no double-step).
  - Inspection path (`scorpionEmergeTicks = 300`) matches live walk bit-for-bit.

## 4. Open Items (Left for Separate Patch)

- Live player strike (`strike_scorpion` in `src/walk/live-step.ts` still returns `'none'`).
- Live scorpion defeat (`scorpionDefeated` transition and body fall in live controls).
- Live scorpion collision / strike setback (`sb_gallery_scorpion` trigger in `stepLiveTicks` / `colliders.ts`).
