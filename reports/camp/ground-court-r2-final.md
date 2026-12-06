# final

Ground round 2: the entrance court's floor and the sand beside the walking strip (brief 04:40 sandbox clock, limit 06:40). State: stand-in; staging in code. No row changed, nothing promoted, nothing merged, no sound, no paid call, no deployment, no full render. Over 250 words; the mail carries the short form.

| Branch | Commit | Holds |
|---|---|---|
| `agent/camp-ground-court-r2` (from the apron's tip `477a8cea`; main not merged, not written) | code `7bd6d033791e5ca21984351c99bdb4fb40450aa3`; heartbeats `d9d809fd`, `d79203b2`, `4820c06d`, `7f64d44e`, `5decc79d`, `e92c6095`; this report after | `src/world/camp/groundSurface.ts` 19,601 B and `groundSurface.test.ts` 7,368 B (new); `ground.ts` 10,713 B (one function split in two, same heights); `loader.ts` 7,356 B |
| `agent/front-quality-r1-proof` | `41d3d4599fd5635b412c40cf49bd03be8a4d54c6` | pictures in `proof/ground_r2/`, records and scripts (as `.txt`) in `proof/ground_r2/records/` and `records/ground_r2/`; `proof/ground_r2/MANIFEST.sha256.txt` lists every file of the round: sha256, bytes, path |

Builds compared (code hash of each build; one render process at a time throughout):

| Name | Code | What is on |
|---|---|---|
| unchanged main | `787af9e4252e` | nothing of mine |
| route alone | `051b74f3035f` | the route repair |
| prior apron | `014ce474c26a` (round 1's own records) and `b685efe6e5cd` (this branch built with both new switches off, for the pictures round 1 did not take) | route + round 1's apron |
| court alone | `79bdaef8ea3f` | prior apron + A |
| better surface | `3d910262bb78` (the committed code) | prior apron's rocks + A + B |
| rejected control | `f565b16f6739` | A + B with the feather switched off: colours change at one even line |
| failed trials | `eb2ea86c7bdb`, `a1a6221f89e2`, `8331d62a3685` | B's earlier tries, pictures kept |
| edge-lap trial | `bd500d51601e` | better surface + sand lapped over the slabs' rim; not committed; the change is `proof/ground_r2/records/trial_edge_lap.diff.txt` |

## 1. Inputs (MEASURED)

S02 attachment sha256 `f33dfd62b5033e336ac2eaaed3f2a052fa70517083a6699ac6962a30ae97481d`, the same as `S02.sha256` in `config/showcase.json`; look guide `5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d`, the same as `kit/04-LOOK.md`. The chat copies did not fail.

## 2. What was made (STATED from the code; three switches in `groundSurface.ts`; round 1's `CAMP_GROUND_APRON` still gates all)

- A, `CAMP_GROUND_COURT`: mesh `camp_sand_terrain_court`, a net 0.5 m apart over x ±18, z −15..13; squares under the court slab or more than 14 m off it are left out. 3 cm under the slab's top at its edge, near level for 2 m, rising to a crest at y 0.85 by 8 m off the slab (eye 0.45), falling to −3.0 by 14 m; between z 11 and 13 it sinks to −1.7, where the cliffs stand. Alone it wears the camp's baked matte sand.
- B, `CAMP_GROUND_SURFACE`: mesh `camp_sand_terrain_apron` replaces round 1's sand (round 1's 11 rocks stay). Net 0.25 m apart, x −9..13, z 20.5..39.5, to 15.6 m past the bend, in two pieces by nearer slab; each piece continues that slab's own texture mapping off its edge, so ripples keep the strip's world scale and direction. Its material takes the strip's colour, picture, bump and roughness maps from the front unit's floor when first drawn (read only; nothing of the front unit is written). Colour per point: the strip's own beside the strip, toward the cliff foot's tone from 0.7 to 2.8 m off the slabs, the camp sand's pale tone over the last metres, each with an uneven edge. Height: round 1's bank; over the last 1.7 m before the camp sand's edge it meets that edge's own height, lies 2.5 cm over the camp sand while it has colour to lose and 10.5 cm under once wholly pale. With B on, A wears the same material and the court slab's mapping.
- `CAMP_GROUND_SURFACE_FEATHER` off is the rejected control.
- Not changed: motion, walker, colliders, cameras, sun and lights, camp assets, posing, cliff points, fog, sky. The ground is drawn geometry; no mask of fog, sky or darkness.

## 3. Ray definitions (as the probe has them)

Eye on the route's middle at y 0.45, pitch −0.1, vertical field 43°. "Nothing" = a ray pointing down (dy < −0.02) meets no mesh: a floor-level miss. "Under" = its first surface is lower than 0.4 m under the floor (floor −1.2). "Horizon" = its first surface is `exterior_desert_horizon`. "Behind rock" = it first meets the back of the cliffs' skin, so the eye is inside rock. Stations: every metre of runs 10 to 33, facing in and out, 24x14 rays (336) a view; wall feet: 10 views, 12x8; moving: every 0.25 m from run 34 to run 10 and back, 194 views, 16x9 (144); native still and named views 48x27 (1,296).

## 4. Coverage, isolated (MEASURED)

Rays / nothing / under / behind rock:

| build | stations facing in | stations facing out | wall feet | moving in | moving out |
|---|---|---|---|---|---|
| unchanged main | 8064 / 31 / 10 / 4045 | 8064 / 0 / 0 / 4152 | 960 / 14 / 12 / 459 | pictures only | pictures only |
| route alone | 8064 / 140 / 123 / 0 | 8064 / 226 / 18 / 0 | 960 / 31 / 28 / 0 | pictures only | pictures only |
| prior apron | 8064 / 140 / 34 / 0 | 8064 / 0 / 0 / 0 | 960 / 23 / 0 / 0 | 13968 / 210 / 50 / 0 | 13968 / 0 / 0 / 0 |
| court alone | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |
| better surface | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |
| edge-lap trial (not committed) | 8064 / 0 / 0 / 0 | 8064 / 0 / 0 / 0 | 960 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 | 13968 / 0 / 0 / 0 |

Main's low counts are no good news: at 15 of 24 stations its eye is behind rock.

So the court ground alone, on top of route plus apron, covers every remaining ray: round 1 left 457 (373 nothing, 84 under), all crossing floor level in the court at |x| 3.6 to 15.7, z −16 to 12; court alone leaves 0, and B changes none of that. z 11 facing in: 18 nothing and 5 under on main, route alone and prior apron; 0 and 0 on court alone and on the better surface. All fourteen reported stations (z 11, 18, 20, bend, bent leg 2 m and 5 m, mouth; in and out) read 0 / 0 / 0 on both; the table per station is in `proof/ground_r2/records/counts.md`.

Prior ground coverage: which ground a ray meets first (stations both ways and feet together, 17,088 rays):

| build | front floor slabs | front drift | camp sand | apron | court ground | far desert (horizon) |
|---|---|---|---|---|---|---|
| unchanged main | 423 | 501 | 541 | 0 | 0 | 458 |
| route alone | 2217 | 1456 | 1079 | 0 | 0 | 1613 |
| prior apron | 2186 | 1456 | 1077 | 594 | 0 | 1613 |
| court alone | 2186 | 1456 | 1077 | 594 | 305 | 1472 |
| better surface | 2186 | 1456 | 801 | 871 | 305 | 1472 |

Floor-level misses and horizon, the two together (horizon / court ground first):

| build | stations facing in | stations facing out | wall feet | moving in | moving out |
|---|---|---|---|---|---|
| prior apron | 638 / 0 | 975 / 0 | 0 / 0 | 1047 / 0 | 1889 / 0 |
| court alone | 497 / 281 | 975 / 0 | 0 / 24 | 732 / 525 | 1889 / 0 |
| better surface | 497 / 281 | 975 / 0 | 0 / 24 | 732 / 525 | 1889 / 0 |

Read with the table above: at the stations facing in the court ground takes the 140 rays that met nothing and 141 that met the far desert (34 of those under the floor); moving in, the 210 that met nothing and 315 of the far desert (50 under). Facing out nothing changes. The 107 and 265 far-desert rays that were not under the floor are now stopped by the bank's crest: that is the cost named in section 11.

Remaining rays on court alone and on the better surface: none (`proof/ground_r2/records/remaining_rays_court_alone.txt` and `…better_surface.txt` hold the heading only).

## 5. The surface beside the strip (MEASURED in the native stills, 2720x1530, by code; nothing drawn on a picture)

Colour, mean of a small window at a ground place, at the bend facing out (R, G, B):

| place | prior apron | better surface |
|---|---|---|
| on the strip, 5.4 m past the bend | 188, 90, 21 | 188, 90, 21 |
| 0.5 m off the strip's left edge, same distance | 196, 148, 72 | 191, 93, 22 |
| on the strip, 7.2 m | 190, 93, 23 | 190, 93, 23 |
| 0.5 m off its left edge | 200, 155, 78 | 192, 95, 24 |
| on the strip's right half, 6.5 m | 191, 101, 31 | 191, 101, 31 |
| 0.45 m off its right edge | 195, 151, 78 | 188, 98, 31 |
| middle, 8.6 m (0.2 m past the strip's end) | 195, 146, 72 | 182, 88, 24 |
| middle, 9.5 m | 198, 154, 78 | 196, 116, 42 |
| middle, 10.5 m | 198, 155, 79 | 200, 144, 69 |
| middle, 12 m (camp sand) | 201, 159, 83 | 204, 158, 83 |

So beside the strip the sand is within 3 levels of the strip's colour where the prior apron was 60 levels paler in green; past the strip's end the colour turns to the camp sand's over about 3.4 m (8.6 to 12 m), where the prior apron changed at the strip's end in one step.

Ripples, same still: brightness spread in a 96x48 window is 4.4 to 5.3 on the strip, 1.5 to 2.2 on the prior apron beside it (smooth), 4.9 to 5.6 on the better surface. Strongest stripes (Fourier transform of the window): strip every 9.4 px at 5.4 m, sand beside it every 11.2 px, crests 10° apart; at 7.2 m strip 5.3 px, beside it 7.4 px, 14° apart; right side at 6.5 m strip 6.7 px, beside it 5.3 px, 9° apart. The prior apron has no stripes there. That the ripples keep the strip's world scale and direction exactly is STATED from the mapping (each piece continues its slab's mapping); the picture agrees to within those figures, the bank's slope accounting for some of the difference (UNKNOWN how much).

Edge and camp mouth: `camp.test` and `exterior.camp` against round 1's stills differ only in one box at the canyon mouth (1,806 pixels, 0.17 %, x 551 to 786, y 284 to 299; and 682 pixels, 0.07 %); every other pixel is the same, so the camp is unchanged there. The enlarged pair of that box shows, on the prior apron, pale teeth in a zigzag along the mouth with the orange strip behind; on the better surface, a soft orange band that fades into the camp sand along the rock foot, no teeth, no step.

What the stills show (said of the pictures only): at the bend facing out the floor is orange rippled sand from rock foot to rock foot; the strip's outline can still be made out as a slightly different tone; toward the camp the orange fades to pale along an uneven soft edge with a faint darker band in it. At 5 m past the bend facing out the same, the fade spread over more of the picture; a faint pale upright streak stands in the middle distance (it is on the prior apron's picture at that place too, so not of this round; its cause was not looked into). Walking in on the bent leg: a thin dark line on either side at z 22 (section 11).

