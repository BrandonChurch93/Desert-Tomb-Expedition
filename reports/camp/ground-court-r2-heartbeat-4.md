# heartbeat 4 (ground round 2), 05:23 sandbox clock

State: stand-in; staging in code. About 300 words (over the 250 mark).

MEASURED
- Court ground alone (A on, B off; build `79bdaef8ea3f`), stations runs 10 to 33: facing in 8064 rays, nothing 0, under 0, behind rock 0; facing out 0 / 0 / 0; wall feet 0 / 0 / 0. Prior apron: 140 / 34 / 0 facing in, feet 23 / 0 / 0. z 11 facing in: 18 / 5 before, 0 / 0 with the court ground alone.
- Better surface (A and B; build `3d910262bb78`), moving every 0.25 m, 144 rays a frame: in 13968 / 0 / 0 / 0, out 13968 / 0 / 0 / 0 (prior apron moving in: 210 nothing, 50 under).
- First surface is the far desert in 1613 rays on the prior apron, 1472 with the court ground; the court ground is first in 305.
- Colour in the native still at the bend facing out, 5.4 m past the bend: strip 188, 90, 21; sand 0.5 m off the strip, prior apron 196, 148, 72, better surface 191, 93, 22. Brightness spread there: strip 5.3, prior apron 1.5, better surface 5.6. Strongest stripes: strip every 9.4 px, sand beside it every 11.2 px, 10 degrees apart.
- Camp views against round 1's: `camp.test` differs in 1,806 pixels (0.17 %), all in one box at the canyon mouth; `exterior.camp` in 682.
- Gates on `4820c06d`: typecheck exit 0; vitest 19 files, 168 tests, exit 0.

Found, plainly: a thin dark line at z 22, x 1.5 to 3.5 both sides: the court slab's end face, 3 cm, above my sand. Seen in moving frames facing in. A trial that laps the sand over the rim is built (`bd500d51601e`), not committed, not yet looked at.

Pushed: proof `554bda847d16794b39181af9ea0a7a6ef3c49808`, manifest 43 files; among them `proof/ground_r2/compare/run22_out_prior_apron_then_better_surface.png` (343,527 B, sha256 `89b242c327f2caeae016595bf5b63638c337c8f06ee034436f65378071f02c9b`) and `proof/ground_r2/compare/camp_mouth_from_camp_test_enlarged_prior_apron_over_better_surface.png` (265,332 B, `ea05b1b75b6b4c6a3a472c696b9c9337a35baef55edf5a7295124d152360991a`).

Worse: a build failed for want of disk (360 MB free); I cleared the npm download cache (142 MB) and rebuilt. Free now 469 MB.

Running: court alone moving; then the passage by keys, prior apron rebuilt, rejected control, main and route views for S02. Not reached: those, the five-panel film, the final.
