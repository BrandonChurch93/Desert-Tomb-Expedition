# final

Camp / entrance route repair, trial 1 (03:56 limit; returned as a trial with faults, see 8). State: stand-in; staging in code. No row changed, nothing promoted. Over 250 words; the mail carries the short form.

| Branch | Commit | Holds |
|---|---|---|
| `agent/camp-route-repair-r1` (from main `1f795b53`; main not merged, not written) | code `1a29262afc77ac66ff4ebe34cb3935ba5948a521`; heartbeats `1e52a77f`, `525e496a`, `e47503d3`; this report after | `src/world/camp/route.ts` 15,622 B and `route.test.ts` 6,624 B (new); `src/world/camp/loader.ts` 5,943 B (one import, one call) |
| `agent/front-quality-r1-proof` | `37881d6e312f9695b558d9cd99b15da21a5dc5ca` | pictures in `proof/route_r1/`; the readings as written by the probe in `proof/route_r1/records/` (with the probe itself, `probe2.mjs.txt`: the exact movements); the losing trials' sources in `proof/route_r1/lost/` (as `.txt`, not built) |

The original is unchanged (STATED from the diff: three files, all in `src/world/camp/`): `public/assets/camp/camp_hero.glb`, its full-size textures, `world/layout.json`, every collider, the walker, cameras, clip planes and lights. R6 and every earlier branch are untouched.

## 1. What was wrong (MEASURED)

`camp_canyon_cliffs_hero` is four closed rock masses and ten boulders in one mesh. Between the masses the open channel at eye height is 0.1 to 1.4 m wide, about 0.5 m right of the route; the layout's canyon is 2.5 m wide on x = 0 and the colliders follow the layout, so the walker walks inside the left mass. Sampled cliff points inside the route's 2.5 m: 14,942; inside the court's ground: 86.

## 2. What the repair does (STATED; one switch `CAMP_ROUTE_OPEN`)

