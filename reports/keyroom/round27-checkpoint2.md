# Key Room round 27, checkpoint 2 (13:20 MT)

Work agent/keyroom-integ-r27-carry 5dabe075a1f344992150db1142e5664f09f1e9f4, unchanged since checkpoint 1. Text proofs agent/keyroom-look-proofs-r27 f5943b2f7cb739e5b52c6e4018cd32ecd95431de (proof/keyroom/round27/TRACE.md, inventory and scene-sync outputs, scripts, test log; no pictures). Source only: 467 MB free, under the 600 MB reserve.

Trace finished, READ in source:
- Desktop live: main.ts 273 stepBlockoutLive, then syncTools (blockout.ts 1214); main.ts 281 drawLive, then syncCarriedTorchAndHands (engine.ts 1199). Neither mounts a held tool from the inventory.
- Two paths do mount by inventory each frame: the headset session (engine.ts 730 to 767) and the performer clip (1427 to 1465).
- Round 26's receipt shows camp-crate defaults before the take's frame and the pin's values after it.

Corrections proposed in words, not built (engine and walk are not mine):
A. frame() pins what the walk has: torch in holder_sarcophagus, key carried. Changes escape frames near the burial chamber; the return doorway stays without carried light.
B. Desktop live mounts held tools by inventory, as the session path does. Changes the walk in, not the escape.
C. Question for the walk's owner: does the walker take the torch back before the run?

Gates so far: typecheck 0. Node tests only (src, parts, tests): 82 files, 563 of 563. Not run, reserve: build, dist-check, full npm test (tools/ render tests), any picture.

Next: one bounded try, by code, to name the object round 26 mistook for the held item; then final.
