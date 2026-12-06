# Area 4 Live Mirror/Sun-Seal & Live Door Visual Sync

- **Branch:** `agent/area4-live-door` (branched from `origin/main` `a1b436a3`)
- **Scope:** Strictly Area 4 live mirror/sun-seal puzzle actions and live door visual-collider sync. Area 5 bridge collision and Areas 5–7 are completely excluded.
- **Render margin note:** `/dev/root` had `287 MB` free (< `600 MB` production render threshold), so verification uses deterministic unit/integration tests and an instrumented source-level simulated walk (`vitest`), with zero Chromium production renders launched. No Status 174 or Look Pick files were opened, copied, transferred, rendered, or attached.

## What `origin/main` (`a1b436a3`) Already Had vs Lacked

Already present in `origin/main`:
- Canonical Area 4 bounds (`PILLARS_BOUNDS`: `[-5, -3.5, -53]` to `[5, 5.5, -28]`) and 4 bronze mirror stand centres (`PILLARS_MIRRORS[0..3]`) in `src/world/pillars/spec.ts`.
- Canonical simulation state and door timer in `src/scenes/mechanisms.ts`: `mirrorsAligned: [boolean × 4]`, `areAllMirrorsAligned(m)`, `sunBeamHitsSeal`, and `pillarsFarDoorOpenProgress` advancing `+ dtSeconds / 3.0` while `sunBeamHitsSeal` is true.
- Canonical Area 4 visual and collider sync inside `BlockoutScene.syncFromMechanisms()` (`src/scenes/blockout.ts`): `pillarsUnit.setMirrorAngle()`, `pillarsUnit.setBeamActive()`, `pillarsUnit.setFarDoorOpen()`, and `Far door leaf` collider active state (`m.pillarsFarDoorOpenProgress < 0.85`).

What `origin/main` lacked (exact 2 defects fixed):
1. **No live Area 4 mirror/sun-seal interaction in `src/walk/live-step.ts` (`interactLive`)**: pressing `KeyE` / interacting in `?mode=live` inside Area 4 always returned `{ action: 'none' }`, leaving `mirrorsAligned` all `false`, `sunBeamHitsSeal = false`, and the Area 4 far door permanently shut at `z = -52.8 m` during an ordinary live walk from camp.
2. **Live Area 2 hero tomb door slab visual desync in `src/world/front/index.ts` & `src/scenes/blockout.ts`**: `heroDoorSlab` (`front_door_slab_hero`) only copied `built.entrySlab.position.y` inside `frontUnit.update(t)`, which `stepBlockoutLive()` -> `syncFromMechanisms()` never calls, causing the drawn Area 2 hero slab to stay visually closed while the collider and underlying `entrySlab` opened.

## Smallest Integration List

Production files (3 files):
1. `src/walk/live-step.ts`: Add canonical Area 4 room-bounds (`PILLARS_BOUNDS`) + per-mirror reach (`PILLARS_MIRROR_DESKTOP_REACH_M = 1.8`, `PILLARS_MIRROR_HAND_REACH_M = 0.65`) interaction in `interactLive()`, aligning `PILLARS_MIRRORS[0..3]` strictly in canonical optical order (`0 -> 1 -> 2 -> 3`) and setting `sunBeamHitsSeal = true` (`stateId = 'pillars_mirrors_aligned'`) only once `areAllMirrorsAligned(m)` is true.
2. `src/world/front/index.ts`: Expose `syncDoorSlab()` on `FrontUnitResult` to copy `heroDoorSlab.position.y = built.entrySlab.position.y` (and call it from `update(t)`).
3. `src/scenes/blockout.ts`: Call `this.frontUnit.syncDoorSlab()` inside `syncFromMechanisms()` immediately after updating `this.refs.tombDoorSlab.position.y`.

Verification & report files (2 files):
4. `src/world/pillars/pillars-live-door.test.ts`: Deterministic regression tests + zero-seeded instrumented source-level simulated walk from tick 0 at Area 1 Camp into Area 5.
5. `reports/pillars/area4-live-mirror-door.md`: This report.

