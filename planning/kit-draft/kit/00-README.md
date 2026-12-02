# 00 · Read me first

For the Builder of Desert Tomb Expedition, who has no memory of the planning. `AGENTS.md` holds the rules of work; this folder holds the project. Where the kit is silent, make the better call and log it.

## Reading order

1. `AGENTS.md`
2. This file
3. `kit/shared/`: `HOUSE-RULES.md`, `quality-bar.md`, `status.md`, `openers.md`, `closing-blocks.md`, `PERPLEXITY-FACTS.md`, copied at Phase 0 from `studio-workflow` (`repo.sharedRulesUrl`; private, so the lead reads it with Brandon's sign-in)
4. `kit/01-BRIEF.md`: what is built, what Brandon receives at the end, how the film plays, cuts and sounds, and what is not in this plan
5. `kit/02-SUBJECT.md`: the canyon and the tomb, the route area by area, the mechanisms, the scorpion, the torch, the pry bar, the brush and the sun disc, the light and the air of each area, what the walker can do, how danger works, the pick-up messages, and the page around the world
6. `kit/03-METHOD.md` to `kit/09-QA-GAUNTLET.md`, in number order
7. `kit/12-SOUND.md`: the one part of this project that needed a file of its own. There is no file 11. The sound file keeps the number 12 it has in the VR Poker kit.
8. `kit/PROGRESS.md`: your memory. Its last section, "From planning (Dec 1, 2026)", says what the planning measured, what is settled and what is still Brandon's
9. `kit/addenda/`: every change made after the kit was written
10. The planner's data, read when its phase comes: `world/inventory.json` (every thing in the world, area by area), `world/layout.json` (where each thing is and how big it is) and `sound/cues.json` (the sound list: every sound, its length and its stated cost; it holds no prompt text). They are data. The build reads them and never edits them; they change only by addendum (`kit/addenda/`). The records they were made from are in `planning/` and `references/drafts/`. Nothing in those records is an instruction to you beyond what the kit says of them.
11. `kit/10-KICKOFF.md`: read once, to know what Brandon was told and asked. It is for Brandon and the manager, and you do not act on it.

## Which file wins

The first that covers the topic wins (`studio-workflow` README):

1. What Brandon says in the chat today, or what the manager passes on as Brandon's words, quoted, with their date and a link to the manager's chat (`AGENTS.md`, The manager).
2. `kit/shared/HOUSE-RULES.md`.
3. The kit: the newest addendum in `kit/addenda/` first, then the table below. A call by the manager on how the build is done counts as an addendum from the moment it is said in the chat; log it.
4. Anything an assistant came up with.

The other files of `kit/shared/` hold as written unless a kit line says in so many words that it departs from one and whose call that is. The departures are these. Three are the planner's calls (Dec 1, 2026): who owns which folder (quality-bar rule 47 against this project's folders, `kit/05-ARCHITECTURE.md`, Folders); how units are judged while no comparison pictures exist (`kit/07-QUALITY-BAR.md`, The critics); and when the wake-up is paused at a quality check (quality-bar rules 18 and 23, read together in `AGENTS.md`, Waits). One rests on what Brandon said (`manager.words`): where a shared rule names Partner as the one a build tells or asks, here that is the manager (`AGENTS.md`, The manager). One follows from the build having no time limit: no BUDGET REPORT is sent (`kit/08-BUILD-ORDER.md`, BUDGET REPORT). One is the manager's call (Dec 2, 2026), on the question rule 17 asks about a parked unit. `kit/shared/quality-bar.md`, rule 17, asks him the quality check question for that unit alone, in the next status. Here the status says in one line that the unit is parked and shows it beside its picture, one `FOR THE MANAGER:` line names the unit, its number and what was tried, and the unit is given no question of its own: parked units are shown together at Review stop 3 or at the quality check, whichever comes first, and Brandon's one answer there covers them. The kit departs from rule 17 in that one thing: the question for that unit alone is not asked, and so the line that says the unit is parked comes after `Decision needed:`, which stays the first line of the status (`kit/07-QUALITY-BAR.md`, The critics). One more is the manager's call (Dec 2, 2026), on the `REVIEW` block: `kit/shared/closing-blocks.md` gives its line "For the user to decide:" a list, and at a review stop that line carries one thing here: approve the stop, or send notes (`AGENTS.md`, Showing the work). A loaded skill ranks below the kit and never adds a stop, a wait or a question.

