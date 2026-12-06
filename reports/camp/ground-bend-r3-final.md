# final

Ground round 3: the dark edge at the bend (brief 06:12 sandbox clock, limit 08:12). State: staging in code; stand-in. No row changed, nothing promoted, nothing merged, no reference changed, no sound, no paid call, no deployment, no full film. Over 250 words; the mail carries the short form. Every number is MEASURED unless marked STATED or UNKNOWN.

## 1. Refs

- Code: branch `agent/camp-ground-court-r2`, commit `747871ef821aae3509c7b61216fe34c8fc4feffb` (first form `3cfc4587e8446da2e88949e129d1796896fbc64d`). Three files, all in `src/world/camp/`: `groundBendFill.ts` (new), `groundBendFill.test.ts` (new, 5 tests), `loader.ts` (+15 −3: build, add, dispose). Round 2's `ground.ts`, `groundSurface.ts` and both their test files are not touched.
- Build of that commit: code hash `72110c660bd0`, tree clean.
- Proof: branch `agent/front-quality-r1-proof`, commit `6f99bcc98495772cd56b44ce2466d89c1c8b5095`, folder `proof/ground_r3/`, manifest `proof/ground_r3/MANIFEST.sha256.txt` (61 files).
- Controls used: S02 from keys (sha256 `f33dfd62…7481d`, as verified in round 2); round 2's pictures and builds (original = round 2's better surface, build `3d910262bb78`); both passage clips of round 2 (`proof/ground_r2/ground_r2_main_route_apron_court_surface.mp4`, `proof/ground_r2/rs_passage.mp4`). `kit/04-LOOK.md` (sha256 `5c907eba…c96d`) and `kit/sheets/camp.md` read whole; the court and floor lines of `kit/sheets/front.md` read.

## 2. Why the overlap prototype failed two tests

Applied the prototype's change again (`proof/ground_r2/records/trial_edge_lap.diff.txt`) and ran the tests: 2 failed, 7 held (`proof/ground_r3/records/trial_lap_vitest.log.txt`). Then took it out again.

- `lies under the court slab wherever the slab is`: the sand stood at −1.185 on the court slab's rim; the slab's top is −1.2. The test wants the sand 2 cm under the top wherever the slab is. So the prototype's sand lay 1.5 cm over the walked floor at its rim.
- `is the strip's colour beside the strip, wholly pale…` (its line on the bent slab's far end): the sand stood at −1.1973 there, 2.7 mm over that slab's top.

Both guard one invariant: none of my sand lies on a walked slab, rim included. It is a real one: the prototype hid 99 rays' worth of the front unit's floor at the stations (2186 to 2087) under sand that is not the floor. Both tests are kept, unchanged, and hold on this round's code. No expectation was changed.

## 3. Cause, and the change

Cause (from the height code): the apron's sand is 3 cm under the slab's top at the rim and climbs to 0.5 to 3.6 cm over it within 0.25 m. Along the court slab's end (z 22, at 1.5 to 3.5 m either side of the middle) that leaves a trough, and the top 3 cm of the slab's end face shows at its back: the dark edge.

Change: one small mesh, `camp_sand_terrain_bend_fill`. A level sheet of sand in the apron's own material (the same object, shared), in two pieces left and right of the bent slab. It starts on the end face's line 0.2 mm under the slab's top, 0.2 mm clear of the bent slab's side, and goes 3.5 cm down under the apron at its far edge (0.45 to 0.75 m out, uneven) and past the slab's corners. What shows of it ends where the apron rises over it, along the apron's own uneven line. It lies wholly outside both slabs and is never level with a walked surface nor over one (tested). It casts no shadow. One switch, `CAMP_GROUND_BEND_FILL`, off gives round 2's ground.

Not changed: no cliff point, collider, fog, light, camera, walker; no file outside `src/world/camp/`. The walk's solids are built from the layout (`buildLayoutColliders`), not from drawn meshes, and neither was touched.

## 4. The edge: original, rejected, best

Darkest on the end face against the slab's top 0.15 m behind it, 1360x765 looks, levels of brightness (positive = a dark line):

| | 3 m past the bend facing in, left | 7 m, left | 7 m, right |
|---|---|---|---|
| original | 24.1 | 25.1 | 2.7 |
| rejected (overlap prototype) | 3.9 | 0.5 | −3.6 |
| first fill (0.5 mm under, 2 mm clear) | −0.9 | −0.6 | −4.9 |
| best (0.2 mm, 0.2 mm) | −1.3 | −0.9 | −5.0 |

What the pictures show (said of the pictures only). Original: a thick dark straight stripe each side of the walked strip at the bend. Rejected: no stripe; round 1's rocks beside it sit lower in the sand. Best: no stripe; the rocks stand as on the original; ripples run across where the stripe was. The first fill, enlarged three times from the native still, kept a hairline and a small dark tick at the bent slab's corner; on the best neither shows at that enlargement.

Best against original, the same camera, pixel by pixel: at 3 m the pictures differ in 0.26 % of the pixels, all in one box at the left end face; at 7 m in 0.12 %, in two boxes at the two end faces. Nothing else in either picture changed.

## 5. Coverage before and after (rays / nothing / under / behind rock)

| build | stations facing in | stations facing out | wall feet | moving in | moving out |
|---|---|---|---|---|---|
| original | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |
| rejected | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |
| best | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |

First surface met, stations and feet together: front floor 2186 original, 2087 rejected, 2184 best; apron 871, 1026, 858; fill 0, 0, 15; drift 1456, camp sand 801, court sand 305 (312 rejected), far desert 1472, the same in all three.

All 252 views compared one by one, original against best: 32 differ, and only so: 47 rays now meet the fill first; 40 of them met the apron before, 7 met the front floor's mesh. No other mesh's count changed in any view. Those 7 are rays that met a slab's upright face under its top, which is the dark edge itself (STATED from the geometry: the fill is under the tops and outside both slabs, so a ray from an eye above cannot meet it on its way to a slab's top; the tests hold that).

