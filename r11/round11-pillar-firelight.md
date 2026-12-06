# Hall of Pillars — Round 11: Firelight Material Response on Painted Pillars

## Reference Verification & Base
- Base commit: `fc16811d` (`origin/main`) on branch `agent/pillars-r11`.
- Approved S04 reference (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`) verified SHA-256: `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`.
- Look specification (`kit/04-LOOK.md`) verified SHA-256: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`.
- Strict isolation discipline: only the column UV strip (`x = 0..639`) in `public/assets/pillars_treasury/hall_pillars_albedo.png` and `public/assets/pillars_treasury/hall_pillars_orm.png` (plus byte/SHA-256 sync in `public/assets/pillars_treasury/manifest.json`) was modified. Floor, walls, lintels, and ceiling (`x = 640..2047`) are 100% byte-identical to `main` (`fc16811d`). Zero changes were made to carried light, oil trough fire states, braziers, sunlight, camera, exposure, tone mapping, shadows, mirrors, doorway, or threshold.

## Root Cause of Uniform Yellow Shafts on `main`
`HALL_PILLARS_ASSET` binds `hall_pillars_albedo.png` (sRGB) and `hall_pillars_orm.png` (`R = AO`, `G = Roughness`, `B = Metalness`, linear) with `roughness: 1.0, metalness: 1.0`. On `fc16811d`:
- The tall gold shaft (`y = 768..1344`, `x = 0..639`) had uniform bright yellow albedo `RGB ≈ (238, 190, 77)`, flat `AO ≈ 0.94`, `Roughness ≈ 0.43`, and low `Metalness ≈ 0.24`. Because diffuse reflectance dominated over metallic specular response, firelight and room bounce illuminated the entire cylindrical shaft evenly all the way up to the capital.
- The scalloped scale band (`y = 1408..1664`) and chevron-lotus band (`y = 1664..1920`) had glossy dielectric-metallic values (`Roughness = 0.41..0.49`, `Metalness = 0.16..0.25`) and bright saturated pigment, reading like painted plastic rather than weathered stone mineral pigment.

## Independent Isolation Matrix (All 6 Builds × 5 Unmarked 1280×720 Views)
Every build was captured with strictly one render process at a time across identical `WalkSimulation` poses and camera framing (`drawCalls` unchanged across all builds: `593 / 75 / 1114 / 152 / 550`, `0` console errors):

| Build Tag | Isolated Scope | Visual & Firelight Verdict |
|---|---|---|
| `main-fc16811d` | Unchanged installed stone (`origin/main`) | Baseline: tall shafts read uniformly lemon-yellow up to the ceiling; painted bands look glossy and oversaturated. |
| `r8-columns-294a119a` | Earlier R8 column textures on `fc16811d` | Removes neon yellow, but shifts the shaft into pale chalky sandstone — loses the worn antique gold leaf identity of S04. |
| `r11-trial1-gold` | **ONLY gold shaft** (`y = 768..1344`, `x = 0..639`); painted bands byte-identical to `main` | **Pass (isolated gold):** `Metalness 0.64..0.86` on intact hammered gold leaf (`0.08` on cracks/flaking plaster), lower-edge `Roughness 0.28..0.38` grading to upper tarnished `0.54..0.72` and `AO 0.94 → 0.46`. Produces a warm luminous amber-gold trough reflection along the lower shaft edge and dark tarnished bronze-gold upper shaft. |
| `r11-trial2-band` | **ONLY worn painted bands** (`y = 0..768` & `y = 1344..1920`, `x = 0..639`); gold shaft byte-identical to `main` | **Pass (isolated bands):** matte carved mineral stone (`Roughness 0.78..0.93`, `Metalness 0.00..0.04`, `0.55` on tiny gold stars), darkened carved scale/chevron grooves, lower trough soot wear, and shadowed upper capital carving (`AO 0.38..0.64`). |
| `r11-reject` | **Rejected control** on gold shaft (`y = 768..1344`): flat dimmed albedo (`0.42×`), `Metalness 0.04`, `Roughness 0.94`, flat `AO 0.55` | **Rejected:** demonstrates why dimming without metallic specular response fails — kills the warm lower-edge trough firelight reflection completely, leaving a dead matte brown tube. |
| `r11-combined` | **`r11-trial1-gold` + `r11-trial2-band` combined** (committed on `agent/pillars-r11`) | **Winner:** matches S04's worn antique gold leaf reflecting warm lower trough firelight, darker tarnished upper carving, and weathered matte painted stone bands across inward walk, escape lookback, and S04 film-matched views. |

## Actual Player Equipment & Carried Torch Visibility Proof
State inventory, world positions, and rendered frames were recorded on every view (not flags alone):

| View | Tick | Walker Pos `(x, y, z)` | `torch.location` | `torchHolderId` | Torch Dist to Walker | Rendered Hands / Visibility |
|---|---:|---|---|---|---|---|
| `inward-walk-near` | `8760` | `(-0.9432, -3.5, -34.7112)` | `other_hand` (`lit: true`) | `null` | `0.634 m` | Dynamic carried light travels with walker (`0.634 m` from eye); in `blockout` `step()`, `unmountToolsFromHands()` renders bare gloved hands without the torch mesh parented to `left.toolMount`. |
| `inward-walk-mid` | `12780` | `(1.1347, -3.5, -40.6249)` | `other_hand` (`lit: true`) | `null` | `0.634 m` | Same as above: carried torch light is live at `0.634 m` from walker while walking past the nearest painted columns. |
| `escape-start` | `22380` | `(0.0, -3.5, -55.08)` | **`rides_at`** (`lit: true`) | **`holder_sarcophagus`** | **`55.201 m`** | **Torch is absent on escape:** parked at `(-1.85, -1.8, -110.25)` in the Burial Chamber holder when lifting the Golden Mask and never retrieved. Both hands are genuinely empty in state and rendered pixels; escape pillar firelight comes solely from oil troughs, braziers, and sunlight. |
| `escape-hall-lookback` | `22490` | `(0.0, -3.5, -50.3133)` | **`rides_at`** (`lit: true`) | **`holder_sarcophagus`** | **`59.965 m`** | Same as `escape-start`: both hands genuinely empty; torch remains `59.965 m` away in `holder_sarcophagus`. |
| `s04-film-matched` | `8760` | Camera `[0, -1.65, -28.8] → [0, -0.95, -53.0]`, `vfov 50°` | `other_hand` (`lit: true`) | `null` | `0.634 m` | Hands unmounted (`setHandsMounted(false)`) for clean S04 composition comparison, original lit trough & sunlight state, no escape sandstorm. |

## Verification
- `npm run typecheck`: PASS (`tsc --noEmit`).
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: PASS (`22/22` tests).
- `npm run walk`: PASS (`42/42` checks, `24532` ticks, `408.87 s`, areas `[1, 2, 3, 4, 4a, 5, 6, 7, 8, 9]`).
- All 30 native unmarked `1280×720` PNGs (including `r8-columns-294a119a` and `r11-reject`), 6 metrics JSONs, original & variant textures, generator/capture scripts, this report, and SHA-256 `r11/manifest.json` are pushed on orphan proof branch `agent/pillars-r11-proof`.
