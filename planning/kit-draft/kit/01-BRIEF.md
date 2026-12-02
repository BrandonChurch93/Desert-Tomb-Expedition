# 01 · The brief: what is built and what Brandon receives

Project: Desert Tomb Expedition.
Project type: interactive 3D piece + film.

This file states what is built, what Brandon receives at the end, and how the film plays, cuts and sounds. The subject itself is in `kit/02-SUBJECT.md`.

## What it is

A desert canyon and a royal tomb cut into its wall, walked through in first person. In the outline's one line: "You leave a dig camp at sunset, open a tomb cut into a canyon wall, light your way through its gold halls and traps to the burial chamber, and run for the surface when the tomb starts to bury itself."

The walker carries a pry bar and a torch, with a brush on the belt and a bronze sun disc in a satchel for the door. They light the torch at the oil lamp on the camp's map table, brush the door seal clear and open the tomb, light each dark room fire by fire, get past the darts on the ramp, the blades over the bridge and the spiked ceiling in the key room, fight one giant scorpion in the gallery of kings, lift the gold burial mask, and run back out under the stars as the tomb caves in and fills with sand.

This kit is the showcase version only: the world at full quality, and the film made from it. The version that runs smoothly on Quest headsets is a later stage with its own plan, added under `kit/addenda/` after this one is finished and approved (`plan` in the config).

Brandon's words, all Dec 1, 2026, Mountain Time:

- 1:07 PM: "I want to make an interactive VR showcase here, a world you can walk around in with WebXR"
- 2:58 PM: "I really like the Desert tomb idea, you can start off on the exterior and enter into the tomb, very Indiana Jones style."
- 3:23 PM, the inside: "I think the inside of the desert tomb would have to be spectacular. It's esophaguses gold just this beautiful underground area. It would be cool if there were other torches that we could lie along the way to really like illuminated room to be able to see all the beautiful visuals in there" (voice-typed; read as: sarcophaguses, gold; other torches we could light along the way)
- 2:58 PM: "Also make sure this is something the quest does strongly."
- 3:09 PM: "the goal is to build the film and the other deliverables for the portfolio first and then once that has been approved, we will go ahead and start with the secondary version that will launch on quest headsets live in the browse"
- 3:29 PM, on the outlines: "Your plans sound awesome! Everything looks good to me."

How these are read: the outline he read is `planning/Desert Tomb Expedition - Adventure Outline - Draft 2.md`. Its route, its tools and its nine moments are what this kit builds. Where a later ruling of the manager changed a detail of it, the ruling is a settled point (`settled` in the config, cited as SP1, SP2 and so on; `kit/02-SUBJECT.md`, Settled differences and rejected directions).

- Every film frame is computed from the same scene the world draws; nothing is a screen recording or made by a video generation model.
- Product modes: a world walked live at its address, at a desktop with mouse and keys or from a headset through WebXR, and the same world stepped frame by frame for stills, previews and the film (`kit/05-ARCHITECTURE.md`, Modes).

How the build came to start: Brandon held the final plan on Dec 1, 2026, and lifted his hold on Dec 2, 2026 (`hold.note`). His words (Dec 2, 2026, 10:50 AM MT): "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan." Read as: yes to what the manager's reply said; the builds are to begin as soon as the plan is done. What they answer is in `hold.liftedWords`, and the whole exchange of that morning, in order, is in `hold.exchange`. The kit is final (Dec 2, 2026), and the build starts when he pastes the opener (`kit/10-KICKOFF.md`, Start the build).

For each of these the config key named holds his words and what they rest on:

- The quality clock, `quality.hours` hours (`quality.pickedOn`). He named no number of hours himself.
- The final resolution, `film.finalResolution` (`film.finalResolutionWords`). He did not name the resolution himself.
- The three review stops (`review.words`). He did not name the number of stops himself. The second, the sound test, is his own (`elevenlabs.capWords`).
- The pictures: every picture of the final picture set is a key (`keys`; `keysPendingWords`).
- The ElevenLabs cap (`elevenlabs.capWords`). The full cap, 15,000 credits, is his own number. He named no single number for the first cap: 3,000 is inside his words and is what the manager told him on Dec 2, 2026, and it is not his number.

