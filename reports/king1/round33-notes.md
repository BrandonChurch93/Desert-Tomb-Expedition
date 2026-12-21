# King 1, round 33: notes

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
