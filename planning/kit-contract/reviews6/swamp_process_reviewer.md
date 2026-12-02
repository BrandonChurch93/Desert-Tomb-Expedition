# Sixth check: Swamp draft, the process half

From swamp_process_reviewer, for the manager. Written 3:39 AM MT, Dec 2, 2026.

Scope: the fifth-round fixes (C76 to C98) and what they broke, in `AGENTS.md`, kit files 01, 03, 05, 07, 08, 09, 10, `kit/PROGRESS.md`, `kit/addenda/README.md`, and the config's keys for work, review, quality, film, export and ElevenLabs. Read-only. Paths below are inside `repos/Swamp-Temple-Expedition/planning/kit-draft/`.

How it was read: by search and by the lines the entries name, not cover to cover. `check_kits.py` was run and prints PROBLEMS: 0; nothing it checks is repeated here.

## Counts

- A, my findings of the fifth check: 5 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED.
- B, entries C76 to C98 in my half: no miss of a ruling in a file the entry names. Two lines the entries did not name still say the old thing (SP6 N5).
- C, new findings: 0 STOPS A BUILD, 4 MISLEADS, 4 WORDING.

## A. My findings of the fifth check

- Old finding 2 (Review stop 1, one sentence for when it is delivered): FIXED. `kit/08-BUILD-ORDER.md:133` now has one sentence: delivered when the sample is `clear` or a quarter of the quality hours are used, whichever comes first, but never while a stand-in is left in the look-sample unit. MEASURED.
- SP5 N1 (the escape test, how the walkers move): FIXED. `kit/03-METHOD.md:226`, `kit/07-QUALITY-BAR.md:51`, `kit/08-BUILD-ORDER.md:148` and `kit/09-QA-GAUNTLET.md:36` all have three scripted walkers and "a quarter of `walk.walkSpeedMps`", wade speed in water. "at a slow walk" and "more slowly than the layout's speeds" are in no file. `kit/05-ARCHITECTURE.md:282` keeps its words, as ruled. MEASURED.
- SP5 N2 (the name of the model test file): FIXED. `kit/12-SOUND.md:202` says "named by `export.files.soundModelTest`", and the config has that key. MEASURED.
- SP5 N3 (a unit with no picture at its test camera): FIXED in every place Brandon is shown a unit. `kit/07-QUALITY-BAR.md:94`, `:133`, `:206`, `:212`; `kit/08-BUILD-ORDER.md:158`, `:165`, `:206`, `:218`, `:267`; `kit/09-QA-GAUNTLET.md:57`, `:58`; `kit/10-KICKOFF.md:56`, `:58`, `:79`; `kit/PROGRESS.md:46`, `:48`; `AGENTS.md:170`; `kit/01-BRIEF.md:48`; `kit/05-ARCHITECTURE.md:267`; config `review.stops`, stop 3, `shows`. MEASURED. Two leftovers in wording are SP6 N3 and SP6 N8.
- SP5 N4 (the boat index): FIXED. `kit/02-SUBJECT.md:86` says the walker boards at point 14 and that `boat_from_index` is 15, the first point reached by boat. Checked against `world/layout.json`. MEASURED.

## B. Entries C76 to C98 that reach my half

Each line: the entry, where the ruling stands, and whether any file says otherwise. All MEASURED by search unless marked.

