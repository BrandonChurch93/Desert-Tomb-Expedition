# Key Room round 28: the recorded inventory of the film walk (trace, text only)

Work branch `agent/keyroom-integ-r27-carry`, correction commit `76a24383`, a seventh test `cafd04c4`, head `f8a8f41df0c8735085261f1049114231a12bf5b6` (main `583751c8` merged: kit and status files only). Node only: nothing drawn, no build, no picture (474 MB free, MEASURED; the rule asks 600 MiB plus the output).

## The failure, before (MEASURED, `before-failure.txt`, `red-before.log`)
- `Engine.frame()` for the take `escape.walk` wrote six fixed lines into the tools at every frame: torch `other_hand` lit, mask `main_hand`, pry bar `rides_at`, disc `door_slab_embedded`, key `sarcophagus`. A snapshot of the take held no tools.
- The walk's own record at the same ticks: torch `rides_at`, lit, in `holder_sarcophagus`; key `rides_at`. So the pin was false for the torch and the key on all 3537 snapshots.

## The correction (two files outside my unit, by the round 28 brief; the pin only)
- `src/walk/simulation.ts`: each snapshot of the take now carries the tools the walk held at that tick (`takeSnapshotOf`), and `applyTakeSnapshotTools` copies them back. The route script is untouched; the take file (walker positions) and so its hash are unchanged.
- `src/core/engine.ts` `frame()`: the six lines are replaced by that copy. A deliberate hands mount (`setHandsMounted`, the `hands.test` device) keeps the lit torch in the left hand as before.
- Live play, the session, `step`, `draw` and every `still(view)` are untouched.

## After (MEASURED, `after-correction.txt`, `route-both.txt`)
- 0 of 3537 snapshots differ from the walk; the only thing in a hand through the take is the mask (main hand).
- Inward (first key room tick; the take holds no inward frame, the film's inward frames come from the autopilot's `step` and `draw`, which were never pinned): torch `other_hand`, lit, no holder.
- After the mask is lifted (take snapshot 0): torch lit in `holder_sarcophagus` at [-1.85, -1.8, -110.25], mesh and flame light drawn, eye 1.12 m from it; mask in the main hand.
- Key room return (take snapshot 900, z -75.895): the mask alone in a hand; torch at the holder, 34.40 m behind.
- The film autopilot's route (`includeTreasury: true`) and the take's route (`includeTreasury: false`) hold the same tools at all three samples; only the tick differs (by 2638).

## Effect on the take's frames
- 368 of 3537 snapshots (ticks 18358 to 18725, the first 6.1 s of 59.0 s, last at z -98.77) have the eye within the torch's range (11.5 m) of the holder: these gain the torch standing lit at the sarcophagus. The key room return frames keep their light.

## Carry-over, checked
- `still(view)` calls `reset()` first, which makes a new walk; no still inherits a frame's tools. `tools/determinism.mjs` compares runs with each other and stores no picture hash; the frame's write does not depend on the state before it (tested).

## No retake
- `kit/02-SUBJECT.md`, What the walker can do, row "Frees a hand"; Point 9 (the manager's ruling of December 1, 2026); `kit/04-LOOK.md` 3. The light. The recorded route already does what these rows say.

## Known edge, not fixed (the hands worker's path)
- A hands mount applied after a take frame, followed by live steps: the inventory says holder while the mounted torch mesh hangs from the hand.
- `frame()` cannot run in node; its side is held by a source-text test, not by a browser run.

## Gates
- Typecheck exit 0. Node tests (`src`, `parts`, `tests`): 83 files, 570 of 570 at the head (`vitest-node-final.log`; 569 of 569 before the seventh test, `vitest-node-after.log`). Not run: clean build, dist-check, full `npm test` with the `tools/` render tests (disk).
