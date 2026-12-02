S, D, SD = ['S'], ['D'], ['S', 'D']

# ---- What you are making ----

add('C182', 'AGENTS.md', SD,
    '''- Final resolution: asked before the final render, with the measured numbers, and only if `film.finalResolution` reads "Ask before final render"; otherwise that key holds Brandon's answer. The render host is a second question, asked after it in a later status (The workspace, below).''',
    '''- Final resolution: `film.finalResolution`, which reads "4K only". It is settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`); he did not name the resolution himself. So the final resolution is not asked again before the final render: it is asked only if that key reads "Ask before final render". One question is asked before the final render, with the measured numbers: the render host (The workspace, below).''')

add('C202', 'AGENTS.md', SD,
    '''- Deliverable 6. The sounds, with the credit ledger, and the repo at its final commit.''',
    '''- Deliverable 6. The sounds, with the credit ledger, and the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit. Where there is no private sound repo, because the cap held no number or the repo could not be made, the list of what he receives says so in one line.''')

add('C189', 'AGENTS.md', S,
    '''- Approved pictures: those in `keys`. At planning that is one, `LOOK`: Brandon's own pick of the look, Round 2, picture A2, the heavier treatment.''',
    '''- Approved pictures: those in `keys`, twenty-six: `LOOK` and the twenty-five pictures of the final picture set (next line). `LOOK` is Brandon's own pick of the look, Round 2, picture A2, the heavier treatment.''')

add('C189', 'AGENTS.md', D,
    '''- Approved pictures: those in `keys`. At planning that is one, `LOOK`: Brandon's own pick of the look, Round 2, picture 1B.''',
    '''- Approved pictures: those in `keys`, twenty-three: `LOOK` and the twenty-two pictures of the final picture set (next line). `LOOK` is Brandon's own pick of the look, Round 2, picture 1B.''')

add('C189', 'AGENTS.md', S,
    '''- Pending pictures: twenty-five, fifteen scene pictures (`S01` to `S14` and `S12b`) and ten pictures of things (`T-A` to `T-J`), listed in `keysPending` with the path of each under `references/drafts/`.''',
    '''- The final picture set: twenty-five pictures, fifteen scene pictures (`S01` to `S14` and `S12b`) and ten pictures of things (`T-A` to `T-J`). Each is a key of the final picture set (`keysPendingWords`): it stands in `keys`, its file is in `references/approved/`, and `now` in its entry gives the path it keeps under `references/drafts/`.''')

add('C189', 'AGENTS.md', D,
    '''- Pending pictures: twenty-two, fourteen scene pictures (`S01` to `S13` and `S13b`) and eight pictures of things (`T-A` to `T-H`), listed in `keysPending` with the path of each under `references/drafts/`.''',
    '''- The final picture set: twenty-two pictures, fourteen scene pictures (`S01` to `S13` and `S13b`) and eight pictures of things (`T-A` to `T-H`). Each is a key of the final picture set (`keysPendingWords`): it stands in `keys`, its file is in `references/approved/`, and `now` in its entry gives the path it keeps under `references/drafts/`.''')

add('C189', 'AGENTS.md', SD,
    '''Each becomes a key only on his last look (`keysPendingWords`). Its entry then moves from `keysPending` to `keys`, with his words and the time: by the manager's edit to the config before a build has started, by addendum once one has. A picture still in `keysPending` is the picture its unit is built toward, and it is never reported as approved by him (`kit/06-ASSETS.md`, The approved images).''',
    '''They became keys on Dec 2, 2026: `keysPendingWords` holds Brandon's words of that day and what they answer. He did not use the words the manager offered him for the pictures, and he has not answered the manager's read-back. So the opener he pastes carries the sentence "The final picture set of this project is approved, and its pictures are the targets.", and his paste is his word for it (`kit/10-KICKOFF.md`, Start the build; the opener check, The manager, below). `keysPending` is empty. Its rules stay, for a picture the manager adds later by addendum: a picture in `keysPending` is the picture its unit is built toward, and it is never reported as approved by him (`kit/06-ASSETS.md`, The approved images).''')

add('C186', 'AGENTS.md', SD,
    '''No generated music. No voice or narrator.''',
    '''No generated music. No voice or narrator in the world or in the film.''')

# ---- The manager ----

