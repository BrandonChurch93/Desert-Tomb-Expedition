final

Round 27 complete on branch `agent/bridge-look` (merged `origin/main` first; Trial 1 `a266e4b7` and Trial 2 `8a80d441` remain intact as separate commits; `src/world/keyroom/`, `world/layout.json`, `src/walk/`, and `parts/PARTS.json` untouched; rows stay `stand-in`).

### Commits on `agent/bridge-look` (Round 27)
- `a9f19702` — Recorded Round 26 final report verbatim at `reports/bridge/round26-final.md`.
- `c25c513e` — First R27 pass: lifted mid-near side walls toward S06, desaturated near ledge and walkway deck, toned down overhead dust rays and far wall upper hue, lifted pit shadow floor.
- `9b86fa77` — Second R27 pass: fine-tuned left/right mid-near wall lightness, dusty near ledge/deck chroma, neutral-warm top-middle dust, and near-black pit stone floor & causeway pier faces.

### Box Measurements (CIELAB L* / C* / h°, S06 vs R26 vs R27 Final)
- `Whole frame`: S06 `30.4 / 20.4 / <L*20 36.4%` | R26 `25.9 / 23.4 / 48.7%` | R27 `29.4 / 23.4 / 37.7%`
- `Wall_L_above`: S06 `37.1 / 23.1 / 57.0°` | R26 `21.5 / 16.2 / 57°` | R27 `27.5 / 19.4 / 57.8°`
- `Wall_R_mid`: S06 `33.4 / 26.0 / 53.6°` | R26 `17.3 / 17.3 / 55°` | R27 `26.1 / 20.8 / 57.6°`
- `Top_middle`: S06 `58.8 / 26.4 / 64.8°` | R26 `68.2 / 24.2 / 80°` | R27 `61.2 / 26.1 / 70.2°`
- `Deck_near`: S06 `50.7 / 18.8 / 57.9°` | R26 `43.6 / 26.6 / 67°` | R27 `49.2 / 20.1 / 65.2°`
- `Ledge_near`: S06 `35.8 / 13.7 / 53.0°` | R26 `35.3 / 31.6 / 57°` | R27 `34.2 / 17.8 / 57.0°`
- `Pit_L_clear` `[0.29, 0.70, 0.33, 0.78]`: S06 `3.6 / 2.2` | R26 `0.4 / 0.2` | R27 `1.3 / 0.6`
- `Pit_R_clear` `[0.67, 0.70, 0.71, 0.78]`: S06 `4.6 / 2.4` | R26 `0.6 / 0.3` | R27 `1.9 / 1.0`
- `W_far_L`: S06 `48.1 / 41.6 / 57.4°` | R26 `46.8 / 40.3 / 62°` | R27 `49.0 / 41.1 / 62.5°`
- `W_far_R`: S06 `48.1 / 43.5 / 57.8°` | R26 `50.5 / 37.8 / 64°` | R27 `53.4 / 38.6 / 65.4°`

### Item 5 — Blade Size & Hang Compared with S06 (by code at tick 2840, `BRIDGE_FIT_R25_CAMERA`)
- Scene geometry (`src/world/bridge/spec.ts`): 4 identical half-moon bronze plates (`chord = 1.50 m`, `depth = 0.70 m`, `thickness = 0.022 m`), hung from ceiling `pivotY = +4.50 m` on `chainLength = 7.45 m`, `maxLateralSwing = 1.75 m` (`maxAngle = 13.59°`), spaced at `z = -57.4, -58.9, -60.4, -61.9 m`.
- Projected screen extents at tick 2840 (`t = 47.333 s`):
  - Blade 0 (`z = -57.4 m`): `swing = -11.9°`, `lateral = -1.54 m`, `u = [0.078..0.359]` (`w = 0.281`), `v = [0.333..0.619]` (`h = 0.285`).
  - Blade 1 (`z = -58.9 m`): `swing = +13.6°`, `lateral = +1.75 m`, `u = [0.631..0.836]` (`w = 0.204`), `v = [0.355..0.568]` (`h = 0.213`).
  - Blade 2 (`z = -60.4 m`): `swing = -2.8°`, `lateral = -0.37 m`, `u = [0.379..0.544]` (`w = 0.165`), `v = [0.445..0.589]` (`h = 0.144`).
  - Blade 3 (`z = -61.9 m`): `swing = +3.0°`, `lateral = +0.39 m`, `u = [0.466..0.602]` (`w = 0.137`), `v = [0.450..0.569]` (`h = 0.119`).
