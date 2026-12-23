# Job 494ug item 3: the press in the lift and the far wall torch

Measured, not fixed. Every figure MEASURED. Emulator (iwer): not a real Quest 3; real Quest 3 UNKNOWN. No source edited; no shared file. Real sound packs, 4 of 4.

In every run the pressing hand was empty and the other held the lit torch.

## 113th `2aa7540f` (no gears fix): the press lights the far wall torch

|way|tick|slab-drop|to-bar|to-flame|walker-to-torch|
|---|---|---|---|---|---|
|controllers|658|0.467|0.10|1.49|1.17|
|desktop|6200-6205|0.978|1.53|none|1.27|
|hands|2000|0.967|0.05|1.51|1.15|

Metres; hand to the bar's point and to the flame; desktop has no hand, so walker to bar. Answer `light_keyroom_torch`, sound H17 at the same tick. It stays lit to the end of all six runs, parts A and B: [far, right] = [true, false]. The held torch is 1.18 to 1.59 m from the flame (touch rule 0.85 m): no touch. Read in code: the press reaches 2.0 m on the floor plan (`KEYROOM_WALL_TORCH_REACH_M`).

## 114th `bc617637` (with the gears fix `0612bdf6`): no torch lit

Part A, three ways: same ticks (desktop 6065-6070), hands and distances. Controllers and hands answer `pull_prybar_wait`; desktop: no change. Text drawn: "Slabs lifting — wait a moment". No torch event, no sound; [false, false] to the end. Pull rows PASS; M35 once, at the pull; console clean.

The revoked `c3856221` is the parent of `0612bdf6`; I ran only the 114th head.

Not reached: the left hand's press (no torch held); part B on the 114th.

Proofs: `agent/keyroom-play-proofs-r34`, `proof/keyroom/round34/r53/`. Gates: not run; measure only.
