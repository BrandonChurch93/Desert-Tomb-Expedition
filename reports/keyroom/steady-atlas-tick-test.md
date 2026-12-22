# Key Room: the texture tick test steady under load (Dec 21, 11:11 PM MT)

Branch `agent/keyroom-steady-atlas-test-r45` @ `75ecbeba` (commit `fbfd9eea` + join `494ns-494nu-494ml` @ `06004c5f`). Proofs: `agent/keyroom-play-proofs-r34` @ `571f04c2`, `r45/`.

Edits, Key Room only, no shared file: `src/world/keyroom/keyroom.test.ts` 222–288, 323–366; `src/world/keyroom/index.ts` 96–97, 154.

Unchanged: the 50 ms limit, on real clocks, for the atlas's ticks and the unit's ticks; the byte identity.

Changed, the 494nn way:
- A tick's own time is the lesser of its wall time and the processor time spent between the two yields around it. Real work over 50 ms still fails.
- The wall clock alone guards the median tick.
- Self-check: the synchronous atlas must read as over by the same measure (MEASURED about 2,000 ms).
- One product change: the unit's new option `textureYieldFn`, passed on to the atlas, lets the test read both clocks around the unit's ticks. Unset, nothing changes.

MEASURED, eight busy processes on four processors: before, 10 of 10 runs fail (58.7 to 70.3 ms); after, 10 of 10 pass; whole file, 3 of 3. The parallel run that failed before (68 files, 490 tests): all pass.
Mutations, 4 of 4 caught: atlas ticks of 60 ms; unit ticks of 60 ms; option not passed on; unit not deferred.

Gates: typecheck, start gate 14 PASS, build, dist-check green. Full suite not run.

Known limit, as 494nn: a tick held up by waiting, not work, reads as under; the median is the backstop.
