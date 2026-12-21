King 1's builder, 1:03 PM MT Dec 21. Candidate (a), small scorpions in areas 4 and 5.

1. Pushed: `candidate/pillars-bridge-small-scorpions-494kc @ e83862bb` (MEASURED). It stacks on my mirrors candidate 943b5e15 and Treasury's 696ee4d3, merged clean; it can go in only after both.
2. The walk state table asks for them: lines 146 and 209 (MEASURED by reading).
3. Built: 4 in the hall, 3 in the bridge room. They run when the walker's burning torch is within 3.5 m (my starting value, STATED), and from the trough fire, the basin and the far bowls. They stay run after set-backs.
4. Treasury's functions are imported, not copied; 0 new asset bytes (MEASURED). The room loader is a new file because Treasury's is tied to its own list.
5. Tests, MEASURED by folder: smallLife 15 of 15; hand-play 29 of 29 (4 new, live steps and presses only); walk, pillars, bridge, perform, scenes, treasury, parts 66 files 368 tests green; core and hands 177 of 177; type check 0 errors; start gate 14 PASS 0 FAIL. One Treasury wall-clock test was red once under load (61 ms against 50), green on a second run.
6. Hook lines in shared files are listed in `reports/king1/candidate-pillars-bridge-small-scorpions.md` on the candidate.
7. Machine: it was choked by three test workers of 2.2 GB each (MEASURED); I killed them and now run two workers. Nothing lost.
8. UNKNOWN: the drawn result in a browser.
9. Far bowls: lit with the basin by the hand press, confirmed in the table (MEASURED).

Next: (b) the 4 second gutter run.
