S, D, SD = ['S'], ['D'], ['S', 'D']

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''Sound buying runs from Phase 2 on, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number.''',
    '''Sound buying runs from the start of Phase 2, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number and the private sound repo exists: first the sound test, which is row 1 of `elevenlabs.order`, and then the rest, once Brandon has approved the sound test (Review stop 2).''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''A sound that waits for credits, or for a cap, is logged as waiting, with its cost.''',
    '''A sound that waits for credits, for a cap, or for his approval of the sound test, is logged as waiting, with its cost.''')

add('C190', 'kit/08-BUILD-ORDER.md', SD,
    '''A kit says draft when the "Build:" line of `kit/PROGRESS.md` reads "Build: not started. This kit is a draft and on hold.", or when the first lines of `kit/10-KICKOFF.md` say so; the manager rewrites both when the kit is made final.''',
    '''A kit says draft when the "Build:" line of `kit/PROGRESS.md` says so, as it did until this kit was made final ("Build: not started. This kit is a draft and on hold."), or when the first lines of `kit/10-KICKOFF.md` say so; the manager rewrote both when this kit was made final, on Dec 2, 2026.''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''`film.finalResolution` (his answer may be "Ask before final render"), `review.words` and `keysPendingWords` must hold his words.''',
    '''`film.finalResolution` must hold one of the four answers of the opener (`kit/shared/openers.md`), and `film.finalResolutionWords`, `review.words` and `keysPendingWords` must hold his words.''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''and `film.finalResolution`, `review.words` and `keysPendingWords` hold his words. Log the check in `kit/PROGRESS.md` with these six as they read.''',
    '''`film.finalResolution` holds one of the four answers of the opener, and `film.finalResolutionWords`, `review.words` and `keysPendingWords` hold his words. Log the check in `kit/PROGRESS.md` with these seven keys as they read.''')

addafter('C197', 'kit/08-BUILD-ORDER.md', SD,
    '''Record the opener under "Opener" in `kit/PROGRESS.md`; if a record is already there and differs, correct it.''',
    '''Then the opener check, which runs because the opener is Brandon's to paste and he may change a line before he pastes (the manager's call (Dec 2, 2026)). Compare the opener with the config, line by line: the final resolution (`film.finalResolution`), the ElevenLabs budget (`elevenlabs.cap`), the quality clock (`quality.hours`), the review stops (`review.stops`), and the three sentences of its Notes on the hold, the pictures and the private sound repo (`hold.liftedWords`, `keysPendingWords`, `elevenlabs.sourceRepo`). A field of the opener that is missing is the first-minute check of `kit/shared/openers.md`: stop and ask for it. Where a line differs from the config, or one of the three sentences is missing from its Notes, log both as they read under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum.''')

add('C188', 'kit/08-BUILD-ORDER.md', SD,
    '''An opener line that reads "ElevenLabs budget: none yet. No call to ElevenLabs of any kind, not even a test, until Brandon gives a number." means the cap is empty.''',
    '''The opener's line on the ElevenLabs budget names the first cap, and says that the full cap comes only after Brandon has heard the sound test and approved it (`kit/10-KICKOFF.md`, Start the build). Where the line he pasted names another number than `elevenlabs.cap`, or no number, the opener check of step 1 says what follows.''')

add('C187', 'kit/08-BUILD-ORDER.md', SD,
    '''If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound). No paid call is made in this phase.''',
    '''If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound), and read the account's plan the same way, at no cost, for the ElevenLabs row of `ASSETS.md`, Terms of the tools (`kit/06-ASSETS.md`, Terms of the tools). The cap holds a number now, so both are read in this phase. Then the private sound repo (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). The lead creates it, on the word of the opener's sentence that names it (step 1), as a private repo of Brandon's account, clones it at `audio/private/`, which the public repo ignores, and makes a test push to it. The lead then tests whether a helper can clone it and push to it. No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer (the manager's call (Dec 2, 2026)). No paid call is made in this phase.''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''These are the first of the measured numbers the Phase 7 questions need.''',
    '''These are the first of the measured numbers the Phase 7 question on the render host needs.''')

