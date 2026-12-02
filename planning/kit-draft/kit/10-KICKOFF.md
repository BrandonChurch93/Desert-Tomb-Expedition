# 10 · Kickoff

For Brandon and the manager. The Builder does not act on this file.

This kit is a draft, and it is on hold. Nothing starts from it until you lift your hold on the final plan in words that name it. What you have picked yourself so far is the look: Round 2, picture 1B (Dec 1, 2026, 4:34 PM MT: "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." Read as: your favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because you could not tell them apart). When the hold is lifted and the open lines below are filled, the build makes the showcase version of Desert Tomb Expedition: the whole adventure at full quality, walkable at a live address, and the film of three minutes or less made from it. The manager has proposed three review stops where you are shown the work. None of them pauses the build.

## Before you start

1. GitHub is connected in the build chat. If the ElevenLabs cap is above 0, the saved credential named "ElevenLabs" is on the account (STATED in the VR Poker kit, Dec 1, 2026).
2. Attach: nothing. Everything the build needs is in the repo. Your music file can come later, in the build chat or in the manager's chat.
3. The kit no longer says draft, and it does not sit under `planning/kit-draft/`. A kit that says draft, or that sits there, is never started. Two places say it: the first lines of this file, and the "Build:" line under Status in `kit/PROGRESS.md`. The manager rewrites both when the kit is made final.
4. Four open lines hold your own words and their date: the quality hours (the number alone in `quality.hours`, your words with their date in `quality.pickedOn`), the final resolution (`film.finalResolution`; your answer may be "Ask before final render"), your answer on the review stops (`review.words`), and your last look at the scene and thing pictures (`keysPendingWords`). Before a build has started the manager fills them by an edit to the config.
5. The fifth open line, the ElevenLabs cap, is the one that may stay empty. Filled, the number alone goes in `elevenlabs.cap` and your words with their date in `elevenlabs.capWords`. Empty means no paid call, not even a test: the build goes on and its events stay silent until you set a cap. If you start with no number, the manager writes this in place of the open line of the opener when the kit is made final: "ElevenLabs budget: none yet. No paid sound call, not even a test, until Brandon gives a number." `elevenlabs.cap` in the config then stays open. A cap you give after the build has started reaches the build only by the manager's addendum, which quotes your words with their date and sets the credits kept for your notes with it (`elevenlabs.heldForNotes`). Typed in the build chat, your number is logged and passed to the manager, and it starts no buying (`kit/12-SOUND.md`, 5. Spending).
6. A search of `AGENTS.md`, `kit/` and `config/` for the slot marker lists what is not filled yet. The kit is final when it finds nothing, or finds only the ElevenLabs cap.
7. The repo's `main` on GitHub carries this kit at its root: `AGENTS.md`, `kit/`, `config/showcase.json`, `world/` and `sound/`. `references/approved/` holds your look pick and `MANIFEST.sha256`.
8. The build chat is titled "Desert Tomb Expedition (Building)".

## Start the build

You paste this into the chat "Desert Tomb Expedition (Building)" (the `BUILD MODE` opener from `kit/shared/openers.md`). It is yours to paste. A message from the manager never starts a build.

```
BUILD MODE
Project: Desert Tomb Expedition
Mode: Multi-agent
Repo: https://github.com/BrandonChurch93/Desert-Tomb-Expedition (branch main)
Kit path: AGENTS.md and kit/
Final resolution: <FILL (Brandon's words, with date): Ask before final render, 4K only, 1080p only, or Both. The manager recommended one 4K film on Dec 1, 2026.>
Render host: Asked together with the final resolution before the final render, with the measured numbers. Cloud until then
Music file: None yet. Brandon hand-picks royalty-free music. The cut is made on a marked grid until his file arrives, and the final render waits for it
ElevenLabs budget: <FILL (Brandon's words, with date): the credit cap for this project. The manager proposed 15,000 on Dec 1, 2026.>
Quality clock: <FILL (Brandon's words, with date): 12, 24 or 36 hours. The manager recommended 36 on Dec 1, 2026.>
Review stops: <FILL (Brandon's words, with date): his answer on the review stops. The manager proposed the three in review.stops on Dec 1, 2026.>
Notes: This chat builds the showcase version only: the world at full quality and the film made from it. The repo is the plan. Read AGENTS.md, then kit/00-README.md, then the kit in its order, and work from start to finish. The prompt text for the With Prompt cut is asked at the rough cut. A message that starts with MANAGER: is from the manager, the Desert/Swamp VR manager, https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (AGENTS.md, The manager).
```

