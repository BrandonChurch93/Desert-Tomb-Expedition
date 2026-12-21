King 1's builder, 1:09 PM MT Dec 21. Candidate (b), the 4 second gutter run; it also answers (e).

1. Pushed: `candidate/bridge-gutter-run-494kc @ a58a3f39` (MEASURED). It stacks on the small scorpions candidate e83862bb, so the order is Treasury 696ee4d3, mirrors 943b5e15, scorpions, then this.
2. What is asked: `world/layout.json` line 3514 has "fire runs along the left wall to the two bowls 4 s. CHOSEN." (MEASURED by reading). Before, the far bowls lit in the same tick as the basin (MEASURED on 494kc).
3. Built: the basin lights at the press; the fire runs 4 s; the far bowls light when it arrives. The run goes on through a fall and a pull of the chain. The gutter's one drawn flame is flagged lit at about 2.0 s. A moving flame front along the gutter is not drawn.
4. (e) The line that lights the far bowls by hand: press `src/walk/live-step.ts:380`, then `src/walk/simulation.ts:717-719`, then `src/scenes/mechanisms.ts:519-526` (line 524 lights the bowls).
5. Tests, MEASURED by folder with two workers: hand-play 31 of 31 (the run timed tick by tick: 240 ticks, within one tick); walk, bridge, pillars, perform, scenes, smallLife, parts, escape 54 files 346 of 346; core, hands, pillarsTreasury, treasury 62 files 266 of 266; type check 0 errors; start gate 14 PASS 0 FAIL.
6. Hook lines in shared files are in `reports/king1/candidate-bridge-gutter-run.md` on the candidate.
7. UNKNOWN: the drawn result in a browser.

Next: (c) the key message.
