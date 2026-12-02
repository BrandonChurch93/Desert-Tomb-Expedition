# Seventh fix list for the kit drafts (both projects)

From the manager, 6:24 AM MT, Dec 2. The kits are still DRAFT, ON HOLD. Nothing starts from them. This is the closing round: it answers Partner's check of the kit, the four reviewers' closing read and two builder reads. After it the drafts go back to Partner, who reads the fixes only. Read your own lines back after you change them.

## What to read

1. `<manager's machine>/kitgen/CONTRACT-CHANGES.md`, from the heading "## Seventh check (closing)" to the end: entries C109 to C135. Read all of them, not only the ones that name your files. Where an entry gives a sentence in quote marks, that sentence goes into your file as written, fitted only for "he" or "the walker" and for the project's own names.
2. Your own part of "Who does what" below. It names the entries and the places; the entry has the words. Line numbers are the Swamp's, in the files as committed at 4:22 AM MT; find the words, not the line.
3. If you want the readers' own words: `<manager's machine>/kitgen/reviews7/` (four reviewers) and `<manager's machine>/kitgen/builder-read/swamp.md` and `desert.md`. Where an entry rules, the entry wins over the reader's fix.

## Rules

- Edit only your own files, in both clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`. Change them through your generator or template where you have one.
- Only the config writer edits `config/showcase.json`. The config writer is working at the same time as you: cite keys by the names the entries give (`hold.liftedWords`, `hold.note`, `elevenlabs.heldForNotes`, `elevenlabs.soundModelWords`, the eleventh row of `method.unknowns`, the Swamp's twelfth) and do not wait.
- `world/layout.json`, `world/inventory.json` and `sound/cues.json` are not edited.
- A kit file prints no entry number (no "C113") and names none of my working papers, no reviewer, no builder read and not Partner. Where a line needs a source it says "the manager's call (Dec 2, 2026)".
- Check every number and name against the source before you write it (the config, `world/layout.json`, the research files under `planning/`). If an entry disagrees with a source, write the source's value and report it.
- Quote Brandon only from section 4 of `<manager's machine>/kitgen/KIT-DESIGN.md`, word for word, with its date and time. Section 4 gained his two lines on the hold today.
- Plain words, flat lists, no emojis, no italics. Cite another file by its heading.
- The slots are now exactly: six in each config (`hold.liftedWords` is the new one), four in each `kit/10-KICKOFF.md`, one in each `kit/CLOCK.json`. No other `<FILL` anywhere.
- No picture-to-model service is named anywhere in the kit. The scenery service is named "World Labs Atlas".
- A time stamp is written only from the clock read in the same step: `TZ=America/Boise date '+%-I:%M %p MT'`.
- No commit, no push, no deploy, no account, no paid call, no picture generation.
- When a fix in your file changes a fact another writer's file also tells, and that place is not in the list below, tell `/root` in your report. Do not edit the other file.

## Words that must be gone when you finish (search your files)

- Both: "without stopping to look"; "walked without stopping"; "the shortest a full pass can be".
- Both: "and that room is as it stood".
- Both: "the sound list with every prompt"; "its prompt and its stated cost".
- Both: "Brandon's pick of the model"; "waits for his pick"; "wait for his pick"; "before his pick"; "after he picks"; "until he picks"; "the model he picked"; "He picks the model"; "picks the sound model". "Not picked yet" stays only in `quality.pickedOn`, `kit/CLOCK.json` and the one line of `kit/05-ARCHITECTURE.md` that tells those two.
- Both: "these five as they read"; "The four slots a start needs"; "Four open lines"; "The fifth open line"; "The first four".
- Both: "Repo is private:"; "there for Brandon to run"; "expect it to cost about that many times more".
- Both, the resolution and the render host: "asked together" and "Asked together"; "together with the render host"; "asked with the resolution"; "asks it with the resolution"; "the question for the final resolution and the render host".
- Both: "until all are held".
- Both: "rising water or sand"; "(roots, vines, rubble, sand)"; "Rooms that break, flood and fill".
- Both: "while a stand-in is left in the look-sample unit:" and "once no stand-in is left in the look-sample unit" where the words "or shows in anything the stop shows" do not follow.
- Swamp: "come down the log run on straight lines"; "lists on straight lines 0.1 m apart"; "with its shafts)"; "One hero thing (Hero things): the alligator".
- Desert: "is not with the walker"; "the other five points sit"; "then fully lit at"; "in shadow, in water".

