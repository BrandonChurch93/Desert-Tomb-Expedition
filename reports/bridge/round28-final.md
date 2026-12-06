final

# Blade Bridge — Round 28 Final Report

- Branch: `agent/bridge-look`
- Code commit: `1bf594de` (built from `9b86fa77`; `origin/main` already merged, no rebase)
- Clay checkpoint (Item 1): code `aa2940db`, report `reports/bridge/round28-clay.md` (`0da402b2`)
- Rows: `stand-in` (unchanged)
- Untouched as ordered: `world/layout.json`, `src/world/keyroom/`, `src/walk/`, `parts/PARTS.json`

## Round 28 Visual Fixes (Items 1–6)

1. **Blades**: Rebuilt as flat thin plates of dark, matt, nearly black bronze (no bowl wall or glossy orange-brown sheen), with a narrow bright ground edge (`3.8 cm` along the curved arc), bold wedge-shaped gold rays fanning from a gold half-disc hub at the middle of the straight edge, and a dark flat top bar with forged iron chain rings at both ends. Clay checkpoint sent first (`0da402b2`); film close-up attached (`blade.close.r28.film.2720x1530.png`).
2. **Far end & fit tick**: Brought down the blown-out yellow glow so the tall gold relief frame, sun disc, overhead sun rays, and surrounding wall read clearly between the blades (`far_door_center` luminance `L = 52.1` vs S06 `52.3`, `dL = -0.2`). Chosen fit tick: **`tick = 2811`** (`t = 46.85 s`), where the two middle blades leave the door's upper half free (blade X centers `[-1.729, +1.296, -1.470, +1.310]`; `BRIDGE_BLADES` swing unchanged). The key room's dark slab was left untouched.
3. **Walls**: Replaced regular brick-like blocks with large worn blocks of uneven size, soft joints, vertical dark stains, and warm fire-bowl glow falling off to dark toward the camera (`upper_left_wall` `dL = -1.3`, `dE76 = 6.5`; `upper_right_wall` `dL = +2.2`, `dE76 = 6.0`).
4. **Pits**: Chasm side walls now visibly descend with lit upper stone courses fading into black below.
5. **Walkway and near ledge**: Narrower `1.12 m` visible causeway with dark gaps on each side; large worn stone slabs with cracks, chipped edges, dark joints, dust, and stains, darker than Round 27.
6. **Fires and cobwebs**: Full bright hearth-sized flames in bronze bowls on stands casting warm glow onto the adjacent walls, plus delicate cobwebs tucked into both lower corners by the pits.

## Mid-Round Ruling: Causeway Width Bounds & Far-Door Smooth Rise

### 1. Causeway Width Conflict (Exact Bounds)
- **Visible stone causeway** (`BRIDGE_DECK_SPEC.width = 1.12 m` in `src/world/bridge/spec.ts`): **`x in [-0.56, +0.56] m`**.
- **Simulated support plane** (`BRIDGE_SHAFT.deckHalfWidthM = bridge.size[0] / 2 = 0.80 m` in `src/scenes/colliders.ts:155, 173`, read directly from `world/layout.json` Area 5 `"Bridge"`): **`x in [-0.80, +0.80] m`**.
- **Conflicting hidden walkable strip**: **`0.24 m` on each side** (`x in [-0.80, -0.56] m` on the left and `x in [+0.56, +0.80] m` on the right).
- **Conclusion under the no-layout-change / no-path-change rule**: These two bounds cannot agree without either narrowing `"Bridge"` in `world/layout.json` (forbidden) or widening the visible stone back to `1.60 m` (contrary to keeping the narrower causeway). No layout or gameplay change was made; both edge bounds are asserted explicitly in `src/world/bridge/bridge.test.ts`.

### 2. Far Door Visual Setter Audit & Smooth Rise Fix
- **Audit**: `src/world/keyroom/index.ts:245–252` (`setDoorsShut(entryShut, exitShut)`) IS a boolean jump (`shutCenterY = -2.4` <-> `openCenterY = -0.2`, teleporting `2.2 m` in one frame).
- **Fix (without touching `src/world/keyroom/`)**: Added `bridgeFarDoorShutFraction(walkerZ, keyTaken, escapeActive, keyRoomDoorDropProgress)` in `src/scenes/blockout.ts` and wired live `s.walker.z` into `syncFromMechanisms()` in `src/core/engine.ts`. The Area 6 entry slab (`keyroom_door_entry`) stays `1.0` shut throughout the crossing view (`z >= -61.8`), rises smoothly via cubic smoothstep across approach (`z in [-63.4, -61.8]`, max per-tick step `< 0.025` = `< 0.055 m` of `2.2 m` travel, zero jump), reaches `0.0` (fully open clear passage) at `z <= -63.4`, and remains `0.0` (unobstructed) on return (`keyTaken || escapeActive`) unless the key room's own trap drops it.

