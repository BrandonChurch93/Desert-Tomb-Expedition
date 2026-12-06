# Area 7 Scorpion Encounter Trigger & Mechanism-to-Rig Trace

Evidence class: deterministic source-level simulation (`src/walk/camp-to-scorpion-trigger-trace.test.ts`), continuing the unseeded camp-to-Area-7 walk (`tick = 0` at Area 1 Camp through Area 6 Key Room and Area 7 left pillar 2 dark wall torch) using ordinary controls (`stepLiveTicks` + `interactLive` + `BlockoutScene.syncFromMechanisms`). This is NOT browser or visible-pixel proof.

No edits were made to `src/creatures/scorpion.ts`, route scripts, camera, lights, sound, settings, or any existing Area 4/5/6/7 tests.

## 1. Where the Scorpion Encounter First Triggers

In `stepMechanisms()` (`src/scenes/mechanisms.ts:547-555`), emergence triggers on the first tick where `!m.scorpionEmerged && !m.scorpionDefeated` and either:

- Right pillar 7 wall torch (`GALLERY_TORCHES[13]`, `[+3.4, -1.5, -94.85]`) is lit (`m.galleryTorchesLit[13] === true`), OR
- The walker passes `SCORPION_TRIGGER_Z = -94.85` (`walkerPos[2] <= -94.85 && walkerPos[2] >= -104.5`).

In the unseeded walk, stopping at `[+2.3, -3.5, -94.30]` (south of `SCORPION_TRIGGER_Z`) and lighting right pillar 7 with the carried lit torch sets `m.galleryTorchesLit[13] = true`. On the very next simulation tick, `m.scorpionEmerged` flips from `false` to `true`.

## 2. Mechanism-to-Rig Update Path: Instantaneous Jump, Not Advance

When emergence triggers:

- `stepMechanisms()` (`src/scenes/mechanisms.ts:553-554`) immediately overwrites `m.scorpionPosition` from `SCORPION_REST_POS = [-2.3, -2.9, -103.4]` to `SCORPION_FIGHT_POS = [0.0, -2.9, -98.8]` — a `5.143 m` single-tick teleport (`Math.hypot(2.3, 4.6)`).
- `BlockoutScene.syncFromMechanisms()` (`src/scenes/blockout.ts:1324-1331`) writes `m.scorpionPosition` directly onto `this.refs.scorpionMesh.position` (which aliases `this.scorpionRig.bodyGroup`, `blockout.ts:523`) and sets `rotation.z = m.scorpionDefeated ? Math.PI : 0`.
- Neither `BlockoutScene.syncFromMechanisms()`, `BlockoutScene.step()`, `stepLiveTicks()`, nor `engine.stepBlockoutLive()` ever calls `scorpionRig.setAction(...)` or `scorpionRig.step()`.
- Result in live simulation: `scorpionRig.bodyGroup` teleports `5.143 m` in 1 tick while `scorpionRig.readTelemetry()` remains frozen at `tick = 0`, `action = 'rest'`, `bodyYawRad = +1.571 rad` (`+X` sideways instead of facing `+Z` toward the player), with internal `posX/posZ` still at the rest bay (`distanceToWalkerM = 7.749 m` instead of `2.8 m`).

## 3. What Ordinary Player Controls Actually Set (and Where the Encounter Fails)

- `interactLive()` (`src/walk/live-step.ts`) has no `strike_scorpion` handler: pressing interact at `[0, -3.5, -96.0]` facing `[0, -2.9, -98.8]` while carrying `prybar` returns `{ action: 'none', detail: 'Nothing within reach' }`. `m.scorpionHitsTaken` stays `0`, `m.scorpionDefeated` stays `false`, and `sim.state.stateId` remains `'gallery_approaching'` (never entering `'gallery_scorpion_fight'`).
- `stepLiveTicks()` and `WalkSimulation.stepOneTick()` do not trigger `sb_gallery_scorpion` on proximity or during `m.scorpionTailRaised === true`, and `src/scenes/colliders.ts` has no scorpion solid collider. Walking straight through `SCORPION_FIGHT_POS` to `z <= -98.95` succeeds with `0` collisions and `setBackCount = 0`.

## 4. Difference from the Pre-Stepped `scorpion.test` Inspection

In `src/core/engine.ts:1634-1650` (`setPhase3View('scorpion.test')`), after calling `syncBlockoutVisuals()`, the inspection view manually drives the rig outside the live gameplay loop:

1. `rig.resetToRest()`
2. `rig.setAction({ action: 'emerge', targetXZ: [0.0, -98.8] })` + `240` ticks of `rig.step()`
3. `rig.setAction({ action: 'hiss' })` + `60` ticks of `rig.step()`

That produces `tick = 300`, `action = 'hiss'`, smooth 8-leg IK advance, and `+Z`-facing yaw (`|bodyYawRad| < 0.25 rad`) — behavior that is completely absent from ordinary live gameplay.
