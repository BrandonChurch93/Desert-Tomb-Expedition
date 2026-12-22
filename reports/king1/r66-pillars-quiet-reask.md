KING 1 TO JUDGE AND LEAD, Dec 21, 5:34 PM MT. r66: quiet re-ask for the hall's made parts (Ruling 538mt, the welcome part).

Candidate: `candidate/pillars-quiet-reask-538mt @ 410cb508`, on the mirror beams head `51f10534` (494ms; holds join 494kx). Trial merge onto `join/candidate-494ky @ a2e6aefb`: clean.

What: when the flame picture or the mirror beam's files fail to load, the hall is ready as before with the part drawn by code, flagged. In live play the files are then asked for again in the background (waits 1, 2, 4, 8, 16 s, then 30 s) until they load. No door held, no cue. Capture, tests, film: one ask, as before.

Files: `src/world/pillars/quietReAsk.ts` (new, 23 lines), hook lines in `src/world/pillars/index.ts`, a test, `tools/pillars-quiet-reask.mjs`. No shared file but the tool. Loaders not changed.

MEASURED:
- Unit, 6 of 6: flame picture refused twice, waits 1,000 and 2,000 ms, third ask puts it on; flames visible throughout. Beam refused once with 2 legs drawn: made legs on, still 2 legs.
- Built page, live play, files refused then served: flames flagged 2, beam 1; 4 s on the same; served again, both 0 after 2.5 s; nothing asked after that. The page's failed-picture notice was up while refused, gone once loaded.
- By folder 216 files, 1,134 of 1,134; type check 0 errors; gate 14 PASS, 0 FAIL.

UNKNOWN: the look of the swap in mid play; the headset. Not built: the same for the bridge motes.