Where each line comes from:

| Line | From |
| --- | --- |
| Project | The chat's title, "Desert Tomb Expedition (Building)" |
| Final resolution | Open, and yours. `film.finalResolution` |
| Render host | Not asked now. The build asks it with the resolution before the final render, once it has measured how long a frame takes (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery) |
| Music file | Your words, Dec 1, 2026, 3:23 PM MT: "we won't use 11 laps for any musical audio that will be handpicked by me royalty free". No file yet (`music.file`) |
| ElevenLabs budget | Open, and yours. The one line that may stay empty at the start. In the config the number alone goes in `elevenlabs.cap` and your words with their date in `elevenlabs.capWords`. Your words, Dec 1, 2026, 3:23 PM MT: "we can spend tokens on 11 lab on both of these will need to set a budget". Until the cap holds a number the build makes no call, not even a test [HOUSE-RULES.md rule 17] |
| Quality clock | Open, and yours. In the config the number alone goes in `quality.hours` and your words with their date in `quality.pickedOn` |
| Review stops | Open, and yours. `review.words`. The three the manager proposed are in `review.stops` and under "The three review stops" below |

## What you will see, in order

1. Phase 0: a first status with your look pick attached, a still of the heavy test scene, and what the build measured about its own workspace.
2. Phase 1: the rough cut, made from the pictures on the cut list, and one question: the exact prompt text typed at the start of the With Prompt cut.
3. Phase 2: the live address, with the whole walk on plain grey stand-in shapes; a preview of that walk; and the first motion test clip.
4. From Phase 2, once the cap holds a number: the model test, which is the same three sounds on each sound model, marked A and B, with no model name, in the first status after it is kept. You pick the model, and your pick comes before the first pass of the sound list.
5. Review stop 1 (Phase 3): the gallery of kings, which is the look-sample unit, as two stills, one beside your look pick (`gallery.look` beside `LOOK`) and one beside its scene picture (`gallery.test` beside `S08`); a clip of it in motion; and the human-motion test clip, which shows walking, looking and picking something up.
6. Phase 4, as each lands: every other unit beside its picture. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so.
7. Review stop 2 (Phase 5): the whole first pass of the sound list on the model you picked, one sampler for each group, with the credits spent of the cap, and the model test beside them again. By then the first pass and its remakes are bought. What waits for your answer is the credits kept for your notes (`elevenlabs.heldForNotes`).
8. Review stop 3 (Phase 6): the preview of the whole film, the live address, and one still of every unit beside its picture, each with its number. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so. The stop is made from the frozen build: the commit the preview was cut from. Approving it accepts every unit shown.
9. Phase 7: the question for the final resolution and the render host, with the measured numbers. Then the two final cuts, the film's public review page, the portfolio files and the live address.
10. `BUILD COMPLETE`, with every delivered file listed.

Between these: a status at least every 30 minutes while the build is working (`work.statusMaxGapMinutes`), each with screenshots and, once there is one, the live address.

## Steering while it runs

- Write in the build chat or in the manager's chat, in plain words. The build applies it and carries on.
- For anything that changes the world itself, the manager writes an addendum to the kit and tells the build.
- When you say the work looks good, the picture is final (`kit/shared/HOUSE-RULES.md`, rule 3c).
- A message that approves a stop, or changes the cap, the look, the story, a room or a creature, must carry your own words. When the manager passes it on, they are in quotes with their date. Once a build has started, a change to the cap or to the sound model reaches the build only by the manager's addendum (`kit/addenda/`).