add('C187', 'kit/08-BUILD-ORDER.md', SD,
    '''and the opener recorded; every version pinned;''',
    '''and the opener recorded, with what the opener check found; the private sound repo created and cloned at `audio/private/`, and a test push to it succeeded, or why not logged and sent to the manager; every version pinned;''')

add('C189', 'kit/08-BUILD-ORDER.md', SD,
    '''the picture hashes match, or a pending picture's warning is logged and sent to the manager;''',
    '''the picture hashes match, or the warning for a picture of `keysPending` is logged and sent to the manager;''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''9. Sound. `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) starts at the top of `elevenlabs.order`, which is the model test, on both models. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026), and the buying carries on through the phases that follow (`kit/12-SOUND.md`, 5. Spending). The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.''',
    '''9. Sound. This step is started at the start of the phase and does not wait for steps 1 to 8 (the manager's call (Dec 2, 2026)). `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. The prompts of the model test and of the test list are written before the first paid call, at no cost; the prompts of the rest of the list before row 2 (`kit/12-SOUND.md`, 4. Making a sound). If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, and the private sound repo exists and a test push to it has succeeded (Phase 0, step 7), buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) buys row 1 of `elevenlabs.order`, the sound test (`elevenlabs.soundTest`), inside the first cap less the credits kept for his notes (`elevenlabs.cap` less `elevenlabs.heldForNotes`). In this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026); then, after the free fixes, one remake of each test file that failed a check (`kit/12-SOUND.md`, 5. Spending). If the account refuses the model of the bracket test or its call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. When row 1 ends, the sound test goes to Brandon as Review stop 2, in the first status after it ends, in this phase or in whatever phase the build then is (The three review stops, below). The clips of the model test are part of the stop, marked A and B, with no model name; they do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought once the manager's addendum has put his approval in the config, in Phase 5 or in whatever phase the build then is (Phase 5, below). If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number, an approval of the sound test or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, also the clips of the model test, once, marked A and B, with no model name, in the first status after they are kept. They come with no question.''',
    '''If row 1 of `elevenlabs.order` ends in this phase, also Review stop 2, the sound test, in the first status after row 1 ends (The three review stops, below). Where row 1 ends later, the stop comes in the phase the build is then in.''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''every part registered; judged list written.\nReview stop: no.''',
    '''every part registered; judged list written.\nReview stop: yes, stop 2, when row 1 of `elevenlabs.order` ends. It holds only further paid ElevenLabs calls, and never the gate of this phase.''')

add('C189', 'kit/08-BUILD-ORDER.md', SD,
    '''its views, its keys and pending pictures, its settled points,''',
    '''its views, its keys and any picture of `keysPending`, its settled points,''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''1. The model test comes first (`elevenlabs.modelTest`): the same three sounds made once on each sound model. It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number. It is bought in Phase 2 once both hold a number, or, where they come later, as soon as the manager's addendum has put them in the config. Its clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. Rows 2 and on follow row 1 at once, and no other work waits (`kit/12-SOUND.md`, 5. Spending).''',
    '''1. The sound test comes first (`elevenlabs.soundTest`): the price test, the model test (`elevenlabs.modelTest`: the same three sounds made once on each sound model), the bracket test (`elevenlabs.bracketTest`), and one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`). It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number, and the private sound repo. It is bought from the start of Phase 2 (Phase 2, step 9), or, where the numbers come later, as soon as the manager's addendum has put them in the config. It goes to Brandon as Review stop 2, in the first status after row 1 ends. The clips of the model test are part of the stop, marked A and B, with no model name. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). No other work waits (`kit/12-SOUND.md`, 5. Spending).''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''2. `elevenlabs.soundModel` is the manager's pick (Dec 2, 2026), and the first pass is bought on it. Brandon may overrule it by ear; `elevenlabs.soundModelWords` says whether he has named a model. Buying carries on, on the model in use, by `elevenlabs.order`, top to bottom, up to Review stop 2 (`kit/12-SOUND.md`, 5. Spending).''',
    '''2. Rows 2 to 5 of `elevenlabs.order` are bought only once `elevenlabs.soundTest.approvedWords` holds Brandon's words approving the sound test. His approval reaches the config only by the manager's addendum, which in the same commit sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest`, the full cap (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`. `elevenlabs.soundModel` is the manager's pick (Dec 2, 2026), and the first pass is bought on it. Brandon may overrule it by ear; `elevenlabs.soundModelWords` says whether he has named a model. If he names the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it. The takes of the test list already kept are made again on it only where he asks, from the credits of row 7. Buying then carries on, on the model in use, by `elevenlabs.order`, top to bottom, through row 5, in whatever phase the build is (`kit/12-SOUND.md`, 5. Spending). A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again.''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''4. The samplers: one for each group of `sound/cues.json` that has kept sounds (`kit/12-SOUND.md`, 9. What Brandon hears).''',
    '''4. The samplers: one for each group of `sound/cues.json` that has kept sounds (`kit/12-SOUND.md`, 9. What Brandon hears). They are row 6 of `elevenlabs.order`, which buys nothing: the samplers of everything kept go to Brandon in the first status after row 5 ends, with the credits spent of the cap. It is not a stop and nothing waits for an answer. They reach him as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live).''')

