# kit_architecture_writer: sixth-round report
I own `kit/05-ARCHITECTURE.md` in both kit drafts: <manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md.

## Report sent 4:11 AM MT, Dec 2, 2026

Started 4:08 AM MT, done 4:11 AM MT. Hand-written files, edited in place by one script (each old text found exactly once, then replaced). Copies from before the round: `<manager's machine>/tmp/S.before8`, `<manager's machine>/tmp/D.before8`. No other file touched, no commit, no push, no picture opened, no new slot.

Files changed, lines before and after:
- Swamp `kit/05-ARCHITECTURE.md`: 288 before, 288 after. Eight lines changed: 111, 114, 165, 198, 277, 278, 279, 282.
- Desert `kit/05-ARCHITECTURE.md`: 286 before, 286 after. Seven lines changed: 111, 114, 164, 197, 276, 277, 280.
- The two versions still differ in 19 places, project facts only.

Each entry of the sixth check:
- C99: applied. Both: the `colliders` line reads "The walker's shape is round, seen from above, and `walk.bodyWidthM` across." Swamp, Tests, the logs line: "two whole swings"; added "A log touches the walker when the log or one of its spikes meets the walker's shape. The test is run on the stand-in logs in Phase 2 and again when the unit `logrun` lands." `logrun` is a unit id in the Swamp config; `walk.bodyWidthM` is in both configs (0.4).
- C100: applied, Swamp. Tests, the escape line, gains "At the round door, lists on straight lines 0.1 m apart across the log run head for the last gap, and every one gets through without coming to a stop (`kit/02-SUBJECT.md`, How danger works)."
- C101: applied, both. The state: "(in the escape, the point of the room named below, wherever the walker is caught)" after the set-back point; "(at the start of the escape, the heart)" in the Swamp and "(at the start of the escape, the burial chamber)" in the Desert. The set-back bullet: "puts the room of the walker's set-back point back"; "a room counts as come into when the walker passes its point going out (the line through the point, across the way), it is set as the walker passes that room's point going out"; "The water of a room behind the set-back point does not catch the walker who stands at or beyond that point." (Desert: "The sand"). Tests, the walk line: "(in the escape the obstacle is the room of the walker's set-back point, wherever the walker is caught)". Tests, the escape line: "One list is run for each doorway between two rooms of the escape." Desert adds "A fall into the shaft in the escape is a catch like the others." Checked against `danger.causes`: the Swamp's escape has four rooms and the heart is the first; the Desert's has six and the burial chamber is the first.
- C102: applied, both. Tests, the state line, ends "and shows no dropped words meanwhile."
- C103: not in my files.
- C104: nothing to change. The list of keys the build never tunes does not name `film.promptText`; the words are in neither file.
- C105: applied, both. The `compare` row: "A unit's test view whose `beside` is "none" is put beside its look targets". The Swamp adds "; the walker's stills are not". "no picture beside it" stands once in each file, in the general line on sizes, which the entry keeps.
- C106: not in my files.

Words that must be gone: every word of the list (Swamp, both, Desert) searched in both files after the change: no hit. No entry number, no name of the manager's working papers, no `<FILL`, no "362", no "6:02".
Words that must be there: "round, seen from above" once in each; "that room's point going out" once in each; "the room of the walker's set-back point" twice in each; "two whole swings" once in the Swamp.
Changed lines read back once, all of them, in both files: each reads as one sentence run or one table row, and the shared text is word for word the same in the two versions.

Where the list and an entry differ:
- The doorway list. The entry on the escape gives one full sentence for the list at each doorway ("For each doorway between two rooms of the escape (three here), one list passes the point of the room beyond it, turns back past that point into the room behind and stops there ...") and says it is told the same way in every file that tells the test. The list gives my file the short sentence "One list is run for each doorway between two rooms of the escape." I wrote the list's sentence. My Tests section names the checks and the lists are told in `kit/07-QUALITY-BAR.md`, as the contract confirmed in the fifth round, so I read the two as agreeing. If you want the full sentence in 05 it is one edit.

Disagreements with a source: none found.

Calls of my own:
- The two new sentences of the logs line stand before "What counts as passable: `kit/02-SUBJECT.md`, How danger works.", so the citation still ends the line. Mine.
- The new sentence on the water (the sand) of a room behind stands right after "stays done." as the list says, before the sentence on which point it is. Mine only as to reading "after" as "directly after".

Things you should know:
- The logs line of 05 still says the lists start "a little apart" and does not print "five starts in a row" or 0.1 s. The list asks for those words in 02, 07, 08 and PROGRESS, not in 05; 05 cites `kit/02-SUBJECT.md` for what counts as passable.
- The round-door sentence prints "0.1 m", which has no config key. It is the list's own sentence and the entry's test words; I wrote it as given.
- The escape line of Tests keeps its older sentence "A walker caught after turning back through a doorway stands at the point of the room furthest toward the way out that the walker has come into". It is still true under the rule that the point, not the doorway, counts: in the Swamp's hall of roots the walker going out passes the point before the doorway. Left as it is.

A place in another writer's file that tells a fact I changed and is not in this list:
- `kit/03-METHOD.md`, the verification test of Rooms that break (the early test, Phase 4), Swamp line 226 and Desert line 217: "the walker's shape (`walk.bodyWidthM` wide)". It is not wrong, but it does not carry "round, seen from above", and the method writer's part of the list does not name it. Not edited.

Anything I could not do: nothing.

Sixth-round fixes delivered to the manager.
