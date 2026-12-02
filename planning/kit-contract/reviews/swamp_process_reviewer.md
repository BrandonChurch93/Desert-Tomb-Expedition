Process review, Swamp Temple Expedition kit draft. Read-only; nothing was edited, created or run against a paid service.

Paths are relative to planning/kit-draft/. MEASURED = I opened both sides. STATED = read in one place only. Line numbers for items 1 to 11 come from my first pass; I re-opened 07:214-217, 08:76-80, 98, 214-216, 12:24 and 137, and 01-BRIEF:74 in the last pass.

Findings, most serious first

1. HIGH. MEASURED. A cap or a model pick that arrives during the build: who writes it, and what starts the buying. kit/12-SOUND.md:81 "the manager writes it into the config by addendum ... buying starts at row 1", and 12:99 the model pick "by addendum". kit/08-BUILD-ORDER.md:182 a later cap "in Brandon's quoted words with their date, starts the buying at once" (no addendum). kit/05-ARCHITECTURE.md:226 `sound` "makes no call at all while `elevenlabs.cap` is not a number", so quoted words alone cannot start it. kit/addenda/README.md:5-13 lists what comes by addendum and names neither the cap nor the pick. Fix: one rule in 12 section 5 (the manager writes the number and his words into the config by addendum; only then does `npm run sound` buy), cited by 08:182 and added to the addenda README list.

2. HIGH. MEASURED. Review stop 1 can be sent with a stand-in in it. kit/08-BUILD-ORDER.md:133 "delivered when the sample is `clear`, or when a quarter of the quality hours are used, whichever comes first, with the sample's number as it then stands". AGENTS.md:235 and KIT-DESIGN section 18: a place is never a stand-in in anything Brandon is asked to judge. No file says what the builder does if the quarter comes first and a stand-in is left. Fix: add one line to 08:133 (the stop is sent only once no stand-in is left in the sample; if the quarter passes first, a `FOR THE MANAGER:` line says so).

3. MEDIUM. MEASURED. What Review stop 1 shows. kit/08-BUILD-ORDER.md:135 one still (`boardwalk.look` beside `LOOK`). kit/07-QUALITY-BAR.md:91 two (`boardwalk.look` beside `LOOK`, and `boardwalk.test` beside its scene picture). C27: "At a review stop every unit is shown as its test still beside its picture". Config `review.stops[0].shows` says only "the look-sample unit beside its picture". Fix: 08 Phase 3 and the config name both stills, as 07 does.

4. MEDIUM. MEASURED. The number of waits with no limit. kit/07-QUALITY-BAR.md:217 "Two waits in this build have no limit ... The wake-up is paused only at these two (`AGENTS.md`, Waits)", and 07:216 ties "the last wait" to stop 3 in Phase 7 only. AGENTS.md:128-140 has three (the quality check; the wait for his answer, which covers Review stop 1, Review stop 3, the music file, and resolution and host; the blocked turn). kit/08-BUILD-ORDER.md:229 agrees with AGENTS. Fix: 07:216-217 say three and point to AGENTS Waits without restating them.

5. MEDIUM. MEASURED. What the prompt text holds. kit/08-BUILD-ORDER.md:78 "It holds only the opening of that cut; nothing else waits for it"; kit/01-BRIEF.md:74 "it holds only that cut, and nothing else waits for it"; kit/10-KICKOFF.md:183 and config `film.promptNote` the same. But 08:247 "`BUILD COMPLETE` waits for both cuts", and 08:229 puts the prompt text in the wait for his answer, while AGENTS.md:138 lists four things in that wait ("it covers all four") and no prompt text. Fix: AGENTS Waits names the prompt text as a fifth; 08:78, 01:74, 10:183 and `film.promptNote` say "it holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it".

6. MEDIUM. MEASURED. kit/07-QUALITY-BAR.md:328 says the settled points "are pending his last look like the pictures". KIT-DESIGN section 8: "A point that rests on a pending picture names the picture's id; no other point is marked pending". It also reads as an approval question the owner was never asked. Fix: "the settled points are the manager's rulings; Brandon's word changes any of them".

