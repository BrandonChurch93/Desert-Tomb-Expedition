# 10 · Kickoff

For Brandon and the manager. The Builder does not act on this file.

This kit is a draft, and it is on hold. Nothing starts from it until you lift your hold on the final plan in words that name it. What you have picked yourself so far is the look: Round 2, picture 1B (Dec 1, 2026, 4:34 PM MT: "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." Read as: your favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because you could not tell them apart). When the hold is lifted and the open lines below are filled, the build makes the showcase version of Desert Tomb Expedition: the whole adventure at full quality, walkable at a live address, and the film of three minutes or less made from it. The manager has proposed three review stops where you are shown the work. None of them pauses the build.

## Before you start

1. GitHub is connected in the build chat. If the ElevenLabs cap is above 0, the saved credential named "ElevenLabs" is on the account (STATED in the VR Poker kit, Dec 1, 2026).
2. Attach: nothing. Everything the build needs is in the repo. Your music file can come later, in the build chat or in the manager's chat.
3. The kit no longer says draft, and it does not sit under `planning/kit-draft/`. A kit that says draft, or that sits there, is never started. Two places say it: the first lines of this file, and the "Build:" line under Status in `kit/PROGRESS.md`. The manager rewrites both when the kit is made final.
4. Five open lines hold your own words and their date: your word lifting the hold on the final plan (`hold.liftedWords`), the quality hours (the number alone in `quality.hours`, your words with their date in `quality.pickedOn`), the final resolution (`film.finalResolution`; your answer may be "Ask before final render"), your answer on the review stops (`review.words`), and your last look at the scene and thing pictures (`keysPendingWords`). Before a build has started the manager fills them by an edit to the config. The hold's line is in the config alone: the opener below has no line for it. You held the final plan on Dec 1, 2026. 3:29 PM MT: "Hold off on writing the finalize plan". 7:06 PM MT: "let's just hold off on the final plan so all questions have been answered". Only your own words lift it, in words that name it. A yes to the pictures, to the numbers or to the review stops is not that word (`hold.note`).
5. The sixth open line, the ElevenLabs cap, is the one that may stay empty. Filled, the number alone goes in `elevenlabs.cap` and your words with their date in `elevenlabs.capWords`. Empty means no call to ElevenLabs of any kind, not even a test: the build goes on and its events stay silent until you set a cap. If you start with no number, the manager writes this in place of the open line of the opener when the kit is made final: "ElevenLabs budget: none yet. No call to ElevenLabs of any kind, not even a test, until Brandon gives a number." `elevenlabs.cap` in the config then stays open. A cap you give after the build has started reaches the build only by the manager's addendum, which quotes your words with their date and sets the credits kept for your notes with it (`elevenlabs.heldForNotes`). Those credits are the manager's number, set in proportion to your cap, and not a question to you. No call to ElevenLabs of any kind is made until the cap and the credits kept for your notes are each a number. Typed in the build chat, your number is logged and passed to the manager, and it starts no buying (`kit/12-SOUND.md`, 5. Spending).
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
Render host: Asked before the final render, after the final resolution, with the measured numbers. Cloud until then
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
| Render host | Not asked now. The build asks it before the final render, in a status after the one on the final resolution, once it has measured how long a frame takes. One question a message (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery) |
| Music file | Your words, Dec 1, 2026, 3:23 PM MT: "we won't use 11 laps for any musical audio that will be handpicked by me royalty free". No file yet (`music.file`) |
| ElevenLabs budget | Open, and yours. The one line that may stay empty at the start. In the config the number alone goes in `elevenlabs.cap` and your words with their date in `elevenlabs.capWords`. Your words, Dec 1, 2026, 3:23 PM MT: "we can spend tokens on 11 lab on both of these will need to set a budget". Until the cap holds a number the build makes no call, not even a test [HOUSE-RULES.md rule 17] |
| Quality clock | Open, and yours. In the config the number alone goes in `quality.hours` and your words with their date in `quality.pickedOn` |
| Review stops | Open, and yours. `review.words`. The three the manager proposed are in `review.stops` and under "The three review stops" below |

## What you will see, in order

