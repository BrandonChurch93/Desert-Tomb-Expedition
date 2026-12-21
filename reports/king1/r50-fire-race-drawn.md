King 1's builder, 1:33 PM MT Dec 21. Candidate (d), the drawn fire race.

Branch `candidate/pillars-fire-race-drawn-494kc @ 62b176cd`, on top of the key message proof 9f7bf10f.

1. Was (MEASURED by reading): the state rose over 6 s but nothing drawn read it; every hall fire came on in the frame of the press.
2. Built: each flame card, sconce flame and trough light comes on as the fire reaches it. Path, builder's choice from kit line 94 ("round the whole room from the point of lighting"): down the left trough 22.2 m, across the far end 5.1 m, back up the right trough 22.35 m.
3. MEASURED on the built unit from a live press and live ticks, reading each flame's size from the mesh: left trough 0.07 s to 2.50 s; far bowl lights 2.57 s and 3.17 s; right trough 3.23 s to 5.70 s; progress 1 at 6.00 s. 40 flames, each within 0.06 s of its place; none goes out again.
4. The hall's small scorpions now run by the same fire: order 1, 3, 4, 2 (was 1, 2, 3, 4).
5. Hook lines: `src/scenes/blockoutCore.ts:2735` (the progress call) and `src/core/engine.ts:2174` (the staged view `corridors.pillars` sets progress 1, or it would draw no fire).
6. Tests MEASURED by folder: 118 files, 627 of 627; type check 0 errors; start gate 14 PASS 0 FAIL. Trial merge onto 494kk b2e7e75d is clean.
7. UNKNOWN: the race in a browser or headset, its frame cost, and how the crossing at the far end looks (no oil is drawn there). The blockoutCore line is type-checked, not run in a test.

Next: the drawn mirror turn and beam, by code.