## Words that must be there when you finish

- Both, wherever the layout's times are told (config, 01, 02, 05, 07, 10, `kit/PROGRESS.md`): "planned stops".
- Both, wherever a short play is told: "takes the named fallback of".
- Both: `hold.liftedWords` in the config, `AGENTS.md`, 05, 08, 09, 10 and `kit/PROGRESS.md`.
- Both: "the manager's pick (Dec 2, 2026)" in the config and in `kit/12-SOUND.md`; "the model in use" in stop 2's words.
- Both: "World Labs Atlas" in the config, 03, 06 and 10.
- Both: "Why Metal Cabin alone" in 03; "There is no file 11" in 00; "Nothing unchanged is rendered again" in 05; "(Showcase)" and "(Ready for Review)" in 08; `kit/sheets/` in `AGENTS.md`, 00, 05 and 08; "or shows in anything the stop shows" in the config, 08 and 10; "the workspace's own picture generator" in `AGENTS.md`, 03 and 06.
- Swamp: the heading "### Fog and sun shafts" in 03. Desert: "six torches" in 03, 07 and 08.

## Who does what

### kit_config_writer: config/showcase.json, both. Do this first; the others cite your keys.

1. C114. New key `hold`, right after `plan`, with `liftedWords` and `note` as the entry writes them. The slot's text is exact.
2. C113. `walk.measuredNote`: the two last sentences on "walked without stopping to look" become the entry's words, with the project's own split and shortfall. `walk.minPlayMinutesNote`: "If it runs short the builder shortens nothing and pads nothing: one FOR THE MANAGER: line." becomes the entry's one sentence (without code marks, as the config writes names). `method.unknowns`: the eleventh row, the four fields as the entry gives them, each project its own list. `method.note`: gains the exception.
3. C116. `soundModelWords`, `soundModelNote`, row 1 of `order`, `orderNote`, `capNote`, `modelTest.note`, `statedPrices.note`, and `shows` of stop 2 in `review.stops`. `soundModel` keeps its value. After this, "Not picked yet" stands in `quality.pickedOn` alone.
4. C117. `heldForNotes` becomes the entry's text; `heldForNotesNote` as the entry says. Check that nothing else in the config needs the number.
5. C118. `settled` SP2; unknown rows 1 and 7; the Desert's row 6.
6. C119. Unknown row 1, `earlyTest` and `fallback`.
7. C121. `repo.sharedRulesNote`.
8. C122. `method.sceneryNote` and unknown row 2 name "World Labs Atlas" and cite `kit/03-METHOD.md`, Scenery from the pictures, for what it buys, what it costs and its terms. `method.heroMeshesNote` and unknown row 3 name no service and cite `kit/03-METHOD.md`, Hero things, for what a paid service would buy, its cost, the recommendation and $0.
9. C126. `review.note`: "Stop 1 is delivered only once no stand-in is left in the look-sample unit" gains "or shows in anything the stop shows", in both places the note says it. Swamp adds one sentence: the far things the stills show (the causeway and the temple front) are built in Phase 3 to the finish those views need.
10. C129. The note of `views`, `boardwalk.look` (Swamp) and `gallery.look` (Desert): one tick for both stills; the hands and tools not drawn; the carried light placed for each still at its own camera; the state of the world at that tick, in one sentence, as the entry has it.
11. C130. `performer.motionTest`: the thing that is picked up.
12. C111, Desert. `messages.wayForward`.
13. C131, Swamp. The twelfth row of `method.unknowns`. C134, Swamp. Unknown row 4, `earlyTest`.