addafter('C188', 'AGENTS.md', SD,
    '''The opener check of `kit/shared/openers.md` runs once, on the first opener.''',
    '''- The opener check of this kit (the manager's call, Dec 2, 2026; `kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth). The opener is Brandon's to paste, and he may change a line before he pastes. So this check runs as well, once, on the first opener, in Phase 0. Compare the opener with the config, line by line: the final resolution (`film.finalResolution`), the ElevenLabs budget (`elevenlabs.cap`), the quality clock (`quality.hours`), the review stops (`review.stops`), and the three sentences of its Notes on the hold, the pictures and the private sound repo (`hold.liftedWords`, `keysPendingWords`, `elevenlabs.sourceRepo`). A field of the opener that is missing is the first-minute check of `kit/shared/openers.md`: stop and ask for it. Where a line differs from the config, or one of the three sentences is missing from its Notes, log both as they read under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum.''',
    sep='\n')

addafter('C183', 'AGENTS.md', SD,
    '''- In this project the manager may release no hold. Every hold of a review stop is released only by Brandon's words.''',
    '''- The approval of the sound test (the manager's call, Dec 2, 2026). The hold of Review stop 2 is released only by Brandon's own words as well, and they reach the config only by the manager's addendum. The addendum quotes his words approving the sound test, with their date, puts them in `elevenlabs.soundTest.approvedWords`, and in the same commit sets `elevenlabs.cap`, `elevenlabs.capWords` and `elevenlabs.heldForNotes`. An approval of the sound test typed in this chat is logged under "Notes from Brandon" in `kit/PROGRESS.md` with its time and passed on in one `FOR THE MANAGER:` line; it changes no config and starts no buying. Once a build has started, six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (Sound, below).''',
    sep='\n')

# ---- Memory ----

add('C189', 'AGENTS.md', SD,
    '''its views, its keys and pending pictures, its settled points''',
    '''its views, its keys, with any picture an addendum has put in `keysPending`, its settled points''')

# ---- Count limits, the clock ----

add('C183', 'AGENTS.md', SD,
    '''- The ElevenLabs cap, `elevenlabs.cap`, in Brandon's words (`elevenlabs.capWords`). It limits paid calls only;''',
    '''- The ElevenLabs cap, `elevenlabs.cap`: the cap in force. As the kit stands it is the first cap, for the sound test. Its number is inside Brandon's words and is what the manager told him on Dec 2, 2026; it is not his number (`elevenlabs.capWords`; Sound, below). The full cap, `elevenlabs.capAfterSoundTest`, is his own number. The cap is raised to it only by the manager's addendum, after he has heard the sound test and approved it. The cap limits paid calls only;''')

add('C182', 'AGENTS.md', SD,
    '''`quality.hours` hours, Brandon's pick, recorded with his words and the date in `quality.pickedOn`.''',
    '''`quality.hours` hours, settled by Brandon's words of Dec 2, 2026 (`quality.pickedOn`). He named no number of hours himself: the number is the manager's recommendation of Dec 1, 2026, and his words are his yes to it.''')

# ---- Waits ----

add('C182', 'AGENTS.md', SD,
    '''the two questions before the final render (the final resolution and then the render host, each in a status of its own),''',
    '''the one question before the final render (the render host),''')

# ---- Stop conditions ----

add('C189', 'AGENTS.md', SD,
    '''Check the files of `keysPending` against their hashes in the same pass. A missing or changed pending picture is not this stop:''',
    '''Check the files of `keysPending` against their hashes in the same pass; it is empty unless an addendum has added a picture. A missing or changed picture of `keysPending` is not this stop:''')

add('C190', 'AGENTS.md', SD,
    '''They are the manager's proposal of Dec 1, 2026; Brandon's answer on them is `review.words`. None of them pauses the build.''',
    '''They are settled by Brandon's words of Dec 2, 2026 (`review.words`). He did not name the number of stops himself: three is the manager's proposal of Dec 1, 2026, and his words are his yes to it. The second, the sound test, is his own (Sound, below). None of them pauses the build.''')

add('C185', 'AGENTS.md', SD,
    '''Review stop 2, in Phase 5, holds every further paid ElevenLabs call; it shows the first pass on the model in use, and the model test again with which clip was which (Sound, below).''',
    '''Review stop 2 is the sound test (Sound, below). It is delivered in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is. It holds every further paid ElevenLabs call, except the remakes his own notes on the test ask for. It holds the gate of no phase from Phase 2 to Phase 6. While rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops). The numbers of the stops are names and not an order: Review stop 2 is likely to reach him before Review stop 1.''')

