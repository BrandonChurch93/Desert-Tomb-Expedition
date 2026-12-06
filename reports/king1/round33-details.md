# King 1, round 33: details

Rows stay `stand-in`. Trials only: nothing installed, no acceptance asked, no score. Words: MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## What the round asked, and what was done

| Asked (round 33 brief, 9:46 AM MT) | Done | Where |
|---|---|---|
| Save the brief word for word under `out/work/`, re-read it whole after a memory cut | Saved before anything else; re-read whole after the cut at 10:05 | `out/work/king1/brief-king1-33-round33.md` (git-ignored) |
| Never draw a grid, cells, numbers, rulers or lines on a picture or render; measure from `world/layout.json` and the scene by code; compare side by side, unmarked | Nothing drawn on any picture; all measures by code from the model through each still's own camera; proofs are whole native frames side by side with a plain gap | `seen33.py`, `hide33.py`, `meas33.py`, `cells33.py` in `round33-logs/` |
| Isolate the far hand at the rod | By geometry: what the unforced eye sees of the far hand's own pieces, what hides the rest, where the eye stands in the hand's own frame; then on the stills | notes below, `r33_seen_sweep.json`, `F3_seen.json`, `r33_fist*.json` |
| Correct the form if it still disappears when passing or turning | It did (best R32). One candidate F: the far hand only, laid anew by `handbuild_king1.py` with three new parameters; steps F1, F2 kept as failures | `pipeline/kings/king1/handbuild_king1.py`, `F1_*`, `F2_*`, `F3_*` logs |
| Preserve the near hand and face | Near hand, face and every point outside the far hand's box equal to best R32's shape (4272 of 39166 points differ, all in that box); near-hand map texels differing 0 | `F3_graft.log`, `F3M2_eq_to_WH3eM2.json`, `r33_maps_TdFd.json` |
| Compare unchanged installed R25, best R32 and the one new candidate from the same unforced player-eye views | Four views (passing p1, p2; turning t1, t2), film tier, 1360 x 765, one camera script for all three states | proof ref, `cams33.mjs`, `still_*.json` |
| (Mine, to isolate the hand further) Why the far hand stays dark in gold whatever its form | Read the shader and the loader (read only); measured the baked torch light on both fists; one TEST still pair (Flit) with the far fist under the near fist's baked light. Tested cause: chiefly the baked light. Not a candidate, nothing installed | notes, `lm33.py`, `lmstill33.py`, `lmdir33.py`, `lit33.py`, `r33_lm*.json`, `Flit_lit.json` |
| Keep failed clay and gold views | R32's far hand as it fails; F under its sheet where it still recedes; F under the untreated sheet; clay for all three | proof ref, notes |
| Use the approved DS K1 and `kit/04-LOOK.md` | Both read (read only) and referred to in the notes | notes |
| No acceptance or change to main, no Blender script on main | Nothing installed; own branch only; numpy tools, no `bpy` import. Gates: three runs, one still-fresh failure kept (one pixel; exit 0 before and after) | gates section |
| 120 minutes; checkpoint own branch every 20; return what exists at limit | Checkpoints committed, pushed and mailed at 10:01, 10:17, 10:28, 10:32 and 10:46 (clock read each time); the final follows inside the limit (11:46) | commits list |
| No audio, full film, deployment or references edits | None | - |
| Check staged names/bytes; fetch/merge before push; no rebase/force; co-author line once | Every commit through `gitpush33.sh` (staged list with bytes logged; main fetched alone and merged if moved; plain push) | `r33_staged.log` |

## Commits, refs and exact files

Work branch `agent/king1-round33` (never merged into main by me), commits of this round up to the one before the final's:
- 2bf5963d901dc9b3ceff0411ff961fe8467c4616 King 1 round 33 final: far hand isolated, candidate F beside R25 and R32, cause of its darkness in gold tested, failures kept; details, notes, logs
- 25f3b1499cf1e0c110cdd963d669164f0e0ce7c9 King 1 round 33 checkpoint 5: light test (test only) on the far hand, gates run again with one still-fresh failure kept, notes, logs
- 6f74ebc48dcb1a61bce7e633b82677df8c2ef2f2 King 1 round 33 checkpoint 4: where the far hand's darkness sits (baked torch light), notes corrected, logs
- bfcc2dc5dd4f974e1a59d8f0c8823d2b2c83e6e5 King 1 round 33 checkpoint 3: all views drawn, notes, measures of the far hand's darkness in gold, logs
- 076561b25e99a55fe57918f4c042dc986b18032f King 1 round 33 checkpoint 2: candidate F (far hand only) beside installed R25 and best R32 at unforced views; tool parameters, logs
- 81c57ec7268373bc4b3a2b4ad2bc5bbd455851c4 King 1 round 33: checkpoint 1 shortened under 250 words
- c001394d400557b7ea41e81484294ff874b4082a King 1 round 33: checkpoint 1; handbuild_king1.py gains back_rise (off by default, H3e reproduced byte for byte)
- 15b96f8228f19f31d00ed458a6326a43040fd655 Merge remote-tracking branch 'origin/main' into agent/king1-round33
- 9cb5c2e918a0f2727cfc088f86805d75da88e106 Reshape the bridge blade hub and record Status 172

Proof ref `agent/king1-proofs-round33` = f61cd8536dc0ce354bfa6709585a342a8e81f810 (earlier commits of the ref are kept under it; never merged).

Earlier refs, unmoved (read from the remote now):
- agent/king1-round32 = b3e670344be97d1367248f19e8d01673fdf3fe78
- agent/king1-proofs-round32 = 0b2d877c312a78c69911697e0bc4cae92482f438
- agent/king1-round31 = 374a403dea3fc8939643de3f0d4dbeb923bb2d9d
- agent/king1-proofs-round31 = 9b4fbbab2542f07c2f233a0df5b867fa19b9a521
- agent/king1-round30 = 55d8637b1fbb188821db494dd1a49dccfe8fde1e
- agent/king1-proofs-round30 = d3d5a2a6ec0f2ce10801b449d1249142259ef7d0
- agent/king1-round29 = c3db2ca94c52fd28d8c232efdb799c52fa83b2ff
- agent/king1-proofs-round29 = 9f27bce71efeaeaf43f3d7ba92713d4bb52fe246
- agent/king1-round28 = e5ba5777725dc5445cdeea793d7f740cd88d337d
- agent/king1-proofs-round28 = 57da49c9a81de93836b2725bed10479a2e54c2ce

main as merged: 9cb5c2e918a0f2727cfc088f86805d75da88e106 (origin/main as the push script last fetched it, alone, at 10:48:32; it is an ancestor of the work branch: yes)

The gates ran first on commit 076561b25e99a55fe57918f4c042dc986b18032f and again, after the last render job, on commit 6f74ebc48dcb1a61bce7e633b82677df8c2ef2f2; between the first and HEAD only files under `reports/king1/` change: 0 other files changed.

The commit that carries the notes, this file and the final report is named in the final report's last line.

## Notes as written through the round

Rows stay `stand-in`. Trial only: nothing installed, no acceptance asked, no score. MEASURED = read by code from the mesh, the scene or a still; STATED = my own reading of a picture or of a cause; UNKNOWN = not established.

## The three states

- R25: the installed king, unchanged (`public/assets/gallery/bay1/king_left1.glb`, its installed maps).
- R32: best of round 32, hand shape H3e on the fist charts with the finger-gap sheet Td. Not installed.
- F: this round's one candidate. R32 with the far hand alone laid anew (step F3), on the same fist charts, with the same finger-gap tool run on the new hand (sheet Fd). Not installed.

## The views (STATED: my choice of what "unforced" means; set by code in `cams33.mjs`, nothing aimed at the hands)

