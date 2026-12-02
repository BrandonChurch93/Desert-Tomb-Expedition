# Sixth check, narrow: Desert Tomb Expedition, the process half

From desert_process_reviewer to the manager. Started 3:31 AM MT, written 3:40 AM MT, Dec 2, 2026 (both read from the clock).

Scope: the fifth-round fixes (C76 to C98) and what they broke, in `AGENTS.md`, kit files 00, 01, 03, 05, 07, 08, 09, 10, `kit/PROGRESS.md`, `kit/CLOCK.json` and the config's keys for work, review, quality, film, export and ElevenLabs. Read-only. No file of the draft, the layout or the contract was changed. Nothing committed. No picture opened.

Paths are under `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`. "config" is `config/showcase.json`. Line numbers were read at 3:32 to 3:39 AM MT; the kit files were last built at 3:27 AM MT (05 and AGENTS at 3:15 and 3:14).

## Counts

- A: 9 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED.
- B and C, new findings: 0 STOPS A BUILD, 3 MISLEADS, 5 WORDING.
- The manager's checker prints PROBLEMS: 0 on this draft (MEASURED, run at 3:38 AM MT). Nothing below repeats what it checks.

## A. My findings of the fifth check

- DP5 N1: FIXED. "a quarter of `walk.walkSpeedMps`" is in all five places: `kit/03-METHOD.md`:217, `kit/05-ARCHITECTURE.md`:280, `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/09-QA-GAUNTLET.md`:36. "at a slow walk" and "more slowly than the layout's speeds" are gone. MEASURED.
- DP5 N2: FIXED. `kit/08-BUILD-ORDER.md`:188 asks for the block of stop 2; :216, `kit/PROGRESS.md`:47 and `kit/12-SOUND.md`:114 carry the rest. The new words have a fault of their own: DP6 N1. MEASURED.
- DP5 N3: FIXED. The three places read the same in config:892 and :903, `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39, `kit/PROGRESS.md`:135 and `kit/02-SUBJECT.md`:343. MEASURED.
- DP5 N4: FIXED. The brush is in `messages.neededLater` with "Pick up your brush." and "the belt" (config:876); told in `kit/03-METHOD.md`:265 and :266, `kit/05-ARCHITECTURE.md`:89 and :111, `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39, `kit/PROGRESS.md`:136. `hands.items.brush.ridesAt` is "the belt" too. MEASURED.
- DP5 N5: FIXED. `kit/02-SUBJECT.md`:343 cites `messages.items` and `messages.neededLater`. MEASURED.
- DP5 N6: FIXED. `kit/09-QA-GAUNTLET.md`:36 reads "nothing done before it is undone, but for the key room, as above". MEASURED.
- DP5 N7: FIXED. `kit/12-SOUND.md`:119 keeps a sound and the mix apart; `kit/01-BRIEF.md`:150 says the same. MEASURED.
- DP5 N8: FIXED. `AGENTS.md`:226 and `kit/10-KICKOFF.md`:81 give the program's test ("no longer begins "Not picked yet.""). MEASURED.
- DP5 N9: FIXED. `kit/08-BUILD-ORDER.md`:200, :247 and :248 test `film.promptText` by "reads "asked at the rough cut""; :247 says the question asks for the text again; config:1150 and :1151 agree. MEASURED.

## B. The entries, one line each

