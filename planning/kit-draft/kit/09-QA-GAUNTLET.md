# 09 · QA gauntlet

Project: Desert Tomb Expedition

Run the acceptance list on the frozen build (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery). Log pass, fail or not applicable with a command result, file, image or tested address under "QA results" in `kit/PROGRESS.md`.

Brandon stated no cap on full QA passes. The planner's number is `work.gauntletPasses` full passes at most: after them, what still fails is listed with what was tried, and only what a fix touched is checked again.

After fixes, recheck what changed. Report remaining failures and what was tried; a failed required check stays open and blocks a finished claim. If progress stops, surface the blocker rather than running the same checks again. For readiness and below-minimum decisions, see `kit/07-QUALITY-BAR.md` and `kit/shared/HOUSE-RULES.md`, Seeing the work. See `kit/shared/closing-blocks.md` for handoff.

Where the world is tested, and what each can prove:

| Where | How | What it proves |
| --- | --- | --- |
| A desktop browser in the workspace | The live address, opened signed out, with mouse and keys | The page, the whole walk from start to end, the sound events, the loading |
| The headset emulator of the toolkit | Entered from the same page, with scripted controllers and hands | That a headset session starts, the walker is placed at the start, and the same actions work through headset input. It is reported as the emulator, never as a headset |
| `capture` | Takes, the performer, lists of inputs | The route, the pictures, the film, repeatability |
| A real headset | Nobody in the build has one | Nothing. Frame rate, comfort and real tracked hands are UNKNOWN and are reported so. `probe` mode stays in the build for the Quest stage. Nobody is asked to run it. The rest is the Quest stage's work |

A check that needs ears is recorded as `UNKNOWN until Brandon has listened`, never as a pass.

## The product

Verify startup, main tasks, input, layout and accessibility on the intended devices. Test state, reloads, links and fallback behavior where promised. Keep evidence from real use.

Each row is run at the live address unless it says otherwise. No row waits on wall time: the test steps the fixed clock, gives its inputs by tick number, and runs at the rough tier unless its evidence is a picture (`kit/05-ARCHITECTURE.md`, Tests). Evidence is a kept still, a clip, a test report or the text of the state.

