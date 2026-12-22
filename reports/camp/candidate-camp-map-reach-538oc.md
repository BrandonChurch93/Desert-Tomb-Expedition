# Candidate: the key takes the camp's map from beside the table only (Rulings 538nv item 2, 538oc item 1)

Branch `candidate/camp-map-reach-538oc` (working branch `agent/camp-map-reach-538oc`).
Base: `origin/join/candidate-494mi-494mj-494mk @ 504fd4c0979bb225f28f67ba1f841f21acbec47f`.
Builder: `/root/king6_mpfb_figure_builder`. Every figure is marked MEASURED, STATED or UNKNOWN.
State of the unit: staging in code.

## The defect (MEASURED, failing first)

The camp's entry is [25.556, 55.011]; the map rests at [23.973, 52.558]: 2.919 m apart in plan. The key's reach to
the map was 3.2 m (the reach a lying tool has), and the nearest tool in the open crate is 3.217 m from the entry, so
nothing rivals the map there. The first E press at the entry, not a step taken, took the map and so read it.

`npx vitest run src/world/camp/campMap.test.ts` with the new test and the old code: 1 failed, 10 passed, exit 1:
"at the entry (25.556, 55.011) the map is 2.919 m off, the nearest tool in the crate 3.217 m: the press: pickup_map;
map main_hand, read true"; `expected 'pickup_map' to be 'none'`
(`out/work/restart_dec21/recut/map-before.log`, 7,376 bytes,
sha256 f3635675e465e5e9e20527c0cf0f55e70de5b1d8e141f238ae9184b93edbfa06).

## The change (two files, both mine)

`src/world/camp/campMap.ts` (+9 -3):

- `CAMP_MAP_DESKTOP_REACH_M` 3.2 -> 1.6, the distance the key already lays the map back from (`CAMP_MAP_LAY_BACK_M`).
- `campHiddenCrateToolM` (Ruling 505m: tools hidden until their crate settles still stand in the map's way) used
  that constant for the tools' reach. It now uses its own `TOOL_DESKTOP_REACH_M = 3.2`, so that rule is as it was.
- A tracked hand's reach, `CAMP_MAP_HAND_REACH_M = 0.35`, is untouched. No line outside my own files: no hook lines.

`src/world/camp/campMap.test.ts` (+71 -3):

- New, hand-driven (a fresh walk, the live press and let-go only): the press at the entry is `none`, the map stays
  on the table unread, the id stays `camp_arrival`; walked on W by [25.5, 53.3] toward the table, at 1.697 m the map
  still waits (that press is answered by the shut crate at the right edge: `camp_crate_blocked`, no pry bar), at
  1.480 m the press is `pickup_map` and the id goes to `camp_map_read`; turned away and let go, it lies on the
  ground 0.750 m ahead and the press takes it up again.
- The 505m test stood 2.85 m from the map, which is no longer in reach; it now stands on the line from the map to
  the pry bar, 1.450 m from the map and nearer the hidden bar: the press there is still `none`.

## Proofs (MEASURED; logs under `out/work/restart_dec21/recut/`, local evidence, not on this branch)

| Gate | Result | Log |
| --- | --- | --- |
| `npm run build` (before the whole run, Ruling 538ny item 4; `dist` deleted after) | exit 0 | `build-map.log`, 1,032 bytes, sha256 a50925ff86764f903c9d4c29beaf079656a67355c2c8861af30070119738aa2c |
| `npx vitest run --maxWorkers=2` (the whole suite) | 297 files, 297 passed; 1,627 tests, 1,627 passed; exit 0; 559.09 s | `full-2workers-map.log`, 574,130 bytes, sha256 f35de33f3fb0910b38d7cf5ee2f9b2c012da41e374f2185bc4bac7a251e4ff2c |
| `npx tsc --noEmit -p .` (final tree) | exit 0 | `tsc-map2.log`, 7 bytes |
| `campMap.test.ts`, `crate-tools.test.ts`, `campCrates.test.ts` (final tree) | 3 files, 22 tests, exit 0 | `map-after2.log`, 43,887 bytes, sha256 806589cad86db43077eea6dc1d4f93df98f745e2e73bb100877be1835718778a |

After the whole run two words changed and nothing else: the ruling's number in one comment in `campMap.ts` and in
the new test's title ("Ruling 538nv" -> "Rulings 538nv, 538oc"). The typecheck and the three files were run again
on that final tree; the whole suite was not.

## What went worse, plainly

- With an unlit torch in a hand and within 3.0 m of the lamp, the key does not take the map at all (the press is
  kept for the lamp; `torchWaitsAtLamp` in `src/walk/live-step.ts`). That is as it was and is not changed here; it
  is part of the next job (torch lighting from 2.64 m).
- From the entry the nearest crate tool is 3.217 m off, 17 mm outside a tool's 3.2 m: half a step forward and the
  first press takes a tool from the crate from 3.2 m. Not changed; the tools' reach is not the camp's alone.
- Not run on this tree: the emulator sessions. They take the map with a tracked hand (0.35 m, untouched). A real
  headset: UNKNOWN.
- Not yet tested together with 494nt (which moves the right-edge crate's box 0.381 m, beside this test's walk);
  that stack run is next and the Judge will be told the result.
