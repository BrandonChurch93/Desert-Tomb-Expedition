# final

Canyon ground round 5, written 09:15 MT; limit 09:54 MT. Well over 250 words (about 1650 with the tables), because the weak and failed results are kept in.
Each claim is marked MEASURED, STATED or UNKNOWN. Rows stay `stand-in`; nothing promoted; no licence line; no paid call, audio, deploy or reference change.

## what is returned

- The isolation asked for. MEASURED: on the outward walk the orange between the pale drifts is the front's own floor `front_canyon_court_ground`, 72–86 % of all ground-orange points in every outward view and 82 % from the fitted S02 camera. Camp sand owns 34 of 10472 points in one view (run 4 out) and none in the other outward views.
- A camp-only candidate (code `ee5a47c8`, build `57d1f4d48d94`). It is weak: it changes one picture of 16 by 0.64 % and does nothing for the orange between the drifts.
- Two controls, kept as controls only and not installed: a whole and a half pale sheet lying on the walked slab. They show the orange can be removed there (fitted camera 530 → 0 points), and they show an orange band where the sheet ends.

## builds, older main kept apart from the lead's baseline

| name | commit / build | rendered here |
|---|---|---|
| older main | `1f795b53`, build `787af9e4252e` | yes |
| lead's current baseline | `origin/main f83ab78e` | no, not built, not rendered (disk) |
| R3 | build `72110c660bd0` | coverage only |
| R4 | build `d5e2649b7792` | yes |
| candidate | `ee5a47c8`, build `57d1f4d48d94` | yes |
| control, whole sheet | build `0dc3c19c2173`, source not on the code branch | yes |
| control, half sheet | build `0c8b26970792`, source not on the code branch | yes |

MEASURED by `git diff`: 44 files differ between older main and `f83ab78e`; none under `src/world/camp`, `src/world/front`, `src/walk`, `world`, `config`; `src/core/engine.ts` and `src/scenes/blockout.ts` are among them. UNKNOWN: whether the lead's baseline draws the court as older main does.
Older main, MEASURED: from the fitted camera all 10472 rays first meet `camp_canyon_cliffs_hero`, so ownership cannot be read there; where it can, the front floor owns 90–95 % of the ground orange (run 4 out 919 of 1017, run 14 out 1151 of 1216).

## isolation, R4 build, 10472 rays a view (MEASURED)

| view | ground orange | front floor | share |
|---|---|---|---|
| run 4 out | 1368 | 1171 | 86 % |
| run 7 out | 1994 | 1708 | 86 % |
| run 10 out | 1348 | 1053 | 78 % |
| run 12 out | 1103 | 853 | 77 % |
| run 14 out | 1766 | 1459 | 83 % |
| run 16 out | 2700 | 2227 | 82 % |
| run 18 out | 3094 | 2218 | 72 % |
| fitted S02 | 645 | 530 | 82 % |

The rest is cliff foot, rocks and the passage apron past z 22. R4 floor between the drifts is about (204,106,23); the drift about (206,164,85).

## candidate (weak), camp sand only

`CAMP_GROUND_COURT_RIM_DEPTH = 1.0` in `src/world/camp/groundSurface.ts`: the court drift's rim is looked for up to 1 m inside the rim. Front surface and collision untouched. MEASURED against R4:
- 14 of 16 pictures byte for byte R4's, the fitted S02 picture and six of seven outward views among them. `run16_in`: other bytes, no point over 2/255. `run4_out`: 6698 points differ (0.64 %), camp-court orange 34 → 21.
- R3 coverage: 58 station views, 17088 rays, nothing at or under 0 in R3, R4 or candidate; no view differs.
- Keys, live, both directions: 22 of 22 legs in R4's order, 333 pictures, eye inside a mesh 0, nearest first surface 2.63 m.
- Orange share of the lower 45 % of the picture, walk out: R4 mean 0.563, candidate 0.560. Walk in 0.296 against 0.293. Run out 0.558 against 0.557.
- Eight moments of the walk out, seen: pale drifts end near z 16–17, orange floor from there on, orange between the drifts z 7–13. As in R4.

## controls only (a sheet on the walked slab; not selected, not installed)

