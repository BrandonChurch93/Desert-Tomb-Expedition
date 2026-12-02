# 12 · The sound

Project: Desert Tomb Expedition.

What the world sounds like, how each sound is made, and how credits are spent. Nothing has been generated. No ElevenLabs call of any kind has been made for this project (STATED, `planning/Desert Tomb Expedition - Sound List and Budget.md`, Dec 1, 2026, 7:37 PM MT).

## 1. What Brandon said

- Dec 1, 2026, 3:23 PM MT: "we can spend tokens on 11 lab on both of these will need to set a budget, but the sounds have to be like real cold not like silly or when cool. This is like film type sound effects think Indiana Jones and so on we won't use 11 laps for any musical audio that will be handpicked by me royalty free" (voice-typed; read as: ElevenLabs both times; a budget has to be set; the sounds are real, not silly, like the sound effects of a film; no ElevenLabs for any music, which he picks himself, royalty-free)
- Dec 1, 2026, 7:06 PM MT: "environments like this I feel like audio is super important, walking through sand, walking through water, walking on a platform, fire burning, the sounds of the environment and wildlife and so on I feel like all these are super important."
- Dec 1, 2026, 7:06 PM MT: "if we can pick up one a pot in the tomb and throw it it should have a breaking sound nothing just sound animated or fun. It's just sound realistic like a movie" (voice-typed; read as: a pot that is picked up and thrown breaks with a real breaking sound; nothing sounds animated or fun; it sounds realistic, like a film)
- He has said a budget has to be set. He has not given this project a number. The number is his to give (`elevenlabs.cap`, section 5).

## 2. The direction

The manager's, as the Sound List has it (Dec 1, 2026), written before anything is generated. It stands over every sound.

- A dig camp at sunset and a tomb cut into a canyon wall, as a good microphone would have recorded them.
- Film-grade and real, with the weight of an adventure film (his words: "film type sound effects think Indiana Jones").
- Every sound is made by a thing in the world and comes from where that thing is. Real materials and real sizes. Sand is dry and fine. Stone is heavy and dusty. Bronze and gold ring as metal of that size rings. A pot is fired clay.
- Creatures make only the sounds a real animal's body makes: legs, shell, air. No roars and no screams.
- A big moment is built from layers (the crack, the body, the rumble, the debris), each its own file, so it keeps its weight on laptop speakers as well as in a headset. A big mechanism is a start, a moving loop and a stop, so it lasts exactly as long as the walker's hands take.
- Never: anything cartoonish, animated or fun; arcade, game or interface sounds; synthetic tones, chimes or dings; stingers, risers, whooshes or title hits; generated music; a voice.
- The walker's own breath and effort: none. They are not on the list and are not made (the manager's call, Dec 2, 2026). It stands until Brandon says otherwise (`kit/10-KICKOFF.md`, Things only you decide).

## 3. The list

- `sound/cues.json` is a copy, byte for byte, of `planning/Desert Tomb Expedition - Sound Cues.json`. `planning/Desert Tomb Expedition - Sound List and Budget.md` is the same rows to read.
- Each row is one cue, one sound event: `id`, `section` and `section_name` (its group), `name`, `description` (what is heard and where), `type` (`loop` or `shot`), `seconds`, `files` (how many recorded versions the cue gets, so no two in a row are the same), `priority` (`Must`, `Should`, `Could`), `credits_each`, `credits_total`.
- The counts, as the Sound List has them. They are a record; `sound/cues.json`, `totals`, holds the numbers. MEASURED at planning (Dec 1, 2026): the rows of the file add up to its `totals`. U01 and U02 are in these counts and are not bought (section 8).

| Group | Cues | Files | Seconds | Credits for one take of each file |
|---|---|---|---|---|
| A. Beds | 22 | 24 | 359 | 3,949 |
| L. Life and small movement | 13 | 34 | 60.3 | 668 |
| C. Creatures | 13 | 34 | 46.2 | 516 |
| F. Feet and body | 11 | 54 | 32.3 | 377 |
| H. Pry bar, torch and brush | 29 | 67 | 62.4 | 705 |
| P. Things you pick up | 27 | 56 | 59.9 | 667 |
| M. Doors, traps and mechanisms | 34 | 52 | 113.9 | 1,260 |
| E. The escape | 16 | 35 | 118.5 | 1,310 |
| U. Messages and set-backs | 6 | 8 | 9.5 | 108 |
| Whole list | 171 | 364 | 862 | 9,560 |

