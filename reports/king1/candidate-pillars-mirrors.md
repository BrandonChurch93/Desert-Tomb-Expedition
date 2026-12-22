# Candidate note: Hall of Pillars mirrors in hand-driven play

King 1's builder, owner of the Hall of Pillars (4) and the Blade Bridge (5) by Ruling 538ma. Monday Dec 21, 2026, Mountain Time. Branch `candidate/pillars-mirrors-hand-play-494kc`, cut from `origin/join/candidate-494kc @ d4721a34`. All figures MEASURED.

## The defect (on 494kc)

One press near the far door, with no mirror turned and the troughs unlit, set all four mirrors and opened the door. The fourth mirror of `world/layout.json` at [2.0, -44.993] had no press. A press at mirror 3's stand, or a second press at mirror 1, completed all four.

## The change

- Troughs first, as `src/walk/STATE-TABLE.md` area 4 has it (`pillars_entry` to `pillars_lit` to `pillars_mirrors_aligned`): no mirror turns and no mirror prompt shows until the troughs are lit.
- One press turns one mirror: the nearest unturned one within 2.2 m of the walker on the floor plan, measured to the four mirror centres (`PILLARS_MIRRORS`, `src/world/pillars/spec.ts`, equal to `world/layout.json`).
- The beam and the far door come with the fourth press only. The far-door press point [0, -51.5] is gone.
- Prompt "E: Turn mirror" shows only where a press would work.
- The scripted route and the performer still call `align_four_mirrors` and are untouched.

## Hook lines in shared files

`src/walk/live-step.ts` only, 28 lines in, 26 out:
- line 5: import of `PILLARS_MIRRORS`
- lines 75-76: `PILLARS_MIRROR_REACH_M`
- lines 333-356: the area 4 mirror press inside `interactLive`
- lines 465-472: the area 4 mirror prompt inside `liveInteractionPrompts`

No line of `src/scenes/blockoutCore.ts`, `src/scenes/mechanisms.ts`, `src/walk/simulation.ts`, `src/walk/session-input.ts` or `src/core/engine.ts` is changed.

## Tests

- `src/walk/hand-play-areas456.test.ts` (new): 25 of 25. Hand-driven play of areas 4, 5, 6 and their escape leg, and one hand-only walk from the hall's entry to the gallery door.
- `src/walk/live-expedition-actions.test.ts` (area 4 case rewritten): 6 of 6.
- By folder: `src/walk` 8 files, 134 of 134; `src/world/pillars`, `src/world/bridge`, `src/perform`, `src/scenes` 29 files, 126 of 126; `src/core`, `src/hands` 34 files, 177 of 177.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- The whole-repo `npx vitest run` was not run by me: my standing rule from earlier rounds forbids it in this sandbox.

## Not checked

The drawn turn of each mirror and the drawn beam (`src/scenes/blockoutCore.ts:2724-2729` reads `mirrorsAligned[i]` per mirror). No picture was made.

## Re-cut, Dec 21 about 3:30 PM MT (returned by the joiner)

The joiner merged the earlier head `c707be7e` onto join 494kq @ `94f4604b` and 4 of 5 tests of
`src/world/escape/escapeOrdinaryPlay.test.ts` failed at line 155: its walk from the Dig Camp pressed once at the
far door, [0, -51.5], and expected `align_four_mirrors`. That one press is the shortcut Ruling 538ma took away
("the far door must open only after the mirrors are turned … and the fourth mirror needs its press"), so the
walk got `none`. That test file arrived on the join after this candidate was cut.

What the re-cut holds:

- Merge of join 494kq @ `94f4604b`. One conflict, the imports of `src/walk/live-step.ts`: all three lines kept.
- Merge of my trough-reach candidate `candidate/pillars-trough-reach-494lg` @ `05fa6c23` (Ruling 538mm), because
  both change the hall's lines of `src/walk/live-step.ts`. Two conflicts there: trough lines as 538mm has them,
  mirror lines as this candidate has them. Whichever of the two is joined first, the other then merges clean.
- **One hook in another owner's test, 8 lines in, 3 out**: `src/world/escape/escapeOrdinaryPlay.test.ts`, the
  hall leg of `walkUnseededToMaskLift` only. It now walks to each of the four mirror stands and presses there
  (`align_mirror` three times, then `align_four_mirrors`), then walks to [0, -51.5] and waits for the far door as
  before. No line of Escape's mechanic and no other line of its test is changed. Escape's owner and the lead are
  told; it is 8 lines to take back.

MEASURED on the re-cut:

- `src/world/escape/escapeOrdinaryPlay.test.ts` 5 of 5; `src/walk/hand-play-areas456.test.ts` 25 of 25;
  `src/walk/pillars-trough-reach.test.ts` 6 of 6; `src/walk/live-expedition-actions.test.ts` 7 of 7.
- By folder (walk, scenes, parts, core, perform, hands, capture, and of world: pillars, smallLife, mechanisms,
  bridge, bridge_keyroom, keyroom, treasury, escape, burial, gallery, ramp): 204 files, 1,045 of 1,045.
- `npx tsc --noEmit`: 0 errors. `node tools/gate.mjs --start`: 14 PASS, 0 FAIL.
- Not run by me: the whole-repo test run (the joiner's). UNKNOWN: real Quest 3.