## The three review stops

These are the manager's proposal (Dec 1, 2026). They hold once your answer is in `review.words`. None of them pauses the build. Each holds back one thing until you answer; everything else carries on. The manager cannot release any of them. Only your words do.

| Stop | What to check | What waits for your answer |
| --- | --- | --- |
| 1 | Does the gallery of kings look like its picture and like your look pick: the gold, the painted stone, the fire light, the hanging dust. Does the motion clip look like a person is doing it. Your words, Dec 1, 2026, 6:26 PM MT: "It needs to feel fluent smooth with style." The clip is made again until you say it feels human. How many rounds that takes is UNKNOWN. Also here: the walker's own hands, which no picture settles | Recording the full film |
| 2 | Whether the sounds of the whole first pass of the list, made on the model you picked, are real enough: your words, Dec 1, 2026, 3:23 PM MT: "This is like film type sound effects think Indiana Jones and so on". You hear single sounds here, one sampler for each group, each sound on its own. What the credits kept for your notes should go to (`elevenlabs.heldForNotes`). By then the first pass and its remakes are bought | Every further paid ElevenLabs call |
| 3 | The whole film as a preview, and the world at its live address. With them comes a still of every unit beside its picture, with its number. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so. How loud things sit against each other: the preview is the first mix you hear. Approving this stop accepts every unit shown and ends the quality work: hours still left on the quality clock go unused [HOUSE-RULES.md rule 3c] | The final render and the words `BUILD COMPLETE` |

One pick comes before stop 2 and is no part of it: the sound model. You pick it after you hear the model test, which reaches you in the first status after it is kept. Only the model test is bought before your pick; every later sound waits for it; no other work waits. Your pick reaches the build by the manager's addendum, which quotes your words with their date; the first pass is bought once the config carries your pick (`elevenlabs.soundModelWords` no longer begins "Not picked yet.") (`kit/12-SOUND.md`, 5. Spending).

Stop 1 is sent only once no stand-in shape is left in the look-sample unit. If a quarter of the quality hours (`quality.hours`) pass first, the manager is told that the stop is waiting on the sample, and the stop comes as soon as no stand-in is left (`kit/08-BUILD-ORDER.md`, The three review stops).

Stop 3 is made from the frozen build. The freeze does not bind you: a note of yours that changes a camera, the timing, the cut or the sound is worked as a review round, and a new preview and new stills come to you (`kit/08-BUILD-ORDER.md`, Phase 6 · The whole piece and the film preview).

Answer in plain words, in either chat. Notes are worked and the stop is shown again after each round of notes, with what changed. If you would rather paste a prompt into the build chat, these work.

For changes, as often as you like:

```
BUILD MODE
Project: Desert Tomb Expedition
Review notes, stop <1, 2 or 3>.
Pull https://github.com/BrandonChurch93/Desert-Tomb-Expedition and continue from kit/PROGRESS.md.
What to change: <your notes>
```

When it is right:

```
BUILD MODE
Project: Desert Tomb Expedition
Review stop <1, 2 or 3> approved.
Pull https://github.com/BrandonChurch93/Desert-Tomb-Expedition and continue from kit/PROGRESS.md.
Anything to change: <your notes, or Nothing>
```

## The limits you have

| What | Value | Config key |
| --- | --- | --- |
| Quality hours | Open: the "Quality clock" line of the opener above | `quality.hours` |
| Quality aim and minimum | 9 and 7 [HOUSE-RULES.md rule 3] | `quality.aim`, `quality.minimum` |
| ElevenLabs credits | Open: the "ElevenLabs budget" line of the opener above. A ceiling and not a target | `elevenlabs.cap` |
| Length of the film | At most 180 seconds, with the prompt opening. Your words, Dec 1, 2026, 2:58 PM MT: "the whole thing should be put together in a three minute or less showcase video" | `film.maxSeconds` |
| Music | None is generated. Your words, Dec 1, 2026, 3:23 PM MT: "we won't use 11 laps for any musical audio that will be handpicked by me royalty free" | `music.generated`, `elevenlabs.musicGenerated` |

