final

DIG CAMP, ROUND 17. Branch `agent/camp-look`, stills, gates and measures at pushed commit `7a439d84` (over 250 words). The camp's row stays `stand-in`. Each claim is marked MEASURED, STATED or UNKNOWN; all pixel measures are on the 2720x1530 stills scaled to 1360x765.

Your note of 20:24 came into the round and is in this tree: ledges and beds now break at the upright cracks, broad faces stand between fewer cuts, the rubble is heavier. The clay I mailed at 20:11 shows the state before it.

## Built (staging in code, all inside `src/world/camp/`)

1. Cliffs: normals that keep edges over 33 degrees; level beds; upright cracks 2.4 to 6.5 m apart, few of them deep (0.25 to 1.5 m); each strip between two cracks has its own bed heights (0.7 m either way), its own ledges (a ledge holds in 28 percent of the strips) and stands back in lengths, never out over the one below; fewer joints, recesses and broken-out blocks. Film: the rock's grain is sized by distance, with an upright grain; level tone bands lowered.
2. Top line of the right cliff: rock to the frame's top up to 19.75 m, a steep flank, a notch under the sun at 21.6 m, a low shoulder to 28.2 m. The cliff and the sun are not moved.
3. Twelve rubble heaps of unequal size at both feet (blocks 0.6 to 2.9 m), the largest pile at the slot's left edge; sand banked 0.45 m against the feet.
4. Wood: the plank map and its relief are held off on a board's narrow faces (top edges, ends, batten sides), where the whole map was squeezed into a finger's width: that was the "stacked thin layers" (STATED, my reading). Greyer weathering patches. Crate bank 0.2 m high, 2.1 m out.
5. Prints: deeper, darker, 28 scuffs, two more ways (to the crate and to the table).
6. Tent: more stains on the walls, under half of them on the roof, deeper wall folds, a darker roof, warmer walls.
7. Sun: a wider soft core with no drawn disc, nine soft shafts in place of four.

## The seven measures (MEASURED)

| | round 16 | round 17 | S01 |
|---|---|---|---|
| 1 cliff middle: level banding | 0.48 | 0.42 | 0.36 |
| 1 cliff middle: row step | 0.72 | 1.05 | 1.55 |
| 1 cliff middle: upright steps | 0.34 | 0.79 | 1.52 |
| 1 cliff middle: fine step | 1.31 | 2.07 | 2.24 |
| 1 cliff left: upright steps / fine step | 0.23 / 1.34 | 0.72 / 2.38 | 1.31 / 2.31 |
| 2 sky, clay: share of frame / of top edge (%) | 2.08 / 12.1 | 1.75 / 10.8 | 3.32 / 13.8 |
| 2 sky, film, over L 88: share of frame (%) | 0.00 | 2.93 | 2.12 |
| 3 sand L minus cliff middle L | 35.5 | 35.4 | 28.3 |
| 4 open crate front: L / C* / level banding | 46.8 / 35.0 / 0.37 | 49.0 / 33.0 / 0.49 | 48.2 / 33.6 / 0.53 |
| 4 closed crates: level banding / row step | 1.07 / 1.80 | 2.16 / 2.51 | 0.99 / 2.25 |
| 5 prints: share under L 30 (%) / under L 40 (%) / L p1 | 0.57 / 3.09 / 34.0 | 2.71 / 7.08 / 23.1 | 3.72 / 18.57 / 24.3 |
| 6 tent wall: L / C* | 67.6 / 30.2 | 67.3 / 34.8 | 65.7 / 35.4 |
| 6 tent roof: L / C* | 50.5 / 18.2 | 49.7 / 19.4 | 48.1 / 17.0 |
| 7 bloom: ring mean under L 90 at (px) / under L 75 at (px) | 50 / 150 | 80 / 150 | 80 / 140 |
| 7 arc at 260 px: C* | 29.9 | 30.1 | 34.6 |
| 7 shafts at 400 px (std along the arc) | 10.03 | 9.03 | 11.90 |

