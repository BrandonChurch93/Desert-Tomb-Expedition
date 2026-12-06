Gallery light, round 34A, final 1/6 (in work). Row stays stand-in.

Heads. Recipe branch agent/gallery-lighting-r34a f27e357ffd417d39d68eb0241a6844ed05d78254 = recipe 57078fe4 + main 1a764b99 (the mirror guard 9f276bbe is in its history and reverted, part 2). Flood branch agent/gallery-light-floodnormal-r34a 3399e409 = main 1a764b99 + flood fallback alone. No floor branch joined. Camera da291807, unchanged.

33A pictures kept, STATED from the earlier mail: branch agent/gallery-light-proofs-r33a, commit c3ea3c0c7043053231861902338d2e9ddf6bcb22, folder proof/gallery-light/round33a/, SHA256SUMS.txt inside. Nothing remade.

Recipe (57078fe4), files: src/world/gallery/polish.ts, polish.test.ts, architecture/loader.ts (+126, -2). One neighbour-fire term on the pillar shafts. No scene light added, no exposure change, no floor map, camera or kings file touched.

LOOK, MEASURED, same camera, same six fires, 1360x765, main a4281dcf before > recipe after:
- gap between first and second fires, left 56.2 > 60.0 (LOOK 59.6); right 52.4 > 55.7
- second to third, left 40.6 > 46.1; right 52.0 > 55.3
- mid-room gaps box 38.4 > 46.1; gold patches 70.9 > 71.8
- far end 1.8/2.0 > 1.9/2.0
- front paving 53.7 = 53.7
- centre haze 40.3 > 40.5
- capital flares left/right 43.0/40.5 > 43.0/40.6
- whole frame 30.2 > 30.9

Hands: UNKNOWN as a separate number; the bottom band holds them and the paving reading is equal.

2720 before, after and unmarked pair are on the proof ref (part 4).

No paid call. No blocked-turn notice. Nothing published.

----

Gallery light, round 34A, final 2/6 (in work).

Corner mark, MEASURED: a thin straight line at both top corners sits on the same pixels in the matched before and after, so it is not my light change. It follows geometry: constant height y 2.00-2.02 m on the side walls x -4.4 and +4.4, z -79.2 to -80.4. Cause UNKNOWN. Told /root/gallery_bay1_blender_builder.

Blackout, MEASURED: reproduced before any change. Fitted S12 view, 1360x765: top quarter L* 0.13, 99.7% under 20. Regular escape.s12 on pure main: top quarter 0.11.

Switch probes, 320x180, top-quarter luma: as is 0.07; lights, haze, carried light, six fires switched: 0.07 each; all escape meshes removed 54.95; only escape_sand_flood_interior removed 58.61; that mesh's bump map off 55.17; gallery mirror capture skipped 21.95.

Cause, MEASURED by those switches: the escape sand flood's bumped material gives non-finite texels inside the gallery's room-mirror capture; the blur spreads them and every gallery surface reading the mirror draws black. Not the ceiling bounce near z=-77, not the upper shade.

Decision: no night-only brightening is needed; no light added.

First repair, a guard in my own mirror capture (9f276bbe): the fitted probe reads 55.17, equal to bump off, but gallery.look moves by 14 of 1,040,400 pixels. I reverted it on the recipe branch; the flood's own fallback (part 3) replaces it. The revert's commit message blames the guard for a still-fresh failure; a later run does not bear that out (part 5).

No paid call. No blocked-turn notice. Nothing published.

----

Gallery light, round 34A, final 3/6 (in work).

Flood fallback at the source (your 22:27 order), MEASURED: it works without the cube guard.