### 3. Tests & Adjacent Film Frame Proofs
- `npx vitest run src/world/bridge/bridge.test.ts src/walk/out-of-reach.test.ts`: **18/18 passed** (including R28 ruling test at both edges `±0.56` vs `±0.80`, approach smooth rise, and unobstructed return).
- `npm run walk`: **PASS** (full route `24,532` ticks, all set-backs and escape checks).
- `npm run typecheck` & `npm run build`: **PASS** (`0` errors).
- **Adjacent `2720x1530` film frames (live walk ticks, fixed far-causeway camera)**:
  - `bridge.door.rise.01.shut.png`: `tick 15432`, `walker.z = -61.752` (shut)
  - `bridge.door.rise.02.mid_low.png`: `tick 15460`, `walker.z = -62.358` (rising smoothly)
  - `bridge.door.rise.03.mid_high.png`: `tick 15484`, `walker.z = -62.878` (rising smoothly)
  - `bridge.door.rise.04.open_clear.png`: `tick 15512`, `walker.z = -63.485` (fully open, clear passage)

## 10-Box Lab Comparison (`bridge.fit.r28.final.png` vs S06)

- `upper_left_wall`: S06 `(35.6, 12.2, 18.5)` vs R28 `(34.3, 15.2, 24.2)` | `dL = -1.3`, `dE76 = 6.5`
- `upper_right_wall`: S06 `(35.3, 13.4, 20.1)` vs R28 `(37.4, 15.5, 25.3)` | `dL = +2.2`, `dE76 = 6.0`
- `mid_left_wall_fire`: S06 `(40.2, 18.7, 32.0)` vs R28 `(29.8, 9.4, 26.1)` | `dL = -10.4`, `dE76 = 15.2`
- `mid_right_wall_fire`: S06 `(51.9, 21.7, 40.9)` vs R28 `(30.8, 9.9, 27.3)` | `dL = -21.1`, `dE76 = 27.8`
- `far_sun_shaft`: S06 `(62.5, 8.9, 26.8)` vs R28 `(56.5, 16.5, 31.6)` | `dL = -6.1`, `dE76 = 10.8`
- `far_door_center`: S06 `(52.3, 11.4, 33.8)` vs R28 `(52.1, 22.1, 54.0)` | `dL = -0.2`, `dE76 = 22.8`
- `near_left_blade`: S06 `(28.5, 14.2, 24.0)` vs R28 `(21.1, 14.2, 23.1)` | `dL = -7.5`, `dE76 = 7.5`
- `near_right_blade`: S06 `(27.7, 13.0, 21.5)` vs R28 `(23.6, 14.0, 22.5)` | `dL = -4.1`, `dE76 = 4.3`
- `walkway_deck`: S06 `(51.7, 9.7, 16.4)` vs R28 `(41.8, 13.6, 25.9)` | `dL = -10.0`, `dE76 = 14.3`
- `near_ledge`: S06 `(32.9, 8.5, 11.8)` vs R28 `(25.6, 12.1, 18.2)` | `dL = -7.3`, `dE76 = 10.3`
- **Summary**: `Mean |dL| = 7.0`, `Mean dE76 = 12.6`

## Deliverables & In-Place SHA-256 (`out/work/stills/...`, attached as copies from `out/work/attach/...`)

- `out/work/stills/s06.beside.bridge.fit.r28.png` (`5440x1530`, unmarked S06 beside `bridge.fit.r28.final.png`): `435ec7a584bf6528cd54e4aabc7904e69e49edea81c70f81b5b43498c476e2fa`
- `out/work/stills/bridge.fit.r28.final.png` (`2720x1530` film, `tick = 2811`): `81e9f5dbfe442d41760e0754015b4b8971fb1a07f91efed4d5089e2cb80c4132`
- `out/work/stills/blade.close.r28.film.2720x1530.png` (`2720x1530` film, `tick = 2811`): `5004d0b3b209cf89fca2b67bcde3832a1225774208bde845dfdd3080dc62aef8`
- `out/work/stills/bridge.door.rise.01.shut.png` (`2720x1530` film, `tick = 15432`): `f629b7b4df5379584d9f91e4b8f66f8989b9a14fa035236b3b926f36de627651`
- `out/work/stills/bridge.door.rise.02.mid_low.png` (`2720x1530` film, `tick = 15460`): `1415fff180b7ddc005c5aaca91f000f8d4eb03c2272f831bb6f3a5b1d754d53b`
- `out/work/stills/bridge.door.rise.03.mid_high.png` (`2720x1530` film, `tick = 15484`): `70dc8bf03ea0c6d2a14c412972d34879c092f76726d8390fdbbf757bf7e41590`
- `out/work/stills/bridge.door.rise.04.open_clear.png` (`2720x1530` film, `tick = 15512`): `881c11c71c74e5ce00f10edf63d8a767bfe4cfc3cf611771e87f665d68fdfd52`
