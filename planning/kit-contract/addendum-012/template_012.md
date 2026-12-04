# Addendum 012 · The fallen branch, a close view of a causeway head, a part that an addendum ends

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, {{CLOCK}}, after the build started. The manager's chat: {{CHAT}} (`manager.chat`).

This file is read whole when it arrives and with the whole readings of a phase. Nothing in this file lifts a hold or allows a paid call.

## Part A · The layout's eighth pass

Rule 1. Area 2, "The boardwalk"; the solid "Fallen branch across the planks".

- New: `centre` {{NEW_CENTRE}}, `size` {{NEW_SIZE}}, `turn_y_deg` {{NEW_TURN}}, and its `note`.
- It lies where `S02` has it, on the deck at the broken end. `S02` is its look target. `LOOK` is no target for it: `LOOK` has broken last planks there and no branch.
- Laid: {{LAID_M}} m of the inventory's ESTIMATED 3 m. Not laid: the foot that comes up from the water at the deck's left edge, and the rest of that length. The model may carry that foot below the deck's edge, outside the box, as `S02` shows it. The inventory is not touched (addendum 005, rule 17).

Rule 2. It stops no body. `units.boardwalk.build` gets `noStop` and `noStopNote`. Its top is {{TOP_M}} m over the deck, under `walk.build.stepRiseM` ({{RISE_M}} m). MEASURED by the manager, by the walk's own code: left to stop, it turned aside a walker coming back up the way down, by up to {{SIDE_M}} m, {{LATE_S}} s late. On `noStop` that way takes {{DOWN_TICKS}} ticks down and {{UP_TICKS}} up on its axis and 0.15 m to each side, {{OUTER_DOWN}} and {{OUTER_UP}} at x -0.3, as before. At x 0.3 there is no way down, before or after.

Rule 3. Also MEASURED by the manager, by script.

- The boat's line out clears the branch by {{BOAT_NEW}} m. Line 41 of addendum 008 says {{BOAT_OLD}} m and is read with this file.
- No path point, line, camera or other solid changes. {{TRACE}}
- From the camera of `LOOK` the old branch hid the alligator's line for x {{HID_FROM}} to {{HID_TO}}; the new one hides none of it that the deck does not hide. Near the deck the line now shows from `LOOK` for x {{SHOWS_FROM}} to {{SHOWS_TO}}. `kit/07-QUALITY-BAR.md`, line 132, and `kit/04-LOOK.md`, line 62, have "about -3.0 to -2.3" and are read with this. So is the copy in `kit/sheets/hands.md`, line 983.
- The alligator's pixels at tick {{TICK}} (`state.tick` of `boardwalk.look` in `views`), in the manager's own drawing at 1280x720 of the layout's boxes and the build's skin, not the build's renderer. {{PIXELS}} What the new branch covers in `alligator.test` is UNKNOWN until the view is placed. The build's own test of that tick, `tests/creatures/alligator-judged.test.ts`, passes with this file applied and finds {{TICK}} again.

Rule 4. The split plank that floats in `LOOK` is not laid: it would lie across the alligator's line and on the floor a fall ends on. The note of "Loose plank standing on end at the break" says so.

Rule 5. The build's own checks, MEASURED by the manager at commit {{TESTED}} with this file applied.

{{CHECKS}}

## Part B · A view and a rule in words

Rule 6. A close view of a causeway head. Names: `views` in `config/showcase.json`; `kit/03-METHOD.md`, line 157; `kit/08-BUILD-ORDER.md`, lines 129 and 136; `kit/07-QUALITY-BAR.md`, Judged views.

- The hero's early test asks for "a close still at the film tier beside its sheet". No view in `views` was that still, so the judged list had none. This addendum writes the view `causeway.head`.
- It stands in the unit `causeway`, not in the look-sample unit. `causeway` has it as a second view, as the look-sample unit has `boardwalk.look`.
- Its camera stands at `walk.eyeHeightM` over the floor, at a place where the walker can stand, in front of the head made from `T-G` and no further than 2.5 m from its face, looking at the face. It is `formats.captureFovDegrees` wide, at the film tier and at `formats.sceneStill`, with `beside` `none`. Its `lookTargets` are `S04`, read for the place and the head in it, and `T-G`, read for the head. Neither is read for the camera.
- The builder places it in Phase 3, as it places `alligator.test` and `hands.test`, and records the place, the state and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder".
- Every critic but R1 judges it. R1 keeps the head's compare still, alone on plain grey, laid out as its sheet.
- While a stand-in stands in its frame, rule 35 of `kit/shared/quality-bar.md` holds its score as it holds any still's. The faults listed on the head and its roots are what the early test reads.
- It is not a frame of Review stop 1. (`kit/03-METHOD.md`, line 157.) At a later review stop that shows the causeway it is shown beside its look targets, as `alligator.test` is.

Rule 7. A part that an addendum ends. Names: `parts/PARTS.json`; `kit/05-ARCHITECTURE.md`, line 141; `kit/03-METHOD.md`, line 69.

- Line 141 stands. No row leaves the register.
- A part ends only where an addendum of the manager's ends it by name. The build ends none by its own word; where it holds that a part has no place any more, the lead asks.
- The row of an ended part stays as it last stood and carries the mark `ended`, with the addendum, its rule, and the commit at which the last of the part left the drawing, the solids and the code. `npm run parts` writes the mark from the `parts.json` beside the folder's drawing, as it writes every row. How the row carries the three is the tools' to shape.
- Ended rows are counted apart, as `ended` in `counts`, and in no state's count. Where the kit asks that every part be `built` or `fallback`, or that no part be a `stand-in` (`kit/07-QUALITY-BAR.md`, line 40; `kit/09-QA-GAUNTLET.md`, lines 59 and 130), an ended row is passed over.
- The parts check lets the mark stand only when the addendum it names lies in `kit/addenda/` and ends the part by name, no file draws the part or stops a body with it, and the `standins` view flags no pixel of it. Otherwise the check fails. A stand-in that still stands is never passed by this mark.
- This rule ends two parts of the unit `roots` by name, as rule 4 of addendum 009 meant: the two rows whose names begin "STAND-IN to the wall: Webs across the far end". Their marks name this rule.

## What is whose

- The manager's: every rule and value, under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`). Nothing here is his wording.

## What it changes

- `world/layout.json` and its copy in `planning/`: two entries of area 2 and one line of `rulings.changed`. Its sha256 is {{SHA}}.
- `config/showcase.json`: `world.layout.sha256`; the entry `layout` of `settled`, its `point` and its `from`; `world.stillOpenNote`; `units.boardwalk.build.noStop` and `noStopNote`; `causeway.head` in `views`. No other key.
- `kit/sheets/boardwalk.md`, lines {{SHEET_A}} and {{SHEET_B}}: the copies of the two entries.
- `planning/Swamp Temple Expedition - World Layout.md` and `kit/addenda/README.md`: one line each.
- No other kit file. These lines do not list `causeway.head` and are read with rule 6: `kit/02-SUBJECT.md`, line 502, `kit/05-ARCHITECTURE.md`, line 87, and `kit/07-QUALITY-BAR.md`, lines 95, 121, 136, 149 and 216. So are `kit/08-BUILD-ORDER.md`, lines 136, 177 and 220, `kit/09-QA-GAUNTLET.md`, lines 57 and 58, and `AGENTS.md`, line 176. So are the copies of these lines in `kit/sheets/`.

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most.
- Under "Decisions made by the Builder": what rule 6 asks.
- None of this is a stop.