addafter('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''Review stop 2 then reads `not reached` and holds nothing.''',
    '''If his approval of the sound test has not reached the config when this phase is reached: nothing of rows 2 to 5 is bought, and no other work waits. Step 3 runs on the sounds that are kept, every other event stays silent, and each file not bought is logged as waiting, with its cost. Rows 2 to 5 are bought, placed and sent as soon as the manager's addendum has come, in whatever phase the build then is.''', sep='\n\n')

add('C183', 'kit/08-BUILD-ORDER.md', SD,
    '''A cap that arrives later comes in only by the manager's addendum. After a build has started, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` change only that way: by a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change.''',
    '''A cap that arrives later comes in only by the manager's addendum, and so does the full cap. After a build has started, six keys change only that way, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`: by a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The cap is raised only by the addendum that quotes his own words approving the sound test, with their date, and puts them in `elevenlabs.soundTest.approvedWords`; in the same commit it sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest` (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`.''')

add('C184', 'kit/08-BUILD-ORDER.md', SD,
    '''`npm run sound` buys only once the config holds both numbers; the buying then starts at row 1 of `elevenlabs.order`, in whatever phase the build is, and rows 2 and on follow at once. A builder who gets a number typed in the build chat logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line, edits no config, buys nothing, and keeps building.''',
    '''`npm run sound` buys only once the config holds both numbers and the private sound repo exists; the buying then starts at row 1 of `elevenlabs.order`, the sound test, in whatever phase the build is. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). A builder who gets a number, or an approval of the sound test, typed in the build chat logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line, edits no config, buys nothing on it, and keeps building.''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''Brandon receives, as Review stop 2: the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; and the model test again beside them, with which clip was which. The block says what waits there: the credits kept for his notes (`elevenlabs.heldForNotes`). By then the first pass and its remakes are bought. The clips of the model test went to him once, in the first status after they were kept.''',
    '''Brandon receives: the samplers of everything kept, one for each group, in the first status after row 5 of `elevenlabs.order` ends, with the credits spent of the cap (row 6). They come with no question: it is not a stop and nothing waits for an answer. Review stop 2, the sound test, reached him from Phase 2 (The three review stops, below).''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''Done when: every row of `elevenlabs.order` above Review stop 2 has a kept file, or is logged as waiting with its cost, or as not bought with its reason;''',
    '''Done when: every file of rows 1 to 5 of `elevenlabs.order` is kept, or is logged as waiting with its cost, or as not bought with its reason;''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''`CREDITS.md` carries the sound lines; the `REVIEW` block of stop 2 delivered; or, where rows of `elevenlabs.order` still wait for his cap, or for the manager's addendum, the line of Review stop 2 under Status stays `not reached` and one line under Open items in `kit/PROGRESS.md` says that Review stop 2 is owed and what it waits for (the manager's call, Dec 2, 2026). That line goes when the block is delivered.''',
    '''`CREDITS.md` carries the sound lines; the samplers of row 6 sent; or, where rows of `elevenlabs.order` still wait for his cap, for his approval of the sound test, or for the manager's addendum, one line under Open items in `kit/PROGRESS.md` says which rows are owed, with the samplers of row 6, and what they wait for (the manager's call, Dec 2, 2026). That line goes when the samplers are sent. Where row 1 has not ended, the line of Review stop 2 under Status stays `not reached`, and the same line under Open items says that Review stop 2 is owed.''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''Review stop: yes, stop 2. It holds only further paid ElevenLabs calls.''',
    '''Review stop: no.''')