| Priority | Cues | Files | Credits for one take of each file |
|---|---|---|---|
| Must | 112 | 234 | 7,231 |
| Should | 50 | 112 | 2,036 |
| Could | 9 | 18 | 293 |

- 25 of the cues are loops: the 22 beds and three moving loops in group M. They are 4,114 of the credits. They are long because a short bed is heard coming round.
- The builder does not decide what a sound should be. A row's `name` and `description`, under the direction of section 2, are the spec. `sound/cues.json` is not edited by the build. It changes only by an addendum from the manager.
- The file holds no prompt text (MEASURED Dec 1, 2026: no row has a prompt field). The prompt for each file is written from the spec by the rules of section 4 and kept in `audio/records/<id>.md`.
- Where a row's words and a settled point of `config/showcase.json` (`settled`) disagree, the settled point holds and the prompt is written to it. None is known (Dec 2, 2026).
- A file that still fails after its remake (section 4) is marked failed and brought to the manager with the takes and the check results. It is not shortened or swapped for a different sound. Leaving a failed file out of a cue whose other files passed is the manager's to decide, never the builder's.
- A sound the world turns out to need that is not on the list is asked for from the manager, who writes its row by addendum. Until then the event is silent. The builder lists every event that has no row (a tool dropped on a surface the list does not name, for example) in one `FOR THE MANAGER:` line as soon as the blockout shows them.
- Not on the list, and not made: music; a voice (`elevenlabs.voice`); the walker's breath and effort; things with no sound of their own (dust in the air, light shafts, the beam between the mirrors and gold flicker). Echo, distance, direction and muffling are not files either: the engine makes them at no cost (section 8).
- A few sounds are close to the same in Swamp Temple Expedition and Desert Tomb Expedition (kit rustle, a deep shudder). Each project counts its own. Copying a kept take across is the manager's to do, at no cost; the build does not reach into the other repo.

## 4. Making a sound