### kit_subject_writer: kit/02-SUBJECT.md, both.

1. C109, Swamp, line 310.
2. C111, Desert, line 342 (The pick-up messages).
3. C113, line 22 (both): the label and the split.
4. C118: SP2 under Settled differences and rejected directions (Swamp 522, Desert 518).
5. C132, Desert: the gallery's kings (line 468 and wherever the sixteen are told).
6. C129: read your rows on the look-sample place (Swamp boardwalk, Desert gallery: The route, Light by area, Framing checks). Where one tells which torches burn in `S08`, where the alligator is, or what the stills hold, make it agree with the entry. Report what you changed.
7. C130: What the walker can do stays. Check that nothing in 02 gives the clip another thing to pick up.

### kit_method_writer: kit/03-METHOD.md, both.

1. C123: the Starting baseline paragraph.
2. C113: The fallback chain (the exception) and The performer (the new bullet).
3. C118 and C119: The places (method, verification test, named fallback) and the table of unknowns.
4. C122: Scenery from the pictures and Hero things: the service's name, the Marble notice, the terms, what it buys in words for Brandon, the cost, the recommendation and $0.
5. C126 and C130: The performer (verification test) and The hands and the tools: what Phase 3 builds for the clip, and the thing picked up.
6. C127: Where image generation and other tools help.
7. C129, Desert: Light and the carried light, the verification test.
8. C131, Swamp: the new part "Fog and sun shafts", and the sentence on the baked groups.
9. C134: The parts register (`parts/PARTS.json` started in Phase 0, filled in Phase 2).
10. C116 and C117: Sound and music, if it tells the pick or the credits kept.
11. C124 (f): What has been measured before, Metal Cabin (line 22).

### kit_architecture_writer: kit/05-ARCHITECTURE.md, both.

1. C114: The config (the key table gains `hold`; the startup failure for an open slot; lines 56 and 105).
2. C116 and C117: The config (lines 56, 99, 105), the `sound` row of the commands, the bullet on `sound` (about 228), and Tests (the cases that must not fail gain `elevenlabs.heldForNotes` that is not a number).
3. C113: Tests, the length of the walk (280; Desert 278).
4. C109, Swamp: line 282. C110, both: the same line of Tests (Swamp 282, Desert 280).
5. C118, Swamp: the line on `fires` (163).
6. C120: Recording and rendering (245).
7. C124 (d) and (h): Recording and rendering; Hosting and the live address (267).
8. C134: `config/look.json` is created in Phase 3; the helper commands of Phase 0.
9. C135: Folders gains `kit/sheets/`.

### kit_quality_writer: kit/07-QUALITY-BAR.md and kit/09-QA-GAUNTLET.md, both.

1. C109, Swamp 07:51. C110, 07 (Swamp 51, Desert 52) and the Swamp's 09, row 7 (line 36).
2. C111, Desert 07:55 and 09:32, with the new list in 07.
3. C113: 07 (Swamp 77, Desert 78) and 09 row 22 (line 51).
4. C114: 09:131.
5. C116 and C117: 07 (101, 109, 340) and 09:92.
6. C119: 07, Until the sets exist (186).
7. C120: 07, the parked unit (206), and 09:18.
8. C124 (h): 09:102.
9. C126: 07:40 (the Stand-ins row).
10. C129: 07, Judged views (128 to 130).

### kit_build_order_writer: kit/08-BUILD-ORDER.md, both, through your generator.

1. C114: Before Phase 0, in every task (27) and Phase 0, Before step 1 (40).
2. C134: Phase 0, steps 4, 6, 8, 14 and 15; Phase 3 (`config/look.json`).
3. C113: Phase 2 step 6, Phase 6 step 1, and the block of Review stop 3.
4. C116 and C117: the top table (9), Phase 2 step 9, Phase 5 steps 1 and 2, "A cap that arrives later", Brandon receives, Done when, The three review stops item 2, After the review.
5. C126, C128 (Swamp), C129, C130, C131 (Swamp: the method tests of Phase 3 gain "Fog and sun shafts"), C133: Phase 3, and The three review stops item 1.
6. C119: The three review stops, item 1.
7. C109, Swamp 148. C110, 148. C111, line 98, both.
8. C120: Phase 7, step 2 (248), split in two; line 231 (the wait names two questions, the resolution and then the render host).
9. C124 (c) and (d): Phase 6 step 5, Phase 7 steps 3 and 9, A review round.
10. C135: Before Phase 0, in every task; Phase 3; Phase 4.