1. Phase 0: a first status with your look pick attached, a still of the heavy test scene, and what the build measured about its own workspace.
2. Phase 1: the rough cut, made from the pictures on the cut list, and one question: the exact prompt text typed at the start of the With Prompt cut.
3. Phase 2: the live address, with the whole walk on plain grey stand-in shapes; a preview of that walk; and the first motion test clip.
4. From Phase 2, once the cap and the credits kept for your notes are each a number: the model test, which is the same three sounds on each of the two sound models, marked A and B, with no model name, in the first status after it is kept. It comes once and asks you nothing. The sound model is the manager's pick (Dec 2, 2026), and the rest of the sound list is bought on it at once. If one of the two sounds better to you, say so: you may overrule the pick by ear.
5. Review stop 1 (Phase 3): the gallery of kings, which is the look-sample unit, as two stills, one beside your look pick (`gallery.look` beside `LOOK`) and one beside its scene picture (`gallery.test` beside `S08`); a clip of it in motion; and the human-motion test clip, which shows walking, looking and picking something up. In it the walker takes the torch back from an iron holder in the gallery.
6. Phase 4, as each lands: every other unit beside its picture. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so.
7. Review stop 2 (Phase 5): the whole first pass of the sound list on the model in use, one sampler for each group, with the credits spent of the cap, and the model test beside them again, with which clip was which. By then the first pass and its remakes are bought. What waits for your answer is the credits kept for your notes (`elevenlabs.heldForNotes`).
8. Review stop 3 (Phase 6): the preview of the whole film, the live address, and one still of every unit beside its picture, each with its number. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so. The stop is made from the frozen build: the commit the preview was cut from. Approving it accepts every unit shown.
9. Phase 7: one question, the final resolution, with the measured numbers. It is asked only if your answer in the opener was "Ask before final render". Then, in a later status, one question, the render host, with the hours and the disk space each way. Then the two final cuts, the film's public review page, the portfolio files and the live address.
10. `BUILD COMPLETE`, with every delivered file listed.