## 6. The walk

Code: nothing the walk reads was changed (section 3). The drawn scene went from 264 meshes and 1,225,532 triangles to 265 and 1,226,492.

The passage by keys on the best build, run alone (`proof/ground_r3/records/probe_rf_full.json`, `walk.txt`, clip `proof/ground_r3/film/rf_passage.mp4`):

| | original (round 2) | best |
|---|---|---|
| legs reached | 22 of 22 | 22 of 22 |
| recorded moments | 329 | 333 |
| moments with the eye inside a solid | 0 | 0 |
| nearest drawn surface | 2.94 m | 2.56 m |
| walker's height at the 12 stops | −1.2 | −1.2 |
| console errors | 0 | 0 |

Same legs in the same order. The keys are pressed in real time, so ticks move from run to run: each leg is reached 25 ticks earlier to 31 later than on the original and up to 0.51 m from the original's place; the original against the prototype in round 2 moved by 1 to 25 ticks and 0.44 m. So the passage shows the route still goes, all 22 legs, with nothing nearer the eye than 2.56 m; it cannot show the walk is the same tick for tick. That it is unaltered rests on the code: no solid, layout or walker file changed.

The line while moving (640x360 moving pictures, 7.5 to 1.75 m past the bend facing in, left side, 24 pictures; `flicker.txt`): original 12.0 to 26.1 levels darker, rejected 0.6 to 2.3, best −1.1 to 2.3.

## 7. What does not improve

- The orange band in the front court. The look 11 m into the court facing in is the same file on original and best, byte for byte (sha256 `49389c88…8035a` both). Sand beside the slab on the left 195, 113, 36; the front unit's pale drift on the slab 195, 149, 72; floor at the bottom 185, 82, 13; bank on the right 157, 73, 25. The orange band between the pale drift and the banks is exactly as it was. It is made by the front unit's floor and drift, which are not mine to change, against my orange sand beside the slab.
- The strip's outline on the bent leg. The look at the bend facing out is the same file byte for byte (sha256 `fcee814b…2420a` both). On the strip against 0.5 m off its edge: 189, 90, 21 against 188, 89, 20 at 5.4 m; 191, 94, 23 against 190, 93, 23 at 7.2 m. The outline can still be made out where the ripples change direction at the strip's side; nothing of this round touches it.
- Neither was traded for another straight line: the fill's own visible end is the apron's uneven line (section 4, pictures).

## 8. Costs

- Scene: 264 to 265 meshes, 1,225,532 to 1,226,492 triangles (+960). One more draw call (STATED: one mesh in a shared material; not counted in the page). No new texture, no new material.
- Script size of the build: 16,229,649 to 16,231,038 bytes (+1,389).
- Build 21.6 s (as before). Frame time: UNKNOWN, not measured.
- Disk: 177 MB free at the start. 249 files of `public/` were byte for byte the files of kept `dist` copies and now share them by hard links (content unchanged, `git status` clean); 361 MB free now. No large build was made on short disk: each build takes 381 MB while it runs and gives it back.
- Renders: never more than two at once; the passage ran alone.

## 9. Gates (on `747871ef`, tree clean)

| gate | exit |
|---|---|
| `npm run -s typecheck` | 0 |
| `npx vitest run src/world/camp src/scenes src/walk src/world/escape` (20 files, 173 tests) | 0 |
| build | 0 |
| `npm run -s dist-check` | 0 |

Logs: `proof/ground_r3/records/`.

## 10. Pictures and film (unmarked; nothing drawn on any)

