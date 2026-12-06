# Treasury R3 — Isolated Optional Chest Live & Scripted Interaction

- **Branch:** `agent/treasury-r3` (branched from shared `origin/main` at `426fe30`)
- **R1/R2 Originals Preserved:** `agent/treasury-r1` remains untouched at `e69dfb4f1caee6d33334fa8a76da41e9ede786e6` (art kept strictly separate; zero art/lighting/sound/score/deployment/`main` changes in R3)
- **Kit Compliance:** Checked against `kit/02-SUBJECT.md` (SP8), `kit/sheets/treasury.md`, `src/walk/STATE-TABLE.md`, and `src/walk/state-table.json`. Zero kit conflicts: `state-table.json` is untouched, the route-table beat `pry_treasury_chest -> treasury_chest_opened` and exact scripted route length are preserved, and no mandatory checkpoint, pickup message, score, or exit requirement was added.

## Summary of Changes

1. **Two-step simulation & scripted dwell split (`src/walk/simulation.ts`, `src/perform/performer.ts`)**
   - Added `'take_treasury_jewel'` to `ScriptAction`.
   - `pry_treasury_chest` opens the chest (`treasuryChestOpened = true`) and transitions `stateId` to `'treasury_chest_opened'` while leaving `treasuryJewelTaken = false` so the gold scorpion jewel remains visible on the cloth.
   - `take_treasury_jewel` requires `treasuryChestOpened && !treasuryJewelTaken`, sets `treasuryJewelTaken = true`, and does not mutate `stateId` or add a checkpoint/requirement.
   - Split the existing Area 4a chest dwell within the exact same tick budget (`performAction` consumes 1 tick):
     - `simulation.ts` (`buildFullRouteScript`): `wait 11` → `wait 5` + `take_treasury_jewel` + `wait (6 - 1/60)` (exact 661 ticks total, 0 tick drift).
     - `performer.ts`: `wait 11` → `wait 5` + `take_treasury_jewel` + `wait (6 - 1/60)`, and fallback `wait 14` → `wait 6` + `take_treasury_jewel` + `wait (8 - 1/60)` (exact same total ticks).

2. **Isolated live interaction (`src/walk/live-step.ts`, `src/main.ts`)**
   - Added Step 4 in `interactLive` targeting `TREASURY_CHEST_INTERACT_POS = [10.85, -2.63, -39.962]` (desktop reach `1.8 m`, hand reach `0.6 m`).
   - Closed chest: requires `prybar` via `checkTransitionTools('pry_treasury_chest')`, fires `pry_treasury_chest`, and returns `treasury_chest_opened` with `treasuryJewelTaken === false`.
   - Open chest with jewel present: requires a subsequent deliberate nearby press (`!by || !by.useOnly`), fires `take_treasury_jewel`, and returns `treasury_jewel_taken`. A visitor may also walk away and leave the jewel on the cloth.
   - Already taken: repeated presses are strict no-ops (`null`).
   - `src/main.ts`: added `!e.repeat` guard on desktop `KeyE` / `KeyQ` keydown handlers so a held key cannot trigger both pry and take in a single hold.

3. **Minimum render-facing glue (`src/world/treasury/geometry.ts`, `src/world/treasury/index.ts`, `src/scenes/blockout.ts`)**
   - Separated the single scorpion jewel lapis inlay mesh (`treasury_gold_scorpion_jewel_inlay`) with identical geometry, material, and transform (zero art change) and exposed `jewelMeshes: readonly THREE.Mesh[]`.
   - Added `setJewelTaken(taken: boolean)` on `TreasuryUnit` to toggle visibility of both `treasury_gold_scorpion_jewel` and `treasury_gold_scorpion_jewel_inlay` with no duplicate jewel mesh.
   - Wired `this.treasuryUnit.setJewelTaken(m.treasuryJewelTaken)` in `src/scenes/blockout.ts`.

## Exact Scripted Walk Proofs (Unmarked Walker-Eye 1280×720)

Captured from real `?mode=autopilot&tier=preview` runs of `buildFullRouteScript({ includeTreasury: true, escapeRun: true })` from tick 0 into Area 4a (`ENTERED_4A` at `tick=9238`, `pos=[5.215, -39.75]`), walker eye `[10, -1.85, -40.162]` looking at `[10.85, -2.62, -39.962]`, `vfov=55°`.

| Stage | Exact Tick | `stateId` | `opened` | `taken` | BEFORE (`426fe30`) SHA-256 | AFTER (`agent/treasury-r3`) SHA-256 |
| --- | ---: | --- | --- | --- | --- | --- |
| Closed | `9460` | `pillars_lit` | `false` | `false` | `c294589eee85d4f2e0aa53fdea5dcc4e32cb9efb3e1b480e27a57f23f58f3f1d` | `c294589eee85d4f2e0aa53fdea5dcc4e32cb9efb3e1b480e27a57f23f58f3f1d` |
| Pry action fires | `9461` | `treasury_chest_opened` | `true` | `false` (after) / `true` (before) | — | — |
| Open & present (+2.0 s) | `9581` | `treasury_chest_opened` | `true` | `false` (after) / `true` (before) | `c42e3362d9b975c7ede6ebed1601a61d8ab81bcac464896d249adea1a6af2c22` | `c42e3362d9b975c7ede6ebed1601a61d8ab81bcac464896d249adea1a6af2c22` |
| Take action fires | `9762` | `treasury_chest_opened` | `true` | `true` | (not split) | `firstTakenTick=9762` (`9461 + 301`) |
| Taken (+7.0 s) | `9881` | `treasury_chest_opened` | `true` | `true` | `c42e3362d9b975c7ede6ebed1601a61d8ab81bcac464896d249adea1a6af2c22` | `777b69feb18b7831815b5af44915348ad9107d7b89c502729bbfd2d270977201` |

Pixel diffs across the actual walk:
- **BEFORE (`426fe30`):** `closed -> open` = `295,370 px` (`32.0497%`, `maxDelta=239`); `open -> taken` = `0 px` (`0%` — jewel remained permanently on the cloth).
- **AFTER (`agent/treasury-r3`):** `closed -> open` = `295,370 px` (`32.0497%`, `maxDelta=239`, bit-identical art); `open -> taken` = `7,347 px` (`0.7972%`, `maxDelta=112` — gold scorpion jewel and lapis inlay cleanly removed).

Unmarked artifacts in `reports/treasury-r3/`:
- `r3_before_walker_closed.png`, `r3_before_walker_open.png`, `r3_before_walker_taken.png`
- `r3_after_walker_closed.png`, `r3_after_walker_open.png`, `r3_after_walker_taken.png`
- `r3_after_walk_silent.mp4` (`1280×720`, 24 fps, 90 frames, 3.75 s, H.264, silent `-an`)

## Verification

- `npm run typecheck`: clean (`tsc --noEmit` exit 0).
- `npx vitest run src/walk/ src/perform/ src/world/treasury/treasury.test.ts`: **7 test files, 97/97 tests passing**, including `src/walk/treasury-chest.test.ts` (5 tests covering reach/position, required `prybar`, two-step pry vs deliberate take, repeated input no-op, held-vs-new press via `stepSessionFrame`, optional bypass & leave-jewel completion, deterministic dual replays of `buildFullRouteScript` and `runWholeTakeWithFallback`, and single jewel + inlay visibility with zero duplicate mesh).
