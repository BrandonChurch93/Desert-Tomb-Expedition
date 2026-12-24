# Job 494wb item 5: the two Blade Bridge blocks, measure only

Second Key Room, Dec 23, 2026, 6:50 PM MST. No code change. Unit rows, seeded, by the game's own step, measured on the 119th; `src/walk/live-step.ts` is the same file on the 120th (same blob `91f6b9e3`, MEASURED). The headset rows are the simulated headset's code path, not a real Quest 3 (UNKNOWN).

|block|does a headset press at range fire it, with no touch?|from what distance|
|oil basin, line 1218|yes: with a lit torch held, a trigger of either hand, a squeeze or a pinch of the empty hand lights the oil|under 3.5 m of [-1.75, -55.2], floor plan: 3.49 yes, 3.51 no|
|pull chain, line 1222|yes: any headset press pulls the chain when the oil does not take the press; no tool needed|under 3.5 m of [1.8, -55.4]: 3.49 yes, 3.51 no|

For a ruling (MEASURED):

1. The headset oil press is served first by line 876 (`by && hasHeldLitTorch`), not by line 1218. `!by` at 1218 alone changes nothing: trial copy, 90 of 90 rows the same.
2. A bare `!by` at line 1222 leaves the headset no way to pull the chain: in the trial the presses gave `none`. Line 1223 is the only chain pull; line 831 (0.65 m of [1.8, -2.3, -55.4]) is only a priority check.

From the path point onto the ledge [0, -54.5] both are in range: 1.885 m and 2.012 m.

Proofs: `r57/bridge-unit-sweep-119th.txt`, `r57/bridge-unit-sweep-TRIAL-both-guards.txt`.