- Load the `film-sound` skill before any paid call and before any mix. Where the skill and this file differ, this file holds.
- The key: Brandon's saved credential named "ElevenLabs" for `api.elevenlabs.io` (STATED in the VR Poker kit, Dec 1, 2026; not tested from this project, because no call or read has been made). Load the `custom-credentials` skill and call the API through it. The key is never printed, never written to a file, and never put in a command whose text is logged. If the build chat cannot use the credential, tell the manager in one line and build everything that costs nothing.
- One buyer at a time. Two would race the ledger. The buyer is the owner of `pipeline/sound/` on the build team, who also owns `audio/` and `public/audio/`, and buys with `npm run sound` (`kit/05-ARCHITECTURE.md`, The helper commands). If the first call shows that a helper cannot use the credential, the lead is the buyer.
- Tool: the ElevenLabs sound effects call. Every call names its model, sets its length from the row's `seconds`, sets the loop switch from the row's `type`, and uses `elevenlabs.promptInfluence`. The length is always set, so the cost of a call is known before it is made. The call asks for the first of `elevenlabs.soundFormats` the account allows; the first call records which.
- The model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). Brandon may overrule it by ear (section 5). STATED (research file): sound effects have two models, `eleven_text_to_sound_v3` and `eleven_text_to_sound_v2`; a call that names no model runs on v2; v2 is deprecated and is removed on March 1, 2027. Neither takes context: one prompt, a length, a loop switch and a prompt-influence setting are everything the model knows.
- If the account refuses `elevenlabs.soundModel` or does not list it, no sound call is made. The manager gets the account's own list of sound models in one line, and everything that costs nothing carries on.
- The prompt. One sound a call, recorded close and dry, with no room echo; the engine adds the room, the distance and the direction. It names the real material and the real size, the action and how it is performed. It is in English and no longer than `elevenlabs.promptMaxCharacters`. It ends with the line in `elevenlabs.promptEnding`, which rules out music, melody and voice. A prompt for a heavy or airy sound also rules out body sounds (STATED, research file, from an earlier build's sound log: a slab prompt with "a low rush of air" came back twice as a person belching). How prompts are written is the planner's call (Dec 1, 2026), from the Sound List's "How every sound is made".
- Prompts for the whole list are written in Phase 2, before the first paid call, at no cost, and the manager is told in one line that they can be read. Buying does not wait for an answer.
- One call is one take, and one take is one file. A row with `files` of N gets N calls, named `<id>.<n>`. Where the `description` names versions (sizes, surfaces), each file's prompt names its own version; otherwise the files share one prompt. The world picks among a cue's kept files by seed and never plays the same file twice running.
- A `loop` row must join end to start with no click and no audible cycle. Where a `description` says two takes are joined into one bed, the two files are joined on this side at no cost and the bed is proven as one loop.
- ElevenLabs' own pages disagree on whether `eleven_text_to_sound_v3` honours the loop switch (STATED, research file). The model test's bed is asked for with the switch on and its join is measured. If the join fails, loops are asked for without the switch and joined end to start on this side at no cost.
- A take that fails a check (section 6) gets the free fixes first: trimming, turning down, joining a loop on this side, layering takes already paid for. Each fix is logged, and the mended file must pass the same checks.
- A file that still fails is remade once, with the reason on its record, and only after the whole first pass (section 5, row 5). `elevenlabs.paidRetries` is that one remake and nothing else; the retry of a call that failed is `elevenlabs.callRetries` (section 5). If the remake fails too, the file is marked failed, the manager is told, and the cue plays with its files that passed. A cue with no file that passed stays silent in the world until the manager answers.
- The format the world loads is chosen by measurement before the first paid call and recorded: the browsers the world runs in decode it, a test loop made at no cost still joins after decoding, and the files fit `budgets.site`. A loop is proven on the file that ships, not on the source. A sound placed in the world is loaded as one channel, so the headset can place it (STATED, research file); a bed that is everywhere may keep two.
- Kept source files go in `audio/sfx/source/`, what the world loads in `public/audio/sfx/`. Each kept file gets a row in `ASSETS.md` and a record in `audio/records/<id>.md`: tool and model, the prompt as sent, settings, credits charged as the ledger has them, measured length, loudness and peak, the results of section 6, any free fix, listening status `UNKNOWN`, date.

## 5. Spending

- The cap is `elevenlabs.cap` credits: the number alone. Brandon's words with their date go in `elevenlabs.capWords`. Both are his to give. `proposed_cap` in `sound/cues.json` is the manager's proposal of Dec 1, 2026. A proposal is not a cap. Before a build has started the manager fills the cap by an edit to the config.
- The credits kept for Brandon's notes are `elevenlabs.heldForNotes`. It is the manager's number, not Brandon's, and it is not a slot. It holds no number until the cap is his: until then its text begins "Not set yet." The manager sets it with the cap, in proportion to the cap he gives: by the same edit before a build has started, by the same addendum once one has (the manager's call, Dec 2, 2026).
- The sound model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). No row of buying waits for Brandon to choose a model. He may overrule the pick by ear, as told below. Until he names a model, `elevenlabs.soundModelWords` reads "Brandon has named no model. The first pass is bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum."
- After a build has started, one rule holds for the cap, the credits kept for his notes and the model (the manager's call, Dec 2, 2026). Five keys, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords`, change only by the manager's addendum: a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The addendum that sets the cap also sets `elevenlabs.heldForNotes`. `npm run sound` makes a paid call only once the config holds the cap and the credits kept for his notes, each a number. A builder who gets a number typed in the build chat logs his words with their time in `kit/PROGRESS.md` under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, buys nothing, and keeps building. Quoted words alone start no buying. What a builder does when Brandon names a model in the build chat is told below.
- Until `elevenlabs.cap` holds his number there is no call to ElevenLabs of any kind: no test, no price check, no read of the account [HOUSE-RULES.md rule 17]. The same holds while `elevenlabs.heldForNotes` holds no number: a paid call needs the cap and the credits kept for his notes, each a number (the manager's call, Dec 2, 2026). The builder builds everything that costs nothing: the engine of section 8, the checks of section 6 proven on test files made at no cost, every prompt, the sampler maker, and a dry run of `npm run sound` that adds up the planned credits of every row, U01 and U02 among them, and must equal `totals`. Events are silent. No sound from a library and no made-up stand-in ships in their place. Every status says "0 credits (no budget set)". If Brandon starts a build with no number, the opener in `kit/10-KICKOFF.md`, Start the build, reads "ElevenLabs budget: none yet. No call to ElevenLabs of any kind, not even a test, until Brandon gives a number." and `elevenlabs.cap` keeps its slot.
- When the cap holds a number it is a ceiling, not a target. Nothing in this repo and no message from anyone but Brandon raises it. A new number comes in only by the manager's addendum, as above.
- Buying starts in Phase 2 once the cap and the credits kept for his notes are each a number. The model test comes first, and rows 2 and on follow it at once, on `elevenlabs.soundModel`. The buying is finished and shown in Phase 5 (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)).
- The order of spending is `elevenlabs.order`, top to bottom, from the Sound List's "Order of spending". It is the order of the `film-sound` skill with the model test put first (the manager's call, Dec 1, 2026). Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. U01 and U02 are skipped: they are not bought (section 8).

