# Job 494zp — Treasury Leg Software-Headset Walkthrough Report

- **Clock (MST):** 2026-12-24 07:02:15 MST (`MEASURED`)
- **Base commit (126th):** `c4e3028a4fddb1af12321534b0e3baf65f7cacaa` (`STATED`)
- **Branch:** `candidate/treasury-leg-494zp` (tool and report only; zero game code changes) (`STATED`)
- **Built bundle:** `code bebe40dbb1ba` (`bebe40dbb1bae53733a8ad700a8d730bb4ab377e15cc9f92bc202e4653624947`, cold build `rm -rf dist && npm run build`) (`MEASURED`)
- **Tool:** `tools/treasury-leg-494zp.mjs` (`STATED`)
- **Headset harness:** `iwer 2.9.2` (`metaQuest3` profile) in headless Chromium at `rough` tier (`320x180`) — **software headset only; real Quest 3 stays `UNKNOWN`** (`STATED` / `UNKNOWN`)
- **GPU call:** none (`STATED`)

## Summary

| Run | Mode | Scope | Seeded start | Steps | Set-backs | Page errors | Forbidden calls | Game ticks / s | Wall s (limit) | Status |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|
| Run 1 | `controller` | Whole walk + Area 4a Treasury leg | No (unseeded from Camp start; `e.place`/`e.mech` forbidden) | 27/27 PASS (`MEASURED`) | 0 (`MEASURED`) | 0 (`MEASURED`) | 0 (`MEASURED`) | 14,259 / 237.65 s (`MEASURED`) | 3,676.108 s (5,400 s) (`MEASURED`) | PASS (`MEASURED`) |
| Run 2 | `hand` (tracked hands) | Area 4a Treasury leg only | **Yes** (Camp tracked-hand prybar/torch pickup, then `e.place(0, -39.75, -Math.PI/2)` + `e.mech({ pillarsOilLit: true, pillarsOilFireProgress: 1 })`) | 7/7 PASS (`MEASURED`) | 0 (`MEASURED`) | 0 (`MEASURED`) | 0 (`MEASURED`) | 1,711 / 28.517 s (`MEASURED`) | 634.849 s (3,600 s) (`MEASURED`) | PASS (`MEASURED`) |

## Run 1 — Controllers, Whole Walk + Treasury Leg (`MEASURED`, `code bebe40dbb1ba`)

Unseeded from Camp start (`[25.556, -1.2, 55.011]`). Zero `e.place` or `e.mech` calls (`forbiddenCalls = 0`).

| # | Area | Step | Result | Wall s | Notes (`MEASURED`) |
|---:|---|---|---|---:|---|
| 1 | 1 | `start` | PASS | 15.972 | `pos=[25.556, -1.2, 55.011] state=camp_arrival` |
| 2 | 1 | `camp_tools` | PASS | 123.283 | `prybar=rides_at, disc=rides_at, torch=other_hand` |
| 3 | 1 | `light_torch` | PASS | 139.920 | `lit=true far=0.94` |
| 4 | 2 | `door_seal_open` | PASS | 543.370 | `door_open(Sun disc turned in door seal) turned=true open=0.879 far=0.696` |
| 5 | 3 | `ramp_descent` | PASS | 945.796 | `press_dart_stone_prybar pos=[0, -3.5, -28.606] area=4` |
| 6 | 4 | `pillars_oil_lit` | PASS | 981.137 | `lit=true fire=1` |
| 7 | 4 | `pillars_mirrors_door` | PASS | 1,216.331 | 4 mirrors aligned, `seal=true door=1` |
| 8 | **4a** | **`treasury_doorway`** | **PASS** | **1,302.366** | `pos=[6.263, -3.5, -39.75] area=4a` |
| 9 | **4a** | **`treasury_chest`** | **PASS** | **1,322.093** | `opened=true creaturesScattered=true drewBar=true barLoc=rides_at draw=pickup(Picked up prybar) far=0.88 at=[9.924,-2.79,-39.961] fallback=none sb=0` |
| 10 | **4a** | **`treasury_jewel`** | **PASS** | **1,327.451** | `taken=true act=take_treasury_jewel(Took gold scorpion jewel) far=0.88` |
| 11 | **4a** | **`treasury_exit`** | **PASS** | **1,371.840** | `pos=[0.238, -3.5, -39.75] area=4` |
| 12 | 4 | `enter_bridge` | PASS | 1,719.161 | `pos=[0, -54.76] area=5` |
| 13 | 5 | `bridge_basin_lit` | PASS | 1,742.164 | `lit=true fire=1` |
| 14 | 5 | `bridge_chain_pulled` | PASS | 1,768.752 | `pull_bridge_chain pulled=true swing=1` |
| 15 | 5 | `bridge_crossed` | PASS | 2,229.740 | `pos=[0, -65.264] bridgeSetBacks=0` |
| 16 | 6 | `take_key` | PASS | 2,307.297 | `take_key trap=true keyLoc=rides_at` |
| 17 | 6 | `draw_prybar` | PASS | 2,323.792 | `pickup(Picked up prybar) loc=main_hand jammed=false` |
| 18 | 6 | `jam_gears` | PASS | 2,325.943 | `jam_gears bar=gear_recess small gear hand 0.95 m ticksAfterKey=144 ceilingDownM=0.092 spareSeconds=17.55` |
| 19 | 6 | `pull_prybar_from_gears` | PASS | 2,351.197 | `pull_prybar_from_gears far=0.817 waitTicks=180 loc=rides_at` |
| 20 | 6 | `exit_keyroom` | PASS | 2,404.948 | `pos=[-0.019, -71.72] area=7` |
| 21 | 7 | `scorpion_defeated` | PASS | 2,638.376 | `defeated=true strikes=4 loops=4 fightSetBacks=0 pos=[-0.005, -97.649]` |
| 22 | 7 | `enter_burial` | PASS | 2,667.851 | `pos=[-0.2, -105.168] area=8` |
| 23 | 8 | `light_burial_oil` | PASS | 2,671.465 | `burialOilLit=true state=burial_lit` |
| 24 | 8 | `unlock_sarcophagus` | PASS | 2,691.316 | `unlock_sarcophagus unlocked=true` |
| 25 | 8 | `push_sarcophagus_lid` | PASS | 2,759.512 | `push_sarcophagus_lid lidOpen=1` |
| 26 | 8 | `lift_mask` | PASS | 2,773.897 | `lift_mask escapeActive=true maskLoc=main_hand` |
| 27 | 9 | `escape_canyon_mouth` | PASS | 3,675.869 | `state=escape_canyon_mouth area=1 pos=[4.368, -1.2, 28.642] escapeSetBacks=0` |