add('C187', 'AGENTS.md', SD,
    '''A missing ElevenLabs key, a missing cap or a failing paid call is not a blocker''',
    '''A missing ElevenLabs key, a missing cap, a private sound repo that cannot be made or a failing paid call is not a blocker''')

add('C190', 'AGENTS.md', SD,
    '''A kit says draft when the "Build:" line under Status in `kit/PROGRESS.md` reads "Build: not started. This kit is a draft and on hold.", or when the first lines of `kit/10-KICKOFF.md` say so. The manager rewrites both when the kit is made final.''',
    '''A kit says draft when the "Build:" line under Status in `kit/PROGRESS.md` says so (the line of a draft read "Build: not started. This kit is a draft and on hold."), or when the first lines of `kit/10-KICKOFF.md` say so. The manager rewrote both when this kit was made final, on Dec 2, 2026.''')

add('C182', 'AGENTS.md', SD,
    '''`film.finalResolution` (his answer may be "Ask before final render"), `review.words` and `keysPendingWords` must hold his words.''',
    '''`film.finalResolution` must hold one of the four answers of the opener (`kit/shared/openers.md`), and `film.finalResolutionWords`, `review.words` and `keysPendingWords` must hold his words.''')

addafter('C190', 'AGENTS.md', SD,
    '''That is not a stop of the build, because no build has begun.''',
    '''As this kit was made final, on Dec 2, 2026, each of these keys holds his words of that day, and the hours, the cap and the credits kept for his notes are each a number. Brandon, Dec 2, 2026, 10:50 AM MT: "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan." Read as: yes to what the manager's reply said; the builds are to begin as soon as the plan is done. What his words answer, and the manager's read-back, which he has not answered, are in `hold.exchange`. He named no number of hours, no resolution and no number of stops himself, and no single number for the first cap: each key says so.''')

# ---- Showing the work ----

addafter('C191', 'AGENTS.md', SD,
    '''keeps the line to one thing (the manager's call, Dec 2, 2026; `kit/00-README.md`, Which file wins, lists it among the departures).''',
    '''- How a stop is shown (the manager's call, Dec 2, 2026; `kit/08-BUILD-ORDER.md`, The three review stops). At a review stop no picture or video sent is taller than about 1.5 times its width. The `REVIEW` block, with its one question, is the first message of the stop; where one message cannot carry every file, the rest follow at once in the next.
- Review stop 2 is the sound test (`review.stops`; `elevenlabs.soundTest`; `kit/12-SOUND.md`, 9. What Brandon hears). It is made of videos in the sampler's format, plain text on a plain dark ground, with nothing drawn on a picture: the model test, each of its three sounds twice, marked A and B, with no model name; the bracket test, each of the three sounds as the speech model made it from bracket tags beside the same sound from the sound-effects model, each named plainly as what it is; and one sampler for each group of the test list. Its `REVIEW` block gives the credits spent of the first cap. It asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7 of `elevenlabs.order`), and the stop is delivered again with what changed. Nothing else is bought. Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks.''',
    sep='\n')

add('C189', 'AGENTS.md', SD,
    '''A pending picture is named as pending, and a working picture is never shown as a target.''',
    '''A picture an addendum has put in `keysPending` is named as pending, and a working picture is never shown as a target.''')

addafter('C187', 'AGENTS.md', SD,
    '''- Sounds are delivered as short videos, so they play on a phone (`kit/12-SOUND.md`, 9. What Brandon hears).''',
    '''They reach Brandon as attachments in this chat. Samplers, the videos of the sound test, stems and the mixed soundtrack are never committed to this repo as files of their own and never published at an address (`kit/12-SOUND.md`, 10. Where the sound files live). The film and the previews carry sound mixed into the picture.''')

# ---- The workspace ----

add('C182', 'AGENTS.md', SD,
    '''- Render host for finals: asked before the final render, after the final resolution, in a later status, with the measured hours and disk space each way. Cloud until then.''',
    '''- Render host for finals: asked before the final render, with the measured hours and disk space each way. Cloud until then. The final resolution is not asked: `film.finalResolution` holds it.''')

# ---- Git ----