| Row | What is bought |
|---|---|
| 1 | The model test, `elevenlabs.modelTest`, on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on `elevenlabs.soundModel` |
| 2 | One take of every file of every bed (group A) |
| 3 | One take of every `Must` file outside the beds, key events first: the slab, the darts, the oil fire, the mirrors and door, the bridge and blades, the ceiling, the scorpion, the sarcophagus and the escape (the Sound List's words; they are in groups M, C and E). Then the other `Must` rows in the order of `sound/cues.json` |
| 4 | One take of every `Should` file, then of every `Could` file |
| 5 | Remakes of files that failed a check, only after the whole first pass |
| 6 | Stop: Review stop 2. Nothing below is bought until Brandon's answer has been passed on |
| 7 | Brandon's notes, in the order he gives |

- The model test. Three sounds (`elevenlabs.modelTest`; in `sound/cues.json`, `model_test`): A07 Torch flame as a loop, for fire, which is in every room, and for the loop join; P09 Pot smashes on stone, his own example of 7:06 PM; C07 Scorpion hiss, a creature, the kind most likely to come out silly. Each is made once on each of the two sound models, with the same prompt and the same length. It is inside the cap. A test take on the model in use, at its row's own length, that passes section 6 counts as one of that row's files and is not bought again.
- After the model test. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel` (the manager's call, Dec 2, 2026). The six clips of the test are kept as they came, each with its results of section 6 on its record. They go to Brandon once, in the first status after they are kept, marked A and B, with no model name (section 9). They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. The Sound List told him "1. The model test. You listen and pick."; the manager's call changes the order of that, not his say. The manager tells him so once.
- If Brandon names a model, it reaches the config only by the manager's addendum, as above: the addendum quotes his words with their date, puts the model's name in `elevenlabs.soundModel` and his words with their date in `elevenlabs.soundModelWords`, and is committed together with the config change. Files already kept are remade only where he asks, from the credits of row 7; if he asks for more than those credits cover, the manager puts the cost to him once. Once the model test has given the price charged on each model, the builder writes on one `FOR THE MANAGER:` line what making the whole first pass again on the other model would cost in credits, and the manager tells Brandon that figure once (the manager's call, Dec 2, 2026). If he names a model in the build chat, the builder logs his words with their time in `kit/PROGRESS.md` under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, and buys nothing more on rows 2 to 5 until the addendum; no other work waits. If he names one model for one kind of sound and the other for the rest, the addendum says which rows are made on which. The same addendum serves when the manager changes the model after the price test.
- The price test. Before the first paid call the account's remaining credits are read. The first paid call is the shortest sound of the model test on `elevenlabs.soundModel` (the first listed, where two are equally short), so the least is at risk if the price is not the one counted on (the planner's call, Dec 1, 2026). What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for, rounded to the nearest credit. The first call on the other model is compared the same way. If either differs, buying stops, the whole list is counted again at the charged price, and the manager gets the numbers at once. Nothing more is bought until the manager has answered. Where the first pass and its remakes (rows 1 to 5 of `elevenlabs.order`) still fit inside the limit at the charged price, on the model in use or on the other model, the manager answers alone and names the model; a change of model comes by the manager's addendum, as above. Where they fit on neither, the manager puts the numbers to Brandon once, and buying goes on meanwhile in the order of spending, inside the limit: it stops before the call that would pass it, and the build reports what is unmade and what it would cost. The cap bounds what is spent whatever the price; a price that differs changes how much the cap buys (the manager's call (Dec 2, 2026)).
- What is known about the price, labelled as the research file labels it (`planning/ElevenLabs Sound Effects - Model and Price Research.md`). MEASURED on Brandon's account, Nov 25 to 29, 2026, on 159 sound-effect calls of another build, all on `eleven_text_to_sound_v2`: `elevenlabs.statedPrices.soundCreditsPerSecond` credits for each second asked for, and a loop costs the same as a one-shot. UNKNOWN: the price of `eleven_text_to_sound_v3` on his account, and what is left on his account. STATED by a third-party test on a Free plan: v2 and v3 cost the same. STATED on ElevenLabs' own overview page: 40 credits a second. So every count in this kit is at a price not yet measured in this project or on the model in use, until the price test.
- The research file names one more test: a call with no length set, STATED by the third-party test to cost a flat amount. The build does not make that call unless the manager says so by addendum, because its length and its cost are not known before it is made (the planner's call, Dec 1, 2026).
- The ledger is `audio/LEDGER.csv`, one row a call: time in Mountain Time, cue id and file number, model, seconds, loop switch, planned credits, credits charged, running total for this project, and a note (a test clip; a remake or a retry and its reason; a failed call). The running total, out of the cap, is in every status.
- One rule for every paid call. Before the call, its cost at the measured price (the price above until it is measured) is written in the ledger as planned credits. The call is made only if the running total plus that cost is at or under the limit. After the call the row gets what was charged. Credits charged are the cost the API reports with the reply (STATED, research file: a `character-cost` header). Where it reports none, they are the drop between a read of the account just before the call and one just after.
- The limit. For rows 1 to 5 it is `elevenlabs.cap` less `elevenlabs.heldForNotes`, the credits kept for Brandon's notes (the manager's number, set with the cap, as above). For row 7 it is `elevenlabs.cap`.
- Quality is never trimmed to fit the cap (`elevenlabs.capNote`). Nothing is made cheaper to fit: no fewer files, no shorter versions, no dropped sounds, no cheaper settings. If the list cannot be finished inside the limit, calls stop when the next call in the order would pass it. Then the build tells Brandon in its status, and the manager in one `FOR THE MANAGER:` line, what is unmade by id and what it would cost. It reports; it does not ask for more. The build works on everything else, and the unmade events stay silent.
- After each call the projection is run again: the running total plus every file still to buy in rows 1 to 4, at the measured price. The first time it goes over the limit, the manager gets the numbers at once (bought, left to buy, the shortfall) and buying carries on in order.
- The account's remaining credits are read at the start and the end of every task that buys, with one buyer at a time. Beyond that the account's balance is a cross-check only, because Brandon's other projects spend from the same account.
- A failed paid call. `work.retries` does not apply to a paid call. After an error or a timeout: read the account, write in the ledger what was charged, and try again once at most (`elevenlabs.callRetries`). That retry is not the file's remake.
- The ledger row is written before the next call. The ledger and the kept files of a cue are committed and pushed before the next cue is started (the planner's call, Dec 1, 2026). Every task that will buy first reads the account and the last row. A row with planned credits and no credits charged is a call that was cut off. It is closed by the failed-call rule before anything else is bought; where the charge cannot be told, the planned credits are booked.
- A gate asks that the ledger adds up: every kept file has a row, the rows sum to the running total, and the total is at or under the cap. It does not ask that the ledger equals the account.
- The order stops at Review stop 2 (`kit/08-BUILD-ORDER.md`, The three review stops). By then the first pass and its remakes are bought. What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`). Where the buying ends after Phase 5 is marked done, the block of stop 2 comes in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is (the manager's call, Dec 2, 2026), as `kit/08-BUILD-ORDER.md`, The three review stops, says for stop 2. After it, no paid call is made until Brandon's answer has been passed on. Everything that costs nothing carries on.
- The same audio is not made over and over [HOUSE-RULES.md rule 17]. A file is made again only as its one remake after a failed check, as the one retry after a failed call, or on a note from Brandon, and each is logged with its reason.

## 6. Checks that need no ears

Nobody in the build can hear. A status never says a sound is good; it says what was measured. How a sound sounds stays `UNKNOWN` until Brandon has listened at Review stop 2 (the model test, earlier), and how the mix sounds stays `UNKNOWN` until the whole-film preview of Review stop 3.

The numbers are in `elevenlabs.checks`, the planner's starting numbers (Dec 1, 2026). A level is measured over slices of `elevenlabs.checks.levelWindowSeconds`. A stretch is silence while its level stays more than `elevenlabs.checks.silenceBelowPeakDb` dB under the file's own loudest peak.

- The file exists and decodes. Its length differs from its row's `seconds` by no more than `elevenlabs.checks.lengthToleranceFraction` of it.
- No clipping: nowhere in the decoded take are there `elevenlabs.checks.clipRunSamples` samples in a row at or over full scale. Not silent: the loudest peak is above `elevenlabs.checks.peakMinDb`. A take that is not clipped and peaks over `mix.truePeakMaxDb` is turned down at no cost before it is kept. That is not a failed take and buys no remake.
- `shot`: no silence longer than `elevenlabs.checks.oneSilenceMaxSeconds` between two sounding parts.
- `loop`: the step from the last sample to the first is no bigger than `elevenlabs.checks.loopJoinStepMaxRatio` times the largest step between two neighbouring samples in the `elevenlabs.checks.loopJoinWindowSeconds` on each side of the join; the loudness of the first and last second within `elevenlabs.checks.loopEndsLoudnessMaxDb` dB. The take is checked as it comes back, and the loop is proven again on the file the world loads. A join that is mended on this side at no cost, or that fails only on the file that ships, is not a failed take.
- Blind description: where a tool that takes audio is callable, each kept file is described by it with no hint of what it should be, and the description is put on the record. A description that misses the thing in the row's `name` and `description`, or names something section 2 rules out (music, a voice, a cartoon effect), fails the take. This is a tool's description, labelled as such, never a claim about how it sounds. STATED (research file): a listening model can catch a wrong sound; it cannot judge quality.
- The blind description runs only with tools that cost no ElevenLabs credits. Where none is callable, the record says `not run`, and that is not a failure.
- The model test's clips are checked like any take. If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on (the manager's call, Dec 2, 2026).
- The checks are listed with the other machine checks in `kit/07-QUALITY-BAR.md`, Sound checks. Sound never blocks a gate that is about the picture.