7. MEDIUM. MEASURED. When Brandon first hears sound. kit/03-METHOD.md:282 "give it to Brandon to hear at Review stop 2" (said of a mix). 08:215, 12 section 9 and AGENTS.md:226: he hears the model test first, in the first status after it is kept, from Phase 2; stop 2 shows samplers, not a mix; the first mix he hears is the whole-film preview at stop 3. Fix: 03:282 points to `kit/12-SOUND.md`, 9. What Brandon hears, and drops "at Review stop 2".

8. LOW. MEASURED. "The first sounds" at Review stop 2. Config `elevenlabs.order` row 6 and kit/12-SOUND.md row 6 put stop 2 after rows 1 to 5, which is the whole list plus remakes; the stop then holds only row 7, his notes. 08:215, 01-BRIEF:150 and `review.stops` call what is shown "the first sounds". Not a contradiction of order, but the words say less was bought than was. Fix: "the sounds bought so far (the whole first pass), one sampler a group".

9. LOW. MEASURED. kit/12-SOUND.md:82 'Every status says "0 credits (no cap set)"'. AGENTS.md:168, 08:182 and kit/shared/status.md: "0 credits (no budget set)". Fix: use the shared words in 12.

10. LOW. MEASURED. kit/10-KICKOFF.md:83 "the stop is shown again once". kit/08-BUILD-ORDER.md:224 "as often as it takes, and shown again each time". Fix: 10 takes 08's words.

11. LOW. MEASURED. AGENTS.md:103 "the QA gauntlet once". kit/08-BUILD-ORDER.md:251 and kit/09-QA-GAUNTLET.md:7: `work.gauntletPasses` passes (2 in the config). Fix: AGENTS names the key.

12. LOW. MEASURED. kit/01-BRIEF.md:154 "Every file is named from `export` in the config", but 01:168 names `Swamp Temple Expedition - Portfolio Video - 1920x1080.mp4` and `export.files` has no entry for it (HOUSE-RULES rule 14 does allow the name). Fix: add `portfolioVideo` to `export.files`, or 01:168 says the name comes from rule 14.

13. LOW. MEASURED. Where the music map and cut list live. kit/03-METHOD.md:281 `npm run audiomap` "writes `cut/MAP.json`"; 01-BRIEF:124 names `cut/MAP.json`, `cut/CUTLIST.json`, `cut/CUES.md`. kit/05-ARCHITECTURE.md helper table: `audiomap` writes `out/work/audiomap/`, `cut` writes `out/work/cut/`, and "only `keep` and `status` write to tracked folders". Fix: 03:281 says "and `keep` copies the map to `cut/MAP.json`".

14. LOW. MEASURED by search. Two open questions for Brandon are not in kit/10-KICKOFF.md, "Things only you decide": kit/12-SOUND.md:24 the walker's own breath and effort ("an open question with Brandon"), and 12:137 whether the live world plays his music ("not settled"). The idol and the hands are listed there (10:179, 10:186). Fix: add both lines to 10, or mark them the planner's call that stands until he speaks.

15. LOW. STATED. `elevenlabs.heldForNotes` is 2000 "at a 15,000 cap" (config; 12:106; sound/cues.json `proposed_cap` 15000, `held_for_review` 2000). It is a number tied to a cap Brandon has not named, and no file says who resets it if he names another. It does not allow a spend, but it should not read as his number. Fix: one line in 12 section 5: the manager sets it with the cap, by the same addendum.

16. LOW. Note, MEASURED. The task named a config key `team`. There is none. Top-level keys are: version, name, slug, kind, plan, seed, seedNote, repo, host, quality, review, manager, work, units, views, keys, keysPending, keysPendingWords, settled, world, walk, danger, hands, messages, creatures, performer, method, look, clock, formats, tiers, film, export, elevenlabs, music, mix, budgets. No process file names a `team` key either.

17. LOW. Note, STATED. kit/08-BUILD-ORDER.md:237: approving stop 3 ends quality work, so the half of the hours held back for the frozen build (quality-bar rule 9) may go unused. Probably meant; worth one line saying so, since rule 54 says a scene is never marked finished while hours remain.

