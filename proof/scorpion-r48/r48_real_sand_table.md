# Scorpion R48: Real Gallery Sand Fixed-Vertex vs Lowest-Vertex Planted Slip (R44 vs R46)

Source-only measurement; no rig, route, or camera edits; no renders; R47 flat-floor result preserved untouched.

## Real Gallery Sand Sampler Verification
- Source assets: `public/assets/gallery/architecture/sand.glb` (`1,722` triangles) placed via `public/assets/gallery/architecture/placement.json` (`position = [0, -3.5, -87.35], turnYDeg = 0`, exact `placementMatrix` from `src/world/gallery/architecture/loader.ts`) attached as `arch_sand` `InstancedMesh` to `buildGalleryLookSample({ seed: 1 }).group`, sampled with `createGallerySandSurfaceSampler(gallery.group, GALLERY_FLOOR_Y)` from `src/creatures/scorpion.ts`.
- Verified non-flat sand coverage across `emerge` ticks `0..300` (`2,408` leg-ticks):
  - R46 (`agent/scorpion-r46-bay-clearance` @ `bb9d20aa`): `1,242 / 2,408` samples on sloped sand, height above flagstone `[0.00, +397.30] mm`.
  - R44 (`agent/scorpion-r44-distal-contact` @ `235c3761`): `1,496 / 2,408` samples on sloped sand, height above flagstone `[0.00, +351.93] mm`.

## Comparison Table (Planted Intervals Only, `emerge` ticks `0..300`)

| Metric | R44 Preserved (`235c3761`) | R46 Trial (`bb9d20aa`) | Notes |
| --- | --- | --- | --- |
| Planted intervals / leg-ticks | `123` / `1,333` | `123` / `1,331` | Contiguous `stance === true` runs |
| Lowest-vertex identity switches | `0` intervals (`0` switches) | `15` intervals (`36` switches) | `idx 226 <-> idx 202` on tucked pitch |
| Fixed material vertex max horiz disp | `2.936 mm` (`L2 t47..t77 @t77`, `idx 226`) | `1.860 mm` (`R1 t168..t180 @t180`, `idx 226`) | Same physical vertex; NO physical slide |
| Fixed material vertex max 1-tick horiz step | `0.150 mm` (`L3 t77..t88 @t78`) | `0.441 mm` (`R1 t229..t254 @t232`) | Sub-millimeter per tick |
| Instantaneous lowest vertex max horiz disp | `2.936 mm` (`L2 t47..t77 @t77`, `idx 226`) | `15.880 mm` (`R1 t25..t35 @t32`, `idx 226->202`) | R46 jump is discrete prong identity switch |
| `footTip` (`actualFootWorld`) max horiz disp | `0.829 mm` (`R3 t213..t235 @t235`) | `0.715 mm` (`R3 t249..t300 @t300`) | From ventral lift varying with tibia pitch |
| Fixed vertex signed clearance `[min, max]` | `[-1.583, +41.696] mm` (`L1@t211` / `L1@t6`) | `[-1.522, +37.869] mm` (`R1@t232` / `R2@t85`) | Signed `vY - realSandY(vX, vZ)` |
| Lowest vertex signed clearance `[min, max]` | `[-1.583, +41.696] mm` (`L1@t211` / `L1@t6`) | `[-1.522, +37.869] mm` (`R1@t232` / `R2@t85`) | Identical bounds to fixed vertex |

## Recorded Eye Visibility of Worst Contacts (Analytic 3D Raycast + Frustum Only; No Pixel Claim)

| Worst Contact Case | Leg / Tick (`expTick`) | Moving Expedition Eye (`buildWholeTakeFallback`) | Fixed Fight Eye Residual Yaw (`+1.1544 rad`) | Fixed Fight Eye Aisle Yaw (`0 rad`) |
| --- | --- | --- | --- | --- |
| R46 fixed-vertex max horiz (`1.860 mm`) | `R1 @t180` (`29468`) | `losClear=true, inFrustum=true` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=true` |
| R46 lowest-vertex switch (`15.880 mm`) | `R1 @t32` (`29320`) | `losClear=true, inFrustum=true` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=true` |
| R46 min clearance (`-1.522 mm`) | `R1 @t232` (`29520`) | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=false` |
| R46 max clearance (`+37.869 mm`) | `R2 @t85` (`29373`) | `losClear=true, inFrustum=true` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=true` |
| R44 fixed-vertex max horiz (`2.936 mm`) | `L2 @t77` (`29365`) | `losClear=false` (`Plinth, left 8`), `inFrustum=true` | `losClear=false` (`Plinth, left 8`), `inFrustum=true` | `losClear=false` (`Plinth, left 8`), `inFrustum=true` |
| R44 min clearance (`-1.583 mm`) | `L1 @t211` (`29499`) | `losClear=true, inFrustum=true` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=false` |
| R44 max clearance (`+41.696 mm`) | `L1 @t6` (`29294`) | `losClear=true, inFrustum=true` | `losClear=true, inFrustum=false` | `losClear=true, inFrustum=true` |

## Conclusion
The R47 `15.9 mm` lowest-vertex shift on R46 is **not** physical foot sliding: on the actual gallery sand, the same physical claw vertex (`idx 226`) displaces at most **`1.860 mm`** horizontally across any planted interval on R46 (less than R44's `2.936 mm`), while `15` tucked planted intervals briefly switch which tarsal prong vertex (`idx 226` vs `idx 202`) has the minimum Y. Signed vertical clearance on real sand is comparable and slightly tighter on R46 (`[-1.522, +37.869] mm` vs R44 `[-1.583, +41.696] mm`).