add('C190', 'kit/08-BUILD-ORDER.md', SD,
    '''The three stops are the manager's proposal of Dec 1, 2026. Brandon's answer on them is `review.words`.''',
    '''The three stops are the manager's proposal of Dec 1, 2026, settled by Brandon's words of Dec 2, 2026 (`review.words`); the second, the sound test, is his own (`elevenlabs.capWords`). The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1.''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''2. Stop 2, Phase 5. Shows: the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which. What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`); by then the first pass and its remakes are bought. Holds: every further paid ElevenLabs call. The clips of the model test (the same three sounds on each sound model, marked A and B, with no model name) go to him once, in the first status after they are kept, from Phase 2 once the cap and the credits kept for his notes each hold a number; they come with no question, and the buying goes on, on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). Where the buying ends after Phase 5 is marked done, the block of stop 2 is delivered in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is (the manager's call, Dec 2, 2026).''',
    '''2. Stop 2, Phase 2. Shows: the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap. It is made of videos in the sampler's format, 1280x720, plain text on a plain dark ground, nothing drawn on a picture: the model test (each of the three sounds twice, marked A and B, no model name); the bracket test (each of the three sounds as the speech model made it from bracket tags, beside the same sound from the sound-effects model, each named plainly as what it is); one sampler for each group of the test list (`kit/12-SOUND.md`, 9. What Brandon hears). The videos reach him as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live). Holds: every further paid ElevenLabs call, except the remakes his own notes on the test ask for. What waits there is everything after the sound test: rows 2 to 5 of `elevenlabs.order`, and the full cap (`elevenlabs.capAfterSoundTest`); and while those rows wait, the final render and `BUILD COMPLETE` wait for them (How they run, below). The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7), and the stop is delivered again with what changed. Nothing else is bought. His approval reaches the config only by the manager's addendum (Phase 5, "A cap that arrives later"); then rows 2 to 5 are bought, in whatever phase the build is. Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. The block of stop 2 is delivered in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is (the manager's call (Dec 2, 2026)).''')

addafter('C191', 'kit/08-BUILD-ORDER.md', SD,
    '''- At a stop, deliver the `REVIEW` block with its files, tell the manager in one line, and go straight on with everything the stop does not hold.''',
    '''- At a review stop no picture or video sent is taller than about 1.5 times its width. The `REVIEW` block, with its one question, is the first message of the stop; where one message cannot carry every file, the rest follow at once in the next (the manager's call (Dec 2, 2026)).\n- If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question (`kit/06-ASSETS.md`, Terms of the tools).''', sep='\n')

add('C198', 'kit/08-BUILD-ORDER.md', SD,
    '''- Stop 2 with no answer: no further paid call is made. Everything else is built, and events with no sound stay silent.''',
    '''- Stop 2 with no answer: no further paid call is made, except the remakes his own notes on the test ask for. Everything else is built, and events with no sound stay silent. Where rows 2 to 5 of `elevenlabs.order` still wait for his approval when Review stop 3 is delivered, the block of stop 3 says so in one line, and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed. The final render and `BUILD COMPLETE` wait for them.''')

add('C198', 'kit/08-BUILD-ORDER.md', SD,
    '''Review stop 1 (recording the full film), Review stop 3 (the final render and `BUILD COMPLETE`), the music file, the two questions asked before the final render (the resolution, and then the render host), and the prompt text if it is still missing''',
    '''Review stop 1 (recording the full film), Review stop 2 (rows 2 to 5 of `elevenlabs.order`, and with them the final render and `BUILD COMPLETE`), Review stop 3 (the final render and `BUILD COMPLETE`), the music file, the one question before the final render (the render host), and the prompt text if it is still missing''')

