# Key Room: exit-slab test steady under load, Ruling 538nq item 1 (Dec 21, 9:02 PM MT)

Branch `agent/keyroom-steady-slab-test-r44` @ `2fd57c4d39d68e6d01bfa4bcf9444a1451f197d5`, on join 494li-494lk-494ll (`e1f7a4ce`). One file, `src/world/keyroom/keyroom.test.ts` 339–415, +53/−12. No game code, no shared file. Proofs: `agent/keyroom-play-proofs-r34` @ `eeaf79ec`, `r44/`.

The 50 ms limit is unchanged; real clocks only.

Before, MEASURED, eight busy processes on four processors: 10 of 11 runs failed, 1 at line 345 (the timed call, 53 ms), 9 at line 371 (the slices; 29 of 30 builds had a slice over 50 ms, so best of five would not hold).

Changes:
- The call (365): one warm-up, then best of five cold calls, wall clock.
- The slices (406): a slice's own time is its wall time, or the processor time the process spent since the slice before, if less. A slice that works over 50 ms is over on both and fails.
- Kept on the wall clock alone (407): the median slice within 50 ms.
- 413: the same measure reads the synchronous build as over.

After, MEASURED, same load: 8 of 8 pass on the final file (24 of 24 on two earlier versions); worst call and worst slice 19 ms.

Guard still bites, MEASURED: slices made to work 80 ms fail at 406; the call made synchronous fails at 365 (1,234 ms).

Gates green: typecheck and 70 Key Room tests after the join merge; start gate, build, dist-check before it.

Not run: full suite. UNKNOWN: joiner's machine.