Sky by measure: S01 shows sky (L over 80 in the frame's upper third) on 3.32 percent of the frame and 13.8 percent of its top edge, all of it right of x 1000 but for 0.075 percent in a wedge over the slot. My clay reaches 1.75 percent and 10.8 percent; the wedge over the slot 0 (the frame's top meets the wall 9 to 11 m up, the plan's cliff stands 30 m). In film the same measure reads 5.15 percent (round 16: 4.91), because the sun's glare over the rock counts as sky; over L 88 it is 2.93 percent against S01's 2.12.

Crate and disc in the frame (your note). MEASURED by projection: the drawn crate's rim spans 549 px of 1360 through `camp.fit` and 533 px through `camp.test`; the disc 83 px. STATED, read off S01: its crate spans about 680 px, its disc about 244 px (220 px by the patina's extent, MEASURED). So my crate stands at 0.81 of S01's width and my disc at about 0.34. The existing camera explains almost none of the crate's 19 points: `camp.fit` is itself fitted to S01's crate, tent, table, slot and horizon and still leaves the crate at 0.81, and `camp.test` and `camp.fit` differ by 16 px only. To reach 680 px by camera alone it would have to stand at 0.84 of its distance to the rim (2.46 m against 2.92 m), which would put the tent, table and slot out of fit. The rest is size: the crate is drawn 1.54 m long (the layout's is 1.1 m), S01's would be about 1.9 m at this place; S01's disc spans 0.36 of its crate's length, mine 0.15 at its true size.

## What went worse, plainly

- Sky in clay fell from 2.08 to 1.75 percent of the frame: the new flank holds rock where round 16 had sky.
- Closed crates: level banding rose from 1.07 to 2.16 (S01 0.99). UNKNOWN cause; my guess is the narrow-face rule catching some of their boards.
- Shafts at 400 px fell from 10.03 to 9.03 (S01 11.90); the arc's chroma at 260 px did not move.
- Tent roof chroma rose from 18.2 to 19.4 (S01 17.0). The eave's deeper sag opened a dark gap between roof and wall and was taken back to round 16's 0.3 m: no more sag than before.
- Prints: some of the dark ones in the near shade read as dark blots, not as footprints.
- Clay: a few short dark level slots remain on the faces; the left wall, seen along its length, shows small stair-like jogs; the far rock at the right edge is a plain slab; the rubble's blocks are plainly faceted.
- Walk's crate view: rim tops are plain now, but a few nested lines remain at the two near corners; the top left carries the tail of the walk's own caption, as in round 16.
- I deleted my trial stills to free disk, among them the checkpoint clay `out/work/stills/c8_camp_fit_clay.png`. Its copy remains at `out/work/camp_r17/attach_clay/camp_fit_round17_clay.png` with the sha256 the checkpoint named (b23d80af…5fd2, MEASURED).

## Gates at `7a439d84` (MEASURED)

- typecheck: exit 0 (clean worktree)
- clean build: exit 0
- dist-check: PASS, exit 0
- walk: exit 0, 43 PASS, 0 FAIL
- `npm test`, alone in a clean second worktree: exit 1; 76 of 77 files, 551 of 552 tests; the one red is `tools/still-fresh.test.mjs`, as in round 16, untouched
- pixel hashes of `front.test`, `ramp.test`, `ramp.s03` at 1360x765: unchanged (ee77eebf…, b67e63d2…, e1a140df…)
- unit triangles: rough 193,440 of 200,000; film 215,504

## Stills (2720x1530, unmarked; sha256 of the files in place under `out/work/stills/`; copies attached from `out/work/camp_r17/attach_final/`)

- `fin23_camp_fit_clay.png` 5ee367b65164e97d10d77eaa9c6baf074a3b97bd6f99aa886dea5092caac60f5
- `fin23_camp_fit.png` 0735dc217ee1ede6d64d12c19899ff284c6da99bf6ecc2b971a8fb2b72204d6f
- `fin23_camp_test.png` 375f821d7e4ce98e23ed4ce7baadf38258739555d70d54f58e29c2b3157ee51f
- `fin23_camp_walk_crate.png` ee6c73d815e25d2b72d7a1b2f7141c1c481038f1516a48ce4022679dfddfae1d
- S01 for the side by side: `references/approved/Desert Tomb Expedition - SR1 01 Dig Camp - 2720x1530.png` a2afe43eee485e27ba572e1cffcd773c7aa07e7dfd11d9cb56ba593235b348c4

## Not reached

- Worn edges of the wood: the boards' edges are still square; only their ends are split.
- The cliff's upright steps (0.79 against 1.52), row step (1.05 against 1.55) and the sand-to-cliff contrast (35.4 against 28.3).
- Prints under L 30 (2.71 against 3.72 percent) and under L 40 (7.08 against 18.57).
- Sky in clay (1.75 against 3.32 percent) and the wedge over the slot.
- Roof L 48.1 (49.7), roof chroma, the tent's sag.
- Shafts' strength at 400 px, the glow's chroma.

## Where S01 differs from your words (STATED)

- S01's faces are massive, with fine level strata ruled by upright cracks; I see few ledges and few fallen blocks on the faces themselves.
- S01's rubble at the right foot is large rounded boulders; mine are angular.
- S01's sun stands at x 1313 of 1360 with a far low mesa right of it; mine stands at x 1226, at the cliff's flank, since neither is to move.