- Comparison with S06: bottom-arc hang depth matches S06 closely (`v_bottom ≈ 0.747` near-left and `0.748` near-right vs S06 `0.747` and `0.743` including bevel/perspective). Our near-left blade (`w = 0.281`) and near-right blade (`w = 0.204`) are slightly wider in screen span and hang slightly more symmetrically near center for blades 2–3 than S06 (where blade 1 is closer to camera on the right and blades 2–3 are motion-blurred mid-swing), because our `z` spacing and walk-safe swing phases at tick 2840 are kept fixed as ruled.

### Item 6 — What It Would Take to Show S06's Gold Relief Door in Trial 2 (no changes made in `src/world/keyroom/`)
- Owner folder: `src/world/keyroom/` (code-staged stand-in `keyroom_door_entry` built in `src/world/keyroom/geometry.ts:788-798` using `buildDoorGeo` + `materials.dropDoor` in `src/world/keyroom/materials.ts` and maps in `src/world/keyroom/textures.ts`), plus the browser Blender override folder `public/assets/bridge_keyroom/` (`src/world/bridge_keyroom/`).
- What it takes:
  1. In `src/world/keyroom/textures.ts` and `materials.ts`: add a beaten hammered-gold relief albedo/roughness/normal texture set and material for the bridge-facing (`+Z`) face of `keyroom_door_entry` (recessed double-panel border & carved Egyptian relief, matching `bridge`'s hammered gold tone).
  2. In `src/world/keyroom/geometry.ts`: apply that gold relief material to the `+Z` face (or entire entry slab) of `keyroom_door_entry` while keeping `KEYROOM_DOORS.entry` bounds (`1.2 x 2.2 m`) and `setDoorsShut(entryShut, exitShut)` unchanged.
  3. If the Blender hero asset is active in browser, update the `keyroom_door_entry` mesh & gold relief material in `public/assets/bridge_keyroom/`.

### Gates & Exit Codes (on `9b86fa77`)
- `npx vitest run src/world/bridge/bridge.test.ts src/world/shared/softVfx.test.ts`: **exit 0** (`11/11` passed).
- `npm run walk`: **exit 0** (all route, set-back, door-seal, and 28 escape checks PASS).
- `npm run typecheck`: **exit 0**.
- `npm run build`: **exit 0** (`dist/` code `daeb2d155c1c`).

### Attached Stills (copies in `out/work/attach/`, sha256 of files in place under `out/work/stills/`)
- `out/work/stills/bridge.fit.r27.final.png` (`2720x1530`, fit view): `a52f50b5b524509b51feeb8f4f13406e7fcaf0a2f53728735271cd2229d2e427`
- `out/work/stills/s06.beside.bridge.fit.r27.png` (`5440x1530`, unmarked side-by-side pair, S06 filling full height): `b46d7cafc805802c6ed66aa676adbee900f93aac824d2fbb1d547146ca16132b`
- `out/work/stills/blade.close.r27.film.2720x1530.png` (`2720x1530`, blade close in film): `8d43f20a0a80bbd4beeb325a2b5c1a7d9ea9ae17ec5d5f232a3caf74af622304`

### Plainly What Is Not Reached
- Side walls (`Wall_L_above` L* `27.5` vs S06 `37.1`, `Wall_R_mid` L* `26.1` vs S06 `33.4`) moved up +6–9 L* from R26 (`21.5`/`17.3`) while keeping whole-frame L* (`29.4` vs `30.4`) and `<L*20` (`37.7%` vs `36.4%`) on target, but still sit ~7–9 L* darker than S06 in the mid-near zone because of point-light inverse-square falloff from the far fire bowls.
- Pit shadow luminance (`Pit_L_clear` `1.3` vs `3.6`, `Pit_R_clear` `1.9` vs `4.6`) rose from dead black (`0.4`/`0.6`) so lower ashlar courses and pier faces now show faintly, but remains ~2.5 L* darker than S06.
- Trial 2's shut door remains `keyroom`'s plain stone slab until `src/world/keyroom/` is updated (left untouched as ruled).