The build work has no hour cap [HOUSE-RULES.md rule 3].

You also said the walk itself should run longer than the film (Dec 1, 2026, 2:58 PM MT): "we would want a few more minutes of gameplay than that. I'd say maybe at least 10 or 15". Three things are kept apart here.

- The outline's estimate of an unhurried first walk: about 22 minutes (`walk.routeMinutesEstimate`). STATED, not a measurement.
- The route as `world/layout.json` has it, walked without stopping to look: 8:34 walked, or 7:39 with the escape run (`walk.measured`). MEASURED from the layout's path at `walk.walkSpeedMps`, with the layout maker's planned stops, which are choices and not measurements. This is the shortest a full pass can be, not how long a visit is.
- The floor your words set: 10 minutes (`walk.minPlayMinutes`). The performer's whole unhurried play of the route, with every stop and the treasury, runs at least that long (the manager's call, Dec 1, 2026). It is measured in Phase 2 and again in Phase 6. If it runs short, nothing is shortened and nothing is padded: the manager is told and rules. The build does not wait for that: a short play holds no gate (the manager's call, Dec 2, 2026).

The film is cut from that play (`film.maxSeconds`). Nothing in the world is shortened to fit the film.

By the planner's count at the stated price (`elevenlabs.statedPrices`), a first pass of the sound list comes to 9,560 credits for 171 cues (364 files). Remakes and second takes come on top of that. The count includes the two message sounds, `U01` and `U02`, which are not bought while the messages are floating words (`messages.look`). STATED, not measured: no call has been made. If the real prices turn out higher, the build stops paying before the cap and the manager brings you the number.

## If you get a QUALITY CHECK

Reply `Keep working on quality` with hours (no number adds 12 [HOUSE-RULES.md rule 3]), or `Good, move on`. See `kit/shared/quality-bar.md`, rules 18 to 27.

One thing is different on this project. The comparison pictures that the score scale needs do not exist yet in `studio-workflow`, so until they do, no unit can be given more than 6. A unit with no stand-in left in it and no severe fault open reads "6, clear". That is a stand-in for a score and not a pass. A unit passes on your word: when you say it looks good, at one of the three stops or at any time. Approving Review stop 3 accepts every unit it shows. If the quality hours run out before that, you get a QUALITY CHECK (`kit/07-QUALITY-BAR.md`, The critics).

## If a task ends early

After `BUILD COMPLETE`, send nothing. Otherwise the manager, who looks at the build chat at least every 30 minutes (`manager.checkMinutes`), tells the chat to carry on from `kit/PROGRESS.md`. You can do the same yourself with this:

```
BUILD MODE
Project: Desert Tomb Expedition
Pull https://github.com/BrandonChurch93/Desert-Tomb-Expedition and continue from kit/PROGRESS.md. Read AGENTS.md and kit/addenda/ first. Same rules.
```

One case is different. If the chat shows this notice, the build stops and only a message from you starts it again. The manager's message does not stand in for yours:

```
[SYSTEM: The model provider's safety classifier blocked a turn, and the blocked part of it has been removed from this conversation. Wait for the user's next message before resuming.]
```

Any message from you will do, the prompt above included. The build then leaves out the step that was under way, tells the manager, and goes on with other work (`AGENTS.md`, Blocked turns).

## To ask for a status at any time

The manager sends this. Typed by you, it works without the first word.

```
MANAGER: Post a status now as kit/shared/status.md says, with the newest screenshots and preview attached. Do not stop working.
```

## After BUILD COMPLETE

- The two final cuts are rendered before `BUILD COMPLETE`, in Phase 7, at the resolution and on the machine you name then. If you name your MacBook Pro, the build gives you the steps and the prompt to paste at that point, with the disk space and the hours it measured; the steps are also in `README.md` [HOUSE-RULES.md rule 9].
- Portfolio package: it goes to the portfolio chat, with the manager and Partner both copied. See `kit/shared/HOUSE-RULES.md`, Portfolio Live link. This project is an interactive 3D piece that also has a film. The Live link goes to the world's live address and its button reads "Try it out". The film's button reads "How it's made" and goes to the film's public review page.
- Hosting on your own account: connect this repo to a Vercel project and it deploys as it stands (`host.after`). Until then the live address is the one published from the build chat.
- The repo stays public until `BUILD COMPLETE` says the build's machines no longer need it (`kit/shared/HOUSE-RULES.md`, Repos).
- The version that runs smoothly on Quest headsets is the next stage. Your words, Dec 1, 2026, 3:09 PM MT: "the goal is to build the film and the other deliverables for the portfolio first and then once that has been approved, we will go ahead and start with the secondary version that will launch on quest headsets live in the browse". Its plan arrives as addenda under `kit/addenda/` after this version is finished and approved. `QUEST.md` is what this build hands over to it. How this world runs on a real Quest is UNKNOWN until then.

## If you want more polish after it completes

```
BUILD MODE
Project: Desert Tomb Expedition
Extension.
Pull https://github.com/BrandonChurch93/Desert-Tomb-Expedition. Run one extension as kit/shared/closing-blocks.md says.
What to change: <your notes>
```

## Things only you decide

- The look. Your pick is the key `LOOK`. Every scene and thing picture the manager accepted stays pending until your last look (`keysPendingWords`).
- The story, a room, a creature: anything that changes what the walker sees, hears or does. The manager brings these to you; the build does not wait on them.
- The four open lines of the opener: the quality hours, the final resolution, the ElevenLabs cap and the review stops.
- Any spend and any sign-up. The build never signs up for anything and never spends outside the ElevenLabs cap. Two things would need both, and the manager asks you once for each: scenery made from the pictures as splats (World Labs), and a paid picture-to-model service for the hero things (`method.scenery`, `method.heroMeshes`). If such a service limits where what it makes may be shown or used, the manager puts that limit to you in the licence's own words, and it is yours to decide. Without them the build's own methods stand.
- The exact prompt text typed at the start of the With Prompt cut. Asked at the rough cut, in Phase 1. It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it.
- Your music file. The final render waits for it.
- The final resolution and the render host, asked together before the final render.
- At stop 1: whether the film looks played by a person, whether the gallery of kings is right, and the walker's hands. The planner's call (Dec 1, 2026) until you say otherwise: plain bare hands, no gloves.
- The walker's own breath and effort. The manager's call (Dec 2, 2026) until you say otherwise: none is made (`kit/12-SOUND.md`, 2. The direction).
- Music in the live world. The manager's call (Dec 2, 2026) until you say otherwise: the live world plays no music. Your music is heard in the film (`kit/12-SOUND.md`, 7. Music).
- The sound model, after you hear the model test. `elevenlabs.soundModel` is a proposal until your pick, which the manager puts in the config by addendum: the model's name in `elevenlabs.soundModel` and your words with their date in `elevenlabs.soundModelWords`.
- At stop 2: whether the sounds are right, what the credits kept for your notes are for (`elevenlabs.heldForNotes`), and any new cap.
- At stop 3: whether the whole piece is right.
- The look of the pick-up messages. The manager's pick from the design study (Dec 1, 2026), which has been shown to you, is floating words: plain letters in warm white with a soft dark shadow, and no panel (`messages.look`). Your words on the picture of it, Dec 1, 2026, 11:51 PM MT: "These look great!" The build uses it. It is yours to change at any time.
- How long the walk must run at least. The floor of 10 minutes is the manager's call (Dec 1, 2026), read from your 2:58 PM words (`walk.minPlayMinutes`). It is yours to change.
- Publishing. The build makes the live address and the film's public review page open to anyone, as the house rules say. Posting the film anywhere else, and putting the project on the portfolio, are yours.
- Moving the chat to (Finished).