## Run 2 — Tracked Hands, Treasury Leg Only (`MEASURED`, `code bebe40dbb1ba`, Seeded Start)

**Seeded start (`STATED`):** In Camp, tracked hands picked up `prybar` (stowed at `rides_at`) and `torch` (held in `other_hand`); then `e.place(0, -39.75, -Math.PI / 2)` placed the walker on the Hall of Pillars center aisle facing east toward the Treasury doorway, and `e.mech({ pillarsOilLit: true, pillarsOilFireProgress: 1 })` lit the hall. All Treasury leg movement (arm-swing locomotion, 327 hand-swing steps total) and interactions (chest pry + jewel pinch) ran purely via tracked hands with `e.place`/`e.mech` locked out (`forbiddenCalls = 0`).

| # | Area | Step | Result | Wall s | Notes (`MEASURED`) |
|---:|---|---|---|---:|---|
| 1 | 1 | `start` | PASS | 18.724 | `pos=[25.556, -1.2, 55.011] state=camp_arrival` |
| 2 | 1 | `seed_camp_tools` | PASS | 205.684 | `prybar=rides_at, torch=other_hand (tracked-hand pickup)` |
| 3 | 4 | `seed_place_pillars` | PASS | 230.491 | `SEEDED START at [0, -39.75] yaw=-pi/2, pillarsOilLit=true, area=4` |
| 4 | **4a** | **`treasury_doorway`** | **PASS** | **372.537** | `pos=[6.353, -3.5, -39.75] area=4a` |
| 5 | **4a** | **`treasury_chest`** | **PASS** | **480.684** | `opened=true creaturesScattered=true far=0.88 at=[9.924,-2.79,-39.962] pry_treasury_chest(Pried open treasury chest) sb=0` (note: waist belt draw grabbed `brush` before prybar; deliberate empty-hand pinch at chest touch box pried open chest with prybar in inventory) |
| 6 | **4a** | **`treasury_jewel`** | **PASS** | **485.781** | `taken=true act=take_treasury_jewel(Took gold scorpion jewel) far=0.88` |
| 7 | **4a** | **`treasury_exit`** | **PASS** | **634.657** | `pos=[0.147, -3.5, -39.75] area=4` |

## Limitations & Hardware Caveat

- Both runs used the `iwer 2.9.2` software headset (`metaQuest3` profile) with CPU software WebGL rendering in headless Chromium (`STATED`).
- **Real Quest 3 hardware behavior, frame rate, and physical hand-tracking ergonomics stay `UNKNOWN`.**
