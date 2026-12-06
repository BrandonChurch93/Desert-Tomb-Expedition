# Hall of Pillars — Round 13: Solved Mid-Hall View & Isolated Trough-Wall Soot Deposition

**Branch (code + report):** `agent/pillars-r13` (branched from `agent/pillars-r12` `004105cc`)
**Evidence branch (orphan, unmarked PNGs + MP4 passes + metrics):** `agent/pillars-r13-proof`
**Unit state:** `stand-in` (unchanged)
**Reference verification at arrival:**
- `S04` (`references/approved/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png`): `0e3ec7aaeb19d2acf1dbba1534ccf247bc94915e5aab8a0cdaf4e982ea69d999` (exact match)
- `kit/04-LOOK.md`: `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` (exact match)
- Preserved immutable refs:
  - R11 code: `agent/pillars-r11` (`af510d877b34b272057f34dfc6212376ce72fd48`)
  - R11 proof: `agent/pillars-r11-proof` (`28d49fe75125c939c83a71be1d94b16f366cc021`)
  - R12 code: `agent/pillars-r12` (`004105ccc9a1f2fa369860ad5243747b81bdf9f1`)
  - R12 proof: `agent/pillars-r12-proof` (`dc50cc3bd3cd1e0897ef6cb1c706c24786a50a79`)

---

## 1. Establishing the Missing Solved Mid-Hall View (Normal Expedition, Before the Bridge)

All stills and travelling passes in R13 were captured from the live `WalkSimulation` expedition (`tools/lib/session.mjs`, zero staged cameras, zero artificial lights, zero exposure/collision/threshold changes):

| View | Expedition Tick | Walker Position `[x, y, z]` | Far Door Open | Carried Torch State | Torch Dist |
| --- | ---: | --- | ---: | --- | ---: |
| `inward-entry` | `8720` | `[-1.1027, -3.50, -33.8594]` | `0.00` (shut) | `other_hand` | `0.634 m` |
| `solved-mid-hall` | `12850` | `[+0.9773, -3.50, -42.1333]` | `0.00` (shut) | `other_hand` | `0.634 m` |
| `solved-door-opening` | `13330` | `[+0.0000, -3.50, -51.5000]` | `0.25` (opening) | `other_hand` | `0.634 m` |
| `return-escape` | `22380` | `[+0.0000, -3.50, -55.0800]` | `1.00` (open) | `rides_at` (`holder_sarcophagus`) | `55.201 m` |

Key route findings from the live simulation:
- After turning mirror 4 at `(1.40, -38.08)`, the walker walks straight down the **solved, lit mid-hall** from `t = 12670` (`z = -38.25`) to `t = 13270` (`z = -51.18`) with the oil troughs fully lit (`oil = 1`), the far door still shut (`door = 0.00`), and the carried torch in `other_hand` (`0.634 m`).
- At `t = 13300..13520` (`z = -51.50`), the far door opens (`0.08 -> 1.00`) before the walker crosses into Area 5 (the Bridge).
- Continuous travelling-camera MP4 passes were recorded for both `r12-only` and `r13-soot`:
  - `pass-solved-mid`: 18 frames, `t = 12850..13156`, `z = -42.133 -> -48.728` (approaching the shut far doorway down the solved lit aisle)
  - `pass-return`: 18 frames, `t = 22380..22533`, `z = -55.080 -> -44.030` (escaping back through the open doorway into the sand-buried hall)

---

## 2. Isolated Trough-Backing Upper-Stone Soot/Deposition Treatment

### Geometry & Atlas Isolation
Inspection of `hall_pillars.glb` and `src/world/pillars/geometry.ts` showed that the upper stone visible behind the left and right oil troughs comes from two co-located layers:
1. **Code-built side walls & pilasters** (`x = ±5.0` walls and `x = ±4.94` recessed pilasters, formerly merged into `pillars_walls_relief` alongside the far and near walls).
2. **Blender wall-relief panels** (`hall_pillars.glb`, 5 panels at `x = ±5.00, y ∈ [-2.20, +2.80]`), mapped strictly to `x_px ∈ [1460, 2048), y_px ∈ [0, 1398)` in `hall_pillars_albedo.png` / `hall_pillars_orm.png` with **zero UV overlap** against columns (`x_px < 640`), flagstones (`640 <= x_px < 1460`), or lintels/plinths (`y_px >= 1403`).

Changes made (strictly isolated to trough-backing upper stone):
- **`src/world/pillars/geometry.ts`**: Split ONLY the left/right side walls and 4 side pilasters into `pillars_trough_back_walls` (tagged `'wall'`, `isStandIn = true`) with world-scale UVs (`u = (pz + 53.0) / 5.0`, `v = (py - floorLevel) / 9.0`, so `v = 0` at floor `-3.5 m` and `v = 1` at ceiling `+5.5 m`). The far wall around the Bridge doorway and the near entry wall remain untouched in `pillars_walls_relief`.
- **`src/world/pillars/textures.ts` & `materials.ts`**: Added dedicated `troughBackWall` PBR texture (`repeat = (1, 1)`) and material (`pillars_trough_back_wall`, zero emissive, cleanly disposed) with warm charcoal-umber rising soot plumes above the trough lip (`v = 0.11..0.72`), softly clamped (`soot <= 0.64`) and matte (`roughness 0.88..0.98`) so ashlar mortar seams and stone grain stay legible.
- **`public/assets/pillars_treasury/hall_pillars_albedo.png`, `hall_pillars_orm.png`, `manifest.json`**: Applied matching restrained multi-plume vertical soot deposition strictly inside `x_px ∈ [1460, 2048), y_px ∈ [0, 1398)` (`0` changed pixels outside that rectangle — columns, floor, lintels, and plinths are byte-for-byte identical to R12).