## 6. Full walk and inside-rock tests (MEASURED)

- Passage by keys on the better surface (the route repair's own legs and keys: run in, walk in, court, walk out, run out to the camp; `dist` is the build of commit `7bd6d033`): 22 of 22 legs reached, 329 frames, eye inside a mesh in 0 frames, first drawn surface nearer than 0.6 m in 0 frames, nearest in the canyon 2.94 m (prior apron 2.86 m, route alone 2.69 m), no console message, 541.0 s. Motion is the walker's own; nothing of it was changed.
- Behind rock, rays: 0 at every station, foot view, moving frame, native still and front view on court alone and on the better surface (main: 4,045 + 4,152 + 459).
- `camp.test` reads 3 rays behind rock of 1,296 on the better surface, on the rejected control and on the prior apron rebuilt alike: not of this round (the view's own camera, not on the route).
- Moving both ways with rays, every 0.25 m: section 4.

## 7. S02 beside the page (MEASURED where a number stands; the rest is what the pictures show)

Sheet `proof/ground_r2/compare/S02_main_route__apron_court_surface_front_test.png`, six pictures unmarked: S02, then the fixed view `front.test` on main, route alone, prior apron, court alone, better surface.

- Main, route alone and prior apron are the same picture to the pixel at this view. Each shows the flat sky colour under the floor line left and right of the front's drift: 82 rays nothing and 13 under, of 1,296.
- Court alone: 0 and 0. A brown band on the left and a rust-red bank on the right (the camp's baked picture at that place): covered, but the colour is wrong. It isolates coverage only.
- Better surface: 0 and 0. Pale rippled sand banks left and right. 10.5 % of the picture's pixels differ from the prior apron's, all in rows 394 to 721 of 765.
- Against S02: S02 has dark canyon walls on both sides of the carved front, sand of one warm colour with ripples running to the walls, loose rocks, low raking light. The page at this view has no walls beside the front on any build (the front unit's court walls are not drawn; not mine), pale sky and far desert over the banks, and flat light. What this round brings toward S02 here is only that sand, not sky, lies at the foot left and right. It does not make the court read as S02's.
- At z 11 facing in (native): prior apron 61 nothing, 20 under of 1,296; court alone and better surface 0 and 0.

## 8. Rejected control, failed trials, edge-lap trial

- Rejected control (feather off; MEASURED in its look at the bend facing out): beside the strip the colour is as the better surface's (191, 93, 22); along the middle it is 183, 88, 24 at 8.6 m and the camp sand's 198, 155, 79 by 10.5 m, the window at 9.5 m straddling one line (spread 25 levels in green against 8 on the better surface). The pictures show the orange ending at one even line across the mouth with a thin light lip. Rejected for that. Its stations were not run.
- Failed trials: s1, a raised pale band with an upright face across the mouth; s2, band gone, edge short; s3, longer uneven edge but canyon mottling from the noise, fixed in the committed code. 16 looks under `proof/ground_r2/trials/`.
- Edge-lap trial (not committed): the sand lies 1.5 cm over the slabs' rim and goes under their top 0.1 m further in. MEASURED in the looks at 3 and 7 m past the bend facing in: the darkest pixels on the court slab's end face are 24 and 25 levels darker than the slab's top behind them on the better surface, 4 and 0.5 on the trial; the pictures show no line on the trial. Rays on the trial: stations in and out, feet, moving in and out all 0 nothing / 0 under / 0 behind rock. First surface (stations and feet): front floor slabs 2087 (99 fewer than 2186: the sand laps over the rim), apron 1026, court ground 312, far desert 1472; horizon / court first moving in 732 / 535. Passage by keys on the trial (exit 0): 22 of 22 legs, 328 frames, eye inside a mesh in 0, nearer than 0.6 m in 0, nearest in the canyon 2.86 m, no console message, 563.5 s. For that passage `dist` held the trial's build; it was put back afterwards and is the same file for file as the committed code's build (`3d910262bb78`, commit `7bd6d033`, tree clean). The trial has no gates run and no film.

## 9. Pictures and films (all unmarked; nothing is drawn on any)

| Path on the proof branch | Bytes | sha256 | Shows |
|---|---|---|---|
| `proof/ground_r2/ground_r2_main_route_apron_court_surface.mp4` | 4,688,093 | `ac434b404fc32a6895a78c45e564dba8ca3c6066987bff23dbcffbb8b44b0af3` | matched move both ways, five panels in a row, unmarked, no sound, 2584x288, 194 frames, 24.25 s: main, route alone, prior apron, court alone, better surface |
| `proof/ground_r2/rs_passage.mp4` | 4,287,953 | `04b1ddf8eb4cf7cbba6a61a24b7dfd49c751cd9648efbbf33f3975b592f5c526` | better surface, the passage by keys, 329 frames, 8 a second, 41.1 s, no sound |
| `proof/ground_r2/compare/S02_main_route__apron_court_surface_front_test.png` | 860,118 | `054a0e374cd44e5390acc7ba3969ae2615b14cfa123e2b5aabaf5b657269e687` | S02, then `front.test` on main, route alone, prior apron, court alone, better surface |
| `proof/ground_r2/compare/run22_out_prior_apron_then_better_surface.png` | 343,527 | `89b242c327f2caeae016595bf5b63638c337c8f06ee034436f65378071f02c9b` | at the bend facing out: prior apron, better surface |
| `proof/ground_r2/compare/run27_out_prior_apron_then_better_surface.png` | 430,230 | `f409385156fc491eef2babde350159884bc5179f727bc6c4dec493b68460e5c2` | 5 m past the bend facing out: prior apron, better surface |
| `proof/ground_r2/compare/run11_in_court_alone_then_better_surface.png` | 542,051 | `5dc4a24dbb4fa35abcbfa100903c4e2af0b2a4fd8e1487122e4ff73c3f19cc31` | z 11 facing in: court alone, better surface |
| `proof/ground_r2/compare/camp_mouth_from_camp_test_enlarged_prior_apron_over_better_surface.png` | 265,332 | `ea05b1b75b6b4c6a3a472c696b9c9337a35baef55edf5a7295124d152360991a` | the canyon mouth cut out of `camp.test` and enlarged four times: prior apron above, better surface below |
| `proof/ground_r2/compare/camp_test_and_exterior_camp_prior_apron_then_better_surface.png` | 792,984 | `6dec821c656373f358e7df055b66798aae1d4dd2c2f18c8952b332b13eed4ec2` | `camp.test` and `exterior.camp`: prior apron, better surface |
| `proof/ground_r2/compare/rejected_control_then_better_surface_run22_out_run27_out.png` | 1,003,397 | `b5a47019a289a88733698d5537575039f54b91c1a34d9719a5be55106b63a3ca` | rejected control beside the better surface, at the bend and 5 m past it, facing out |
| `proof/ground_r2/compare/edge_lap_better_surface_then_trial_run25_in_run29_in.png` | 729,069 | `8753d0d04ba394109a3cdfca7b089db73c9b92cfa84a5337a11e9b32fe2f3488` | better surface beside the edge-lap trial, 3 m and 7 m past the bend facing in |
| `proof/ground_r2/compare/edge_lap_better_surface_then_trial_run22_out_run11_in.png` | 1,511,568 | `1300bb45607e6135afee82b14dc6e39c75dcaa159a04a9c4f524e71479fddec1` | the same pair at the bend facing out and at z 11 facing in |
| `proof/ground_r2/compare/better_surface_walking_in_16_frames_mouth_to_z10.png` | 1,750,371 | `138616e775b0d44bedafa04cf67d9679ae126a8b7a4b71b16a19c31a4607381d` | better surface, sixteen frames walking in from the mouth to z 10 |
| `proof/ground_r2/compare/moving_in_main_route_apron_better_runs33_29_25.png` | 521,353 | `88dac124ea2a726b5622d1b0aaefbc4db58047e19e4553bf2bb59a2083f03702` | moving in at three places: main, route alone, prior apron, better surface |
| `proof/ground_r2/compare/moving_out_route_apron_better_runs11_18_23_31.png` | 487,315 | `144c7b9acbd829daaa79899a2dcd12f7d521c8e26f9b14b743ff04052aff050c` | moving out at four places: route alone, prior apron, better surface |
| `proof/ground_r2/stills/rs_still_run22_out.png` | 1,669,540 | `8593d716d72dd67dc36d6ac79378a51cf3a1ff4bb3adebe895b5b382a8e09bf4` | better surface, native 2720x1530, at the bend facing out |
| `proof/ground_r2/stills/rs_still_run11_in.png` | 2,979,267 | `caf105eb6596cd1b8e5830daae5bad86fd23c503243e7e1104670b23659d6b77` | better surface, native, z 11 facing in |
| `proof/ground_r2/stills/rs_still_run27_out.png` | 2,189,358 | `9d8d8575a3be44720174ee718d839712cd0390d91119e480f229603779453406` | better surface, native, 5 m past the bend facing out |
| `proof/ground_r2/stills/rc_still_run11_in.png` | 2,557,137 | `83557462c00ec554b8fdfa5de4ce0e175988e6934394cc066c601b8c52181691` | court alone, native, z 11 facing in |
| `proof/ground_r2/stills/rp_still_run11_in.png` | 2,716,265 | `e777167fccbc8a52b5aa5280b30ae06df0308c884c6864b83dcce1755e400050` | prior apron rebuilt, native, z 11 facing in |
| `proof/ground_r2/stills/rp_still_run27_out.png` | 1,318,715 | `39c191ec10ba65d45866018181c414d740da1f9b02b0351f386ce91c941ee295` | prior apron rebuilt, native, 5 m past the bend facing out |
| `proof/ground_r2/stills/rx_still_run27_out.png` | 1,657,546 | `834c30d2e116089e720d49de43bbc90561a18287450ea743ef4d3f7fe814a69b` | rejected control, native, 5 m past the bend facing out |

104 files of this round are on the proof branch in all.
The manifest `proof/ground_r2/MANIFEST.sha256.txt` gives sha256, bytes and path of each; the stills, views, looks, trials and records not named above are in it.

## 10. Gates (on the committed code `7bd6d033`; the commits since hold reports only)

| Gate | Result |
|---|---|
| `npm run -s typecheck` | exit 0 |
| `npx vitest run src/world/camp src/scenes src/walk src/world/escape` | exit 0; 19 files, 168 tests (round 1: 18 files, 159 tests; 9 new) |
| `npm run build` | exit 0 at 04:58, code `3d910262bb78`, build record: commit `7bd6d033`, working tree clean. Not built a second time at the end: under 300 MB free (268 MB read at 05:58) and a build needs about 400 |
| `npm run -s dist-check` on that `dist` | exit 0 |

No merge into main, no deployment, no purchase, no sound, no full render. One render process at a time throughout.

## 11. What went worse, plainly

- A thin dark line remains on the committed build at z 22, x 1.5 to 3.5 on both sides of the strip: the court slab's end face, 3 cm high, standing over my sand. Measured from the frames, seen walking in on the bent leg. An uncommitted trial takes it away (section 8).
- The court ground is a sand rim, not rock. S02 frames the carved front with dark canyon walls; the page shows pale rippled banks there and open sky over them. The crest (0.85) hides low far dunes behind it.
- In the court the sand next to the slab is the strip's orange and the front unit's own drift on the slab is pale, so an orange band shows between drift and bank. The front unit's drift, its orange upright face on the right and the slab were not touched (not mine).
- The strip's outline can still be made out: beside it the sand banks up, so it is lit a little differently; and the two slabs' mappings meet at a seam at the bend.
- The pale tone at the mouth is one constant colour, not the camp sand's baked picture; where the surface ends on the camp sand the ripples stop along a wavy line that can be seen at the mouth looking out.
- The rocks are still round 1's: camp cliff material, no colliders.
- That the ripples match the strip is a claim of the mapping (STATED); in the picture I measured only the stripes' period and direction in small windows, which agree within 10 to 15 degrees and a factor 1.0 to 1.4.
- Trial 1 failed (a raised pale band with an upright face across the mouth); trials 2 and 3 followed. Their pictures are kept.
- A build failed for want of disk at 05:11 (360 MB free): no render was harmed, the broken copy was removed, its log kept. I cleared the npm download cache (142 MB) to go on. Nothing kept was deleted.
- Heartbeat 1's heading says 05:00; it was written at 04:45.
- The named views in this round are taken by my probe, not by `npm run still`. Checked at two views: the prior apron rebuilt gives `camp.test` and `exterior.camp` the same to the pixel as round 1's `npm run still` pictures. `front.test` was not checked that way.
- The prior apron's extra pictures come from a rebuild of this branch with both switches off, not from round 1's own build. The same check covers it at those two views.
- The rejected control's stations were not run (stopped by me to make room); it is rejected on its pictures.
- The edge-lap trial fails two of my own tests as written (they assert the sand lies under the slab) and is not committed. For its passage by keys `dist` was swapped to the trial's build from 06:01 to 06:10, then put back (checked file for file).
- A faint pale upright streak shows at about 5 m past the bend. It is on the prior apron's picture too, so it is not of this round; I did not find its cause.
- Heartbeat 6 says the manifest holds 88 files; it held 89.
- Free disk fell to 268 MB (read 05:58): no further build was possible, and the single frames were not pushed.

## 12. Not reached

- The edge lap is not in the committed code: it has looks and rays, no gates, and two of my tests must be rewritten for it. It has one passage by keys (section 8).
- Rays on the rejected control.
- The moving and passage frames one by one on the proof branch (1,239 pictures, about 260 MB, the trial's among them): two films made from them are pushed, the frames stay on the machine; the disk has 177 MB free (read 06:10).
- A film of the trial's moving path and of its passage: not made.
- A second build at the end (same reason).
- The seam where the two slabs' mappings meet at the bend, and the bank's tone against the front unit's drift in the court: neither measured.
- The wavy line where the surface ends on the camp sand: still there.
- Rocks of the strip's material, colliders for the rocks, court walls as in S02: not attempted (the last is the front unit's).
- No row changed; nothing promoted; rows stay `stand-in`.
