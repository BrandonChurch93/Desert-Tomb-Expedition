final

Hands & Torch — Round 30 final report
Branch: `agent/hands-look` | Code head: `e271c3e8` (merged `origin/main` `f0fcff70`, recorded `reports/hands/round29-final.md` in `c264d23d`, pushed to `origin/agent/hands-look`).
Untouched as ruled: carried light (`16 cd`, `#ff9838`), `HANDS_UNDER_BASKET_SHARE` (`0.46`), `HANDS_SLEEVE_FLOOR_BOUNCE_GAIN` (`0.055`), `world/layout.json`, `tools/still-fresh.test.mjs`, `parts/PARTS.json` (rows remain `stand-in`), crate position/size, and walker stand.

## Measurements (R29 vs R30 vs T-A, identical boxes)

- Sheet frame L*: T-A `mean 30.30, p95 57.63` | R29 `mean 25.03, p95 55.20` | R30 `mean 24.36, p95 53.97`
- Film `hands.test` frame L*: R29 `mean 6.25, p95 30.60` | R30 `mean 5.84, p95 29.99`
- Flame (`x=[0.05..0.32], y=[0.00..0.52]`):
  - Bright flame body (`L* > 50, C* > 25`, rows >= 10 px): T-A `551 px (y=208..758)` | R30 `501 px (y=294..794)`
  - Full glow + upper spark/tail box (`L* > 35, C* > 18`): T-A `max L* 100.0, >L*90_of_fl 17.83%, body_h 574 px` | R30 `max L* 100.0, >L*90_of_fl 20.67%, body_h 761 px` (upper tail is soft glow/ember wisp above the `501 px` flame body)
- Iron straps (`x=[0.12..0.38], y=[0.34..0.60]`):
  - Wall-excluded (`L* 6..48, C* < 12`, excluding uniform studio backdrop `bg L* 18.0` T-A / `14.3` R30): T-A `med L* 20.7, C* 5.7, hue 62.2 deg` | R30 `med L* 18.3, C* 4.6, hue 74.5 deg` (the raw box in R29 included the studio backdrop, pinning the median to `bg L* 14.3, C* 1.7`)
- Burlap cloth (`x=[0.12..0.38], y=[0.34..0.60], L* 18..55, C* >= 12, hue 30..85`): T-A `med L* 31.6, C* 20.5, hue 66.0 deg` | R29 `med L* 32.1, C* 23.2, hue 63.8 deg` | R30 `med L* 33.7, C* 22.0, hue 64.4 deg`
- Smoke zone (`x=[0.05..0.24], y=[0.00..0.22], C* < 10`): T-A `bg L* 18.0, p90 27.2, p98 31.5, max 39.2` | R30 `bg L* 14.3, p90 14.3, p98 15.0, max 17.2`
- Film brass collar (`x=[0.16..0.26], y=[0.63..0.72], L* > 18`): R29 `med L* 29.0, C* 38.1, hue 70.6 deg` | R30 `med L* 28.5, C* 37.5, hue 70.5 deg`

## Code findings and changes (Items 1-4)

