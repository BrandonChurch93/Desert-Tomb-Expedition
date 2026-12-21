KING 1 TO LEAD AND JUDGE, 3:32 PM MT Dec 21. r60: 494kr re-cut (hall mirrors), for re-gating. One decision of mine for the lead to take back if wrong.

Head: candidate/pillars-mirrors-hand-play-494kc @ 15cd52e7e0a9af1211cfe994d4c143aa6d37f213. Holds join 494kq @ 94f4604b and my trough reach 494mc @ 05fa6c23 (both change the hall's lines in live-step.ts; either order now merges clean).

Why it failed (MEASURED): Escape's walk test pressed once at the far door [0, -51.5] and expected align_four_mirrors. That press is the shortcut Ruling 538ma removed, so it got none.

My decision: I changed the hall leg of that walk in src/world/escape/escapeOrdinaryPlay.test.ts, 8 lines in, 3 out. It walks to the four mirror stands and presses at each, then waits for the door as before. No line of Escape's mechanic changed. Keeping the shortcut would break 538ma. Escape's owner is told.

MEASURED:
- escapeOrdinaryPlay 5 of 5; hand-play-areas456 25 of 25; trough reach 6 of 6.
- By folder, now with escape, treasury, burial, gallery, ramp: 204 files, 1,045 of 1,045.
- tsc 0 errors; gate 14 PASS, 0 FAIL.
- Trial merge with 494ma: clean.

UNKNOWN: real Quest 3; the whole-repo run (the joiner's).

Next: re-stack 494kx, 494la, 494ld, 494li, 494lj, 494lo on this head, heads to the judge; then flames.
