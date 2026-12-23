# Job 494vh item 1: take_key under ruling 538tl, measured; no code written

Measured on a local merge, never pushed: 117th `e911501e` plus Hands `candidate/hands-take-key-hand-494um @ fb9c7206`. Every figure MEASURED. Emulator (iwer): not a real Quest 3; real Quest 3 UNKNOWN. No source edited; no shared file.

Finding: the Hands candidate satisfies ruling 538tl in all three modes. I stop at the measurement.

## Live, on the built page, 7:44 to 8:40 AM MST

|way|taker|take-tick|lit-torch-stays-in|reads|
|---|---|---|---|---|
|controllers|left|622|main_hand|6|
|controllers|right|622|other_hand|6|
|hands|left|1878|main_hand|6|
|hands|right|1878|other_hand|6|
|desktop|E|6052-6053|other_hand|5|

Reads run from before the take to 5 s after. Each time: the action's own hand is the taking hand, the let-go drops nothing, the key goes to the satchel, set-backs 0, console clean. Desktop keys choose no hand; the torch is in `other_hand` from the camp crate on.

## Unit probe, 8 cases, not committed

Merge: 8 of 8 pass; `pickUpTool` gets the key for the taking hand, left and right, controllers and hands; desktop uses the hand without the torch. Control on the plain 117th: 3 fail (left taker twice; desktop with the torch in `main_hand`): the torch jumps hands.

Gate on the merge: `src/walk` whole plus the Hands test: 46 files, 421 tests pass.

Seen, not judged: desktop, torch in one hand, pry bar in the other: the key passes through the pry bar's hand and the bar goes to its riding place (merge, `src/walk/simulation.ts:869-870`). Same on the 117th. Reachable in play: UNKNOWN.

Not reached: desktop torch in `main_hand`, live.

Proofs: `agent/keyroom-play-proofs-r34`, `proof/keyroom/round34/r54/`.