He has not answered the manager's read-back of that morning (`hold.exchange`), and silence is not his yes: what the read-back settled beyond his own words is named in the opener, and his paste is his word for it.

## The idea

A place that feels real enough to explore, and a film of it that looks played by a person. If a viewer watching ten seconds of the film cannot believe it was made with AI, the project has landed. The route, the tools, the traps and the creature are there to give the walker reasons to look closely at the place.

Brandon's words, all Dec 1, 2026, Mountain Time:

- 1:32 PM: "an environment you can walk around in and interact with things I want it to feel like exploring"
- 3:23 PM: "it doesn't have to be everywhere it's not a video game. It's like an actual experience. Could be just one or two offs."
- 3:29 PM, on the pictures: "we can keep iterating from there until they're perfect, and we use those as our actual quality metrics that we're building towards."
- 4:34 PM, the bar: "remember what we're really doing here is making a visual showcase. The end product should be so visually appealing that a user is just shocked that it's possible that this was made with AI."
- 4:34 PM, his look pick (Round 2, pictures 1A and 1B): "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." (voice-typed; read as: my favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because he could not tell them apart.)

How these are read: the look comes first. When hours, agents or attention are short, they go first to how the places look, then to the film looking played by a person, then to the creatures, then to everything else (`AGENTS.md`, What matters most). His "it's not a video game" is read as: no health bar, no score and no game over (settled point SP2 in `settled`; `kit/02-SUBJECT.md`, How danger works). Danger is there in one or two places, not everywhere.

## The walker and the viewer

