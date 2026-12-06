# final

Camp / canyon ground apron, trial 1 (brief 03:28 sandbox clock, limit 05:28). State: stand-in; staging in code. No row changed, nothing promoted, nothing merged, no sound, no paid call, no deployment. Over 250 words; the mail carries the short form.

| Branch | Commit | Holds |
|---|---|---|
| `agent/camp-ground-apron-r1` (from the route repair's tip `ef266b67`; main not merged, not written) | code `189f634da1f7468df0581a881f58c94e6e3351a8` (build 2; build 1 is `364cad19`); heartbeats `364cad19`, `189f634d`, `4dfb41ef`; this report after | `src/world/camp/ground.ts` 10,462 B and `ground.test.ts` 4,791 B (new); `src/world/camp/loader.ts` 6,269 B (one import, one four-line block) |
| `agent/front-quality-r1-proof` | `7db26f55782b868da920d189c78538392561e09a` | pictures in `proof/ground_r1/`; readings, the probe and its helpers (as `.txt`) and build 1's source in `records/ground_r1/` |

Three builds were compared: unchanged main (code `787af9e4252e`), route repair alone (`051b74f3035f`, the control), route + ground (`014ce474c26a`, rebuilt from the clean tree for the gates, same code hash). The route repair's branch and every earlier branch are untouched.

## 1. Inputs (MEASURED)

The attached S02 has sha256 `f33dfd62…97481d`, the same as the approved file in place and as `S02.sha256` in `config/showcase.json`. The attached look guide has sha256 `5c907eba…8c96d`, the same as `kit/04-LOOK.md`; read whole.

## 2. What the apron is (STATED from the code; one switch `CAMP_GROUND_APRON`)

- Sand, mesh `camp_sand_terrain_apron` (part row `camp.dunes-and-sand-ground`): a net of points 0.25 m apart over x −9..12, z 20.5..37; 9,448 triangles; squares lying wholly under a floor slab, or more than 13.5 m past the bend, are left out. It lies 3 cm under the slabs' top, banks up to 0.5 m toward the walls with slow swells, and between 8.4 and 9.5 m past the bend sinks to −1.37 and runs 4 m under the camp's own sand (lowest −1.35). Its uv is the camp terrain's own map.
- Rocks, mesh `camp_canyon_cliffs_apron_rocks` (part row `camp.red-rock-cliffs`): 11 rocks, 1,100 triangles, radius 0.27 to 0.8 m, tops at most 0.69 m above the floor, each at least 0.26 m off the slabs and 1.85 m off the route's middle (the walker is held to 1.05 m). uv from the cliffs' foot.
- Both use the camp's own baked matte material. The sand casts no shadow, the rocks do, both receive.
- Not done, by the brief: no cliff point moved, no collider added or moved, no fog, no light, camera, clip plane or walker change. Build 1 (apron ending at the camp sand's edge) is kept as source on the proof branch; it let one ray slip under that edge.

## 3. Rays with no ground (MEASURED)

Test: from the route's middle, eye height 0.45, pitch −0.1, vertical field 43°, at every metre of runs 10 to 33, facing in and facing out, 336 rays a view (16,128), plus 10 views of the walls' feet (960). "Nothing" = the ray meets no surface; "under" = its first surface is lower than 0.4 m under the floor; "behind rock" = the ray starts inside the cliff's skin.

| Build | Facing out: nothing / under | Facing in: nothing / under | Feet: nothing / under | Behind rock |
|---|---|---|---|---|
| main | 31 / 10 both ways together | | 14 / 12 | 8,197 (+459 at the feet) |
| route alone | 226 / 18 | 140 / 123 | 31 / 28 | 0 |
| route + ground, build 1 | 1 / 0 | 140 / 34 | 23 / 0 | 0 |
| route + ground, build 2 | 0 / 0 | 140 / 34 | 23 / 0 | 0 |

Main's low count is no good news: at 15 of 24 stations its eye is behind rock, so those rays never reach the ground.

At the reported stations (nothing / under / behind rock):

| station | way | main | route alone | route + ground |
|---|---|---|---|---|
| z 11 | in | 18 / 5 / 0 | 18 / 5 / 0 | 18 / 5 / 0 |
| z 11 | out | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| z 18 | in | 0 / 0 / 98 | 3 / 0 / 0 | 3 / 0 / 0 |
| z 18 | out | 0 / 0 / 228 | 3 / 2 / 0 | 0 / 0 / 0 |
| z 20 | in | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| z 20 | out | 0 / 0 / 0 | 4 / 2 / 0 | 0 / 0 / 0 |
| bend | in | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| bend | out | 0 / 0 / 0 | 14 / 0 / 0 | 0 / 0 / 0 |
| bent leg, 2 m | in | 0 / 0 / 336 | 0 / 1 / 0 | 0 / 0 / 0 |
| bent leg, 2 m | out | 0 / 0 / 313 | 30 / 2 / 0 | 0 / 0 / 0 |
| bent leg, 5 m | in | 0 / 0 / 317 | 0 / 11 / 0 | 0 / 0 / 0 |
| bent leg, 5 m | out | 0 / 0 / 336 | 44 / 0 / 0 | 0 / 0 / 0 |
| mouth | in | 0 / 0 / 0 | 0 / 4 / 0 | 0 / 0 / 0 |
| mouth | out | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

Moving both ways on build 2 (every 0.25 m from run 34 to run 10 and back, 194 views, 144 rays each): facing out 0 of 13,968; facing in 210 nothing + 50 under, seen from runs 10 to 18.25.

## 4. Every remaining ray (MEASURED)

On build 2 all tests together leave 457 rays: 373 meet nothing, 84 first meet `exterior_desert_horizon` under the floor. Every one crosses the floor's level in the entrance court (z −13.2 to 9.5, |x| 3.6 to 12.9), outside the court slab's edges. None is at the bend, on the bent leg or at the mouth. That ground belongs to the front unit and was not touched; the route alone has the same ones at the stations. Each ray, with its eye, direction and crossing point, is listed in `records/ground_r1/remaining_rays_rg2.txt`.

## 5. Normal walking (MEASURED)

The route repair's passage by keys, same legs, on build 2: 22 of 22 legs reached, 331 frames, eye inside a mesh 0, first drawn surface nearer than 0.6 m in 0 frames, nearest 2.86 m (route alone 2.69 m), no console message, 521.5 s. This record holds no ground rays; those are in 3.

## 6. Camp mouth (MEASURED, 1360x765)

Build 2 against the route alone: `camp.test` 830 px differ (0.08 %), x 562–753, y 282–295; `exterior.camp` 340 px (0.03 %), x 613–721, y 325–332. What differs is a thin pale strip of the new sand at the cliffs' foot, left of the slab's end; its upper edge is stepped. Against main the two views differ by 9.97 % and 4.90 %, which is the route repair's own change.

## 7. Offline checks (MEASURED, `ground.test.ts`)

0 of 5,115 apron points are at or above the camp sand where that sand lies. The apron's texels average (200.6, 172.6, 133.4) against the terrain's (201, 173, 134); the rocks' (164.7, 108.3, 76.7) against the cliffs' foot (164, 108, 76).

## 8. Pictures (unmarked; on the proof branch)

| Path | Bytes | sha256 | Shows |
|---|---|---|---|
| `proof/ground_r1/rr0_still_run22_out.png` | 94,032 | `7df26195580d2ba8845db91ea20c322aec753a1838f54be6d4c31d7510a65f21` | main, bend facing out, 2720x1530: a dark rock face fills the picture |
| `proof/ground_r1/rr1_still_run22_out.png` | 1,408,313 | `5c6614385556d0d1637efc54290178c280b9ebf5c5c0fcff6a0f4352b2b2bb8d` | route alone, same view: orange floor strip, camp and tent ahead, rock right, a boulder left |
| `proof/ground_r1/rg2_still_run22_out.png` | 1,428,965 | `e21d7b692e12ab18b606077ab6dbccfc5e3de08934a51f93ae59769b74302320` | route + ground, same view: the same, with pale sand both sides of the strip and two low rocks right of it |
| `proof/ground_r1/rg1_build1_still_run22_out.png` | 1,429,023 | `eeca1acf3bbf7007c71850d1f542cd04fdb57b78be337432d55d5a5d4edbb934` | build 1, same view (18 px from build 2) |
| `proof/ground_r1/ground_r1_run22_out_main_route_ground.png` | 629,749 | `539b9e8f9d7d834e1197db9d6788e64ce66a5573d1c0499326182012879ad4e6` | the three stills side by side, 4104x765: main, route alone, route + ground |
| `proof/ground_r1/ground_r1_main_route_ground.mp4` | 4,046,080 | `d6a745e3114e692708476c3395dea653b38b7e71559f7cfa24fe201e6aa4474a` | matched move both ways, 1944x360, 194 frames, 24.25 s, no sound: left main, middle route alone, right route + ground |
| `proof/ground_r1/rg2_passage.mp4` | 4,070,104 | `e7f573b0f0cb4e3d850f1cd17630f0ebb35a0760a0c958546fbef541c2bd19e5` | route + ground, the passage by keys, 331 frames, 8 a second, no sound |
| `proof/ground_r1/rg2_camp_test.png` | 740,414 | `7fb320de14b99ebd63654bcdf007116e8bef3232c2498d0dfd1e95de52e7cc87` | `camp.test` on build 2 |
| `proof/ground_r1/rg2_exterior_camp.png` | 639,460 | `060505878bedfa97683f81663b8529afc1b8098d32cd8accd5f1ec2792a80f3a` | `exterior.camp` on build 2 |

The two native stills of the route alone and route + ground differ in 229,443 px (5.51 %), x 0–1751, y 877–1529.

## 9. Gates (on the tip's code, 04:37)

| Gate | Exit code |
|---|---|
| `npm run -s typecheck` | 0 |
| `npx vitest run src/world/camp src/scenes src/walk src/world/escape` (18 files, 159 tests) | 0 |
| `rm -rf dist && npm run build` (19.0 s, code `014ce474c26a`) | 0 |
| `npm run -s dist-check` | 0 |

## 10. What went worse, plainly

- The floor strip (the front unit's) is saturated orange with ripples; the new sand beside it is the camp's pale gold and smooth. They do not match: in the stills the strip reads as a laid band on pale ground. Not changed here: the strip is not mine.
- The apron has slow swells only, no fine wind ripples. The look guide names sand as a smooth plane as a giveaway.
- From the camp, the new sand shows as a thin pale strip with a stepped upper edge at the cliffs' foot.
- The rocks have no colliders. They stand outside the band the walker is held to, so this was not met in the passage; it is still a mismatch.
- The court's 457 rays remain, as on the route alone.
- In the moving comparison main's panel is behind rock for much of the way, so it shows little.
- Main's count here (eye behind rock at 15 of 24 stations on the middle line) is not reconciled with the route repair's 56 of 326 frames by keys: different tests. UNKNOWN which is nearer the walker's experience.
- Two native stills at once ran the machine out of memory for about five minutes; after that, one at a time.
- Heartbeat 2 wrongly said main's first native still was lost; it had been written (re-made, same 94,032 B). Heartbeat 1 said "under 250 words"; it was 288.
- A queued step I believed stopped ran at 04:26: it rebuilt `dist` (same code hash) and restarted the station job, which overwrote the log `g_rg2_all.log` (the readings in the JSON are whole) and made the second try of the passage fail ("no built site"). The first try had failed on a screenshot timeout while main's native still was rendering. The third try is the one reported. The failed tries' logs are kept under `out/work/ground_r1/lost/`.

## 11. Not reached

- The colour mismatch between strip and sand, and the stepped strip at the mouth.
- Fine ripples on the apron.
- Anything in the court.
- Collider mismatch and S02 weathering: kept independent, as told; not touched.
- A review of the result by anyone but me.
