# 07 · The quality bar

Project: Desert Tomb Expedition

## The standard

Brandon's words (Dec 1, 2026, Mountain Time):

- 4:34 PM, the bar: "remember what we're really doing here is making a visual showcase. The end product should be so visually appealing that a user is just shocked that it's possible that this was made with AI."
- 3:29 PM, on the pictures: "we can keep iterating from there until they're perfect, and we use those as our actual quality metrics that we're building towards."
- 3:23 PM, the inside: "I think the inside of the desert tomb would have to be spectacular. It's esophaguses gold just this beautiful underground area. It would be cool if there were other torches that we could lie along the way to really like illuminated room to be able to see all the beautiful visuals in there" (voice-typed; read as: sarcophaguses, gold; other torches we could light along the way)
- 4:34 PM, his look pick (Round 2, pictures 1A and 1B): "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." (voice-typed; read as: my favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because he could not tell them apart.)
- 6:26 PM, the film: "the actual showcase video it's going to be created with AI not me so we need to really work on that so it looks like an actual human is doing stuff and not a robot. That's probably gonna take some trial and error, which is totally fine. Just wanted to point that out now and buy more human like I don't mean it just makes a bunch of noticeable mistakes. It needs to feel fluent smooth with style." (voice-typed; read as: by more human-like he does not mean noticeable mistakes)
- 3:23 PM, on danger: "it doesn't have to be everywhere it's not a video game. It's like an actual experience. Could be just one or two offs."

A strong finished result, in the planner's words (Dec 1, 2026):

1. A still from any unit's test view can be laid beside its picture and read as a frame of the same film.
2. Every lit surface is lit by a thing the viewer can find: the sun and the sky outside, the roof hole in the hall of pillars, a doorway, a brazier, a wall torch, an oil trough, the oil basin and gutter at the bridge, a fire bowl, the walker's torch, the camp's oil lamp, which is the one fire that burns on arrival, and at night outside a moon high overhead with the stars. Nothing is bright and even.
3. The scorpion moves like an animal. The film looks played by a confident person, not flown by a camera.
4. The walker can finish the whole route, is never stuck, and never sees anything that belongs to a game.

The approved picture is the one key in `keys`, id `LOOK`: Brandon's own look pick. It is in `references/approved/` with `MANIFEST.sha256` from the day the kit is made final; until then it is in `references/drafts/`, as `kit/06-ASSETS.md`, The approved images, and `keys.LOOK` say. The scene and thing pictures in `keysPending` (`S01` and on, `T-A` and on) are targets pending his last look (`keysPendingWords`). Until his words are there they are called pending pictures, never approved pictures. An entry moves from `keysPending` to `keys` by the manager's edit to the config, with Brandon's words and the time, before a build has started, and by addendum once one has.

See `kit/shared/quality-bar.md` for the quality method. In this project a "scene" is a unit (`units`), and "the whole film" is the view `whole.film`: the whole-film preview of Phase 6 (`kit/08-BUILD-ORDER.md`, Phase 6 · The whole piece and the film preview).

## Three kinds of automated check

### Machine checks

Test the current build before asking anyone to judge it. Verify that it builds, tests pass and required files exist. Fix failed checks before judging the affected work; if no fix is available, record the failure and what is blocked. Don't relabel a placeholder as finished.

The shared checks:

| Check | From | Pass evidence |
| --- | --- | --- |
| The approved picture matches `references/approved/MANIFEST.sha256` | Every task | Every hash equal (`AGENTS.md`, Stop conditions) |
| `npm run build` and the tests of `kit/05-ARCHITECTURE.md`, Tests | Phase 0 | Exit 0; the test report kept |
| `npm run caps`, `npm run budget` | Phase 0, and whenever the heaviest scene changes | The record in `kit/PROGRESS.md` |
| `npm run world` | Phase 0, and after every addendum that changes `world/` | `world/inventory.json` and `world/layout.json` have the sha256 in `world`; every unit in `units` has its area in the layout; the plan is drawn |
| Stand-ins | Phase 2 | For a unit: no part in state `stand-in` in `parts/PARTS.json`, no flagged pixel in the `standins` view. For Review stop 1: the stop is never delivered while a stand-in is left in the look-sample unit or shows in anything the stop shows, so the `standins` view holds no flagged pixel from the cameras of the two stills, along the clip and along the human-motion test clip. A creature is its own unit and holds the stop only if the stop shows it: the stop does not show the scorpion (Judged views). Both clips of Review stop 1 are taken on the performer's path in the gallery before the path point [2.6, -3.5, -94.85], where the layout has the scorpion come out: the scorpion is still in its end bay and is seen in neither (the manager's call, Dec 2, 2026). The hands and the tools that the human-motion test clip shows are built in Phase 3, by the build team with their surfaces by the quality team, to the finish that clip needs; `hands` stays a unit of Phase 4 for the rest. A status may show a stand-in, named as a stand-in. A review stop never shows one (the manager's call, Dec 2, 2026; `kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)) |
| `npm run hostcheck` | Phase 2 | The clean build fits `budgets.site`; the result for `host.xrCheck` is recorded |
| The sound checks of `kit/12-SOUND.md`, 6. Checks that need no ears | Phase 5 | One record per kept file |
| `npm run gate -- --phase N` | Every gate | Every gate line printed as met, with its evidence |

The checks this project adds. Each runs with no drawing unless its row says a frame is read, so none waits on wall time (`kit/05-ARCHITECTURE.md`, Tests). A failed row is a failed machine check, not a critic's opinion.

| Check | From | What it reads | What fails it |
| --- | --- | --- | --- |
| The route can be finished | Phase 2, and at every gate after | `npm run walk` plays one kept list of inputs through the whole route of `kit/02-SUBJECT.md`, The route, from the seed in `seed`, and reports the state at the end | The walker does not end at the canyon mouth, the last point of the escape's path in `world/layout.json`, outside the fallen tomb front, looking out over the open sand to the camp lamp, with the gold burial mask in hand (SP12); the walk does not go on to the camp; an area of the route is not reached in its order; the list needed a set-back to get through; the same list gives two different end states |
| The optional room can be skipped | Phase 2 | `npm run walk` with a second list that leaves out the treasury (`treasury`) | The route cannot be finished without it |
| Every set-back goes to the start of its obstacle | Phase 2 for the mechanisms, again when each creature is built | `npm run walk` with one list for each way the walker can be caught: a dart on the ramp (back to the top of the ramp, on the threshold), a blade on the bridge and a fall from it (back to the near ledge), the spiked ceiling in the key room (back to the key room door, on the far ledge side), the scorpion's strike in the gallery (back to the gallery door from the key room), the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`), and the bridge breaking away under a walker who stops or turns back on it in the escape (a fall; back to the doorway on the far ledge, with the bridge whole again). It reads where the walker stands after the flash, against the point `world/layout.json` gives under `obstacle_start` for the four causes of the way in, and the point `danger.causes` gives for each cause of the escape (the layout gives area 9 no point; these are the manager's ruling, Dec 2, 2026, read from the escape path and the doors of the layout: the burial chamber, the gallery, the key room, the bridge room, the hall of pillars and the ramp). It also reads what is ruled for each cause (the manager's call, Dec 2, 2026). The ceiling gets the walker when the spike tips reach his eyes; after it the room is as he first found it: both slabs up, the ceiling at rest, the key back on the pedestal, the gears free, the pry bar back on his belt loop, and the wall torches he lit still lit. This is the one case where a thing taken does not stay taken. After the scorpion's strike the scorpion is whole again, back in the dark end bay; hits landed before do not count, and torches he lit stay lit. In the escape the sand gets the walker when it closes over his eyes; after a set-back the room's sand starts again from where it stood when he came into the room; on the span of the bridge no sand rises and no blade strikes; outside the tomb doorway nothing catches the walker. A set-back in the escape puts the room of his set-back point back as it stood when the walker came into it on the way out: its sand at that level, and what falls or breaks there standing again, to fall again as he goes; in the bridge room the bridge whole, the four blades hanging again and falling into the shaft again before he reaches each. Rooms behind him stay as they are, and what he did on the way in stays done. The sand of a room behind his set-back point does not catch him while he stands at or beyond that point; if he goes back past the point, it catches him as before. His set-back point is that of the room furthest toward the way out that he has come into: a room counts as come into when he passes its point going out, it is set as he passes that room's point going out, it never moves back, and where he stands when he is caught does not change it (the manager's call, Dec 2, 2026; `kit/02-SUBJECT.md`, How danger works). At the start of the escape the room is the first one, the burial chamber. In each room of the escape three scripted walkers are run. One stops: he is caught and set back to that room's point. One turns back: he is caught and set back to that room's point. One keeps moving toward the way out at a quarter of `walk.walkSpeedMps`: he is never caught and never shut in. On the span of the bridge a walker who stops or turns back falls with the stone and is set back to the doorway on the far ledge. A quarter is the test's number, not one the build tunes, and it does not weaken the rule: a slower walker who is caught is a fault too. For each doorway between two rooms of the escape (five here), one list passes the point of the room beyond it, turns back past that point into the room behind and stops there: he is caught and set back to the point he had passed, and the room of that point is as it stood when he came into it. In the escape any fall into the shaft is a catch like the others: he is set back to the point the state keeps. In one more list a walker who has passed the hall's point turns back and steps off the near ledge where the span was: he is set back to the hall's point | The walker is anywhere but the start of that one obstacle (`danger.setBack`); in the escape the obstacle is the room of his set-back point, wherever the sand catches him; something done before the obstacle is undone; a tool is gone from the walker; the flash is not `danger.flashSeconds` long; any state that ends the walk; in the escape, a walker who keeps moving toward the way out is caught, however slowly he goes; a walker who stops or turns back in a room is never caught; the sand of a room behind his set-back point catches a walker who stands at or beyond that point; a walker caught after he turned back through a doorway stands anywhere but at the point of the room furthest toward the way out that he has come into; after a set-back in the escape the room of his set-back point is not as it stood when the walker came into it on the way out, or a room behind him has changed; anything that falls (a king, a column, a ceiling block, a blade) lands on the walker or closes the way; the tomb front shuts the walker in; the walker is caught outside the tomb doorway |
| Places start in the state before the walker acts | Phase 2 on stand-ins, then for each unit as it lands | The state at the tick the walker first enters each area, from the route list of `npm run walk` (settled point SP1) | Any of these is not so at first entry: the torch, the pry bar and the sun disc are in the open crate and the torch is unlit, the door seal is under sand, the slab is up, every fire inside the tomb is unlit, the chest in the treasury is shut and its wall is under dust, the key is on its pedestal, the lid is on the sarcophagus, the mask is on the body; a picture's state that cannot be reached by doing what the route asks |
| No tool can be lost | Phase 2 | `npm run walk` with lists that drop or throw each tool, and each thing of `messages.neededLater`, into every place the walker cannot reach that it can be carried to. The known places are those of `messages.unreachable`: down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape. The doors of the tests are a dropped slab of the key room and the fallen tomb front. In the escape a thing that has gone under the rising sand counts as out of reach whatever the depth: nobody is asked to stop and feel for it. A thing cannot be reached when it rests where the walker's hand cannot get to it from the floor he is allowed on; the places named are the known ones, not the whole rule, and a thing left where the walker can no longer go is out of reach by the rule itself (the manager's call, Dec 2, 2026; `kit/02-SUBJECT.md`, The pick-up messages). In this project the brush is in `messages.neededLater` too: it is on the walker's belt from the start, so it has no start message, and it is dropped and thrown like the rest. The door seal cannot be brushed clear without it (SP10). It reads where the thing is after `messages.returnSeconds`, and that no dropped words show for it meanwhile: a thing that cannot be reached gets no dropped words, and words already showing for it go at once. A thing that comes back to a hand takes the hand that held it, or the other if that one is full. If both are full, the hand that held it gives way: what it holds goes to its own `returnsTo`, or is let fall if it has none, and the thing takes that hand. If that hand holds the torch or the mask, the other hand gives way instead, in the same way, and the thing takes the other hand. Neither the torch nor the mask is ever let fall by this rule. It stays in the hand, with no grip asked of the walker, until that hand next closes and opens. For such a thing the lists are run with the other hand free, and with both hands full each way round. For the mask: the hand that held it holds the pry bar and the other the torch (the pry bar goes to the loop on the belt and the mask is in its own hand); the hand that held it holds the torch and the other the pry bar (the pry bar goes to the loop, the mask is in the other hand, and the torch stays where it is). For the torch: the same two lists with the mask in the torch's place. After any set-back in the escape the mask is in the walker's hand, wherever it was. Two things are not lost tools. The sun disc stays in the slab of the door seal and goes down with it (SP15), and nothing later on the route asks for it. The pry bar jammed into the gears of the key room comes free once both slabs have lifted and locked open, and the walker takes it back (SP16); the check reads that the bar can be taken then and rides where `hands` says when the walker goes on | A thing is not back at its `returnsTo` (the torch in the walker's hand, lit if it was lit, and the mask in the walker's hand, each by one rule: the hand that held it, or the other if that one is full; the pry bar in the loop on the belt; the sun disc and the key in the satchel on the left hip; the brush on the belt); the mask comes back to the ground and not to a hand; a hand holds two things; the torch or the mask is let fall by this rule; a thing that comes back to a hand is in no hand after it; dropped words show for a thing that cannot be reached; a thing that came back to a hand leaves it before that hand next closes and opens; after a set-back in the escape the mask is not in the walker's hand; a tool rests outside the walker's allowed floor (the `path` view) for longer than that; a state from which the route cannot be finished; the pry bar cannot be taken back from the gears once both slabs of the key room have locked open (SP16) |
| The way forward stays shut until the tools are picked up | Phase 2 | `npm run walk` with one list for each tool left behind, and one list for each tool picked up and then let go within reach on the way (and one for the brush let go on the way), walked to the door seal at the tomb front. It reads which words show there: the `leftBehind` words for a tool never picked up; the `dropped` words, at reading distance, in the direction of the thing, for one picked up and let go; for the brush, its `dropped` words the same way (the manager's call, Dec 2, 2026; `kit/02-SUBJECT.md`, The pick-up messages). One more list has all three: the torch stands in the iron holder at the door seal while both hands turn the sun disc. The disc turns, and no words show for the torch: the torch standing in the iron holder at the door seal is with the walker (`messages.wayForward`) | The sun disc turns in the seal, or the slab moves, while the torch, the pry bar or the sun disc is neither in a hand nor in the place where it rides (`hands.items`, `ridesAt`); the message that names the missing thing and where it was left does not show (`messages`); the `leftBehind` words show for a thing that was picked up and let go, or no words show; the sun disc will not turn, or words show for the torch, while the torch stands in the iron holder at the door seal |
| No message is fixed to the screen | Phase 2 | The scene and the `messages` view: every message is a thing in the world with a place. Two frames of the same tick are drawn with the head turned two ways | A message sits at the same place in both frames; a message is a child of the camera; any words are drawn over the picture by the page while the walker is in the world |
| Light comes from a thing | Phase 3, then for each unit as it lands | The `light` view and `parts/PARTS.json`: every light, live or baked, carries the id of a part that can be found in the world (the sun and the sky outside, the roof hole in the hall of pillars, a doorway, a brazier, a wall torch, an oil trough, the oil basin and gutter at the bridge, a fire bowl, the walker's torch, the camp's oil lamp, which is the one fire that burns on arrival, and at night outside a moon high overhead with the stars) and belongs to one group of `look.lightGroups`. Each judged view is drawn again with every one of those parts switched off | A light with no part or in no group; a judged view that is not black with every source off; any fill or ambient light that no part explains |
| Every room is dark until one of its fires is lit | Phase 3 on `gallery`, then for each unit inside the tomb as it lands | The `fires` view and the state at the tick the walker first enters each room inside the tomb. The room's test view is drawn in that state with the walker's torch taken out | A fire inside the tomb that burns before the walker lit it, the ramp brazier among them (SP14); a fire bowl on the far ledge of the bridge lit by anything but the oil gutter from the basin the walker lights (SP14); a gallery torch that catches without the walker's touch (SP18); the walker's torch first lit anywhere but at the oil lamp on the camp's map table (SP14); a lit surface in that frame that is not lit through an opening `world/layout.json` gives, which are the roof hole of the hall of pillars and the doorway at the top of the ramp (SP17); a room whose picture state cannot be reached by lighting its fires |
| Determinism | Phase 2 | `npm run determinism`: a take recorded twice; one frame drawn alone, in a run, and in a different order; a search of the source | The two takes differ; the frame differs by one byte for the same take and tick; `Math.random`, `Date.now` or `performance.now` in anything that reaches a pixel or a decision |
| Nothing on screen is a health bar, a score or a menu | Phase 2 | The config (`danger.healthBar` and `danger.gameOver` are false), the state, and a list of everything drawn while the walker is in the world, in `live` and in `capture` | Anything drawn that is not a part in `parts/PARTS.json` or a message in `messages`; a bar, a counter, a number, a crosshair, a button or a menu over the picture; a state named for health, lives, points or a game over |
| The film is at most `film.maxSeconds` | Phase 1 on the rough cut, Phase 6 on the preview, Phase 7 on both final cuts | `ffprobe` on each file, and the cut list | The With Prompt cut is longer than `film.maxSeconds`; the body is longer than `film.bodySeconds`; the frame count is not the length times `film.fps`; the nine moments are not in the order of `film.moments` |
| No file over the limits | Every commit, and `npm run hostcheck` | The tracked files and the clean build in `dist/` | A shipped file over `repo.hostedFileMaxMb` MB; a tracked file over `repo.maxFileMb` MB |

### Measures

Run the measures for the unit being judged. Record measured results separately from reviewer opinions. When a measure fails, log what it found and investigate the cause; don't change the work just to improve a number.

Every measure is read by code from the scene, from `world/layout.json` or from unmarked files. Nothing is drawn on a picture or on a render to measure it (`AGENTS.md`, Blocked turns).

| Measure | Pass line | What it catches |
| --- | --- | --- |
| Patches of each test still against the same patches of its picture (`quality.measures.patchesPerView` each) | No pass line. It falls or holds from round to round; a rise is explained in the log | Light that drifts bright or even; colour that drifts |
| Sizes and places in the scene against `world/layout.json` | Every difference is listed. A size that differs from the layout is a fault (settled point SP4) | A room, a thing or a creature of the wrong size or in the wrong place |
| Texture detail in the `texels` view, from each test view and from the nearest point the performer's path comes to a surface. | `quality.measures.texelsPerPixelMin` texture points per pixel, or more, on everything in a judged view | Blurry where it should be sharp |
| A creature's feet, at every tick of its clip | No planted foot moves; no leg fails to reach its step; nothing passes through the floor or a wall. The largest slide is recorded beside the planning test's (under 0.001 mm on a grey rig, MEASURED Dec 1, 2026, `spikes/creature-motion/RESULTS.md`) | Feet that skate; legs that stretch or float |
| A creature's timing | Recorded each round: which legs land on the same tick; whether left and right are mirror copies; whether two strikes of a take are the same | Unison and mirror motion, the first things that made the planning rigs read as puppets |
| The performer's path, over each clip and over `whole.film` | The rules in `performer`: the head starts a turn before the body; every turn eases in and out; no reach is a straight line or at a constant speed; no two reaches of a take are the same | A walk that reads as a camera on a rail; hands that move like a machine |
| The length of the performer's whole unhurried play of the route, every stop and the treasury (`treasury`) included. Read in Phase 2 on the blockout from the input list of the performer's first whole take (`npm run walk` reports the length), and again in Phase 6 | At least `walk.minPlayMinutes`, the manager's call (Dec 1, 2026), resting on Brandon's words of 2:58 PM ("at least 10 or 15"). Recorded beside `walk.measured`, which is what `world/layout.json` gives for the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes`. Here `wholeSeconds`, 514 s, is 294 s of walking and 220 s of planned stops, with the treasury in; with the escape run it is 459 s. That is about 86 s short of the 600 s of `walk.minPlayMinutes`, and about 141 s short with the escape run (MEASURED from `world/layout.json`). So a play of that length is an unknown with its own test and its own fallback: the eleventh row of `method.unknowns` ("A whole play of at least walk.minPlayMinutes minutes"). If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. A short play holds no gate: the phase's other checks decide whether the phase is done, and the build goes on. The manager answers by addendum | A walk shorter than he asked for |
| The hands and the tools, at every tick | No finger inside a tool; a tool does not jump when it is taken, hung or put back; a tool that is not held rides where `hands` says | A tool that floats, snaps or passes through the hand |
| The fires, at every tick | The fires shown lit in the `fires` view are the fires the state says are lit, no more and no fewer; the light of a fire starts on the tick it catches | A fire that burns and lights nothing; light before the fire; a fire that goes out on its own |
| The pick-up messages over a scripted walk | Each message is inside the view, turned to the walker, in front of everything near it, sized to read at `messages.readDistanceM`, and drawn as `messages.look` says; no line lies across another thing the walker must take; the times in `messages` hold | Words nobody can read; words through a wall; a message that never goes; a panel, a box or a card behind the words |
| Frame time per tier | Recorded for every tier. The rough tier is aimed at `budgets.rough`. That aim is STATED, the result is recorded, and it is not a gate | A world too heavy to walk live |
| The shipped site | `budgets.site`, `repo.hostedFileMaxMb` | A site that will not deploy or load |
| Sound | `mix`; `kit/12-SOUND.md`, 6. Checks that need no ears | Clipping, a sound of the wrong length, a sound out of step with its cause |

### Deliverable checks

At the phases named in the build order, verify that the expected files or live versions exist and match the current build. Record the evidence or the missing item.

- At every gate: what the phase's "Brandon receives" line names (`kit/08-BUILD-ORDER.md`) exists, carries its name from `export`, was made from the commit in its record, and was attached to a delivered message. A video has frames equal to its length times its rate, opens on a phone (H.264, AAC), and carries sound when its take has sound.
- From Phase 2 on, after every publish: the live address opens signed out in a fresh browser and a still is kept (`kit/05-ARCHITECTURE.md`, Hosting and the live address).
- Phase 1: the rough cut is at most `film.maxSeconds`, shows the nine moments in order, and the question for the prompt text is in the same message.
- Phase 3: the look-sample unit beside its pictures (`gallery.look` beside `LOOK`, `gallery.test` beside its scene picture), its clip and the human-motion test clip exist and were delivered (Review stop 1). No stand-in shows in any of them (Machine checks, the Stand-ins row).
- Phase 5: `audio/LEDGER.csv` adds up: every kept file has a row, the rows sum to the total, and the total is at or under `elevenlabs.cap`. `CREDITS.md` carries every line `ASSETS.md` asks for. The `REVIEW` block of stop 2 is delivered, or the stop is owed as `kit/08-BUILD-ORDER.md`, Phase 5, says.
- Phase 6: the whole-film preview, the freeze logged with its commit, and one still of every unit at its test view beside its picture with its number, taken on the frozen commit (Review stop 3). A unit whose test view stands at no picture's camera ("None" under Beside in the table of Judged views: `scorpion` and `hands`) is shown as its still beside its look targets, marked "look targets: what this was made from", not as a camera match. The mark is in the words that go with the pictures, never drawn on a still or on a picture (`AGENTS.md`, Blocked turns).
- Phase 7: `kit/09-QA-GAUNTLET.md`.

### Sound checks

Check files, cues and sync where applicable. Direct listening and measured results are separate evidence. See `kit/shared/HOUSE-RULES.md`, Music and sound. This project has no voice.

Nobody in the build can hear. Direct listening is Brandon's: the clips of the model test, which go to him once, marked A and B, in the first status after they are kept; the whole first pass of the sound list on the model in use at Review stop 2, with the model test again beside it and which clip was which; and the mix in the whole-film preview at Review stop 3 (`kit/12-SOUND.md`, 9. What Brandon hears). What the build can prove:

- Every kept file passes `kit/12-SOUND.md`, 6. Checks that need no ears, and has its record.
- In a clip, every sound event of the take starts within one frame of its cause.
- Every sound comes from the place of the thing that makes it: the state gives each event a part in `parts/PARTS.json`.
- The ledger adds up, as the Phase 5 line under Deliverable checks says, and the cap is not passed (`kit/12-SOUND.md`, 5. Spending; house rule 17).
- No file of generated music and no voice file exists (`elevenlabs.musicGenerated`, `elevenlabs.voice`).
- No pick-up message makes a sound: no sound event of a take has a message as its cause. Cues U01 and U02 stay in `sound/cues.json` and are not bought while `messages.look` is floating words. They have no file and no row in `audio/LEDGER.csv`, and their credits stay unspent.
- The clips of the model test went to Brandon once, in the first status after they were kept, marked A and B, with no model name, and were not put on the `Decision needed:` line. No paid call was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`). The model test, row 1 of `elevenlabs.order`, was bought first, on both models; rows 2 and on followed it at once on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and no row waited for Brandon to choose a model. Where a clip on the model in use failed a check that the other model's clip passed, one `FOR THE MANAGER:` line says so, and buying went on. If Brandon named a model in the build chat, his words are logged under "Notes from Brandon" with one `FOR THE MANAGER:` line, no config was edited, and nothing more was bought on rows 2 to 5 until the manager's addendum. Five keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` (`kit/12-SOUND.md`, 5. Spending). No file was remade for pay more than `elevenlabs.paidRetries` time.

A check that needs ears is recorded as `UNKNOWN until Brandon has listened`, never as a pass.

## Freshness

Keep the source revision with each still, clip and measure. When a shared change can affect a previously judged unit, compare fresh evidence with the kept evidence. Record any regression on the carried fault list; no fixed number of fixes applies. A change to `look` in the config, to the look settings in `src/core/` or to `src/world/` can affect every unit. A unit that is `Accepted by Brandon` may not be changed by one: The critics, Until the sets exist.

## Judged views

Each unit has one fixed test view, `<unit>.test` in `views`: the camera of its first scene picture, taken from `world/layout.json`. The two exceptions are `scorpion.test` and `hands.test`, below. It is judged as a still and as a clip. The look-sample unit has a second view, `gallery.look`: the camera of `LOOK`, taken from `world/layout.json`, judged as a still beside `LOOK`, because `LOOK` is the only key. The whole piece is the view `whole.film`. Rule 29 asks for four fixed stills and one fixed clip a scene; one test view a unit is the manager's call for this project (Dec 1, 2026), and the compare stills below carry the rest.

A camera whose match to its picture is weak or fails is still the view's camera. What that picture is not a target for is listed in `world/layout.json` under `differences` and in `kit/06-ASSETS.md`, Settled differences.

Tiers and sizes for judging:

- A judged still is always made at the film tier, at the size of the picture it sits beside, read from that picture's file. Most are 2720x1530; `S13` and `S13b` are 2752x1536. A judged still with no picture at its camera ("None" under Beside in the table below) is `formats.captureFovDegrees` wide and is made at `formats.sceneStill`. The pictures named as its look targets are what the critics read for the look of the thing.
- A judged clip is `quality.clipSeconds` long and follows the performer's path through the unit. It is made at the preview tier and `formats.preview` in working rounds, and at the film tier for the record round and when it is shown at a review stop (the planner's call, Dec 1, 2026).
- `whole.film` is always made at the preview tier and at `formats.preview`.
- A still is taken in the state its picture shows, which is the state after the walker has acted there (settled point SP1). The state before it is checked by the machine checks, not by R1.
- `gallery.look` is taken at the same tick as `gallery.test` (the planner's call, Dec 1, 2026): one tick fixes the state of the world for both stills, so they show one state from two cameras. The walker's hands and tools are not drawn in them. The carried light is placed for each still at that still's own camera: at the flame of the torch as a walker standing at the camera's place in plan holds it, in the hand `hands.items` gives for the torch, lifted to light the way. The builder records the tick and the place of the light in `kit/PROGRESS.md`. A still's take need not be the film's take (the manager's call, Dec 2, 2026).
- The state at that tick, in this project, as `S08` and `LOOK` show it: the six torches on pillars 2, 3 and 4 of both sides are lit (z -77.35, -80.85 and -84.35), the other ten are dark, the far end is black, and the scorpion is still in its end bay and not seen. MEASURED by the manager: the layout's sixteen fire points were drawn through the camera of `S08` and laid beside the picture; the builder checks it in the scene and logs it. The scorpion comes out when the torch on right pillar 7 is lit, and the performer's path lights left 2, right 3, left 4, right 5, left 6, right 7, then the fight, then left 8 and right 9: so the take of these two stills is not the film's take (the manager's call, Dec 2, 2026).
- A low view is a test view whose camera stands more than 1 m below the walker's eye, which is the floor plus `walk.eyeHeightM` (MEASURED from `world/layout.json`; the manager's call, Dec 2, 2026). This project has none. Every test view is judged by every critic, as any test view is. That includes the raised one, `burial.test`: the camera of `S10` stands 3.1 m over the floor.
- No unit is passed on a still alone.

Compare stills (the planner's call, Dec 1, 2026). They are made with `npm run compare`, are used by R1 only, and are not further views in `views`:

- A unit with more than one scene picture gets one compare still from the camera of each further picture, taken from `world/layout.json`.
- A thing with a sheet (`T-A` and on) gets a still of the thing alone on plain grey, laid out as its sheet.

| Unit | Views | Beside | The clip, along the performer's path |
| --- | --- | --- | --- |
| `camp` | `camp.test`, the camera of `S01` | `S01` | The map read; the torch, the pry bar and the sun disc taken from the open crate, each message going as its thing is taken; the torch lit at the oil lamp on the map table |
| `front` | `front.test`, the camera of `S02` | `S02` | The sand brushed off the door seal, the disc fitted and turned, the slab grinding down |
| `ramp` | `ramp.test`, the camera of `S03` | `S03` | The brazier lit with the torch, the raised stone pressed with the pry bar, darts crossing, a wall torch lit |
| `pillars` | `pillars.test`, the camera of `S04` | `S04` | The oil lit and the fire racing round the hall, a mirror turned, the beam jumping to the seal |
| `treasury` | `treasury.test`, the camera of `S05` | `S05` | The chest pried open, the small scorpions scattering, the wall brushed clear |
| `bridge` | `bridge.test`, the camera of `S06` | `S06` | The torch touched to the oil basin and the fire running along the wall to the two bowls, the chain pulled, the bridge swinging into place, steps timed between two blades |
| `keyroom` | `keyroom.test`, the camera of `S07` | `S07` | The key lifted, both slabs dropping shut, the ceiling coming down, the pry bar jammed into the gears with the spike tips just above the walker's eyes, both slabs lifting and locking open, the pry bar taken back |
| `gallery` | `gallery.test`, the camera of `S08`; `gallery.look`, the camera of `LOOK` | `S08`; `LOOK`; `S09` by its compare still; `T-D`, `T-E` | The wall torches lit one after another by the walker's touch and the gold faces coming out of the dark |
| `burial` | `burial.test`, the camera of `S10` | `S10`; `S11` by its compare still; `T-F` | The oil lit, the key turned, the lid pushed aside with both hands, the mask lifted |
| `escape` | `escape.test`, the camera of `S12` | `S12`; `S13` and `S13b` by their compare stills (cameras `13a` and `13b` in `world/layout.json`). Camera `13b` stands 6 m inside the canyon mouth, and the compare still of `S13b` is taken from that camera, not from the walk's last point at the mouth itself. Where the camp's things stand in `S13b` is not the target: `S01` and the layout win | The run through the falling gallery; out into the canyon as the carved front slumps and its doorway chokes with blocks and sand, dust rolling low over the sand, under pale cool light from high above (`S13`); the last view from just inside the canyon mouth over open sand to the camp, the oil lamp on the map table its only warm light, under the stars (`S13b`) |
| `scorpion` | `scorpion.test`, at the walker's eye height on the centre line of the gallery aisle, 7.5 m from the scorpion, see below | None. `S09`, `T-G` and `T-H` are look targets for the animal | It comes out of the dark end bay at the far end of the gallery to within striking reach of the walker, spreads its claws, lifts its tail, strikes, backs from the torch, is hit, and falls |
| `hands` | `hands.test`, see below | None. `T-A` and `T-B` are look targets for the torch and the pry bar. `T-C` is judged by its still on plain grey and in this clip | The torch lit, set in an iron holder and taken back; the pry bar used and hung on its belt loop; and, taken at the tomb front, the sun disc taken from its satchel and set in the door seal. The builder records where each part of the clip is taken |

- The whole piece: `whole.film`, the whole-film preview, from Phase 6 on. It is at most `film.maxSeconds` long.
- `keyroom.test` is taken in the state `S07` shows: the ceiling slab 0.7 m down with the far door shut, the last moment before the catch (the manager's call, Dec 2, 2026).
- `scorpion.test` is not the camera of `S09`. It is a view at the walker's eye height (`walk.eyeHeightM`) on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion, which is the distance `S09` shows it at, at the tick the scorpion has come out of the dark end bay and stands whole in the torchlight. `S09`, `T-G` and `T-H` are the look targets for the animal (form, plates, gold, scale against a king's plinth), not for where it stands. The builder places the view and records the place and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder". The still has no picture at its camera, is `formats.captureFovDegrees` wide and is made at `formats.sceneStill` (the manager's call, Dec 2, 2026). At a review stop its still is shown beside its look targets. In the fight the walker stands at the path point `world/layout.json` gives for it, [0, -3.5, -96.0]; the scorpion comes out of the end bay to within striking reach of that point, not onto it. The set-back point is unchanged: the gallery door from the key room.
- `hands.test` has no scene picture. It is the walker's own view, at the walker's eye height (`walk.eyeHeightM`), of both hands with the torch and the pry bar held up, taken in the look-sample unit on the performer's path, in that unit's light: in the gallery with the torch lit. The builder places the view and records the place and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder" (the manager's call, Dec 2, 2026). The still has no picture at its camera, is `formats.captureFovDegrees` wide and is made at `formats.sceneStill`; `T-A` and `T-B` are its look targets. At a review stop its still is shown beside its look targets. The sun disc is set in the door seal long before the gallery (SP15), so it is not in this still: `T-C` is judged by its still on plain grey and in the unit's clip, whose sun-disc part is taken at the tomb front. What the walker's own hands and arms look like is settled by no picture. The planner's call (Dec 1, 2026): plain bare hands in the look of the pictures' period, no gloves unless a picture shows them, pending Brandon's eye at Review stop 1.
- A view no picture shows (`kit/02-SUBJECT.md`, Views no picture shows) is judged for its make against the pictures of the same unit and against `LOOK`. Its working picture guides the build. It is never a critic target and is never shown to Brandon as approved.
- While the build team is still changing things [quality-bar.md, rule 51], the fixed test views are the `<unit>.test` stills. A number from a film shot counts only after the freeze [quality-bar.md, rule 52].
- A place is never a stand-in in anything Brandon is asked to judge. A status may show a stand-in, named as a stand-in. A review stop never shows one (`AGENTS.md`, What matters most; Machine checks, the Stand-ins row).

See `kit/shared/quality-bar.md`, rules 28–37 and 51–53.

## Packs

Use neutral file names, consistent formatting and full-detail crops where they show a fault. Send files, not repo access. Keep the key to the names private until the reviews are in. No picture in a pack is larger than the largest a reviewer sees unscaled (measured in Phase 0); a larger still goes as crops. Nothing in a pack carries a grid, cells, numbered squares, rulers or lines. A fault is shown by a plain crop and its place is given in words (`AGENTS.md`, Blocked turns).

## The critics

See `kit/shared/quality-bar.md`, rules 28–37. Use the prompts below to find faults, not to create extra pass scores.

MEASURED at planning (Dec 1, 2026): `studio-workflow` at commit f3d58b2 has no `anchors/` folder. The Delivered and Sent back pictures of rule 28, the held-out pictures of rule 37 and `anchors/SENT-BACK.md` of rule 44 do not exist.

Phase 0 looks again at the newest commit.

- If the folder is there: copy it to `kit/anchors/`, ask the manager in one line which four and four this project uses, run the test of rule 37, and score by rules 28 to 36 as written.
- If it is not there, which is expected: rule 37 says what to do. Say so in the first status, and until the sets exist use rule 35 and Brandon's eye. The rest of this section is how this project does that. It is the planner's reading of rule 37 (Dec 1, 2026), as the VR Poker kit has it.

### Until the sets exist

The number a unit carries:

- A score is made by ranking a still among the comparison pictures [quality-bar.md, rules 31 to 33]. Without them the scale cannot give a 7 or more, so no unit is given more than 6.
- So the build cannot show that the first row of `method.unknowns`, "Large organic places at a score of 7 or more", is met: only Brandon's word at Review stop 1 passes it. If he says no there, his notes are logged as severe faults and worked, and the stop is delivered again; the manager rules narrower views, or asks him once for paid scenery; Phase 4 goes on meanwhile (`kit/03-METHOD.md`, The places).
- A unit with a stand-in anywhere in it is recorded 4. A unit with no stand-in and an open severe fault is recorded 6 [quality-bar.md, rule 35]. Rule 35 gives these as ceilings; with no scale to rank a unit lower, the ceiling is the number recorded (the planner's reading, Dec 1, 2026).
- A unit with no stand-in and no open severe fault is recorded `6, clear`. This 6 is not a score from the scale. It is the planner's stand-in (Dec 1, 2026), so that a status always carries a number and the number never reads as a pass.
- `clear` means the reviewers have nothing severe open against the unit and it is waiting for Brandon's eye. It does not mean the unit is weaker than his finished work; nobody has been able to measure that. Its open major and minor faults stay on its list and are still worked.
- Every status that gives a number says in one line that the 6 is a stand-in and not a pass.
- The project's score is the lowest unit's number, as always [quality-bar.md, rule 3]. The units are the twelve in `units`: `camp`, `front`, `ramp`, `pillars`, `treasury`, `bridge`, `keyroom`, `gallery`, `burial`, `escape`, `scorpion` and `hands`.

What `clear` does, and what only Brandon's word does:

- A rule that moves work on when a unit "reaches 7" or "reaches the bar" is read as "is `clear`": rule 50 (the quality team spreads from the look sample, `gallery`, to every unit) and the phase gates of `kit/08-BUILD-ORDER.md`.
- A rule that finishes something is not met by `clear`: rules 4, 13 and 14, and every line of the shared "Never". A `clear` unit is not finished, not complete and not a pass.
- Only Brandon's word finishes a unit. When he says in his own words that it looks good, write `Accepted by Brandon` beside it, with his words and the date [HOUSE-RULES.md, 3c]. No more quality work is done on it. His eye is given its chance at the review stops.
- House rule 3c was written for a whole film and is marked there as general "to be confirmed by Brandon". Using it unit by unit is the planner's reading (Dec 1, 2026).
- A change to something shared (`look` in the config, the light, `src/core/`, `src/world/`) made after a unit is accepted may not change that unit. Compare fresh evidence with the kept evidence (Freshness, above). If the accepted unit has changed, put the change back or narrow it until the unit is as it was.

Working the units:

- Which unit is worked on first: one with a stand-in; then the most open severe faults; then the most open major faults; then the one furthest from its picture by R1. Between two that are equal, the order of `AGENTS.md`, What matters most, decides: the places first, then the film looking played by a person, then the creatures.
- A gain, for rules 16 and 17, is what rule 16 says: a higher score or fewer open severe faults. This is the one place the kit says it. Here a higher score can only be the step from 4 to 6 when the last stand-in goes. After that, a gain is fewer open severe faults.
- Rules 16 and 17 run as written, but for one thing in rule 17: when Brandon is asked (the next line). Two rounds in a row with no gain: change how the unit is made (`kit/04-LOOK.md`, 10. The ladder; `kit/03-METHOD.md`, The fallback chain). In a `clear` unit the change is aimed at its open major faults; a part with no open fault is not remade.
- Two more rounds with no gain after that change: the unit is `parked`. The next status says in one line that the unit is parked and shows it beside its picture (beside its look targets, marked so in the words that go with the pictures, if it has no picture at its camera). The question is not put on the `Decision needed:` line, which carries one question; it goes on a `FOR THE MANAGER:` line. Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing, when he is asked (the manager's call, Dec 2, 2026). Nothing waits for the answer.
- A unit is `parked` only then, after rule 17. Quality work moves to the next unit. It comes back to a parked unit when Brandon answers (rules 24 to 27, for that unit), when a note of his touches it [quality-bar.md, rule 43], or when a shared change has made it worse.
- When every unit is `parked` or `Accepted by Brandon`, the quality team stops and the quality clock stops with it [quality-bar.md, rule 7]. The next status says so. Rule 17 would come back to a parked unit "when the other scenes are done"; here that moment is this stop, because no unit is left that can show a gain. The hours left stay on the clock for Brandon's notes.

How it ends:

- Review stop 3 shows, besides the whole-film preview and the live address, one still of every unit at its test view beside its picture, with its number. A unit whose test view stands at no picture's camera ("None" under Beside in the table of Judged views: `scorpion` and `hands`) is shown as its still beside its look targets, marked "look targets: what this was made from", not as a camera match. The mark is in the words that go with the pictures, never drawn on a still or on a picture (`AGENTS.md`, Blocked turns). The build is frozen first (`kit/08-BUILD-ORDER.md`, Phase 6 · The whole piece and the film preview): the stills are taken on the frozen commit and the `REVIEW` block names it. The block says in so many words that approving stop 3 accepts every unit shown (`review.stops`, stop 3, `accepts`).
- His approval of stop 3, in his own words: write `Accepted by Brandon` beside every unit shown, with his words and the date. Approving stop 3 ends the quality work [HOUSE-RULES.md, 3c], and the hours left go unused and are reported as unused. That is meant.
- Notes from him in place of approval go on the fault lists as severe, in his words [quality-bar.md, rule 43], and are worked (`kit/08-BUILD-ORDER.md`, A review round). The freeze binds the teams and the critics, not Brandon: a note of his at stop 3 that changes a camera, the timing, the cut or the sound is worked as a review round, the freeze is then logged again on the new commit, and a new preview and new stills go to him.
- The quality hours used up first, with a unit not accepted: rule 15 applies as written. Run the quality check of rules 18 to 27. Its first and last lines are fixed. Its second line says in one sentence that the 6 is a stand-in and why.
- After the quality check is sent, the "Quality check:" line in `kit/PROGRESS.md` ends in `waiting`, so it is not sent twice; it ends in `answered` once Brandon's answer is logged. What the build team does while it waits, and when the wake-up is paused, is in `AGENTS.md`, Waits.
- Three waits in this build have no limit: the quality check, the wait for his answer, and the wait after a blocked turn. They are written in `AGENTS.md`, Waits, and are not restated here. The wake-up is paused only at these three. The manager brings Brandon's answer in his words; it cannot release a hold itself (`AGENTS.md`, The manager).

### The severity scale

See `kit/shared/quality-bar.md`, rules 38–45. `kit/FAULTS.md` is made by the builder in Phase 0 and holds one list a unit [quality-bar.md, rule 38]. Kinds added for this project [rule 40]:

- Looks like a game: a health bar, a score, a floating menu, anything arcade. His words: "it's not a video game. It's like an actual experience." (Dec 1, 2026, 3:23 PM MT)
- Moves like a machine: the performer or a creature. A straight path, a constant speed, a turn that starts and stops at once, two movements alike, two sides in step, a thing that is perfectly still when it should be alive.
- Light does not come from a thing: a room or a surface lit with no fire, lamp or opening to explain it. Here the things are the sun and the sky outside, the roof hole in the hall of pillars and the doorway at the top of the ramp, the fires the walker has lit, the camp's oil lamp, which is the one fire that burns on arrival, and the walker's torch (settled points SP14 and SP17). What an opening lets in follows the hour (the manager's call, Dec 2, 2026). On the way in it is the day's last light, group `openings`. In the escape it is night: the sun shaft of the hall of pillars and the mirror beam are gone, the roof hole lets in a pale cool shaft of moonlight, nearly straight down and weak beside the fires (group `night`; its thing is the roof hole), and the doorway at the top of the ramp gives only pale cool light at the threshold. For the night the thing is a moon high overhead, out of frame in both `S13` and `S13b`, with the stars as its soft light (the manager's call, Dec 1, 2026). Three lights the pictures leave out of frame each have a thing and a group, so none is a light with no group: the pale shafts of `S03` are the day's last light through the doorway at the top of the ramp, behind the walker (`openings`, on the way in only); the dusty light above the far door in `S06` is the light of the two fire bowls on dust and smoke (`fires`), and no shaft from above is built; the bright haze in the far doorway of `S12` is dust lit by the key room's wall torches and the gallery's torches (`fires`). The treasury's glints are gold catching the torch, never lights of their own. The groups in `look.lightGroups` are `sun`, `sky`, `openings`, `fires`, `torch` and `night`.

There is no list of faults from earlier projects to check by name [rule 44]: the file does not exist. Check each unit instead, before its first number, for each kind of rule 40 and for the three above, by name.

### R1 · Match

Compare the same views against their approved or pending pictures. Look for meaningful differences in design, light and composition.

- The targets. `LOOK` is the approved picture. A pending picture (`keysPending`) is used only as a pending target: what differs from it is listed and worked, and the fault's line says "against a pending picture". When Brandon's last look changes or drops a pending picture, every fault raised against it is read again against what he chose. A working picture is never a target.
- `LOOK` is not the target for its clean surfaces or for where its scorpion stands: `S08` shows the aisle empty, and `S09`, `T-G` and `T-H` show the scorpion (settled point SP13).
- A line under `differences` in `world/layout.json` (`kit/06-ASSETS.md`, Settled differences) reads "look target only for" a thing. For that thing the picture is a target for the look and not for where it stands or how large it is; the layout wins (settled point SP4). The lines are given to the reviewer as agreed, like the settled points, and are not faults.
- First question, each round, to two fresh reviewers: here is a target picture and an attempt at the same view; list what differs that a viewer would notice, largest first, under shape, colour, material, light, scale and mood. A settled point (`settled`) is given to the reviewer as agreed and is not a fault.
- Second question, to three fresh reviewers: here is a target and two attempts, marked A and B with nothing to say which is which, in random order; which is closer, for detail up close, for materials, for light, and as a whole picture. This shows which way a round moved, and it is logged. It is not a gain for rules 16 and 17, and it is never turned into a score.
- The reviewer is not told which pictures are pending. The log is.

### R2 · Jury (retired)

Do not run the old blind photo test. Use the shared comparison method above.

### R3 · Surface and detail

Check detail at delivery size. Look for unwanted softness, stretching, seams or inconsistent material. Use full-size crops of the test stills and of the nearest frames of each clip: gold, painted plaster, sandstone, sand, flame, bronze, the black armour of the scorpion, the torch and the pry bar. Also for this project: scattered pieces that visibly repeat; a seam where baked light meets the carried light; a surface that is clean where the pictures show it worn, wet or dirty.

### R4 · Motion

Check clarity, continuity and timing in motion or during use. From the clips, by a reviewer that can watch video; if none can, from sheets of frames in a row, and the status says the motion was not watched [quality-bar.md, rule 32]. For this project also: fire that loops visibly or lights nothing; gold whose reflections do not move with the flame; sand that pours in steps or stops in the air; fog, dust or haze that slides with the camera, pops or bands; pieces that fall through the floor or through each other; the flash and the set-back.

### R4 blockout · Early layout only

Check framing, movement, pacing and use before judging finish. At Phase 2: the route against `world/layout.json`, the whole walk on grey stand-ins from start to end, whether each obstacle can be read before it catches the walker, the grey creature walking, and the first motion test clip.

### R5 · The whole

Check that the parts feel like one product and that nothing important is lost between them. On `whole.film`: do the places look made by the same hands, under light that carries from one to the next; do the nine moments come in the order of `film.moments`; can a viewer who has read nothing say what happened; does anything read as a game.

### R6 · Scroll stop

Check what the opening shows and whether it gives a reason to keep watching. Run on the first seconds of each cut, With Prompt and Without Prompt, at phone size: on the rough cut in Phase 1, on the preview in Phase 6 and on the final cuts (`kit/01-BRIEF.md`, Rules for the opening).

### R7 · Compression

Check the delivered encode for detail loss, banding and blocky areas. Run on `whole.film` and on both final cuts: banding in the dark ends of the halls, the smoke and the night sky; blocks in the blowing sand, the flames and the dust of the collapse. These are fixed in the picture first (`kit/04-LOOK.md`, 7. Grain and banding), then in the encode.

### R8 · Interface (the pick-up messages, the hands, the set-back)

Check legibility, focus, layout, feedback and whether someone can use it without help.

- The look of the messages is `messages.look`: floating words. Plain serif letters in warm white with a soft dark shadow behind them, and nothing else: no panel, box, tag, card, underline, arrow, glow or icon. It is the manager's pick from the design study (Dec 1, 2026), shown to Brandon at 11:50 PM MT, who answered at 11:51 PM MT: "These look great!" His eye can still change it. The study picture is `references/drafts/design-studies/Desert Tomb Expedition - DS Message 2D Floating Lettering - 2720x1530.png`. A study picture guides the look and is not a critic target.
- Reading the messages: a fresh reviewer gets stills of every message in `messages.items`, of a dropped-tool message and of a left-behind message, from the walker's eye at `messages.readDistanceM`, at the rough tier, once as the desktop draws it and once as the headset emulator draws it, each against the brightest and the darkest place that message can stand in. It writes down what each says. A wrong or missing word is a severe fault. The test is first run in Phase 2, where it sets the letter size, and again whenever the letters, the shadow or the light of the place they stand in changes.
- If the letters cannot be read against a bright place, the fix is the same letters with a stronger shadow, never a card.
- A line that lies across another thing the walker must take is a fault. Where two things are close, the line moves to the free side of its own thing.
- A message makes no sound. A sound that starts when a message shows or goes is a fault (`kit/12-SOUND.md`, 8. In the world).
- The hands: a fresh reviewer gets the `hands` clip and is asked what is held in each hand, where each tool goes when it is put away, and whether anything jumps, floats or passes through a hand.
- The set-back: a fresh reviewer gets a clip of each set-back with no explanation and is asked what just happened, where the walker is now, and what it would do next. Any answer but "I was caught and put back at the start of this" is a fault. So is a flash that reads as a crash, a cut or a loading screen.
- Use, at Phase 6: a fresh agent that has only the live address walks the route with mouse and keys, with no help beyond what the page and the messages give. Where it gets stuck is a severe fault.
- Anything a reviewer calls a menu, a meter or a score is the fault kind "Looks like a game".
- The page around the world: `kit/02-SUBJECT.md`, The app.

### R9 · Alive (the creatures and the performer)

Does it move like an animal. Does it look played by a person. A fresh reviewer that can watch video gets the clip with no sound and no notes. If no reviewer can watch video, use sheets of frames in a row with the take's notes hidden, and say so in the status.

The creatures (unit `scorpion`, and the small ones wherever a clip shows them). The starting point is the planning test: grey rigs written in code with no surface, a scorpion at 5.6 and a spider at 5.3 of 10 by the tester's own eye from frames, no action at 7, both read as a puppet (`spikes/creature-motion/RESULTS.md`, Dec 1, 2026; `kit/03-METHOD.md`, The creatures). The questions:

- What animal is this, and how heavy is it.
- What is it about to do, and at what second can you tell. The scorpion's tail lifts before each strike. A viewer should have time to step back.
- Which legs move together. Do the left and right sides copy each other. Does any foot slide.
- When it holds still, is it alive: a tremor, mouthparts or claws working, a foot planted again.
- Do the tail, the abdomen and the claws follow the body late, or move with it as one block.
- When it is hit, does it bend and stumble, or is it shoved like a box.
- Are any two strikes the same. Does each action have its own timing.
- Does the scorpion back away from fire a step at a time, or slide. Does dust rise at each foot as that foot lands. Do the claws open and spread before it comes on.
- When it falls, does it go down with weight and settle, or stop. The small ones: do the small scorpions and the scarabs sit still until the light reaches them, then scatter away from it, each a little differently.
- Does anything make it look like a puppet, a toy or a machine, and at what second.

The performer (every unit's clip, the human-motion test clip, and `whole.film`). The questions:

- Is a person playing this, or is a camera being moved. Which, and at what second can you tell.
- Before each turn, where is the person looking. Do the eyes and head go first and the body follow.
- Do turns ease in and out. Is there a small rise and fall with each step.
- Does the person stop to look at things, and for how long.
- Do the hands reach in curves and settle, or travel straight and stop dead. Are any two reaches alike.
- When something heavy is lifted (the sun disc in two hands, the lid of the sarcophagus, the gold burial mask), does its weight show.
- Is there a stumble, a fumble or a mistake put in to look human. That is a fault too: he asked for "fluent smooth with style", not for mistakes.

An answer that does not fit what the take's notes say is happening is a fault at the place named. R9 finds faults; it does not release anything. Whether the film feels human is Brandon's to say at Review stop 1, and the full film is not recorded before his words (`kit/08-BUILD-ORDER.md`, The three review stops). How many rounds that takes is UNKNOWN.

### The pick · Not part of any round

The portfolio screenshot and the frame the looping video starts on (`kit/01-BRIEF.md`, The card; where that names the shot, it wins). Otherwise, the planner's call (Dec 1, 2026): three candidate stills from the frozen film at the film tier, one of them from the look-sample unit; three fresh reviewers each pick the one they would stop on at phone size; the most picked is used and the other two are listed in the same message, so Brandon can swap. Not a pass gate.

## The pass bar

See `kit/shared/quality-bar.md`, rules 1–5 and 11–15, and `kit/shared/HOUSE-RULES.md`, Seeing the work. Use the exact QUALITY CHECK in shared rules 18–27, subject to house rules. While the comparison sets do not exist, The critics, Until the sets exist, says what a unit's number means, what finishes a unit and how the quality work ends.

`quality.aim` and `quality.minimum` are the shared ones. `quality.hours` is Brandon's to pick: the number alone goes there, and his words with their date go in `quality.pickedOn`. The build is not started while either is missing (`kit/10-KICKOFF.md`, Before you start). All are read from the config; this file does not repeat them.

## What to do with a critic's issues

Fix the cause, not the symptom. See `kit/shared/quality-bar.md`, rules 38–45, for adding, closing or declining faults. Record work outside the current phase for the phase that owns it.

- A fault in the other team's folders goes to `kit/REQUESTS.md` [quality-bar.md, rule 48].
- The fault kinds this project adds are under The critics, The severity scale.
- Settled departures from the pictures: the lines of `settled` in the config, SP1 to SP19 and the layout entry, each with where it came from. Nothing else. The SP points are the manager's rulings (Dec 1, 2026), each following Brandon's words or the outline, and Brandon's word changes any of them. Only a point that rests on a pending picture waits for his last look, with that picture: SP3, SP5, SP7, SP8, SP9, SP12, SP13, SP14 and SP19 (each `from` names its picture). Rule 45 is read as covering them (the planner's reading, Dec 1, 2026). A fault that asks for one of them to be undone is declined with the line's id [quality-bar.md, rule 45]. The lines under `differences` in `world/layout.json` are declined the same way: a fault that asks for the layout to bend to a picture on one of them is declined with that line.
- A fault that asks for a pending picture to be followed against a key is declined: the key wins (`kit/06-ASSETS.md`, The approved images).
- A fault that asks for one of the torch's iron holders to be taken out because no picture shows it is declined [quality-bar.md, rule 45]: the holders are a choice of the outline he read, the builder places them and logs each one, and that the pictures show none is a settled difference (`kit/06-ASSETS.md`, Settled differences; the manager's call, Dec 2, 2026).

## Rounds and their limits

Log the judged revision, checks, evidence, findings and next action in `kit/PROGRESS.md`. Resume an interrupted round from its saved evidence rather than restarting it. Do not add per-unit critic quotas or a fix-once rule. See `kit/shared/quality-bar.md`, rules 6–10 and 46–54, and `kit/shared/HOUSE-RULES.md`, Seeing the work. For phase-end status format see `kit/shared/status.md`; use the house rule for any difference in preview format.

The review stops: the three in `review.stops`. They are the manager's proposal (Dec 1, 2026) until `review.words` holds Brandon's answer. Each holds only the one thing it names; everything else is built while it waits, and none of them pauses the build (`kit/08-BUILD-ORDER.md`, The three review stops). The manager may not release any of them.

Other limits Brandon gave:

- The film's length, `film.maxSeconds`. His words (Dec 1, 2026, 2:58 PM MT): "the whole thing should be put together in a three minute or less showcase video maybe with some cuts not like beginning to end obviously we would want a few more minutes of gameplay than that. I'd say maybe at least 10 or 15"
- The ElevenLabs cap, `elevenlabs.cap` (his words: `elevenlabs.capWords`). It limits paid calls and nothing else. Until the config holds the cap and the credits kept for his notes, each a number, there is no call, not even a test; the credits kept are `elevenlabs.heldForNotes`, the manager's number, set with the cap. Once it holds both, the model test is bought first and the rows after it follow at once on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026): no row waits for Brandon to choose a model. When a limit would be passed (for rows 1 to 5 of `elevenlabs.order` the cap less `elevenlabs.heldForNotes`, for row 7 the cap), paid calls stop, the manager gets the number, and all other work goes on (`kit/12-SOUND.md`, 5. Spending).
- None on hours of build work, on rounds, or on any phase.

## The plateau rule

See `kit/shared/quality-bar.md`, rules 16–17. They run as written, but for one thing in rule 17: when Brandon is asked about a parked unit (the manager's call, Dec 2, 2026). What a gain is, when a unit is `parked` and when he is asked: The critics, Until the sets exist.

## The record round

See `kit/shared/quality-bar.md`, rules 52–54, and `kit/shared/HOUSE-RULES.md`, Seeing the work, for Brandon's acceptance. If a later fix affects what was judged, refresh affected evidence subject to those rules.