## Exact Exposure of State (Seeded vs Reached)

- **Seeded Area 4 unit tests (Tests 1–3 in `pillars-live-door.test.ts`)**: explicitly seed only the walker's `(x, y, z)` and `areaId = '4'` (or `'3'` / `'4a'` for out-of-room checks) via `makeSeededArea4()` while keeping all mechanisms at default initial state (`mirrorsAligned = [false×4]`, `sunBeamHitsSeal = false`, `pillarsFarDoorOpenProgress = 0`):
  - **No interaction out of reach / out of room / out of order**: verified at aisle centreline `x = 0` (`2.0 m > 1.8 m`), far door `[0, -52.0]`, Mirrors 1/2/3 before Mirror 0, Area 3 (`z = -27.5`), Area 4a treasury (`x = 5.4`), and tracked hand beyond `0.65 m` — all return `{ action: 'none' }`.
  - **In-order mirror alignment & beam/door progression**: mirrors 0, 1, 2 each return `align_mirror` with `sunBeamHitsSeal = false`, `pillars_mirror_beams.visible = false`, and `pillarsFarDoorOpenProgress = 0`; mirror 3 (4/4) sets `sunBeamHitsSeal = true`, `stateId = 'pillars_mirrors_aligned'`, and `pillars_mirror_beams.visible = true` via `syncFromMechanisms()` alone; `stepLiveTicks()` advances `pillarsFarDoorOpenProgress` to `~0.50` at 90 ticks (`1.5 s`, leaves slid `±0.70 m`, colliders still active) and `1.0` at 181 ticks (`3.0 s`, leaves slid `±1.40 m`, colliders inactive, `Box3` leaves clear walker body and `resolveHorizontalCollision` returns `[]`).
  - **Unchanged neighbours**: verified Area 3 ramp (`rampBrazierLit`, `dartStonePressed`), Area 4a treasury (`treasuryChestOpened`, `treasuryJewelTaken`, `treasuryWallBrushed`), and Area 5 bridge (`bridgeChainPulled`, `bridgeSwingProgress`, `bridgeOilBasinLit`, and Area 5 `Bronze blade` collider centres) remain completely untouched.
- **Reached state — zero seeded state (Test 4 in `pillars-live-door.test.ts`)**: fresh `WalkSimulation(1, 60)` at `tick = 0`, `areaId = '1'` (Area 1 Dig Camp), driven exclusively by `stepLiveTicks()`, `interactLive()`, and `BlockoutScene.syncFromMechanisms()` with zero teleports, zero inventory seeding, and zero mechanism patches:
  1. Area 1 Camp: walked to open crate, picked up `torch`, `disc`, `prybar`, lit `torch` at oil lamp.
  2. Area 2 Canyon & Tomb Front: walked to `[0, 1.8]`, opened tomb door (`door_open`), stepped 481 ticks (`tombDoorOpenProgress = 1.0`, `entrySlab` lowered `3.2 m`, `syncDoorSlab()` invoked).
  3. Area 3 Entry Ramp -> Area 4 Hall of Pillars (`0` setbacks).
  4. Area 4 Hall of Pillars: confirmed centreline out-of-reach press returns `none`, walked to each of the 4 bronze mirrors in order (`0 -> 1 -> 2 -> 3`), triggered `sunBeamHitsSeal = true`, stepped 181 ticks (`pillarsFarDoorOpenProgress = 1.0`), and walked cleanly across the open Area 4 far door threshold (`z = -53.0`) onto the Area 5 near ledge (`z <= -54.0`, `areaId = '5'`, `setBackCount = 0`).

## Verification Commands Passed

- `npm run typecheck` — PASS (0 errors)
- `npx vitest run src/world/pillars/pillars-live-door.test.ts src/world/pillars/pillars.test.ts src/scenes/blockout.test.ts src/walk/out-of-reach.test.ts src/world/front/front.test.ts` — PASS (5 files, 35/35 tests)
- `npm run walk` — PASS (full route + all setback & escape checks)