| path | bytes | sha256 | what it is |
|---|---|---|---|
| `proof/ground_r3/stills/rs_still_run25_in.png` | 1,874,149 | `169b3bdd16c5f74d0c21b804a45d469eff19f2b2c72ca432cad4444122e0a5a6` | original, native 2720x1530, 3 m past the bend facing in |
| `proof/ground_r3/stills/rl_still_run25_in.png` | 1,870,679 | `d5f2467518a7a826609617a5dfd19a603fe4b6f60eaf67e57ac4ff5c84017f91` | rejected (overlap prototype), the same camera |
| `proof/ground_r3/stills/rf_still_run25_in.png` | 1,865,803 | `2729af9606e624cc6d2bb1fe0c8605d23c1cee04975471a3a26956b3bca1ccaa` | best, the same camera |
| `proof/ground_r3/stills/rf05_still_run25_in.png` | 1,866,662 | `b97d458f4ba475f029f6502fd8005e6b78c038973d7d20c006796d68a6a11768` | first fill (0.5 mm), the same camera |
| `proof/ground_r3/compare/look_run25_in_original_rejected_best.png` | 768,125 | `b6053ae5d7f7983ec9a6c0cffa829b325a1065d4559b3cb1432d47821f92597e` | 3 m past the bend facing in: original, rejected, best side by side (1360x765 each) |
| `proof/ground_r3/compare/look_run29_in_original_rejected_best.png` | 601,776 | `782f675ed3de04aaeb77458d92eea1800c089b8b37f444f2d939929e88d6fa63` | 7 m past the bend facing in: original, rejected, best side by side |
| `proof/ground_r3/compare/native_cut_run25_in_original_rejected_best.png` | 937,260 | `c8b8f056ebd368cd74b399a4eb763813a8cc11cd2439e8564a990797b8cee746` | cut of the three native stills at the left end face, not enlarged: original, rejected, best, top to bottom |
| `proof/ground_r3/compare/native_cut_enlarged_3x_run25_in_original_rejected_best.png` | 888,088 | `50f2ab88628ec9b71216c736d3818811a7ae5a41e43b966b1b41865464c4accc` | the same place enlarged three times: original, rejected, best |
| `proof/ground_r3/compare/native_cut_enlarged_3x_run25_in_original_first_fill_best.png` | 892,077 | `bc3608ae680a97af5d6b7ce80936152c29b42c4954ec9bbb499b73baa8910d87` | the same place enlarged three times: original, first fill (hairline), best |
| `proof/ground_r3/compare/cut_enlarged_2x_run29_in_original_rejected_best.png` | 650,610 | `88467367b44cf0196916c178d4f90840ef1ede1058c01926e22b2d7327ab55f1` | 7 m look, both end faces, enlarged twice: original, rejected, best |
| `proof/ground_r3/compare/court_run11_in_original_best.png` | 832,025 | `9860fd8ef9bbccea36e4828a343d7157e576c2ae30e6f47dd465b98f2f092c82` | the court 11 m in, facing in: original, best (the same picture byte for byte) |
| `proof/ground_r3/compare/bend_run22_out_original_best.png` | 483,328 | `18fe56f391218c9bbf180418f1a857b07c8700a3c66dcc970ee9d0469651ea85` | at the bend facing out: original, best (the same picture byte for byte) |
| `proof/ground_r3/film/ground_r3_bend_original_rejected_best.mp4` | 3,332,708 | `25fbfb783af712be9452fcda121e803da97ce99756fbf18f9aed6e941287376b` | matched moving comparison, 1932x360, 78 pictures, 13 s, no sound: original, rejected, best; walking in through the bend (run 32 to 21), then out through it (run 18 to 26) |
| `proof/ground_r3/film/rf_passage.mp4` | 4,333,376 | `35a632e201c142cee714e53c6a04a5c2a410e589e8bb262117ce087f03863e96` | the passage by keys on the best, 960x540, 333 pictures, 41.6 s, no sound |

Also there: the looks one by one (`looks/`), records, logs, scripts as `.txt` (`records/`), the stopped renders' logs (`lost/`). The path's 194 small pictures are not pushed.

## 11. What went worse, plainly

- The first fill left a hairline and a tick at the bent slab's corner; I stopped its two renders (their logs are kept under `proof/ground_r3/lost/`) and made the second. About six minutes lost.
- At 7 m facing in, about 11 pixels at the foot of the right-hand rock show sand on the best where the original shows rock: the rock's foot goes under floor level in the trough there and the fill now covers that part. Nothing above floor level is covered.
- At eight times enlargement a faint change of ripple pattern can be made out where the fill meets the apron's piece beside the bent slab. I did not measure it.
- The passage by keys is steered in real time, so it cannot show an unchanged walk tick for tick (section 6 says what it does show). Its nearest drawn surface is 2.56 m against the original's 2.94 m; the walker stood up to 0.5 m from the original's places, and I did not look further into that figure.
- Stations and path ran together with a second render and took 535 s and 755 s (alone in round 2: 298 s and 526 s).
- The 0.2 mm step and gap are below a pixel at every station tried; whether they shimmer on another machine or at another size is UNKNOWN.

## 12. Not reached

- The orange band in the court and the strip's outline: measured, not improved (section 7). No material change was tried on them.
- The court's walls and banks: out of scope by the brief.
- No picture at S02's own camera was remade this round. STATED, not rendered: `front.test` stands at z 16.9 by the unit sheet and the fill is at z 22 to 22.75; the court look from z 11 is unchanged byte for byte.
- Frame time; other screen sizes; the path's 194 pictures are not on the proof branch (the film is).