- C76: in `kit/03-METHOD.md`:217, `kit/05-ARCHITECTURE.md`:280, `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/09-QA-GAUNTLET.md`:36, in one sense. "for where he is" is gone from 05. No miss.
- C77 and its part of C95: in `AGENTS.md`:170, `kit/07-QUALITY-BAR.md`:95, :203 and :209, `kit/08-BUILD-ORDER.md`:157, :164, :205, :217 and :266, `kit/09-QA-GAUNTLET.md`:58 and :59, `kit/PROGRESS.md`:46 and :48, `kit/10-KICKOFF.md`:56, :58 and :79, `kit/01-BRIEF.md`:48, `kit/05-ARCHITECTURE.md`:197 and :266, and `review.stops` stop 3. The two units named are the two views whose `beside` is "none" in the config (`scorpion.test`, `hands.test`), each with `lookTargets`. I found no place in my half where Brandon is shown a unit and the clause is missing. No miss.
- C78: `kit/08-BUILD-ORDER.md`:133, in the entry's words; :215, `kit/10-KICKOFF.md`:83 and `review.note` agree. No miss.
- C79: `kit/12-SOUND.md`:201 names `export.files.soundModelTest`; the key is there (config:1233) and is a video name, as the line says. No file names the model test by the sampler key. No miss.
- C80: `walk.bodyWidthM` is 0.4 (config:641); `kit/05-ARCHITECTURE.md`:86, :104 and :164, `kit/03-METHOD.md`:217, `kit/PROGRESS.md`:132. The narrowest door in `world/layout.json` is 1.0 m wide (the key room's far door), so 0.4 is narrower than every doorway. No miss.
- C82, C89, C94: `kit/03-METHOD.md`:266, `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39, `kit/PROGRESS.md`:135 and :136 match the `returnsTo` of each thing in the config, and the tests name the two doors. "the walker's other hand" is gone. One fault in the rule itself: DP6 N2. One in the test: DP6 N8.
- C83: `kit/05-ARCHITECTURE.md`:113 and :114, `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/PROGRESS.md`:133, `danger.note` (config:771), in the same words. "changes the state in one way only" is gone. Two faults beside it: DP6 N3 and DP6 N4.
- C84: the point is [0, -3.5, -70.0] in `danger.causes` and `kit/PROGRESS.md`:134. The layout has the key room at z -70 to -66 and its far door at z -70.0, so the number matches its source; the layout's own escape path still has point 8 at z -71.0 with the note "Key room door", as the config writer reported. No process file prints -71.0. No miss.
- C85 and its part of C95: `kit/08-BUILD-ORDER.md`:188 and :216, `kit/PROGRESS.md`:47, `kit/12-SOUND.md`:114. Row 5 of `elevenlabs.order` is the remakes and row 6 the stop. Fault: DP6 N1. One place left out: DP6 N6.
- C90: all five places, as under A.
- C91 and its part of C95: `kit/03-METHOD.md`:125, :150 and :335, `method.sceneryNote` (config:972), `method.heroMeshesNote` (config:974), `kit/01-BRIEF.md`:201, `kit/10-KICKOFF.md`:186, in one sense. Two places that tell what such an addendum holds were not named: DP6 N5.
- C92: no entry number and no name of a working paper is printed in any kit file, in `AGENTS.md` or in the config (the "C02" and "C07" found are cue ids). MEASURED by search.
- C93: as DP5 N9 under A. No miss.
- C96: the short form is in `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/09-QA-GAUNTLET.md`:36 and `kit/PROGRESS.md`:119; the file's own sentence is in `kit/03-METHOD.md`:210 and `danger.note`. No Desert file says "set back to the door he came into that room by". No miss.
- C97: the one more list is in `kit/08-BUILD-ORDER.md`:148 and `kit/07-QUALITY-BAR.md`:52, the sentence in `kit/05-ARCHITECTURE.md`:280. See DP6 N3, N4 and N7.
- C81, C86, C87, C88, C98: Swamp only. Not read.

Words the fix lists say must be gone: none is left in my half (MEASURED by search for each). No nested list and no italics were found in the changed files (MEASURED by search).

## C. New findings

### DP6 N1. MISLEADS. Phase 5: "owed" and `not reached` are both asked of a build with no cap, and "owed" has no place to be written

- Where: `kit/08-BUILD-ORDER.md`:188 and `kit/PROGRESS.md`:47. Beside them `kit/08-BUILD-ORDER.md`:181 and :226.
- What is wrong: line 188 says the stop is "logged as owed" where rows "wait for his cap or his pick", and in the next sentence "With no cap: ... the stop is logged as `not reached`". The kit's own words for a build with no cap are that the sound "waits for his cap" (line 181). So with no cap both sentences fit, and they give two different words. Line 226 gives a stop's line under Status three values only (`not reached`, `waiting`, `approved`); "owed" is not one of them, and no line says where in `kit/PROGRESS.md` it goes. The words come from the ruling itself. MEASURED (read from the lines).
- Smallest fix: in both places write "where rows of `elevenlabs.order` wait for his pick, or for credits beyond the cap" in place of "wait for his cap or his pick"; and say where "owed" is written, for example "the stop's line under Status stays `not reached`, with "owed: waits for his pick" after it".
- Whose: the manager's ruling first; then the build-order writer (08) and the core writer (PROGRESS).

### DP6 N2. MISLEADS. The rule for two full hands sends the torch or the mask round in a circle

- Where: `messages.neededLaterNote` (config:881), `kit/03-METHOD.md`:266, `kit/07-QUALITY-BAR.md`:54, `kit/09-QA-GAUNTLET.md`:39, `kit/PROGRESS.md`:135.
- What is wrong: "if both are full, what the first hand holds goes to its own `returnsTo`, or is let fall if it has none". Since this round the `returnsTo` of the torch and of the mask is itself "the walker's hand". So if the first hand holds the torch or the mask, that thing is sent to a hand, both hands are full, and the rule starts again. Neither thing is "let fall", because each has a `returnsTo`. Both have no place to ride on the walker (`hands.items.torch.ridesAt`, `hands.items.mask.ridesAt`). The check in 07 runs its lists "with both hands full", so a builder meets this case and has no answer for it. MEASURED (read from the config and the lines).
- Smallest fix: one clause in each place: "what the first hand holds goes to where it rides (`hands.items`, `ridesAt`), or is let fall if it rides nowhere on the walker (the torch, the mask)". If the manager wants something else for a pushed-out torch or mask, it needs one sentence of its own.
- Whose: the manager's ruling first; then the config writer, the method writer (03), the quality writer (07, 09), the core writer (PROGRESS). `kit/02-SUBJECT.md`, The pick-up messages, belongs to the other half and tells the same rule.

### DP6 N3. MISLEADS. The walker who turns back through a doorway: two tests name two different points

- Where: `kit/07-QUALITY-BAR.md`:52 (the first fault of the cell against the fault for the doorway), `kit/09-QA-GAUNTLET.md`:36 ("Each time: ... the walker stands at the start of that one obstacle"), `kit/05-ARCHITECTURE.md`:277 against :280, `danger.setBack` and `danger.note` (config:681, :771).
- What is wrong: each room of the escape is one obstacle with its own point. A walker who turns back from room B into room A and stops is caught by the sand of room A. The general rule and its tests say he stands at "the start of that one obstacle", which is A's point in `danger.causes`. The new rule says he stands at B's point, the room furthest toward the way out. Both cannot be true for that one list. A careful builder can take the new rule as the narrower one, but no line says so, and the first fault in 07:52 ("anywhere but the start of that one obstacle") would mark the right result as wrong. MEASURED (read from the lines).
- Smallest fix: one clause where the general rule stands (07:52 first fault, 09:36 "Each time", 05:277, `danger.note`): "in the escape the obstacle is the room furthest toward the way out that the walker has come into, wherever the sand catches him".
- Whose: the quality writer (07, 09), the architecture writer (05), the config writer.

### DP6 N4. WORDING. "that room" in the set-back rule has nothing to point back to

- Where: `kit/05-ARCHITECTURE.md`:114, `kit/07-QUALITY-BAR.md`:52, `kit/08-BUILD-ORDER.md`:148, `kit/PROGRESS.md`:133, `danger.note` (config:771): "A set-back in the escape puts that room back as it stood when the walker came into it".
- What is wrong: in the doorway case the room he is caught in and the room of his set-back point are two rooms. The one more list (08:148, 05:280) shows the second is meant, so the build is not at risk. What the files do not say: after that set-back he stands on the door line with the room behind left "as it is", which is with its sand over eye height. Whether that sand can catch him again where he stands is UNKNOWN from the files.
- Smallest fix: "puts the room of his set-back point back"; and one clause: "the sand of a room behind him does not catch him while he stands at or beyond his set-back point".
- Whose: the manager's ruling first; then the architecture, quality, build-order, core and config writers.

### DP6 N5. WORDING. Two places that say what a switch-on addendum holds do not carry the rule on a service's terms

- Where: `kit/addenda/README.md`:8 and `kit/09-QA-GAUNTLET.md`:119.
- What is wrong: the addenda file says such an addendum "quotes Brandon's own words on the spend" and records the paid call. The gauntlet checks only that it "names the paid call that made each file". Neither says that it names the service and quotes the terms, or that a limit on where the outputs may be shown needs his own decision. The rule itself is whole in `kit/03-METHOD.md`:125 and :150, `kit/01-BRIEF.md`:201 and the config. The ruling did not name these two places. MEASURED.
- Smallest fix: one clause in each: "it names the service and quotes its terms; where the terms limit where the outputs may be shown or used, it quotes Brandon's own decision on that limit (`kit/03-METHOD.md`, Scenery from the pictures and Hero things)".
- Whose: the core writer (addenda README), the quality writer (09).

### DP6 N6. WORDING. The Phase 5 line of what each phase delivers still leaves Review stop 2 out

- Where: `kit/07-QUALITY-BAR.md`:94.
- What is wrong: the lines for Phase 3 (:93) and Phase 6 (:95) name their review stop as delivered. The Phase 5 line asks for the ledger and the credits only. `kit/08-BUILD-ORDER.md`:188 now asks for the block of stop 2, so the two lists of what ends Phase 5 differ. The gate in 08 decides, so the build is not at risk. The ruling did not name this line. MEASURED.
- Smallest fix: add "the `REVIEW` block of stop 2 delivered, or the stop logged as `kit/08-BUILD-ORDER.md`, Phase 5, says".
- Whose: the quality writer.

### DP6 N7. WORDING. The one more list is in three files and not in the other two that tell the same test

- Where: `kit/03-METHOD.md`:217 (the early test, Phase 4) and `kit/09-QA-GAUNTLET.md`:36 (row 7).
- What is wrong: both tell the three scripted walkers and stop there. `kit/08-BUILD-ORDER.md`:148, `kit/07-QUALITY-BAR.md`:52 and `kit/05-ARCHITECTURE.md`:280 have the walker who turns back through a doorway. The ruling named only those three, so this may be meant. 03:217 does point to "the line on set-backs above", and 09:36 gives the rule in a sentence. No risk to the build. MEASURED.
- Smallest fix: one sentence in each, or a citation of `kit/07-QUALITY-BAR.md`, Machine checks.
- Whose: the method writer (03), the quality writer (09).

### DP6 N8. WORDING. "each thing ... into every such place" cannot be run as written for every thing

- Where: `kit/07-QUALITY-BAR.md`:54 and `kit/09-QA-GAUNTLET.md`:39.
- What is wrong: the test drops or throws each tool and each thing of `messages.neededLater` "into every" place that cannot be reached, and now names the places and the two doors. Some pairs cannot happen. The sun disc is set in the door seal at the tomb front and stays there (SP15), before the shaft, the key room or the escape. The mask is lifted after the slabs of the key room have locked open. A builder will read "every place the thing can be taken to", so the build is not at risk. STATED from the route as the files tell it; not run.
- Smallest fix: "into every such place it can be taken to; for the sun disc, a place off the allowed floor in the camp or the canyon".
- Whose: the quality writer.

## The writers' own calls in my half

- Build-order writer. The clause in BUILD COMPLETE (08:266): holds. The planner's mark kept beside the new sentence of Phase 3 (08:133): holds. "The question is asked" in Phase 7, step 2 (08:247): holds. "the prompt text if it is still missing" left in plain words (08:230): holds, and `AGENTS.md`:138 reads the same.
- Quality writer. The one more list and its fault (07:52): holds, with DP6 N3 and N4. The lists run with the other hand free and with both hands full, and the three faults (07:54): hold, with DP6 N2. "each thing of `messages.neededLater`": holds. The clause in the line on two more rounds with no gain (07:203): holds. The semicolons of row 7 (09:36): hold.
- Architecture writer. The body's width among the keys the builder may tune (05:104): holds; `kit/02-SUBJECT.md`:379 and `kit/PROGRESS.md`:132 say the same. "how that room stood when the walker came into it" in the state (05:111): holds. The `compare` row (05:197) and the units section of the review page (05:266): hold. The sentence in Tests (05:280): holds.
- Core writer. The stamp "Dec 2, 2026, 3:04 AM MT (the manager's call)" on the new lines of PROGRESS: holds. The program's test for the model pick in PROGRESS, Sound: holds. "a catch does three things and nothing else" (PROGRESS:133): holds. The torch by the mask's rule (PROGRESS:135): holds, with DP6 N2.
- Agents writer. Line 170 names the two units and keeps "unmarked" for the pictures with the mark in the words beside them: holds. Line 138 left as it is: holds.
- Brief writer. "or beside its look targets where no picture stands at its camera" (01:48): holds. A sound and the mix kept apart (01:150): holds; it agrees with `kit/12-SOUND.md`:119.
- Method writer. The bullet on what a set-back puts back (03:211) and "a fall written into the take is stepped again from the set-back": hold. "set back to a room's point; which room's is in the next line" (03:210): holds. `walk.bodyWidthM` in the escape test (03:217): holds. The pointer to both places for the rule on a service (03:335): holds. The scripted walkers as "the walker", where 07 and 08 say "he": uneven, no risk.
- Config writer. The order of the words in stop 3 `shows`, the place of the three sentences in `method.heroMeshesNote`, the pointer in `method.unknowns`, the closing line of `messages.neededLaterNote`, and the brush kept out of `messages.items`: all hold. The two sentences in a row that begin "The addendum" in `method.sceneryNote`: true, uneven, no risk.

## What I did not check

- The Swamp draft, and the Desert files of the other half (02, 04, 06, 11, 12 beyond the lines named above, `world/`, `sound/`).
- `kit/00-README.md` and `kit/CLOCK.json` beyond a search: no entry of this round names them.
- No picture was opened and nothing was run but the manager's checker and read-only searches.
