# kit_architecture_writer: reports of round five
I own `kit/05-ARCHITECTURE.md` in both kit drafts: <manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md.

A note on this record, written 3:28 AM MT, Dec 2. The first two reports below are not word for word. I no longer hold the text I sent at 3:16 AM MT. They are rebuilt from what I can check now: the copies of both files I kept before the round (`<manager's machine>/tmp/S.before6`, `<manager's machine>/tmp/D.before6`, 3:15 AM MT; `<manager's machine>/tmp/S.before7`, 3:16 AM MT), the files as they stand, and FIX-LIST-5.md. What changed in the files is MEASURED from those copies. The wording of the report, and which five calls I named as my own, are recalled. The message of the third report is word for word.

## Report sent 3:16 AM MT, Dec 2 (recalled, not word for word)

Fifth-round report: kit/05-ARCHITECTURE.md, both kit drafts. Hand-written files, edited in place by one script (each old text found exactly once, then replaced). No other file touched, no commit, no picture opened, no new slot.

FILES CHANGED (MEASURED from the kept copies)
- Swamp-Temple-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 286 lines before, 287 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/05-ARCHITECTURE.md: 285 lines before, 286 after.
- The one added line in each is the new bullet of The state on a set-back in the escape.

THE FIX LIST
- Item 1, the escape test, Desert, Tests: applied. "a quarter of the speed the config gives for where he is (`walk.walkSpeedMps`)" is now "a quarter of `walk.walkSpeedMps`". The Swamp's line stands, with `walk.wadeSpeedMps` in water.
- Item 2, the body's width, both: applied. The `walk` row of the config table names the body's width (`walk.bodyWidthM`). The line on the `colliders` view says "The walker's shape is `walk.bodyWidthM` wide."
- Item 3, the set-back, The state, both: applied. "changes the state in one way only" is gone. A catch "does three things and nothing else": the flash for `danger.flashSeconds`, the walker at the set-back point, the obstacle put back as `kit/02-SUBJECT.md`, How danger works, says for it. A new bullet tells what a set-back puts back in the escape, which point it is, and that the idol (Desert: the mask) is in the walker's hand after it; it is marked "the manager's call (Dec 2, 2026)". The Desert bullet names the bridge whole and the four blades. The list of what the state is gains, in the escape, "the room furthest toward the way out that the walker has come into, how that room stood when the walker came into it".
- Item 4, the brush, Desert, the `messages` row: applied. "the brush, which is on the belt from the start, is listed there too."
- Item 5, the places a thing cannot be reached: nothing to change. Neither file lists the places; the state test says "a thing that cannot be reached is back at its `returnsTo` after `messages.returnSeconds`".

MY OWN CALLS (five; the list is rebuilt from the changes in the files that the fix list did not spell out)
- "the body's width" is added to the keys the builder may tune, in the list of what a config note calls a starting number.
- The list of what the state is also holds "how that room stood when the walker came into it", since a set-back puts the room back to that.
- The `compare` row of the command table: "A view whose `beside` is "none" is put beside its look targets".
- The public review page, the units section: "and a unit with no picture at its camera beside its look targets, named as look targets in the words that go with them".
- Tests, the escape, both: one sentence for a walker caught after turning back through a doorway: he stands at the point of the room furthest toward the way out that he has come into, and that room is as it stood when he came into it.

A GAP I NAMED
- Swamp, Tests: the pass test of the three logs was named in no line of Tests. I asked whether to add one.

TOLD TO THE MANAGER (not mine to edit)
- The configs, at my last read, lacked `walk.bodyWidthM`, the new words of `messages.unreachable`, the idol's and the mask's `returnsTo` to the hand, the Desert brush in `messages.neededLater`, and the Desert key room's new point in `danger.causes`. These are the config writer's.

CHECKS
- No `<FILL`, no entry number, no working paper named, no "362", no "6:02" in either file.

Fifth-round fixes delivered to the manager.

## Follow-up sent 3:16 AM MT, Dec 2 (recalled, not word for word)

The manager's answer at 3:15 AM MT: the five calls stand; add the one line for the logs in the Swamp, a citation plus one clause, with none of the calculated figures; the Desert file gets no such line.

Done. Swamp kit/05-ARCHITECTURE.md, Tests, one new line (line 279; the file is 288 lines): "- The logs: the pass test of the three logs runs under `npm run walk`, by lists that start from the sill a little apart through one whole swing and walk without stopping along the builder's logged line. What counts as passable: `kit/02-SUBJECT.md`, How danger works." No figure is printed. The Desert file is unchanged at 286 lines. Fifth-round fixes delivered to the manager.

## Report sent 3:28 AM MT, Dec 2

The message, word for word:

Nothing to change in kit/05-ARCHITECTURE.md, either kit draft; neither file was edited (Swamp 288 lines, Desert 286): no "other hand", no "set back to the door he came into that room by", no line on when the With Prompt cut may be made, and the `film` row says only "the prompt text" and does not describe promptNote. Saved to reports5/kit_architecture_writer.md, with one thing you should know: my 3:16 AM report and its follow-up are rebuilt there from my kept copies of the files and marked "recalled, not word for word", because I no longer hold their exact text. Fifth-round follow-up delivered to the manager.

What I checked for it (MEASURED by search in both files, 3:27 AM MT):
- The torch (Desert): named only as riding in an iron holder and among the fires that are lit. The file never says where the torch comes back. "other hand" is in neither file.
- The set-back (Desert): the file says "set back to that room's point", the point of "the room furthest toward the way out that the walker has come into", and on the bridge "the doorway on the far ledge". No line says "the door he came into that room by".
- The prompt (both): Recording and rendering says the two cuts are made from the same frames and only the opening differs, and cites `kit/03-METHOD.md`, The prompt opening. It gives no test for when the With Prompt cut may be made. "holds his text", "asked at the rough cut" and "promptNote" are in neither file.
- The Tests section names the checks; the turn-back-through-a-doorway sentence is there in both, as the contract now says.
