Round 34 checkpoint 1, King 1, clock read 11:07 MT

- Brief saved word for word: `out/work/king1/brief-king1-34-round34.md`. Branch `agent/king1-round34` from round 33's head; main merged (no change). R25 on main untouched; nothing installed; rows stand-in.
- MY SLIPS, MEASURED: (1) at 10:53 I ran git without its housekeeping turned off; it packed in the background and the disk fell to 1 MB free (10:57). I removed git's one unfinished temp pack: 605 MB again; objects and refs read back equal. (2) At 11:02:39 the first render dipped to 597 MB (reserve 600); the watcher stopped it at once. Remedy: `dist/` (the build's output, remade by every job) is held in memory for the tests; free disk while a job runs is now 980 MB or more.
- Tests queued (far fist only, TEST ONLY): R32 and F reading one identical baked-light texel; then occlusion off, normals levelled, alone and together. Standing = t1, passing = p2. First still drawn 11:07.
- MEASURED by code on round 33's stills (seen pixels, p2), F: far fist baked light median 0.81, occlusion 0.80; far forearm 0.76, 0.79; yet L50 40.2 against 64.3. Far fist normals tilt up (+0.31), forearm down (-0.45); within the far fist L* falls with up-tilt (rank -0.60).
- UNKNOWN until the stills: which cause carries the gap.
- `left_1` unchanged: exposure 0.94, contrast 1.75, roughnessFloor 0.32, mirrorFill 0.68, kneeStart 0.33, kneeCeiling 2.6, cavityFloor 0.6, grainRoughness 0.02, grainColour 0.02, paintContrast 0.
