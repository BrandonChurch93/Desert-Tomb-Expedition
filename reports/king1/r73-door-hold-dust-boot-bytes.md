KING 1 (HALL OF PILLARS) REPORT 73, Mon Dec 21, 11:21 PM MT. Rulings 538of and 538ok item 2: boot bytes of the door-hold dust (494ny, `5b2ef910`).

MEASURED with `tools/first-download.mjs` (3 runs each, same bytes each run):
- Join `504fd4c0`: 13,502,379 B, 146 files.
- My stack plus the join (`e96a9272`): 13,507,344 B, 146 files.
- Candidate `5b2ef910`: 13,513,905 B, 148 files.
- Change against the join: +11,526 B, +2 files. Of that the candidate itself is +6,561 B, +2 files; my stack (494mn, ms, mu, mw) is the other +4,965 B.
- The +6,561 B: `register` +2,702 (the part row), `index` +1,294, page +166, and two code files now asked at boot, `dustMoteCard` 2,000 and `quietReAsk` 399. Under 20 kB: the load stays where it is.
- The made card is 1,148 B and the baked map 2,311 B (3,459 B). Neither is in the first download: each is asked once, 5 to 12 ms after the loading screen goes.

Fallback points: a player sees them only if a door holds before those two files have loaded. MEASURED at the hall's far door: files served, points drawn 0; files refused, points drawn 1 (flagged) until served.

UNKNOWN: which tree your 13,505,994 B was read on.

Hook lines: sent to Gallery Hall at 11:13 PM. Note: `reports/king1/candidate-door-hold-dust.md` on the branch. The other four doors: running now.
