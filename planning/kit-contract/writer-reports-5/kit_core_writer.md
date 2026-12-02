# kit_core_writer: reports of round five
I own `kit/00-README.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, `kit/CLOCK.json` and `kit/addenda/README.md` in both projects, under `planning/kit-draft/` of each clone.

## Fifth-round report (sent about 3:20 AM MT, Dec 2, 2026; word for word as sent)

Fifth-round report from kit_core_writer (sent about 3:20 AM MT, Dec 2). Both clones, under planning/kit-draft/. Changed in the templates and facts, then generated again. Nothing committed.

FILES CHANGED (lines before -> after)
- kit/10-KICKOFF.md: 199 -> 199, both (edits inside existing lines)
- kit/PROGRESS.md: Swamp 289 -> 294; Desert 286 -> 291
- kit/addenda/README.md: 16 -> 16, both (one clause in line 10)
- kit/00-README.md: 96 -> 96, not changed. kit/CLOCK.json: 16 -> 16, not changed.

ENTRIES OF MY PART
- C77: applied. 10-KICKOFF step 6, step 8 and the row of stop 3 carry the plain words as given ("Two of them, the alligator and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so."; Desert "the scorpion and the hands"). PROGRESS, the rows of Phase 4 and Phase 6: the clause with the units by id, the mark "look targets: what this was made from", and where the mark goes. Checked against `views`: `beside: "none"` test views are `alligator.test` and `hands.test` (Swamp), `scorpion.test` and `hands.test` (Desert).
- C90: applied. 10-KICKOFF: "the first pass is bought once the config carries your pick (`elevenlabs.soundModelWords` no longer begins "Not picked yet.")".
- C87: applied, Swamp. 10-KICKOFF and PROGRESS say what the 11 s of planned stops are (2 s at the round door, 3 s getting into the boat, 6 s of the last look back, made from the boat). PROGRESS adds that the escape on foot alone is 89 s. No other whole is printed. Checked against the `stop_s` of points 11, 14 and 16 of the escape's path in `world/layout.json`, and `boat_from_index` 15.
- PROGRESS, Calls by the manager: applied. Both: the body width (`walk.bodyWidthM`); what a set-back puts back in the escape and which point; things that cannot be reached, with the idol (the mask) back to the hand. Swamp also: the logs along a wall with the pass line; the round door's last gap; the line of Dec 1, 11:59 PM MT on the unreachable places now carries the words of `messages.unreachable` and is marked changed Dec 2, 2026. Desert also: the key room's point in the escape, [0, -3.5, -70.0]; the brush.
- C76, C78 to C81 as text, C84 to C86, C88, C89 as text, C91, C92: nothing else in my files. The gone words: none in my ten files.

CHECKED AGAINST SOURCES
- `walk.bodyWidthM` is 0.4 and `messages.unreachable` holds the new words in both configs (read after the config writer's change); my lines use the same words.
- Swamp layout: piers at z -7.7 to -7.2, "Proud 0.15"; round door gap "about 0.5 m at x -1.5 to -1.0"; path point [-1.2, 0, 0]. Desert layout: key room z -70 to -66, far door centre z -70.0. All agree with the entries. No disagreement found.

MY OWN CALLS (kit_core_writer, Dec 2, 2026)
- The new lines in PROGRESS are stamped "Dec 2, 2026, 3:04 AM MT (the manager's call)", the time of the round's heading.
- kit/addenda/README.md (line 10) and PROGRESS, Sound, now give the program's test for the model pick ("no longer begins "Not picked yet.""), so that my files tell it one way. The list named only 10-KICKOFF for this.
- The set-back line in PROGRESS opens with "a catch does three things and nothing else" and names `danger.flashSeconds`.
- The Desert line on things that cannot be reached says the torch comes back to a hand in the same way (`messages.items`).

OTHER WRITERS' FILES
- None found that tells a fact I changed and is outside the list.

COULD NOT DO
- Nothing. The five slots are word for word as before: four in 10-KICKOFF, one in CLOCK.json, none elsewhere. No entry number and no working paper is named in my files.

Fifth-round fixes delivered to the manager.

## Fifth-round follow-up report (written 3:27 AM MT, Dec 2, 2026, by the clock; as sent)

Fifth-round follow-up from kit_core_writer (3:27 AM MT, Dec 2, by the clock). Both clones, under planning/kit-draft/. Changed in the templates and facts, then generated again. Nothing committed.

WHAT CHANGED (lines before -> after)
- kit/PROGRESS.md: Swamp 294 -> 294; Desert 291 -> 291 (every edit is inside an existing line).
- kit/10-KICKOFF.md: 199 -> 199, both.
- kit/00-README.md, kit/CLOCK.json, kit/addenda/README.md: not changed.

YOUR FOUR POINTS
1. C94, Desert PROGRESS, line 135: the torch "comes back to the walker's hand by the same rule (the hand that held it, or the other if that one is full), lit if it was lit (`messages.items`)". Checked: the config's `returnsTo` for the torch now reads "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit". "Other hand" is in no file of mine.
2. C96, Desert PROGRESS, line 119: the line now opens "the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`)", and is stamped "changed Dec 2, 2026, 1:52 AM MT and 3:27 AM MT" (read from the clock when written). Its sentence on the points is "Each room is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus." Which room's point a caught walker goes to is left to the set-back line below it, with `kit/02-SUBJECT.md`, How danger works. "is set back to the door he came into that room by" is in no file of mine. Checked: `danger.causes` holds the six rooms' points and the bridge, the key room at [0, -3.5, -70.0].
3. C95, both, PROGRESS, line 47, the row of Phase 5: the review-stop cell gains "At the end of Phase 5 the stop is delivered; or, where rows of `elevenlabs.order` wait for his cap or his pick, it is logged as owed; or, with no cap, it is logged as `not reached` (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound)".
4. C95, both, 10-KICKOFF, line 186, "Any spend and any sign-up": the sentence is added word for word after the two things the manager asks for.

CHECKS
- The five slots are word for word as before: four in 10-KICKOFF, one in CLOCK.json, none elsewhere. No nested list, no leftover template mark, no entry number and no working paper named.

MY OWN CALL (kit_core_writer, Dec 2, 2026)
- The line of point 1 keeps its stamp of 3:04 AM MT: the change is wording inside a line that already said the torch follows the mask's rule.

COULD NOT DO
- Nothing.

DISAGREE WITH
- Nothing.

Fifth-round follow-up delivered to the manager.
