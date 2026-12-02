# kit_config_writer: reports of round five
The files I own are `config/showcase.json` and `world/inventory.json` under `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`.

## Report sent 3:17 AM MT, Dec 2

From the config writer, 3:17 AM MT, Dec 2. Fifth round.

FILES CHANGED (written 3:16 AM MT; both parse as JSON; top-level key order as section 11; exactly five `<FILL` slots in each, unchanged)
- Swamp `config/showcase.json`: 1558 lines before, 1559 after (99,174 to 102,009 bytes).
- Desert `config/showcase.json`: 1488 lines before, 1494 after (97,136 to 99,971 bytes).
- No other file touched. `world/layout.json`, `world/inventory.json` and `sound/cues.json` hashes unchanged in both. No commit.

KEYS THE OTHERS CITE (all in now)
- `walk.bodyWidthM`: 0.4, right after `walk.eyeHeightM`, both.
- `messages.unreachable`: the new words, both, and the same words in the bracket of `messages.note`.
- `messages.neededLater`: idol and mask `returnsTo` "the walker's hand: the hand that held it, or the other if that one is full"; Desert gains the brush after the mask.

EACH ENTRY OF MY PART
- C76 not in my files.
- C77 applied: `review.stops`, stop 3, `shows`, both.
- C78, C79 not in my files.
- C80 applied: `walk.bodyWidthM` and `walk.note`, both; Swamp `danger.note` (the round door's last gap).
- C81 applied: Swamp `danger.note` (the logs passed along a wall).
- C82 applied: `messages.unreachable`, `messages.note`, `messages.neededLater`, `messages.neededLaterNote`, both.
- C83 applied: `danger.note`, both, after the sentence you named; Desert with the bridge and the four blades.
- C84 applied: Desert `danger.causes`, the key room of the escape, [0, -3.5, -70.0].
- C85, C86 not in my files.
- C87 applied: Swamp `walk.measuredNote`. 95 s and 368 s (6:08) stand; no new whole.
- C88 not in my files.
- C89 applied: Desert `messages.neededLater` and `messages.neededLaterNote`.
- C90 not in my files.
- C91 applied: `method.heroMeshesNote`, both.
- C92 nothing to do.

WORDS THAT MUST BE GONE
- None of the listed words is in either config. "362" and "6:02" are not there.
- Still true from round four: Swamp `267` stands only inside a picture's sha256.

CHECKED AGAINST THE SOURCES (MEASURED from the files)
- Swamp round door: the layout, area 9, has the last gap "about 0.5 m at x -1.5 to -1.0", and path point 11 is [-1.2, 0, 0], 2 s.
- Swamp stops of the escape: 2 s (point 11), 3 s (point 14, "Into the boat"), 6 s (point 16, the last look back). 84 + 2 + 3 = 89.
- Swamp logs: 1.6 long, 0.45 thick, centres z -2.4, -4.4, -6.4, travel 0.8; piers 0.15 proud at z -7.7 to -7.2; walls' faces at x 1.25 and -1.25. All as C81 has them.
- Desert key room: bounds z -70 to -66; "Far door to the gallery" centre [0.0, -2.5, -70.0]; the gallery's door at z -70.2.
- Desert brush: `hands.items.brush.ridesAt` is "the belt"; the inventory has "Brush, on the belt". Four blades: the layout's area 9 says "the four blades fall into the shaft".

DISAGREEMENTS WITH A SOURCE
- a. Desert `world/layout.json`, the escape path, point 8: [0.0, -3.5, -71.0], note "Key room door". The door itself is at z -70.0 by the key room's own doors. The config writes -70.0, as C84 rules and as the door has it. The layout's path note is the one that is off.
- b. No other entry of my part disagrees with a source.

A POINT FOR YOU, NOT CHANGED
- `walk.bodyWidthM` 0.4 against the Swamp round door's 0.5 m gap leaves exactly the 0.1 m C80 asks for, with nothing to spare. The narrowest door in the Desert layout is 1.0 m.
- Desert `messages.items`, the torch: `returnsTo` still reads "the walker's other hand, lit if it was lit". The new `neededLaterNote` says a thing that comes back to a hand takes the hand that held it. "Other" there is the hand the torch is held in (`hands.items.torch.hand`), so the two agree, but it can be read as "the hand that did not hold it". No entry changes it; I left it.
- Desert `danger.note` keeps "a walker who is caught is set back to the door he came into that room by on the way out". The new C83 sentences follow it and say which room counts. I left the older sentence as it is.

MY OWN CALLS (the config writer's)
- Stop 3 `shows`: "not as a camera match" now comes before the mark, so the C77 words sit right after the quoted mark and the sentence reads cleanly. No fact changed.
- `method.heroMeshesNote`: the three C91 sentences sit before "Never for the walker's hands.", which stays last.
- `method.unknowns[2].fallback`, both, gains "and is switched on only as heroMeshesNote has it", so the second place that tells the paid service points to the licence rule.
- Desert `messages.neededLaterNote`, the closing line: "The planner's call (Dec 1, 2026); returnsTo is the manager's call (Dec 2, 2026), and so is the brush's entry."
- The brush is not added to `messages.items` (it has no start message) and `hands.items.brush` is unchanged.

PLACES IN OTHER WRITERS' FILES THAT TELL A FACT I CHANGED AND ARE NOT IN THE LIST
- The paid model service (C91 names only `kit/03-METHOD.md` and the config). Also told, without the licence line when I read them at 3:16 AM MT: `kit/01-BRIEF.md`, Not in this project (the line on a paid picture-to-model service); `kit/10-KICKOFF.md`, Things only you decide (any spend and any sign-up). `kit/06-ASSETS.md`, Terms of the tools, already carries the licence line in the Swamp file.
- `kit/08-BUILD-ORDER.md`, Phase 2, the pick-up messages test: "a tool out of reach is back after `messages.returnSeconds`". Still true; it does not say where a thing comes back, so nothing is wrong, but it is a place that tells the fact.
- `kit/05-ARCHITECTURE.md`, Tests, the state line ("each tool rides where `hands` says ...") and the `messages` row: in the list for the brush only; both also tell where things come back.
- I did not read the other files line by line; these are from a word search.

COULD NOT DO
- Nothing.

Fifth-round fixes delivered to the manager.

## Report sent 3:28 AM MT, Dec 2 (the follow-up)

From the config writer, 3:28 AM MT, Dec 2. Fifth round, follow-up (C93 to C98).

FILES CHANGED (written 3:27 AM MT; both parse as JSON; top-level key order unchanged; exactly five `<FILL` slots in each; no new key)
- Swamp `config/showcase.json`: 1559 lines before, 1559 after (102,009 to 102,522 bytes).
- Desert `config/showcase.json`: 1494 lines before, 1494 after (99,971 to 100,506 bytes).
- No other kit file touched. `world/layout.json`, `world/inventory.json` and `sound/cues.json` hashes unchanged in both. No commit.

WHAT CHANGED
- 1. C93, both: `film.promptNote` gains one sentence: promptText reads "asked at the rough cut" until Brandon's text is put there by the manager's addendum, and his text is in when promptText no longer reads "asked at the rough cut": that is the test a program runs. Marked the manager's call (Dec 2, 2026). `film.promptText` still reads "asked at the rough cut".
- 2. C94, Desert: the torch's `returnsTo` in `messages.items` is now exactly "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit". No other value in the Desert config said "other hand"; searched, none found.
- 3. C95, Desert `danger.note`: the sentence is now "Each room of the escape is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus." Nothing else in the note changed.
- 4. C95, Swamp `danger.note`, the round door: split into three sentences as you gave them, so the door is what shuts.
- 5. C95, both: `method.sceneryNote` gains the two sentences at its end, word for word.
- 6. C96, Desert: no other value says a walker "is set back to the door he came into that room by". Searched the whole file for "into that room by" and "set back to the door": none.
- C97, C98: nothing in my file.

COULD NOT DO
- Nothing.

DISAGREE WITH
- Nothing. One small thing to know: `method.sceneryNote` now has two sentences in a row that begin "The addendum" (the one on the paid call that made each splat file, then yours). Both are true; I left them as given.

SAVED
- This report and the 3:17 AM MT report are in <manager's machine>/kitgen/reports5/kit_config_writer.md.

Fifth-round follow-up delivered to the manager.
