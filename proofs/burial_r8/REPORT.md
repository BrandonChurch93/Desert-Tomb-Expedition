# Burial R8 Report — Live Prerequisite Audit, Minimal Fix, and Player-Height Comparison

## 1. Pre-Fix Prerequisite Audit & First Concrete Failure
Tested on the ordinary live input path (`stepLiveTicks` + `interactLive` + `blockout.ts` collider sync) starting from default Area 1 spawn (`tick = 0`, `[25.556, 0.45, 55.011]`) with normal inventory acquisition and zero Area 8 seed, camera cue, or teleport:

- **Reachable pre-fix:** Area 1 (all 4 camp tools acquired and `torch` lit at oil lamp via `KeyE`), Area 2 (tomb front door seal brushed and opened via `KeyE`), Area 3 (Entry Ramp), and Area 4 entry (Hall of Pillars up to `z = -52.8`).
- **First concrete pre-fix failure:** Hard-blocked at the **Area 4 far door (`z = -52.8`, `col_4` far door leaves)** because `interactLive()` never wired `align_four_mirrors` (`sunBeamHitsSeal` stayed `false`, `pillarsFarDoorOpenProgress` stayed `0`).
- **Downstream pre-fix failures also identified:**
  - Area 5 (`Bridge of Blades`): `pull_bridge_chain` unwired in `interactLive()`, and `Bronze blade 1..4` colliders in `src/scenes/blockout.ts` stayed permanently frozen at `x = 0` instead of syncing with `bladeAnglesRad[0..3]` / `bladeFallen[0..3]`.
  - Area 6 (`Key Room`): desktop `KeyE` pickup of the bronze `key` did not auto-holster it to the left hip (`holsterTool`).
  - Area 7 (`Gallery of Kings`): `strike_scorpion` and gallery wall torches unwired in `interactLive()`.

## 2. Smallest Isolated Fix (`d3e7e1e9` on `agent/burial-r6-jackal-door`)
- `src/walk/live-step.ts` (+42 lines): wired `KeyE` -> `interactLive()` for Area 4 `align_four_mirrors`, Area 5 `pull_bridge_chain`, Area 6 `key` auto-holster, and Area 7 `strike_scorpion` / gallery torches.
- `src/scenes/blockout.ts` (+6 lines): synced `Bronze blade 1..4` collider X positions with `bladeAnglesRad[0..3]` and `active = !bladeFallen[0..3]`.
- `tests/burial-r8-prerequisite-audit.test.ts` (+151 lines): full live-input expedition test from default Area 1 spawn -> Area 6 normal bronze `key` pickup -> Area 7 -> Area 8 (burial discovery + 0.000000 rad look-away drift + escape) -> Area 7 return (`areaId = "7"`, `z = -101.8`, `setBacks = 0`).
- **Untouched:** film timing, statues, scorpion geometry, spawn, camera, and all sound.
- **Verification:** All 5 Vitest files (`28/28` tests) pass.

## 3. Distinction: Normal Desktop Input Events vs Custom Code in `d3e7e1e9`
- **Normal desktop DOM events (Trial 5):** Playwright drove the ordinary desktop URL (`http://127.0.0.1:4177/?mode=live&tier=rough&scene=blockout&seed=1922`, `960x540`, zero `liveStart`, zero `step()`, zero teleport) exclusively via DOM `keydown`/`keyup` (`167` keydowns, `167` keyups, `18` `KeyE`) and canvas mouse drag (`24` `mousemove`, `sumMovementX = -420`, `sumMovementY = 0`), with `0` console errors.
- **Custom interaction code (`d3e7e1e9`, not on `main`):** The `+42` lines in `src/walk/live-step.ts` and `+6` lines in `src/scenes/blockout.ts` that allow `KeyE` to trigger Areas 4–7 mechanisms and allow the Area 5 swinging blades to clear the bridge path.