MEASURED, front-floor orange points, R4 → whole sheet: run 4 out 1171 → 45; run 7 out 1708 → 94; run 10 out 1053 → 222; run 12 out 853 → 344; run 14 out 1459 → 935; run 16 out 2227 → 2125; fitted 530 → 0; run 16 in 1242 → 0; run 18 out byte for byte the same. Half sheet: run 4 out → 62, run 10 out → 395, fitted → 2.
Floor-to-drift colour distance, R4 / half / whole: run 4 out 94 / 22 / 18; run 7 out 85 / 12 / 22; run 10 out 76 / 14 / 28; fitted 91 / 19 / 18. The whole sheet is paler than the drift.
Keys, whole sheet: 22 of 22 legs, 331 pictures, eye inside 0, nearest 2.86 m. Walk out mean 0.483 (R4 0.563); walk in 0.143 (R4 0.296), so the inward control is not kept by this control.

## over time: flicker, orange band

- Fitted S02 camera held still, four draws: candidate four times `4528b8af…ce56` (R4's own bytes); whole control four times `27fe8c5a…1448`. MEASURED: nothing changes between draws.
- Orange band, control: seen in four pictures in a row on the run out (z 14–16) and in the eight moments: the pale sheet ends in a soft edge near z 16 and the floor is orange beyond it. MEASURED: run out steps over 0.05 of the picture, 7 (R4 5), largest 0.100, all at z 7.6–8.2, 14.3–15.5 and 20.2–20.8.
- Flicker, control: specks of one sand inside the other, share of the lower picture: R4 mean 0.000013 (102 pictures with any), candidate 0.000013 (105), whole control under 0.0000005 (11). No stripes seen in the pictures I opened. UNKNOWN between pictures: one picture is kept every 10 ticks, so a flicker shorter than that is not shown.

## kept fixed (MEASURED unless marked)

Route and collision: same legs, same order. Lights, fog, camera, walker: no file touched (the commit's diff is two files, both under `src/world/camp/`). R3 coverage: above. Inward control: candidate 0.293 against 0.296. No global ground tint. Fitted S02 camera from `world/layout.json`: p `[0.043, 0.45, 16.882]`, look at `[-0.136, 0.585, 6.885]`, 32.71°. S02 target sha256 `f33dfd62…7481d` = the tracked file; look guide = `kit/04-LOOK.md`.
Correction to R4: its picture named "S02 camera" used the page's still camera `[0, 0.95, 9.4]`, 44°, not the fitted one.

## gates

| gate | exit |
|---|---|
| typecheck | 0 |
| vitest, 96 files, 644 tests | 0 |
| build, at the gate | 1, `ENOSPC`, no disk space while copying `public/` |
| build of the same two files earlier (`57d1f4d48d94`) | 0 |
| dist-check at the gate | 2, no `dist` |
| dist-check on build `57d1f4d48d94` | 0 |

## evidence, `agent/front-quality-r1-proof` at `a93fc822`, under `proof/ground_r5/`

80 files; all bytes and sha256 in `MANIFEST.sha256.txt`. Stills are original and unmarked; sheets are stills set side by side, nothing drawn on them.

| path | bytes | sha256 |
|---|---|---|
| `films/ground_r5_passage_keys_candidate_uninterrupted.mp4` | 7921189 | `b74344cf115634d6086f350cf2f18679f0eac37da0c700d37e3ff16631e4c47a` |
| `films/ground_r5_passage_keys_court_r4_then_candidate.mp4` | 8915539 | `4a9b4ed759a0856162a7f0ed383d8a5494185111d08cf8ee0429930d4d1a6a1c` |
| `films/ground_r5_passage_keys_control_wholeveil_uninterrupted.mp4` | 4864554 | `839fb730ab423064fcbe143c6670ca87217bbfcdf2b1c280197371fa4797cdd5` |
| `films/ground_r5_passage_keys_court_r4_then_control_wholeveil.mp4` | 5537530 | `0b74fcb7b56eeef647619bac46f37caff2d020fada521d38dc4d684af73f472e` |
| `sheets/fit_S02_target_oldermain_r4_candidate.png` | 3233963 | `a31e9e5eb788065e05fadd0d9eb9584582567ee1ac5a5df87732485df9330ed0` |
| `sheets/fit_S02_r4_halfcontrol_wholecontrol.png` | 1007123 | `d92c19774c1f2385e56797b057063e5c77b738f067d28078c11e7e85d33e7eb5` |
| `sheets/run4_out_r4_then_candidate.png` | 630258 | `3074183d4e1c400fb122b7cd8488c0886cc7cb8aeb6157f14014c87316ab8784` |
| `sheets/passage_keys_candidate_walk_out_eight_moments.png` | 1727513 | `472c65ce142cdeee5dce01c9b2da8f6f39f89f101dfa99be504c1ddf8bd459ae` |
| `sheets/passage_keys_control_wholeveil_walk_out_eight_moments.png` | 1749987 | `1505c58db9b0cbfd2c65a4063bb4e62e6d03fb7c12c656bf2168bb7f369856e4` |
| `sheets/passage_keys_control_wholeveil_run_out_four_in_a_row_z14_16.png` | 799534 | `8ef26d3c65e863cdb31256c2f6dd8e234522aa23f45866dd244bee8927ced75b` |
| `stills/r4_d5e2649b_fit_S02.png` | 936422 | `4528b8afb01777788249e5fd6c14b5b57a7f92504c011d2b572cc0ea7f15ce56` |
| `stills/candidate_57d1f4d4_fit_S02.png` | 936422 | `4528b8afb01777788249e5fd6c14b5b57a7f92504c011d2b572cc0ea7f15ce56` |
| `stills/oldermain_1f795b53_fit_S02.png` | 958858 | `f73367e3acfb2213edc18d3d9ea3c1237281b9ab67e277988ca6d1ca9e2fba1a` |
| `stills/control_wholeveil_0dc3c19c_fit_S02.png` | 944446 | `27fe8c5a4952db8cbfc0f0f33de6f0fa1e5ef32b5ab316db3809be68b7851448` |
| `measures/cmp_r4_candidate.md` | 11337 | `4b3b84e2bbbe69cd99419372b92065e492aab8b442af6ca19ba44f1d8fed83b5` |
| `measures/cmp_oldermain_r4.md` | 13287 | `b66dc5d83dcfc7dc7ae2ae72aa0335d803e2749d1490c592c4bfd5cbe445d4f8` |
| `measures/specks_r4_candidate_control.txt` | 474 | `742e4c8e2a67af790815731125139c3f66cf35248e621222b0a4911936aa509e` |
| `measures/fit_S02_still_camera_four_draws_hashes.txt` | 1034 | `7f35e84917c1b1e93a450f3080f9ffebbc4ce041f406fbb4692161376222fecf` |
| `records/gate-vitest.txt` | 38311 | `fc727b8643a691010f9107986793bafe5539784ed86b12e8ca726c17fad5424f` |
| `records/gate-build-failed-no-disk-space.txt` | 2684 | `f2d25179612f54ae44fc743c7075723962c0e69c77a856c1a21f00ebbda5b7fe` |

Films: 6 pictures a second, one picture every 10 ticks at 60 Hz, so real time; rough tier, live keys. The control's veil source is under `records/control-veil-*.txt`, not on the code branch.

## not reached

- No build or render of the lead's baseline `f83ab78e`; about 200 MB of disk left.
- The orange between the drifts is not reduced by anything I am allowed to select: it lies on the front's slab.
- "Over time" from the fitted camera is repeated still draws only; the films are the passage camera, not the fitted one.
- I opened pictures from the films' sources, not the films themselves as played.
- No film-tier passage. No half-sheet passage by keys. No stronger camp-only variant, since camp sand owns at most 34 of 10472 points.
- The gate build did not complete on this disk.

## what went worse, plainly

- The candidate is weak: one view of 16, 0.64 %.
- My first approach, a sheet on the slab, was ruled out as a candidate by the clarification; it stays a control.
- About 12 minutes of probes were repeated: the fitted view was first drawn in the wrong view's light. Those pictures are kept and named poor.
- The disk filled once and a build beside two renders stalled the machine, about 3 minutes each. The gate build then failed for disk space.
- R4 named a picture "S02 camera" that was not the fitted camera.
- The speck measure ran while the two last renders were ending; it is not a render, but the machine was not quiet.
- I deleted my own just-written run script by a careless glob and rewrote it; no kept material lost. Check-in 2 first carried a wrong word count, fixed before commit.
