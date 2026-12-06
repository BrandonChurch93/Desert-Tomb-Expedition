# Treasury R4 — R3 Two-Step Chest Logic + R2 Jewel/Cloth/Wood Craft Integration

- **Branch:** `agent/treasury-r4` (fresh integration branch from latest shared `origin/main` `6928296b`)
- **Preserved Originals (untouched):**
  - R1 & R2 art: `agent/treasury-r1` (`e69dfb4f1caee6d33334fa8a76da41e9ede786e6`)
  - R3 logic & proofs: `agent/treasury-r3` (`9b2be9ab13015a43417875fc490dfc5ed381e104`)
- **Constraints Respected:** Fixed route timing (`0` tick drift), optional bypass & exit, `src/walk/state-table.json`, hints, score, lighting/exposure, sound, references/licences, chest-figure, other rooms, and `main` are completely untouched. Zero `bpy`, zero hidden duplicate or stale double jewel.

## Modular Commit Separation on `agent/treasury-r4`

1. **Step 1 (`242d13f3`) — R3 interaction port alone on `6928296b`:**
   - Isolated two-step chest interaction (`pry_treasury_chest` → open-and-present; deliberate nearby `take_treasury_jewel` → taken), live-step nearby reach & `prybar` gate, desktop `KeyE`/`KeyQ` `!e.repeat` guard, and minimum `setJewelTaken` glue.
2. **Step 2 (`2a050316`) — Combine R3 logic with selected R2 jewel/cloth/wood craft (`4753a57e`):**
   - Vaulted riveted cedar/bronze lid, sculpted rumpled dark burlap/linen cushion, and sculpted gold-and-lapis scorpion jewel.
   - Both `treasury_gold_scorpion_jewel` (gold body) and `treasury_gold_scorpion_jewel_lapis` (dorsal lapis inlays) bound cleanly to `setJewelTaken`, verified with zero duplicate jewel mesh.
3. **Step 3 (`a4b2fccf`) — Separated optional art-only refinement (`src/world/treasury/geometry.ts`):**
   - **Visible chest thickness:** Added bevelled thick cedar inner rim collar (`treasury_hero_chest_rim_wood`, ~4.8 cm wall thickness, visible even when `treasury.glb` loads).
   - **Soft depression in the linen:** Deepened the central concave nest (`nestDip = -0.026`) with soft radial gathers and recessed crease AO so the empty gathered linen unmistakably holds the jewel's resting hollow.
   - **Curled tail & two claws readability:** Adjusted scorpion presentation (`jYaw = -0.64`, `jScale = 0.98`, `jx = 10.880`, `jy = -2.636`), arched the 5-segment curled tail + stinger, and widened the twin open crescent pincer claws while preserving 100% closed-lid clearance (zero poke-through).
4. **Step 4 (this commit) — Real nearby manual input tests, full S05 + actual walk proofs (`R3 logic alone` vs `R3+R2`), silent walk clip, and report.**

## Unmarked Camera Proofs: R3 Logic Alone vs R3+R2

Captured from real `?mode=autopilot&tier=preview` runs of `buildFullRouteScript({ includeTreasury: true, escapeRun: true })` from tick 0 (`ENTERED_4A` at `tick=9238`):
- **Unchanged S05 camera** (`PILLARS_TREASURY_STILL_CAMERAS['treasury.s05']` from `world/layout.json` P05, verified against `references/approved/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` and `kit/04-LOOK.md`): `p=[6.0, -2.124, -38.004]`, `lookAt=[13.868, -2.733, -44.146]`, `vfov=50.0°`.
- **Actual walk camera:** `[w.x, w.eyeY, w.z]` → `[10.85, -2.62, -39.962]`, `vfov=55.0°`.
- **Exact ticks:** `closed` = `9460` (`opened=false, taken=false`), `pry` fires at `9461`, `revealed` = `9581` (`+2.0 s`, `opened=true, taken=false`), `take` fires at `9762` (`9461 + 301`), `carried-away` = `9881` (`+7.0 s`, `opened=true, taken=true`), `returned-empty` = walker walks out to `x=5.98` at `tick=10701` and returns to chest vantage (`opened=true, taken=true`).

| Comparison | Camera | `closed -> revealed` | `revealed -> carried-away` | `carried-away -> returned-empty` |
| --- | --- | --- | --- | --- |
| **R3 logic alone (`242d13f3`)** | Actual walk | `295,370 px` (`32.05%`) | `7,347 px` (`0.80%`, `maxDelta=112`) — flat dark square on flat brown tray | `0 px` (`0%`, stays empty) |
| **R3 logic alone (`242d13f3`)** | Unchanged S05 | `13,310 px` (`1.44%`) | **`0 px` (`0%`) — flat jewel completely invisible from S05** | `183,667 px` (torch moved with walker back to `x=5.98`) |
| **R3 + R2 (`a4b2fccf`)** | Actual walk | `345,882 px` (`37.53%`) | **`11,508 px` (`1.25%`, `maxDelta=243`) — gold scorpion with curled tail & two claws lifted cleanly off hollow linen** | `0 px` (`0%`, stays empty, soft linen depression visible) |
| **R3 + R2 (`a4b2fccf`)** | Unchanged S05 | `15,376 px` (`1.67%`) | **`534 px` (`0.06%`, `maxDelta=209`) — gold scorpion clearly visible in S05 before take and cleanly absent after** | `183,667 px` (torch moved with walker back to `x=5.98`) |

## Proof Originals in `reports/treasury-r4/`

- **R3 logic alone (8 unmarked 1280×720 PNGs):** `r4_r3_only_{walk,s05}_{closed,revealed,carried_away,returned_empty}.png`
- **R3 + R2 (8 unmarked 1280×720 PNGs):** `r4_r3_plus_r2_{walk,s05}_{closed,revealed,carried_away,returned_empty}.png`
- **Silent walk clip:** `r4_r3r2_walk_silent.mp4` (`1280×720`, 24 fps, 128 frames, 5.33 s, H.264, silent `-an` — shows walk-up → closed → revealed → carried-away → walk-away → returned-empty)

## Verification

- `npm run typecheck`: clean (`tsc --noEmit` exit 0).
- `npx vitest run src/walk/ src/perform/ src/world/treasury/treasury.test.ts`: **7 test files, 98/98 tests passing**, including `src/walk/treasury-chest.test.ts` (6 tests) proving:
  - real nearby manual walking via `stepLiveTicks` from doorway (`x=6.2`, out of reach) into reach (`<= 1.8 m`),
  - held use press via `stepSessionFrame` (`trigger: 1` held across 6 frames fires `pry_treasury_chest` once and never takes the jewel),
  - manual walk-away (`x < 7.5`) and return while open-with-jewel (out-of-reach blocks take; chest remains open & jewel present on return),
  - deliberate nearby press taking the jewel,
  - manual walk-away and return empty (`opened=true, taken=true`, repeated presses no-op),
  - required `prybar`, optional bypass & leave-jewel completion, deterministic dual replays of `buildFullRouteScript` & `runWholeTakeWithFallback`, and single gold + lapis jewel visibility with zero duplicate mesh.
