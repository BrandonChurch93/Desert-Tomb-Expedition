# Blade Bridge R5 — Central Sunburst Boss Notch Fix

- **Branch:** `agent/bridge-r5` (branched from R3 `angle-only` `0113c5a3` + `origin/main` `a1322716`)
- **Proof branch:** `agent/bridge-r5-proof` (orphan branch containing the failed shading-only stills, chosen geometry-only stills + `1.00×` real-time silent crossing/return passes, matched R3 `angle-only` baseline stills + `1.00×` crossing/return passes, metrics JSONs, and this report)
- **Baseline & comparison:** R3 `angle-only` (`0113c5a3`, original bronze) as baseline; R4 (`37e5293c`, `hub-only` and `hub-and-rib`) as comparison; attached `S06.png` (`sha256: 01a5a843...44`) and `04-LOOK.md` (`sha256: 5c907eba...6d`) as targets.
- **Render budget:** Exactly **2 renders** executed on this machine (`r5-shading-only` and `r5-geo-halfdisc`).
- **Unchanged scope:** Original `bladeBronze` texture/finish, 13 sculpted ribs (`angle-only` direction & original UVs), supports/chains, timing, lighting, route, collision, audio, and controls are 100% unchanged.

## Defect & Root Cause (Plain Language)

When walking across the bridge (`player-mid-span-front`, `pass-crossing-1x.mp4`, and `film-s06`), a notched double-lobe bump stuck straight up out of the top center of every blade's straight spine bar, directly above the decorative bronze sunburst.

- **Cause in `src/world/bridge/geometry.ts`:** The code comment described a *"half-disc boss"*, but instantiated a **full circular `CylinderGeometry(0.19, 0.22, 0.052, 12)`** on both faces (`face = -1, +1`) centered at `y = topY - 0.10`.
- Because its radius was `0.22 m`, the top of both cylinders reached **`y = topY + 0.120 m`** — sticking **`+4.75 cm` ABOVE the top of the forged spine bar (`topY + 0.0725 m`)**. Viewed from player's eye while crossing, the front and rear cylinder rims formed two curved lobes with a visible V-shaped notch between them right in the center of the straight spine bar (absent in `S06.png`, where the top spine bar is completely straight and unbroken).

## Isolating Geometry vs Shading

| Treatment | What Changed | Mid-span diff vs R3 `angle-only` | `film-s06` diff vs R3 `angle-only` | Visible Improvement While Walking? |
| --- | --- | --- | --- | --- |
| **`r5-shading-only`** *(Render 1 — FAILED, preserved)* | Kept full `CylinderGeometry` unchanged; darkened protruding upper-half UVs (`lz < -0.04`) to dark bronze patina | `1.02%` px > 5 (`mean_abs = 0.372`) | `0.28%` px > 5 (`mean_abs = 0.091`) | **No (failed).** Changed pixels, but while walking the twin-lobe silhouette with its central V-notch still sticks `+4.75 cm` above the spine bar — darkening it actually makes the silhouette bump stand out harder against the warm golden doorway. |
| **`r5-geo-halfdisc`** *(Render 2 — CHOSEN, committed)* | Replaced full cylinder with a true beveled semicircular `ExtrudeGeometry` half-disc (`r = 0.206`, bevel `0.014`, depth `0.052`) placed flush under the spine bar at `y = topY - 0.042` (`maxY = topY - 0.028`, `10 cm` below `spineTopY`); mapped planar UVs smoothly across `bladeBronze`'s worked `isSunHub` half-disc | `1.81%` px > 5 (`mean_abs = 0.907`); vs R4 `hub-only`: `1.21%` (`mean_abs = 0.485`) | `0.84%` px > 5 (`mean_abs = 0.481`); vs R4 `hub-only`: `0.33%` (`mean_abs = 0.201`) | **Yes (clear walking improvement).** Completely removes the notched double-lobe protrusion above the spine bar on all 4 blades across `mid-span-front`, `return-back`, `entry-dark`, `film-s06`, and both normal-speed `1.00×` crossings (`pass-crossing-1x.mp4`, `pass-return-1x.mp4`). Top spine reads razor-straight from shackle to shackle as in `S06.png`. |

### Changed Pixel vs Visible Improvement While Walking

- **`r5-shading-only`** proves why raw pixel-diff counts cannot measure visual quality: `1.02%` of mid-span pixels changed, yet the physical 3D notch above the spine bar remained 100% present while walking.
- **`r5-geo-halfdisc`** changes `1.81%` of mid-span pixels vs R3 `angle-only` (and `1.21%` vs R4 `hub-only`), and that small pixel delta is concentrated directly on the central spine silhouette and sun boss — producing an unmistakable, immediate silhouette cleanup as each blade swings past at eye level in both directions.
- **Comparison against R4:** R4 (`hub-only` and `hub-and-rib`) improved the UV shading on the boss, but kept the full circular `CylinderGeometry`, so the `+4.75 cm` central notch above the spine bar remained present in R4. R5 removes the physical protrusion cleanly while preserving the worked `isSunHub` bronze surface on the half-disc.

## Code & Focused Regression

- **`src/world/bridge/geometry.ts`:** Replaced `CylinderGeometry(0.19, 0.22, 0.052, 12)` at `y = topY - 0.10` with `buildSunHalfDiscBoss()` placed at `y = topY - 0.042` on both faces (`face = -1, +1`).
- **`src/world/bridge/bridge.test.ts`:** Added focused regression test `R5 central sun-boss regression: confirms no central geometry protrudes above the straight top spine bar`, asserting `maxCenterY <= spineTopY + 1e-4` for `|x| < 0.42` across all 4 blades (fails on R3/R4's `topY + 0.120`, passes on `r5-geo-halfdisc`).
- **Verification:**
  - `npm run typecheck`: **PASS** (`0` errors)
  - `npx vitest run src/world/bridge/bridge.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: **15/15 PASS** (8/8 `bridge.test.ts` + 7/7 `blockout.test.ts`)
  - `npm run walk`: **PASS** (`24532` ticks, `6m 48.9s`, `0` regressions)
  - Browser captures (`r5-shading-only`, `r5-geo-halfdisc`): **0 console/page errors**

## Proof Manifest (`agent/bridge-r5-proof`)

- `round5-central-boss-notch.md` — this report
- `r3-angle-only-baseline/` — matched R3 `angle-only` unmarked stills (`player-mid-span-front`, `player-entry-lit`, `player-crossing`, `player-return-back`, `player-entry-dark`, `film-s06`), original `1.00×` silent `pass-crossing-1x.mp4` & `pass-return-1x.mp4`, and `angle-only-metrics.json`
- `r5-shading-only-failed/` — preserved failed shading-only unmarked stills (`6` PNGs) + `r5-shading-only-metrics.json`
- `r5-geo-halfdisc/` — chosen geometry-fix unmarked stills (`6` PNGs), revised `1.00×` silent `pass-crossing-1x.mp4` & `pass-return-1x.mp4`, and `r5-geo-halfdisc-metrics.json`