### kit_core_writer: kit/00-README.md, kit/10-KICKOFF.md, kit/PROGRESS.md, kit/CLOCK.json, kit/addenda/README.md, both.

1. C124 (a), (b), (e) and C118: 00 (Reading order, the table, Vocabulary).
2. C120: 00, the departures, gains the manager's call on when Brandon is asked about a parked unit.
3. C135: 00, Working protocol.
4. C116 and C117: 00 (Vocabulary: The model test, The cap); 10 ("What you will see" items 4 and 7, the stop-2 row, "One pick comes before stop 2", Steering, Things only you decide); `kit/addenda/README.md` (line 10); `kit/PROGRESS.md` (47, 83 to 84, Asked during the build).
5. C114: 10 (Before you start, items 4 and 5) and `kit/PROGRESS.md` (Still Brandon's, 264; The hold, 214).
6. C113: 10 (124 to 125) and `kit/PROGRESS.md` (236; Desert 230).
7. C119, C122, C126, C133: 10 (The three review stops; Things only you decide).
8. C120: 10 (the opener's "Render host:" line, 29, in the entry's words; its row in the table under the opener, 43; "What you will see" item 9, 59; Things only you decide, 189) and `kit/PROGRESS.md` (278).
9. C121: `kit/PROGRESS.md` (18).
10. C112, Desert: `kit/PROGRESS.md` (134).
11. New settled lines in `kit/PROGRESS.md`, "From planning", one line each, each stamped with the clock time read when you write it and citing the kit file that tells it: the length of the play (C113); the sound model (C116); what stop 1 shows and what Phase 3 builds for it (C126); the picture tool (C127); the two stills' tick and state (C129); the thing picked up in the clip (C130); unit sheets (C135); Swamp, fog and sun shafts (C131); Desert, the kings (C132).

### kit_brief_writer: kit/01-BRIEF.md, both.

1. C113: lines 64 and 65.
2. C116 and C117: the sound paragraph (148 and 150).
3. C127: line 201.
4. C120: line 155 (the render host and the resolution are no longer asked together).

### kit_sound_writer: kit/12-SOUND.md, both.

1. C116: sections 4, 5, 6 and 9. The table of section 5 has the same seven rows as `elevenlabs.order`.
2. C117: section 5 and wherever 2,000 stands as a live number.

### kit_agents_writer: AGENTS.md, both.

1. C113: the bullet on the length of the walk (36).
2. C127: the bullet on the switches (40).
3. C124 (e) and (f): the line on labels (86) and The workspace (183).
4. C114: the start check (152).
5. C116 and C117: lines 148, 226 and 227, and the status's last line if it tells the pick.
6. C120: Showing the work (the `Decision needed:` line carries one question; a parked unit), the line on the final resolution (22), Waits (138) and The workspace (Render host, 187).
7. C126 and C133: Showing the work (170) and What matters most (236).
8. C135: Memory.

### kit_look_writer: kit/04-LOOK.md and kit/06-ASSETS.md, both.

1. C125 and C127: 06, Terms of the tools, and Generated and working pictures.
2. C116: 06, Music and sounds (116).
3. C120: 04, 10. The ladder (110).
4. C129: 04, 4. The lens and camera (64).
5. C131, Swamp: 04, where it tells how the shafts are made, cites `kit/03-METHOD.md`, Fog and sun shafts.

### The manager: the draft README.md and the checker.

C114, C115, C116 (what is rewritten if his answer on the review stops differs), C118, C124 (g).

## Your report

Write it to `<manager's machine>/kitgen/reports7/<your agent name>.md` and send `/root` one message that names the file. In it: your files with their line counts before and after; each entry of your part, applied or not, and where; any number or name where an entry disagreed with a source; your own calls; places in other writers' files that now need a change; anything not done. Do not send file contents. End the message with the sentence "Seventh-round fixes delivered to the manager."

## Added after the first reports (6:33 AM MT, Dec 2)

### kit_sound_writer: kit/12-SOUND.md, both.

C136: 5. Spending, The price test. Its last sentence ("Nothing more is bought until the manager has passed on Brandon's answer.") becomes the sentence of the entry (the stop waits on the manager; where rows 1 to 5 fit inside the limit on neither model the manager puts the numbers to Brandon once and buying goes on inside the limit). Gone: "passed on Brandon's answer".

### Added 6:39 AM MT from the reports: C137 to C140 (full words in CONTRACT-CHANGES.md, the last entries)

- kit_config_writer: C137 (Swamp, the twelfth row of `method.unknowns`: `method`, `earlyTest`, `fallback`); C140 (Swamp, `walk.measuredNote` and any other key that carries the sentence: "at walking and wading speed").
- kit_method_writer: C137 (Swamp 03, Fog and sun shafts: the outdoor areas' one point; the bullet on the inside; the test and the fallback for the inside); C140 (Swamp 03).
- kit_look_writer: C137 (Swamp 04, 1. Sun rays you can see, and 3. The light, the line on the groups).
- kit_architecture_writer: C137 (Swamp 05, Modes, the `fires` line); C139 (Swamp 05, Folders, the `boardwalk` bullet).
- kit_build_order_writer: C137 (Swamp 08, Phase 4, the step on `roots`); C139 (Swamp 08, Phase 3, where it tells the far parts).
- kit_core_writer: C138 (Desert `kit/PROGRESS.md`, the settled line on the kings: named by place, "left 1 to left 4", "right 1 to right 4").
- kit_brief_writer: C140 (Swamp 01, line 64).
- kit_subject_writer: C140 (Swamp 02, line 22).

### Added 6:41 AM MT from the config writer's report: C141 (Desert only)

- kit_config_writer (the note of `gallery.look`), kit_subject_writer (02), kit_look_writer (04, 4. The lens and camera), kit_quality_writer (07, Judged views), kit_build_order_writer (08, Phase 3), kit_core_writer (`kit/PROGRESS.md`, the settled line on the two stills): the sentence on the carried light becomes the entry's.

### Added 6:43 AM MT from the reports: C142 to C146, and one more place for C140

- kit_build_order_writer, kit_quality_writer: C142 (Desert 08 and 07).
- kit_config_writer: C143 (Swamp `alligator.test` note), C144 (Desert row 1), C145 (Swamp row 7), C146 (`hold.note`, both).
- kit_look_writer: C143 (Swamp 04).
- kit_method_writer: C145 (Swamp 03).
- kit_quality_writer: C140 (Swamp 07, the Play length row).

### Added 6:58 AM MT from the verification read: C147 to C153 (full words in CONTRACT-CHANGES.md, "Closing fixes from the verification read")

- kit_agents_writer: C147 (`AGENTS.md`, both: one sentence taken out of Stop conditions, Before a start).
- kit_config_writer: C148 (Swamp, the note of `alligator.test`); C153 (`hands.note`, both).
- kit_subject_writer: C148 (Swamp 02, the bullet on `alligator.test`).
- kit_look_writer: C148 (Swamp 04, 4. The lens and camera: the two stills, and `alligator.test`).
- kit_quality_writer: C148 (Swamp 07, Judged views: the state at that tick, and `alligator.test`).
- kit_brief_writer: C149 (Desert 01, the bullet "What the layout gives").
- kit_method_writer: C150 (Desert 03, the fixed light).
- kit_build_order_writer: C151 (08, both: Phase 0, step 7).
- kit_core_writer: C152 (`kit/PROGRESS.md`, both: the row of Phase 5).