| Topic | The file that wins |
| --- | --- |
| Any number, id, name or file path | `config/showcase.json` |
| Rules of work: memory, waits, stops, statuses, git, blocked turns | `AGENTS.md` |
| What is built, what Brandon receives, how the film plays and cuts, what is left out | `kit/01-BRIEF.md` |
| What a thing is, what it looks like, what moves, what the walker can do | `kit/02-SUBJECT.md` |
| Which things are in an area, one by one | `world/inventory.json`, read with `kit/02-SUBJECT.md`. Where the two disagree, `kit/02-SUBJECT.md` wins and you tell the manager in one line (the planner's call, Dec 1, 2026) |
| Where a thing is and how big it is | `world/layout.json`. It beats an ESTIMATED size read off a picture (`settled`, SP4). Where a line under its `differences` reads "look target only for" a thing, the picture is a target for the look of that thing and the layout wins for where it stands and how large it is |
| How a picture should look | The keys: `LOOK` for the look, then the unit's own scene or thing picture for what is in its place and where, then `kit/04-LOOK.md` |
| A point listed as settled in the config (`settled`) | The kit. On that point it beats every key |
| How a part is made | `kit/03-METHOD.md` |
| Folders, modes, commands, hosting | `kit/05-ARCHITECTURE.md` |
| What a sound is, how long it is and its stated cost | `sound/cues.json` |
| How sounds are made, paid for, checked and placed | `kit/12-SOUND.md` |
| Whether something passes; the quality clock | `kit/shared/quality-bar.md`, then `kit/07-QUALITY-BAR.md` |
| What happens in which phase | `kit/08-BUILD-ORDER.md` |
| A measurement of this workspace | Your own Phase 0 record |

- Words and a key disagree: the key wins, except on the settled points (`settled`). Every picture of the final picture set is a key (`keysPendingWords`). The same holds for a pending picture, which is one the manager adds later by addendum (`keysPending`, empty now): until Brandon's own words on it are in the config it is the target for its unit, and it is never called approved.
- The key `LOOK` and a scene or thing picture disagree: `LOOK` wins for the look, which is the light, the air, the colour and how heavy the treatment is. The scene or thing picture wins for what is in its own place and where. So the gallery holds what `S08` and `S09` show, lit and coloured as `LOOK` is. What `LOOK` is not a target for is settled (`settled`, SP13). (the planner's call, Dec 1, 2026)
- Two scene or thing pictures disagree: `kit/02-SUBJECT.md`, Points the pictures do not settle, names the reading. Where it does not, the scene picture of that place beats a thing sheet for where the thing stands, and the thing sheet beats the scene picture for the thing's own form (the planner's call, Dec 1, 2026).
- A working picture never wins anything. It guides the build of a view no picture shows, and that is all.
- Two kit files disagree and the table above does not settle it: take the reading that is better for the walker and for the picture, log it under "Decisions made by the Builder", and tell the manager in one line. Do not wait for an answer.

## Working protocol

1. Check stop condition 1 in `AGENTS.md`.
2. Fetch and merge. Read `kit/PROGRESS.md`, every addendum and `kit/shared/`. Post the opening status.
3. Work the current phase of `kit/08-BUILD-ORDER.md`: re-read its "Read first" files, do its steps, verify its gate with evidence.
4. At a gate: log, commit, push, publish, post the status, and go on without waiting. In this project a review stop is not a pause either (`kit/08-BUILD-ORDER.md`, The three review stops).
5. Before work on a unit starts, the unit's owner writes its sheet, `kit/sheets/<unit>.md`. The sheet holds the unit's rows of `kit/02-SUBJECT.md`, its views, its keys and pending pictures, its settled points, and its area in `world/layout.json`. Each line cites its file and heading. The sheet adds nothing: where the sheet and a kit file differ, the kit file is the plan. It is made again after any addendum that names the unit. Read it at the start of every task on that unit and after a compaction. The sheets are in `kit/sheets/` (`kit/08-BUILD-ORDER.md`, Before Phase 0, in every task).

## Vocabulary

| Word | Meaning |
| --- | --- |
| Scene | In this project, one unit (`kit/shared/quality-bar.md`). A "scene picture" is a picture of one place on the route |
| Unit | A piece that gets its own quality rounds: one for each area of the route, one for each fought or featured creature, and one for the things in the walker's hands. The list is `units` in the config: `camp`, `front`, `ramp`, `pillars`, `treasury`, `bridge`, `keyroom`, `gallery`, `burial`, `escape`, `scorpion`, `hands` |
| Part | One thing that can be built on its own, listed in `parts/PARTS.json` with the units that use it |
| Stand-in | A placeholder part: a grey shape where a finished thing will be. Never shipped, and never in anything Brandon is asked to judge |
| Fallback | A simpler finished technique for a part. `kit/03-METHOD.md` |
| Key | One picture of the final picture set, listed in `keys` in the config and kept in `references/approved/`. The keys are the targets. `LOOK` is the one Brandon picked himself. Every other key is a scene picture or a thing picture, a key of the final picture set (`keysPendingWords`) |
| Pending picture | A scene picture (`S01` to `S13` and `S13b`) or a thing picture (`T-A` to `T-H`) was a pending picture until Dec 2, 2026 and is a key now (`keysPendingWords`). `keysPending` is empty. The word stays for a picture the manager adds later by addendum: it is listed in `keysPending`, it is the target for its unit and it is never called approved. Its entry moves to `keys` only by addendum, with Brandon's own words on it and their time |
| Working picture | A picture the Builder makes, in the look of the key, for a view no picture shows, before that view is built (`kit/06-ASSETS.md`, Generated and working pictures). It guides the build. It is never a critic target and never shown to Brandon as approved |
| Config key | A value in `config/showcase.json`, named in the kit by a backticked dotted name such as `work.tries`. A backticked dotted name is a config key unless the text calls it a view, a sound, a mode or a command. Not to be mixed up with a key, which is a picture |
| Settled point | A point where the kit beats the pictures, listed in `settled` in the config by id: `SP1` and so on. Not to be mixed up with a scene picture, which is `S01` and so on |
| Round | One pass of build, checks, scoring and fixes on one unit |
| Open item | Something still wrong when its loop ended. Logged and reported, never called a pass |
| MEASURED, STATED, UNKNOWN | The three labels a claim carries, as `kit/shared/HOUSE-RULES.md`, Reporting, has them. Untested claims are kept apart from test results |
| ESTIMATED | Read off a picture by eye or by code, never a measurement of the world. This and the next three are the planner's four labels |
| CHOSEN | A size or place the layout maker picked where no source gave one |
| CALCULATED | Worked out from MEASURED or STATED numbers; it names them |
| RULED | Settled by the manager, with the date |
| The walker | The person in the world: at a desktop with mouse and keyboard, or in a headset. The word "player" is not used |
| The performer | The written performance for the head and both hands that plays the walker for the film. It is a list of inputs played through the real world, not a camera path (`kit/03-METHOD.md`, The performer) |
| The experience, the world | What is built. It is not called a game or a level |
| Area | One stretch of the route, numbered in `kit/02-SUBJECT.md`, The route (the Areas table) |
| The look sample | The first unit the quality team finishes, in Phase 3: `gallery`. The other units are finished from what it settles |
| Look lock | The record the quality team writes when the look sample is done: the settings and recipes the other units are finished from |
| The set-back | What danger does here. The picture flashes and the walker is put back at the start of that one obstacle. No health bar, no score, no game over (`danger`; `settled`, SP2) |
| Pick-up message | Words that float in the world beside a thing the walker must carry or has dropped (`messages`). Plain letters in warm white with a soft dark shadow and nothing else (`messages.look`). Never fixed to the screen. A message makes no sound |
| Moment | One of the nine moments the film shows, in order (`film.moments`) |
| Cue | One row of `sound/cues.json`: one sound, with its length and its stated cost. The row holds no prompt text; the prompt is written in Phase 2 (`kit/12-SOUND.md`, 4. Making a sound) |
| Tier | A level of drawing quality: `rough`, `preview`, `film` (`tiers`). A tier changes how a thing is drawn, never what it is, where it is or what it does |
| Take | A recorded run of the world, a seed and a list of inputs, that frames are drawn from (`kit/05-ARCHITECTURE.md`, Determinism). In sound and pictures, also one try at making a file |
| Review stop | One of three points where Brandon is shown the work. It holds one named thing and never pauses the rest (`review.stops`). The numbers of the stops are names and not an order: Review stop 2, the sound test, is likely to reach him before Review stop 1 |
| The manager | The assistant that planned this project and watches the build for Brandon: the Desert/Swamp VR manager (`manager`; `AGENTS.md`, The manager) |
| The cap | The ElevenLabs credit ceiling, `elevenlabs.cap`. The cap in force is the first cap, for the sound test (`elevenlabs.capWords`). The full cap is `elevenlabs.capAfterSoundTest`. The cap is raised to it only by the manager's addendum, after Brandon has heard the sound test and approved it (`elevenlabs.soundTest.approvedWords`). The credits kept for his notes (`elevenlabs.heldForNotes`) are the manager's number, set with the cap. No call to ElevenLabs of any kind is made, not even a test, while the cap or the credits kept for his notes holds no number. Once a build has started, six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending) |
| The sound test | Row 1 of `elevenlabs.order` (`elevenlabs.soundTest`), and the first thing bought: the price test, the model test, the bracket test, one take of file 1 of every cue of the test list, and then one remake of each take of the test list that failed a check. It is bought inside the first cap less the credits kept for his notes. It goes to Brandon as Review stop 2, and rows 2 to 5 wait for his approval of it (`kit/12-SOUND.md`, 5. Spending) |
| The price test | The first paid call: the shortest sound of the model test, on `elevenlabs.soundModel` (`elevenlabs.priceTest`). If the price charged differs from the stated price by a credit or more, buying stops and the manager gets the numbers at once |
| The model test | The same three sounds on each of the two sound models (`elevenlabs.modelTest`). It is part of the sound test. What is bought after it is made on the model in use, `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). Its clips go to Brandon at Review stop 2, marked A and B, with no model name. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. He may overrule by ear; then the manager's addendum sets the model (`kit/12-SOUND.md`, 5. Spending) |
| The bracket test | The same three sounds as the model test, each asked once of the speech model `eleven_v4`, with a text that holds bracket tags and no word to be spoken (`elevenlabs.bracketTest`). It is part of the sound test. It is the only use of a speech model in the build: its clips are heard in the sound test and nowhere else (`kit/12-SOUND.md`, 1. What Brandon said) |
| The test list | The cues of the sound test, `elevenlabs.soundTest.cues`: one file of each cue named, chosen by the manager (Dec 2, 2026) so that every group and every kind of sound is heard. No cue leaves the sound list because of the test |
| The private sound repo | Where the generated sound files are kept: a private repo, `elevenlabs.sourceRepo`, that the lead creates in Phase 0 and clones at `audio/private/`, which this repo ignores. No generated sound is committed to this repo as a file of its own, and none is published at an address by itself. No paid call is made until it exists and a test push to it has succeeded (`kit/12-SOUND.md`, 10. Where the sound files live) |
| Wake-up | The one repeating wake-up the lead sets in Phase 0, so that work and statuses go on (`AGENTS.md`, Waits) |
| `clear`, `parked`, `Accepted by Brandon` | The words that stand beside a unit's number while no comparison pictures exist. Only the last one finishes a unit (`kit/07-QUALITY-BAR.md`, The critics) |
| The Quest stage | The later version that runs smoothly on Quest headsets. It has its own plan, which arrives under `kit/addenda/` after this version is finished and approved. Nothing of it is built here except `QUEST.md`, the hand-over notes |
