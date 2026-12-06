# Key room round 20, heartbeat 5 (01:28 MT)

Branches (pushed, ls-remote equal): `agent/keyroom-look` art `9428d6f1` (code unchanged since); `agent/keyroom-integ-r20` `70b24c1f` (integration only).

Gates on the look branch (head `18e6e2de`, code as `9428d6f1`), all MEASURED

- Typecheck 0. Clean build 0. Dist-check 0.
- Film 32,483 triangles, 35 draws (limits 35,000 and 35). Walker's clearance -0.073 m.
- `npm test`, first run: 554 of 555. The one failure: `tools/still-fresh.test.mjs` (gallery views at 128x72, 73 pixels differ). That run was NOT by itself: I pushed pictures during it.
- `npm test`, second run, by itself (01:20 to 01:25): 555 of 555, 77 files.
- Why the first run failed: UNKNOWN. The test draws no key room view.

Integration branch: the caller's and the key room's tests, 2 files, 15 passed.

The white side of the far doorway (heartbeat 4), now MEASURED by ray

- It is the key room's own wall (`keyroom_walls_sandstone`, the doorway's inner sides at x -0.5 and 0.5), lit from the gallery. The same pale wall once showed round the slab.
- Not changed: outside this round's ruling (the door's face), and no time to redraw the film. Proposed for the next round.

Drawing now: round 19's fully shut door at film size on its own integration build (`308ee842`), for the last pair.

Not reached: that pair; the final report.
