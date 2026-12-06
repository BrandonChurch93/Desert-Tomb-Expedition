Gallery light, round 35A, heartbeat 3 (in work). Row stays stand-in.

Capture-only room mirror, own branch agent/gallery-light-mirror-capture-r35a = fe69b141 (main 48221df3 plus src/world/gallery/lighting.ts and one new test; kings' files, the sums and the escape material untouched). Capture and probe pages retake the room mirror when the tick changes. Live, autopilot and headset keep the old rule; a test holds both. STATED from code: no live cost.

MEASURED on fe69b141, escape.walk, rough, 640x360, blockout, one process per line:
- alone: 177 ff56c671; 360 29e98a18.
- forward 177, 360, 720: ff56c671, 4a5d57e3, e9a58ba5.
- backward 720, 360, 177: e9a58ba5, 4a5d57e3, ff56c671.
- repeat 177, 177, 360, 360: ff56c671 twice, 4a5d57e3 twice.

177 and 720 are equal in every order. Repeats are equal, and the 119-pixel kings' lag is gone here, because a capture flushes the sums before the draw. 360 keeps two values: drawn first 29e98a18, drawn after any other frame 4a5d57e3; 26 pixels, green lower by one.

Cost, capture pages only: a later frame takes 5.3 to 7.9 s with the retake, 1.4 to 1.9 s without.

The 26 pixels, MEASURED: the raw room capture of 360 alone and after 177 differs in 7 texels of 393,216, by 0.1 to 7 percent, warm bright points; the rest is bit-equal. Cause UNKNOWN; naming those texels by ray now.

Proofs f9963be8, folder proof/gallery-light/round35a: frames 177 and 360, main and branch, unmarked.

Heads: mine fe69b141; main 48221df3; camera da291807.

No paid call. No blocked-turn notice. Nothing published.
