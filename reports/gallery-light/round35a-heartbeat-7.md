Round 35A, heartbeat 7, in work. All four states are drawn: 24 isolated processes, 60 originals, no error.

MEASURED, same set-up as heartbeat 6, decoded RGB against the fresh draw:
- Bounds-only, 6f9bc3c5: every picture equals the baseline's, failures included (177 backward 50,037 pixels, up to 26/255; 360 four pictures, worst 57,074 pixels, up to 44/255).
- Mirror plus bounds, 81abf164: 177, 360 and 720 give one picture each in all five draws, 0 pixels differ.
- Complete, 540672f7: the same pictures as mirror plus bounds. The kings' order adds no measured change in these draws.

Live page (?mode=live, rough), room captures counted from outside the code:
- Frames 177, 360, 720, 720 drawn in it: captures 1, 1, 0, 0 on baseline, bounds-only and complete alike. Draw times 36 s, 5 s, 2.6 s, 0.8 to 0.9 s on all three.
- Live picture of 360 changes between baseline and bounds-only; complete equals bounds-only. So that change is the bounds correction's, not the mirror's.
- The free-running loop gave 4 to 5 frames and 1 to 2 captures in 12 s on all three; it runs by wall clock in a software renderer, so that count is rough.

Capture cost of the mirror change: a later new frame 5.0 to 8.4 s against 1.4 to 4.6 s without it.

Proofs f47e17a7, trial folder: 60 originals, one manifest.json with the live records. Controls on main 6928296b are drawing now. Heads unchanged. Rows stay stand-in.

No paid call. No blocked-turn notice. Nothing published.
