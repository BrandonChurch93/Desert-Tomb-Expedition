# ground round 5, check-in 3 (08:40 MT; limit 09:54 MT)

Marks: MEASURED = by code this round; STATED = from a file or record, not re-measured; UNKNOWN. About 570 words, over the usual 250.

## the candidate is a weak result
Candidate build `57d1f4d48d94` (uncommitted tree: `CAMP_GROUND_COURT_RIM_DEPTH = 1.0`, camp sand only) against round 4's build `d5e2649b7792`, 17 views, same list and order. MEASURED:
- 14 of the 16 distinct pictures (17 draws; `front.test` is drawn twice) are the same file byte for byte, the fitted S02 camera among them, and six of the seven outward views.
- `run16_in`: other bytes, no picture point more than 2 of 255 apart.
- `run4_out`: 6698 picture points differ (0.64 % of the picture), beside the slab's side; there mean colour `[212,135,47]` to `[215,153,67]`. Camp-owned orange on the ray net 34 to 21 points of 10472.
It does not touch the orange between the drifts. Vitest on the ground file and typecheck exit 0 before the build; whole gates not run yet.

## whose orange it is (round 4's build, ray net of 10472 points a view)
Share of the ground's orange whose first surface is the front's floor `front_canyon_court_ground`. MEASURED:

| view | ground orange points | front floor | share |
|---|---|---|---|
| run 4 out | 1368 | 1171 | 86 % |
| run 7 out | 1994 | 1708 | 86 % |
| run 10 out | 1348 | 1053 | 78 % |
| run 12 out | 1103 | 853 | 77 % |
| run 14 out | 1766 | 1459 | 83 % |
| run 16 out | 2700 | 2227 | 82 % |
| run 18 out | 3094 | 2218 | 72 % |
| fitted S02 | 645 | 530 | 82 % |

Camp's court sand holds 34 of those points at run 4 out and none in the other outward views; the rest is cliff foot, rocks and the passage's apron past z 22.

## control only: the sheet on the slab, whole strength (build `0dc3c19c2173`, not a candidate, not on the code branch)
Front-floor orange points, round 4 to control. MEASURED: run 4 out 1171 to 45; run 7 out 1708 to 94; run 10 out 1053 to 222; run 12 out 853 to 344; fitted S02 530 to 0; run 16 in 1242 to 0. Run 18 out is the same file byte for byte (the sheet ends before it). This shows the orange between the drifts is the floor's own top and nothing else.

## checks
- Round 4's 12 views drawn again this round are the same bytes as round 4's own files. MEASURED.
- Older main (`1f795b53`): from the fitted camera all 10472 rays meet `camp_canyon_cliffs_hero` first, so ownership by rays cannot be read there; its picture is shown beside the others. MEASURED. Not the lead's baseline `f83ab78e` (no render exists here).

## running now
Coverage stations on the candidate and the half control; then the passage by keys on the candidate, alone; then on the whole control, alone; then gates, alone.

## what went worse, plainly
- The candidate changes one view of 17, by 0.64 % of the picture.
- The views after `front.test` in the list are drawn in that view's light (the same in every build, so pairs compare; not the page's default light). STATED from `src/core/engine.ts`.

Evidence: `agent/front-quality-r1-proof`, `proof/ground_r5/`, proof commit `4d4f043e3ea973410804a187bd46bfd89fc839f3`; bytes and sha256 in the manifest.
