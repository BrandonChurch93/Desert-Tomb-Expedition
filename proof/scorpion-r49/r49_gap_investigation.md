# Scorpion R49: Investigation of the R48 37.869 mm Reported Planted Gap on Actual Sloped Sand

Source-only measurement; R48 (`agent/scorpion-look-proof-r48` @ `e2ec7729`), R46 (`bb9d20aa`), and R44 (`235c3761`) preserved untouched; no code edits, no renders, no camera/route/main edits.

## Root Cause of the R48 `+37.869 mm` (`R2@t85`) Reading
Two compounded effects caused the R48 `+37.869 mm` (R46) and `+41.696 mm` (R44) numbers:
1. **Stand-in vs Hero Geometry**: `solveAllLegsIK()` (`src/creatures/scorpion.ts:1126-1130`) lifts `footTip` by `ventralDropM + 2 mm` calibrated to the real Blender hero mesh `public/assets/creatures/scorpion/scorpion.glb` (`scorpion_leg_tibia_mesh`, ventral claw hook at `-54.8 mm` below `footTip`). R48 measured the headless procedural stand-in tibia (`buildLegTibiaGeometry`, distal prong only `-4.8 mm` below `footTip`) under that `-54.8 mm` lift.
2. **World-Lowest Vertex vs Full Support on Sloped Sand**: Even on the same mesh, checking only the world-lowest vertex (`min_v vY`) misses closer vertices on the rising sand slope (`82` planted ticks on R46 `scorpion.glb`, `95` on R44 `scorpion.glb`, where another vertex is `> 1 mm` closer to the sand than the world-lowest vertex).

## Full Foot/Claw Support Clearance on Real Sloped Sand (`arch_sand`, `emerge` ticks `0..300`, planted intervals only)

### 1. Real Hero Foot/Claw Support Geometry (`scorpion.glb` -> `scorpion_leg_tibia_mesh`, live-game mesh)

| Metric | R44 Preserved (`235c3761`) | R46 Trial (`bb9d20aa`) |
| --- | --- | --- |
| Planted leg-ticks | `1,333` | `1,331` |
| Full-support min signed clearance `[min, max]` (all verts + edges) | `[-18.361, +3.297] mm` (`L1@t0` / `R0@t68`) | `[-17.453, +3.431] mm` (`R1@t232` / `R0@t79`) |
| World-lowest vertex only max clearance | `+4.245 mm` (`L0@t139`) | `+25.259 mm` (`L3@t121`) |
| Planted ticks where another vertex/edge is `> 1 mm` closer to sand | `95` | `82` |
| Planted ticks with full-support clearance `> 5 mm` / `> 10 mm` | `0` / `0` | `0` / `0` |
| Sustained unsupported intervals (`>= 3` planted ticks `> 5 mm` or `> 10 mm`) | `0` (`0` visible) | `0` (`0` visible) |
| Spot check `R2@t85` (`stance` / full-support / world-lowest) | `false` (swing, `155.804 mm`) | `true` / **`-0.329 mm`** / `-0.329 mm` (`idx 280`) |
| Spot check `L1@t6` (`stance` / full-support / world-lowest) | `true` / **`+1.464 mm`** / `+1.464 mm` (`idx 280`) | `true` / **`+1.913 mm`** / `+1.913 mm` (`idx 283`) |
| Same material-point tracking (locked at `tStart` of each planted interval): max horiz disp | `22.769 mm` (`L2 t47..t77 @t77`, `idx 280`) | `13.911 mm` (`R1 t168..t180 @t180`, `idx 283`) |
| Same material-point tracking: signed clearance `[min, max]` | `[-18.361, +3.297] mm` | `[-17.453, +11.933] mm` |
| Min-clearance vertex identity switches across planted intervals | `3` intervals (`3` switches) | `43` intervals (`84` switches) |

### 2. Procedural Stand-In Tibia Geometry (headless `ScorpionRig` without `scorpion.glb` swap, explaining R48)

| Metric | R44 Preserved (`235c3761`) | R46 Trial (`bb9d20aa`) |
| --- | --- | --- |
| Full-support min signed clearance `[min, max]` (all verts + edges) | `[-1.583, +33.031] mm` (`L1@t211` / `L3@t151`) | `[-1.522, +25.606] mm` (`R1@t232` / `L3@t228`) |
| World-lowest vertex only max clearance | `+41.696 mm` (`L1@t6`) | `+37.869 mm` (`R2@t85`) |
| Spot check `R2@t85` (`stance` / full-support / world-lowest) | `false` (swing) | `true` / `+10.963 mm` (`idx 232`) / `+37.869 mm` (`idx 226`) |
| Spot check `L1@t6` (`stance` / full-support / world-lowest) | `true` / `+17.568 mm` (`idx 220`) / `+41.696 mm` (`idx 226`) | `true` / `+4.162 mm` (`idx 226`) / `+4.162 mm` |
| Sustained `> 10 mm` intervals (`>= 3` ticks) / visible to moving eye | `81` / `37` (stand-in only) | `37` / `23` (stand-in only) |
| Same material-point tracking: max horiz disp | `2.936 mm` (`L2 t47..t77 @t77`, `idx 226`) | `1.860 mm` (`R1 t168..t180 @t180`, `idx 226`) |

## Verdict
On the real hero `scorpion.glb` foot/claw support geometry on actual sloped gallery sand, **no sustained unsupported gap exists** (`0 / 1,331` planted ticks `> 5 mm`, max full-support clearance `+3.431 mm` on R46 vs `+3.297 mm` on R44; `R2@t85` is `-0.329 mm`, actually touching sand). Per the R49 brief ("Only if the sustained gap is real, try one scoped foot-contact candidate on another branch"), no rig edit was made.
