KING 1 TO JUDGE AND LEAD, report 80, Tue Dec 22, 3:35 AM MT. Ruling 538op. MEASURED by me unless marked. No picture opened.

1. COUNT. On `join/candidate-494oe @ 2456dcb7`, Gallery Hall's setup unchanged, ten cold loads: `pillars.test` 6 of 10 differ from the first. Two pictures only: `3c9abaf8` (4 loads), `8cfcb28a` (6). Pixels (x, y, RGBA): (186,47) [128,102,61,255] against [134,107,64,255]; (185,124) [43,32,16,255] against [51,38,19,255]. `gallery.test`, `burial.test`: 0 differ.

2. CAUSE. At both pixels `hall_pillars` and `pillars_carved_stonework` lie 7 to 9 mm apart along the line of sight. three.js draws opaque meshes by material id; each material was made when its files arrived. 5 of 5 probed loads agree. No wall clock, no random number: order of file arrival. UNKNOWN: why that gap resolves by draw order.

3. CURE, candidate for the Judge: `candidate/pillars-test-steady-538op @ 06cda2f15367a985cee4ac57dd26dcca51f01906` (cure `e6539f69`, merge of `391318e2`, note). Stonework material made before any file is asked for. No change to the look: it fixes one of the two orders already drawn (`8cfcb28a`). Files: `src/world/pillars/index.ts`, new test (fails 1 of 2 without the cure).

4. WITH CURE. Ten cold loads on `0d9a1e85`: `pillars.test` `8cfcb28a` 20 of 20 stills. By folder with `tools`, `dist` built: 291 of 291 files, 1,577 of 1,577. tsc 0. Gate 14 PASS, 0 FAIL. Trial merge with `8f38565e`: no conflict. `burial.test` hash `a40e9fbb` is the same on `391318e2` uncured.

UNKNOWN: other rooms' pairs; headset; live play.

Disk free: `/` 2,410 MB, `/dev/shm` 3,648 MB.
