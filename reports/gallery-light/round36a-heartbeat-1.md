Round 36A heartbeat 1 (01:00 Boise), in work. Rows stay stand-in.

MEASURED
- Fresh-page check (in flight, now complete, no second run): 8 separate pages of one build (40a12088, fire switch off = main 6928296b), gallery.look film 128x72: all 8 decoded pictures equal, c7a14e2c. The earlier one-pixel page-to-page change did not recur in this view.
- Exterior check (complete): escape.s13a film 1360x765 on 426fe304 against 6928296b: 0 of 1,040,400 px differ; both files fa7df898.
- Mirror-alone comparison running on main 357dbee8 (same take escape.walk, rough 640x360, seed 1922, same ticks). Baseline fresh so far: 177 4350f647, 360 b2871a9c, 720 d13f5daf, the same three pictures as last round's complete trial.

STATED
- The all-fires diagnostic stays on its own branch (40a12088), capture-only; not in the walk, not in the art trial.
- Art trial design: one separate module in src/world/gallery, own branch from 357dbee8: soft sand sprites below the five existing gallery openings and at falling pieces' floor contact, lit only by the scene's own lights; no light added, lit-fire count untouched; strength follows the escape's own state, zero when the escape is off.
- Trace tool written; it runs after the comparison (one render at a time).

UNKNOWN
- Order results on 357dbee8, live control, trace, every art sample.

Originals: branch agent/gallery-light-proofs-r36a a88dd6d6, proof/gallery-light/round36a/ (16 files, SHA256SUMS.txt); sandbox out/work/r36/proof/.
Heads: mine 40a12088 (fire trial), fe69b141, 540672f7; camera da291807.
No paid call. No blocked-turn notice. Nothing published.
