# Round 34 notes, King 1 (tests only)

Brief of 10:52 AM MT, Dec 6, 2026 (saved word for word, `out/work/king1/brief-king1-34-round34.md`): test R32 against F under identical light on the same captured standing and passing views; establish whether the darker far fingers come from the baked light, their normals, or occlusion; report any unresolved cause. No production rebake, no new surface sheet. R33 a diagnostic only; R25 unchanged on main.

Nothing was installed, baked or changed in the king's files. `public/assets` on this branch is main's (R25). Rows and unit stay `stand-in`. Every state below is a TEST state of the far fist only, never a candidate.

## How it was tested

- Shapes and maps as round 33 left them: R32 (`shape31/WH3eM2`, maps `maps32/Td`), F (`shape33/F3M2`, maps `maps32/Fd`), R25 (installed). Same eye, lens, exposure and scene as round 33's stills (`cams34.mjs` is `cams33.mjs` but for where it writes): passing p1, p2; standing t1, t2; film tier, 1360x765, 16 samples.
- The far fist is its own piece of mesh (6,092 triangles; no point shared with the arm) and its map footprint touches no other triangle (MEASURED, `state_*.json`), so each test changes the far fist and nothing else: outside it every corner keeps every attribute (MEASURED per state).
- One cause at a time is set, on the far fist only, to what its own forearm has (`mk34.py`, `r34_ref.json`):
  - L, baked light: every far-fist triangle reads one baked-light texel of the far forearm ring (0.738; the ring's seen median 0.731). This is the "identical light": R32 and F then hold the same baked firelight on every far-fist pixel.
  - N, stored normals: every far-fist point takes the forearm ring's one normal (0.990, -0.138, 0.029). M, relief: the normal map is flat in the footprint.
  - E, occlusion made even: the occlusion channel is 205 (0.804) in the footprint: R25's level on its fists and the forearm's seen median. (O, occlusion 255, was drawn first and overstates: it also lifts the standing level the forearm keeps.)
  - A, the colour map times 1.276 (linear) and roughness -0.055 in the footprint: the forearm's seen medians. C is the colour alone.
- Measured by `meas34.py` (round 33's regions and method): median L* over the seen pixels of the far fist, of the far forearm ring and of the near fist, masks by code from each shape. Nothing was drawn on any picture; pictures were compared whole, side by side, unmarked (and my own unmarked enlargements about the fists, for diagnosis only, not kept).
- Control: F with no change, drawn by this round's pipeline, against round 33's F still: the model's bytes equal, the three maps decode equal, the stills differ in 18 of 1,040,400 pixels at p2 (largest step 6 of 255) and 6 pixels at t1 (largest 4); medians equal (40.2 / 49.9). Differences under about 0.5 L* are not read.

## Results (MEASURED; far fist L* median, passing p2 / standing t1; far forearm 64.3 / 63.6, near fist 64.1 / 63.6 in R32 and F)

| state | p2 | t1 | against its untested state |
|---|---|---|---|
| R25 (installed) | 43.7 | 52.9 | |
| R32 | 38.2 | 47.1 | |
| F | 40.2 | 49.9 | |
| R32, identical light (TL) | 41.0 | 44.5 | +2.8 / -2.6 |
| F, identical light (FL) | 41.4 | 45.7 | +1.2 / -4.2 |
| R32, even occlusion (TE) | 44.7 | 52.1 | +6.5 / +5.0 |
| F, even occlusion (FE) | 45.8 | 55.3 | +5.6 / +5.4 |
| F, occlusion 255 (FO) | 53.3 | 62.1 | +13.1 / +12.2 (overstated) |
| R32, forearm's normal, flat relief (TNM) | 55.1 | 54.5 | +16.9 / +7.4 |
| F, forearm's normal, flat relief (FNM) | 55.7 | 54.2 | +15.5 / +4.3 |
| F, forearm's normal only (FN) | 56.0 | 54.2 | +15.8 / +4.3 |
| F, flat relief only (FM) | 40.2 | 49.7 | 0.0 / -0.2 |
| R32, colour and roughness (TA) | 48.3 | 57.5 | +10.1 / +10.4 |
| F, colour and roughness (FA) | 50.7 | 60.7 | +10.5 / +10.8 |
| F, colour only (FC) | 50.4 | 59.9 | +10.2 / +10.0 |
| R32, the three named together (TLENM) | 58.5 | 55.4 | +20.3 / +8.3; fist minus forearm -5.8 / -8.2 |
| F, the three named together (FLENM) | 58.5 | 54.7 | +18.3 / +4.8; fist minus forearm -5.8 / -8.9 |
| R32, all four (TLENMA) | 67.6 | 64.9 | fist minus forearm +3.3 / +1.3 |
| F, all four (FLENMA) | 67.9 | 64.4 | fist minus forearm +3.6 / +0.8 |
| R32, even occlusion and the forearm's colour (TEA) | 54.7 | 62.3 | +16.5 / +15.2; fist minus forearm -9.6 / -1.3 |
| F, even occlusion and the forearm's colour (FEA) | 57.1 | 66.2 | +16.9 / +16.3; fist minus forearm -7.2 / +2.6 |

Identical light was also drawn at p1 and t2: R32 36.5, 49.1; F 36.5, 49.9 (untested R32 34.0, 57.3; F 34.6, 59.7). Full table with every region: `round34-details.md`.

## What the tests say

1. R32 against F under identical light. Untested, R32's far fist is under F's by 0.6 (p1), 2.0 (p2), 2.8 (t1), 2.4 (t2). With every far-fist pixel reading the same baked light they stand 0.0, 0.4, 1.2, 0.8 apart. With all four causes equal they stand 0.3 / 0.5 apart. So the difference between the two shapes' far fingers is mostly the baked light their different surfaces pick up from the unchanged bake, not their normals or occlusion; what is left (about 1 L* at the standing view) is not resolved further.
2. R32 against R25. R32's far fist is 5.5 / 5.8 under R25's. R25's fists hold occlusion 0.804 everywhere; round 32's sheet treatment wrote darker occlusion into the finger gaps (the seen tenth 0.40-0.52, the footprint's tenth 0.16). With R32's occlusion made even at R25's level it reads 44.7 / 52.1 against R25's 43.7 / 52.9: within 1 L*. So R32's (and F's) darker far fingers against R25 are round 32's occlusion in the gaps, which works twice in the shader (it dims the light, and under 0.6 it pulls the colour to the cavity floor). Caution: R25's far fist shows 1,337 pixels at p2, R32's 612, F's 815 (the hand closes differently), so the medians are of differently seen parts of the same piece.
3. The far fist against its own forearm (24.1 / 13.7 under it in F; 26.1 / 16.5 in R32), each cause alone set to the forearm's, F:
   - normals: +15.5 / +4.3. All of it is the stored normal (FN +15.8 / +4.3); the relief map alone changes nothing (FM 0.0 / -0.2). The stored normals are the surface's own (median 0.0 degrees from the triangles' normals, worst 0.4; about 1% of triangles inside out on both fists, 0% on R25): true normals, not broken ones. What the eye sees of the far fist tilts up (median up-component +0.31 F, +0.39 R32, +0.19 R25; the forearm -0.45), 70% of its pixels mirror upward (forearm 22%), and within the fist L* falls with up-tilt (rank correlation -0.46 to -0.67). STATED from the shader: 32% of the gold's mirror is the room capture and the carried torch's highlight follows the normal; the baked firelight (68%) does not depend on the normal.
   - the colour map: +10.2 / +10.0 (roughness adds +0.3 / +0.8). The colour map is darker under the fists than under the forearm, with the same hue: linear luminance, whole footprints, R25 0.272 (far fist), 0.279 (near), 0.348 (forearm ring); R32 and F 0.286, 0.300, 0.341-0.353; hue 35.4-36.4 degrees everywhere (`r34_sheet.json`). So this is in the approved sheet as installed, and round 30's trial fist charts kept it.
   - occlusion in the gaps: +5.6 / +5.4.
   - baked light: +1.2 / -4.2. Making the fist's baked light the forearm's does not lift it; at the standing view it lowers it (the fist's seen baked light, median 0.81-0.84, is above the forearm's 0.76).
   - the three named causes together leave the fist 5.8 / 8.9 under its forearm (F), 5.8 / 8.2 (R32); with the colour map as the fourth it stands at the forearm's level, +3.6 / +0.8 (F), +3.3 / +1.3 (R32).
4. So, of the three causes the brief names: the normals carry the most at the passing view, occlusion a steady 5 to 6.5, the baked light next to nothing against the forearm; and a fourth, the colour map under the fist, carries about 10 at both views. Together the four account for the gap to within +0.8 to +3.6 L* in the median.

## Unresolved, reported as asked

- The single effects do not add up to the gap (F, p2: 15.5 + 10.2 + 5.6 + 1.2 = 32.5 against 24.1; t1: 4.3 + 10.0 + 5.4 - 4.2 = 15.5 against 13.7): the shader's contrast (1.75), knee and cavity make them work on each other. The numbers are each cause's effect alone, not shares of a whole.
- The all-four states overshoot the forearm by 0.8 to 3.6 L*: a small remainder of the other sign, not placed.
- Why the bake holds little light on the far fist's upward surfaces is not established. By code (`shadow34.py`, his own mesh only, nearest torch left_2 at 1.83 m): the far fist's up-tilted points hold baked light 0.72 (F), 0.74 (R32), 0.82 (R25) in the median; the near fist's up-tilted points hold 1.95. Points my test finds shadowed by his own body do not hold less than clear ones (1.17 against 0.70-0.73), so his own shadow does not explain it. The hall (pillars, wall, bracket) and the bake's own rays are not in my test, and no rebake was authorised to try it.
- About 1 L* between R32 and F at the standing view under identical light (item 1).
- The near fist was not tested. It mirrors upward as much as the far fist (68%) and is bright (64.1): its upward surfaces hold much more baked light (above). This fits the reading above and is not proven by a test of its own.
- Identical light was drawn at all four views; the other tests at p2 and t1 only. At t2 (abreast) the far fist is not under its forearm at all (+1.0 F, -1.2 R32); at p1 it is 26 under.
- Medians hide the stripes: the fist's dark tenth (L10 27.3 in F at p2) rises by 1.9 with identical light, 3.8 with even occlusion, 8.7 with the colour, 15.4 with the forearm's normal.

## Against `kit/04-LOOK.md`

Only what is measured, no judgement of the look: the kit asks for "Gold that pops ... rich yellow, with hard bright highlights" and names as a give-away gold that is "too brown or too dark". In the stills the far fist reads L* 38-40 (p2) with hue 64 against its forearm's 64 with hue 72 and the near fist's 64 with hue 72 (R25's own two fists: 43.7 and 50.9, hue 65-66). The colour map's hue is the same under fist and forearm, so the browner hue in the still comes with the darkness, not from the sheet's hue.

## What each cause would take (STATED; none tried as a candidate, none authorised this round)

- Occlusion in the gaps is my own round 32 sheet treatment: easing it is a change to the surface sheet's occlusion channel.
- The colour under the fists is the sheet's own (wear, not the shared base gold): lifting it is a change to the colour map.
- The normals are the shape's own: only another hand shape or pose changes them (or the shared light and room capture, which are not mine).
- The baked light: nothing to gain against the forearm; a rebake is not indicated by these tests.
- The two map-side causes together, as a measure only (TEA, FEA: even occlusion and the forearm's colour under the far fist): R32 54.7 / 62.3, F 57.1 / 66.2, that is 9.6 / 1.3 (R32) and 7.2 under / 2.6 over (F) against the forearm. What is left at the passing view is the normals'. These states wipe the finger gaps' own occlusion entirely and are not candidates.

## Disk, processes, slips

- At most one render process at any time (two allowed). No render on the lead. No paid call, sound, deploy, `references/` edit or final render. No attachment.
- Two slips of mine, both early, both reported in checkpoint 1 (`round34-logs/r34_slips.txt`): git's background packing filled the disk to 1 MB free at 10:57 (mended 10:58, nothing lost); the first render job dipped to 597 MB at 11:02:39 (stopped by the watcher at once, no still written). After that `dist/` was held in memory, every one of the 19 jobs (42 stills) started with 972 MB or more free and none was refused; the lowest free disk read during the tests was 958 MB (`disk_r34.log`, `budget_r34.log`).
- LIMITATION: the test states and stills lived in memory (`/dev/shm/k1r34`) so as not to press the disk; they are not kept. Their sha256, the tools and the logs are in `reports/king1/round34-logs/`; six proof pictures (whole stills side by side, unmarked) are on `agent/king1-proofs-round34`.
- `dist/` at the close: NOT rebuilt on disk, against what I wrote in the slips file at 11:04. A build on disk is what dipped under the reserve (slip 2), and this round's proof pictures and commits took about 18 MB of git objects, so with `dist/` (383 MB) on disk the free room would now be about 587 MB, under 600. The gates were run with `dist/` in memory; then the link and the memory copy were removed. `npm run build` remakes `dist/` when it is wanted; the next render step must count that room first.

## Gates and proofs

- Gates on the committed tree (installed king R25) after the queue ended and `public/assets` read back clean, 12:02:26 to 12:06:31 MT: build, typecheck, dist-check, `tools/still-fresh.test.mjs`, each exit 0 (`round34-logs/gate_r34_summary.log`).
- Proof pictures, whole stills side by side, unmarked, tests only: `agent/king1-proofs-round34` = `62224ba4a4a974de9bb7aa322606d2fd2e67066e`, six files under `proofs/king1/round34/` (sha256 read back from git in `round34-logs/proofs34_raw.txt`). Round 33's ref is unmoved (`f61cd8536dc0ce354bfa6709585a342a8e81f810`).
- Checkpoints mailed 11:07, 11:23, 11:36, 11:46, 11:57 MT (`round34-hb1.md` to `round34-hb5.md`). Checkpoint 4 called the darker colour "round 30's trial fist charts'"; checkpoint 5 set that right by the footprint measure: it is in the approved sheet as installed (R25 0.272 against 0.348), and the trial charts kept it.

## `left_1` (unchanged this round)

exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