In the loaded copy of that one mesh only, the points standing in the route are carried back, straight across the route, to the line 1.3 m from its middle (walls' line 1.25): per mass, by its nearest face over run and height; whole for 1.5 m of depth so the face keeps its relief, dying away over 8 m more; both legs blended at the mitre; faded at the court and past the mouth. One boulder at the mouth is moved whole 0.55 m; one low foot in the court's corner is set to the end wall's plane. 1,334 of 7,220 points moved, furthest 3.55 m. No point, triangle or uv added or removed; the mesh is not skipped; no camera, clip plane, teleport, stop, light or walker change.

## 3. From the mesh (MEASURED, `route.test.ts`)

- Sampled points inside the route 14,942 → 0; court 86 → 0.
- 648 points that lie together as loaded lie together reshaped (no seam opened).
- Nearest rock to the route's middle, floor to 0.8 m: straight leg left 1.38–2.35 m, right 1.30–1.70; bent leg left 1.41–2.63, right 1.34–1.70.
- Rock further than 11.5 m from the route is where it was, bit for bit.

## 4. The walk by real keys (MEASURED; live mode, rough tier, 960x540; eye y 0.45 = 1.65 m above the floor at −1.2; vfov 43.0, near 0.05, both unchanged)

Exact movements: mouse button held at the page's middle; turning by the page's own `mousemove` (movementX = −turn / 0.0025); `KeyW` held along each leg, released at each stop; `ShiftLeft` held = running. Legs in order: camp start (25.556, 55.011) → camp → mouth → bent 5 m, 2 m → bend (0, 22); running in z 20, 18, 11 → court z 7 → out z 11, 18, 20 → bend; `ShiftLeft` up at tick 1905; walking in z 20, 18, 11 → court z 7 → out z 11, 18, 20 → bend; `ShiftLeft` down at tick 3499; running bent 2 m, 5 m → mouth → camp start, reached (25.553, 54.818) at tick 4501. 22 legs, all reached; 510 s; no console error.

| | Unchanged main | Repair |
|---|---|---|
| Legs reached | 22 of 22 (the stops follow the layout; the walker goes through the rock) | 22 of 22 |
| Frames read while moving / in the canyon | 326 / 198 | 331 / 202 |
| Frames with the eye inside a mesh | 56 | 0 |
| Frames with the first drawn surface nearer than 0.6 m | 19 | 0 |
| Nearest first drawn surface in the canyon | 0.072 m (running in, z 20.39) | 2.69 m |

Stations, first drawn surface on the eye's middle ray (repair, stopped by keys; stops coast up to 0.37 m):

| Station | Running in | Running out | Walking in | Walking out |
|---|---|---|---|---|
| z 20 | (0.010, 19.633) 13.82 m | (0, 20.196) 4.69 | (0, 19.914) 13.94 | (−0.001, 20.261) 4.63 |
| z 18 | (0.001, 18.073) 13.19 | (0, 18.203) 6.72 | (0, 17.986) 13.13 | (0, 18.051) 6.88 |
| z 11 | (0.001, 10.749) 9.03 | (0, 11.183) 13.81 | (0, 11.009) 9.21 | (−0.001, 11.161) 13.83 |

Same positions, crept to by short key presses, main against repair:

| Station | Main at | Main first drawn | Repair at | Repair first drawn |
|---|---|---|---|---|
| z 20 in | (0.088, 19.967), yaw 0.234 off | 0.238 m cliffs | (0.652, 19.996) | 13.84 m court's sand |
| z 18 in | (0.014, 18.042) | 0.233 m cliffs | (0.092, 18.028) | 13.15 m court's sand |
| z 11 in | (0.000, 11.022) | 9.22 m court's sand | (0.003, 10.943) | 9.16 m court's sand |
| z 11 out | (0.000, 11.022) | 0.919 m cliffs | (0.003, 10.943) | 14.07 m cliffs at the bend |
| z 18 out | (0.002, 18.020) | 4.49 m, a back face before it (eye inside) | (0.000, 18.028) | 6.90 m |
| z 20 out | (0.001, 20.013) | 2.49 m | (0.000, 19.978) | 4.92 m |

## 5. Lateral wall contact (MEASURED, main and repair, the same keys)

Walker pressed sideways by keys into each wall at bent 5 m, z 20, 18, 16.9, 13.5, 11.

| | Unchanged main | Repair |
|---|---|---|
| Walker's middle held off the route's middle | 1.050 m both sides; z 11 left 0.200 (the layout's loose rock 6) | the same |
| Pressed places with the eye inside the cliffs | 7 of 12 | 0 of 12 |
| First drawn surface from the pressed eye | left at z 20 to 13.5: the horizon at 45 to 48 m, through the rock; bent 5 m left: nothing; right: cliffs at 0.43 to 10.8 m | cliffs at 0.37 to 0.85 m at ten places; z 11 left 2.95, right 1.15 |

## 6. S02 fitted view (`exterior.front`, film tier)

Main: the camera stands inside the rock; no canyon wall shows. Repair: two walls frame the tomb front, the left orange, the right dark. S02's walls are both near black, with ledges and blocks at their feet; the repair's are smooth and the floor is a flat orange slab. It is the same framing, not the same look.

## 7. Controls, same cameras, main against repair (MEASURED, 1360x765, film tier)

| View | Main | Repair | |
|---|---|---|---|
| `front.test` (court) | `e7d713b5…5086` | `e7d713b5…5086` | the same bytes |
| `ramp.test` | `96f5fd94…e395` | `96f5fd94…e395` | the same bytes |
| `camp.test` | `351f0083…341a` | `20fb4a7f…fb9c` | NOT the same: 103,578 pixels (9.96 %), x 450–939, y 0–298, the cliff behind the tent; a cleft shows at the mouth |
| `exterior.camp` | `8c1995a9…98d0` | `9a01b635…9c2f` | NOT the same: 50,899 pixels (4.89 %), x 548–830, y 24–334 |

Escape: `npx vitest run … src/world/escape` exit 0; no escape file is in the diff; no escape view was pictured.

From outside and above (six set cameras, 336 rays each): cliff skin seen from within 1, 0, 0, 0, 0, 0 on both; rays meeting nothing 0, 0, 0, 75, 8, 0 on main, 0, 0, 1, 76, 8, 1 on the repair.

## 8. What went worse, plainly

1. Collider and visible rock do not agree. The stop is at 1.25 m; the left wall's foot stands 1.38 to 2.63 m off, the right 1.30 to 1.70. The walker is held up to 1.4 m short of the rock.
2. Beside the bent leg's 2.5 m floor there is no ground (layout: the camp's sand ends at the mouth's line). Where the opened left wall stands off, a strip with no bottom shows. Looking down at the walls' feet from eye height at five stations (960 rays): 31 meet nothing; 14 are the same on main, 17 are new (run 13 left 6, right 1; run 15 left 2; run 23 left 1; run 29 left 7). On main 459 of those 960 rays first meet the cliff's skin from within; on the repair 0. Trial 3 (10) took 31 to 26 only.
3. The camp views are changed in the cliff at the mouth (7). Asked for unchanged; they are not.
4. The left wall is orange, not near black; no ledges, no fallen blocks. No look work was done.
5. The crept stop for z 20 facing in went wrong on both builds (main ended 0.234 rad off, the repair 0.65 m right).
6. Main moved on to `b48adca2` during the trial; not merged in.

## 9. Not reached

- Collider and visible rock agreeing: not reached (8.1).
- Ground beside the canyon's floor: not reached (8.2); it needs ground, which is not the cliff and not in this brief's reach.
- Unchanged camp views: not reached (8.3).
- S02's look in the canyon: not attempted.
- An escape view pictured: not made; escape is covered by its unit tests and the diff only.
- The capture is frames taken every 10 ticks at 960x540, rough tier, played at 8 a second; not a real-time film-tier recording.
- A merge of main `b48adca2`: not made.
- A good crept stop at z 20 facing in.

## 10. Losing trials (kept: git-ignored `out/work/route_r1/lost/`, copies on the proof branch `proof/route_r1/lost/`; not on the code branch)

- Trial 2, from the mesh only: draw the walls' feet in to the line where they stand off. Nearest rock by run the same to two decimals; one far point moved 3 mm (the far-rock test failed). Why: the nearest-face measure is taken on the mesh as loaded, so it never asks for a move toward the route. `route.trial2-signed-carry.ts`, `route.trial2.test.ts`.
- Trial 3, built for one short measure, then `src/` and `dist/` put back (build code again `051b74f3035f`): the masses' bottoms (y −4) drawn in under the canyon's floor, so their feet slope in beneath the floor's edge. From the mesh: route clear, no seam, 1,362 points moved, furthest 7.30 m. In the page: rays meeting nothing 31 → 26 (run 29 left 7 → 2, the other stations the same). Fixed views against trial 1: `exterior.front` 16,777 pixels differ (x 271–1034, y 557–764, the walls' feet), `camp.test` 1,100 pixels (x 562–815, y 280–297). It does not close the strip. `route.trial3-foot-under.ts`.

## 11. Gates (exit codes, MEASURED)

On the tip's code (`src/` as at `1a29262a`; later commits are reports only):

| Gate | Exit |
|---|---|
| `npm run -s typecheck` | 0 |
| `npx vitest run src/world/camp src/scenes src/walk src/world/escape` | 0 (17 files, 153 tests) |
| `npm run build` | 0 (code `051b74f3035f`; main's control build `787af9e4252e`) |
| `npm run -s dist-check` | 0 |

The whole test suite was not run.

## 12. Pictures (unmarked; `agent/front-quality-r1-proof`, `proof/route_r1/`)

| File | Bytes | sha256 | Shows |
|---|---|---|---|
| `rr1_passage.mp4` | 3,557,405 | `c15d6151946e425e520d1e545d752c3f24a8f09eaee30318745d36788c6caac1` | the repair's passage, camp to court and back, running then walking: 331 frames in order, 8 a second, no sound. |
| `main_passage.mp4` | 2,937,695 | `5b4f9c1498af0a3d808de6a22be05079e87113070eb47395e1e3c6e016121412` | unchanged main, the same legs and keys: 326 frames, 8 a second, no sound. |
| `rr1_passage_strip.png` | 1,852,446 | `0c07b7d8e4d248f38e56110c7557025180682332fd490dc196c0f88ea98835da` | twelve places of the repair's passage, in order. |
| `rr1_moving_before_after.png` | 693,473 | `a5ddd25d69f7988292c622610f29daa5775dd6336af5f6a0c302a39d4eddf3d7` | five moving frames, main above, the repair's nearest frame below. |
| `rr1_exact_before_after.png` | 1,471,420 | `4218fa3eabe0c05a79bbdc8f9b00706c022c851f353292195818d49541ab45dd` | pairs, main then repair: z 20 in, z 20 out; z 18 in, z 18 out; z 11 in, z 11 out. Main: rock fills or half fills four of six. Repair: the tomb front or the camp shows in all six. |
| `rr1_before_after_stations.png` | 937,553 | `5175a950d74f5a6647049010a0fa6a19af49b64d9ff045973be4702e20659c20` | left main, right repair; z 20 in, z 18 in, z 11 out (first small before/after). |
| `rr1_exterior_front_2720.png` | 1,916,697 | `2dc29d9d723d8f204e9988dd4e7c7810745e43cbd6e4007730735e7a71c60df7` | the repair's fitted view, 2720x1530, film tier. |
| `rr1_s02_fitted_2720.png` | 8,494,539 | `e8e9faad0935f7ab8d9180c9c57d3f4c2c568a427199bff937ee6f7a8530ab01` | S02 left, the repair right, full size. |
| `rr1_s02_fitted.png` | 1,418,855 | `c916cabeac8874f3c6e7c75abcc87b67f512341ba88c3a4e42778c911fb675b5` | top: S02, the repair's `exterior.front`; bottom: main's `exterior.front`, the repair's `front.test`. |
| `rr1_controls_camp.png` | 651,231 | `e7a4a7e294ec2911ed4328e19a3b387c27a6762042bac3783c60cd7a9990b996` | left main, right repair; `camp.test` above, `exterior.camp` below. A cleft in the cliff behind the tent on the right-hand pictures. |
| `rr1_press.png` | 249,418 | `20e5691e71d95930c91aaed08387272c1b90fe73a6f139e898ab01f6e82724b8` | the repair's twelve pressed views, left and right by station: rock fills each; at z 11 the court's edge shows. |
| `main_press.png` | 385,388 | `72e9a77d54504e0bfa63ca8d807c5916b48ff9b639a04fa9a933d4fd8d2d2f98` | unchanged main's twelve pressed views, the same order: pressed left, the far desert shows through the rock in five of six; pressed right, rock. |
| `rr1_outside_before_after.png` | 1,045,386 | `71e6f3856ae23cc26298fdc41609b5428834d0336cc8e77dba49d0d9f49a77bf` | left main, right repair: from the camp toward the mouth; straight down on the slot; down on the mouth; high from the camp. |
| `rr1_wall_feet.png` | 806,812 | `a2dc214e03f2309ab9347fc93a914ab6c5c9310e4f977f2c5b0e210ccfe4ed41` | the repair's wall feet at run 15, 21, 27, left and right. |
| `rr3_trial3_against_trial1.png` | 805,124 | `a6ad4ba586df3973430cf24c296b84cd24b57f39053b423ec6182aa02239b303` | losing trial 3: left trial 1, right trial 3; fitted view above (the walls' feet differ at the floor), `camp.test` below. |

No main write, no sound, no paid call, no score, no deployment, no licence line.