- Primary viewer: a person who watches the film on the portfolio or in a social feed, often on a phone, sometimes with the sound off. The film has to stop them. Hook window: `film.hookSeconds` seconds (the planner's call, Dec 1, 2026).
- The walker: a person who opens the live address from the portfolio's "Try it out" button and walks the whole adventure, at a desktop with mouse and keys or from a headset through WebXR. They look for whether it feels like exploring: things answer when touched, cut, lit or pulled. The film tier may run slowly live; the rough tier is the one that runs live (`tiers`). How it runs on a real Quest is UNKNOWN and is the Quest stage's work.
- Brandon, at the three review stops (`kit/08-BUILD-ORDER.md`, The three review stops). He judges each unit beside its picture, or beside its look targets where no picture stands at its camera, and whether the film looks human-played.

## The film

One film of the adventure, in two cuts: `With Prompt` and `Without Prompt` (`film.cuts`). The With Prompt cut is at most `film.maxSeconds` seconds, the prompt opening included. The Without Prompt cut is the body alone. Both run at `film.fps` frames a second.

Brandon's words, all Dec 1, 2026, Mountain Time:

- 2:58 PM: "the whole thing should be put together in a three minute or less showcase video maybe with some cuts not like beginning to end obviously we would want a few more minutes of gameplay than that. I'd say maybe at least 10 or 15"
- 6:26 PM: "the actual showcase video it's going to be created with AI not me so we need to really work on that so it looks like an actual human is doing stuff and not a robot. That's probably gonna take some trial and error, which is totally fine. Just wanted to point that out now and buy more human like I don't mean it just makes a bunch of noticeable mistakes. It needs to feel fluent smooth with style."

How these are read:

- The film is cut. It shows the nine moments below in order and leaves the walking between them out. It is not the walk from beginning to end.
- The walk itself is longer than the film. Three figures for its length are kept apart (the manager's call, Dec 1, 2026, resting on his 2:58 PM words above).
- The outline's estimate (`walk.routeMinutesEstimate`): about 22 minutes (STATED). It is the outline's guess at an unhurried first walk, not a measurement.
- What the layout gives (`walk.measured`): the way in is 240 m with the treasury (`walk.measured.wayInM`), the escape is 143 m (`walk.measured.escapeM`), and the whole pass takes 8:34 walked (514 seconds, `walk.measured.wholeSeconds`): 294 s of walking and 220 s of planned stops, with the treasury in (`walk.measuredNote`). With the escape run at `walk.runSpeedMps` it takes 7:39 (459 seconds: `walk.measured.wayInSeconds` and `walk.measured.escapeRunSeconds` together). MEASURED from the path points of `world/layout.json` at `walk.walkSpeedMps`, with the layout maker's planned stops, which are choices and not measurements. This is the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes` by about 86 s, or about 141 s with the escape run.
- The floor (`walk.minPlayMinutes`): the performer's whole unhurried play of the route, every stop and the treasury included, runs at least that many minutes. It rests on his words above: "at least 10 or 15". It is measured in Phase 2 on the blockout and again in Phase 6; `npm run walk` reports the length. If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. A short play holds no gate: the build goes on, and the manager answers by addendum. The film is cut from that play. Nothing in the world is shortened to fit the film.
- The film is recorded from the performer: a written performance for the head and both hands, played through the real world in `capture` (`kit/03-METHOD.md`, The performer). It moves like a confident person. It makes no fake stumbles or fumbles.
- Review stop 1 (`review.stops`) shows the look-sample unit as two stills, one beside his look pick and one beside its scene picture (`gallery.look` beside `LOOK`, and `gallery.test` beside `S08`); a clip of it in motion; and the human-motion test clip (walking, looking and picking something up). It holds the recording of the full film: the full film is not recorded until Brandon has seen the human-motion test clip and said it feels human. How many rounds that takes is UNKNOWN.
- Phase 1 makes a rough cut from the pictures on the cut list, on the timing below, so that he sees the film's shape before the world is built.

### Rules for the opening

- Frame 0 of the body is already a finished picture: the dig camp at sunset from the walker's eyes, with the canvas tent, the crates and the map table, and the sun low over the dunes, as `S01` shows it. No fade in and no title card. The planner's call (Dec 1, 2026) for the composition.
- Something visibly moves or changes inside the first `film.hookSeconds` seconds: the canvas moves in the wind, sand blows low across the ground, and the performer's head turns to the open crate.
- Prompt opening (`With Prompt` cut): yes. See `kit/03-METHOD.md`, The prompt opening, and `kit/shared/openers.md`, Showcase film. The exact prompt text is Brandon's. It is asked at the rough cut in Phase 1 and goes into `film.promptText`. It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it. The opening cuts hard to frame 0 of the body without re-timing the body.
- The prompt opening is at most `film.maxSeconds` minus `film.bodySeconds` seconds long.
- The body is the same in both cuts, frame for frame and sound for sound. So the music starts on frame 0 of the body and the prompt opening carries none (the planner's call, Dec 1, 2026).

### The nine moments

These are the outline's "Moments for the film", in the outline's order and words (`film.moments`). The units and pictures beside each are where the film finds it. `LOOK` is Brandon's own pick. Every other picture is a key of the final picture set (`keysPendingWords`).

| # | Moment (the outline's words) | Units | Pictures |
| --- | --- | --- | --- |
| 1 | The camp at sunset, tools picked up. | `camp`, `hands` | `S01`, `T-A`, `T-B`, `T-C` |
| 2 | The canyon opens onto the tomb front and the slab grinds down. | `front` | `S02` |
| 3 | Darts cross the corridor in torchlight. | `ramp` | `S03` |
| 4 | Fire races around the hall of pillars. | `pillars` | `S04` |
| 5 | The light beam jumps mirror to mirror. | `pillars` | `S04` |
| 6 | The walk across the blade bridge. | `bridge` | `S06` |
| 7 | Gold faces come out of the dark, then the scorpion. | `gallery`, `scorpion` | `LOOK`, `S08`, `S09`, `T-D`, `T-E`, `T-G`, `T-H` |
| 8 | The burial chamber blazes and the mask is lifted. | `burial` | `S10`, `S11`, `T-F` |
| 9 | The run out, and the stars. | `escape` | `S12`, `S13`, `S13b` |

The ending is the outline's last look: "a sky full of stars, the camp lamp in the distance, and the mask in your hand." The picture `S13b` shows it: the last view, out of the canyon mouth over open sand. The walk ends there and does not go on to the camp (settled point SP12 in `settled`). The camp lamp is the only warm light in `S13b`. The tomb front falling behind the walker is `S13`. In both pictures the pale cool light comes from a moon high overhead and out of frame (the manager's call, Dec 1, 2026). Where the camp stands is as `world/layout.json` gives it, not as `S13b` draws it.

- The first pick-up message is seen once, beside its thing, in moment 1, as floating words (`messages.look`; `kit/02-SUBJECT.md`, The pick-up messages). No other words appear in the body. Brandon sees it in the film at the rough cut. The look itself was seen by him on the floating-words picture: Dec 1, 2026, 11:51 PM MT, of the pictures he had just been sent, "These look great!" That answer covered what he had just been sent and nothing more, and his eye can still change the look (`messages.lookNote`).
- A picture shows a place at one moment. Where the walker does something first, the film shows the place before it, the action, and then the picture's state (settled point SP1 in `settled`).
- Two areas have no moment: the treasury and the key room. They are in the world. The film does not have to show them; a short bridging shot of one may sit inside a neighbouring moment's seconds (the planner's call, Dec 1, 2026).
- Where the outline's words and a settled point differ on a detail, the settled point is what is built and filmed. The moments' own words stand as written.

### Timing

- Length: the With Prompt cut is at most `film.maxSeconds` seconds (his words). The body is `film.bodySeconds` seconds at `film.fps` frames a second (the planner's numbers, Dec 1, 2026).
- The starting seconds, held in `film.timing`. They are the planner's call (Dec 1, 2026), made so the body adds up to `film.bodySeconds`. If this table and the config differ, the config wins.

| Part | Starting seconds | The hit: what lands on the music |
| --- | --- | --- |
| Prompt opening (With Prompt cut only, not part of the body) | at most 15 | none |
| 1. The camp at sunset | 16 | the torch catches at the camp's oil lamp |
| 2. The tomb front | 18 | the slab starts down |
| 3. The darts | 12 | the darts cross the corridor |
| 4. Fire in the hall of pillars | 16 | the oil catches and the fire starts to run |
| 5. The mirrors | 14 | the beam reaches the door seal |
| 6. The blade bridge | 18 | a blade passes just behind the walker |
| 7. The gold faces, then the scorpion | 26 | the scorpion comes out |
| 8. The burial chamber and the mask | 20 | the oil catches and the chamber blazes |
| 9. The run out | 19 | the tomb front falls and seals |
| The ending: the stars | 6 | none; the picture holds |
| The body: moments 1 to 9 and the ending (`film.bodySeconds`) | 165 | |
| The With Prompt cut, at most (`film.maxSeconds`) | 180 | |

- Before the music file arrives, the cut is laid on a marked grid: `music.grid.bpm` beats a minute, `music.grid.beatsPerBar` beats a bar, counted from frame 0 of the body (the planner's call, Dec 1, 2026). Every cut and every hit lands on a beat of that grid. The rough cut, the previews and the whole-film preview are made this way.
- Brandon hand-picks the music. There is no file yet (`music.file`). When it arrives, load the `beat-sync` skill, map the track, and re-time the cut in whole bars: each part takes the whole number of bars nearest its starting seconds, and each hit moves to an event the map found. Nothing is time-stretched. If the track's length does not fit the body, the skill's question on repeating or dropping whole bars goes to Brandon.
- Once the track is locked, `cut/MAP.json` drives every cut and event. Write `cut/CUTLIST.json` (by frame) and `cut/CUES.md` (in words).
- The final render waits for his file (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery).
- Fixed cuts and events: the hard cut from the prompt opening to frame 0 of the body; the nine moments in their order; the ending last. The hit of moment 8 takes the strongest event of the track (the planner's call, Dec 1, 2026).
- Shortest shot: `film.minShotSeconds` seconds. A shot shows one clean movement and is not cut in the middle of a reach.
- Cut tolerance: within `film.cutToleranceFrames` frames of an accent. Hard cuts only unless listed here: None.
- Fitting priorities, highest first: the limit of `film.maxSeconds`; all nine moments, in order; every movement finished inside its shot; each hit on an accent; the starting seconds of the table.

## The camera

- In the world the camera is the walker's head. The walker stands and walks; `walk` in the config holds the eye height, the speeds and the turn rules. The walker moves by their own input. The world moves the view in one case only: for a set-back after a flash (`danger`). The planner's call (Dec 1, 2026).
- In the film the camera is the performer: the same head, played by the written performance (`kit/03-METHOD.md`, The performer). The viewer sees what the walker would see, with the walker's hands and tools in the frame as they are held.
- No free camera and no drone shots. A placed camera is allowed only for a moment that cannot be shown from the walker's eyes. Moments that need one: none (the planner's call, Dec 1, 2026). Moment 5 is seen by turning the head from mirror to mirror as the beam jumps. Moment 6 is seen from the bridge itself, looking ahead at the blades and once down into the shaft. Moment 9 is seen by running out through the door and turning in the canyon as the tomb front falls. The ending is seen from the canyon mouth, where the walk ends, looking out over the open sand to the camp lamp under a sky full of stars. `S13b` shows the same view from a little way inside the mouth, at the layout's camera `13b`.
- If the rough cut or a preview shows that a moment does not read from the walker's eyes, the lead says so in a `FOR THE MANAGER:` line with the one placed camera it proposes for that moment. It is not added without the manager's answer, and the build does not wait for it.
- The film is clean. There is no interface to show: no health bar, no score, no menu. The performer is never caught, so the film has no flash and no set-back (the planner's call, Dec 1, 2026).
- `autopilot` plays the performer for a look. Only `capture` records (`kit/05-ARCHITECTURE.md`, Modes). The lens is in `kit/04-LOOK.md`, 4. The lens and camera.
- The builder writes `cut/SHOTS.md` with, for every shot: where the performer stands and goes, what the head and each hand do, the framing wanted, the picture it should match, and the focus.

## The soundtrack

- See `kit/shared/HOUSE-RULES.md`, Music and sound.
- See `kit/shared/HOUSE-RULES.md`, Voiceover. There is no voice and no narrator in this project, so no words are spoken and none are shown for a voice.
- Music source: Brandon's own file. None yet (`music.file`). When it arrives it is kept unchanged under `music.sourceDir`, in the private sound repo and not in this repo (`kit/12-SOUND.md`, 10. Where the sound files live). His words (Dec 1, 2026, 3:23 PM MT): "we can spend tokens on 11 lab on both of these will need to set a budget, but the sounds have to be like real cold not like silly or when cool. This is like film type sound effects think Indiana Jones and so on we won't use 11 laps for any musical audio that will be handpicked by me royalty free". No music is generated. His file is treated as cleared [HOUSE-RULES.md rule 16]. The cut rules are under Timing above; the rest is in `kit/12-SOUND.md`, 7. Music.
- Sound effects and ambience: `sound/cues.json`, by the direction in `kit/12-SOUND.md`, 2. The direction. His words (Dec 1, 2026, 7:06 PM MT): "environments like this I feel like audio is super important, walking through sand, walking through water, walking on a platform, fire burning, the sounds of the environment and wildlife and so on I feel like all these are super important." And: "if we can pick up one a pot in the tomb and throw it it should have a breaking sound nothing just sound animated or fun. It's just sound realistic like a movie"
- In the film, every sound comes from the same events as in the world, at the place of the thing that made it (`kit/12-SOUND.md`, 8. In the world). Nothing is added for the film alone: no stingers, no risers, no whooshes.
- ElevenLabs credit budget: `elevenlabs.cap` in the config, the cap in force. It is the first cap, 3,000 credits, for the sound test. The full cap, 15,000 credits (`elevenlabs.capAfterSoundTest`), is Brandon's own number and is not in force: it comes only by the manager's addendum, after he has heard the sound test and approved it (`elevenlabs.soundTest.approvedWords`). He named no single number for the first cap: 3,000 is inside his words and is what the manager told him on Dec 2, 2026. It is named in the opener he pastes, and it is not his number (`elevenlabs.capWords` holds his words; `kit/12-SOUND.md`, 1. What Brandon said). The credits kept for his notes (`elevenlabs.heldForNotes`) are the manager's number: 600 under the first cap, so the sound test is bought inside 2,400 credits. While either holds no number, no call to ElevenLabs of any kind is made, not even a test [HOUSE-RULES.md rule 17]: the builder builds everything that costs nothing, and events are silent. The sound model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). If Brandon names a model, the manager's addendum sets it, with his words (`elevenlabs.soundModelWords`). The sound test is the first thing bought, row 1 of the order of spending (`elevenlabs.order`, `elevenlabs.soundTest`): the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on the model in use; then, after the free fixes, one remake of each take of the test list that failed a check. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). See `kit/12-SOUND.md`, 5. Spending.
- No generated sound is committed to this repo as a file of its own, and none is published at an address by itself (the manager's call, Dec 2, 2026). The kept files live in the private sound repo (`elevenlabs.sourceRepo`), cloned at `audio/private/`, and the live world loads them as packs copied into `public/audio/` at build time; no paid call is made until that repo exists and a test push to it has succeeded (`kit/12-SOUND.md`, 10. Where the sound files live).
- Mix: live in the world by `mix` in the config; for a video, a deterministic offline mix from `cut/CUTLIST.json` and the take's events by the same numbers, at `mix.programLufs` with the true peak under `mix.truePeakMaxDb`. Every frame reads with the sound off.
- Nobody in the build can hear. How a sound sounds stays UNKNOWN until Brandon has heard it, and how the mix sounds stays UNKNOWN until the whole-film preview of Review stop 3. The first sound he hears is the sound test, at Review stop 2 (`review.stops`). It is delivered in the first status after row 1 of the order of spending ends, in Phase 2 or in whatever phase the build then is. The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1. It comes as videos, attached in the chat: the model test (the same three sounds on each sound model, marked A and B, with no model name); the bracket test (the same three sounds as the speech model `eleven_v4` made them from bracket tags, each beside the same sound from the sound-effects model, each named plainly as what it is); and one sampler for each group of the test list, with the credits spent of the first cap. The bracket test is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force, and the stop is delivered again with what changed. What waits there is everything after the sound test: rows 2 to 5 of the order of spending, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them. His approval reaches the config only by the manager's addendum. An approval typed in the build chat is logged under "Notes from Brandon" in `kit/PROGRESS.md` with its time and passed on in one `FOR THE MANAGER:` line; it changes no config and starts no buying. Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. After row 5 ends, the samplers of everything kept go to him in the first status, with the credits spent of the cap; that is not a stop and nothing waits for an answer (`kit/12-SOUND.md`, 9. What Brandon hears; `kit/08-BUILD-ORDER.md`, The three review stops).

## What Brandon receives

- See `kit/shared/HOUSE-RULES.md`, File names. Every file is named from `export` in the config. `<Res>` is the size, written as 3840x2160 for the final files, because `film.finalResolution` reads "4K only" (`film.finalResolutionWords`).
- See `kit/shared/HOUSE-RULES.md`, Resolution and rendering (ask Brandon before final render: 4K only, 1080p only, or both with 1080p for the portfolio; MacBook Pro local render fits in about 150 GB free and deletes render files afterward [HOUSE-RULES.md rules 8 and 9]). The final resolution is not asked again: `film.finalResolution` reads "4K only", settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`), and that question is put only where the key reads "Ask before final render". Each cut is rendered once, at 3840x2160. One question is put to him before the final render: the render host, with the measured hours and disk space each way (the manager's call, Dec 2, 2026). His MacBook's free space is not asked.
- See `kit/shared/HOUSE-RULES.md`, Portfolio Live link. This project is an interactive 3D piece that also gets a film, so the Live link goes to the page where the visitor walks the world, and the film still has its public review page.
- Along the way: statuses with the live address, screenshots and the newest finished preview [HOUSE-RULES.md rules 2 to 7, 5a], what each phase hands him (`kit/08-BUILD-ORDER.md`), and the three review stops (`kit/08-BUILD-ORDER.md`, The three review stops). Previews are named `Desert Tomb Expedition - Preview NN - <What> - 1280x720.mp4`.

Brandon receives at the end:

1. The film, two cuts: `Desert Tomb Expedition - With Prompt - <Res>.mp4` and `Desert Tomb Expedition - Without Prompt - <Res>.mp4`. At most `film.maxSeconds` seconds with the prompt opening, at `film.fps` frames a second.
2. The film's public review page, made new at the end from `review/`, with the final film at the top, opened signed out before it is reported.
3. `Desert Tomb Expedition - Portfolio Looping Video - <Res>.mp4` and `Desert Tomb Expedition - Portfolio Screenshot - <Res>.png` (The card, below).
4. The world at its live address, as the film was recorded from it: the whole adventure, walkable at a desktop with mouse and keys. Entering it from a headset uses the same page through WebXR; how it runs on a real Quest is UNKNOWN and is the Quest stage's work.
5. `README.md` (addresses, how to run, the MacBook Pro render steps, credits) and `QUEST.md` (hand-over notes for the Quest stage: every measured number, and for each method what would have to change for the headset).
6. The sounds, with the credit ledger (`audio/LEDGER.csv`), and the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit. The kept sound files are in the private sound repo (`kit/12-SOUND.md`, 10. Where the sound files live). Where there is no private sound repo, because the opener he pasted did not name it or the repo could not be made, the list of what he receives says so in one line.

No separate 1080p film is made, because `film.finalResolution` reads "4K only". If he asks for both sizes, the 1080p film for the portfolio is `Desert Tomb Expedition - Portfolio Video - 1920x1080.mp4` (`export.files.portfolioVideo`) [HOUSE-RULES.md rule 14].

## The card

See `kit/shared/HOUSE-RULES.md`, File names (portfolio files), and Portfolio Live link (button text).

What the portfolio card carries:

- The title: Desert Tomb Expedition.
- One line, the outline's own: "You leave a dig camp at sunset, open a tomb cut into a canyon wall, light your way through its gold halls and traps to the burial chamber, and run for the surface when the tomb starts to bury itself." The planner's call (Dec 1, 2026) to use it; Brandon may reword it.
- Two buttons. The Live link goes to the world's live address and its button reads "Try it out". The film's button reads "How it's made" and goes to the film's public review page.
- The looping video and the screenshot named above.

The looping video and the screenshot:

- Length and format: `film.loop.minSeconds` to `film.loop.maxSeconds` seconds at `film.fps` frames a second, no interface, no text, no sound.
- Source: the look-sample unit, `gallery`, seen in first person at its view `gallery.look`, the camera of `LOOK`, Brandon's own pick. The performer stands still in the lit gallery and holds the view, with only a person's small sway, while the fires move on the gold and the dust drifts in the light. The aisle is empty, as `S08` shows it. What `LOOK` is not a target for is settled point SP13. It is a seamless loop: the frame after the last matches frame 0. The planner's call (Dec 1, 2026). Named fallback if a seamless loop cannot be made to look natural: the film's own frames of that unit, starting on the frame that matches `LOOK`.
- Starting key: `LOOK`.
- Framing: the subject stays inside the crops in `film.loop.crops` (centred 4:3 and square; the planner's call, Dec 1, 2026).
- The screenshot is frame 0 of the loop, drawn at the film tier at `<Res>`.
- Web copy: as wide as `formats.preview`, no larger than `repo.hostedFileMaxMb`, plus frame 0 as the card still.
- The card's files and words go out with the portfolio package at delivery, to the portfolio chat with the manager and Partner both copied (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery).

## Not in this project

- The Quest version. Nothing here is cut down to make a headset run faster. It is a later stage with its own plan under `kit/addenda/`.
- Any number measured on a real headset. The emulator is never reported as a headset.
- Multiplayer, other walkers, accounts, saving progress.
- A voice or a narrator. Generated music. Any language but English.
- A health bar, a score, a game over, a floating menu, or anything else that looks like a game (settled point SP2 in `settled`). The only words in the world are the pick-up messages, and they float in the world, never fixed to the screen.
- A free camera or drone shots in the film, beyond what The camera above allows.
- Fake stumbles, fumbles or mistakes put in to make the film look human (`performer`).
- Stingers, risers, whooshes, arcade or interface sounds (`kit/12-SOUND.md`, 2. The direction).
- Any paid call the kit does not name. Any ElevenLabs call before the cap and the credits kept for his notes each hold a number, or past the cap in force. Any paid ElevenLabs call before the private sound repo exists and a test push to it has succeeded. Any paid ElevenLabs call past the sound test before `elevenlabs.soundTest.approvedWords` holds Brandon's words, except the remakes his own notes on the test ask for. A generated sound committed to this repo as a file of its own, or published at an address by itself. Scenery made from the pictures as splats, or a paid picture-to-model service, unless the manager has switched it on by addendum after Brandon's own sign-up and spend and, where the service limits where what it makes may be shown or used, after his own decision on that limit (`method.scenery`, `method.heroMeshes`; `kit/03-METHOD.md`, Where image generation and other tools help). The build never signs up for a service and never spends on one. Pictures are generated with the workspace's own picture generator, the one the build chat has without any account or key of Brandon's; using it opens no new account and needs no card, and it uses the credits of the chat it runs in (`kit/03-METHOD.md`, Where image generation and other tools help; `kit/06-ASSETS.md`, Generated and working pictures).
- Frames from a video generation model. Real brands, logos or real people.
- A vertical cut, unless Brandon asks (the planner's call, Dec 1, 2026).

## What the Builder may tune

- Open to tuning: every number the config marks as a starting number; the starting seconds in `film.timing`, inside the fitting priorities; the grid before the music arrives; where the cuts fall inside a moment and how many shots it has; the timing and easing of the performer's movements, inside the rules of `performer`; which hit takes which event of the track, once the map shows them; bridging shots; preview cameras; the framing of the card's loop inside its crops; the choice between measured alternatives the kit asks to be measured.
- Not open to tuning: the route, the areas and what the walker does in each; the nine moments, their words and their order; the rules for the opening; `film.maxSeconds`; the two cuts; the exact prompt text once Brandon has given it; the walker's-eyes rule of The camera; `LOOK`, the other keys of the final picture set and the settled points; what each creature does and never does; how danger works; the words of the pick-up messages; the first cap and the full cap, the credits kept for his notes, the sound model, the test list, and the order of spending; the three review stops; anything Brandon says at a review.
- Anything that would change what the walker or the viewer sees, hears or does beyond what this kit says goes to the manager first (`AGENTS.md`, The manager). The build does not wait for the answer; it works on something else.
- Log every tuning decision in `kit/PROGRESS.md`.
