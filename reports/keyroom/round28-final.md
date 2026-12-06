# Key Room round 28: final

Work branch `agent/keyroom-integ-r27-carry`, pushed `f8a8f41df0c8735085261f1049114231a12bf5b6` (remote equal). Proofs, text only: `agent/keyroom-look-proofs-r28` `53451df3e8995ba6105160a3f119c42606602079`, `proof/keyroom/round28/TRACE.md`.

Failure proved first (MEASURED): `frame()` of take `escape.walk` pinned torch `other_hand`, key `sarcophagus` on all 3537 snapshots; the walk had torch lit in `holder_sarcophagus`, key `rides_at`. New tests red before the change.

Changed, outside my unit by this brief, the pin only: `src/walk/simulation.ts` (each snapshot carries the walk's tools) and `src/core/engine.ts` `frame()` (copies them; six pin lines gone). A deliberate hands mount keeps its torch. Route, take, live, session, stills untouched.

Regression green (MEASURED, 7 tests):
- inward: torch `other_hand`, lit, no holder
- after mask lift: torch lit in the holder, mesh and light drawn; mask main hand
- return (z −75.895): mask alone in a hand; torch 34.40 m behind
- autopilot's route holds the same.

The take holds no inward frame; inward frames come from autopilot, never pinned.

No retake: `kit/02-SUBJECT.md` row "Frees a hand", Point 9; `kit/04-LOOK.md` 3.

Effect: 368 of 3537 snapshots (first 6.1 s) gain the torch at the sarcophagus.

Gates: typecheck exit 0; node tests 83 files, 570 of 570. Not run (474 MB free, MEASURED): clean build, dist-check, full `npm test`, any picture.

Not reached: `frame()` in a browser (held by a source-text test). Known edge: a hands mount applied after a take frame, then live steps, hangs the torch mesh from the hand while inventory says holder (hands worker's path).

S07, `kit/04-LOOK.md` unchanged. Nothing installed.