## 4. Trial 5 Ordinary Desktop Live Expedition Outcome
- Started at default Area 1 spawn (`tick 4`, `[25.556, 0.45, 55.011]`).
- Acquired all Area 1 tools + lit `torch` (`tick 282`), opened Area 2 tomb door (`tick 2224`), opened Area 4 far door (`tick 3658`), crossed Area 5 swinging blade bridge into Area 6 (`tick 4385`), normally acquired bronze `key` via `KeyE` (`keyEverPickedUp: true`, `keyLoc: "rides_at"`, `stills/r8_01_area6_key_pickup.png`), defeated Area 7 scorpion via `KeyE` (`tick 5110`), approached Area 8 threshold from Area 7 (`z = -102.04`, `stills/r8_02_area7_approach.png`).
- Crossed `z = -105.0` into Area 8, lit burial oil (`stills/r8_03a_burial_entry_lit_player_height.png` at `z = -105.50, eyeY = -1.85`), climbed dais (`feetY = -3.0, eyeY = -1.35`), unlocked sarcophagus with normally acquired `key` and opened lid (`lidProgress = 1`, `stills/r8_03b_burial_open_dais_player_height.png`).
- Deliberate look-away via canvas mouse drag (`-420 px` X -> `yaw 0.127235 -> 1.177235`, held 4 zero-input frames -> **`holdDriftRad = 0.000000`**, `stills/r8_04_burial_look_away.png`).
- Turned north via continuous `ArrowLeft` and sprinted out of Area 8 with **`setBacks = 0`** (`sandBurialM = 0.5518 m < 1.65 m`), crossing `z = -105.0` into the doorway at **`z = -104.8443`** (`stills/r8_05_return_area7_escape.png`, facing directly north into the collapsing Area 7 Gallery of Kings). Honest limit: the 180s script timeout ended `9.4 cm` south of the `z = -104.75` `areaId = "7"` boundary (`areaId` still read `"8"` on that final frame), whereas the Vitest live-input suite crossed cleanly to `z = -101.8` (`areaId = "7"`, `setBacks = 0`).
- Uncut native-sim-speed silent MP4: `burial_r8_live_crossing_30fps.mp4` (`h264`, `960x540`, `30 fps`, `24.900 s`, `747` frames, `DECODE_OK`).

## 5. Player-Height Comparison vs Unmarked `S08.png`, `S10.png`, and `kit/04-LOOK.md`
- **Matches:** Hammered-gold paneled walls reflecting perimeter firelight, central 20-ray sun disc behind the sarcophagus, deep-blue starry ceiling and frieze band, central black granite sarcophagus with gold zigzag inlay and lock plate on the stepped dais, flanking canopic jars/vessels/chests, and Area 7 flanking king statues + ceiling-crack sand cone (`S08.png` vs `r8_02`/`r8_05`).
- **Concrete differences at player height (`eyeY = -1.85 m` / `-1.35 m` on dais) vs `S10.png` & `kit/04-LOOK.md`:**
  1. `S10.png` uses a raised camera (`3.1 m` above floor, `1.43 m` above walker's eye per `kit/04-LOOK.md` §4) that reveals the stone jambs, dual flaming oil-ramp troughs, and both side-wall sun discs at once; at player height inside the threshold (`r8_03a`), the dais slab sits near center height, hiding the lower oil-ramp troughs and cropping the flanking side-wall sun discs (though the left side sun disc enters view when turning/looking away).
  2. `S10.png` and `kit/04-LOOK.md` §3 call for glowing fire-lit smoke under the vaulted ceiling, cobwebs at frieze corners, and floor grit/dust; the `rough` live tier renders crisp wall seams, minimal ceiling smoke, flat-ribbon perimeter flames, cleaner flagstones, and thin vertical sand/pour rods near the side walls.
  3. **Looking away (`r8_04`):** Camera stays locked at the player's chosen yaw (`0.000000 rad` drift; never pulls back toward the sarcophagus). However, on the live desktop client, the canvas `mousedown`/`mouseup` of a mouse drag also triggered a click/interact action that lifted the gold mask (`maskLifted = true, escapeActive = true`) while the player was looking away at the open lid.

## 6. Failed Trials Preserved
- **Trial 1 (`failed_trials/trial1_failed_pillar_snag.txt`):** Reached Area 4 far door; snagged on Area 4 east pillar at `x = +2.05, z = -31.99` due to missing centerline waypoints.
- **Trial 2 (`failed_trials/trial2_sand_setback.png`, `failed_trials/trial2_sand_setback_receipt.txt`, commit `e3f7a020`):** Reached Area 8 burial discovery + 0-drift look-away; failed escape return **before** the gallery threshold (`z = -105.0`) when 160 ms `ArrowLeft` taps missed SwiftShader frames and `sandBurialM` hit `1.65 m` (`setBacks = 1`).
- **Trial 3 (`failed_trials/trial3_failed_canyon_rock.txt`):** Caught on Area 2 west canyon rock at `x = -0.67, z = 11.8` after loosening transit yaw tolerance to `0.14 rad`.
- **Trial 4 (`failed_trials/trial4_hmr_reload_summary.txt`):** Reached Area 8 open sarcophagus (`tick 6110`, `setBacks = 0`); interrupted by Vite HMR reload when merging `origin/main` (`9cb5c2e9`) updated `src/world/bridge/geometry.ts`.
