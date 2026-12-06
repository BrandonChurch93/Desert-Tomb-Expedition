# final

Canyon ground, round 4: the orange band across the court. Dec 6, 2026, written 07:50 sandbox clock (MT). Over 250 words: the brief asks for bytes, hashes, provenance and exact filenames. Each claim is marked MEASURED, STATED or UNKNOWN.

Brief saved word for word at `out/work/ground_r4/brief-ground_r4-01.md` (git ignores it). Same tree, same branch, no second copy, no new clone. Inputs as verified before: S02 sha256 `f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d` (MEASURED again this round), `kit/04-LOOK.md` sha256 `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d` and S01 `a2afe43eee485e27ba572e1cffcd773c7aa07e7dfd11d9cb56ba593235b348c4` (both MEASURED again this round).

## 1. Short answer

- The band is not mine. MEASURED: the front unit's floor mesh `front_canyon_court_ground` (material `front_rippled_sand`) owns 63 % to 84 % of the ground's orange in the court, walking in and walking out (six views, film tier; 63 % to 83 % in the three views repeated in the rough tier, the tier ordinary play uses). It is that unit's bare floor showing between that unit's own pale drift.
- One local change was tried, colour only, on my court sand beside the slab. Status: staging in code.
- Does it help at walking distance? Walking in, toward the tomb: yes, a little. My orange smear beside the pale drift goes; 1.5 % to 1.9 % of the whole picture changes at runs 16 and 11. Walking out: no. The pictures at runs 10, 14 and 18 facing out are the same files byte for byte, and the band there is as it was.

## 2. Who owns the band (MEASURED, unaltered R3 candidate, build `72110c660bd0`)

Method: rays over a 136x77 net of the walking camera's 1360x765 picture, first mesh met; "orange" = red over 120 and green under 0.66 of red at that picture point; ground = first hit lower than 0.25 m over the floor. No mark on any picture.

| view | front unit's floor | my court sand | my apron | my fill |
|---|---|---|---|---|
| run 11 facing in | 62.7 % of the ground's orange | 20.8 % | - | - |
| run 16 facing in | 84.1 % | 5.7 % | - | - |
| run 25 facing in | 70.1 % | 0 | 14.8 % | 2.2 % |
| run 10 facing out | 78.2 % | - | 3.3 % | - |
| run 14 facing out | 82.6 % | - | 6.3 % | 0.8 % |
| run 18 facing out | 71.7 % | - | 20.6 % | 2.7 % |

- Rough tier, the tier the walked page uses (`?mode=live&tier=rough`): 63.3 % / 82.7 % / 71.7 % at run 11 in, 14 out, 18 out. The same owner. The live page itself has no ray record; its pictures (the passage, section 6) show the same patches.
- The floor's orange is 186, 84, 14; the pale patches on it are `front_sand_drifts_hero` (material `front_baked_matte`), about 196, 150, 73.
- Read from the drift mesh's own points: the drift covers the slab whole from z 0.2 to 7, and in zig-zag streaks from 7.5 to 18. Between the streaks the bare floor shows. That is the band.
- At S02's camera (`front.test`) the only ground orange was mine: 20 net points of court sand at the lower left.
- My apron on the canyon floor at the bend is the strip's colour on purpose (round 2) and was left alone.

## 3. The one change