- Item 1 (iron straps — `pipeline/blender/tools/build_tools.py`, re-baked `public/assets/tools/{torch,prybar,disc}/*`): Updated `make_forged_iron_mat` with warm rust-brown oxide `(0.138, 0.060, 0.025)` over hammered forged base `(0.036, 0.023, 0.015)..(0.102, 0.068, 0.044)`, worn bright bevels `(0.25, 0.215, 0.175)` driven by `Pointiness 0.535..0.605`, and metallic `0.26` on oxide/body rising to `0.80` on worn edges. Wall-excluded strap median moved to `L* 18.3, C* 4.6` vs T-A `L* 20.7, C* 5.7`, while staying dark and grounded in the `hands.test` film hall.
- Item 2 (flame height and smoke wisp — `src/hands/models.ts`): Lowered flame `uHeightScale` to `0.62` (outer) / `0.60` (core), bringing the bright flame body on the sheet from R29's `765 px` down to `501 px` (T-A `551 px`). Tuned the curling dark-charcoal smoke plume (`translate(0, 0.058, 0)`, `uHeightScale: 1.12`, `col 0.068..0.038, a 0.34`) so it reads as a wispy dark smoke curl rather than an opaque pale cloud over the pitch-black hall in `hands.test`.
- Item 3 (disc in the open crate — `src/hands/tools.ts`):
  - Before (`origin/main` / R29): `CRATE_TOOL_ROTATIONS.disc = [-Math.PI / 2, CRATE_YAW_RAD, 0]` (`rx = -90.0 deg`, `0.0 deg` tilt from horizontal, `ry = 62.2 deg`, `rz = 0`), `INITIAL_TOOL_POSITIONS.disc = [22.3035, -0.945, 54.0606]` (crate-local `[0.320, 0.105, -0.080]`).
  - After (R30): `CRATE_TOOL_ROTATIONS.disc = [-Math.PI / 2 + (12.0 * Math.PI) / 180, CRATE_YAW_RAD, 0]` (`rx = -78.0 deg`, `12.0 deg` tilt from horizontal toward the S01 camera, `ry = 62.2 deg`, `rz = 0`), `INITIAL_TOOL_POSITIONS.disc = [22.3035, -0.930, 54.0606]` (crate-local `[0.320, 0.120, -0.080]`).
  - Measured clearance: disc diameter `0.2994 m`, top `world Y = -0.867 m` (below `-0.86 m` limit), zero crossings (`src/world/camp/crate-tools.test.ts` 3/3 PASS).
- Item 4 (hall threshold dash): Noted as doorway threshold seam between gallery and burial chamber; untouched as ruled.

## Budgets

- `torch.glb`: 5,800 tris, 1 draw call, 377.8 KB
- `prybar.glb`: 4,176 tris, 1 draw call, 242.5 KB
- `disc.glb`: 4,640 tris, 1 draw call, 284.5 KB

## Gates on `e271c3e8`

- `npm run typecheck`: exit `0`
- `npm run build`: exit `0` (`code 2d09bb7199a4`)
- `npm run dist-check`: exit `0` (`PASS`)
- `npm test`: exit `1` (`76 passed | 1 failed (77)`, `552 passed | 1 failed (553)`). All `src/hands/*` and `src/world/camp/crate-tools.test.ts` (3/3) tests pass. The sole failure is untouched `tools/still-fresh.test.mjs` (`gallery.look after gallery.look.clay`, 34 diff px).

## Stills (unmarked 2720x1530 copies under `out/work/hands_r30/attach/`, sha256 taken in place)

- `torch.pair.TA_vs_r30.2720x1530.png`: `c91c04e6fa274035fc1e439bdf39d8a0e2318f517ec94f566df81cde92c4dcef`
- `hands.test.r30.film.2720x1530.png`: `d8b6c0a63c120ce2584031005a60522a030ce715d4996c42455445aceaeecf28`
- `hands.left.r30.close.2720x1530.png`: `fec2455c732574dc5db4aaec45260682c33ae8835944e3907040ff9941f651d4`
- `disc.pair.S01_vs_r30.2720x1530.png`: `dc9f452ce616b8fe24ce952b64802414c011c7a5187c77d45c36e152d5eab4cb`

## Plainly not reached

- Smoke on the neutral sheet (`max L* 17.2` over `bg L* 14.3`) is subtler than T-A's brighter grey wisp (`max L* 39.2` over `bg L* 18.0`); raising smoke luminance/opacity enough to match T-A's grey sheet backdrop turned it into an opaque pale cloud against the pitch-black hall in `hands.test`, so it was held translucent and dark to keep the film view clean.
- Iron strap hue on the sheet (`74.5 deg`) is still slightly yellower than T-A's rustier `62.2 deg` (`med L* 18.3, C* 4.6` vs T-A `20.7, 5.7`).
- `npm test` exited `1` solely on untouched `tools/still-fresh.test.mjs` (`gallery.look after gallery.look.clay`, 34 diff px).
- Rows remain `stand-in`.