Eye on the aisle's centre line (x 0) at config `walk.eyeHeightM` 1.65 over the gallery floor y -3.5 (y -1.85), level, lens 61.84 degrees, 1360 x 765, film tier, tick 120, the carried torch with the camera.
- p1, p2, passing: heading straight down the aisle (-z) from z -69.4 (in the gallery's doorway) and z -71.3.
- t1, t2, turning: the same eye turned in plan only toward King 1's place (x -3.55, z -75.40), from z -73.4 and from abreast of him, z -75.4.
The far hand is the fist on the -z side; in all four views it stands to the image right of the near one.

## The far hand isolated (MEASURED, geometry alone, `seen33.py`, `hide33.py`; nothing drawn)

- What the eye sees of the far hand's own pieces, in pixels, and the share of its free outline that is hidden. R25: p1 610 / 0.37, p2 1566 / 0.31, t1 1569 / 0.19, t2 2339 / 0.07. R32: p1 308 / 0.49, p2 799 / 0.43, t1 833 / 0.30, t2 1368 / 0.13. F: p1 393 / 0.43, p2 1002 / 0.38, t1 1025 / 0.26, t2 1568 / 0.12.
- What hides it at p2 in R32: the single skin piece (arms, chest, head) 325 px, and the hand's own cuff (the 336-point piece at -3.38, -0.77, -75.43) 284 px. At t1: skin 84, cuff 272. In F the same pieces hide the same amount (325 and 292 at p2; 84 and 283 at t1): what F gained lies beyond them. STATED, from round 31's clay close view, not separately measured: the skin that hides it is the far hand's own forearm. (Checkpoint 1 called it "its forearm" without this caveat.)
- Where the eye stands in the far hand's own frame: at p2 (e -0.46, n +0.58, b -0.67), at t1 (-0.15, 0.62, -0.77), at t2 (0.34, 0.54, -0.77). The walker, 1.15 m below the hands, looks from behind the wrist onto the hand's back and little-finger end. The finger gaps round 32 treated face away from him.
- So in R32 the far hand still disappears when passing and turning: less than half of R25's pixels, behind its own cuff.

## The candidate's form (far hand only; `pipeline/kings/king1/handbuild_king1.py`, numpy only, no `bpy`)

Three parameters added to the tool; their defaults reproduce H3e byte for byte (sha256 `7d6eef93...`, MEASURED twice): `back_rise`, `knuckle_bulge`, `root_thin`.
F3 is H3e's parameters plus: `knuckle_back=-0.025 back_far=0.025 knuckle_n=0.080 r_in=0.024 root=[-0.085,-0.022] back_rise=0.20 back_n=[-0.030,0.084] back_round=[0.75,0.6] thumb=[[-0.172,0.005,-0.04],[-0.125,0.034,-0.014],[-0.070,0.056,0.0],[-0.022,0.064,0.004],[0.008,0.057,0.002],[0.022,0.044,-0.002]] thumb_r=[0.029,0.021] joints=[[-75,0.090],[-150,0.054],[-180,0.045]] palm_in=0.0 root_thin=0.22 knuckle_bulge=0.22`.
What that does: the knuckle row stands 25 mm further out and 12 mm higher, above the cuff; the fingers are thicker and are carried back over the hand as low ridges that swell at the knuckles; the back is domed and rises to the knuckles; the palm lies flush with the little finger's side; the thumb is longer and thicker.
- Preserved (MEASURED, `F3_graft.log`, `F3M2_eq_to_WH3eM2.json`): against R32's shape 4272 of 39166 points differ, all inside the box x -3.437..-3.210, y -0.804..-0.572, z -75.649..-75.418 (the far hand); the most moved 47 mm; UVs and triangles equal; the other five pieces of the file equal; the near hand and the face byte-equal.
- The grip (MEASURED): rod surface points inside finger pieces 0; pairs of the hand's pieces touching 22 (R32 23: `middle|thumb` no longer touch).
- The sheet (MEASURED, `r33_maps_TdFd.json`): Fd differs from Td in 17014 texels, occlusion channel only, all within 3 texels of the far hand's chart; inside the near hand's chart 0.
- A cost (MEASURED, `r33_handsize.json`, each fist's extent along its own three axes): F's far hand is 328 x 261 x 196 mm against its near hand's 268 x 218 x 194 (1.22, 1.20, 1.01 times); R32's far hand was 288 x 248 x 194 (1.07, 1.14, 1.00); R25's hands 367 x 279 x 221 and 373 x 273 x 214.

Steps kept as failures (clay previews by my own rasteriser, looked at only by me; logs `F1_*`, `F2_*`):
- F1 (`a920c55a...`): larger only. The flat back plate still read as a plate, and the hollow hook under it grew.
- F2 (`1a8a4ea2...`): ridges over the back. The hook remained.

## What the stills say (MEASURED, `meas33.py`: `fist30.py`'s regions through each still's own camera; masks shrunk by one pixel, so the pixel counts are lower than the geometry's)

Far hand, gold: pixels / L* median (its forearm's skin beside it) / line (0 = ridges every way, 1 = all one way).
- p1: R25 480 / 38.4 (61.0) / 0.24. R32 214 / 34.0 (60.7) / 0.13. F 289 / 34.6 (60.7) / 0.29.
- p2: R25 1337 / 43.7 (64.4) / 0.02. R32 612 / 38.2 (64.3) / 0.11. F 815 / 40.2 (64.3) / 0.31.
- t1: R25 1340 / 52.9 (63.8) / 0.18. R32 635 / 47.1 (63.6) / 0.22. F 834 / 49.9 (63.6) / 0.22.
- t2: R25 2099 / 59.2 (59.0) / 0.16. R32 1159 / 57.3 (58.5) / 0.14. F 1347 / 59.7 (58.7) / 0.01.
Near hand, gold: R32 and F read the same in all four views (p2 626 px, L50 64.1, line 0.445 in both).
Far hand, clay, p2: R25 1337 / 75.0 (75.1), R32 612 / 72.6 (75.1), F 815 / 73.7 (75.1). t1: 78.8 (76.8), 76.5 (76.8), 77.7 (76.8).

STATED, from the native stills side by side and from my own enlargements of them (looked at only by me, not proof):
- R25: the far hand is large and light enough to be found, but it is the mitten of rolls round 31 set out to replace.
- R32, the failure this round was asked about: passing, the far hand is a small dark lump at the end of the forearm; no finger is told. Turning at t1 it is found but small.
- F: passing, fingers are told running back from a knuckle row that now stands clear of the cuff; turning, the fingers wrap the rod. In clay it reads as a hand in both. In gold it is still much darker than its own forearm when passing, so it still recedes there: it is found a little sooner than R32's, not as soon as the near hand.
- Against DS K1 and `kit/04-LOOK.md` ("Gold that pops", "a hand that passes through what it holds" gives a build away): the rod is held, not passed through (0 rod points inside a finger); the far hand does not yet pop when passing.

## Failure kept: the far hand is dark in gold when passing, whatever its form

- MEASURED: at p2 the far hand's L50 is 20 to 26 L* under its own forearm's in all three states (R25 43.7, R32 38.2, F 40.2, forearm 64); in clay it is level with it. The clay views do not show a shadow there (corrected at 10:32: I first wrote that this rules out a cast shadow; it does not, since my clay views are lit mostly by even light). It was there before any round-32 sheet (R25's fists carry one occlusion level, 205).
- MEASURED, a test kept (`Fplain`, F's shape under the untreated fist sheet `maps30/M2_205`, so BOTH hands untreated; p2 and t1): far hand L50 46.1 at p2 and 55.6 at t1, against 40.2 and 49.9 under Fd. The finger-gap treatment costs the far hand about 6 L* in these views; about 18 L* at p2 remain without it. The near hand under the untreated sheet is not R32's near hand (L50 68.2 against 64.1, ridge 5.88 against 7.09), so this test is not a candidate.
- MEASURED (`facing33.py`, `azim33.py`: each seen pixel's own triangle normal, through the still's camera): the far hand's dark pixels are those on up-tilted surfaces (normal's up part about 0.5) that mirror the eye's ray steeply upward. Their L50: F untreated p2 39.6 (624 of 1053 px), t1 45.2; R25 p2 38.2, t1 41.6, t2 46.8. The far hand's pixels that mirror downward read 56 to 68. On the near hand the same kind of surface is NOT dark (F untreated p2 67.2, R25 p2 53.5).
- MEASURED (`above33.py`, geometry alone): the share of the far hand's seen pixels on such surfaces at p2 is 0.56 (R25), 0.59 (R32), 0.60 (F); at t1 0.54, 0.52, 0.52. Three very different hand forms, one share: the hand's form does not move it.
- UNKNOWN: why up-tilted gold is dark on the far hand and not on the near one (which light, or what stands over it). I did not establish it at this point; it lies in the room's light or the king's pose, neither mine to change this round. (Narrowed after checkpoint 3: see the two last sections, on the baked torch light and the light test.)
- STATED: so further work on the far hand's form alone will not make it pop when passing. What form could give, F gives: more of it clear of the cuff (+33 % pixels on the stills at p2, +31 % at t1 against R32) and fingers that are told. The rest needs a decision that is not mine: the far forearm's pose, the light above the king, or a lighter finger-gap sheet on that hand (worth about 6 L*).

## Room (reserve 600 MB)

- MEASURED: free 669 MB after two unused npx downloads were removed (logged, re-fetch checked). Every render job counted before it started; one job (the Fplain test) was refused once by the queue at free 600 and ran after I removed local copies of pushed composites.
- My slips, both logged in `room.log`: a wrong argument to my own enlargement tool wrote 53 MB of scratch, removed at once; and at 10:18 I read free 595 MB for a moment (under my 600 reserve, over the watcher's 500) while composites and a build stood together. Back to 611 by removing copies already pushed and read back.
- Because of the room, no second candidate and no further views of the three states were drawn. (Later, one test pair, Flit at p2 and t1, was drawn: see the last section, with a second slip of mine.)

## Where the far hand's darkness sits: the baked torch light (read and measured 10:29 to 10:32)

- STATED from the code, read only (`src/world/gallery/lighting.ts`, `src/world/gallery/bay1/loader.ts`, `src/world/gallery/kings/surface.ts`; none touched): the king's gold takes the hall's torch light from five baked sheets, `public/assets/gallery/bay1/fires_*_king1.png`, read through each point's second UV set, and `left_1`'s `mirrorFill` 0.68 mixes that baked light into what the gold mirrors.
- MEASURED: `sheets.json` names the model the sheets were baked on by sha256 `314eb5e4...`, which is the installed `king_left1.glb`. R32 and F keep every point's second UV, so a relaid hand reads the light baked for the old hand at the same chart place.
- MEASURED (`lm33.py`, `r33_lm.json`), baked light summed over the five torches, median (q10 to q90), on up-tilted points (normal up over 0.3): far fist 0.82 (R25), 0.74 (R32), 0.72 (F), q10 0.31; near fist 1.98, 1.95, 1.95, q10 0.96 to 1.07. On the other points the order is the reverse: far 1.34, near 0.84. Skin beside the far fist 0.76 to 0.88; beside the near fist 0.65.
- MEASURED (`lmstill33.py`, `r33_lmstill.json`): inside the far fist the gold's L* follows the baked light of the triangle under each pixel. At p2 the far hand's third of pixels with least baked light reads L50 35.2 (R25), 33.6 (R32), 34.5 (F), 36.2 (F under the untreated sheet); the third with most reads 56.8, 56.0, 55.6, 58.5. Rank correlation 0.46 to 0.67 at p2, 0.44 to 0.63 at t1, 0.38 to 0.54 at t2; on the near fist 0.13 to 0.51.
- MEASURED (`lmdir33.py`, `r33_lmdir.json`): plain facing does not explain it. Of the up-tilted points 0.67 to 0.71 of the far fist's and 0.50 to 0.60 of the near fist's are turned away from the nearest torch (left_2, 1.8 m from the far fist, 2.1 to 2.2 m from the near), yet the near fist's hold 2.4 to 2.7 times the baked light.
- UNKNOWN: why the bake gives the far fist's upper surfaces so little (a shadow from the far forearm, cuff or rod in the bake, or bounce the near fist gets from the body). I did not rebake: that needs Blender, which this round does not run, and no still was drawn with other light, so that more baked light there would bring the hand out is a reading of these numbers, not a tested result.
- STATED: this is why reshaping the hand did not bring it out of the dark in gold. A light sheet baked again on the new hand (the five sheets are King 1's own files under `public/assets/gallery/bay1/`) is the next thing I would ask leave to try; the forearm's pose is the other.

## Light test Flit (10:34 to 10:39): the same hand under the near hand's baked light. TEST ONLY, not a candidate, nothing installed

- What it is: candidate F's shape and sheet Fd, unchanged, except that each of the far fist's 6092 triangles reads the baked torch light of the near fist's triangle at the mirrored place (`lit33.py`; mirror plane through the midpoint of the two fists, across the line joining them; the matched near triangle lies 8.9 mm away at the median, 26.0 mm at q90, 72.7 mm at the most). MEASURED by the tool: positions, normals, tangents, first UVs, every triangle outside the far fist and the other pieces equal. Drawn at p2 and t1, same cameras.
- MEASURED (`r33_fist_Flit.json`), far hand L50, F then Flit: p2 40.2 then 52.0 (forearm 64.3); t1 49.9 then 55.0 (forearm 63.6). L10: p2 27.3 then 34.9; t1 31.9 then 38.6. Line: p2 0.31 then 0.33; t1 0.22 then 0.21. Near hand equal in both (p2 626 px, L50 64.1; t1 632 px, 63.6).
- MEASURED (`r33_lmstill_Flit.json`): the same pixels of the far hand grouped by the baked light they held BEFORE the exchange. At p2 the third that held least rose from L50 34.5 to 53.5, the middle third from 41.8 to 50.3, the third that held most fell from 55.6 to 50.9. At t1: 38.1 to 56.0, 53.5 to 55.1, 60.8 to 53.7. So the dark part of the far hand is dark chiefly through the baked light it reads: form and sheet were equal in the two stills.
- MEASURED: it does not close the gap: at p2 the far hand stays 12 L* under its forearm (24 before), at t1 9 (14 before). The gap sheet is worth about 6 of that (Fplain).
- STATED, from the proof picture and my own enlargement (looked at, then removed): under the near hand's light the far hand's upper side and knuckles catch light and it separates from the dark wall behind when passing; the light is faceted, triangle by triangle, which is the test's own doing and no finish. It is a test of cause, not a look to keep.
- Not drawn: the same test on R32's hand (the glb was made, sha in `Tlit_lit.json`, and removed undrawn: no room). So whether F's form reads better than R32's under equal light is UNKNOWN in gold; in clay it does (STATED above).
- My slip, logged: free read 599 MB for some seconds while this test's second view was drawn (reserve 600, watcher 500); the job had been counted to leave 601. Afterwards I removed `dist` (383 MB), which then held the test king's build; the gates build it again from the committed tree.
- Gates, run again after this job on commit 6f74ebc4 (only `reports/king1/` differs from the tree of the first run): build, typecheck, dist-check exit 0 (MEASURED). Failure kept: still-fresh exit 1 at 10:41, ONE pixel differing between its reused and its fresh engine; run alone straight after (10:41:50 to 10:45:24), exit 0, as in the first run at 10:28. Cause UNKNOWN; `tools/still-fresh.test.mjs` is not mine and was not touched.

## Correction on the room, from the disk watcher's own logs (read 10:50)

- MEASURED (`disk_q.log`, `disk_q2.log`): the lowest free room this round was 576 MB at 10:11:36, during my wrong enlargement argument (53 MB of scratch, removed at once): 24 MB under my 600 reserve, over the watcher's 500. The second lowest was 598 MB at 10:37:29, during the light test.
- My checkpoints 3 and 5 and the Room section above said 595 and 599. Those were my own readings by hand, later than the lowest moments; they understated the slips. The 595 reading was also not written to `r33_room.log` at the time, though the Room section says both slips were logged; it is entered there now, late.

## States and trial sheets (local, not installed, not committed): sha256, bytes

```
314eb5e40f0553b2bed1f6b814ea43939e1e4934d8ab089eba4ceec15cc3c30a  2808912  R25, the installed king
7d6eef934dd48d3f506b66798e283b41b1fc26e2da9faadc1c1defe1ac1371b1  2808916  R32 (H3e), plain (masks, clay)
45168bb8e760689f53d44bf051cd78129bb12aeb6d0692f987c10a0724ff4c6e  2982796  R32 (H3e) on the fist charts (gold)
585862990a9d74b359c832f9999a553714a62329801b2896452718038b5eba9e  3432466  R32 occlusion sheet Td
5a89c2caa3ca254e43f4779094920330228a201dca0bb210f8bbd67a734d68a4  115493  R32 clay sheet Tdclay
a920c55a6ee7470534018e64fea5a1e459898eef143d734a337ed1fb88e0ce66  2808912  far-hand step F1 (plain); F1, F2 kept as failures, F3 is candidate F
1a8a4ea2df3f2c462ad3b77eb8fc90d24e8af1ffa91395f8a98a83f525e87ea1  2808916  far-hand step F2 (plain); F1, F2 kept as failures, F3 is candidate F
c54e99259d0052eda5e8f22b6f1e0ad82e2b2bd2d4b5692dd7fb271c8d530c81  2808916  far-hand step F3 (plain); F1, F2 kept as failures, F3 is candidate F
aaa580dc5215b656db0fefc34f050c692960be1698b5f8c23dd6c26fbef495a9  2982796  candidate F on the fist charts (gold)
92035d28534a976d5c13e1cec51951bb7247f8abe1aaf0fc0b92efb79e7d4c12  3432800  F occlusion sheet Fd
3c9bb69a5b65ce85f94d7bfdcd9563b7f00d8b191d3cb18cb4bbcb4d4797f794  116098  F clay sheet Fdclay
3265cd67e005bebc0bcdcfe2bd45cbe4f30222e52fc96d914663e55b2cc05a3e  3408355  untreated occlusion sheet (maps30/M2_205), test Fplain
1db9b432da5593b77346d9ec57ee7d5a56d42b017654186cfa007fec133201e3  4006252  light test Flit (TEST ONLY; drawn at p2, t1; local copy removed for room, re-makable by lit33.py from out/work/king1/shape33/F3M2/king_left1.glb)
16f3545c1246d9c97a0a2d32982caea6b8f741736ae01e3a647eb1c70ea5b603  4006252  light test Tlit (TEST ONLY; made, never drawn; local copy removed for room, re-makable by lit33.py from out/work/king1/shape31/WH3eM2/king_left1.glb)
```

## Fist measures on the stills (MEASURED; `meas33.py` through each still's own camera)

`r33_fist.json`

```
{
 "C": {
  "masks_from": "shape27/C/king_left1.glb",
  "p1": {
   "fist": {
    "px": 857,
    "L10": 31.3,
    "L50": 43.5,
    "L90": 57.1,
    "span": 25.8,
    "chroma": 41.6,
    "hue": 63.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.89
   },
   "wrist": {
    "px": 503,
    "L10": 14.3,
    "L50": 56.9,
    "L90": 83.9,
    "span": 69.6,
    "chroma": 37.7,
    "hue": 70.1,
    "gleam_pct": 8.2,
    "clipped_pct": 0.0,
    "grain": 6.22
   },
   "fist z+": {
    "px": 377,
    "L10": 38.2,
    "L50": 47.2,
    "L90": 59.0,
    "span": 20.8,
    "chroma": 44.1,
    "hue": 64.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 6.36,
    "ridge": 4.73,
    "line": 0.23,
    "finger_px": 4.9
   },
   "wrist z+": {
    "px": 45,
    "L10": 24.1,
    "L50": 30.0,
    "L90": 38.6,
    "span": 14.5,
    "chroma": 38.2,
    "hue": 58.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.91
   },
   "fist z-": {
    "px": 480,
    "L10": 29.4,
    "L50": 38.4,
    "L90": 55.9,
    "span": 26.5,
    "chroma": 39.6,
    "hue": 63.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.47,
    "ridge": 4.8,
    "line": 0.238,
    "finger_px": 5.5
   },
   "wrist z-": {
    "px": 458,
    "L10": 13.7,
    "L50": 61.0,
    "L90": 84.6,
    "span": 70.9,
    "chroma": 37.6,
    "hue": 71.3,
    "gleam_pct": 9.0,
    "clipped_pct": 0.0,
    "grain": 6.48
   },
   "fist minus wrist": {
    "L50": -13.4,
    "span": -43.8,
    "chroma": 3.9,
    "hue": -6.3,
    "gleam_pct": -8.2,
    "grain": -0.33
   }
  },
  "p2": {
   "fist": {
    "px": 2623,
    "L10": 34.9,
    "L50": 49.2,
    "L90": 62.1,
    "span": 27.2,
    "chroma": 43.5,
    "hue": 65.6,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.47
   },
   "wrist": {
    "px": 1473,
    "L10": 16.6,
    "L50": 63.2,
    "L90": 80.6,
    "span": 64.0,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 3.93
   },
   "fist z+": {
    "px": 1286,
    "L10": 42.2,
    "L50": 50.9,
    "L90": 63.4,
    "span": 21.2,
    "chroma": 45.6,
    "hue": 65.9,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.24,
    "ridge": 4.61,
    "line": 0.31,
    "finger_px": 9.0
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 1337,
    "L10": 31.9,
    "L50": 43.7,
    "L90": 59.9,
    "span": 28.0,
    "chroma": 41.5,
    "hue": 65.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.68,
    "ridge": 7.03,
    "line": 0.018,
    "finger_px": 9.1
   },
   "wrist z-": {
    "px": 1317,
    "L10": 15.4,
    "L50": 64.4,
    "L90": 81.4,
    "span": 65.9,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.2,
    "clipped_pct": 0.0,
    "grain": 4.1
   },
   "fist minus wrist": {
    "L50": -14.0,
    "span": -36.8,
    "chroma": 3.1,
    "hue": -6.0,
    "gleam_pct": -5.6,
    "grain": 1.54
   }
  },
  "t1": {
   "fist": {
    "px": 2607,
    "L10": 38.2,
    "L50": 53.5,
    "L90": 64.7,
    "span": 26.5,
    "chroma": 45.5,
    "hue": 67.2,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 5.46
   },
   "wrist": {
    "px": 1522,
    "L10": 25.0,
    "L50": 64.1,
    "L90": 73.7,
    "span": 48.7,
    "chroma": 43.4,
    "hue": 71.5,
    "gleam_pct": 1.2,
    "clipped_pct": 0.0,
    "grain": 2.95
   },
   "fist z+": {
    "px": 1267,
    "L10": 44.4,
    "L50": 54.0,
    "L90": 65.0,
    "span": 20.6,
    "chroma": 47.3,
    "hue": 67.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.4,
    "ridge": 4.63,
    "line": 0.129,
    "finger_px": 8.9
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.12
   },
   "fist z-": {
    "px": 1340,
    "L10": 35.9,
    "L50": 52.9,
    "L90": 64.2,
    "span": 28.3,
    "chroma": 43.9,
    "hue": 67.4,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 5.52,
    "ridge": 6.14,
    "line": 0.182,
    "finger_px": 9.2
   },
   "wrist z-": {
    "px": 1441,
    "L10": 24.0,
    "L50": 63.8,
    "L90": 73.9,
    "span": 49.9,
    "chroma": 42.9,
    "hue": 71.3,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 2.99
   },
   "fist minus wrist": {
    "L50": -10.6,
    "span": -22.2,
    "chroma": 2.1,
    "hue": -4.3,
    "gleam_pct": -1.0,
    "grain": 2.51
   }
  },
  "t2": {
   "fist": {
    "px": 3521,
    "L10": 41.9,
    "L50": 57.7,
    "L90": 69.6,
    "span": 27.8,
    "chroma": 46.5,
    "hue": 69.5,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 5.21
   },
   "wrist": {
    "px": 3225,
    "L10": 32.1,
    "L50": 58.9,
    "L90": 86.3,
    "span": 54.2,
    "chroma": 44.6,
    "hue": 71.5,
    "gleam_pct": 11.0,
    "clipped_pct": 0.0,
    "grain": 3.32
   },
   "fist z+": {
    "px": 1422,
    "L10": 47.8,
    "L50": 55.6,
    "L90": 67.3,
    "span": 19.5,
    "chroma": 48.2,
    "hue": 68.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 4.7,
    "ridge": 4.19,
    "line": 0.163,
    "finger_px": 9.4
   },
   "wrist z+": null,
   "fist z-": {
    "px": 2099,
    "L10": 40.0,
    "L50": 59.2,
    "L90": 72.1,
    "span": 32.1,
    "chroma": 45.4,
    "hue": 70.4,
    "gleam_pct": 0.4,
    "clipped_pct": 0.0,
    "grain": 5.53,
    "ridge": 4.88,
    "line": 0.156,
    "finger_px": 11.5
   },
   "wrist z-": {
    "px": 3206,
    "L10": 32.1,
    "L50": 59.0,
    "L90": 86.4,
    "span": 54.3,
    "chroma": 44.6,
    "hue": 71.5,
    "gleam_pct": 11.1,
    "clipped_pct": 0.0,
    "grain": 3.32
   },
   "fist minus wrist": {
    "L50": -1.2,
    "span": -26.4,
    "chroma": 1.9,
    "hue": -2.0,
    "gleam_pct": -10.8,
    "grain": 1.89
   }
  }
 },
 "Td": {
  "masks_from": "shape31/WH3e/king_left1.glb",
  "p1": {
   "fist": {
    "px": 377,
    "L10": 26.1,
    "L50": 45.4,
    "L90": 68.3,
    "span": 42.1,
    "chroma": 41.4,
    "hue": 65.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 9.44
   },
   "wrist": {
    "px": 500,
    "L10": 14.3,
    "L50": 56.5,
    "L90": 83.9,
    "span": 69.7,
    "chroma": 37.7,
    "hue": 70.1,
    "gleam_pct": 8.2,
    "clipped_pct": 0.0,
    "grain": 6.23
   },
   "fist z+": {
    "px": 163,
    "L10": 37.8,
    "L50": 60.3,
    "L90": 74.3,
    "span": 36.5,
    "chroma": 46.1,
    "hue": 70.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 11.53,
    "ridge": 7.67,
    "line": 0.318,
    "finger_px": 3.2
   },
   "wrist z+": {
    "px": 45,
    "L10": 24.1,
    "L50": 30.0,
    "L90": 38.6,
    "span": 14.5,
    "chroma": 38.2,
    "hue": 58.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 214,
    "L10": 24.4,
    "L50": 34.0,
    "L90": 52.5,
    "span": 28.1,
    "chroma": 37.9,
    "hue": 61.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 6.91,
    "ridge": 5.28,
    "line": 0.133,
    "finger_px": 3.7
   },
   "wrist z-": {
    "px": 455,
    "L10": 13.6,
    "L50": 60.7,
    "L90": 84.6,
    "span": 71.0,
    "chroma": 37.6,
    "hue": 71.3,
    "gleam_pct": 9.0,
    "clipped_pct": 0.0,
    "grain": 6.49
   },
   "fist minus wrist": {
    "L50": -11.1,
    "span": -27.6,
    "chroma": 3.7,
    "hue": -4.3,
    "gleam_pct": -8.2,
    "grain": 3.21
   }
  },
  "p2": {
   "fist": {
    "px": 1238,
    "L10": 29.2,
    "L50": 53.2,
    "L90": 74.7,
    "span": 45.4,
    "chroma": 43.2,
    "hue": 68.1,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 9.22
   },
   "wrist": {
    "px": 1466,
    "L10": 16.6,
    "L50": 63.0,
    "L90": 80.7,
    "span": 64.1,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 4.05
   },
   "fist z+": {
    "px": 626,
    "L10": 40.8,
    "L50": 64.1,
    "L90": 78.2,
    "span": 37.5,
    "chroma": 45.9,
    "hue": 72.2,
    "gleam_pct": 0.5,
    "clipped_pct": 0.0,
    "grain": 10.77,
    "ridge": 7.09,
    "line": 0.445,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 612,
    "L10": 26.6,
    "L50": 38.2,
    "L90": 61.6,
    "span": 35.0,
    "chroma": 40.4,
    "hue": 63.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 7.19,
    "ridge": 6.6,
    "line": 0.114,
    "finger_px": 6.2
   },
   "wrist z-": {
    "px": 1310,
    "L10": 15.3,
    "L50": 64.3,
    "L90": 81.4,
    "span": 66.1,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.3,
    "clipped_pct": 0.0,
    "grain": 4.24
   },
   "fist minus wrist": {
    "L50": -9.8,
    "span": -18.7,
    "chroma": 2.8,
    "hue": -3.5,
    "gleam_pct": -5.4,
    "grain": 5.17
   }
  },
  "t1": {
   "fist": {
    "px": 1267,
    "L10": 33.3,
    "L50": 56.8,
    "L90": 75.0,
    "span": 41.8,
    "chroma": 45.3,
    "hue": 69.1,
    "gleam_pct": 0.5,
    "clipped_pct": 0.0,
    "grain": 9.14
   },
   "wrist": {
    "px": 1474,
    "L10": 24.0,
    "L50": 64.1,
    "L90": 73.8,
    "span": 49.7,
    "chroma": 43.6,
    "hue": 71.4,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 3.2
   },
   "fist z+": {
    "px": 632,
    "L10": 42.4,
    "L50": 63.6,
    "L90": 76.7,
    "span": 34.3,
    "chroma": 47.0,
    "hue": 71.5,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 10.65,
    "ridge": 8.04,
    "line": 0.318,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.02
   },
   "fist z-": {
    "px": 635,
    "L10": 31.5,
    "L50": 47.1,
    "L90": 69.8,
    "span": 38.3,
    "chroma": 43.6,
    "hue": 66.5,
    "gleam_pct": 0.6,
    "clipped_pct": 0.0,
    "grain": 7.32,
    "ridge": 6.93,
    "line": 0.218,
    "finger_px": 6.3
   },
   "wrist z-": {
    "px": 1393,
    "L10": 23.7,
    "L50": 63.6,
    "L90": 73.9,
    "span": 50.2,
    "chroma": 43.0,
    "hue": 71.2,
    "gleam_pct": 1.4,
    "clipped_pct": 0.0,
    "grain": 3.25
   },
   "fist minus wrist": {
    "L50": -7.3,
    "span": -7.9,
    "chroma": 1.7,
    "hue": -2.3,
    "gleam_pct": -0.8,
    "grain": 5.94
   }
  },
  "t2": {
   "fist": {
    "px": 1713,
    "L10": 37.0,
    "L50": 61.1,
    "L90": 75.4,
    "span": 38.4,
    "chroma": 46.1,
    "hue": 70.3,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 8.36
   },
   "wrist": {
    "px": 3125,
    "L10": 31.4,
    "L50": 58.4,
    "L90": 86.8,
    "span": 55.4,
    "chroma": 44.7,
    "hue": 71.5,
    "gleam_pct": 11.4,
    "clipped_pct": 0.0,
    "grain": 3.14
   },
   "fist z+": {
    "px": 554,
    "L10": 49.2,
    "L50": 67.0,
    "L90": 77.1,
    "span": 27.9,
    "chroma": 47.4,
    "hue": 72.7,
    "gleam_pct": 0.4,
    "clipped_pct": 0.0,
    "grain": 8.32,
    "ridge": 7.03,
    "line": 0.356,
    "finger_px": 5.9
   },
   "wrist z+": {
    "px": 36,
    "L10": 44.8,
    "L50": 53.9,
    "L90": 58.5,
    "span": 13.7,
    "chroma": 44.8,
    "hue": 71.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.26
   },
   "fist z-": {
    "px": 1159,
    "L10": 35.0,
    "L50": 57.3,
    "L90": 73.9,
    "span": 38.9,
    "chroma": 45.4,
    "hue": 69.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.36,
    "ridge": 6.03,
    "line": 0.142,
    "finger_px": 8.5
   },
   "wrist z-": {
    "px": 3089,
    "L10": 31.4,
    "L50": 58.5,
    "L90": 87.0,
    "span": 55.6,
    "chroma": 44.7,
    "hue": 71.5,
    "gleam_pct": 11.5,
    "clipped_pct": 0.0,
    "grain": 3.14
   },
   "fist minus wrist": {
    "L50": 2.7,
    "span": -17.0,
    "chroma": 1.4,
    "hue": -1.2,
    "gleam_pct": -11.3,
    "grain": 5.22
   }
  }
 }
}
```

`r33_fist_F.json`

```
{
 "F": {
  "masks_from": "shape33/F3/king_left1.glb",
  "p1": {
   "fist": {
    "px": 452,
    "L10": 26.5,
    "L50": 41.1,
    "L90": 68.3,
    "span": 41.8,
    "chroma": 41.0,
    "hue": 65.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 9.5
   },
   "wrist": {
    "px": 500,
    "L10": 14.3,
    "L50": 56.5,
    "L90": 83.9,
    "span": 69.7,
    "chroma": 37.7,
    "hue": 70.1,
    "gleam_pct": 8.2,
    "clipped_pct": 0.0,
    "grain": 6.23
   },
   "fist z+": {
    "px": 163,
    "L10": 37.8,
    "L50": 60.3,
    "L90": 74.3,
    "span": 36.5,
    "chroma": 46.1,
    "hue": 70.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 11.53,
    "ridge": 7.67,
    "line": 0.318,
    "finger_px": 3.2
   },
   "wrist z+": {
    "px": 45,
    "L10": 24.1,
    "L50": 30.0,
    "L90": 38.6,
    "span": 14.5,
    "chroma": 38.2,
    "hue": 58.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 289,
    "L10": 24.3,
    "L50": 34.6,
    "L90": 53.0,
    "span": 28.7,
    "chroma": 38.1,
    "hue": 62.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 7.76,
    "ridge": 6.23,
    "line": 0.293,
    "finger_px": 4.2
   },
   "wrist z-": {
    "px": 455,
    "L10": 13.6,
    "L50": 60.7,
    "L90": 84.6,
    "span": 71.0,
    "chroma": 37.6,
    "hue": 71.3,
    "gleam_pct": 9.0,
    "clipped_pct": 0.0,
    "grain": 6.49
   },
   "fist minus wrist": {
    "L50": -15.4,
    "span": -27.9,
    "chroma": 3.3,
    "hue": -4.6,
    "gleam_pct": -8.2,
    "grain": 3.27
   }
  },
  "p2": {
   "fist": {
    "px": 1441,
    "L10": 29.5,
    "L50": 52.6,
    "L90": 73.2,
    "span": 43.7,
    "chroma": 43.1,
    "hue": 68.0,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 9.37
   },
   "wrist": {
    "px": 1466,
    "L10": 16.6,
    "L50": 63.0,
    "L90": 80.7,
    "span": 64.1,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 4.05
   },
   "fist z+": {
    "px": 626,
    "L10": 40.8,
    "L50": 64.1,
    "L90": 78.2,
    "span": 37.5,
    "chroma": 45.9,
    "hue": 72.2,
    "gleam_pct": 0.5,
    "clipped_pct": 0.0,
    "grain": 10.77,
    "ridge": 7.09,
    "line": 0.445,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 815,
    "L10": 27.3,
    "L50": 40.2,
    "L90": 64.1,
    "span": 36.8,
    "chroma": 41.0,
    "hue": 64.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.08,
    "ridge": 6.83,
    "line": 0.313,
    "finger_px": 7.1
   },
   "wrist z-": {
    "px": 1310,
    "L10": 15.3,
    "L50": 64.3,
    "L90": 81.4,
    "span": 66.1,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.3,
    "clipped_pct": 0.0,
    "grain": 4.24
   },
   "fist minus wrist": {
    "L50": -10.4,
    "span": -20.4,
    "chroma": 2.7,
    "hue": -3.6,
    "gleam_pct": -5.4,
    "grain": 5.32
   }
  },
  "t1": {
   "fist": {
    "px": 1466,
    "L10": 33.6,
    "L50": 56.3,
    "L90": 73.3,
    "span": 39.7,
    "chroma": 45.4,
    "hue": 68.9,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 9.19
   },
   "wrist": {
    "px": 1474,
    "L10": 24.0,
    "L50": 64.1,
    "L90": 73.8,
    "span": 49.7,
    "chroma": 43.6,
    "hue": 71.4,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 3.2
   },
   "fist z+": {
    "px": 632,
    "L10": 42.4,
    "L50": 63.6,
    "L90": 76.7,
    "span": 34.3,
    "chroma": 47.0,
    "hue": 71.5,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 10.65,
    "ridge": 8.04,
    "line": 0.318,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.02
   },
   "fist z-": {
    "px": 834,
    "L10": 31.9,
    "L50": 49.9,
    "L90": 69.0,
    "span": 37.1,
    "chroma": 44.3,
    "hue": 66.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 7.89,
    "ridge": 5.92,
    "line": 0.222,
    "finger_px": 7.2
   },
   "wrist z-": {
    "px": 1393,
    "L10": 23.7,
    "L50": 63.6,
    "L90": 73.9,
    "span": 50.2,
    "chroma": 43.0,
    "hue": 71.2,
    "gleam_pct": 1.4,
    "clipped_pct": 0.0,
    "grain": 3.25
   },
   "fist minus wrist": {
    "L50": -7.8,
    "span": -10.0,
    "chroma": 1.8,
    "hue": -2.5,
    "gleam_pct": -1.2,
    "grain": 5.99
   }
  },
  "t2": {
   "fist": {
    "px": 1901,
    "L10": 38.2,
    "L50": 62.2,
    "L90": 75.1,
    "span": 36.9,
    "chroma": 46.1,
    "hue": 70.8,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 8.56
   },
   "wrist": {
    "px": 3115,
    "L10": 31.4,
    "L50": 58.4,
    "L90": 86.9,
    "span": 55.5,
    "chroma": 44.7,
    "hue": 71.6,
    "gleam_pct": 11.4,
    "clipped_pct": 0.0,
    "grain": 3.15
   },
   "fist z+": {
    "px": 554,
    "L10": 49.2,
    "L50": 67.0,
    "L90": 77.1,
    "span": 27.9,
    "chroma": 47.4,
    "hue": 72.7,
    "gleam_pct": 0.4,
    "clipped_pct": 0.0,
    "grain": 8.32,
    "ridge": 7.04,
    "line": 0.356,
    "finger_px": 5.9
   },
   "wrist z+": {
    "px": 36,
    "L10": 44.8,
    "L50": 53.9,
    "L90": 58.5,
    "span": 13.7,
    "chroma": 44.8,
    "hue": 71.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.26
   },
   "fist z-": {
    "px": 1347,
    "L10": 36.6,
    "L50": 59.7,
    "L90": 73.5,
    "span": 37.0,
    "chroma": 45.6,
    "hue": 69.9,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.64,
    "ridge": 5.24,
    "line": 0.014,
    "finger_px": 9.2
   },
   "wrist z-": {
    "px": 3079,
    "L10": 31.2,
    "L50": 58.7,
    "L90": 87.1,
    "span": 55.8,
    "chroma": 44.7,
    "hue": 71.6,
    "gleam_pct": 11.5,
    "clipped_pct": 0.0,
    "grain": 3.15
   },
   "fist minus wrist": {
    "L50": 3.8,
    "span": -18.6,
    "chroma": 1.4,
    "hue": -0.8,
    "gleam_pct": -11.3,
    "grain": 5.41
   }
  }
 }
}
```

`r33_fist_Flit.json`

```
{
 "Flit": {
  "masks_from": "shape33/F3/king_left1.glb",
  "p2": {
   "fist": {
    "px": 1441,
    "L10": 36.3,
    "L50": 57.0,
    "L90": 74.5,
    "span": 38.2,
    "chroma": 45.5,
    "hue": 68.7,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 9.72
   },
   "wrist": {
    "px": 1466,
    "L10": 16.6,
    "L50": 63.0,
    "L90": 80.7,
    "span": 64.1,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 4.01
   },
   "fist z+": {
    "px": 626,
    "L10": 40.8,
    "L50": 64.1,
    "L90": 78.2,
    "span": 37.5,
    "chroma": 45.9,
    "hue": 72.2,
    "gleam_pct": 0.5,
    "clipped_pct": 0.0,
    "grain": 10.77,
    "ridge": 7.09,
    "line": 0.445,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 815,
    "L10": 34.9,
    "L50": 52.0,
    "L90": 67.5,
    "span": 32.6,
    "chroma": 45.1,
    "hue": 66.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.81,
    "ridge": 6.85,
    "line": 0.333,
    "finger_px": 7.1
   },
   "wrist z-": {
    "px": 1310,
    "L10": 15.3,
    "L50": 64.3,
    "L90": 81.4,
    "span": 66.1,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.3,
    "clipped_pct": 0.0,
    "grain": 4.2
   },
   "fist minus wrist": {
    "L50": -6.0,
    "span": -25.9,
    "chroma": 5.1,
    "hue": -2.9,
    "gleam_pct": -5.4,
    "grain": 5.71
   }
  },
  "t1": {
   "fist": {
    "px": 1466,
    "L10": 39.9,
    "L50": 58.1,
    "L90": 74.1,
    "span": 34.2,
    "chroma": 47.1,
    "hue": 68.8,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 9.35
   },
   "wrist": {
    "px": 1474,
    "L10": 24.0,
    "L50": 64.1,
    "L90": 73.8,
    "span": 49.7,
    "chroma": 43.6,
    "hue": 71.4,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 3.09
   },
   "fist z+": {
    "px": 632,
    "L10": 42.4,
    "L50": 63.6,
    "L90": 76.7,
    "span": 34.3,
    "chroma": 47.0,
    "hue": 71.5,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 10.65,
    "ridge": 8.04,
    "line": 0.318,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.02
   },
   "fist z-": {
    "px": 834,
    "L10": 38.6,
    "L50": 55.0,
    "L90": 68.8,
    "span": 30.2,
    "chroma": 47.1,
    "hue": 66.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.23,
    "ridge": 6.9,
    "line": 0.206,
    "finger_px": 7.2
   },
   "wrist z-": {
    "px": 1393,
    "L10": 23.7,
    "L50": 63.6,
    "L90": 73.9,
    "span": 50.2,
    "chroma": 43.0,
    "hue": 71.2,
    "gleam_pct": 1.4,
    "clipped_pct": 0.0,
    "grain": 3.14
   },
   "fist minus wrist": {
    "L50": -6.0,
    "span": -15.5,
    "chroma": 3.5,
    "hue": -2.6,
    "gleam_pct": -1.2,
    "grain": 6.26
   }
  }
 },
 "F": {
  "masks_from": "shape33/F3/king_left1.glb",
  "p1": {
   "fist": {
    "px": 452,
    "L10": 26.5,
    "L50": 41.1,
    "L90": 68.3,
    "span": 41.8,
    "chroma": 41.0,
    "hue": 65.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 9.5
   },
   "wrist": {
    "px": 500,
    "L10": 14.3,
    "L50": 56.5,
    "L90": 83.9,
    "span": 69.7,
    "chroma": 37.7,
    "hue": 70.1,
    "gleam_pct": 8.2,
    "clipped_pct": 0.0,
    "grain": 6.23
   },
   "fist z+": {
    "px": 163,
    "L10": 37.8,
    "L50": 60.3,
    "L90": 74.3,
    "span": 36.5,
    "chroma": 46.1,
    "hue": 70.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 11.53,
    "ridge": 7.67,
    "line": 0.318,
    "finger_px": 3.2
   },
   "wrist z+": {
    "px": 45,
    "L10": 24.1,
    "L50": 30.0,
    "L90": 38.6,
    "span": 14.5,
    "chroma": 38.2,
    "hue": 58.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 289,
    "L10": 24.3,
    "L50": 34.6,
    "L90": 53.0,
    "span": 28.7,
    "chroma": 38.1,
    "hue": 62.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 7.76,
    "ridge": 6.23,
    "line": 0.293,
    "finger_px": 4.2
   },
   "wrist z-": {
    "px": 455,
    "L10": 13.6,
    "L50": 60.7,
    "L90": 84.6,
    "span": 71.0,
    "chroma": 37.6,
    "hue": 71.3,
    "gleam_pct": 9.0,
    "clipped_pct": 0.0,
    "grain": 6.49
   },
   "fist minus wrist": {
    "L50": -15.4,
    "span": -27.9,
    "chroma": 3.3,
    "hue": -4.6,
    "gleam_pct": -8.2,
    "grain": 3.27
   }
  },
  "p2": {
   "fist": {
    "px": 1441,
    "L10": 29.5,
    "L50": 52.6,
    "L90": 73.2,
    "span": 43.7,
    "chroma": 43.1,
    "hue": 68.0,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 9.37
   },
   "wrist": {
    "px": 1466,
    "L10": 16.6,
    "L50": 63.0,
    "L90": 80.7,
    "span": 64.1,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 4.05
   },
   "fist z+": {
    "px": 626,
    "L10": 40.8,
    "L50": 64.1,
    "L90": 78.2,
    "span": 37.5,
    "chroma": 45.9,
    "hue": 72.2,
    "gleam_pct": 0.5,
    "clipped_pct": 0.0,
    "grain": 10.77,
    "ridge": 7.09,
    "line": 0.445,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 815,
    "L10": 27.3,
    "L50": 40.2,
    "L90": 64.1,
    "span": 36.8,
    "chroma": 41.0,
    "hue": 64.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.08,
    "ridge": 6.83,
    "line": 0.313,
    "finger_px": 7.1
   },
   "wrist z-": {
    "px": 1310,
    "L10": 15.3,
    "L50": 64.3,
    "L90": 81.4,
    "span": 66.1,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.3,
    "clipped_pct": 0.0,
    "grain": 4.24
   },
   "fist minus wrist": {
    "L50": -10.4,
    "span": -20.4,
    "chroma": 2.7,
    "hue": -3.6,
    "gleam_pct": -5.4,
    "grain": 5.32
   }
  },
  "t1": {
   "fist": {
    "px": 1466,
    "L10": 33.6,
    "L50": 56.3,
    "L90": 73.3,
    "span": 39.7,
    "chroma": 45.4,
    "hue": 68.9,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 9.19
   },
   "wrist": {
    "px": 1474,
    "L10": 24.0,
    "L50": 64.1,
    "L90": 73.8,
    "span": 49.7,
    "chroma": 43.6,
    "hue": 71.4,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 3.2
   },
   "fist z+": {
    "px": 632,
    "L10": 42.4,
    "L50": 63.6,
    "L90": 76.7,
    "span": 34.3,
    "chroma": 47.0,
    "hue": 71.5,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 10.65,
    "ridge": 8.04,
    "line": 0.318,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.02
   },
   "fist z-": {
    "px": 834,
    "L10": 31.9,
    "L50": 49.9,
    "L90": 69.0,
    "span": 37.1,
    "chroma": 44.3,
    "hue": 66.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 7.89,
    "ridge": 5.92,
    "line": 0.222,
    "finger_px": 7.2
   },
   "wrist z-": {
    "px": 1393,
    "L10": 23.7,
    "L50": 63.6,
    "L90": 73.9,
    "span": 50.2,
    "chroma": 43.0,
    "hue": 71.2,
    "gleam_pct": 1.4,
    "clipped_pct": 0.0,
    "grain": 3.25
   },
   "fist minus wrist": {
    "L50": -7.8,
    "span": -10.0,
    "chroma": 1.8,
    "hue": -2.5,
    "gleam_pct": -1.2,
    "grain": 5.99
   }
  },
  "t2": {
   "fist": {
    "px": 1901,
    "L10": 38.2,
    "L50": 62.2,
    "L90": 75.1,
    "span": 36.9,
    "chroma": 46.1,
    "hue": 70.8,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 8.56
   },
   "wrist": {
    "px": 3115,
    "L10": 31.4,
    "L50": 58.4,
    "L90": 86.9,
    "span": 55.5,
    "chroma": 44.7,
    "hue": 71.6,
    "gleam_pct": 11.4,
    "clipped_pct": 0.0,
    "grain": 3.15
   },
   "fist z+": {
    "px": 554,
    "L10": 49.2,
    "L50": 67.0,
    "L90": 77.1,
    "span": 27.9,
    "chroma": 47.4,
    "hue": 72.7,
    "gleam_pct": 0.4,
    "clipped_pct": 0.0,
    "grain": 8.32,
    "ridge": 7.04,
    "line": 0.356,
    "finger_px": 5.9
   },
   "wrist z+": {
    "px": 36,
    "L10": 44.8,
    "L50": 53.9,
    "L90": 58.5,
    "span": 13.7,
    "chroma": 44.8,
    "hue": 71.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.26
   },
   "fist z-": {
    "px": 1347,
    "L10": 36.6,
    "L50": 59.7,
    "L90": 73.5,
    "span": 37.0,
    "chroma": 45.6,
    "hue": 69.9,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 8.64,
    "ridge": 5.24,
    "line": 0.014,
    "finger_px": 9.2
   },
   "wrist z-": {
    "px": 3079,
    "L10": 31.2,
    "L50": 58.7,
    "L90": 87.1,
    "span": 55.8,
    "chroma": 44.7,
    "hue": 71.6,
    "gleam_pct": 11.5,
    "clipped_pct": 0.0,
    "grain": 3.15
   },
   "fist minus wrist": {
    "L50": 3.8,
    "span": -18.6,
    "chroma": 1.4,
    "hue": -0.8,
    "gleam_pct": -11.3,
    "grain": 5.41
   }
  }
 }
}
```

`r33_fist_Fplain.json`

```
{
 "Fplain": {
  "masks_from": "shape33/F3/king_left1.glb",
  "p2": {
   "fist": {
    "px": 1441,
    "L10": 33.8,
    "L50": 57.4,
    "L90": 75.1,
    "span": 41.3,
    "chroma": 44.2,
    "hue": 69.9,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 6.96
   },
   "wrist": {
    "px": 1466,
    "L10": 16.6,
    "L50": 63.0,
    "L90": 80.7,
    "span": 64.1,
    "chroma": 40.4,
    "hue": 71.6,
    "gleam_pct": 5.6,
    "clipped_pct": 0.0,
    "grain": 4.05
   },
   "fist z+": {
    "px": 626,
    "L10": 50.6,
    "L50": 68.2,
    "L90": 79.0,
    "span": 28.3,
    "chroma": 46.3,
    "hue": 74.5,
    "gleam_pct": 0.6,
    "clipped_pct": 0.0,
    "grain": 6.94,
    "ridge": 5.88,
    "line": 0.477,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 46.8,
    "L50": 57.5,
    "L90": 68.3,
    "span": 21.5,
    "chroma": 53.4,
    "hue": 69.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.86
   },
   "fist z-": {
    "px": 815,
    "L10": 31.2,
    "L50": 46.1,
    "L90": 66.2,
    "span": 34.9,
    "chroma": 42.6,
    "hue": 66.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 6.93,
    "ridge": 7.19,
    "line": 0.349,
    "finger_px": 7.1
   },
   "wrist z-": {
    "px": 1310,
    "L10": 15.3,
    "L50": 64.3,
    "L90": 81.4,
    "span": 66.1,
    "chroma": 38.9,
    "hue": 72.0,
    "gleam_pct": 6.3,
    "clipped_pct": 0.0,
    "grain": 4.24
   },
   "fist minus wrist": {
    "L50": -5.6,
    "span": -22.8,
    "chroma": 3.8,
    "hue": -1.7,
    "gleam_pct": -5.3,
    "grain": 2.91
   }
  },
  "t1": {
   "fist": {
    "px": 1466,
    "L10": 38.6,
    "L50": 61.5,
    "L90": 75.2,
    "span": 36.6,
    "chroma": 46.0,
    "hue": 71.1,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 7.28
   },
   "wrist": {
    "px": 1474,
    "L10": 24.0,
    "L50": 64.1,
    "L90": 73.8,
    "span": 49.7,
    "chroma": 43.6,
    "hue": 71.4,
    "gleam_pct": 1.3,
    "clipped_pct": 0.0,
    "grain": 3.2
   },
   "fist z+": {
    "px": 632,
    "L10": 49.8,
    "L50": 67.9,
    "L90": 77.7,
    "span": 27.9,
    "chroma": 47.2,
    "hue": 74.1,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 7.03,
    "ridge": 7.59,
    "line": 0.428,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 60.1,
    "L50": 65.8,
    "L90": 69.8,
    "span": 9.7,
    "chroma": 53.8,
    "hue": 74.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.02
   },
   "fist z-": {
    "px": 834,
    "L10": 35.3,
    "L50": 55.6,
    "L90": 70.1,
    "span": 34.8,
    "chroma": 45.1,
    "hue": 68.7,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 7.43,
    "ridge": 6.11,
    "line": 0.288,
    "finger_px": 7.2
   },
   "wrist z-": {
    "px": 1393,
    "L10": 23.7,
    "L50": 63.6,
    "L90": 73.9,
    "span": 50.2,
    "chroma": 43.0,
    "hue": 71.2,
    "gleam_pct": 1.4,
    "clipped_pct": 0.0,
    "grain": 3.25
   },
   "fist minus wrist": {
    "L50": -2.6,
    "span": -13.1,
    "chroma": 2.4,
    "hue": -0.3,
    "gleam_pct": -1.1,
    "grain": 4.08
   }
  }
 }
}
```

`r33_fist_clayC.json`

```
{
 "Cclay": {
  "masks_from": "shape27/C/king_left1.glb",
  "p2": {
   "fist": {
    "px": 2623,
    "L10": 71.4,
    "L50": 76.1,
    "L90": 80.9,
    "span": 9.5,
    "chroma": 20.2,
    "hue": 62.4,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 3.79
   },
   "wrist": {
    "px": 1473,
    "L10": 72.1,
    "L50": 75.2,
    "L90": 77.6,
    "span": 5.5,
    "chroma": 19.8,
    "hue": 60.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.41
   },
   "fist z+": {
    "px": 1286,
    "L10": 74.0,
    "L50": 76.6,
    "L90": 82.6,
    "span": 8.6,
    "chroma": 20.3,
    "hue": 63.1,
    "gleam_pct": 0.3,
    "clipped_pct": 0.0,
    "grain": 1.94,
    "ridge": 2.0,
    "line": 0.571,
    "finger_px": 9.0
   },
   "wrist z+": {
    "px": 156,
    "L10": 75.7,
    "L50": 76.3,
    "L90": 76.7,
    "span": 1.0,
    "chroma": 20.2,
    "hue": 65.0,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.28
   },
   "fist z-": {
    "px": 1337,
    "L10": 70.1,
    "L50": 75.0,
    "L90": 79.8,
    "span": 9.7,
    "chroma": 20.1,
    "hue": 61.6,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 4.84,
    "ridge": 8.04,
    "line": 0.2,
    "finger_px": 9.1
   },
   "wrist z-": {
    "px": 1317,
    "L10": 72.1,
    "L50": 75.1,
    "L90": 77.8,
    "span": 5.8,
    "chroma": 19.8,
    "hue": 60.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.54
   },
   "fist minus wrist": {
    "L50": 0.9,
    "span": 4.0,
    "chroma": 0.4,
    "hue": 1.7,
    "gleam_pct": 0.2,
    "grain": 1.38
   }
  },
  "t1": {
   "fist": {
    "px": 2607,
    "L10": 73.6,
    "L50": 78.4,
    "L90": 81.8,
    "span": 8.2,
    "chroma": 20.8,
    "hue": 65.6,
    "gleam_pct": 0.1,
    "clipped_pct": 0.0,
    "grain": 2.42
   },
   "wrist": {
    "px": 1522,
    "L10": 73.6,
    "L50": 76.9,
    "L90": 77.6,
    "span": 4.0,
    "chroma": 20.7,
    "hue": 63.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.57
   },
   "fist z+": {
    "px": 1267,
    "L10": 75.4,
    "L50": 78.2,
    "L90": 82.8,
    "span": 7.4,
    "chroma": 21.6,
    "hue": 66.5,
    "gleam_pct": 0.2,
    "clipped_pct": 0.0,
    "grain": 1.77,
    "ridge": 1.71,
    "line": 0.405,
    "finger_px": 8.9
   },
   "wrist z+": {
    "px": 81,
    "L10": 78.7,
    "L50": 78.8,
    "L90": 78.8,
    "span": 0.1,
    "chroma": 21.6,
    "hue": 69.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.29
   },
   "fist z-": {
    "px": 1340,
    "L10": 72.5,
    "L50": 78.8,
    "L90": 81.4,
    "span": 8.9,
    "chroma": 20.1,
    "hue": 64.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.88,
    "ridge": 5.91,
    "line": 0.448,
    "finger_px": 9.2
   },
   "wrist z-": {
    "px": 1441,
    "L10": 73.5,
    "L50": 76.8,
    "L90": 77.5,
    "span": 4.0,
    "chroma": 20.6,
    "hue": 63.1,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.61
   },
   "fist minus wrist": {
    "L50": 1.5,
    "span": 4.2,
    "chroma": 0.1,
    "hue": 2.1,
    "gleam_pct": 0.1,
    "grain": 0.85
   }
  }
 }
}
```

`r33_fist_clayF.json`

```
{
 "Fclay": {
  "masks_from": "shape33/F3/king_left1.glb",
  "p2": {
   "fist": {
    "px": 1441,
    "L10": 68.2,
    "L50": 75.4,
    "L90": 80.2,
    "span": 12.0,
    "chroma": 21.2,
    "hue": 62.6,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 4.97
   },
   "wrist": {
    "px": 1466,
    "L10": 72.1,
    "L50": 75.2,
    "L90": 77.6,
    "span": 5.5,
    "chroma": 19.9,
    "hue": 60.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.41
   },
   "fist z+": {
    "px": 626,
    "L10": 69.1,
    "L50": 76.3,
    "L90": 82.2,
    "span": 13.1,
    "chroma": 21.6,
    "hue": 63.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.58,
    "ridge": 2.16,
    "line": 0.519,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 75.7,
    "L50": 76.3,
    "L90": 76.7,
    "span": 1.0,
    "chroma": 20.2,
    "hue": 65.0,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.28
   },
   "fist z-": {
    "px": 815,
    "L10": 67.3,
    "L50": 73.7,
    "L90": 79.5,
    "span": 12.1,
    "chroma": 20.9,
    "hue": 61.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.69,
    "ridge": 8.06,
    "line": 0.21,
    "finger_px": 7.1
   },
   "wrist z-": {
    "px": 1310,
    "L10": 72.1,
    "L50": 75.1,
    "L90": 77.7,
    "span": 5.7,
    "chroma": 19.8,
    "hue": 60.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.54
   },
   "fist minus wrist": {
    "L50": 0.2,
    "span": 6.5,
    "chroma": 1.3,
    "hue": 1.9,
    "gleam_pct": 0.0,
    "grain": 2.56
   }
  },
  "t1": {
   "fist": {
    "px": 1466,
    "L10": 71.2,
    "L50": 77.9,
    "L90": 81.8,
    "span": 10.5,
    "chroma": 21.9,
    "hue": 66.0,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.99
   },
   "wrist": {
    "px": 1474,
    "L10": 73.5,
    "L50": 76.9,
    "L90": 77.6,
    "span": 4.1,
    "chroma": 20.8,
    "hue": 63.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.58
   },
   "fist z+": {
    "px": 632,
    "L10": 71.5,
    "L50": 78.2,
    "L90": 82.6,
    "span": 11.0,
    "chroma": 22.8,
    "hue": 66.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.3,
    "ridge": 1.86,
    "line": 0.477,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 78.7,
    "L50": 78.8,
    "L90": 78.8,
    "span": 0.1,
    "chroma": 21.6,
    "hue": 69.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.29
   },
   "fist z-": {
    "px": 834,
    "L10": 71.1,
    "L50": 77.7,
    "L90": 81.4,
    "span": 10.2,
    "chroma": 21.2,
    "hue": 65.4,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.72,
    "ridge": 5.64,
    "line": 0.582,
    "finger_px": 7.2
   },
   "wrist z-": {
    "px": 1393,
    "L10": 73.4,
    "L50": 76.8,
    "L90": 77.5,
    "span": 4.1,
    "chroma": 20.8,
    "hue": 63.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.62
   },
   "fist minus wrist": {
    "L50": 1.0,
    "span": 6.4,
    "chroma": 1.1,
    "hue": 2.3,
    "gleam_pct": 0.0,
    "grain": 1.41
   }
  }
 }
}
```

`r33_fist_clayTd.json`

```
{
 "Tdclay": {
  "masks_from": "shape31/WH3e/king_left1.glb",
  "p2": {
   "fist": {
    "px": 1238,
    "L10": 68.3,
    "L50": 75.2,
    "L90": 80.3,
    "span": 11.9,
    "chroma": 21.4,
    "hue": 62.5,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 4.44
   },
   "wrist": {
    "px": 1466,
    "L10": 72.1,
    "L50": 75.2,
    "L90": 77.6,
    "span": 5.5,
    "chroma": 19.9,
    "hue": 60.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.41
   },
   "fist z+": {
    "px": 626,
    "L10": 69.1,
    "L50": 76.3,
    "L90": 82.2,
    "span": 13.1,
    "chroma": 21.6,
    "hue": 63.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.58,
    "ridge": 2.16,
    "line": 0.519,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 156,
    "L10": 75.7,
    "L50": 76.3,
    "L90": 76.7,
    "span": 1.0,
    "chroma": 20.2,
    "hue": 65.0,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.28
   },
   "fist z-": {
    "px": 612,
    "L10": 67.3,
    "L50": 72.6,
    "L90": 79.4,
    "span": 12.1,
    "chroma": 21.2,
    "hue": 61.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 5.05,
    "ridge": 7.41,
    "line": 0.435,
    "finger_px": 6.2
   },
   "wrist z-": {
    "px": 1310,
    "L10": 72.1,
    "L50": 75.1,
    "L90": 77.7,
    "span": 5.7,
    "chroma": 19.8,
    "hue": 60.2,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.54
   },
   "fist minus wrist": {
    "L50": 0.0,
    "span": 6.4,
    "chroma": 1.5,
    "hue": 1.8,
    "gleam_pct": 0.0,
    "grain": 2.03
   }
  },
  "t1": {
   "fist": {
    "px": 1267,
    "L10": 71.2,
    "L50": 77.5,
    "L90": 81.8,
    "span": 10.6,
    "chroma": 22.1,
    "hue": 65.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.92
   },
   "wrist": {
    "px": 1474,
    "L10": 73.5,
    "L50": 76.9,
    "L90": 77.6,
    "span": 4.1,
    "chroma": 20.8,
    "hue": 63.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.58
   },
   "fist z+": {
    "px": 632,
    "L10": 71.5,
    "L50": 78.2,
    "L90": 82.6,
    "span": 11.0,
    "chroma": 22.8,
    "hue": 66.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 3.3,
    "ridge": 1.86,
    "line": 0.477,
    "finger_px": 6.3
   },
   "wrist z+": {
    "px": 81,
    "L10": 78.7,
    "L50": 78.8,
    "L90": 78.8,
    "span": 0.1,
    "chroma": 21.6,
    "hue": 69.7,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 0.29
   },
   "fist z-": {
    "px": 635,
    "L10": 71.1,
    "L50": 76.5,
    "L90": 81.5,
    "span": 10.4,
    "chroma": 21.4,
    "hue": 64.8,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 2.47,
    "ridge": 2.02,
    "line": 0.343,
    "finger_px": 6.3
   },
   "wrist z-": {
    "px": 1393,
    "L10": 73.4,
    "L50": 76.8,
    "L90": 77.5,
    "span": 4.1,
    "chroma": 20.8,
    "hue": 63.3,
    "gleam_pct": 0.0,
    "clipped_pct": 0.0,
    "grain": 1.62
   },
   "fist minus wrist": {
    "L50": 0.6,
    "span": 6.5,
    "chroma": 1.3,
    "hue": 2.1,
    "gleam_pct": 0.0,
    "grain": 1.34
   }
  }
 }
}
```

## How much of the far hand is seen and what hides it (MEASURED from the shapes; `seen33.py`, `hide33.py`)

```
p2 far fist free 1407.7 px, hidden 609.1 px: {"skin": 325.1, "far wrist piece: piece of 336 points at (-3.38, -0.77, -75.43)": 284.1}
t1 far fist free 1189.2 px, hidden 356.7 px: {"skin": 84.2, "far wrist piece: piece of 292 points at (-3.47, -0.84, -75.45)": 0.1, "far wrist piece: piece of 336 points at (-3.38, -0.77, -75.43)": 272.4}
p2 far fist free 1620.0 px, hidden 617.6 px: {"skin": 325.1, "far wrist piece: piece of 336 points at (-3.38, -0.77, -75.43)": 292.5}
t1 far fist free 1391.5 px, hidden 366.8 px: {"skin": 84.2, "far wrist piece: piece of 292 points at (-3.47, -0.84, -75.45)": 0.1, "far wrist piece: piece of 336 points at (-3.38, -0.77, -75.43)": 282.5}
```

## Baked torch light on the fists (MEASURED; `lm33.py`, `lmstill33.py`, `lmdir33.py`)

`r33_lm.json`

```
{
 "sheets": [
  "fires_left2_king1.png",
  "fires_left3_king1.png",
  "fires_left4_king1.png",
  "fires_right2_king1.png",
  "fires_right3_king1.png"
 ],
 "R25 installed": {
  "far fist": {
   "points": 3188,
   "baked_light_q10_50_90": [
    0.43,
    1.176,
    1.945
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.026,
    0.092,
    0.006,
    0.039,
    0.011
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist": {
   "points": 3188,
   "baked_light_q10_50_90": [
    0.675,
    0.921,
    2.063
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.84,
    0.049,
    0.003,
    0.034,
    0.006
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "far fist, up-tilted (normal up > 0.3)": {
   "points": 1092,
   "baked_light_q10_50_90": [
    0.305,
    0.815,
    1.372
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.632,
    0.054,
    0.003,
    0.038,
    0.01
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.921
   ]
  },
  "near fist, up-tilted (normal up > 0.3)": {
   "points": 865,
   "baked_light_q10_50_90": [
    1.071,
    1.979,
    2.766
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.779,
    0.121,
    0.008,
    0.051,
    0.009
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.914
   ]
  },
  "far fist, not up-tilted": {
   "points": 2096,
   "baked_light_q10_50_90": [
    0.562,
    1.344,
    1.999
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.129,
    0.102,
    0.006,
    0.039,
    0.011
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist, not up-tilted": {
   "points": 2323,
   "baked_light_q10_50_90": [
    0.669,
    0.849,
    1.503
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.77,
    0.046,
    0.002,
    0.022,
    0.004
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "skin within 0.12 m of the far fist": {
   "points": 216,
   "baked_light_q10_50_90": [
    0.667,
    0.875,
    1.066
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.802,
    0.021,
    0.001,
    0.042,
    0.007
   ],
   "uv1_box": [
    0.0,
    0.295,
    0.902,
    0.984
   ]
  },
  "skin within 0.12 m of the near fist": {
   "points": 382,
   "baked_light_q10_50_90": [
    0.644,
    0.654,
    0.679
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.601,
    0.007,
    0.0,
    0.038,
    0.006
   ],
   "uv1_box": [
    0.0,
    0.1,
    0.736,
    0.993
   ]
  },
  "all skin": {
   "points": 14279,
   "baked_light_q10_50_90": [
    0.0,
    0.39,
    0.87
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.172,
   "median_per_torch": [
    0.337,
    0.007,
    0.0,
    0.026,
    0.005
   ],
   "uv1_box": [
    0.0,
    0.0,
    1.0,
    1.0
   ]
  }
 },
 "R32": {
  "far fist": {
   "points": 4686,
   "baked_light_q10_50_90": [
    0.43,
    1.158,
    1.945
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.012,
    0.091,
    0.006,
    0.039,
    0.011
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist": {
   "points": 4795,
   "baked_light_q10_50_90": [
    0.669,
    0.919,
    2.063
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.84,
    0.049,
    0.003,
    0.031,
    0.006
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "far fist, up-tilted (normal up > 0.3)": {
   "points": 1720,
   "baked_light_q10_50_90": [
    0.305,
    0.74,
    1.395
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.618,
    0.053,
    0.003,
    0.038,
    0.01
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist, up-tilted (normal up > 0.3)": {
   "points": 1474,
   "baked_light_q10_50_90": [
    0.956,
    1.954,
    2.766
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.748,
    0.114,
    0.008,
    0.046,
    0.007
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.924
   ]
  },
  "far fist, not up-tilted": {
   "points": 2966,
   "baked_light_q10_50_90": [
    0.611,
    1.343,
    1.985
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.129,
    0.102,
    0.006,
    0.04,
    0.012
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist, not up-tilted": {
   "points": 3321,
   "baked_light_q10_50_90": [
    0.653,
    0.837,
    1.445
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.758,
    0.046,
    0.002,
    0.022,
    0.004
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "skin within 0.12 m of the far fist": {
   "points": 146,
   "baked_light_q10_50_90": [
    0.661,
    0.764,
    0.932
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.699,
    0.019,
    0.001,
    0.037,
    0.007
   ],
   "uv1_box": [
    0.0,
    0.141,
    0.902,
    0.987
   ]
  },
  "skin within 0.12 m of the near fist": {
   "points": 378,
   "baked_light_q10_50_90": [
    0.643,
    0.654,
    0.688
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.601,
    0.007,
    0.0,
    0.038,
    0.006
   ],
   "uv1_box": [
    0.0,
    0.1,
    0.84,
    0.993
   ]
  },
  "all skin": {
   "points": 14279,
   "baked_light_q10_50_90": [
    0.0,
    0.39,
    0.87
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.172,
   "median_per_torch": [
    0.337,
    0.007,
    0.0,
    0.026,
    0.005
   ],
   "uv1_box": [
    0.0,
    0.0,
    1.0,
    1.0
   ]
  }
 },
 "F": {
  "far fist": {
   "points": 4686,
   "baked_light_q10_50_90": [
    0.43,
    1.158,
    1.945
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.012,
    0.091,
    0.006,
    0.039,
    0.011
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist": {
   "points": 4795,
   "baked_light_q10_50_90": [
    0.669,
    0.919,
    2.063
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.84,
    0.049,
    0.003,
    0.031,
    0.006
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "far fist, up-tilted (normal up > 0.3)": {
   "points": 1725,
   "baked_light_q10_50_90": [
    0.305,
    0.718,
    1.372
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.615,
    0.053,
    0.003,
    0.038,
    0.01
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist, up-tilted (normal up > 0.3)": {
   "points": 1474,
   "baked_light_q10_50_90": [
    0.956,
    1.954,
    2.766
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.748,
    0.114,
    0.008,
    0.046,
    0.007
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.924
   ]
  },
  "far fist, not up-tilted": {
   "points": 2961,
   "baked_light_q10_50_90": [
    0.592,
    1.344,
    1.985
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    1.131,
    0.102,
    0.006,
    0.039,
    0.012
   ],
   "uv1_box": [
    0.42,
    0.908,
    0.431,
    0.925
   ]
  },
  "near fist, not up-tilted": {
   "points": 3321,
   "baked_light_q10_50_90": [
    0.653,
    0.837,
    1.445
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.758,
    0.046,
    0.002,
    0.022,
    0.004
   ],
   "uv1_box": [
    0.381,
    0.908,
    0.392,
    0.925
   ]
  },
  "skin within 0.12 m of the far fist": {
   "points": 124,
   "baked_light_q10_50_90": [
    0.661,
    0.759,
    0.879
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.696,
    0.019,
    0.001,
    0.036,
    0.006
   ],
   "uv1_box": [
    0.0,
    0.141,
    0.902,
    0.985
   ]
  },
  "skin within 0.12 m of the near fist": {
   "points": 384,
   "baked_light_q10_50_90": [
    0.644,
    0.654,
    0.69
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.0,
   "median_per_torch": [
    0.601,
    0.007,
    0.0,
    0.038,
    0.006
   ],
   "uv1_box": [
    0.0,
    0.1,
    0.84,
    0.993
   ]
  },
  "all skin": {
   "points": 14279,
   "baked_light_q10_50_90": [
    0.0,
    0.39,
    0.87
   ],
   "share_of_points_with_no_baked_light (< 0.002)": 0.172,
   "median_per_torch": [
    0.337,
    0.007,
    0.0,
    0.026,
    0.005
   ],
   "uv1_box": [
    0.0,
    0.0,
    1.0,
    1.0
   ]
  }
 }
}
```

`r33_lmstill.json`

```
{
 "C": {
  "p2": {
   "far fist": {
    "px": 1633,
    "baked_light_median": 0.772,
    "thirds_bounds": [
     0.659,
     0.909
    ],
    "L50_low_third": 35.2,
    "L50_middle_third": 42.7,
    "L50_high_third": 56.8,
    "rank_correlation": 0.67
   },
   "near fist": {
    "px": 1636,
    "baked_light_median": 0.925,
    "thirds_bounds": [
     0.85,
     1.158
    ],
    "L50_low_third": 45.9,
    "L50_middle_third": 51.0,
    "L50_high_third": 57.7,
    "rank_correlation": 0.51
   }
  },
  "t1": {
   "far fist": {
    "px": 1611,
    "baked_light_median": 0.867,
    "thirds_bounds": [
     0.778,
     0.981
    ],
    "L50_low_third": 38.9,
    "L50_middle_third": 53.1,
    "L50_high_third": 58.7,
    "rank_correlation": 0.63
   },
   "near fist": {
    "px": 1460,
    "baked_light_median": 0.887,
    "thirds_bounds": [
     0.826,
     1.131
    ],
    "L50_low_third": 49.4,
    "L50_middle_third": 53.6,
    "L50_high_third": 58.5,
    "rank_correlation": 0.24
   }
  },
  "t2": {
   "far fist": {
    "px": 2411,
    "baked_light_median": 0.958,
    "thirds_bounds": [
     0.859,
     1.134
    ],
    "L50_low_third": 43.6,
    "L50_middle_third": 61.8,
    "L50_high_third": 61.5,
    "rank_correlation": 0.54
   },
   "near fist": {
    "px": 1663,
    "baked_light_median": 0.891,
    "thirds_bounds": [
     0.825,
     1.116
    ],
    "L50_low_third": 52.9,
    "L50_middle_third": 54.2,
    "L50_high_third": 59.2,
    "rank_correlation": 0.19
   }
  }
 },
 "Fplain": {
  "p2": {
   "far fist": {
    "px": 1053,
    "baked_light_median": 0.836,
    "thirds_bounds": [
     0.72,
     0.929
    ],
    "L50_low_third": 36.2,
    "L50_middle_third": 46.3,
    "L50_high_third": 58.5,
    "rank_correlation": 0.5
   },
   "near fist": {
    "px": 884,
    "baked_light_median": 0.972,
    "thirds_bounds": [
     0.844,
     1.187
    ],
    "L50_low_third": 57.0,
    "L50_middle_third": 69.4,
    "L50_high_third": 70.7,
    "rank_correlation": 0.39
   }
  },
  "t1": {
   "far fist": {
    "px": 1066,
    "baked_light_median": 0.898,
    "thirds_bounds": [
     0.821,
     1.04
    ],
    "L50_low_third": 41.7,
    "L50_middle_third": 57.6,
    "L50_high_third": 63.3,
    "rank_correlation": 0.44
   },
   "near fist": {
    "px": 770,
    "baked_light_median": 0.92,
    "thirds_bounds": [
     0.852,
     1.166
    ],
    "L50_low_third": 61.8,
    "L50_middle_third": 66.7,
    "L50_high_third": 67.9,
    "rank_correlation": 0.18
   }
  }
 },
 "F": {
  "p2": {
   "far fist": {
    "px": 1053,
    "baked_light_median": 0.836,
    "thirds_bounds": [
     0.72,
     0.929
    ],
    "L50_low_third": 34.5,
    "L50_middle_third": 41.8,
    "L50_high_third": 55.6,
    "rank_correlation": 0.46
   },
   "near fist": {
    "px": 884,
    "baked_light_median": 0.972,
    "thirds_bounds": [
     0.844,
     1.187
    ],
    "L50_low_third": 53.1,
    "L50_middle_third": 67.3,
    "L50_high_third": 66.5,
    "rank_correlation": 0.32
   }
  },
  "t1": {
   "far fist": {
    "px": 1066,
    "baked_light_median": 0.898,
    "thirds_bounds": [
     0.821,
     1.04
    ],
    "L50_low_third": 38.1,
    "L50_middle_third": 53.5,
    "L50_high_third": 60.8,
    "rank_correlation": 0.46
   },
   "near fist": {
    "px": 770,
    "baked_light_median": 0.92,
    "thirds_bounds": [
     0.852,
     1.166
    ],
    "L50_low_third": 56.0,
    "L50_middle_third": 63.8,
    "L50_high_third": 63.2,
    "rank_correlation": 0.13
   }
  },
  "t2": {
   "far fist": {
    "px": 1621,
    "baked_light_median": 1.041,
    "thirds_bounds": [
     0.93,
     1.18
    ],
    "L50_low_third": 45.8,
    "L50_middle_third": 63.3,
    "L50_high_third": 64.5,
    "rank_correlation": 0.38
   },
   "near fist": {
    "px": 699,
    "baked_light_median": 1.044,
    "thirds_bounds": [
     0.869,
     1.226
    ],
    "L50_low_third": 60.8,
    "L50_middle_third": 63.4,
    "L50_high_third": 68.2,
    "rank_correlation": 0.17
   }
  }
 },
 "Td": {
  "p2": {
   "far fist": {
    "px": 834,
    "baked_light_median": 0.82,
    "thirds_bounds": [
     0.685,
     0.918
    ],
    "L50_low_third": 33.6,
    "L50_middle_third": 41.2,
    "L50_high_third": 56.0,
    "rank_correlation": 0.55
   },
   "near fist": {
    "px": 884,
    "baked_light_median": 0.972,
    "thirds_bounds": [
     0.844,
     1.187
    ],
    "L50_low_third": 53.0,
    "L50_middle_third": 67.2,
    "L50_high_third": 66.5,
    "rank_correlation": 0.32
   }
  },
  "t1": {
   "far fist": {
    "px": 860,
    "baked_light_median": 0.851,
    "thirds_bounds": [
     0.776,
     0.981
    ],
    "L50_low_third": 36.6,
    "L50_middle_third": 55.0,
    "L50_high_third": 60.3,
    "rank_correlation": 0.5
   },
   "near fist": {
    "px": 770,
    "baked_light_median": 0.92,
    "thirds_bounds": [
     0.852,
     1.166
    ],
    "L50_low_third": 56.0,
    "L50_middle_third": 63.8,
    "L50_high_third": 63.2,
    "rank_correlation": 0.13
   }
  },
  "t2": {
   "far fist": {
    "px": 1422,
    "baked_light_median": 0.957,
    "thirds_bounds": [
     0.851,
     1.148
    ],
    "L50_low_third": 42.7,
    "L50_middle_third": 62.1,
    "L50_high_third": 65.4,
    "rank_correlation": 0.45
   },
   "near fist": {
    "px": 699,
    "baked_light_median": 1.044,
    "thirds_bounds": [
     0.869,
     1.226
    ],
    "L50_low_third": 60.8,
    "L50_middle_third": 63.4,
    "L50_high_third": 68.2,
    "rank_correlation": 0.17
   }
  }
 }
}
```

`r33_lmdir.json`

```
{
 "torch_left_2": [
  -3.4,
  -1.0,
  -77.35
 ],
 "R25 installed": {
  "far fist, up-tilted": {
   "points": 1092,
   "centre": [
    -3.356,
    -0.629,
    -75.57
   ],
   "distance_to_torch_m": 1.81,
   "share_turned_away": 0.67,
   "cosine_median": -0.27,
   "direct_term_median": 0.0,
   "baked_median": 0.815,
   "baked_median_where_facing": 0.841,
   "baked_median_where_turned_away": 0.689
  },
  "far fist, rest": {
   "points": 2096,
   "centre": [
    -3.361,
    -0.685,
    -75.57
   ],
   "distance_to_torch_m": 1.81,
   "share_turned_away": 0.49,
   "cosine_median": 0.01,
   "direct_term_median": 0.002,
   "baked_median": 1.344,
   "baked_median_where_facing": 1.422,
   "baked_median_where_turned_away": 1.158
  },
  "near fist, up-tilted": {
   "points": 865,
   "centre": [
    -3.556,
    -0.604,
    -75.221
   ],
   "distance_to_torch_m": 2.18,
   "share_turned_away": 0.6,
   "cosine_median": -0.12,
   "direct_term_median": 0.0,
   "baked_median": 1.979,
   "baked_median_where_facing": 2.046,
   "baked_median_where_turned_away": 1.712
  },
  "near fist, rest": {
   "points": 2323,
   "centre": [
    -3.557,
    -0.673,
    -75.232
   ],
   "distance_to_torch_m": 2.16,
   "share_turned_away": 0.4,
   "cosine_median": 0.13,
   "direct_term_median": 0.028,
   "baked_median": 0.849,
   "baked_median_where_facing": 0.911,
   "baked_median_where_turned_away": 0.816
  }
 },
 "R32": {
  "far fist, up-tilted": {
   "points": 1720,
   "centre": [
    -3.329,
    -0.675,
    -75.536
   ],
   "distance_to_torch_m": 1.84,
   "share_turned_away": 0.69,
   "cosine_median": -0.26,
   "direct_term_median": 0.0,
   "baked_median": 0.74,
   "baked_median_where_facing": 0.841,
   "baked_median_where_turned_away": 0.689
  },
  "far fist, rest": {
   "points": 2966,
   "centre": [
    -3.339,
    -0.713,
    -75.535
   ],
   "distance_to_torch_m": 1.83,
   "share_turned_away": 0.46,
   "cosine_median": 0.12,
   "direct_term_median": 0.035,
   "baked_median": 1.343,
   "baked_median_where_facing": 1.395,
   "baked_median_where_turned_away": 1.17
  },
  "near fist, up-tilted": {
   "points": 1474,
   "centre": [
    -3.54,
    -0.661,
    -75.248
   ],
   "distance_to_torch_m": 2.14,
   "share_turned_away": 0.5,
   "cosine_median": -0.0,
   "direct_term_median": 0.0,
   "baked_median": 1.954,
   "baked_median_where_facing": 2.009,
   "baked_median_where_turned_away": 1.712
  },
  "near fist, rest": {
   "points": 3321,
   "centre": [
    -3.545,
    -0.705,
    -75.256
   ],
   "distance_to_torch_m": 2.13,
   "share_turned_away": 0.44,
   "cosine_median": 0.12,
   "direct_term_median": 0.026,
   "baked_median": 0.837,
   "baked_median_where_facing": 0.849,
   "baked_median_where_turned_away": 0.837
  }
 },
 "F": {
  "far fist, up-tilted": {
   "points": 1725,
   "centre": [
    -3.319,
    -0.671,
    -75.545
   ],
   "distance_to_torch_m": 1.83,
   "share_turned_away": 0.71,
   "cosine_median": -0.3,
   "direct_term_median": 0.0,
   "baked_median": 0.718,
   "baked_median_where_facing": 0.841,
   "baked_median_where_turned_away": 0.689
  },
  "far fist, rest": {
   "points": 2961,
   "centre": [
    -3.331,
    -0.71,
    -75.543
   ],
   "distance_to_torch_m": 1.83,
   "share_turned_away": 0.45,
   "cosine_median": 0.12,
   "direct_term_median": 0.036,
   "baked_median": 1.344,
   "baked_median_where_facing": 1.432,
   "baked_median_where_turned_away": 1.156
  },
  "near fist, up-tilted": {
   "points": 1474,
   "centre": [
    -3.54,
    -0.661,
    -75.248
   ],
   "distance_to_torch_m": 2.14,
   "share_turned_away": 0.5,
   "cosine_median": -0.0,
   "direct_term_median": 0.0,
   "baked_median": 1.954,
   "baked_median_where_facing": 2.009,
   "baked_median_where_turned_away": 1.712
  },
  "near fist, rest": {
   "points": 3321,
   "centre": [
    -3.545,
    -0.705,
    -75.256
   ],
   "distance_to_torch_m": 2.13,
   "share_turned_away": 0.44,
   "cosine_median": 0.12,
   "direct_term_median": 0.026,
   "baked_median": 0.837,
   "baked_median_where_facing": 0.849,
   "baked_median_where_turned_away": 0.837
  }
 }
}
```

## Light test Flit (TEST ONLY): the tool's own read-back, and the far hand's pixels grouped by the baked light they held before

```
{
 "what": "TEST ONLY: far fist reads the near fist's baked light at the mirrored place",
 "src": "out/work/king1/shape33/F3M2/king_left1.glb",
 "src_sha256": "aaa580dc5215b656db0fefc34f050c692960be1698b5f8c23dd6c26fbef495a9",
 "out": "out/work/king1/shape33/Flit/king_left1.glb",
 "out_sha256": "1db9b432da5593b77346d9ec57ee7d5a56d42b017654186cfa007fec133201e3",
 "out_bytes": 4006252,
 "points_before": 39166,
 "points_after": 57442,
 "far_fist_triangles_relit": 6092,
 "near_fist_triangles": 6092,
 "mirror_normal": [
  -0.598,
  0.011,
  0.801
 ],
 "mirror_through": [
  -3.435,
  -0.694,
  -75.399
 ],
 "distance_to_matched_near_triangle_mm_q50_q90_max": [
  8.9,
  26.0,
  72.7
 ],
 "first_points_equal_bytes_every_attribute": true,
 "triangle_corners_equal_but_second_uv": true,
 "triangles_outside_far_fist_equal": true,
 "second_uv_equal_outside_far_fist": true,
 "other_pieces_equal": true
}
```

`r33_lmstill_Flit.json`

```
{
 "Flit": {
  "p2": {
   "far fist": {
    "px": 1053,
    "baked_light_median": 0.836,
    "thirds_bounds": [
     0.72,
     0.929
    ],
    "L50_low_third": 53.5,
    "L50_middle_third": 50.3,
    "L50_high_third": 50.9,
    "rank_correlation": -0.17
   },
   "near fist": {
    "px": 884,
    "baked_light_median": 0.972,
    "thirds_bounds": [
     0.844,
     1.187
    ],
    "L50_low_third": 53.1,
    "L50_middle_third": 67.3,
    "L50_high_third": 66.5,
    "rank_correlation": 0.32
   }
  },
  "t1": {
   "far fist": {
    "px": 1066,
    "baked_light_median": 0.898,
    "thirds_bounds": [
     0.821,
     1.04
    ],
    "L50_low_third": 56.0,
    "L50_middle_third": 55.1,
    "L50_high_third": 53.7,
    "rank_correlation": -0.17
   },
   "near fist": {
    "px": 770,
    "baked_light_median": 0.92,
    "thirds_bounds": [
     0.852,
     1.166
    ],
    "L50_low_third": 56.0,
    "L50_middle_third": 63.8,
    "L50_high_third": 63.2,
    "rank_correlation": 0.13
   }
  }
 }
}
```

## Render budget (each job counted before it was started)

```
09:56:33 budget counted before the queue: free 669 MB, reserve 600. Stills 1360 x 765 have cost about 1.7 MB each; counted 2 MB a still + 2 a job. Planned: gold p1,p2,t1,t2 and clay p2,t1 for three states = 18 stills, 36 MB counted; a trial dist is about 11 MB larger than the installed one; proof composites about 5 MB each are pushed and their local copies removed after read-back.
09:57:00 views C (p1,p2,t1,t2) started: free 669 MB, peak allowed 10 MB, left at the worst 659 MB (reserve 600 MB)
10:00:31 views C (p1,p2,t1,t2) ended: free 660 MB
10:00:56 views Td (p1,p2,t1,t2) started: free 657 MB, peak allowed 10 MB, left at the worst 647 MB (reserve 600 MB)
10:04:26 views Td (p1,p2,t1,t2) ended: free 642 MB
10:04:50 views Cclay (p2,t1) started: free 662 MB, peak allowed 6 MB, left at the worst 656 MB (reserve 600 MB)
10:07:16 views Cclay (p2,t1) ended: free 652 MB
10:07:46 views Tdclay (p2,t1) started: free 651 MB, peak allowed 6 MB, left at the worst 645 MB (reserve 600 MB)
10:07:56 queue: added Fplain (the candidate's shape under the untreated fist sheet maps30/M2_205, p2,t1 = 2 stills, counted 6 MB) to tell how much of the far fist's darkness in gold comes from the gap treatment; END withheld
10:10:05 views Tdclay (p2,t1) ended: free 648 MB
10:10:33 views F (p1,p2,t1,t2) started: free 628 MB, peak allowed 10 MB, left at the worst 618 MB (reserve 600 MB)
10:14:11 views F (p1,p2,t1,t2) ended: free 618 MB
10:14:38 views Fclay (p2,t1) started: free 639 MB, peak allowed 6 MB, left at the worst 633 MB (reserve 600 MB)
10:17:00 views Fclay (p2,t1) ended: free 624 MB
10:17:23 views Fplain (p2,t1) NOT STARTED: free 600 MB, peak 6 MB, reserve 600 MB
10:18:31 views Fplain (p2,t1) started: free 610 MB, peak allowed 6 MB, left at the worst 604 MB (reserve 600 MB)
10:20:46 views Fplain (p2,t1) ended: free 607 MB
10:34:47 queue 2: Flit (TEST ONLY: candidate F's shape and sheet Fd, its far fist reading the near fist's baked torch light at the mirrored place; p2,t1 = 2 stills, counted 6 MB) to tell whether the far hand's form reads in gold under the light the near hand holds
10:35:15 views Flit (p2,t1) started: free 607 MB, peak allowed 6 MB, left at the worst 601 MB (reserve 600 MB)
10:37:29 views Flit (p2,t1) ended: free 604 MB
```

## Room on the disk (what was removed, how it was checked, and my slips)

```
09:50:35 room: removed ~/.npm/_npx/69c381f8ad94b576 (an npx download of vitest 4.1.12, 41370125 bytes; the repo's gates use its own node_modules vitest 3.2.4, 'npx vitest --version' in the repo printed 3.2.4 before and is checked after; re-fetchable: 'npm view vitest@4.1.12 dist.tarball' answered https://registry.npmjs.org/vitest/-/vitest-4.1.12.tgz with its integrity at 09:4x). tsx's npx download kept (tools/gates/phase-3.mjs names tsx). free before   617 MB, after   658 MB
09:56:18 room: removed ~/.npm/_npx/fd45a72a545557e9 (an npx download of tsx 4.23.15, 11980923 bytes). Unused by this repo: 'tsx' occurs outside node_modules only in package-lock.json and as a file ending in two regexes (tools/gates/phase-3.mjs, tools/network-hosts.test.mjs); no script calls it; no tsx process was running. Re-fetchable: 'npm view tsx@4.23.15 dist.tarball' answered https://registry.npmjs.org/tsx/-/tsx-4.23.15.tgz just before. free before   657 MB, after   669 MB
10:11:46 my slip: crop33.py called with pad 30 (metres) wrote two enlargements of 35,050,526 and 17,640,221 bytes; removed at once (my own diagnosis scratch, reproducible); free after 626 MB
10:18:06 room: removed local copy pic33/k1_r33_p1_gold_R25_R32_F.png (1115955 bytes) after its sha256 275510b42b9a544728874f564fb2ebf1e7a5bef186719fd6f137898dd4c5d8a6 was read back equal from the pushed proof ref agent/king1-proofs-round33; re-makable by comp30.py from the stills
10:18:06 room: removed local copy pic33/k1_r33_p2_gold_R25_R32_F.png (1427257 bytes) after its sha256 30d135feb6b4fb24742e4b31c3c751427cfebc72594bbdca035e1c688c8a963c was read back equal from the pushed proof ref agent/king1-proofs-round33; re-makable by comp30.py from the stills
10:18:06 room: removed local copy pic33/k1_r33_t1_gold_R25_R32_F.png (1620304 bytes) after its sha256 83da17dc6624144fe082a538b6324c4338573fe88c80723c1430cffce543c4d8 was read back equal from the pushed proof ref agent/king1-proofs-round33; re-makable by comp30.py from the stills
10:18:06 room: removed local copy pic33/k1_r33_t2_gold_R25_R32_F.png (1588009 bytes) after its sha256 aec614084608122fdf5e60d6d092aa98b1b86ed43103cfb98c0c9f2ff9717b09 was read back equal from the pushed proof ref agent/king1-proofs-round33; re-makable by comp30.py from the stills
10:18:06 room: removed local copy pic33/k1_r33_p2_t1_clay_R25_R32_F.png (2964451 bytes) after its sha256 cb69af0ee89da8cd5eb520ce18c112aeeb7e174bb89ebc39f0cb8b3aed78e280 was read back equal from the pushed proof ref agent/king1-proofs-round33; re-makable by comp30.py from the stills
10:18:06 room: removed my own diagnosis enlargements under pic33/_diag_* that were looked at and are re-makable by crop33.py/prev33.py from the stills and shapes (8619549 bytes); kept 5914973 bytes of them
10:24:14 room: removed local copy pic33/k1_r33_p2_t1_gold_F_sheet_treated_untreated.png (2949727 bytes) after its sha256 4d6628b40a340405470230fd65c7a606a671960089412fff20eea8129b429d46 was read back equal from the pushed proof ref; re-makable by comp30.py from the stills
10:34:38 room: removed shape33/Tlit/king_left1.glb (4006252 bytes, sha256 16f3545c… in shape33/Tlit/lit.json; re-makable by lit33.py from shape31/WH3eM2 in one command) to hold the reserve while the Flit test is drawn
10:34:47 room: removed my own diagnosis enlargement pic33/_diag_prevz_both.png (645281 bytes; re-makable by prevz33.py)
10:35:00 room: removed shape33/Flit/king_left1.glb (4006252 bytes) after the queue had copied it into place and its sha256 1db9b432… was read equal there; re-makable by lit33.py in one command; done so that the job's count (6 MB) clears the 600 reserve
10:37:26 MY SLIP: free read 599 MB at 10:37:18 while the Flit test's second view was being drawn (under my 600 reserve by 1 MB, over the watcher's 500); the job had been counted to leave 601. No second light test (R32's shape) is drawn: no room.
10:38:22 room: removed my diagnosis enlargement pic33/_diag_lit_p2.png (751209 bytes, looked at; re-makable by crop33.py) and dist/ (383 MB; it was the build of the Flit TEST king, stale once public/assets was restored; gates33.sh builds dist again from the committed tree before the gates)
10:38:47 room: removed local copy pic33/k1_r33_p2_t1_gold_F_light_test.png (2950615 bytes) after its sha256 6d97281c1c8cd94f4416bca03127fd56e9327b430f4bad065f8ace3df49b6e93 was read back equal from the pushed proof ref agent/king1-proofs-round33 f61cd853; re-makable by comp30.py from the stills
10:49:27 MY SLIPS, ENTERED LATE AND CORRECTED from the disk watcher's own logs (disk_q.log, disk_q2.log; MEASURED): the lowest free room this round was 576 MB at 10:11:36, while my wrong crop33.py argument (line of 10:11:46 above) wrote its 53 MB of scratch: 24 MB under my 600 reserve, over the watcher's 500. That line said only "free after 626 MB" and my checkpoints 3 and 5 said 595 and 599; both understated it. 595 was my own reading by hand at about 10:18 (not written to this log at the time). During the light test the watcher's lowest was 598 MB at 10:37:29 (I had read 599).
```

## Proof pictures (branch `agent/king1-proofs-round33`, never merged; each line: path, sha256 as pushed, sha256 read back, bytes)

```
commit a67b5269a0c186e22997c015f0df8d171fb7c8d0 (remote a67b5269a0c186e22997c015f0df8d171fb7c8d0)
proofs/king1/round33/k1_r33_p2_gold_R25_R32_F.png 30d135feb6b4fb24742e4b31c3c751427cfebc72594bbdca035e1c688c8a963c in place 30d135feb6b4fb24742e4b31c3c751427cfebc72594bbdca035e1c688c8a963c 1427257 bytes
proofs/king1/round33/k1_r33_t1_gold_R25_R32_F.png 83da17dc6624144fe082a538b6324c4338573fe88c80723c1430cffce543c4d8 in place 83da17dc6624144fe082a538b6324c4338573fe88c80723c1430cffce543c4d8 1620304 bytes
round ref agent/king1-proofs-round33 = a67b5269a0c186e22997c015f0df8d171fb7c8d0 at 10:15:47
commit d49b45af1343232d5464a1bf8e182cd113124f24 (remote d49b45af1343232d5464a1bf8e182cd113124f24)
proofs/king1/round33/k1_r33_p1_gold_R25_R32_F.png 275510b42b9a544728874f564fb2ebf1e7a5bef186719fd6f137898dd4c5d8a6 in place 275510b42b9a544728874f564fb2ebf1e7a5bef186719fd6f137898dd4c5d8a6 1115955 bytes
proofs/king1/round33/k1_r33_t2_gold_R25_R32_F.png aec614084608122fdf5e60d6d092aa98b1b86ed43103cfb98c0c9f2ff9717b09 in place aec614084608122fdf5e60d6d092aa98b1b86ed43103cfb98c0c9f2ff9717b09 1588009 bytes
round ref agent/king1-proofs-round33 = d49b45af1343232d5464a1bf8e182cd113124f24 at 10:17:17
commit ef0d6b6ec4273965bb06f2e7f5708b5603f5011e (remote ef0d6b6ec4273965bb06f2e7f5708b5603f5011e)
proofs/king1/round33/k1_r33_p2_t1_clay_R25_R32_F.png cb69af0ee89da8cd5eb520ce18c112aeeb7e174bb89ebc39f0cb8b3aed78e280 in place cb69af0ee89da8cd5eb520ce18c112aeeb7e174bb89ebc39f0cb8b3aed78e280 2964451 bytes
round ref agent/king1-proofs-round33 = ef0d6b6ec4273965bb06f2e7f5708b5603f5011e at 10:17:53
commit 4a925545325e7e2b0edcaf019650cf424796a818 (remote 4a925545325e7e2b0edcaf019650cf424796a818)
proofs/king1/round33/k1_r33_p2_t1_gold_F_sheet_treated_untreated.png 4d6628b40a340405470230fd65c7a606a671960089412fff20eea8129b429d46 in place 4d6628b40a340405470230fd65c7a606a671960089412fff20eea8129b429d46 2949727 bytes
round ref agent/king1-proofs-round33 = 4a925545325e7e2b0edcaf019650cf424796a818 at 10:24:14
commit f61cd8536dc0ce354bfa6709585a342a8e81f810 (remote f61cd8536dc0ce354bfa6709585a342a8e81f810)
proofs/king1/round33/k1_r33_p2_t1_gold_F_light_test.png 6d97281c1c8cd94f4416bca03127fd56e9327b430f4bad065f8ace3df49b6e93 in place 6d97281c1c8cd94f4416bca03127fd56e9327b430f4bad065f8ace3df49b6e93 2950615 bytes
round ref agent/king1-proofs-round33 = f61cd8536dc0ce354bfa6709585a342a8e81f810 at 10:38:39
```

## Composites checked against the stills (MEASURED)

```
k1_r33_p2_gold_R25_R32_F.png 4104x765 sha256 30d135feb6b4fb24742e4b31c3c751427cfebc72594bbdca035e1c688c8a963c cells equal to stills: True (k1_r33_C_p2.png, k1_r33_Td_p2.png, k1_r33_F_p2.png)
k1_r33_t1_gold_R25_R32_F.png 4104x765 sha256 83da17dc6624144fe082a538b6324c4338573fe88c80723c1430cffce543c4d8 cells equal to stills: True (k1_r33_C_t1.png, k1_r33_Td_t1.png, k1_r33_F_t1.png)
k1_r33_p1_gold_R25_R32_F.png 4104x765 sha256 275510b42b9a544728874f564fb2ebf1e7a5bef186719fd6f137898dd4c5d8a6 cells equal to stills: True (k1_r33_C_p1.png, k1_r33_Td_p1.png, k1_r33_F_p1.png)
k1_r33_t2_gold_R25_R32_F.png 4104x765 sha256 aec614084608122fdf5e60d6d092aa98b1b86ed43103cfb98c0c9f2ff9717b09 cells equal to stills: True (k1_r33_C_t2.png, k1_r33_Td_t2.png, k1_r33_F_t2.png)
k1_r33_p2_t1_clay_R25_R32_F.png 4104x1542 sha256 cb69af0ee89da8cd5eb520ce18c112aeeb7e174bb89ebc39f0cb8b3aed78e280 cells equal to stills: True (k1_r33_Cclay_p2.png, k1_r33_Tdclay_p2.png, k1_r33_Fclay_p2.png, k1_r33_Cclay_t1.png, k1_r33_Tdclay_t1.png, k1_r33_Fclay_t1.png)
k1_r33_p2_t1_gold_F_sheet_treated_untreated.png 2732x1542 sha256 4d6628b40a340405470230fd65c7a606a671960089412fff20eea8129b429d46 cells equal to stills: True (k1_r33_F_p2.png, k1_r33_Fplain_p2.png, k1_r33_F_t1.png, k1_r33_Fplain_t1.png)
k1_r33_p2_t1_gold_F_light_test.png 2732x1542 sha256 6d97281c1c8cd94f4416bca03127fd56e9327b430f4bad065f8ace3df49b6e93 cells equal to stills: True (k1_r33_F_p2.png, k1_r33_Flit_p2.png, k1_r33_F_t1.png, k1_r33_Flit_t1.png)
k1_r33_p2_t1_gold_F_light_test.png 2732x1542 sha256 6d97281c1c8cd94f4416bca03127fd56e9327b430f4bad065f8ace3df49b6e93 cells equal to stills: True (k1_r33_F_p2.png, k1_r33_Flit_p2.png, k1_r33_F_t1.png, 
```

## Stills drawn this round (local, `out/work/stills/`, not committed): sha256, bytes

```
5e143f231531a9b462f67924ba153e82021de1a18478e2dc4b77c1a3f46dc164  1156851  k1_r33_C_p1.png
1e124d38defeb57de9f8aa7e476ef58a1d704755bfad1dca780f783bb7021be9  1533458  k1_r33_C_p2.png
f5f47ecf18c5582942d8f30487ffb8bdfe23f89426f4aac5a71c4711efe395a3  1793691  k1_r33_C_t1.png
df1d5592888b6b812f42f5dda3f2f9786d13b2eca3e3933257e5a1609c7a04de  1749330  k1_r33_C_t2.png
c9c617b0c0c9e0a077035f8bde7f7536c974ccde9a2642ec8c7ff7d571a29cfd  1465082  k1_r33_Cclay_p2.png
cd9b6cb6cc1c9c6789a8153b0890b9772ae69bd03e91668d04e389b947d709de  1740756  k1_r33_Cclay_t1.png
b5c56230b6f88f67ea90311120dc90f56a0fc43a9df545044c4efc18848fa990  1157010  k1_r33_F_p1.png
9d960b5c45c06278d1ccef1042be3f69a4fcd9ada5aa55371ed6cae6dc0c2979  1534350  k1_r33_F_p2.png
df4ae9dc7bd575c1a1357d87a99f34f50fee69761fd2b88b38943c12dfd32129  1795045  k1_r33_F_t1.png
2dd1c01795b4b3a96014150701b98f04b9826b038418c60c834e6fbc3fcec859  1751682  k1_r33_F_t2.png
820c117f2799b3392f09a890f80be44886fe11bb61e1603c2272fb2208bac50a  1465313  k1_r33_Fclay_p2.png
0836d468ce52aeb10fc2a06f325897e32635208445a9647f0e7a700ae15437cd  1741143  k1_r33_Fclay_t1.png
7e3bc3d9314d61d50d11288986682cbcf57b1688750f19cb119a7d38083dcf83  1534774  k1_r33_Flit_p2.png
daa54b2ff1025564ffd981cdebff9a7e65ca86ddeab3440842567f44607a4c5b  1795334  k1_r33_Flit_t1.png
57f07e27383aaf20e732abc9f38b149a92ef8cb74d727b370a4a8cf7663cecf3  1534036  k1_r33_Fplain_p2.png
4a1184762313f64418d159b7cadca4fa2e1c6d98e54f54caa83899e481e741fb  1794761  k1_r33_Fplain_t1.png
44a1fab549a12d6f7754fdab587fa3ea17424559c35d55537e57af5bac1a0b35  1157001  k1_r33_Td_p1.png
46b06f8a65b67b549fd08b4063e8e38c94b2b51d3efaef448e0dceda49ddaa8e  1534230  k1_r33_Td_p2.png
feffa6f81f526fb6f2825f4c9f9e352d7543ffa16a6357ea128b7a9f4806a0f2  1795007  k1_r33_Td_t1.png
41d5c1409ba3798a255b4dd6e0cb9548d44a2f13ac0e1b1f232aad0ae939f131  1751450  k1_r33_Td_t2.png
983a644183f4a01a8dc8c6c20d657cca71a31bed845a952c7cc2e475e1fc5405  1465226  k1_r33_Tdclay_p2.png
56b1945f3f921854ec5f88e2cc51d30c4b1eb4436dc4ec00e9dde0f09bb55305  1741022  k1_r33_Tdclay_t1.png
```

## References read, not touched: sha256

```
53c19947bab9c748e7256b33df21e7fcac06e8d8d3ed1342b4972a647ec24ca2  references/approved/Desert Tomb Expedition - DS K1 - 2720x1530.png
5c907eba7d0c23d9d2979b288846eebf551dc34a8332a8c7661dd5395cc8c96d  kit/04-LOOK.md
```

## Committed logs (`reports/king1/round33-logs/`): sha256

```
6b3c504acbc6c1c65cb43f2a86259044a4efdd835dd07163ad682b350fb011b2  F1_far_hand.json
5d7d001ad62e334ebcada6a55dec7d1bc37096d3c852471aa72ccfe86f90dc97  F1_graft.log
c6c538ac9af882ec22ecbf9716fb4ee09b81839b337fa9c771e7c15b8c8aa363  F1_handbuild.log
589cec5d0b95f3fdda3f51a15835e0d4e5b421172947b567e618503b69052e29  F1_seen.json
c003bd4b0054174edec912948e22ecd5bfaee485a1752bbf0151025a7e991217  F2_far_hand.json
2c05d95b92822e2b34ef694ec786a84b640a48db3d309eb5359fadd818fa16d9  F2_graft.log
84832bcb812d584e19203305f5e722d1ef995b2fc227196d43161c707c22b62d  F2_handbuild.log
a44fd222cf5d6329c346844f4d7878f877b613d1376ed5149467ea73b6929422  F3M2_eq_to_WH3eM2.json
03178a302050c0d3a0f0d4f1a184daafdc271ab2e9e4b09ce66080ae503f8f1c  F3M2_handover.json
5609e2afce0a61ce3c8c0167b7a27d78b5deba44f9ec782df5ec82eff44af168  F3_far_hand.json
527ee6f0b937a3b840d0be36e0a4eee54bae70c41f9335ebef35da3f854cb72e  F3_graft.log
c80696ca43ae6a8de6c6c364c0222ab4fc94f4aac71bacd6f4c8869e7af3f826  F3_handbuild.log
c17e4b3f198a0002f786d84b7e4f093cecd7b657fce21452871495c2d4376d7a  F3_seen.json
3593fd0c4bbe5bd4628977f893de61198a0345e5a879c75088b77aec79e5c9d1  Flit_lit.json
2437eef02ecd7bc0e711e2ff99ec60539696c30115224839f367cbf2c4b8369f  Tlit_lit.json
d10a24cf77c17609c981af32c43583ffcd2ab2e5b91fa050f164a135bcf39aef  above33.py
485bec60fc1a51c31ef79e885d829749d032a91da574e994125d3304098ba80c  asked33.md
4d4e0ab9dde5e501c2da27502c56fc661dea7be17ba3eef630002670c29e8278  azim33.py
f50d0aacf246fff67168c376cb3fbe78181fa0874893e0d3860b70208853b646  budget_r33.log
182c0bc673558190f95117eed222940c67fb0d77b38b6588225765c672a47ec9  cams33.mjs
74be972161a99e59438fe2dd1cc527a4b2c4c8f083f8b13a36dcbea17ba43200  cells33.py
c069eba6d28d069fc4437fb570ceb754b5b75ff8494124c3e00f95184663a49e  clay32.py
9baad5ef17956fad2df0718eda3c9bc11f673706f3431d9a7d789f3cd41033ec  clay_Fd.json
9606d043a81f1cf949c623d79b2290ce997dc10a833e79f2e868eb6e529cbafd  commits33.sh
d9eeb56e7756c1537fbefe07c95583af65a3cac94edc6acace2fcc1c86446263  comp30.py
1262da66bdd1cdfb7aad624d794e3249f55bfdd5d183f590bf10046177338a1d  crop33.py
de781f51782bdd5fdd92f77baea7e94336c1b0174f4a6fa08b779ef199ee4e14  details33.py
4f796f3c0514db6b794732e2bfaac9820f0f10837427f8eeb3872ae07a4f84d4  disk_q.log
cd021a06d95e0d7eb28d5b33a72c7c4e0fc286803409d02f40186bebbaac5480  disk_q2.log
fab0cf3c8cfe477e9a8590f7396c83930c8eb64868baf193a050afd31ea4d29f  eq33.py
05e677df36e84917172ae7fb73ef05ae2a376403759d33343545592d7e4c0a34  facing33.py
990f4c209108d2ce808c8a51e8673da4a9197cdf2dd0e481a44ecb8040b1e1b5  far33.sh
c8ed20401d028f75bc4f726266af1cbe2c0e1f1c3e851913db321e235c85b945  final33.sh
8c7477c7988024edfcc4a699c46293d6d1efd4edbd033dcbc60bca26c9124e43  final33_tpl.md
0f367179a8cbb9aa70163aeb69dba36f548529b519a486b360d54a631f64fd99  fist30.py
e1b8c8c03c349b4583b1d86dfcd02f62663e31b4ca24d7ee50f081f6e3ba630c  fistgaps_Fd.json
8587747e177499ea4413b771255cd08aaabd2e028f9f64c72e346a66aadce2f7  gate_r33_fresh_fail.log
65ffd8ab789ae76d6d49ea82f9bda8875cc8db4a49445c8ed859f05d72875965  gate_r33_fresh_rerun.sum
3e43fdfb7b23937d086bab7e5ca70a218d1f453ec0fa751256656e78327851be  gate_r33_summary_first.log
b45bf6e07a111b53f9c741d90a554f35da5d0d5739149c72f935e6e6d6753273  gate_r33_summary_second.log
9f1bde8c4f3fa563bb386217aeca4b4b5c6aebcf000021a19a826a171f5452b0  gates33.sh
956dc8bfd913c029437548905b36008b6ed3db16b6f3175bc982b1b62b33f422  gatesmd33.sh
1764c6ce41fb799697bd35047c5b7b4cb452c37939ba68fc746db7ee2c04d366  gitpush33.sh
3e065ed18c5519daf8db6ffc52b97cf797e09e165485e193ca6e012ca6ca207a  graft33.py
b5a5e19f7cb31db4757300f8f755faeeee4f33b67bda10209b0537cbdfae1986  h3e_params.json
38fc350f329cc59642464ca58fccb95cd8234cd1e60d0bfc97a04d28c3cbccfd  handover31.py
9891868811110a30f28cd6d5e75e5bc38e9050d4026da1d46e676954ab90e417  hide33.py
f12afda5b3794be811d1ddb6032e5ef10fd025cdc5f838d96ab8a92f89293cac  lit33.py
6b71b14b313039ccb3d4fe388df4d4da436c143a47016926513c51524a9bfb0a  lm33.py
b46dd5f46dbd518da5ba4abfde3190137ecac34120c315230bf7f5e00158ff37  lmdir33.py
b525a773b722bba12d67b160b67e312595a0c326fa5b19b8ff425b39ff237ae4  lmstill33.py
c64304426e0e9ce43ebd0ecc829d8e6954ad8d686b2040b96af95bd651742967  logs33.sh
2f7bfbaccb3bdfa0e2a219141c9c20ba35c1dd71c22989d4f5eae242cced15d4  meas33.py
3c11da9b5994b77af90d82c75d6db43f61b2ed784af770a57aed7f1fdfbaa023  orm33.py
8e0b3736e696c04d704a7aff075a6d9dc7b59aaecdaa9044a422c7664538eb55  prev33.py
321893adb877f53dc3906b75374e2826ab538a8b38ab33fc22b548132d739203  prevz33.py
f3bd2ec959e67536ca089fb45926c06750bdc596039d0a89d9e6bd4311aff40c  proofs33_raw.txt
c9541f56507c11756792dbcf22af196c27c0eeacd8d4f9929d5861a05b371d9a  push33.sh
c7054b20778e8777db9fe34dbb6174fc98584985c11733d3c1c8e7c7576ce3ba  r33_above.json
907ae104867121debb6a9ac6572acc80be4ca6c2e24fe2df41dc6625ccd9caaf  r33_azim.json
6fd7d767074f8385ec59c39c8b64f548ecc3fedfb2a88666e4d6dc8a6ff1d834  r33_cells.log
641887757131a30fd226cfb974f230b4a9c1f6c3c3e02446c80de38319e80692  r33_facing_Fplain_C.json
8f6722fa8a31dd0c9fb56ce8eb7199ef69ee75dad28f29082a8baa83f2dfaf6b  r33_facing_Td_F.json
a20bce66eb8b849b468851586c9485aad91001ee8671636e2afa5d2e6e850edb  r33_fist.json
fcca422ba9392683497be195014c421fe49c5888730f0abe6c2d1d82f0ba6bad  r33_fist_F.json
c65d58179dd5b0eb6c3f3da8d272d80ad9f217afebbb631ca40b4d7ad5ab4b6f  r33_fist_Flit.json
48269a560016d783430ef3a8ef9ca55bb3e8addf9f77967d7054a71f5fb5f5ab  r33_fist_Fplain.json
cec1e7e35c83f548d6a7d7329875893c0820a917b0ddf7048eba460d503d2c0e  r33_fist_clayC.json
87eb22c03ec740cee673f5e753455b4da59291d16e620f75d4dd0528edb00d5f  r33_fist_clayF.json
221528ae11a900022f80db16010819d61ebb09586ab260491edaeec8dbe30d28  r33_fist_clayTd.json
e79df2f8e624ba2ecfbc86a60ebbe546cfba43a4ed72c72d1a1e5435ad825ee6  r33_handsize.json
34477200270b6ac4b508588c7054fbfe707cc5af657d206faf4a86e93fd3017f  r33_hide_F3.log
f15f6efb32de0ee3ba4d00983cb672bb1377127a6013e3d9546acac4c609ec93  r33_hide_R32.log
0d2a6ead0bbe1887dc9021380e5b0c3f954e4715c3a35019d6c3afa068cf84da  r33_lm.json
e5a9e8e2591d0cc0044fbb4308ea8bbbc5478d19ef6999f2b802a5afbb9cf84b  r33_lmdir.json
b05e9824aa90bc5cbf301be29a5c11c1be6a393d9b2c9fc9be23b6ad1cc6da00  r33_lmstill.json
c7dc64571bdf53d7a6bc66518cc6bad6e1f9ff3cfba57a8727fa53bac2a857b9  r33_lmstill_Flit.json
b61fcd25ff29118842bd417dfb0e86aa0f21f297b83f22f13837bbfa1f954856  r33_maps_TdFd.json
8f0095f05ae7d52966fa55304783baeb464acac31991339abd6f6d22cbee2f9e  r33_orm.json
408c1d5f833c5f66934fb391b5e53625481c955d64a3228da05dec537ddb2ddc  r33_queue.txt
43b3569631f0c285810fcd2919e2b6888215c760a1b519297e9ab528e132a959  r33_queue2.txt
737ccf0d778b129e4ebd86c9d436821d5cc09ec2314dd3bfea84d03f289c6682  r33_room.log
d5be8167feb1e02e181aa0eabd062e4995fe6480c585588778ecd6006a69c7b8  r33_seen_sweep.json
5eed1ddd3b10e5fff70624c6f9a5c36e3995e8afaca595ec86d205570459a9b6  r33_staged.log
f138ebb68e71d38115bb72550a24a2610ef097d5524db8a6192bee0e5eff37e7  r33chain.sh
6570a2ea5eb29c04be18bccee802af67b547041220f78892506972cbedbcd01b  r33chain2.sh
fcd0541c25e7784e8c6c7ae787160ab29c874d8a4104dc36e5804a90a7048a30  seen33.py
d6dce9f7c4a71c8e6d8b0cee62ef1c6143e7b1c27ad64f1967d9b338b850c02d  still_k1_r33_C_p1.json
f01b57ec6b7e617b02b481094de3dac40671243996d128c297e9a77369bb5279  still_k1_r33_C_p2.json
b2643c64b3f8ffd23257776870161b8d3b566828ab6245bf40e1b631c07c30dd  still_k1_r33_C_t1.json
dca0bdb11cf63b2911bd88e3bbe86e91447e71463abd9350b4860641a4463e29  still_k1_r33_C_t2.json
9e1e8a389d8d6b29d0f51fbc280f7ed44d8ba00b6b202efc67fde4b4aa3ae482  still_k1_r33_Cclay_p2.json
c18a6119e3da579fcc0525a99bc71321c41271b9da34abaa17df9003935d346c  still_k1_r33_Cclay_t1.json
8d14364402dc4b7d0c2b01a4a6cf86e4f58fea02c2a14b649e811868186981ac  still_k1_r33_F_p1.json
91eaac3a9d42ae8acc4431e18e9c1e59922f138b444304f5d3e831e9ba068bd8  still_k1_r33_F_p2.json
8ce79342d3b802e0278c54550f72b918d83bd22add0871080e5aaf00c0b35b35  still_k1_r33_F_t1.json
3980abc8f5687cca87a4546ac88b208411f29712812a7cc9d74f799a532974d8  still_k1_r33_F_t2.json
59b238e5485a52d946f50c39a078d72a82bcbb492ab7afc203af495386d5427b  still_k1_r33_Fclay_p2.json
da466acd2c0d2ebf50a58ace843ff2858e458d4947774206fc9fb03f84ee6bab  still_k1_r33_Fclay_t1.json
c5efe3b31df88f1d8d7808f14eb26fce5e47bcda0e2be6332338ffb8d8def4c1  still_k1_r33_Flit_p2.json
3c6f65a215e9240d330dd5f1d7a84197cb583a4468b1d51d0056a3c1d5eaeda0  still_k1_r33_Flit_t1.json
f7ae8455ff545c61fef4d68680ec253e3889d3e13ae77f5de1e76fa58a7391d7  still_k1_r33_Fplain_p2.json
7e4069761fad397d201c5b5e0db3303feda29e5e1a8ed7cbc0be3dc51dc166bc  still_k1_r33_Fplain_t1.json
967eac1b294db8d99cdc94fca4d58a534525057fdd82fba446dfa2424dba0eed  still_k1_r33_Td_p1.json
f4543ab865d886173af2f40a605c6e5c97609cdfdb423f076428affbb474ca26  still_k1_r33_Td_p2.json
5419e25499a4c4ec76b4da8b6b3030b8dff79e01bfefe64355a31ba1db93a475  still_k1_r33_Td_t1.json
febc6d901a5e8cb43adaaee69b162bfb8b848c1d772bb6354115a4f1df0b60ae  still_k1_r33_Td_t2.json
b1ee3be9ab2f4e7df9c1ac71d88f83376d7c069a4eaaa1679c28dc23991d0c7b  still_k1_r33_Tdclay_p2.json
bfbdcd0acacdbd0022d66e5dec380415a634352ad81b8a766de6153ade60bcf0  still_k1_r33_Tdclay_t1.json
47c1bc9fabbbce082d77890547ebb4c0f0d551f24b493c92373fcd7235b019cd  tool_Fd.log
```

## Gates

Run on the committed tree with the installed (untouched) king, after every render job had ended; `dist` re-built from that tree first.

Three runs. The first, at 10:23, on tree 076561b2, before the light test was drawn: all four exit 0. The second, after the last render job, on the head tree (only files under reports/king1/ differ from the first tree): build, typecheck and dist-check exit 0, still-fresh exit 1 with ONE pixel differing between the reused and the fresh engine. The third, still-fresh alone on the same tree straight after, nothing else running: exit 0. The failure is kept and its cause is UNKNOWN; tools/still-fresh.test.mjs is not mine to change and was not touched.

```
--- first run
tree 076561b25e99a55fe57918f4c042dc986b18032f start 10:23:32
git status public src pipeline before: 0 changed files
build (dist from the committed tree, installed king) exit 0
typecheck exit 0
dist-check exit 0
still-fresh exit 0
end 10:28:01
--- second run
tree 6f74ebc48dcb1a61bce7e633b82677df8c2ef2f2 start 10:38:53
git status public src pipeline before: 0 changed files
build (dist from the committed tree, installed king) exit 0
typecheck exit 0
dist-check exit 0
still-fresh exit 1
end 10:41:30
--- second run, still-fresh as it failed (tail)
- Expected
+ Received

- 0
+ 1

 ❯ tools/still-fresh.test.mjs:42:53
     40|       const rAfterClay = await reused.call('still', 'gallery.look');
     41|       const afterClayPx = (await reused.pixels()).data;
     42|       expect(countDiffPixels(afterClayPx, freshPx)).toBe(0);
       |                                                     ^
     43|       expect(rAfterClay.sha256).toBe(freshSha);
--- third run, still-fresh alone
start 10:41:50 tree 6f74ebc48dcb1a61bce7e633b82677df8c2ef2f2, nothing else running
still-fresh (run alone, third run) exit 0 end 10:45:24
--- logs below are the second run's typecheck and dist-check and the third run's still-fresh
--- typecheck (tail)
> desert-tomb-expedition@0.0.0 typecheck
> tsc --noEmit

--- dist-check (tail)
  www.w3.org (1601; name; three and the headset SDK): the names of the XHTML, SVG and XLink namespaces given to createElementNS; a name, not a file
the build record that ships (build-record.json) names the machine that built it: no
shipped third-party notices (THIRD-PARTY-NOTICES.txt): present and valid (82039 bytes)
dist-check: PASS
--- still-fresh (tail)

stdout | tools/still-fresh.test.mjs > Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel
free disk: 0.6 GB; work.freeDiskGb asks 10 GB -- SHORT

 ✓ tools/still-fresh.test.mjs (1 test) 211658ms
   ✓ Engine.still() freshness across views (Task 80) > gallery.look after gallery.look.clay (and after other views) in one Engine matches a fresh Engine pixel for pixel  211656ms

 Test Files  1 passed (1)
      Tests  1 passed (1)
   Start at  17:41:52
   Duration  212.45s (transform 63ms, setup 0ms, collect 525ms, tests 211.66s, environment 0ms, prepare 69ms)

```

- `git status` after the last job: 0 changed files under `public`, `src`, `pipeline`.
- `__pycache__` under `pipeline`: 0.
- No file imports `bpy`: 0 under `pipeline/kings/king1`.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
