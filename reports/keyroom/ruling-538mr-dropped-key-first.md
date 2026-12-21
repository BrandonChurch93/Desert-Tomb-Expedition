# Key Room, Ruling 538mr: the dropped key comes first (Dec 21, 4:21 PM MT)

Branch `agent/keyroom-dropped-key-first-r43` @ `97f2857f`, one commit on join 494ks @ `bca00941`, the newest join head.

The rule, desktop press: when a dropped key (within the press's 3.2 m) and an unlit wall torch (within 2.0 m) are both in reach, the press lights the wall torch only when he aims at it: it lies within 0.35 rad (20°, the builder's number, no config key) of the middle of his view and nearer the middle than the key. Aiming at the key, or at neither, the press picks the key up. With two wall torches in reach, the one aimed at is lit, and the key waits behind no other. The prompt asks the same question as the press.

Unchanged: a headset hand (it takes what lies within its own 0.35 m first); the key on the pedestal (the nearer gets the press).

MEASURED, King 1's case (walker [0.19, -69.20], key [0.44, -69.50], looking level at neither): before, first press `light_keyroom_torch`, second `pickup`; after, first `pickup`, no torch prompt.

Edits: shared `src/walk/live-step.ts` 208–229, 233, 235–239, 243, 260–273, 416, 430, 776; new `src/world/keyroom/droppedKeyFirst.test.ts`, 10 tests on the hand paths (`interactLive`, `dropHeldLive`, a hand's press).

Gates green: typecheck; walk, keyroom, bridge_keyroom, ui tests, 251; perform and blockout, 14; start gate; build; dist-check.

Not run: a browser play by real key presses. UNKNOWN: Quest 3.

Next: the camp-lamp defect to Escape.