- C76 (escape test): in place in 03:226, 07:51, 08:148, 09:36, in the same sense. No miss.
- C77 and C95 (units with no picture): in place in the files listed under SP5 N3 above. No miss of the ruling. See SP6 N3 for words that now sit badly beside it.
- C78 (Review stop 1): in place in 08:133. No miss.
- C79 (model test file name): in place in 12:202 and the config. No miss.
- C80 (the body's width) in my files: 05:86, 05:104, 05:165, 03:224, 03:226, 07:52 cite `walk.bodyWidthM`; the key exists and the config's `walk.note` describes it the same way. No miss.
- C83 (how a room stood when the walker is set back) in my files: 05:111, :113, :114, 08:148, `kit/PROGRESS.md:139`. "changes the state in one way only" is gone. No miss.
- C85 and C95 (Phase 5 and Review stop 2): the words are in 08:189, 08:217, `kit/PROGRESS.md:47` and 12:115. No file says the old thing. The new words do not hold together: SP6 N1.
- C86 (boat index): in place in 02:86. No miss.
- C87 (the walk's times): 01:64, 10:124, `kit/PROGRESS.md:235`, 02:22 and the config agree. Checked against `world/layout.json`, not the contract: stops of 2 s, 3 s and 6 s on the escape make 11 s; 84 + 11 = 95 s; the whole is 368 s; the escape path splits at point 14 into 72.6 m in all with 36.2 m by boat. No "362" and no "6:02" in any file. No miss.
- C90 (the program's test for the sound model pick): in place in `AGENTS.md:226`, 10:81, 08:248, `kit/addenda/README.md:10`, `kit/PROGRESS.md:84`, 07:109. Two lines the entry did not name still use the old wording: SP6 N5.
- C91 and C95 (a service whose terms limit where its outputs may be shown or used): in place in 03:127 and 03:152, 01:201, 10:186, and the config's `method.heroMeshesNote`, `method.sceneryNote` and the third unknown's fallback, in the same sense. No miss.
- C93 (the test of `film.promptText`): the config's `film.promptText` reads "asked at the rough cut" and `film.promptNote` carries the test; 08:201, 08:248 and 08:249 use "still reads" and "no longer reads". "holds no text", "holds his text" and "holds none" are in no file. No miss of the ruling. Who puts the text in is open: SP6 N2.
- C97 (the one more list of the escape test): in place in 08:148, 07:51 and 05:282. No miss. See SP6 N6.
- Words the fix lists say must be gone: none found in `AGENTS.md`, `README.md`, `kit/*.md`, `kit/addenda/README.md` or the config.
- No entry number, no name of a working paper, no italics and no nested list were found in a kit file.
- Config keys cited in the changed places: every one exists.

## C. What the fixes broke

### SP6 N1. MISLEADS. Phase 5 and Review stop 2: "owed" and `not reached` both fit the case with no cap, and "owed" has no place to be written

- Where: `kit/08-BUILD-ORDER.md:189` (Phase 5, Done when) and `kit/PROGRESS.md:47` (the Phase 5 row). MEASURED.
- What is wrong, first: both say that where rows of `elevenlabs.order` "wait for his cap or his pick" the stop is "logged as owed", and then that "with no cap" the stop is "logged as `not reached`". With no cap, every row waits for his cap. So the commonest case is covered by both clauses and gets two different words.
- What is wrong, second: "owed" is not a value the stop's line can hold. `AGENTS.md:148` says the three stop lines under Status "each end in `not reached`, `waiting` or `approved`, and nothing else", and `kit/08-BUILD-ORDER.md:227` gives the same three. A builder is told to log the stop as owed and is told the line may not say so.
- Smallest fix: in both lines drop "his cap or" from the owed clause, so it reads "where rows wait for his pick". Then say where owed is written: the stop's line under Status stays `not reached`, and one line under Open items says Review stop 2 is owed and what it waits for.
- Whose file: the build-order writer (08) and the core writer (`kit/PROGRESS.md`).

### SP6 N2. MISLEADS. The test of `film.promptText`: no file says who puts Brandon's text into the key

- Where: config `film.promptNote`; `kit/addenda/README.md:5` to `:14`; `kit/08-BUILD-ORDER.md:78`; `kit/01-BRIEF.md:74`; `kit/03-METHOD.md:304`. MEASURED.
- What is wrong: `film.promptNote` says the key reads "asked at the rough cut" "until Brandon's text is put there by the manager's addendum". The addenda README lists what changes only by addendum (four things, then two more) and `film.promptText` is not among them. 01:74 says only that the text "goes into `film.promptText`". 08:78 asks the question and does not say what the builder does with the answer. Two readings: the builder writes the text into the config when Brandon types it in the build chat; or the builder logs it and waits for an addendum. On the second reading nothing tells the builder to pass the text on, and the With Prompt cut and `BUILD COMPLETE` wait on it.
- Smallest fix: add `film.promptText` to the list in `kit/addenda/README.md`, with the sentence already used there for the cap: text typed in the build chat is logged under "Notes from Brandon" and passed on in one `FOR THE MANAGER:` line, with no config edit. Add one clause to 08:78 that points to it. Or, if the builder is meant to write it, change `film.promptNote` to say so.
- Whose file: the core writer (addenda README) and the build-order writer (08), or the config writer.

### SP6 N3. MISLEADS, low. "No picture beside it" now stands next to "shown beside its look targets"

- Where: `kit/07-QUALITY-BAR.md:159` and `:160`, `kit/08-BUILD-ORDER.md:127`, `kit/02-SUBJECT.md:503`, and the config's notes on the two views, against 07:94, :133, :212 and 08:165, :206. Also `kit/05-ARCHITECTURE.md:198`, the `compare` row. MEASURED.
- What is wrong, first: the older lines say the alligator and hands stills have "no picture beside it". The new lines say each is shown as its still beside its look targets. Read together, the same still has no picture beside it and has pictures beside it.
- What is wrong, second: 05:198 now says "A view whose `beside` is "none" is put beside its look targets". Three other views have `beside` "none" and look targets: `roots.walker`, `spider.walker` and `escape.walker`. 07:131 and 08:160 say those are made with no picture beside them and are not added to a review stop. As written, the `compare` row covers them too.
- Smallest fix: in 07:159, 07:160, 08:127 and 02:503 say "no picture at its camera" in place of "no picture beside it". In 05:198 say "A test view whose `beside` is "none"".
- Whose file: the quality writer, the build-order writer, the subject writer, the architecture writer.

### SP6 N4. WORDING. "The caption line of the status" names a line that does not exist

- Where: `kit/08-BUILD-ORDER.md:206`. MEASURED.
- What is wrong: it says the mark for the two units is "in the words that go with the pictures, the caption line of the status". `kit/shared/status.md` has no caption line; it has "Attached:". The `REVIEW` block in `kit/shared/closing-blocks.md` has "Attached files:". No status format uses the word caption.
- Smallest fix: name the line, "the `Attached files:` line of the `REVIEW` block", or drop "the caption line of the status".
- Whose file: the build-order writer.

### SP6 N5. WORDING. Two lines still test the sound model pick the old way

- Where: `kit/07-QUALITY-BAR.md:340` ("which is when `elevenlabs.soundModelWords` holds his words") and `kit/09-QA-GAUNTLET.md:92` ("before `elevenlabs.soundModelWords` held his words"). MEASURED.
- What is wrong: the key always holds words; before his pick it holds a sentence that begins "Not picked yet." The ruling's test is that the key no longer begins with those words. 07:109 has it; these two do not.
- Smallest fix: use the test's words in both lines.
- Whose file: the quality writer.

### SP6 N6. WORDING. The one more list of the escape test does not say which doorway

- Where: `kit/08-BUILD-ORDER.md:148` and `kit/07-QUALITY-BAR.md:51`; also `kit/09-QA-GAUNTLET.md:36` and `kit/03-METHOD.md:226`. MEASURED.
- What is wrong: 08 and 07 say a walker "turns back through a doorway". The escape has three doorways between its four rooms. One builder tests one, another tests three. 09 row 7 and 03:226 name the set-back point and run no list for the doorway case; the entry did not name them, so this is uneven, not a miss.
- Smallest fix: "at each doorway between two rooms of the escape", or "at one doorway, the builder's choice, logged". One clause in 09 row 7 to match.
- Whose file: the build-order writer and the quality writer.

### SP6 N7. MISLEADS, low. The logs row fails a walker who "touches a wall", and the worked lines touch it. For the world reviewer to confirm

- Where: `kit/07-QUALITY-BAR.md:52`, against `kit/02-SUBJECT.md:282`. STATED from the fifth-round entries on the logs and from `kitgen/calc/logs_pass.out.txt`; not measured again by me.
- What is wrong: the new fault is "a walker on the logged line touches a wall or a pier". The calculated lines put the body's edge exactly at the wall (1.05 + 0.2 = 1.25) and exactly at the pier's face (0.90 + 0.2 = 1.10). The "about 0.7 s" that 02:282 prints is at zero clearance. A line that keeps any clearance has a shorter window, near the half-second pass line. So a builder who obeys the fault may not reach the window the kit promises.
- Smallest fix: in 07:52 say "is stopped by a wall or a pier" in place of "touches", or say in 02:282 that the 0.7 s is with the body against the wall.
- Whose file: the quality writer and the subject writer.

### SP6 N8. WORDING. The file name for a unit's still says "Beside Its Picture" for the two units that have none

- Where: config `export.files.unitStill`, "Swamp Temple Expedition - <Unit> Beside Its Picture <NN> - <Res>.png", against the config's `review.stops`, stop 3, `shows`. MEASURED.
- What is wrong: the alligator and hands stills are now shown beside their look targets, "not as a camera match". The only name pattern for a unit's still calls the file "Beside Its Picture". The name Brandon sees says the thing the mark says it is not. No kit file cites this key, so no test fails.
- Smallest fix: one more key, for example `unitStillLookTargets`, "<Unit> Beside Its Look Targets <NN>"; or one sentence in `export.note` that the two units use that wording.
- Whose file: the config writer.

## The writers' own calls in my half (`reports5/`)

- Build-order writer. The Phase 2 Done-when clause for the logs (08:106): holds. The `BUILD COMPLETE` clause (08:267): holds. The planner's-call mark kept in 08:133: holds. "The question is asked" in Phase 7 step 2: holds. 08:231 left as "the prompt text if it is still missing": holds; it is plain words and names no key.
- Quality writer. The one more list and its fault in 07:51: holds, and the later entry confirms it; see SP6 N6 for which doorway. The clause in 07:206: holds. The fifth fault of the logs row: holds in sense; see SP6 N7 on "touches". The semicolons in 09 row 7: holds. The calls on tools and hands are the world half and were not read.
- Core writer. The stamps "3:04 AM MT" in `kit/PROGRESS.md`: hold; they match the heading of the fifth round. The program's test in `kit/addenda/README.md:10` and under Sound in `kit/PROGRESS.md`: holds. The opening of the set-back line: holds.
- Agents writer. Line 170 naming the two units and keeping "unmarked" for the pictures: holds. Line 138 left as "if it is still missing": holds.
- Architecture writer. The state list gaining how that room stood: holds. The review-page clause (05:267): holds. The Tests sentence on the doorway: holds. The `compare` row: does not fully hold; see SP6 N3. The body's width among the keys the builder may tune (05:104): holds; the config's `walk.note` says the same.
- Brief writer. Lines 48, 150 and 201: hold.
- Method writer, the part in my half. The set-back bullet, the `walk.bodyWidthM` citations, "it" for a scripted walker, the pointer naming both places: hold in the lines read (03:127, :152, :224, :226). The rest of 03 was not read again.
- Config writer, my keys. The word order of stop 3's `shows`: holds. The order of `method.heroMeshesNote`: holds. The addition to the third unknown's fallback: holds.
- Sound writer. 12:115 and 12:202: hold.

## Seen in passing, older than round five

- The config's `method.sceneryNote` says the switch changes only by addendum "and after Phase 3 has made the look-sample unit both ways". `kit/08-BUILD-ORDER.md:120` says the unit is made both ways "only if an addendum has switched `method.scenery` on". Each waits for the other. Not a fifth-round change; one line for the list.

## Not checked

- `kit/00-README.md` and `kit/CLOCK.json`: the writers report no change in round five; not read again.
- The world half: the logs' figures against the layout, the round door's gap, the four escape points, tools and hands, and `kit/02-SUBJECT.md` beyond lines 22, 86, 282 and 503.
- The Desert draft. Pictures were not opened.
- SP6 N7 rests on the calculation file and the entries, not on my own measure.

Sixth check delivered to the manager.
