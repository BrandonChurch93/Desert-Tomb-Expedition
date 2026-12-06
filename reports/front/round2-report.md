# Tomb Front, Round 2: working report (not final)

Branch `agent/front-quality-r2` (from `agent/front-quality-r1` `490651c8`). Proof stills: branch `agent/front-quality-r1-proof`, folder `proof/front_r2/`. Brief saved word for word at `out/work/front_r2/brief-front_r2-01.md` (git-ignored). Each claim is marked MEASURED, STATED or UNKNOWN. This report is over 250 words.

State of every part named here: **staging in code**. No row changed, no state promoted.

## What was found (22:35 sandbox clock)

1. **Chest rod, MEASURED.** 60 sight lines of `front.test` (picture columns 762 to 773 of 1360, rows 405 to 465 of 765) all meet `front_colossi_hero` first (material `front_baked_matte`, in the shared hero file `tomb_front_hero.glb`, 14,124 triangles). Read from the file itself: the upright is a round form about 0.13 m across at x 0.71..0.84, y 0.54..0.87, z 0.89..0.99, part of one welded piece of 4,816 triangles (x 0.66..2.14, y -1.18..1.92, z 0.62..2.14) that widens below and runs forward to z 1.7. It is the right figure's own inner lower limb, not a separate mesh and not a thing of this unit. Its winding agrees with its stored normals. Why it draws black: UNKNOWN (not looked into; the figure is shared and stays).
2. **Blank clay of the approach, MEASURED.** From the `exterior.front` camera the first surface on the centre sight line, any side counted, is `camp_canyon_cliffs_hero` (camp's hero file, 13,088 triangles) 2.67 m ahead, and 0.32 m ahead on a line to the left; both turned away from the camera. Single-sided, they are not drawn in the painted picture; clay is double-sided, so they fill the frame. The blocker is the camp's, so a true matched clay of the approach cannot be had from that camera without a change outside this unit. Not obtained.
3. **Round 1's 0.354 m, reproduced, MEASURED.** Round 1's source (`490651c8`) run again: its sand function at (3.30, 1.35) gives 0.1222 against a floor of -0.2314, gap **+0.3536 m**, the largest over the reachable court's 19,360 points; by actual triangles under the feet +0.353 m at (3.30, 1.30). Reachable (item 4). Round 1's court by triangles: 10,820 of 19,360 points over 20 mm, 5,073 over 50 mm.
4. **(3.30, 1.35) is reachable, MEASURED:** `resolveHorizontalCollision(3.30, floor, 1.35, 0.2, 1.65, layout colliders)` leaves the point unmoved and collides with nothing; it is joined to the path by a 0.05 m flood from (0, 10). It is the pocket between the right figure's box (x up to 2.25, z up to 1.8), the right flank's box (z up to 1.1) and the court wall (x 3.5).
5. **Bent leg, MEASURED, a clash outside this unit.** By the walker's own collision test the two bent-leg cliff boxes ("Cliff, left/right of the bent canyon", turn 35) are turned the other way round from the layout: the test rotates by `-turnYRad` where the drawn stand-ins rotate by `+turnYDeg`. Result: past z 22 a walker can stand from x -1.2 to at least x 6.95 at z 23..26 (the 0.05 m flood; 6.95 is the edge of my sample), not in the layout's 2.5 m corridor. Walls built to the layout there stood on reachable ground: 1,401 reachable sample points had rock over them. So the bent leg's two walls are written (`FRONT_BENT_LEG_WALLS` in `src/world/front/forms.ts`) and **kept off**; the bent leg's sand, which lies on the walker's floor, is drawn. Colliders not touched.

## Sand, MEASURED (source in the working tree, commit named in the next entry)

Reachable set: 51,990 points at 0.05 m (court 19,360, canyon 32,630), x -3.3..6.95, z 0.55..29.95, ended at the mouth (8 m past the bend). Signed contact = topmost drawn triangle of this unit under the point (overhead above 1 m left out) minus `floorHeightAt`:

- film tier: 40,981 points have this unit's sand under them: **+0.003 to +0.017 m, mean +0.010, none over 0.020**. The other 11,009 reachable points (bent-leg ground wider than the layout's corridor, see 5) have nothing of this unit under them.
- rough tier: +0.003 to +0.020 m.
- The high drift rises only inside the right figure's box and the right flank's box: its rise on every reachable point is 0 (MEASURED over the same set), behind a kerb of fallen blocks along those boxes' edges, capped at the layout's top y 0.3.
- The first ground stand-in `front_canyon_court_ground` (ripples up to 55 mm over the floor) is no longer drawn; the forms' sand covers the court, the straight leg and the bent leg to 1.3 m past the mouth.
- Limit: the hero file's own meshes (figures, door, loose rocks) are not in this node measurement; none of them is ground.

## Rock and flanks, STATED until the stills are in

Ledged rock (`rockBed`): fracture strips, level beds set back by fixed steps, undercuts, square lost blocks; corners further than 34 degrees from the rounded normal take the face's normal; colour by the same bed; grain-only map (the banded map is no longer on the rock). Flanks widened (splay 2.78 to 3.3 m; 0.96 to 1.45 m broad), dressed and pale to a broken line near 4.5 m, rock above. Fallen blocks only on ground no walker can reach.

## Not reached yet

Final stills and their check; neighbour comparisons (camp, ramp); `escape.s13b` look down the bent leg; port branch; gates.

## What went worse, plainly

- The first R2 look (not kept as proof) showed the rock as a jumble of chunky facets and the kerb as a tidy row of bricks; both were changed once and are being drawn again.
- The sand is now flat to within 18 mm everywhere a walker can stand, so the wind-banked look of S02 in the open court is gone; that is the price of the floor rule.

## Entry 22:52

- MEASURED: with the forms' sand on the bent leg, `camp.test` (1360x765) differed from the baseline's in 28 pixels (a box 25 by 2 at the foot of the canyon's mouth; 209 pixels in the first try). With that sand ended 0.6 m round the bend and the first bent floor (a flat box, top -1.2, the walker's floor) drawn as it was, `camp.test` has the baseline's pixel hash (`cb83810d...`). So the bent-leg sand is written and kept off (`FRONT_BENT_LEG_SAND`), like the bent-leg walls. `ramp.test` and `escape.s13b`: same pixel hashes as baseline.
- MEASURED contact with that change (commit `3dd8400a`): 37,019 reachable points have this unit's ground under them: forms' sand 29,662 points +0.001..+0.017 m; first bent floor 7,357 points 0.000 m; none over 0.020. 14,971 reachable points (bent-leg ground outside the layout's 2.5 m corridor, item 5) have nothing of this unit under them.
- Final stills are being drawn from `3dd8400a`; port branch, gates and the final report follow.