addafter('C187', 'AGENTS.md', SD,
    '''This repo is public and stays public while the build runs.''',
    '''- Sound files (the manager's call, Dec 2, 2026, until Brandon has answered the question of where generated sound may live; `kit/12-SOUND.md`, 10. Where the sound files live). No generated sound is committed to this repo as a file of its own, and none is published at an address by itself. The generated sound files live in the private sound repo (`elevenlabs.sourceRepo`): a private repo of Brandon's account that the lead creates in Phase 0, on the word of the opener's sentence that names it, and clones at `audio/private/`, which this repo ignores. `public/audio/`, where the packs are copied at build time, is ignored by this repo too. Of the sound, this repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index. After each cue the ledger row and the record are committed and pushed here, and the kept files to the private sound repo, before the next cue is started. Brandon's music file, when it arrives, is kept unchanged in the private sound repo and not here (`music.sourceDir`).''',
    sep='\n')

add('C187', 'AGENTS.md', SD,
    '''- Nothing is pushed to any other repo. The Metal Cabin repo''',
    '''- Nothing is pushed to any other repo but the private sound repo (the line above). The Metal Cabin repo''')

# ---- Sound ----

add('C183', 'AGENTS.md', SD,
    '''ElevenLabs budget for this project: `elevenlabs.cap` credits, in Brandon's words (`elevenlabs.capWords`). A paid call needs''',
    '''ElevenLabs budget for this project, in two steps: the first cap, for the sound test, and then the full cap, `elevenlabs.capAfterSoundTest` credits, which comes into force only by the manager's addendum, after Brandon has heard the sound test and approved it. `elevenlabs.cap` holds the cap in force (`elevenlabs.capWords`). A paid call needs''')

addafter('C183', 'AGENTS.md', SD,
    '''ElevenLabs makes no music, which he picks himself.''',
    '''- Brandon, Dec 2, 2026, 10:42 AM MT, on the budget and the sound test: "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project." His words are voice-typed; read them as: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to him as videos he can listen to; nothing more is spent until he has approved it; then the build may use the full 15,000. The full cap is his own number. For the first cap he named no single number: his words are "a beginning cap of like two or 3000". The first cap is 3,000, the upper of the two. It is inside his words and is what the manager told him on Dec 2, 2026. It is named in the opener he pastes, and he may change it there before he pastes (the opener check, The manager, above). It is not his number (`elevenlabs.capWords`).''',
    sep='\n')

add('C187', 'AGENTS.md', SD,
    '''kept under `music.sourceDir`. No music is generated. There is no voice.''',
    '''kept unchanged under `music.sourceDir`, in the private sound repo (Git, above). No music is generated. There is no voice in the world or in the film.''')

add('C184', 'AGENTS.md', SD,
    '''- The sound model: `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026),''',
    '''- The sound test (`elevenlabs.soundTest`) is row 1 of `elevenlabs.order` and the first thing that spends (the manager's call, Dec 2, 2026, on Brandon's words of Dec 2, 2026, above; `kit/12-SOUND.md`, 5. Spending). The sound step of Phase 2 is started at the start of the phase and does not wait for the steps before it (`kit/08-BUILD-ORDER.md`, Phase 2 · Engine and blockout). Row 1 is bought inside the first cap less the credits kept for his notes, in this order: the price test, which is the first paid call; the model test (`elevenlabs.modelTest`), the same three sounds on both sound models; the bracket test (next line); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`; then, after the free fixes, one remake of each test file that failed a check. The prompts of the model test and of the test list are written before the first paid call, at no cost. No paid call is made until the private sound repo exists and a test push to it has succeeded (Git, above). If it cannot be made, write one `FOR THE MANAGER:` line, make no paid call, and build everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer. The first cap is never passed. When row 1 ends, the sound test goes to Brandon as Review stop 2 (Showing the work, above). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought only once `elevenlabs.soundTest.approvedWords` holds his words, in whatever phase the build then is. A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again.
- The bracket test (`elevenlabs.bracketTest`; the manager's call, Dec 2, 2026). Brandon, Dec 2, 2026, 10:42 AM MT: "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]" His words are voice-typed; read them as: on ElevenLabs' v4 model a sound can be described in square brackets. That model, `elevenlabs.bracketTest.model`, is a speech model (STATED on ElevenLabs' own pages; `kit/12-SOUND.md`, 1. What Brandon said). So the same three sounds as the model test are each asked once of it, with a text that holds bracket tags and no word to be spoken, and he hears each beside the same sound from the sound-effects model. It is part of row 1. It is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. If the first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one `FOR THE MANAGER:` line. If the account refuses the model or the call, the test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on. Whether that model gives a usable sound from tags alone is UNKNOWN. If he likes the bracket way better, that is a note of his at Review stop 2, and the manager answers by addendum.
- The sound model: `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026),''')

