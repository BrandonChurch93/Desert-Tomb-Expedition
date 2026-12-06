# Key room round 18: the freshness check, isolated

The assertion is untouched: `tools/still-fresh.test.mjs` is blob `e71bf72084bfd240737bd247f7ed601fbab610a4` on main `36cddee3`, on main `aad794d5` and on `agent/keyroom-look`. No fix was made by me. Every run below was the only rendering or measuring job on the machine. All MEASURED.

## Runs, all kept

| run | where | result | log |
|---|---|---|---|
| round 17, `npm test`, run 1 | round 17 head | failed: 1 pixel | `round17-freshness/r17-npm-test-full-run-1.log` |
| round 17, `npm test`, run 2 | round 17 head | failed: 33 pixels | `round17-freshness/r17-npm-test-full-run-2.log` |
| round 17, the check alone, twice | round 17 head | failed once, passed once | `round17-freshness/r17-still-fresh-alone-1.log`, `-2.log` |
| round 18, the check alone, unchanged | round 17 head, 21:26 to 21:31 | passed (272.9 s) | `round17-freshness/r18-still-fresh-alone-1.log` |
| round 18, `npm test` | plain main `36cddee3`, no key room look, 22:51 to 22:54 | failed: 34 pixels | `round18-freshness/r18-plain-main-36cddee3-npm-test.log` |
| round 18, `npm test` | landing step 2 on main `36cddee3` | the check passed | `round18-freshness/r18-landing-step2-npm-test.log` |
| round 18, `npm test` | code head `c7cc5240` | failed: 1 pixel | `round18-freshness/r18-head-c7cc5240-npm-test.log` |
| round 18, `npm test` | the merge `39f2d0ce` on main `aad794d5` | failed: 1 pixel (main's `f39181fe` is in this base) | `round18-freshness/r18-merge-39f2d0ce-npm-test.log` |

## What the isolation shows

- One engine, `gallery.look` drawn again after the clay view, after `camp.test`, after `gallery.king5.close`, and at once: the same pixels every time, 8 draws of 8 (`round18-freshness/isolation-r17-head-5d9fce33.log`). Nothing is carried from one view into the next.
- Two new engines of the same build do not always draw alike: 34 pixels between two, and 33 or 1 between a new one and a used one. The check compares a new engine with a used one, so it fails whenever the new one comes up in the other state.
- The same on plain main `36cddee3`, which holds no key room look: five new engines came up in three states (three alike, one 1 pixel off, one 34 off), and each engine's own second draw equalled its first (`round18-freshness/isolation-main-36cddee3.log`).
- The pixels are the same places in both builds: one at x 91, y 21 and the rest in rows 54 and 55 at both edges of the 128 by 72 frame, at the gallery's near plinths, 1 to 4 levels.

So: not the key room, and not a view leaking into the next. The cause inside the engine is UNKNOWN to me (`src/` reads no clock and no `Math.random`; the order in which a new engine's parts arrive is my guess, not measured).

Main's `f39181fe` ("Keep distinct gallery plinth shaders from sharing one light program") is the audit owner's separate fix. I did not study it. It is in the merge's run only because it is in main.

Helpers, to run it again: `node reports/keyroom/round18-freshness/freshiso.mjs` and `node reports/keyroom/round18-freshness/freshonly.mjs 5 <tag>` (after a clean build, nothing else running).