| # | Path | Expected | Evidence |
| --- | --- | --- | --- |
| 1 | Open the live address signed out, in a fresh browser, at a desktop | The first view of `kit/02-SUBJECT.md`, The page; nothing that reads as a game's menu; the first load inside `budgets.site.firstLoadMb`; what is published is the frozen commit the film was recorded from | Still; measured bytes; the commit in the publish record |
| 2 | Enter with mouse and keys | The walker stands at the start, at the dig camp. One message floats beside each thing to carry, as floating words with no panel (`messages.look`): "Take the torch.", "Take the pry bar." and "Take the sun disc." at the open crate. Each goes when its thing is picked up. None makes a sound | Clip; the state before and after |
| 3 | Go on without each tool in turn | The sun disc will not turn in the door seal while the torch, the pry bar or the sun disc is neither in a hand nor in the place where it rides (`hands.items`, `ridesAt`). The torch standing in the iron holder at the door seal is with the walker. A message names the missing thing and where it was left. A tool picked up and let go on the way shows its dropped words there instead, and so does the brush | One take a tool; stills of the messages |
| 4 | The whole route by mouse and keys, start to end | Every area of `kit/02-SUBJECT.md`, The route, in order, each step of "what the walker does" done by hand. It ends at the canyon mouth, the last point of the escape's path in `world/layout.json`, outside the fallen tomb front, looking out over the open sand to the camp lamp, with the gold burial mask in hand (SP12); the walk does not go on to the camp | Clip of the whole walk; the state at the end |
| 5 | The whole route by `npm run walk` | The same end, from the kept list of inputs, twice with the same end state; and again with the list that skips the treasury (`treasury`) | The walk reports |
| 6 | Every mechanism of `kit/02-SUBJECT.md`, Mechanisms | Each is worked once by a list of inputs and once by mouse and keys, and does what its row says | Test report: row, how it was done, the state after |
| 7 | Every way of being caught | A dart on the ramp, back to the top of the ramp; a blade on the bridge and a fall from it, back to the near ledge; the spiked ceiling in the key room, back to the key room door on the far ledge side, with the room as the walker first found it and the key back on the pedestal; the scorpion's strike, back to the gallery door from the key room, with the scorpion whole again in the dark end bay; the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`); the bridge breaking away under a walker who stops or turns back on it in the escape, back to the doorway on the far ledge with the bridge whole again. The sand gets the walker when it closes over his eyes. In each room of the escape three scripted walkers are run. One stops: he is caught and set back to that room's point. One turns back: he is caught and set back to that room's point. One keeps moving toward the way out at a quarter of `walk.walkSpeedMps`: he is never caught and never shut in. After a set-back the room of his set-back point is as it stood when the walker came into it on the way out; the walker's point is that of the room furthest toward the way out that he has come into (`kit/02-SUBJECT.md`, How danger works). For each doorway between two rooms of the escape one list turns back past the point just passed and stops: the walker is set back to that point (`kit/07-QUALITY-BAR.md`, Machine checks). In the escape no blade strikes, nothing that falls lands on the walker, and the tomb front never shuts him in. Each time: the picture flashes for `danger.flashSeconds`; the walker stands at the start of that one obstacle (in the escape, at the point of the room furthest toward the way out that he has come into, wherever he is caught); nothing done before it is undone, but for the key room, as above; no tool is gone. No health bar, no score, no game over | One clip each; the state after |
| 8 | The creatures | The scorpion comes out of the dark end bay at the far end of the gallery, when the torch on right pillar 7 is lit or the walker passes that pillar, whichever comes first, to within striking reach of the place the walker fights from (the path point `world/layout.json` gives for the fight) and not onto it, lifts its tail before each strike, backs away from fire, and falls after the hits in `creatures`. The small scorpions and scarabs scatter from the light and never touch the walker. Each does what `creatures` says and never what `creatures` says it never does | Clips; test report |
| 9 | A dropped tool | After `messages.dropSeconds` on the ground a message floats above it and stays until it is picked up. More than `messages.dropFarM` away, the same words show once at reading distance, towards the thing, then fade. A thing that cannot be reached shows no dropped words | Stills; test report |
| 10 | A tool where it cannot be reached | Each tool, and each thing of `messages.neededLater`, is dropped or thrown into every such place it can be carried to. The known places are those of `messages.unreachable`: down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape. The doors of the tests are a dropped slab of the key room and the fallen tomb front. In the escape a thing that has gone under the rising sand counts as out of reach whatever the depth: nobody is asked to stop and feel for it. In this project the brush is in `messages.neededLater` too: it is on the walker's belt from the start, so it has no start message, and it is dropped and thrown like the rest. The door seal cannot be brushed clear without it (SP10). After `messages.returnSeconds` it is back at its `returnsTo` (the torch in the walker's hand, lit if it was lit, and the mask in the walker's hand, each by one rule: the hand that held it, or the other if that one is full; the pry bar in the loop on the belt; the sun disc and the key in the satchel on the left hip; the brush on the belt), with no message. A thing that comes back to a hand takes the hand that held it, or the other if that one is full; if both are full, the hand that held it gives way: what it holds goes to its own `returnsTo`, or is let fall if it has none; if that hand holds the torch or the mask, the other hand gives way instead. It stays in the hand, with no grip asked of the walker, until that hand next closes and opens. After any set-back in the escape the mask is in the walker's hand. The route can still be finished. The sun disc left in the slab of the door seal (SP15) and the pry bar while it is jammed in the gears (SP16) are not lost tools: the bar comes free once both slabs of the key room have lifted and locked open, and is taken back | Test report |
| 11 | Things the walker does not need | The map, the jars, the coins and the gold scorpion jewel can be picked up, dropped and left; none gets a message; none is needed to finish | Test report |
| 12 | The state before the walker acts | At first entry every place is in the state before the action: the torch, the pry bar and the sun disc are in the open crate and the torch is unlit, the door seal is under sand, the slab is up, every fire inside the tomb is unlit, the chest in the treasury is shut and its wall is under dust, the key is on its pedestal, the lid is on the sarcophagus, the mask is on the body | The state at each first entry; stills |
| 13 | Every room inside the tomb, entered with no fire lit | Dark but for the walker's torch and what comes through an opening the layout gives (SP17). No fire inside burns before the walker lights it (SP14), and each of the gallery's sixteen torches is lit by the walker's touch (SP18). The room reaches the state of its picture only by lighting its fires, and the fires stay lit | The `fires` view and a still at first entry and after lighting, a room |
| 14 | The whole route by the performer, in `autopilot` and in `capture` | Plays to its end with no set-back and no stuck step; the same take recorded twice is the same file | The kept takes; `npm run determinism` |
| 15 | The headset emulator | Entering from the page starts an immersive session; the walker stands at the start with the eyes at `walk.eyeHeightM`; the tools are picked up, used and put away with emulated controllers; the messages float in the world and read at `messages.readDistanceM`; the walk goes on to the first shut way and through it | Stills; the state. Every line of the record says "emulator" |
| 16 | The page permission for a headset | The live address is allowed the feature in `host.xrCheck` | The `hostcheck` record |
| 17 | A phone-width window; a browser without WebGL2 | What `kit/02-SUBJECT.md`, The page, gives for each; nothing that looks usable and is not; no error on screen | Two stills |
| 18 | The page by keyboard only | Every control reached and worked; each has an accessible name and shows focus | Test report |
| 19 | The modes | `?mode=live`, `autopilot`, `capture` and `probe` each work with the example in `README.md`; a bad value is repaired with a console note; `probe` ends in text that can be copied | Test report; a still of the `probe` text |
| 20 | Loading, with the network slowed | Nothing is seen half loaded; the walker never stands in a place whose floor is not there yet; a reload starts the walk again from the start with no error (saving progress is not in this project) | Test report |
| 21 | The view | Nothing turns or moves the walker's view but the walker's own input and the set-back. Whether any of it is comfortable in a real headset is UNKNOWN | Frame runs of each set-back |
| 22 | Words and marks | The only words in the world that are not part of a thing (a page, a carving, a painted wall) are the pick-up messages, in English, each floating in the world as `messages.look` says (plain letters with a soft shadow; no panel, box, tag, card, underline, arrow, glow or icon) and none fixed to the screen. No bar, counter, number, crosshair, button or menu over the picture | A sheet of frames from the whole walk, unmarked; the machine checks of `kit/07-QUALITY-BAR.md`, Machine checks |
| 23 | The play is long enough | The performer's whole unhurried play of the route, every stop and the treasury (`treasury`) included, runs at least `walk.minPlayMinutes`. Its length is read from the input list of the kept take (`npm run walk`) and set beside the Phase 2 reading and `walk.measured`. If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. A short play holds no gate: the other checks decide whether the phase is done, and the build goes on. The manager answers by addendum | The walk report; the two readings |

