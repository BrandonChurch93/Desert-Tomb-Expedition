# kit_quality_writer: reports of round five
I own `kit/07-QUALITY-BAR.md` and `kit/09-QA-GAUNTLET.md`, each in both clones (<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/ and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/).

## Report sent 3:19 AM MT, Dec 2

kit_quality_writer, fifth round. Started 3:14 AM MT, done 3:19 AM MT (sandbox clock, Dec 2, 2026). All changes went into the templates and facts and the four files were built again; nothing edited by hand in the output.

FILES CHANGED (lines before, after)
- Swamp kit/07-QUALITY-BAR.md: 348, 349
- Desert kit/07-QUALITY-BAR.md: 347, 347
- Swamp kit/09-QA-GAUNTLET.md: 134, 134
- Desert kit/09-QA-GAUNTLET.md: 135, 135
A search of the four files finds none of the words on the "must be gone" list, no entry number, no name of a working paper, no `<FILL`, no nested list and no italics. Only my four files were written.

EACH C ENTRY OF MY PART
- C76: applied. 07, the set-back check, both: three scripted walkers in each room of the escape, the one who stops and the one who turns back caught and set back to that room's point, the third at a quarter of `walk.walkSpeedMps` (Swamp: a quarter of `walk.wadeSpeedMps` where he is in water), never caught and never shut in; a quarter is the test's number and gets no key. Desert adds the span of the bridge. 09, row 7, both: the same three walkers with the speed.
- C77: applied. 07: the Phase 6 line of Deliverable checks and the line on what Review stop 3 shows, both; in the Swamp also the line that the walker's stills are not added to a review stop. 09: the line "One still of every unit at its test view beside its picture", both. Each names the two units of its project and says the mark is in the words that go with the pictures, never drawn on a still or on a picture (cites AGENTS.md, Blocked turns).
- C81: applied, Swamp 07, as a row of its own in the table of machine checks, right after the set-back check: "The three logs can be passed", Phase 2, with the four faults of the list. It prints none of the calculated figures; it cites kit/02-SUBJECT.md, How danger works.
- C82: applied. 07 "No tool can be lost" and 09 row 10, both: the places in the words of `messages.unreachable`, the doors by name, the rule in one line, the escape sentence, the idol (Desert: the mask) back to the walker's hand, what happens with a full hand, and the idol or mask in hand after any set-back in the escape. The Swamp's stone disc stays on the ground in front of the walker, within reach.
- C83: applied. 07, the set-back check, both: what a set-back puts back in the escape and which point, in the entry's words, with a citation of kit/02-SUBJECT.md, How danger works; the Desert names the bridge and the four blades. The new fault is in. 09 row 7 says it in one sentence with the same citation.
- C84: not in my files. Neither prints the key room's point.
- C89: applied, Desert 07 and 09 row 10: the brush is dropped and thrown like the rest and comes back to the belt.
- C90: applied, Desert 09 row 7: "nothing done before it is undone, but for the key room, as above". The other four places are not in my files.
- C78, C79, C80, C85, C86, C87, C88, C91, C92: not in my files. C80's key is cited once, in the logs row (a body `walk.bodyWidthM` wide).

DISAGREEMENTS WITH A SOURCE
- None. Checked at 3:18 AM against both configs (file time 3:16:33 AM): `walk.bodyWidthM` 0.4, `messages.unreachable`, the `returnsTo` of the idol, the mask and the brush, `danger.note`, the Desert key room's point and `review.stops` stop 3 all read as the entries say. The Swamp layout (sha256 starts c5b36392) gives the logs, the piers and the corridor as C81 has them.

CALLS I MADE MYSELF
- 07, the set-back check, both: one more list turns back through a doorway into the room behind and stops there, to test the new fault of C83.
- 07, the set-back check, both: one more fault, that after a set-back in the escape the room is not as it stood when the walker came into it, or a room behind him has changed.
- 07, "No tool can be lost", both: for a thing that comes back to a hand the lists are run with the other hand free and with both hands full. Three more faults: the idol (mask) comes back to the ground; a thing that came back to a hand leaves it before that hand next closes and opens; after a set-back in the escape the idol (mask) is not in the walker's hand.
- 07, the logs row, Swamp: a fifth fault, from C81's "what stays": the logs' places, sizes or spacing, the rope length or `walk.walkSpeedMps` was changed to make the window. The row says the builder logs line, swing time, phase and width in kit/PROGRESS.md under "Decisions made by the Builder".
- 07, both, the line on the status after two more rounds with no gain ("shows the unit beside its picture"): it takes the clause of C77 in brackets, since it also tells what Brandon is shown.
- 07 and 09, the tool check: "each thing taken later that the route needs (`messages.neededLater`)" became "each thing of `messages.neededLater`", since the Desert's brush is in that list and is not taken later.
- 09 row 7, both: the last sentence is now set with semicolons so the Desert's "but for the key room, as above" reads cleanly.

PLACES IN ANOTHER WRITER'S FILE
- kit/08-BUILD-ORDER.md, Phase 4, the escape test, both: when I read it, it did not have the case of a walker who turns back through a doorway (02, 03 and 05 have it). It is in the build-order writer's list as C83, so this may be done by now.
- kit/05-ARCHITECTURE.md, Tests, and kit/08-BUILD-ORDER.md, Phase 2, both: if they list the lists of `npm run walk`, the two I added are not there: the tool check with both hands full, and the walker who turns back through a doorway. 07 carries them either way.

COULD NOT DO
- Nothing.

Fifth-round fixes delivered to the manager.

## Follow-up report sent 3:28 AM MT, Dec 2

kit_quality_writer, fifth round, follow-up. Done 3:28 AM MT (sandbox clock, Dec 2, 2026). The changes went into the templates and facts and the files were built again. Swamp kit/07-QUALITY-BAR.md has the same checksum as before the build.

WHAT CHANGED (lines before, after)
- Desert kit/07-QUALITY-BAR.md: 347, 347. Line 52, the set-back check (C96): the short form is now "the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`)". Line 54, "No tool can be lost", the fault cell (C94): the torch comes back in the walker's hand, lit if it was lit, by the same rule as the mask: the hand that held it, or the other if that one is full.
- Desert kit/09-QA-GAUNTLET.md: 135, 135. Row 7 (line 36): the same short form (C96). Row 10 (line 39): the torch as in 07 (C94). Line 58: the clause for `scorpion` and `hands` (C95).
- Swamp kit/09-QA-GAUNTLET.md: 134, 134. Line 57: the clause for `alligator` and `hands` (C95).
- Swamp kit/07-QUALITY-BAR.md: 349, 349. Not changed.
- C93, C97 and C98 change nothing in my files.

CHECKED
- No Desert sentence of mine says "the walker's other hand" or "set back to the door he came into that room by" any longer. The words "with the other hand free" stay in the tool check of both projects: they are the test with a free hand, not where the torch comes back.
- Desert config, read at 3:27 AM (file time 3:27:05 AM): the torch's `returnsTo` is "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit", and `danger.note` has the new sentence on each room's one point. Both agree with my lines.
- None of the "must be gone" words of the fifth list, no entry number and no name of a working paper is in the four files.

COULD NOT DO
- Nothing.

DISAGREE WITH
- Nothing.

Fifth-round follow-up delivered to the manager.
