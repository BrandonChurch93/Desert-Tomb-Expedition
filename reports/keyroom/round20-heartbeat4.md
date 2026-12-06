# Key room round 20, heartbeat 4 (01:17 MT)

Branches (pushed, ls-remote equal): `agent/keyroom-look` art `9428d6f1`, note `53f3e3eb`; `agent/keyroom-integ-r20` `70b24c1f` (integration only).

Gameplay film, integration build, both cameras, 2720x1530, unmarked: all four moments drawn

- Mid-close tick 15723 (travel 0.5167); shut 15752 (1.0); jam 15973 (0.994, ceiling down 0.175 m); mid-reopen 16060 (0.5111).
- Side by side S07 / round 19 / round 20 for each, whole view and far door alone.
- Fully reopened (tick 16153): the slab stands wholly in the wall; no face shows.

The area in the walk: the walker's own eye on the same route, preview tier, 2720x1530, no camera set

- In the room (tick 15631), mid-close, shut, on the way to the gears (15923), jam, turning to leave (16308), at the far doorway (16340), through it (16552).
- The picture at fully reopened equals the jam's (same sha256; he faces the gears): not pushed twice.

Seen, not changed

- From the walker's eye the far doorway's side burns out white as he leaves; the gallery beyond is far brighter than the room. Whose surface it is: UNKNOWN, to be read by ray after the gates.

Integration branch: `npx vitest run src/scenes/blockout.test.ts src/world/keyroom` 2 files, 15 passed.

Gates running now on the look branch: typecheck, clean build, dist-check, stats, `npm test` by itself.

Disk 604 MB free (MEASURED).

Not reached: the gates' results, round 19's shut at film size.