## 7. Music

- No music is generated (`music.generated`, `elevenlabs.musicGenerated`; his 3:23 PM words above). No ElevenLabs music call is made, not even a test.
- The music is a royalty-free file Brandon picks himself. There is none yet (`music.file`). It is asked for during the build, not before it.
- A file he supplies is treated as cleared [HOUSE-RULES.md rule 16]. No licence question is raised. It is kept under `music.sourceDir`. The original file is kept untouched there; a trimmed or extended copy is saved as a new file beside it.
- Until his file arrives the film is cut on a marked grid (`music.grid`). When it arrives it is mapped with the `beat-sync` skill and the cut is re-timed in whole bars. The final render waits for his file.
- Nothing on the list does the music's job: no stinger, riser or title hit is made.
- In the film the sounds sit under his music as separate stems, so the sound can change without rendering the picture again (`kit/01-BRIEF.md`, The soundtrack). The live world plays no music (the manager's call, Dec 2, 2026). It stands until Brandon says otherwise (`kit/10-KICKOFF.md`, Things only you decide).

## 8. In the world

- Every sound comes from the thing that makes it, at its place, heard from the walker's head. Steps come from the feet, a tool from the hand that holds it, a creature from its body, a fire from the fire.
- The files are dry. The engine adds the room, the distance and the direction, so the same sound is right in a small room and in a great hall. Each area has its own room, worked out from its size in `world/layout.json` and kept in `mix.rooms`. A shut door muffles what is behind it (`mix.muffle`).
- Beds by area. Each area plays the beds the table gives it, all at once, each of a different length, so the pattern does not come round. A bed the list calls placed plays from its place; the others are everywhere in their area. Beds cross over at the edges of areas with no cut.

| Bed | Where it plays (the list's words, with the units) |
|---|---|
| A01 Desert wind at sunset | Steady low wind over dunes, sand hissing. Camp and canyon mouth. Two takes joined into one long bed. Units: `camp`, `front` |
| A02 Canvas | Tent walls moving in the wind. Placed at the tent. Units: `camp` |
| A03 Canyon | Wind funnelled through a narrow slot, hollow. The canyon. Units: `front` |
| A04 Blowing sand | Fine sand hissing across rock. The tomb front, placed low. Units: `front` |
| A05 Camp lamp | The hiss of a hurricane lamp. The camp, and the far lamp at the end. Units: `camp`, and `escape` at its end |
| A06 Tomb air | Dead still air deep in stone, very low. Inside, every room. Units: `ramp`, `pillars`, `treasury`, `bridge`, `keyroom`, `gallery`, `burial` |
| A07 Torch flame | A burning pitch torch, close. On your torch, from the moment it is lit at the camp. Units: `hands`, everywhere |
| A08 Wall torch | A smaller steady flame, placed on every lit wall torch. Two versions. Units: every unit with a lit wall torch |
| A09 Brazier | A wide low fire in a bronze bowl. The entry ramp, and the two fire bowls on the far ledge of the bridge. Units: `ramp`, `bridge` |
| A10 Oil channel burning | A long line of flame along the walls. Hall of pillars, burial chamber, and the oil gutter at the bridge. Units: `pillars`, `burial`, `bridge` |
| A11 Fire front | Flame racing along the oil. It travels round the room when you light it. Units: `pillars`, `burial`, and `bridge` for its oil gutter |
| A12 Tall hall | Faint wind across the hole in the roof. Hall of pillars. Units: `pillars` |
| A13 Sand trickle | A thin stream of sand from a crack. Placed, several rooms. Units: inside, where `world/layout.json` places it |
| A14 The shaft | Air moving in a deep drop, hollow and low. The blade bridge. Units: `bridge` |
| A15 Blade machinery | Slow heavy clockwork behind the walls. The blade bridge. Units: `bridge` |
| A16 Gears | A bronze gear train turning. The key room. Units: `keyroom` |
| A17 Ceiling coming down | Stone grinding, chains paying out. The key room. Units: `keyroom` |
| A18 Collapse rumble | Deep continuous rumble. The escape. Units: `escape` |
| A19 Sand pouring, close | A heavy stream beside you. The escape, placed. Units: `escape` |
| A20 Sand filling a room | A wide roar of sand. The escape. Units: `escape` |
| A21 Sand river | Sand flowing down the ramp around your legs. The escape. Units: `escape`, on the ramp |
| A22 Night desert | Still air, faint wind, far crickets. The ending. Units: `escape`, at its end |

- Life. The sounds of group L play at seeded times and places, `mix.lifeGapSeconds` apart, where the thing could be, so no area plays the same minute twice. The seed makes the same walk sound the same every time.
- Footsteps by surface. His 7:06 PM words name three: sand, water, a platform. In this world sand is F01, F02, F05 and F10, and a platform is the wooden boards of the camp, F03. There is no water to walk through, so the list has no water row. A step plays every `walk.stepLengthM` of ground covered, from the feet, and the surface under the walker picks the row.

| Row | Surface | Where (the list's words) |
|---|---|---|
| F01 | Soft sand | Camp and dunes. |
| F02 | Sand over rock | Gritty. Canyon and tomb front. |
| F03 | Wooden boards | The camp platform and the crates. |
| F04 | Dusty stone floor | Inside. |
| F05 | Stone with a layer of sand | The ramp, and near cracks. |
| F06 | The stone bridge | Hollow steps, grit falling away into the drop. |
| F07 | Coins and treasure underfoot | The burial chamber. |
| F08 | Broken pottery underfoot | The treasury. |
| F09 | Running on stone | The escape. |
| F10 | Pushing up through flowing sand | The escape, on the ramp. |

- Fire. His 7:06 PM words name fire burning. Every fire is its own source: the torch in the hand (A07), each lit wall torch (A08), the brazier on the entry ramp and the two fire bowls on the far ledge of the bridge (A09), the burning oil channels and the oil gutter at the bridge (A10) and the fire front that travels along the oil as it catches (A11), with pops and spits at seeded times (L08). A fire that is not lit makes no sound. Lighting one plays its catch (H15 for the torch at the camp lamp, H17, H18, M28) and then its bed. The bridge's fires (settled point SP14) have no rows of their own: they play M28, A11 and A10 for the basin and the gutter and A09 for the bowls, placed there, at no added cost (the planner's call, Dec 1, 2026).
- The walker's own actions. Group H is what the pry bar, the torch and the brush do: taken from the belt loop, swung, hitting stone, wood, gold and the scorpion, levering a crate and a chest, lighting the wall torches and the brazier, set into an iron holder (H19: the cue's name speaks of a wall holder, and the one sound, wood into iron, serves all three: a holder on a wall, the stake at the door seal and the standing holder at the sarcophagus), sweeping sand off carving, dropped and picked up. Group P is the things picked up: the map, the sun disc, pots, coins, gold, the key and the mask. His 7:06 PM words are about the pots: a pot thrown or dropped on stone breaks with a real break (P09, in five sizes), its shards scatter and settle (P11), the pry bar breaks one (P10), and a pot that lands on sand does not break (P14).
- A thing's sound follows what it does: how hard it lands, how fast it is swung, how far it is thrown, what it lands on. Speed and force choose the file and its level; the surface chooses the row. Each play is shifted a little in pitch and level by seed (`mix.variation`). Nothing plays at one fixed loudness every time.
- The mechanisms. A big move plays its start, then its moving loop for as long as the walker's hands keep it moving, then its stop.
- No interface sounds. No chime, tick or tone tells the walker that a thing was picked up, done, right or wrong.
- A pick-up message makes no sound. The message look is floating words (`messages.look`, "floating words, warm white, soft shadow, no panel"): letters and nothing else, so nothing in the world makes a sound for one (the manager's call, Dec 1, 2026; `kit/02-SUBJECT.md`, The pick-up messages). U01 and U02, the list's rows for a message appearing and clearing, stay in `sound/cues.json` so that the ids and the counts do not shift, and the list marks them not bought. They are not bought while `messages.look` is floating words. Their credits stay unspent, and they do not hold the order.
- The set-back sounds of group U stay, as the world's own sounds: what happened to the walker, made of real materials, never a tone. A set-back's sound plays at the walker's head with the flash, the world's sound drops away, and the return brings it back (`kit/02-SUBJECT.md`, How danger works). Which cue plays for which cause: a dart, U03; a blade on the bridge, U03; a fall from the bridge, U05; the spiked ceiling, U04; the scorpion's strike, U03; the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`; which point the walker is set back to is told in `kit/02-SUBJECT.md`, How danger works), U04; the bridge breaking away under a walker who stops or turns back on it in the escape, U05. The return is U06. No blade strikes in the escape: the blades fall into the shaft before the walker reaches each (E09), and the span breaks away behind him (E08). The config carries the same ids, in the `cue` of each entry of `danger.causes` and in `danger.returnCue`.
- Levels, starting numbers in `mix`: beds sit `mix.bedsBelowEventsDb` under a near event. Nobody in the build can hear: the numbers are kept by measurement and settled by Brandon's ear at Review stop 3, in the whole-film preview, the first mix he hears.
- Sound never changes a pixel and never times the world. An event's time comes from the world's fixed clock, not from the audio clock.
- In `capture` nothing plays live. The soundtrack of a video is mixed afterwards from the world's own event log (`npm run mix`): every event with its time, id and place, so the same take always gives the same soundtrack.
- The sound of a finished video (previews, samplers, the film) is brought to `mix.programLufs`, with no peak over `mix.truePeakMaxDb`. In the film the world's sound sits `mix.soundUnderMusicDb` under his music, one number, which leaves the live mix unchanged.

## 9. What Brandon hears

- The model test: one short video, named by `export.files.soundModelTest`. It plays each of the three sounds twice, marked A and B, with no model name, while plain text on the screen shows the cue's id, its `name` and the letter. Which model is A is picked by seed for each sound and written in `audio/records/model-test.md`. Which clip was which is told at Review stop 2, or sooner if he asks.
- Sound samplers: one short video for each group of `sound/cues.json` that has kept sounds, named by `export.files.soundSampler`. It plays each kept file once while plain text on the screen shows the cue's id, its `name` and its `description`, so he knows what he is hearing on his phone and a note can be as short as an id and two words.
- The model test goes to him once, in the first status after it is kept, from Phase 2 once the cap and the credits kept for his notes are each a number. It is not put on the `Decision needed:` line and he is not asked again; no row of buying waits for him (section 5). Review stop 2 shows the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which (`kit/08-BUILD-ORDER.md`, The three review stops). What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`). The stop holds every further paid ElevenLabs call.
- The film: the whole-film preview at Review stop 3 carries the soundtrack mixed from the performer's take, under his music if his file has arrived and on the marked grid if it has not. It is the first mix he hears; the samplers are single sounds, not a mix.
- How any of it sounds is `UNKNOWN` until he has listened. No status and no report says otherwise.
- His notes on a sound are treated as severe faults in his words [quality-bar.md, rule 43]. That rule is about the picture; using it for a sound is the planner's call (Dec 1, 2026). They are worked in the order he gives, with what is left under the cap.