Between these: a status at least every 30 minutes while the build is working (`work.statusMaxGapMinutes`), each with screenshots and, once there is one, the live address. A status asks you one question at most. A second question waits for the next status (the manager's call, Dec 2, 2026).

## Steering while it runs

- Write in the build chat or in the manager's chat, in plain words. The build applies it and carries on.
- For anything that changes the world itself, the manager writes an addendum to the kit and tells the build.
- When you say the work looks good, the picture is final (`kit/shared/HOUSE-RULES.md`, rule 3c).
- A message that approves a stop, or changes the cap, the look, the story, a room or a creature, must carry your own words. When the manager passes it on, they are in quotes with their date. Once a build has started, a new cap, or a sound model you name in place of the manager's pick, reaches the build only by the manager's addendum (`kit/addenda/`).

## The three review stops

These are the manager's proposal (Dec 1, 2026). They hold once your answer is in `review.words`. None of them pauses the build. Each holds back one thing until you answer; everything else carries on. The manager cannot release any of them. Only your words do. Each stop asks you one thing: approve it, or send notes. The table's second column says what to check before you answer; it is not a list of questions (the manager's call, Dec 2, 2026).

| Stop | What to check | What waits for your answer |
| --- | --- | --- |
| 1 | Whether the gallery of kings looks like its picture and like your look pick: the gold, the painted stone, the fire light, the hanging dust. Whether the motion clip looks like a person is doing it. Your words, Dec 1, 2026, 6:26 PM MT: "It needs to feel fluent smooth with style." The clip is made again until you say it feels human. How many rounds that takes is UNKNOWN. Also here: the walker's own hands, which no picture settles | Recording the full film |
| 2 | Whether the sounds of the whole first pass of the list, made on the model in use, are real enough: your words, Dec 1, 2026, 3:23 PM MT: "This is like film type sound effects think Indiana Jones and so on". You hear single sounds here, one sampler for each group, each sound on its own. Beside them comes the model test again, with which clip was which. Your notes say which sounds are made again, and the credits kept for your notes pay for that (`elevenlabs.heldForNotes`). By then the first pass and its remakes are bought | Every further paid ElevenLabs call |
| 3 | The whole film as a preview, and the world at its live address. With them comes a still of every unit beside its picture, with its number. Two of them, the scorpion and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so. How loud things sit against each other: the preview is the first mix you hear. Approving this stop accepts every unit shown and ends the quality work: hours still left on the quality clock go unused [HOUSE-RULES.md rule 3c] | The final render and the words `BUILD COMPLETE` |

The sound model is not a question to you. It is the manager's pick (Dec 2, 2026): `elevenlabs.soundModel`. The model test is bought first, on both models, once the cap and the credits kept for your notes are each a number. The rest of the list follows at once on the model in use, and nothing waits. The test's clips reach you once, in the first status after they are kept, marked A and B, with no model name. Which clip was which is told at stop 2, or sooner if you ask. You may overrule the pick by ear at any time: say which you want, and the manager's addendum sets the model, with your words and their date. Sounds already kept are then made again only where you ask, from the credits left for your notes (row 7 of `elevenlabs.order`). If you ask for more than those credits cover, the manager puts the cost to you once (`kit/12-SOUND.md`, 5. Spending). Once the first paid calls have given the price, the manager tells you once, in credits, what making the whole first pass again on the other model would cost (the manager's call, Dec 2, 2026).

Stop 1 is never sent while a stand-in shape is left in the look-sample unit or shows in anything the stop shows. A status may show a stand-in, named as a stand-in. A review stop never shows one. The hands and the tools that the human-motion clip shows are built for this stop too. The two stills look down the gallery, and they have in sight the doorway of the burial chamber at the far end and the dark end bay where the scorpion waits; a clip that looks back has the key room in sight, through its open door. So what stands there is built for this stop too, to the finish the stop's frames need, and is finished later, with its own unit. The far end stays dark, as in your pictures, and the scorpion does not come out in this stop. If a quarter of the quality hours (`quality.hours`) pass first, the manager is told that the stop is waiting on the sample, and the stop comes as soon as no stand-in is left in the look-sample unit or shows in anything the stop shows (`kit/08-BUILD-ORDER.md`, The three review stops).

Stop 1 names, one line each, the places where its two stills differ from the pictures on purpose, so that you are not left to find them (`kit/06-ASSETS.md`, Settled differences): the kings stand smaller in the frame than in your look pick (`LOOK`); the scorpion is not where your look pick has it.

Only your word at stop 1 can say that the place is good enough. The comparison pictures that the score scale needs do not exist yet, so no unit's number can pass 6, and the build cannot show by a number that a large place reaches 7. If you say no at stop 1: your notes are logged as severe faults and worked, and the stop is sent again. Stop 1 has no latest time, and after a no it is sent again as often as it takes: no number of rounds ends it. What waits meanwhile is only recording the full film; everything else is built (the manager's call, Dec 2, 2026). The manager rules narrower views, or asks you once for paid scenery (see "Things only you decide"). Phase 4 goes on meanwhile (`kit/08-BUILD-ORDER.md`, The three review stops).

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
- The route as `world/layout.json` has it: 8:34 walked, or 7:39 with the escape run (`walk.measured`). MEASURED from the layout's path at `walk.walkSpeedMps`, with the layout maker's planned stops, which are choices and not measurements. This is the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes`. Of its 514 seconds, 294 are walking and 220 are planned stops, with the treasury in; with the escape run it is 459 seconds. That is about 86 seconds short of the floor of 600 seconds, or about 141 with the escape run.
- The floor your words set: 10 minutes (`walk.minPlayMinutes`). The performer's whole unhurried play of the route, with every stop and the treasury, runs at least that long (the manager's call, Dec 1, 2026). It is measured in Phase 2 and again in Phase 6. Whether it reaches the floor is not known yet: it is one of the build's named unknowns (`method.unknowns`). If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. The build does not wait for that: a short play holds no gate (the manager's call, Dec 2, 2026). A new room or a changed route is yours, and the manager asks you once.

The film is cut from that play (`film.maxSeconds`). Nothing in the world is shortened to fit the film.

By the planner's count at the stated price (`elevenlabs.statedPrices`), a first pass of the sound list comes to 9,560 credits for 171 cues (364 files). Remakes and second takes come on top of that. The count includes the two message sounds, `U01` and `U02`, which are not bought while the messages are floating words (`messages.look`). STATED, not measured: no call has been made. If the real prices turn out higher, the build stops paying before the cap and the manager brings you the number.

## If you get a QUALITY CHECK

Reply `Keep working on quality` with hours (no number adds 12 [HOUSE-RULES.md rule 3]), or `Good, move on`. See `kit/shared/quality-bar.md`, rules 18 to 27.

One thing is different on this project. The comparison pictures that the score scale needs do not exist yet in `studio-workflow`, so until they do, no unit can be given more than 6. A unit with no stand-in left in it and no severe fault open reads "6, clear". That is a stand-in for a score and not a pass. A unit passes on your word: when you say it looks good, at one of the three stops or at any time. Approving Review stop 3 accepts every unit it shows. If the quality hours run out before that, you get a QUALITY CHECK (`kit/07-QUALITY-BAR.md`, The critics).

A unit that stops getting better is parked. The status says so in one line and shows the unit beside its picture. You are not asked about it there. Parked units are shown to you together at Review stop 3 or in the QUALITY CHECK, whichever comes first, and your one answer there covers them: approving stop 3 accepts every unit it shows, `Good, move on` accepts them as they are, more hours bring the work back to them, and a note on one is worked as a note (the manager's call, Dec 2, 2026).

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
- The hold on the final plan. Only your own words lift it, in words that name it (`hold.liftedWords`).
- The four open lines of the opener: the quality hours, the final resolution, the ElevenLabs cap and the review stops.
- Any spend and any sign-up. The build never signs up for a service and never spends on one outside the ElevenLabs cap. Like all work in a chat, it uses the credits of the chat it runs in; how many is UNKNOWN. Two things would need both. The manager asks you once for each, one question a message. They are the next two lines (`method.scenery`, `method.heroMeshes`).
- Paid scenery: World Labs Atlas, the service that makes a room from a picture. What it buys: the look-sample place made a second way, straight from your picture, shown to you beside the built one, so that you can see which is nearer the picture. What it costs, by the manager's arithmetic (`planning/research/Desert and Swamp - World-Making Research.md`): the room tests about $20 in all, of which the first $10 may be sign-up credit (STATED by a third party, not by World Labs); the final rooms for both projects roughly $250 to $500. A room made on free credit never ships: what free credit makes stays World Labs' and is for personal use only, and what paid use makes is yours (STATED in the Atlas terms). The manager's recommendation: $0 is the start, the baseline is the build's own way of making the places, and nothing waits; the room test is a separate yes of yours, about $20 in all for both projects by the manager's arithmetic, and it needs a World Labs account that you would open yourself (`kit/03-METHOD.md`, Scenery from the pictures).
- Paid shapes for the hero things. What it buys: a hero thing's shape made from its picture sheet by a paid service, to be finished by script. What it costs, by the same arithmetic: roughly $50 to $150. The manager's recommendation: no. At $0: the hero things are sculpted by script, which is the method now, and nothing waits (`kit/03-METHOD.md`, Hero things).
- If such a service limits where what it makes may be shown or used, the manager puts that limit to you in the licence's own words, and it is yours to decide.
- The exact prompt text typed at the start of the With Prompt cut. Asked at the rough cut, in Phase 1. It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it.
- Your music file. The final render waits for it.
- The final resolution. If your answer in the opener is "Ask before final render", it is asked before the final render, with the measured numbers.
- The render host. Asked in a later status, after the final resolution, with the hours and the disk space each way. You are not asked how much space your MacBook Pro has: a render there is planned to fit in the about 150 GB it usually has free, and the plan says so with its own measured peak [HOUSE-RULES.md rule 9].
- Stop 1: your approval, or your notes. What to check there: whether the film looks played by a person, whether the gallery of kings is right, and the walker's hands. Only your word passes the place; no number can (see "The three review stops"). The planner's call (Dec 1, 2026) until you say otherwise: plain bare hands, no gloves.
- The walker's own breath and effort. The manager's call (Dec 2, 2026) until you say otherwise: none is made (`kit/12-SOUND.md`, 2. The direction).
- Music in the live world. The manager's call (Dec 2, 2026) until you say otherwise: the live world plays no music. Your music is heard in the film (`kit/12-SOUND.md`, 7. Music).
- The sound model, if you want another. It is the manager's pick (Dec 2, 2026), and you hear both models in the model test, marked A and B. If you name a model, the manager puts it in the config by addendum: the model's name in `elevenlabs.soundModel` and your words with their date in `elevenlabs.soundModelWords`.
- Stop 2: your approval, or your notes. What to check there: whether the sounds are right. Your notes say which sounds are made again, and the credits kept for your notes pay for that (`elevenlabs.heldForNotes`). A new cap is yours to give at any time.
- Stop 3: your approval, or your notes, on the whole piece.
- The look of the pick-up messages. The manager's pick from the design study (Dec 1, 2026), which has been shown to you, is floating words: plain letters in warm white with a soft dark shadow, and no panel (`messages.look`). Your words on the picture of it, Dec 1, 2026, 11:51 PM MT: "These look great!" The build uses it. It is yours to change at any time.
- How long the walk must run at least. The floor of 10 minutes is the manager's call (Dec 1, 2026), read from your 2:58 PM words (`walk.minPlayMinutes`). It is yours to change. So is a new room or a changed route to reach it.
- Publishing. The build makes the live address and the film's public review page open to anyone, as the house rules say. Posting the film anywhere else, and putting the project on the portfolio, are yours.
- Moving the chat to (Finished).