add('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''(a sound model, if he names one; what the credits kept for his notes go to at stop 2; anything he says about the walker's hands at stop 1), then carry on. A sound model he names, or a cap, is logged under "Notes from Brandon" in `kit/PROGRESS.md` and sent to the manager in one `FOR THE MANAGER:` line. It reaches the config only by the manager's addendum (the model's name in `elevenlabs.soundModel` and his words with their date in `elevenlabs.soundModelWords`), and no buying starts on his quoted words alone''',
    '''(a sound model, if he names one; his notes on the sound test at stop 2; anything he says about the walker's hands at stop 1), then carry on. A sound model he names, a cap, or his approval of the sound test at stop 2, is logged under "Notes from Brandon" in `kit/PROGRESS.md` and sent to the manager in one `FOR THE MANAGER:` line. It reaches the config only by the manager's addendum (the model's name in `elevenlabs.soundModel` and his words with their date in `elevenlabs.soundModelWords`; his approval of the sound test, with its date, in `elevenlabs.soundTest.approvedWords`, with the cap), and no buying starts on his quoted words alone''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''2. Two questions before the final render, one to a status, each asked once, on the `Decision needed:` line and a `FOR THE MANAGER:` line. The `Decision needed:` line carries one question; a second question waits for the next status (the manager's call, Dec 2, 2026). First the resolution, and only if `film.finalResolution` reads "Ask before final render": with the seconds a frame at the film tier at each size (`npm run budget`, `npm run stress`). Then, in a later status, the render host, with the hours and the disk space each way:''',
    '''2. One question before the final render, asked once, on the `Decision needed:` line and a `FOR THE MANAGER:` line: the render host. The `Decision needed:` line carries one question; a second question waits for the next status (the manager's call, Dec 2, 2026). The final resolution is not asked again: `film.finalResolution` reads "4K only", settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`). The render host is asked with the seconds a frame takes at the film tier at that size (`npm run budget`, `npm run stress`), and with the hours and the disk space each way:''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''Each question is asked as soon as its numbers are measured on the frozen build; neither waits for stop 3.''',
    '''The question is asked as soon as its numbers are measured on the frozen build; it does not wait for stop 3.''')

add('C182', 'kit/08-BUILD-ORDER.md', SD,
    '''his answers on the resolution and on the render host are in.''',
    '''his answer on the render host is in; no row of `elevenlabs.order` waits for his approval of the sound test.''')

addafter('C185', 'kit/08-BUILD-ORDER.md', SD,
    '''At stop 1 the block also names, one line each, the settled differences its two stills show (Phase 3, "Brandon receives").''',
    '''At stop 2 the block gives the credits spent of the first cap, and says what waits there: rows 2 to 5 of `elevenlabs.order`, and the full cap, and with those rows the final render and `BUILD COMPLETE`.''')

addafter('C198', 'kit/08-BUILD-ORDER.md', SD,
    '''At stop 3 the block also carries the sentence in `review.stops`, `accepts`, names the frozen commit, and gives the length of the performer's whole play in minutes and seconds.''',
    '''Where rows 2 to 5 of `elevenlabs.order` still wait for his approval of the sound test, the block of stop 3 says so in one line.''')

add('C206', 'kit/08-BUILD-ORDER.md', SD,
    '''the steps are `npm run render:local` as `README.md` gives them, and the render files are deleted afterward.''',
    '''the steps are `npm run render:local` as `README.md` gives them, with the private sound repo cloned at `audio/private/` first, and the render files are deleted afterward.''')

add('C202', 'kit/08-BUILD-ORDER.md', SD,
    '''the repo at its final commit (`kit/01-BRIEF.md`, What Brandon receives).''',
    '''the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit (`kit/01-BRIEF.md`, What Brandon receives). Where there is no private sound repo, because the cap held no number or the repo could not be made, the list says so in one line.''')

add('C202', 'kit/08-BUILD-ORDER.md', SD,
    '''- Repo and links: the repo, the live address, the public review page.''',
    '''- Repo and links: the repo, the private sound repo, the live address, the public review page.''')

add('C210', 'kit/08-BUILD-ORDER.md', SD,
    '''Sound: exists, or the log says why not; it never holds a gate.''',
    '''Sound: exists, or the log says why not; a sound that is not made never holds a gate. The one wait is his approval of the sound test: while rows 2 to 5 of `elevenlabs.order` wait for it, the final render and `BUILD COMPLETE` wait for them (The three review stops).''')