Branch agent/gallery-light-floodnormal-r34a = main 1a764b99 + 3399e409d6298fef70c11acc50507e8453ac9bfa. No recipe, no guard, no light, camera or exposure change. Files: src/world/escape/materials.ts (the escape unit's file, flood material only, own program key) and new floodNormal.test.ts (3 tests; typecheck 0). Three's bump line is kept for every fragment; only a bumped normal that is not a finite unit vector falls back to the unperturbed normal, and to the view-facing normal if that is degenerate too.

Regular escape.s12, film tier, 1360x765, scene blockout, main 1a764b99 > fallback:
- whole 16.4 > 23.7
- top quarter L* 0.11 > 8.41
- second 3.38 > 17.63
- third 24.71 > 31.22
- bottom 37.32 > 37.33

The guard-alone picture (local join d9840c59) reads the same in every quarter; 17 pixels differ between the two (most 13/255).

Ripples elsewhere: front sand, rows 620-765, columns 60-260: 0 of 29,000 pixels changed. Lit sand below row 440: 0.38% changed, none below row 612.

gallery.look, same settings: main and fallback are the same file, 0 pixels differ, sha256 30e06f39…57c2.

still-fresh alone on the fallback branch: exit 0 in 207 s.

STATED: the top quarter 8.41 is the regular view; the approved S12 reads 31.6 there. The fitted view was not drawn with the fallback.

Hands read dark in main and in both repairs; cause UNKNOWN, not probed.

No paid call. No blocked-turn notice. Nothing published.

----

Gallery light, round 34A, final 4/6 (in work).

Pile repair pair, MEASURED: unaltered regular escape.s12, `npm run still -- --view escape.s12 --tier film --size 1360x765 --scene blockout`, fresh build each, pure main c9a82e67 against pure main 1a764b99. 207 pixels differ (180 by 8/255 or more), all in rows 419-443, columns 627-793, at the piles by the fallen block. Quarter readings equal in both: whole 16.4, top quarter 0.11. The fitted S12 pair was not drawn: that view exists only on agent/still-fresh.

Proof ref agent/gallery-light-proofs-r34a, commit 9e78a02791726258c6945d744fd93aa98cf9035d, folder proof/gallery-light/round34a/, sha256 read back from the commit, SHA256SUMS.txt inside:
- escape.s12_before-pile-repair_main-c9a82e67_1360x765.png 81f11e41…dbe7, 474,412 bytes
- escape.s12_after-pile-repair_main-1a764b99_1360x765.png 1d589b97…c884, 474,729
- escape.s12_after-mirror-guard-alone_main-1a764b99+guard-of-9f276bbe_1360x765.png 2d1dc58b…b66b, 1,286,565
- escape.s12_flood-normal-fallback_no-guard_main-1a764b99+3399e409_1360x765.png 8cc5adb3…2290, 1,286,579
- gallery.look_before_main-1a764b99_1360x765.png and gallery.look_flood-normal-fallback_no-guard_main-1a764b99+3399e409_1360x765.png, both 30e06f39…57c2, 1,562,298
- gallery.look_before_main-a4281dcf_2720x1530.png ad35576a…33a8; gallery.look_after_recipe-57078fe4_on-main-a4281dcf_2720x1530.png b74d60a7…0654
- escape.s12.fit_reproduce-before-any-change_main-a4281dcf+still-fresh-bde4524f_1360x765.png 7e1eea9f…1021
- five unmarked pairs, names starting pair_ and detail-pair_

All stills unmarked. Failures kept: the black originals are on the ref.

No paid call. No blocked-turn notice. Nothing published.

----

Gallery light, round 34A, final 5/6 (in work).

Gates at recipe head f27e357f (recipe + main, no floor branch), MEASURED:
- typecheck 0; gallery tests 50 of 50; dist-check PASS
- full npm test: exit 1 in 151 s, 572 of 574. Two fail: still-fresh, by 1 pixel; and src/core/fitViews.test.ts (engine lacks 's09.endPos, s09.endLookAt, s09.vfovDeg'). The second fails on pure main 1a764b99 as well, run alone; not my file.
- determinism: DIFFERENT. escape.walk, rough, 640x360: frames 177 and 360 differ out of order and twice in a row; frame 720 same.
- determinism on pure main 1a764b99: DIFFERENT in the same pattern (177 and 360 differ, 720 same). So main carries it; the recipe does not add it.

still-fresh, gallery.look after the clay view, 1 pixel, MEASURED, one run each:
- recipe + guard + main (61441d36), alone: fails in 111 s
- recipe + main (same tree as f27e357f), alone: exit 0 in 226 s
- recipe + main (f27e357f), inside the full run: fails
- main + flood fallback (3399e409), alone: exit 0 in 207 s
- pure main: not run

So it comes and goes on the same tree. Cause UNKNOWN; neither guard, recipe nor main is shown to be it.

Floor's manifest byte test: not exercised, the floor branch is not joined here. STATED from 33A: on that join it failed, 239544 against 6836. Not masked.

No paid call. No blocked-turn notice. Nothing published.

----

Gallery light, round 34A, final 6/6 (in work). Row stays stand-in.

UNKNOWN:
- whether the fallback's finite test holds on other graphics drivers; measured only in this machine's headless browser
- why the hands read dark in the escape view
- the cause of the straight corner mark
- the cause of the still-fresh pixel

Not reached:
- fitted S12 pairs for the pile repair and for the fallback (that view exists only on agent/still-fresh)
- recipe and fallback joined in one tree
- 2720 stills of the escape
- determinism and the full test on the fallback branch

Main moved to 48221df3 at 22:54, STATED from the remote; not joined, not measured.

Slip: a leftover test process of the gates I stopped ran about 20 s beside the fallback still's build; it was ended before drawing began.

Left as is: local joins d9840c59, 63bd0bae, ecb22884 are not pushed. Tree on agent/gallery-lighting-r34a, clean. Nothing under references/, kings, floor maps, camera, layout or main touched. The one file outside my unit is src/world/escape/materials.ts on the flood branch, by your 22:27 order; it is the escape owner's to take or drop.

Branches: agent/gallery-lighting-r34a f27e357f (recipe); agent/gallery-light-floodnormal-r34a 3399e409 (fallback); agent/gallery-light-proofs-r34a 9e78a027 (stills); agent/gallery-light-proofs-r33a c3ea3c0c (33A stills).

The far end stays black; the sand fall stays thin.
No paid call. No blocked-turn notice. Nothing published.

----