Checked and found clean

- Item 4 of the brief (a go, an approval, a spend): no process file reads as a go to build or as an approval he has not given. "These look great!" is quoted in AGENTS.md:38, 01-BRIEF:96, 07:272, 10:190 and PROGRESS:276-281, each time limited to the floating-words picture, a Desert study, with "not his last look", "settles no number" and "does not lift the hold" (PROGRESS:281). The only spend-order gap is item 1.
- Third round. C27: 07:129-133 and 148-154, 08:159-160, 09 rows, PROGRESS:121. C28: `walk.measured.wayInM` 129.9, `alligator.test` in config and PROGRESS. C30: 05 Folders has "materials, light, water, fog, dust". C33: `danger.causes` cues are U04, U03, U03, U04 and `returnCue` U05, and cues.json U03, U04, U05 carry the new words. C34: AGENTS:36, 08 Phases 2 and 6, 07, 09, 10:121, PROGRESS. C35: AGENTS:38, 01:96, 03:262, 10:190. C39: config `views.hands.test` and PROGRESS. No hit for "match still", "while the kit is a draft", "under deep water", "129.8", "202.4" or "S01, lowered" in AGENTS.md or kit/*.md.
- Start check (C13, C21): AGENTS:152, 08 Before Phase 0, 10:11-14, PROGRESS:252-258 and 05:56-57 agree: four values must hold his words, a non-number `quality.hours` fails startup, a non-number cap does not and means no call.
- The three review stops, what each holds, and "the manager may release no hold": AGENTS, 08:214-216, 10, PROGRESS:9-11, config `review.stops` agree (apart from items 2 and 3).
- The model test and the pick: AGENTS:226, 00:93, 01:148-150, 05:226, 08, 10, 12:97-100, PROGRESS:81 agree. Model test cues A01, C14, M07 exist in sound/cues.json.
- Owner quotes: a script checked every quoted run of 12 or more characters set beside Brandon's name or "words" in AGENTS.md, every kit/*.md I was given and the addenda README; each is word for word in KIT-DESIGN section 4. Limit: the script reads one line at a time.
- Config keys: every backticked dotted key in AGENTS.md and kit/*.md exists. Every view named exists in `views`. Every `npm run` command named anywhere is in the helper table of 05.
- Headings: kit/PROGRESS.md has every heading and Status line of KIT-DESIGN section 18. References to kit/12-SOUND.md sections 1 to 9, 03-METHOD (What has been measured before; Words in the world), 01-BRIEF (Not in this project; Rules for the opening), 06-ASSETS (Music and sounds; Sizes and formats), 02-SUBJECT (Mechanisms; The pick-up messages) and 05 (Tests) all resolve. `kit/REQUESTS.md` and `kit/FAULTS.md` are builder-made in Phase 0, as section 18 says.
- House rules: aim 9 and minimum 7, half the hours held back, labels, names of finals (rules 11 to 15), the public review page, the Live link with "Try it out", rule 17 before any ElevenLabs call: restated correctly where I read them (except item 9's wording).

Not reached

- A full read of kit/01-BRIEF.md, kit/03-METHOD.md and kit/05-ARCHITECTURE.md. I read the parts on the film opening, the soundtrack, what Brandon receives, what the Builder may tune, sound and music, the prompt opening, folders, the config, modes, helper commands and the quality clock, and searched the rest.
- kit/shared/PERPLEXITY-FACTS.md and the body of kit/shared/closing-blocks.md; quality-bar rule numbers other than 3, 7 to 9, 14, 15, 18, 23 to 25 and 46 to 54.
- Heading references into kit/04-LOOK.md (numbered sections) and the file names `cut/CUES.md` and `cut/SHOTS.md` (01-BRIEF:124, 139).
- Config `film.timing`, `film.moments`, `tiers`, `mix` in detail; an exhaustive check of unit ids in the process files.
- I could not confirm the time used: the sandbox clock did not move between checks, so I stopped on the work plan rather than on the clock.

Process review of Swamp Temple Expedition delivered to the manager.
