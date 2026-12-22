KING 1 (HALL OF PILLARS) REPORT 79, Dec 22, 3:01 AM MT. Ruling 538ow: door-hold dust head re-cut, dust card wired into a load group.

Head for the Judge: `candidate/door-hold-dust-recut-538ow @ ec39f3da` = `ae07a901` + join `0c84075f` + join `09df2458` (newest cleared, STATED by Joiner, 2:35 AM), merges automatic, + commit `b0483636`.

Change: the `ramp_corridors` loader now asks for the two dust files as its first step, once, without waiting for them (`askDoorHoldDustOnce`, `blockoutCore.ts`). Before: top of `startPrefetchChain`, in no group.

NEW ROW in `MODEL_LOAD_GROUP_RULES`, to accept or refuse: `{ group: 'ramp_corridors', match: (rel) => /^shared\/door_hold\//.test(rel) }`. No other rule touched.

MEASURED on `ec39f3da`:
- Guard: 3 of 3 (without the wiring 1 of 3 fails, the dust card).
- Full run: 323 of 324 files, 1,822 of 1,824 tests, 622.78 s. Both failures: `tools/live-shader-guard.test.mjs`, "no built site at dist". My mistake: I had deleted `dist`. With `dist` built, that file alone: 2 of 2.
- tsc 0. Gate 14 PASS, 0 FAIL.
- First download, default build, 3 runs: 13,562,608 B, 148 files, 1,437,392 B under the 15,000,000 B cap. Dust files asked for 6 to 11 ms after the loading screen goes (2 loads): not in it.
- Built page: door 1, 10 of 10; door 3, 10 of 10. Doors 2, 4, 5 running now.

My miss: my by-folder tests never held `tools/`; `ae07a901` went out without this guard.

UNKNOWN: headset. Free disk: `/` 2,051 MB, `/dev/shm` 3,649 MB (MEASURED).
