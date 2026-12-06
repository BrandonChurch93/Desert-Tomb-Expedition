# Hall of Pillars — Round 12: Whole-Room Stone Floor & Flame-Pool Trough Masonry

## Reference Verification & Preserved R11 Work
- Base branch: `agent/pillars-r12`, branched directly from `agent/pillars-r11` (`af510d877b34b272057f34dfc6212376ce72fd48`), keeping all R11 column work, R11 report (`reports/pillars/round11-pillar-firelight.md`), and R11 proof branch (`agent/pillars-r11-proof` `28d49fe75125c939c83a71be1d94b16f366cc021`, 6 treatments, 30 raw pictures, metrics, and manifest) intact.
- Approved S04 reference verified SHA-256: `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999`.
- Look specification (`kit/04-LOOK.md`) verified SHA-256: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`.
- Strict constraints preserved: zero global shadows enabled, zero changes to equipment, portal, collision, threshold logic, camera height, torch state, exposure, or R11 column strip (`x = 0..639`).

## Whole-Room Diagnosis Against S04 & `04-LOOK.md`
Checking the relationship between **column bands, flame pools, stone floor, and far opening** on the actual `WalkSimulation` travelling camera at normal player height (`eyeY = -1.85 m`) revealed the **largest remaining visible mismatch in the whole room**:
1. **Stretched dark-brown oil trough curbs (`pillars_carved_stonework`, `src/world/pillars/geometry.ts:549-577`)**: Both 25 m oil trough walls flanking the entire aisle mapped default `[0..1]` box UVs onto `atlas.sandstoneFloor` (`repeat: 6 × 14`) with dark brown tint `0xa69072`, cramming 14 vertical rows into `0.55 m` of height (`~4 cm` stripes) so the masonry curbs read as smooth dark chocolate-brown horizontal wood planks in every inward and returning frame. In `S04.png`, these ledges are pale weathered carved buff sandstone ashlar blocks catching warm flame glow.
2. **Flat mustard-yellow stone floor (`hall_pillars_albedo.png` & `hall_pillars_orm.png`, floor strip `x = 640..1459`)**: The central flagstone floor had warm saturated yellow-ochre base albedo (`RGB ≈ 165, 134, 91`), flat `AO ≈ 0.89`, and soft muddy blotches, turning under the orange trough lights into a bright uniform yellow-orange runway with almost no contrast against the flame pools or R11 antique gold columns. In `S04.png` and `04-LOOK.md` ("buff flagstones and pale sand... grit on the floor"), the floor is cooler weathered buff limestone flagstones with crisp recessed mortar seams, gritty pebble/dust micro-texture, and darkened ambient occlusion along the trough flanks.

## R12 Local Treatment (`r12-winner`)
- **Oil trough masonry (`src/world/pillars/geometry.ts`, `src/world/pillars/materials.ts`)**: Separated the oil trough curb geometry into `pillars_trough_masonry` with world-scale ashlar masonry UVs (`pz / 10, py / 25` on side faces; `px / 10, pz / 25` on top coping; `px / 10, py / 25` on end caps) and dedicated matte weathered buff sandstone material `troughSandstone` (`color: 0xd8c39e`, `roughness: 0.86`, `metalness: 0.02`, `bumpScale: 0.055`, zero emissive). Adds `+1..+2` draw calls (`75 → 76` inward, `1115 → 1117` returning), well within rough/preview/film budgets.
- **Stone flagstone floor (`hall_pillars_albedo.png` & `hall_pillars_orm.png`, strictly `x = 640..1459`)**: Neutralized excessive yellow-ochre saturation toward cooler weathered buff limestone, added crisp dark recessed staggered flagstone mortar seams, per-slab value variation, gritty sand/pebble micro-texture, subtle dust drifts, and trough-flank edge AO (`0.68 → 1.00`), with matte limestone roughness (`0.88..0.97`). R11 column strip (`x = 0..639`) and right wall relief strip (`x = 1460..2047`) are verified 100% byte-identical to R11.

## 4-Way Travelling-Camera Comparison (Same Eye, Torch State & Exposure)
Captured with strictly one render process at a time at `1280×720` (`rough` tier, `0` console errors across all runs):

| Build Tag | Scope | Visual Verdict Across Routes |
|---|---|---|
| `main-unchanged` | Unchanged `origin/main` textures & trough curbs | Baseline: cartoon yellow column shafts + flat mustard-yellow floor + stretched dark brown wood-grain trough curbs. |
| `r11-baseline` | `agent/pillars-r11` (`af510d87`): worn gold columns + unchanged floor & brown trough curbs | Columns match S04, but the flat yellow floor and stretched brown wooden trough curbs dominate the lower half of every frame. |
| `r12-reject` | **Failed control**: darkened glossy charcoal-slate floor (`0.42×` brightness, `roughness ~0.32`) + unchanged stretched brown trough curbs | **Rejected:** turns the desert tomb floor into wet dark slate with glossy reflections, destroying S04's dusty buff sandstone relationship while leaving the brown plank curbs broken. |
| `r12-winner` | **`agent/pillars-r12`**: R11 columns + R12 buff limestone flagstone floor + R12 world-scale ashlar sandstone trough curbs | **Winner:** carved pale sandstone masonry curbs catch the orange flame pools cleanly on both flanks, grounding into cooler weathered buff limestone flagstones with crisp dark mortar seams so the flame pools and R11 gold columns pop. |

## Continuous Passes & Whether the Difference Survives the Walk
Short continuous travelling-camera passes (`6 fps`, native unmarked `1280×720` H.264 MP4) were captured on both `r11-baseline` and `r12-winner` at identical ticks, poses, torch states, and exposure:
- **`pass-inward.mp4` (`20 frames`, `3.33 s`, `z = -32.156 → -38.225`, `torch = other_hand`, `0.634 m`)**: **Survives the walk completely.** Across every step walking inward, the carved sandstone masonry courses on both trough curbs and the cooler weathered limestone flagstones hold rock-steady with zero UV swimming, grounding the bright flame pools and R11 gold columns.
- **`pass-returning.mp4` (`20 frames`, `3.33 s`, `z = -55.513 → -43.163`, escape lookback, `torch = rides_at` at `holder_sarcophagus`, `54.768 m` away)**: **Survives the walk completely.** Even with rising escape sand covering most of the aisle floor, both 25 m carved sandstone trough curbs remain prominently visible along the entire colonnade and the exposed central flagstone patch reads cleanly as weathered grey-buff limestone slabs instead of a yellow blotch.
- **`pass-solved.mp4` (`16 frames`, `2.67 s`, `z = -51.500 → -53.953`, `doorOpen = 0.639 → 1.000`)**: At `doorOpen >= 0.6`, the `WalkSimulation` route has already walked up to `z = -51.5` (crossing into the Bridge Room doorway), so Hall of Pillars floor/troughs are behind the camera (`r11-baseline` and `r12-winner` are byte-identical here as expected).

## What Is Still Missing / Remaining Mismatches
1. **Far sun-disc door leaves on the inward approach**: Before opening (`inward-entry`, `inward-mid`), the twin far door leaves still read as bright cream-framed dark panels rather than S04's recessed carved sandstone double doors.
2. **Side-wall soot plumes behind flame pools**: In `S04.png`, dark vertical soot plumes rise up the side sandstone walls directly behind each oil-trough fire; the current side walls (`x = 1460..2047`) remain evenly lit tan masonry.
3. **Mid-hall solved viewpoint**: Because `WalkSimulation` moves to `z = -51.5` as the door finishes opening, capturing a full-hall solved still with the far doorway open from mid-aisle (`z ≈ -40`) would require sampling the exact earlier puzzle-solve tick before the walker advances to the threshold.

## Verification
- `npm run typecheck`: PASS (`tsc --noEmit`).
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: PASS (`22/22` tests).
- `npm run walk`: PASS (`42/42` checks, `24532` ticks, `408.87 s`, areas `[1..9]`).
- All 16 unmarked `1280×720` stills, 6 continuous MP4 passes (`r11-baseline` & `r12-winner` × 3 directions), pass keyframes, 4 metrics JSONs, R12 variant textures, scripts, report, and SHA-256 `r12/manifest.json` are pushed on orphan proof branch `agent/pillars-r12-proof`.
