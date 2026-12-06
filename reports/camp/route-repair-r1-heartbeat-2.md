# heartbeat 2 (03:06 sandbox clock), camp / entrance route repair, trial 1

State: stand-in; staging in code; a trial. Not final. Code unchanged since heartbeat 1 (`1a29262a`). Pictures: proof branch `agent/front-quality-r1-proof`, commit `054e193f818c88789d574e70d1ee2fe6ca75d593`, folder `proof/route_r1/`.

## Fixed views, same cameras, unchanged main against the repair (MEASURED, 1360x765, film tier)

| View | Main | Repair | |
|---|---|---|---|
| `front.test` (court) | `e7d713b5…5086` | `e7d713b5…5086` | byte for byte the same |
| `ramp.test` | `96f5fd94…e395` | `96f5fd94…e395` | byte for byte the same |
| `camp.test` | `351f0083…341a` | `20fb4a7f…fb9c` | NOT the same: 103,578 of 1,040,400 pixels differ (9.96 %), all within x 450–939, y 0–298: the cliff behind the tent. The tent, crates, table and sand are the same pixels. |
| `exterior.camp` | `8c1995a9…98d0` | `9a01b635…9c2f` | NOT the same: 50,899 pixels (4.89 %), x 548–830, y 24–334: the same stretch of cliff. |
| `exterior.front` (fitted S02 view) | `d5c9e75a…7fcc` | `9f307994…79b6` | differs, as meant: on main this camera stands inside the rock and the picture shows no canyon wall at all; on the repair two walls frame the tomb front. |

The camp view is therefore changed where the canyon's mouth is: on main the cliff is closed across the mouth; opened, a cleft shows there.

## Wall contact (MEASURED, real keys, walker pressed sideways into each wall)

- Walker's middle held 1.050 m off the route's middle at bent 5 m, z 20, 18, 16.9 and 13.5, both sides (the layout's stop). At z 11 left it is held at 0.200 m: the layout's own loose rock 6 (centre −0.9, 11.2; 1.0 x 0.8 m) stands there; right 1.050.
- From the pressed eye, the first drawn surface is the cliff at 0.37 to 0.85 m (z 20: 0.85 left, 0.68 right; z 18: 0.64, 0.45; z 16.9: 0.45, 0.37; z 13.5: 0.59, 0.51; bent 5 m: 0.63, 0.43). Eye inside a mesh: never.
- So stop and rock do not agree to the centimetre: the walker is stopped 0.37 to 0.85 m of eye distance short of the rock it faces. From the mesh, the foot of the left wall stands 1.38 to 2.35 m from the middle on the straight leg and up to 2.63 m near the mouth, where the stop is at 1.25.

## From outside and above (MEASURED: six set cameras, 336 rays each, main against repair)

- Rays whose first surface is the cliffs' skin seen from within: 1, 0, 0, 0, 0, 0 on main; the same on the repair.
- Rays that meet nothing: 0, 0, 0, 75, 8, 0 on main; 0, 0, 1, 76, 8, 1 on the repair (three more, along the opened slot).

## Found, plainly: no ground beside the bent leg's floor

- From the walker's eye height, looking down at each wall's foot every 2 m (1,920 rays): 31 rays meet nothing. 14 of them (run 11, toward the court) are the same on main. 17 are new: 9 look back along the opened slot toward the court (run 13 and 15), 1 at run 23 left, 7 at run 29 left pointing steeply down.
- Reading (layout, MEASURED): the bent leg's floor is 2.5 m wide and the camp's sand ends at the mouth's line; beside the floor there is nothing. Main hides this inside the rock. Where the opened walls stand further off than 1.25 m (left, near the mouth), a strip with no bottom shows.

## Losing trial kept (not built, not committed)

- Trial 2, tried from the mesh only: draw the walls' feet in to the line where they stand further off. It did not: the nearest rock by run was the same to two decimals, and one far point moved 3 mm (the "far rock not moved" test failed). Kept at `out/work/route_r1/lost/` (git-ignored); `src/` is trial 1.

## Same eye positions as main's readings (MEASURED so far, repair; main's own run is under way)

| Station | Main at | Main first drawn | Repair at | Repair first drawn |
|---|---|---|---|---|
| z 20 in | (−0.001, 19.964) | 0.163 m cliffs | (0.000, 19.914), walking stop | 13.94 m court's sand |
| z 18 in | (0.000, 18.014) | 0.284 m cliffs, eye inside | (0.092, 18.028) | 13.15 m court's sand |
| z 11 out | (0.000, 10.951) | 0.991 m cliffs | (0.003, 10.943) | 14.07 m cliffs at the bend |
| z 18 out | (0.000, 18.014) | 4.50 m, eye inside | (0.000, 18.028) | 6.90 m |
| z 20 out | (0.000, 19.964) | 2.54 m | (0.000, 19.978) | 4.92 m |

The creeping stop for z 20 facing in went wrong (60 presses, ended 0.65 m to the right); the walking stop of the passage is used for it instead.

## Pictures

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `rr1_controls_camp.png` | 651,231 | `e7a4a7e294ec2911ed4328e19a3b387c27a6762042bac3783c60cd7a9990b996` | left main, right repair; `camp.test` above, `exterior.camp` below. The cliff behind the tent has a cleft on the right-hand pictures. |
| `rr1_s02_fitted.png` | 1,418,855 | `c916cabeac8874f3c6e7c75abcc87b67f512341ba88c3a4e42778c911fb675b5` | top: S02, the repair's `exterior.front`; bottom: main's `exterior.front`, the repair's `front.test`. The repair's walls are orange on the left and dark on the right; S02's are both near black. |
| `rr1_outside_before_after.png` | 1,045,386 | `71e6f3856ae23cc26298fdc41609b5428834d0336cc8e77dba49d0d9f49a77bf` | left main, right repair: from the camp toward the mouth; straight down on the slot; down on the mouth; high from the camp. |
| `rr1_press.png` | 249,418 | `20e5691e71d95930c91aaed08387272c1b90fe73a6f139e898ab01f6e82724b8` | the twelve pressed views, left and right by station: rock fills each; at z 11 the court's edge shows. |
| `rr1_wall_feet.png` | 806,812 | `a2dc214e03f2309ab9347fc93a914ab6c5c9310e4f977f2c5b0e210ccfe4ed41` | wall feet at run 15, 21, 27, left and right. |

The ten single stills (`main_*.png`, `rr1_*.png` for the five views) are in the same folder, byte for byte the originals.
