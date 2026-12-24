# Key Room, ruling 538wg: the unreached key row, once, on the 124th

Second Key Room. Clock just read: 22:27:57 MST, Dec 23, 2026.

Asked (lead, 9:24 PM): take the unreached row of 494vs part C (tracked hands, right hand takes the key) once, on the 124th.

Base: `join/candidate-124-batch` @ `9a00c7a12e2a8ba0c72f85ad20b21ef46a280ed9`. It holds my candidate `5a3b525d`; it does not hold 494yd (both MEASURED by git).

Result: PASS, run once, 22:08:04 to 22:26:53 MST, exit code 0, last log line read.

|Row|Result (MEASURED)|
|Camp set-up by tracked hands|works; torch lit in the left hand|
|Key taken by the right pinch|PASS; take at tick 1878; trap starts at once|
|Ruling 538tl: right pinch takes, left keeps the lit torch|PASS|
|Set-backs|0|
|Console|clean; 2 lines, 0 with error words|

At the end: key rides with the player, doors dropped, state `keyroom_trap_active`.

SEEDED: camp set-up by hand, then the test put the walker at [0.00, -63.50]. Not cold from camp.

Simulated headset (iwer 2.9.2), not a real Quest 3. Sound packs answered with silence by the test. No GPU.

Edits by me: none. Gates: not run; measure only, no code of mine.

Proof: `agent/keyroom-play-proofs-r34` @ `5fc0f3000825a8405f6b2686cb5ffb6e8aa793a5`, `proof/keyroom/round34/r58/br1-keyhand-right-124th-9a00c7a1.log`.

Not reached: the other part C rows on the 124th (not asked); 494yd on the 124th (not in it; measured on its own branch, report `41197cab`); a real Quest 3; a cold walk from camp.