add('C184', 'AGENTS.md', SD,
    '''The model test (`elevenlabs.modelTest`, row 1 of `elevenlabs.order`, on both models) is bought first, from Phase 2 on, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number. The rows after it follow at once, on `elevenlabs.soundModel`, up to Review stop 2; no row waits for an answer about the model. The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks.''',
    '''He hears both sound models in the sound test, before the first pass is bought: the clips of the model test go to him at Review stop 2, marked A and B, with no model name, and not earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. If he names the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it. The takes of the test list already kept are made again on it only where he asks, from the credits of row 7.''')

add('C183', 'AGENTS.md', SD,
    '''- A cap or a model that comes after a build has started (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 5. Spending): `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` change only by the manager's addendum, committed together with the config change. For the cap, and for a model Brandon names, the addendum quotes his words with their date.''',
    '''- A cap, an approval of the sound test or a model that comes after a build has started (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 5. Spending): six keys change only by the manager's addendum, committed together with the config change: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`. The cap is raised only by the addendum that quotes Brandon's own words approving the sound test, with their date, puts them in `elevenlabs.soundTest.approvedWords`, and in the same commit sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest` (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`. For a model Brandon names, the addendum quotes his words with their date.''')

add('C183', 'AGENTS.md', SD,
    '''If a cap is typed in this chat, log his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, edit no config, buy nothing, and keep building.''',
    '''If a cap or an approval of the sound test is typed in this chat, log his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, edit no config, buy nothing on it, and keep building.''')

addafter('C187', 'AGENTS.md', SD,
    '''The final render waits for his file (`kit/12-SOUND.md`, 7. Music).''',
    '''- The packs (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 10. Where the sound files live). The live world loads packs: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb` MB. Packs are built from `audio/private/sfx/ship/` and copied into `public/audio/` at build time. The live address is deployed from the lead's workspace, so it carries them. A deploy made from this repo alone builds a silent world, and that is not a startup failure. A loop is proven on what the world plays: its slice of the decoded pack.''',
    sep='\n')

# ---- Never ----

add('C186', 'AGENTS.md', SD,
    '''spend an ElevenLabs credit before the cap and the credits kept for his notes each hold a number, past the cap or on a model the kit does not name, generate music or a voice, sign up for or pay for a service,''',
    '''spend an ElevenLabs credit before the cap and the credits kept for his notes each hold a number, before the private sound repo exists, past the cap in force or on a model the kit does not name, buy rows 2 to 5 of `elevenlabs.order` before `elevenlabs.soundTest.approvedWords` holds Brandon's words, generate music, put a voice in the world or in the film (the bracket test is the one use of a speech model, and nothing of it ships), commit a generated sound, a sampler, a video of the sound test, a stem, the mixed soundtrack or Brandon's music file to this repo as a file of its own, or publish one at an address by itself, sign up for or pay for a service,''')

# ---- Last pass: C198 ----

add('C198', 'AGENTS.md', SD,
    '''- Every sound the cap and Review stop 2 allow, or its reason logged, with the credit ledger.''',
    '''- Every sound the cap in force allows, or its reason logged, with the credit ledger.''')

add('C198', 'AGENTS.md', SD,
    '''Only these can lead to it: Review stop 1 (recording the full film), Review stop 3 (the final render and `BUILD COMPLETE`), the music file,''',
    '''Only these can lead to it: Review stop 1 (recording the full film), Review stop 2 (rows 2 to 5 of `elevenlabs.order`, and with them the final render and `BUILD COMPLETE`), Review stop 3 (the final render and `BUILD COMPLETE`), the music file,''')

add('C198', 'AGENTS.md', SD,
    '''That it covers all five is the planner's call (Dec 1, 2026), and for the prompt text the manager's call (Dec 2, 2026).''',
    '''That it covers all six is the planner's call (Dec 1, 2026), and for the prompt text and Review stop 2 the manager's call (Dec 2, 2026).''')

# ---- Follow-up to the last pass: C210 ----

add('C210', 'AGENTS.md', SD,
    '''is not a blocker: sound never holds a gate.''',
    '''is not a blocker: a sound that is not made never holds a gate. What waits for his approval of the sound test is in item 3.''')

add('C210', 'AGENTS.md', SD,
    '''Sound never blocks a gate or changes a pixel.''',
    '''A sound that is not made never blocks a gate, and sound never changes a pixel. The one wait is his approval of the sound test (Stop conditions, item 3).''')