## The picture

Match captures and measures to the frozen build. Compare the judged views with their approved or pending pictures, check that no placeholders remain, and log faults, declined issues and fallbacks. For films, see `kit/shared/HOUSE-RULES.md`, Resolution and rendering, for pre-render detail checks.

- Every judged view of `kit/07-QUALITY-BAR.md`, Judged views, captured fresh from the frozen commit: each unit's test still at the film tier beside its picture and at that picture's size (a unit whose test view stands at no picture's camera, `scorpion` and `hands`, beside its look targets, marked "look targets: what this was made from" in the words that go with the pictures, never drawn on a still or on a picture), `gallery.look` beside `LOOK`, each unit's clip, every compare still, and `whole.film` at the preview tier and `formats.preview`.
- One still of every unit at its test view beside its picture, with its number, as shown at Review stop 3. A unit whose test view stands at no picture's camera (`scorpion` and `hands`) is shown as its still beside its look targets, marked "look targets: what this was made from" in the words that go with the pictures, never on a still or on a picture, and not as a camera match. Those stills were taken on the frozen commit, which the `REVIEW` block of stop 3 names. If a note of his moved the freeze, they are the stills of the last freeze.
- No stand-in: every part in `parts/PARTS.json` is `built` or `fallback`, and the `standins` view has no flagged pixel in any judged view.
- Every measure of `kit/07-QUALITY-BAR.md`, Measures, run on the frozen build and recorded beside its last value.
- Light comes from a thing: the check of `kit/07-QUALITY-BAR.md`, Machine checks, on every judged view of the frozen build. Every room inside the tomb is dark until one of its fires is lit: the same, for every unit inside.
- The framing checks of `kit/02-SUBJECT.md`.
- Each settled point (`settled`, SP1 to SP19) checked by name in the stills or in the state: for example every room inside dark at first entry but for what an opening lets in (SP5, SP17), the kings as standing gold statues on plinths (SP6), four mirrors in the hall of pillars (SP7), half-moon blades on pairs of chains (SP9), a dart hit setting the walker back to the top of the ramp (SP11), the torch lit at the camp lamp and no fire inside burning before the walker lights it (SP14), the pry bar taken back from the gears (SP16), each of the gallery's sixteen torches lit by the walker's touch (SP18).
- Each line under `differences` in `world/layout.json` checked the same way: the build follows the layout, and the picture is the target for the look only (`kit/06-ASSETS.md`, Settled differences).
- Nothing from `kit/01-BRIEF.md`, Not in this project, is in any frame.
- Every picture the build was judged against is in `keys`, or is still in `keysPending` and is named as pending in everything Brandon receives. No working picture was shown to him as approved.
- The last judged round's numbers, the fault list of every unit, every declined fault with its reason, and every fallback taken, as they stand in `kit/FAULTS.md` and `parts/PARTS.json`.
- Before the full render: fine detail checked at the delivery size (house rule 10). One still of every unit's test view and one frame from each of the nine moments, drawn at the film tier at the size in `film.finalResolution`, looked at as full-size crops. The result goes on the `BUILD COMPLETE` line "Defect check at delivery resolution".

## The film, sound and card

Verify requested cuts, files, timing, sound and card behavior against the plan. Check that the exported files play. See `kit/shared/HOUSE-RULES.md`, File names, Music and sound and Portfolio Live link.

The film:

- Two cuts exist, named exactly `Desert Tomb Expedition - With Prompt - <Res>.mp4` and `Desert Tomb Expedition - Without Prompt - <Res>.mp4` (`export`, `film.cuts`). `<Res>` is the size Brandon answered before the final render (`film.finalResolution`). If he asked for both sizes, each cut exists at each size and no two files share a name.
- Length by `ffprobe`: the With Prompt cut is at most `film.maxSeconds`; the body is at most `film.bodySeconds`; the Without Prompt cut is the same film without the prompt opening.
- Rate: `film.fps` frames a second, constant; the frame count is the length times the rate; no doubled and no dropped frame against the take's ticks.
- Both open and play through on a phone (H.264, AAC).
- The nine moments come in the order of `film.moments`. The first pick-up message is shown once, in moment 1 (the camp at sunset), and nowhere else.
- The prompt opening shows `film.promptText` letter for letter as Brandon gave it, and is absent from the Without Prompt cut.
- Every frame was recorded in `capture` at the film tier from the frozen commit, played by the performer. No frame comes from `autopilot`, from a camera path or from a stand-in. Each shot's record names its take and ticks, and a sample of frames drawn again is the same byte for byte.
- Music: Brandon's file, kept under `music.sourceDir`, by its hash in `music`; the cut sits on whole bars of its map. If no file has arrived, the final render has not been made, and that is reported as waiting on him, not as a failure of the build. No music was generated.

Sound, checked without ears:

- Each cut has a sound stream as long as its picture, to within one frame.
- The loudness is `mix.programLufs` and the true peak is at or under `mix.truePeakMaxDb`, by measurement. No run of clipped samples.
- Every sound event on the cut list starts within one frame of its cause, and no event on the list is silent in the mix.
- Over the body, the sound of the two cuts is the same.
- Every kept sound has its record with the checks of `kit/12-SOUND.md`, 6. Checks that need no ears, by the numbers in `elevenlabs.checks`, or is logged as waiting with its cost.
- `audio/LEDGER.csv` adds up: every kept file has a row, the rows sum to the total, and the total is at or under `elevenlabs.cap`. No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.heldForNotes`); if it never held both, the ledger has no paid row and every sound is logged as waiting. The model test was bought first, and its clips went to Brandon once, in the first status after they were kept, marked A and B, with no model name. The rows after it were bought on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), or on the model a manager's addendum names with Brandon's words (`elevenlabs.soundModelWords`; `kit/12-SOUND.md`, 5. Spending). No paid call was made after Review stop 2 without Brandon's answer. No file was remade for pay more than `elevenlabs.paidRetries` time.
- No pick-up message makes a sound. Cues U01 and U02 have no file and no row in the ledger while `messages.look` is floating words.
- No voice file exists.
- Listening status of every sound: as Brandon gave it, or `UNKNOWN`.

The card:

- `Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4` exists, its length is at least `film.loop.minSeconds` and at most `film.loop.maxSeconds`, and it joins: played twice in a row, a fresh reviewer cannot say where it restarts. Cut to each shape in `film.loop.crops`, it still shows what the shot is of.
- `Desert Tomb Expedition - Portfolio Screenshot - <Res>.png` exists, was drawn at the film tier from the frozen commit, and carries no words (`kit/07-QUALITY-BAR.md`, The pick).
- The public review page was made new from `review/` (`npm run review`), with the final film at the very top as a plain video. It was opened signed out in a fresh browser and the film played. A sign-in wall or a bare `auth_required` means it is not public, and the build fixes the publishing itself.
- The review page reads as part of this project: its fonts, colours and wording come from the project. The film's public review page carries no link to a live version of the film (`kit/shared/HOUSE-RULES.md`, Portfolio Live link).
- On the portfolio the Live link goes to the world's live address and its button reads "Try it out"; "How it's made" goes to the review page. Both addresses are in `BUILD COMPLETE`.
- The portfolio package went to the portfolio chat with the manager and Partner both copied (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery; `kit/shared/HOUSE-RULES.md`, Portfolio Live link).

## Hosting and the machine

Build from a clean clone and run the planned checks. If hosted, open the deployed product and applicable review page as a visitor. See `kit/shared/HOUSE-RULES.md`, Repos and Portfolio Live link.

- A clean clone, `npm ci`, `npm run build`: the whole site in `dist/` with only the repo's packages; no Blender, no Python, no outside call.
- `npm run hostcheck`: inside `budgets.site`; no shipped file over `repo.hostedFileMaxMb` MB; nothing the ignore file lists is in `dist/`.
- The deploy check of `kit/shared/HOUSE-RULES.md`, Repos: built with the ignore file applied, its folder rules starting with a slash. Vercel's status is read if a project is connected by then; if none is, that is recorded and is not a failure.
- The live address opened signed out in a fresh browser, and the whole route walked there (The product, row 4). The public review page opened the same way.
- `npm test`, `npm run world`, `npm run walk`, `npm run determinism` and `npm run gate -- --phase 7` green on the frozen commit.
- The same take made on two machines: the hash, and the PSNR against `work.sharePsnrDb`, recorded beside the Phase 0 values.
- The MacBook Pro render steps in `README.md` were run as written for a short range with `npm run render:local`; the space the full render needs is measured and fits the laptop (house rule 9); the steps end with the render files deleted.
- Frame time per tier in the workspace browser, recorded. Whether a real headset holds a frame rate: UNKNOWN. Nothing measured in the emulator is reported as a headset number.
- If `method.scenery` or `method.heroMeshes` was switched on by addendum: the addendum names the paid call that made each file; it names the service and quotes its terms; where the terms limit where what it makes may be shown or used, it quotes Brandon's own decision on that limit (`kit/03-METHOD.md`, Scenery from the pictures and Hero things); every splat room has its own collision mesh; the main script is split so that no part is over `repo.hostedFileMaxMb` MB.

## The repo

Verify the README, asset records, approved references, required files and the decision log. Check that no secrets are tracked and the intended revision is pushed.

- `README.md`: the name Desert Tomb Expedition; the live address and the review page address; how to run, capture and build; the modes with one example each; the MacBook Pro render steps; the credits; what is MEASURED and what is UNKNOWN on a real headset.
- `QUEST.md`: every measured number of this build (frame time per tier, triangles, draw calls, texture memory, loading time, the size of the site), each labelled with where it was measured; and for each method of `kit/03-METHOD.md` what would have to change for the headset, from its "On the headset later" line and from what was built.
- `ASSETS.md`: a row for every outside file with its source and licence, every kept generated sound, the music, and every tool's terms. `CREDITS.md` complete, and the same credits in `README.md`.
- `references/approved/` equal to its manifest. Nothing under `references/` rewritten since the first commit of this build.
- `kit/PROGRESS.md`: every section filled or `none`; every decision of the Builder and every call of the manager logged; "For Brandon to decide" and the open items current.
- `parts/PARTS.json`: every part `built` or `fallback`.
- `world/` and `sound/` differ from the planner's commit only by addenda in `kit/addenda/`.
- The five slots a start needs are filled: `hold.liftedWords` holds Brandon's word lifting the hold on the final plan, with its date; `quality.hours` holds a number and `quality.pickedOn` holds Brandon's words with their date; `film.finalResolution`, `review.words` and `keysPendingWords` each hold his words with their date (`kit/10-KICKOFF.md`, Before you start). `elevenlabs.cap` holds a number, `elevenlabs.capWords` his words with their date and `elevenlabs.heldForNotes` a number, or the cap is still not a number, and then `audio/LEDGER.csv` has no paid row. No other slot is open in `AGENTS.md`, `kit/` or `config/`.
- No key, token or password in any tracked file or in the history of this build: search for key-shaped strings (`sk_` followed by letters and digits) and for long random strings.
- No tracked file over `repo.maxFileMb` MB; no hosted file over `repo.hostedFileMaxMb` MB; the large films are in `deliver/` and ignored by git. Nothing from the private Metal Cabin repo is in the tree.
- The repo is public, and the final commit is on `repo.branch` on the remote. `BUILD COMPLETE` says, under Open items, whether the build's machines still need the repo to be public (`kit/shared/HOUSE-RULES.md`, Repos; `kit/08-BUILD-ORDER.md`, BUILD COMPLETE).