### Unsuccessful Control (`r13-reject`)
To prove the boundary between organic fire deposition and overdone darkening, `r13-reject` replaced the feathered plumes with a uniform, unfeathered pitch-black band (`soot = 0.94` on `v ∈ [0.12, 0.78]` and `0.92` on atlas `h ∈ [0.02, 0.84]`). In both `inward-entry` and `solved-mid-hall`, `r13-reject` produces a harsh horizontal razor-edge cutoff above the flames and crushes the upper stone into a flat black void, directly violating `kit/04-LOOK.md` ("Avoid flat dark bands", "Blacks are never crushed").

---

## 3. Four-Way Comparison & Pixel-Level Isolation Proof

Measured across matching expedition ticks (`main-unchanged`, `r12-only`, `r13-soot`, `r13-reject`):

| View | `r13-soot` vs `r12-only` Changed Pixels (`>2/255`) | Mean RGB Delta | Center Doorway / Seal Max Delta | Floor Max Delta | `r13-reject` vs `r12-only` Mean RGB Delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| `inward-entry` (`t=8720`) | `7.55%` | `1.04` | `0.0` | `0.0` | `1.62` |
| `solved-mid-hall` (`t=12850`) | `3.05%` | `0.66` | `0.0` | `0.0` | `1.30` |
| `solved-door-opening` (`t=13330`) | `0.00%` | `0.00` | `0.0` | `0.0` | `0.00` |
| `return-escape` (`t=22380`) | `1.76%` | `0.31` | `1.0` | `0.0` | `0.65` |

- `solved-door-opening` (`t = 13330`, `z = -51.50`) has **identical SHA-256 (`1d43447811f1`)** across all four builds (`main-unchanged`, `r12-only`, `r13-soot`, `r13-reject`), confirming the sun seal, cream doorway surround, far wall, and Bridge beyond are 100% untouched.
- Columns (`R11`), buff limestone flagstones and sandstone trough masonry (`R12`), global exposure, collisions, earlier threshold, and `stand-in` state are all untouched.

---

## 4. Honest Verdict: What You Can Actually See While Walking

Comparing all four builds unmarked side-by-side against `S04` and `kit/04-LOOK.md`:
1. **Inward entry (`t = 8720`)**: The right-side upper wall behind the burning oil trough and columns occupies ~7.5% of the frame (`x = +5.0`). In `main-unchanged` and `r12-only`, that stone reads slightly too clean and uniform right above an open flame line. In `r13-soot`, the restrained charcoal-umber plume softens the upper wall into believable fire-darkened ashlar while keeping every block joint legible. In `r13-reject`, the flat black band looks immediately broken and artificial.
2. **Solved mid-hall (`t = 12850` & `pass-solved-mid`)**: The left-side upper wall behind the left trough & front-left column occupies ~3.1% of the frame. `r13-soot` cleanly removes the pale un-weathered sandstone patch directly above the flames, grounding the fire line against the wall just as `S04` shows, without drawing the eye away from the golden pillars, buff flagstones, or far doorway.
3. **Door opening (`t = 13330`)**: Side walls are out of frame (`0.00%` delta); sun seal and cream doorway remain completely separate and unchanged.
4. **Return escape (`t = 22380` & `pass-return`)**: Only narrow slivers of the side walls (~1.8% of frame) appear between the foreground columns; `r13-soot` sits quietly in shadow behind the flames without darkening the sand-buried floor or moonlight shaft.
5. **Bottom line**: While walking, trough-wall soot is a **secondary peripheral grounding cue** (3–7.5% of frame on the inward and solved mid-hall walks, <2% on return), NOT a hero centerpiece like the R11 columns or R12 floor/troughs. Restrained, feathered ashlar-preserving soot (`r13-soot`) is a clear, honest visual gain over `r12-only` with zero side effects; pushing it heavier (`r13-reject`) immediately degrades the room into a harsh painted-on black band.

---

## 5. Verification

- `npm run typecheck`: PASS (`0` errors)
- `npx vitest run src/world/pillars/pillars.test.ts src/world/pillarsTreasury/blenderAssets.test.ts src/scenes/blockout.test.ts --maxWorkers=1`: PASS (`22/22` tests across 3 test files)
- `npm run walk`: PASS (`24532` ticks, `408.87 s`, all set-backs, door-seal gates, and escape checks green)
- Browser console/page errors across all 4 captures: `0`