Commit `b140d11a537793f1aa2abc13f84cdc2debb13e14` on `agent/camp-ground-court-r2`, files `src/world/camp/groundSurface.ts` and `groundSurface.test.ts` only. Switch `CAMP_GROUND_COURT_FOLLOWS_DRIFT` (off = round 3's court).

- The court's sand reads the front unit's drift mesh (`front_sand_drifts_hero`; read, never written) for where it stands over the slab's rim on each side. Where the rim is covered, my sand is pale from the rim on. Where the slab is bare it keeps the strip's colour, so the bare slab gets no straight outline.
- Colour only. MEASURED by test: every point, mapping and triangle of the court's ground is equal before and after. MEASURED by rays: first-surface counts are equal in every one of the stations and path views (0 views differ).
- Not touched: slab height, rock feet, colliders, route, the R3 fill, the apron, light, camera, walker, the front unit's files.

## 4. Builds (provenance)

- R3 candidate, unaltered: `out/work/ground_r3/dist_rf`, code `72110c660bd0`, of commit `747871ef821aae3509c7b61216fe34c8fc4feffb`.
- Trial: `out/work/ground_r4/dist_rg`, code `d5e2649b7792c74d1dd14e8d72171a94c4319543dd4f3dd91f6160234bc385d5`, made 07:07 from the tree before it was committed.
- Gate build: `out/work/ground_r4/dist_gate`, from the clean tree at `482655f3762ab41e4da981f6e10b30b022730257`, the same code hash; it differs from the trial build in `build-record.json` only (MEASURED, `diff -rq`).

## 5. R3 candidate against trial, whole pictures (MEASURED)

Twelve views, the same order in both probes, 1360x765, film tier, capture mode. "Differs" = any channel more than 2 of 255 apart. Orange share is every pixel of the whole picture. Files are under `proof/ground_r4/own/` on `agent/front-quality-r1-proof`.

| view | picture points that differ | my court sand's orange net points | front floor's | whole picture orange % | R3 candidate file, bytes, sha256 | trial file, bytes, sha256 |
|---|---|---|---|---|---|---|
| run11 in | 1.94 % | 72 -> 1 | 217 -> 217 | 16.30 -> 15.60 | `rf_own_run11_in.png` 951736, `49389c88588c9cd38dea58befe8b5f98b8b4498996b257ac48c52c27adf8035a` | `rg_own_run11_in.png` 951075, `2b6683b3e306da25d51770a77155141a33178bcb3e1f7920127c1abad821c722` |
| run16 in | 1.51 % | 84 -> 14 | 1242 -> 1242 | 38.62 -> 37.90 | `rf_own_run16_in.png` 843391, `bc2256f72294c4ab9e98d7e6f832930035f4c03a63c57b89b4104707106287a1` | `rg_own_run16_in.png` 843190, `eb6326c2e0ae0c01b5207f132a12a0579dfb52432204e19c0e8af7bbe3ff95e8` |
| run25 in | 0.05 % | 0 -> 0 | 2383 -> 2383 | 84.08 -> 84.07 | `rf_own_run25_in.png` 649039, `3a78c368de09dc007ec7ccf546080ab486790f334d2b2655761d727021942664` | `rg_own_run25_in.png` 648959, `be0afd3ef02ae2c19f095fb167103d6acbca4d6bd00f2596e7edd2f455d6c397` |
| run10 out | same file | 0 -> 0 | 1053 -> 1053 | 46.90 -> 46.90 | `rf_own_run10_out.png` 391228, `3380380c1b8923ff398dce17d533436a39615232d8aebe18702bab26e44a5715` | `rg_own_run10_out.png` 391228, `3380380c1b8923ff398dce17d533436a39615232d8aebe18702bab26e44a5715` |
| run14 out | same file | 0 -> 0 | 1459 -> 1459 | 46.71 -> 46.71 | `rf_own_run14_out.png` 381981, `d77924a0b146c871419e10596468d20adb21bfd295f3dcc22cee06c4a661c238` | `rg_own_run14_out.png` 381981, `d77924a0b146c871419e10596468d20adb21bfd295f3dcc22cee06c4a661c238` |
| run18 out | same file | 0 -> 0 | 2218 -> 2218 | 37.17 -> 37.17 | `rf_own_run18_out.png` 501052, `47458b455959cd2d2b706a9d28a46bd2ee64dd0a29c82d048636c2911128c1f2` | `rg_own_run18_out.png` 501052, `47458b455959cd2d2b706a9d28a46bd2ee64dd0a29c82d048636c2911128c1f2` |
| view front test | 1.69 % | 20 -> 0 | - | 7.84 -> 7.65 | `rf_own_view_front_test.png` 949845, `eebd66ebc6fc3afc7d5db3c151ca735eb82cef0ee0e7d72f43c04aa027476885` | `rg_own_view_front_test.png` 948610, `9d22bff249bb35c47318e7446ddc1a2eb5c28a43536dc957a04ba9f345e61f31` |
| run8 in | 0.13 % | 0 -> 0 | - | 7.13 -> 7.13 | `rf_own_run8_in.png` 869704, `54ae7caa165288fdd11922e30500d5a3bedbc9328b035f1782d615a7493e5e84` | `rg_own_run8_in.png` 869833, `59f9af5f9280ce90a4e3c3f81784e19b59ac09275982212bc9b313a9b083ca9f` |
| run20 in | 0.04 % | 0 -> 0 | 713 -> 713 | 40.25 -> 40.25 | `rf_own_run20_in.png` 558851, `4f356c4d1b178d28e016289225b87a1470d3f62ee5011183e21afc9e45a10713` | `rg_own_run20_in.png` 558706, `43bea8d4b76a809ff460496518cbe6951927ef86c8980868b2a3870929bd8c5a` |
| run4 out | 0.49 % | 68 -> 34 | 1171 -> 1171 | 28.29 -> 27.98 | `rf_own_run4_out.png` 641092, `e522d4e59eb0a77c4ad75a0f9ce0e45f993592b1c0d8febe7885242b987aad6b` | `rg_own_run4_out.png` 641448, `dfa0368cf58bd8b8d2cdb2b3dce2924b595b06d6c493dfcb2d555867a880ee28` |
| view camp test | same file | 0 -> 0 | - | 38.10 -> 38.10 | `rf_own_view_camp_test.png` 740609, `eb7c3f8df718190ac631d65b4149639f66ecf81c6108eb4e64a326635c30b27e` | `rg_own_view_camp_test.png` 740609, `eb7c3f8df718190ac631d65b4149639f66ecf81c6108eb4e64a326635c30b27e` |
| view exterior camp | same file | 0 -> 0 | - | 29.43 -> 29.43 | `rf_own_view_exterior_camp.png` 639493, `385297209d464d09c7722231016189ad5afdc6f2608455167dcc8a857b87ce2b` | `rg_own_view_exterior_camp.png` 639493, `385297209d464d09c7722231016189ad5afdc6f2608455167dcc8a857b87ce2b` |

- Of the points that differ, 74 % to 97 % lie on my court sand by the nearest net point; the rest lie beside it at the net's 10-pixel spacing (`records/where.txt`).
- Run 11 in, lower half of the picture: orange 8.84 % -> 7.46 %.
- After the trial, at run 11 in, 217 of the 276 orange ground points left are the front unit's floor.
- S02's camera: my 20 orange points go to 0. What the pair shows: pale sand on both sides of the pale drift in the trial; the dark red stripe along the drift's right foot is in both (it is the drift's own side).
- Bend and fill: run 25 in differs over 0.05 % (a far glimpse of the court sand); run 20 in 0.04 %.
- Camp controls `camp.test` and `exterior.camp`: the same files.

Side by side, unmarked (`proof/ground_r4/compare/`):

- `run11_in_r3candidate_then_trial.png`, 853309 bytes, `44c3b672a09e9b67db38990e1ba0e52aca1f5c5e552b9b2252b1dc8a94b2f4c1`
- `run16_in_r3candidate_then_trial.png`, 786321 bytes, `5abace86750e44e7ed008d471a7be47203425fcc7120e3a43999238959e3742d`
- `run8_in_r3candidate_then_trial.png`, 789365 bytes, `bb7753191fc2c8c2a3a320ba3a55a38f3ad0d95a0782a94316e12a29260158dd`
- `run4_out_r3candidate_then_trial.png`, 628735 bytes, `f476bad2b29531b346fe7c2998c9ca69600397c7a2efdd2613ae6160fc5fe693`
- `run14_out_r3candidate_then_trial.png`, 393507 bytes, `9a4ddf89c673305efa4a740a14827f47f9a5f121d9a4d29c9f0e8bcdfb909dff`
- `view_front_test_r3candidate_then_trial.png`, 855589 bytes, `ceec3b729950b358b0b69f54e0c50783f26d23c2e8d08e4b972c2276ec3e74a2`
- `passage_live_walk_in_z14_z10_z7_r3candidate_then_trial.png`, 2553240 bytes, `37d45af135c19404a2b37a400c1700ff8ac4cb418adca97ba90e475bf2f8e2f6` (live page, three moments walking in)
- `passage_live_walk_out_r3candidate_then_trial.png`, 1193847 bytes, `21d88ce1962645f7ec9e49c086783337572ed9209efb6f14b3a1b44c991073f0` (live page, three moments walking out)

## 6. Movement at walking speed, in and out

- `proof/ground_r4/film/ground_r4_passage_walk_r3candidate_trial.mp4`, 4642362 bytes, `ff0b0b775a21de4b3d0b0ad8f7df777c5ba173f686405584109ee84b49831e01`: the live page walked by keys, R3 candidate beside trial, 1926x540, 114 pictures, 22.8 s, no sound. Walking in from the bend (z 22) to z 7, then out from z 7 to the bend. Moments are paired by place (largest gap 0.17 m), because the two passages' ticks differ. 5 pictures a second: MEASURED spacing 0.26 m a picture at the walking speed of 1.3 m/s.
- `proof/ground_r4/film/ground_r4_path_r3candidate_trial.mp4`, 3958141 bytes, `07041aae5220b82ddc24715fcadfafe235f48ba8c76ee6aace8e181e4d4d274e`: the capture camera carried along the route's middle every 0.25 m, run 24 to 10 facing in, then 10 to 26 facing out, 1286x360, 122 pictures, 23.5 s, 5.2 a second.
- Passage by keys on the trial, alone, rough tier (MEASURED): 22 of 22 legs reached, 334 moments, eye inside a mesh 0, nearest first-drawn surface in the canyon 2.72 m. Legs reached within 0.33 m of the R3 candidate's places; ticks differ by -16 to +33.
- Coverage on the trial (MEASURED): rays that meet nothing / fall under the floor / start behind the cliffs' skin 0 / 0 / 0, over 8064 facing in, 8064 facing out, 960 at the wall feet, 13968 moving each way. Equal to the R3 candidate.

## 7. Gates

- `npm run -s typecheck`: exit 0. `npx vitest run src/world/camp src/scenes src/walk src/world/escape`: exit 0, 20 files, 177 tests (4 new). Both ran at 07:15 on the tree that was committed one minute later as `b140d11a`, the same files.
- `npm run build`: exit 0, code `d5e2649b7792`, clean tree `482655f3`. `npm run -s dist-check`: exit 0.
- Logs: `proof/ground_r4/records/gate_typecheck.log.txt`, `gate_vitest.log.txt`, `gate_build.log.txt`, `gate_dist_check.log.txt`.

## 8. Kept

- The unaltered R3 candidate (`dist_rf`) and round 3's rejected trials (`dist_rl`, `dist_rf05`, `out/work/ground_r2/dist_rs`) are where they were, untouched.
- This round made one trial and rejected none.
- A void comparison is kept under `proof/ground_r4/void/` (see section 9).

## 9. What went worse, plainly

- The band the brief names, the one read walking out, is not improved at all. I could not change its owner inside my files.
- About six minutes were lost: two render chains did not start (a script without its run bit), seen at 07:14.
- Pictures from probes with a different view order differ over nearly every point (run 8 in: mean colour 178, 130, 62 against 196, 152, 80, same build). Cause UNKNOWN. One comparison made that way was void and was rendered again in matched order. Pictures compare only within one view order.
- The court takes the drift's cover at the first draw in which the drift is in the scene; before that it has round 3's colours. UNKNOWN whether that shows as a change of colour while the live page loads.
- A patch of my sand beside the bare slab (left side, z about 8 to 10) stays the strip's colour, by the rule above. It still reads orange at run 16 in (14 net points).
- Check-in texts: the first said under 250 words and had 314 (corrected in a second commit); the second says under 250 and has 260; the third says 6 views differ and 6 are the same, the true count is 7 and 5.
- The trial build was made before its code was committed; the clean gate build gives the same code hash.

## 10. Not reached

- The band's owner. Two ways exist, neither mine to take: the front unit's owner changes its floor's colour or carries its drift across z 7.5 to 18; or the lead allows camp sand over the walked slab, which the round 3 tests forbid and I kept.
- No picture at the page's native 2720x1530 this round; no flicker measure; no count of the scene's meshes and triangles (the tests hold the court's geometry equal).
- How many court points changed colour in the page was not read from the page.
- The S02 picture itself was compared locally, side by side and unmarked, and is not pushed.
- Rows stay `stand-in`. Nothing promoted. No licence line. No sound, no film of the whole, no deployment, nothing on main.

## 11. Where everything is

- Code and reports: `agent/camp-ground-court-r2`; code `b140d11a`, check-ins `0b8c7382`, `482655f3`, `27d2a69c`.
- Evidence: `agent/front-quality-r1-proof` at `89fe912bba87e0f699576d1e8e9de3ddad5b777b`, `proof/ground_r4/`, 82 files and `MANIFEST.sha256.txt` (10066 bytes, sha256 `6ad630afa241b977181b8e04e1df5addbe76731884a356aacf2ae6170b6c0ef9`) listing each file's bytes and sha256. Records: `records/own_rf.md`, `own_rfrough.md`, `cmp_rf_rg.md`, `where.txt`, `drift_rf.txt`, `counts.md`, `walk.txt`, `passage_rg.txt`, `passage_pairs.txt`, the probes' records, logs and scripts.
