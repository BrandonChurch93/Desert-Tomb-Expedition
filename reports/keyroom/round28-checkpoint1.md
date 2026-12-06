# Key Room round 28, checkpoint 1 (13:36 MT)

Work agent/keyroom-integ-r27-carry 7faa11857387dbc9ff0814de2b0b8d1c9c05a569 (correction 76a24383, then main d6b3f532 merged; pushed). Text proofs agent/keyroom-look-proofs-r28 345356d7f777f8cf28eb2f9dad645cb6e34b4220. Source only: 475 MB free, under 600 MiB; no render.

Failure proved first (before-failure.txt, MEASURED in node): Engine.frame() wrote six fixed lines over every frame of the escape.walk take. After the mask lift and at the key return alike: torch "other_hand", walk "rides_at" in holder_sarcophagus; key "sarcophagus", walk "rides_at"; torch drawn nowhere. Snapshots held no tools.

Correction, where the pin stood only:
- src/walk/simulation.ts: each snapshot carries the walk's tools at its tick; applyTakeSnapshotTools writes them. Route untouched.
- src/core/engine.ts frame(): the six lines replaced by that call. Under a deliberate hands mount (setHandsMounted, hands.test) the torch stays in the hand, as before.
- Said plainly: this brief sent me outside src/world/keyroom, into engine.ts and simulation.ts, for these lines only. Live, session, stills untouched.

Regression green (takeInventory.test.ts, 6 tests): 0 of 3537 snapshots differ from the walk; inward torch lit in the other hand; torch in the sarcophagus holder after the lift, lighting from there; return with the mask alone in a hand, torch 34.4 m behind.

Retake: none required. kit/02-SUBJECT.md, row "Frees a hand", and Point 9 ("the torch may be carried").

Stated: the take holds no inward frame; the inward sample is the walk's record through the same functions.

Gates: typecheck 0; keyroom tests 22 of 22. Next: full node suite, effect on burial frames.
