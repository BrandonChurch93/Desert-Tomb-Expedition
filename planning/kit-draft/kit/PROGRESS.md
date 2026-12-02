# Progress

The Builder's memory. Read it at the start of every task and after every compaction. Keep every section. Write `none` where there is nothing.

## Status

- Build: not started. This kit is a draft and on hold.
- Phase: none
- Review stop 1 (Phase 3, holds recording the full film): not reached
- Review stop 2 (Phase 5, holds every further paid ElevenLabs call): not reached
- Review stop 3 (Phase 6, holds the final render and `BUILD COMPLETE`): not reached
- Quality check: not reached
- Wake-up: not set
- Extensions: 0
- Shared rules: `kit/shared/` copied from `studio-workflow` at commit: `f3d58b2`, by the planner on Dec 1, 2026. The Builder's own copy in Phase 0: not copied
- Review page: none
- Live address: none
- Repo: public. MEASURED by the planner, Dec 2, 2026, 5:32 AM MT. It stays public while the build runs (`repo.publicNote`).

The "Build:" line takes one of three values: `not started`, `in progress`, `complete`.

## Opener

none. Phase 0 records here, word for word, the opener that started the build, and checks that it carries every field of the one in `kit/10-KICKOFF.md`, Start the build.

## Latest pictures

none

## Clock

Last tick of `npm run clock`.

none

## Phases

From Phase 2 on, two teams work at the same time and the lead builds nothing (`kit/08-BUILD-ORDER.md`). No phase has an hour box. The only clock is the quality clock.

| Phase | Plain summary (one line) | Brandon receives | Status |
| --- | --- | --- | --- |
| 0 | Ground truth: measure the workspace, pin every version, set up the repo's tools | The first status with his look pick and a still of the heavy test scene | pending |
| 1 | The adventure on paper and the rough cut: the whole route written out step by step, and the film cut from the pictures | The rough cut made from the pictures on the cut list, and the question for the prompt text | pending |
| 2 | Engine and blockout: the whole walk from start to end on grey stand-ins | The whole walk on grey stand-ins at the live address, a preview of the blockout walk, the first motion test clip | pending |
| 3 | The look sample: the gallery of kings (`gallery`) finished, with the method tests; the parts of `burial`, `keyroom`, `bridge` and `pillars` that the frames of Review stop 1 have in sight; the scorpion, made for the creature motion test and in sight where it rests; the hands and the tools the human-motion clip shows | Review stop 1: the look-sample unit as two stills (one beside his look pick, one beside its scene picture), a clip of it, the human-motion test clip | pending |
| 4 | The remaining units: every other place, the scorpion (begun in Phase 3) and the things in the walker's hands | Each unit beside its picture as it lands. A unit whose test view stands at no picture's camera (`beside: "none"` in `views`: `scorpion` and `hands`) is shown as its still beside its look targets, marked "look targets: what this was made from", not as a camera match. The mark is in the words that go with the pictures, never drawn on a still or on a picture | pending |
| 5 | Sound: the sound list bought by the order of spending and placed in the world. The model test goes to him once, in the first status after it is kept, from Phase 2 once the cap and the credits kept for his notes are each a number | Review stop 2: the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which. At the end of Phase 5 the stop is delivered; or, where rows of `elevenlabs.order` still wait for his cap, or for the manager's addendum, its line under Status stays `not reached` and one line under Open items says that Review stop 2 is owed and what it waits for (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)) | pending |
| 6 | The whole piece and the film preview: nothing left as a stand-in, the film recorded at the preview tier, the whole-film preview, then the freeze on the commit the preview was cut from, then Review stop 3 made from that commit | Review stop 3, naming the frozen commit: the whole-film preview, the live address, every unit beside its picture; `scorpion` and `hands` beside their look targets, marked as in the row of Phase 4 | pending |
| 7 | Quality finish and delivery: the last judged round on the frozen build, the final render, the review page, the checks | The two final cuts, the review page, the portfolio files, the live address | pending |

## Units

Units and their pictures: `units` in `config/showcase.json`. Judged views: `kit/07-QUALITY-BAR.md`, Judged views.

| Unit | State | Rounds run | Score | Lowest of the five | Commit | What ended its loop |
| --- | --- | --- | --- | --- | --- | --- |
| `camp` | not started | 0 | | | | |
| `front` | not started | 0 | | | | |
| `ramp` | not started | 0 | | | | |
| `pillars` | not started | 0 | | | | |
| `treasury` | not started | 0 | | | | |
| `bridge` | not started | 0 | | | | |
| `keyroom` | not started | 0 | | | | |
| `gallery` (the look sample) | not started | 0 | | | | |
| `burial` | not started | 0 | | | | |
| `escape` | not started | 0 | | | | |
| `scorpion` | not started | 0 | | | | |
| `hands` | not started | 0 | | | | |

Score reads a number and its word, for example `6, clear` (`kit/07-QUALITY-BAR.md`, The critics). "What ended its loop" is one of `Accepted by Brandon`, `parked`, or the hours.

### Parts

Parts not built yet, with state and why. The full register is `parts/PARTS.json`.

none

## Sound

- ElevenLabs budget: not set. 0 credits (no budget set). The cap is Brandon's and holds no number yet (`elevenlabs.cap`; his words with their date go in `elevenlabs.capWords`). The credits kept for his notes are the manager's number, set with the cap, and hold no number yet (`elevenlabs.heldForNotes`). Until the cap and the credits kept for his notes are each a number: no call, not even a test [HOUSE-RULES.md rule 17]
- A cap that arrives after the build has started comes in only by the manager's addendum, which quotes Brandon's words with their date and changes the config in the same commit (`elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`). A model he names comes in the same way (`elevenlabs.soundModel`, `elevenlabs.soundModelWords`). If he types a number in the build chat: log his words with their time under "Notes from Brandon", write one `FOR THE MANAGER:` line, edit no config, buy nothing, and keep building. If he names a model in the build chat: log his words and write the line the same way, edit no config, and buy nothing more on rows 2 to 5 of `elevenlabs.order` until the addendum; no other work waits (`kit/12-SOUND.md`, 5. Spending)
- Sound model: `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). Brandon has named no model (`elevenlabs.soundModelWords`). The model test is bought first, on both models; rows 2 and on of `elevenlabs.order` follow at once on the model in use. The test's clips go to him once, marked A and B, with no model name, and are not put on the `Decision needed:` line. Which clip was which is told at Review stop 2, or sooner if he asks. If a clip on the model in use fails a check that the other model's clip passes: one `FOR THE MANAGER:` line, and buying goes on (`kit/12-SOUND.md`, 5. Spending). A model named by Brandon: none
- Ledger: no calls made, 0 credits spent. The ledger file is `audio/LEDGER.csv` (`kit/12-SOUND.md`, 5. Spending)
- Music: no file yet (`music.file`). Brandon picks it himself
- Waiting for credits: none

## Workspace record

none

## Tool record

none

## Pinned versions

none

## Render budget

none

## Judged list

none

## Look lock

none

## Decisions made by the Builder

none

## Calls by the manager

From planning. The Builder logs later calls under these.

- Dec 1, 2026, 11:59 PM MT, changed Dec 2, 2026, 1:52 AM MT and 3:27 AM MT: the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`). The rooms are the burial chamber, the gallery, the key room, the bridge room, the hall of pillars and the ramp. Each room is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus. `world/layout.json` gives area 9 no `obstacle_start`, so the points are read from its escape path and its doors. Which room's point a caught walker is set back to is in the line on what a set-back puts back in the escape, below (`kit/02-SUBJECT.md`, How danger works). The sand gets the walker when it closes over the walker's eyes; it gains on a walker who stops or turns back, and one who keeps moving toward the way out is never caught.
- Dec 1, 2026, 11:59 PM MT, changed Dec 2, 2026, 12:33 AM MT: `scorpion.test` is not the camera of `S09`. It is a view at `walk.eyeHeightM` on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion (the config, `views`, `scorpion.test`, `camera`), which is the distance `S09` shows it at, at the tick the scorpion has come out of the dark end bay and stands whole in the torchlight. `S09`, `T-G` and `T-H` are the look targets for the animal, not for where it stands. The set-back point is unchanged. The Builder places the view and records the place and the tick under "Decisions made by the Builder" (the config, `views`).
- Dec 1, 2026, 11:59 PM MT: the camp's oil lamp is in the light group `fires`, flagged as burning on arrival. It is the one fire that does.
- Dec 1, 2026, 11:59 PM MT: the night outside (`S13`, `S13b`) has a moon, high overhead and out of frame in both pictures. It is the key light of the light group `night`, with the stars as its soft light (the manager's call, Dec 1, 2026).
- Dec 1, 2026, 11:59 PM MT, changed Dec 2, 2026, 12:33 AM MT: a low view is a test view whose camera stands more than 1 m below the walker's eye. MEASURED from `world/layout.json`, this project has none. So every test view is judged by every critic, the raised `burial.test` included; the earlier words "judged by R1 only" are undone. No unit is passed on a still alone (`kit/07-QUALITY-BAR.md`, Judged views).
- Dec 1, 2026, 11:59 PM MT: `<unit>.look` is taken at the same tick as `<unit>.test`.
- Dec 1, 2026, 11:59 PM MT: the diagnostic views this kit names are added to the template's four (`ids`, `albedo`, `normals`, `depth`), which stay.
- Dec 1, 2026, 11:59 PM MT: cues `U01` and `U02` in `sound/cues.json` are not bought while `messages.look` is floating words. Their rows stay so that the ids do not shift.
- Dec 2, 2026, 12:25 AM MT: cue `U04` in `sound/cues.json` covers the spiked ceiling and the rising sand in the escape. Each entry of `danger.causes` names its cue, and `danger.returnCue` names the sound of the return, `U06`. Words only: no count, length or credit changed.
- Dec 2, 2026, 10:24 AM MT: `sound/cues.json` was brought in line with `config/showcase.json`. Its `status` names both numbers a call needs, `elevenlabs.cap` and `elevenlabs.heldForNotes`. Its new `budget_note` marks `proposed_cap`, `held_for_review` and `totals.retake_credits` as the manager's proposed budget of Dec 1, 2026: a record, not a cap and not a limit. `model_proposed` is now `model_picked`, with `model_note`: the model in use is `elevenlabs.soundModel`. No cue, count, length or credit changed.
- Dec 2, 2026, 12:33 AM MT, changed Dec 2, 2026, 6:40 AM MT: a short play holds no gate. The performer's whole play is measured against `walk.minPlayMinutes`. If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. The phase's other checks decide whether the phase is done, and the build goes on. The manager answers by addendum (`kit/08-BUILD-ORDER.md`, Phase 2 · Engine and blockout, and Phase 6 · The whole piece and the film preview).
- Dec 2, 2026, 12:35 AM MT: `hands.test` is the walker's own view, at `walk.eyeHeightM`, of both hands with the torch and the pry bar held up. It is taken in the look-sample unit on the performer's path, in the gallery with the torch lit. The Builder places it and records the place and the tick under "Decisions made by the Builder" (the config, `views`). The sun disc is set in the door seal long before the gallery (SP15), so it is not in this still (added Dec 2, 2026, 1:52 AM MT).
- Dec 2, 2026, 1:52 AM MT: on the bridge in the escape, what gets a walker who stops or turns back is the stone going from under the walker: a fall (cue `U05`), set back to the doorway on the far ledge with the bridge whole again. No blade strikes in the escape, and nothing that falls lands on the walker (`kit/02-SUBJECT.md`, How danger works).
- Dec 2, 2026, 1:52 AM MT: the manager's other rulings of this hour make no new settled-point id and are not repeated here. They are in `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md` and the config.
- Dec 2, 2026, 3:04 AM MT, changed Dec 2, 2026, 4:11 AM MT (the manager's call): the walker's body has a width, `walk.bodyWidthM`. It is the upright shape under the walker's head, from the floor to the head, round, seen from above. Walls and solid things stop it, and it is what a dart, a blade, a creature's strike or a falling piece touches when a file says a thing touches, hits or lands on the walker. The sand and the spiked ceiling go by the eyes, not by this shape. It is never drawn in the world; the `colliders` view shows it. It is the manager's starting number; the Builder may tune it, logged, and it stays narrower than every gap the route asks the walker through (`kit/02-SUBJECT.md`, The app).
- Dec 2, 2026, 3:04 AM MT, changed Dec 2, 2026, 4:11 AM MT (the manager's call): a catch does three things and nothing else: the picture flashes for `danger.flashSeconds`, the walker stands at the set-back point, and the obstacle is put back. In the escape a set-back puts the room of the walker's set-back point back as it stood when the walker came into it on the way out: its sand at that level, and what falls or breaks there standing again, to fall again as the walker goes; in the bridge room the bridge whole, the four blades hanging again and falling into the shaft again before the walker reaches each. Rooms behind the walker stay as they are, and what was done on the way in stays done. The set-back point is that of the room furthest toward the way out that the walker has come into: a room counts as come into when the walker passes its point going out, it is set as the walker passes that room's point going out, it never moves back, and where the walker stands when caught does not change it. At the start of the escape the room is the first one, the burial chamber. In the escape the obstacle is the room of the walker's set-back point, wherever the walker is caught. The sand of a room behind that point does not catch a walker who stands at or beyond it. In the escape any fall into the shaft is a catch like the others. After any set-back in the escape the mask is in the walker's hand (`kit/02-SUBJECT.md`, How danger works).
- Dec 2, 2026, 3:04 AM MT, changed Dec 2, 2026, 4:11 AM MT and 6:40 AM MT (the manager's call): in the escape the key room's set-back point is [0, -3.5, -70.0], its far door, the door to the gallery, on the door's own line (`danger.causes`). The key room is z -70 to -66 in `world/layout.json`, and the points of the gallery, the bridge room, the hall of pillars and the ramp sit on the edge of their rooms in the same way.
- Dec 2, 2026, 3:04 AM MT, changed Dec 2, 2026, 4:11 AM MT (the manager's call): a thing cannot be reached when it rests where the walker's hand cannot get to it from the floor the walker is allowed on. The places `messages.unreachable` names are the known ones, not the whole rule: down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape. In the escape a thing that has gone under the rising sand counts as out of reach whatever the depth: nobody is asked to stop and feel for it. The mask comes back to the walker's hand, not to the ground: the hand that held it, or the other if that one is full (`messages.neededLater`). It is carried only in the escape, where a walker who stops to pick a thing up is caught. The torch comes back to the walker's hand by the same rule (the hand that held it, or the other if that one is full), lit if it was lit (`messages.items`). If both hands are full, the hand that held it gives way: what it holds goes to its own `returnsTo`, or is let fall if it has none. If that hand holds the torch or the mask, the other hand gives way instead. The thing stays in the hand, with no grip asked of the walker, until that hand next closes and opens (`kit/02-SUBJECT.md`, The pick-up messages).
- Dec 2, 2026, 3:04 AM MT (the manager's call): the brush can be let go, and it comes back like any tool: "Pick up your brush.", and back to the belt (`messages.neededLater`). It has no start message, because it is on the walker's belt from the start. The door seal cannot be brushed clear without it (SP10) (`kit/02-SUBJECT.md`, The pick-up messages).
- Dec 2, 2026, 4:11 AM MT (the manager's call): a thing that cannot be reached gets no dropped words, and words already showing for it go at once. A walker who reaches the shut way forward without a thing the walker picked up and let go sees its dropped words there, at reading distance, in the direction of the thing; one the walker never picked up shows its `leftBehind` words. The brush shows its dropped words at the door seal the same way (`kit/02-SUBJECT.md`, The pick-up messages).
- Dec 2, 2026, 6:40 AM MT (the manager's call): the length of the play. The times `world/layout.json` gives (`walk.measured`) are the layout's route at walking speed with the layout maker's planned stops and nothing more: they are not how long a visit is, and they are short of `walk.minPlayMinutes`. MEASURED from the layout: the 514 s are 294 s of walking and 220 s of planned stops, with the treasury in, and 459 s with the escape run: about 86 s short of 600 s, or about 141 s with the escape run. A whole play of at least `walk.minPlayMinutes` minutes is a named unknown, the eleventh row of `method.unknowns`, tested in Phase 2 and again in Phase 6. If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. A short play holds no gate. A new room or a changed route is Brandon's, asked once by the manager (`kit/03-METHOD.md`, The performer).
- Dec 2, 2026, 6:40 AM MT (the manager's call): the sound model is the manager's pick, `elevenlabs.soundModel`, and no row of `elevenlabs.order` waits for a pick of Brandon's. STATED in `planning/ElevenLabs Sound Effects - Model and Price Research.md`: `eleven_text_to_sound_v2` is deprecated and is removed on March 1, 2027. The model test is bought first, on both models, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number; rows 2 and on follow at once on the model in use. Its clips go to Brandon once, marked A and B, with no model name; which clip was which is told at Review stop 2, or sooner if he asks. He may overrule by ear; then the manager's addendum sets the model. `elevenlabs.heldForNotes` is the manager's number, not a slot, and is set with the cap (`kit/12-SOUND.md`, 5. Spending).
- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 10:22 AM MT and 11:08 AM MT (the manager's call): Review stop 1 is never delivered while a stand-in is left in the look-sample unit or shows in anything the stop shows. A status may show a stand-in, named as a stand-in; a review stop never shows one. "Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides. The two stills of stop 1 look down the gallery and have in sight, through the far doorway, the burial chamber with its gold back wall, sun disc and star band, its sarcophagus, its raised floor and step, its two short fire troughs and its floor (unit `burial`), and a clip that looks back has in sight the wall the gallery shares with the key room, which is a solid of `keyroom` in the layout, and through its open door the key room (unit `keyroom`), and beyond it parts of the blade bridge (unit `bridge`) and the far door and far wall of the hall of pillars (unit `pillars`) (MEASURED by the manager on the solids of `world/layout.json`, not in a built scene; the Builder checks it in the scene). So the quality team builds in Phase 3 the parts of those units that a frame of the stop has in sight, to the finish the frames of the stop need, and no further. Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` view flags none of it in any frame of the stop, carries the mark `sample` there until its unit has finished it, and is finished in Phase 4, with its unit. Each is made in a subfolder `sample/` of its unit's two folders. Until "Look lock" is written the quality team owns those subfolders as it owns the gallery's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line. In Phase 4 the build team finishes each part with its unit and does not start it over: what Phase 3 made is kept and built on, and where the stop had a part only far off it stays as the part's far form. A creature holds stop 1 only if the stop shows it: the scorpion is shown, at rest in its end bay, in the dark, in a straight line of sight in both stills and from every point of the clips' path. It is built as it rests, by the build team with its surface by the quality team, to the finish the frames of the stop need, before the stop is delivered. The hands and the tools that the human-motion clip shows are built in Phase 3, by the build team with their surfaces by the quality team, to the finish that clip needs; `hands` stays a unit of Phase 4 for the rest. The `REVIEW` block of stop 1 names, one line each, the settled differences its two stills show (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)).
- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 10:22 AM MT (the manager's call): pictures are generated with the workspace's own picture generator, the one the build chat has without any account or key of Brandon's. Using it opens no new account and needs no card. It uses the credits of the chat it runs in: how many is UNKNOWN, and what bounds it is `work.takesPerAsset` takes of one asset. Its terms for what it makes are unread, so no picture the build generates is committed to the public repo before Phase 0 has read them and written their row (`kit/06-ASSETS.md`, Terms of the tools). The recipe of each kept picture records the tool and its version as the workspace names them. The skill `reference-derby` is not used: the build puts no round of pictures before Brandon and pushes no draft round. A texture is checked beside the picture it serves by its maker's own eye before it is kept. If the workspace has no picture generator, the Builder says so on one `FOR THE MANAGER:` line and makes surfaces by script and from photographs whose terms allow it (`kit/06-ASSETS.md`, Generated and working pictures, and Terms of the tools).
- Dec 2, 2026, 6:40 AM MT, changed Dec 2, 2026, 6:44 AM MT, 10:22 AM MT and 11:08 AM MT (the manager's call): the two stills of the look sample, `gallery.look` beside `LOOK` and `gallery.test` beside `S08`. One tick fixes the state of the world for both. The walker's hands and tools are not drawn in them. The carried light is placed for each still at that still's own camera: at the flame of the torch as a walker standing at the camera's place in plan holds it, in the hand `hands.items` gives for the torch, lifted to light the way. The Builder records the tick and the place of the light under "Decisions made by the Builder". A still's take need not be the film's take. The state at that tick: as `S08` and `LOOK` show it. The six torches on pillars 2, 3 and 4 of both sides are lit (z -77.35, -80.85 and -84.35 in `world/layout.json`), the other ten are dark, and the far end is black. The scorpion is not where `LOOK` has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight. The Builder checks it in the scene and logs it (`kit/07-QUALITY-BAR.md`, Judged views).
- Dec 2, 2026, 6:40 AM MT (the manager's call): in the human-motion test clip of Phase 3 the thing picked up is the torch. It is taken back from an iron holder that the Builder places in the gallery (`kit/03-METHOD.md`, The performer).
- Dec 2, 2026, 6:40 AM MT (the manager's call): unit sheets. Before work on a unit starts, the unit's owner writes its sheet, `kit/sheets/<unit>.md`: the unit's rows of `kit/02-SUBJECT.md`, its views, its keys and pending pictures, its settled points, and its area in `world/layout.json`, each line citing its file and heading. The sheet adds nothing: where the sheet and a kit file differ, the kit file is the plan. It is made again after any addendum that names the unit. It is read at the start of every task on that unit and after a compaction (`kit/00-README.md`, Working protocol).
- Dec 2, 2026, 6:40 AM MT (the manager's call): which king stands where in the gallery. `world/layout.json` names the near eight, counted from the key room: on the left, left 1 to left 4, Kings 1, 6, 3 and 4; on the right, right 1 to right 4, Kings 7, 2, 8 and 5. Where the layout says "probably", it is taken as settled. For the far eight the layout says the design is not determined: the Builder chooses them and logs them. Each of the eight designs of `T-D` and `T-E` stands once more among the far eight. No king stands next to its like in its row or face to face with it across the aisle; the fourth king of a row counts as a neighbour of the fifth. The second king of a design differs from the first in what the hands hold or in the colours of the inlay, and in its wear, its dust and what lies at its feet. King 3 on the left leans against its pillar on a broken plinth, as `S08` shows it: its solid carries `tilt_z_deg` 18.0, and the words "Rest: standing" in that solid's note are the note all sixteen kings share (`kit/02-SUBJECT.md`, Points the pictures do not settle).

Later calls: none

## Notes from Brandon

none

## Blocked turns

none

## Probe results

none

## Declined issues

none

## Open items

none

## Review items not done

none

## For Brandon to decide

none

## Running jobs

none

## Running agents

none

## Rounds

none

## Final scores

none

## QA results

none

## Failed QA items

none

## Last report block

none

## Push log

none

## Session log

none

## From planning (Dec 1, 2026)

Written by the planner. The Builder does not edit this section. What the Builder measures itself goes in the sections above and wins over a line here.

### The hold

- Nothing starts from this kit until Brandon lifts his hold on the final plan in words that name it. His words go in `hold.liftedWords`, with their date, and the start check reads that key. The "Build:" line under Status says where that stands.
- He held the final plan on Dec 1, 2026. 3:29 PM MT: "Hold off on writing the finalize plan". 7:06 PM MT: "let's just hold off on the final plan so all questions have been answered". A yes to the pictures, to the numbers or to the review stops is not the word that lifts it (`hold.note`).
- What Brandon has picked himself is the key `LOOK` alone. He has not approved the plan, given a go, or given his last look at the scene and thing pictures.

### The shared rules

- `kit/shared/` was copied from `studio-workflow` at commit `f3d58b2`. MEASURED Dec 1, 2026: that commit has no `anchors/` folder, so the comparison pictures of quality-bar rule 28 do not exist (`kit/07-QUALITY-BAR.md`, The critics).
- Phase 0 copies `kit/shared/` again and records the commit under Status.

### Measured in planning

One line each. The numbers and their labels are the testers' own, in the file named. All splat test material was a vendor sample room; none of it ships.

- Splats drawn in software, frame by frame: correct, and the same pixel for pixel in two fresh browsers. Median 6.25 s a frame at 1920x1080 with 500,000 splats; 20.83 s with 2,000,000; 26.60 s at 3840x2160 with 2,000,000. MEASURED. `planning/research/spikes/splat-software-render/RESULTS.md`
- Spark inside the headset toolkit: Spark 2.4.0 draws correctly inside an IWSDK 1.1.0 app on a flat screen and in the headset emulator. With the toolkit's movement on and no floor mesh the walker fell 2,691 m in two minutes. The main script with Spark in it is 9.4 MB, against `repo.hostedFileMaxMb`. MEASURED. The multiview path a real Quest uses, and walking, grabbing and collisions inside a splat room: UNKNOWN. `planning/research/spikes/spark-on-iwsdk/RESULTS.md`
- A carried light on splats: a warm pool that follows the light, with no shadows. MEASURED as drawn; how it reads is the tester's own eye. `planning/research/spikes/torch-on-splats/RESULTS.md`
- A hero thing from a free picture-to-model route: one bare shape with no surface, scored 3 of 10 by the tester's own eye; the free route then shut. MEASURED. A paid route: UNKNOWN. `planning/research/spikes/hero-mesh-test/RESULTS.md`
- Creature motion from code: a first rig, grey shapes, no surface. The scorpion scored 5.6 of 10 (the sibling project's spider 5.3) by the tester's own eye from frames (it could not watch video); no action reached 7. Feet do not slide (largest slide under 0.001 mm), and the same frame drawn three times is byte-identical. MEASURED. It reads as a puppet, not a machine. `planning/research/spikes/creature-motion/RESULTS.md`
- The tool for splat rooms from a picture (World Labs Atlas): written and run dry against a made-up stand-in. No key, no account, no paid task. The live service answered only that it is up and that every task route asks for a key first. MEASURED. Every price and every answer of the real service: STATED or UNKNOWN. `planning/research/spikes/atlas-runner/RESULTS.md`
- Rooms that break, drawn as splats (reported Dec 1, 2026, 11:17 PM MT): no trick reaches the pass mark of 7, by the tester's own eye from still frames. Best: dust drawn as splats (6), and swapping the room for an "after" room under a dust front (6, with its two half-covered frames at 7). A hero piece that must be seen to fall is a mesh from the start. Pieces cut out of the splat room scored 3 to 4. In software, at 960x540, each trick took 5.3 to 6.6 s a frame against 6.2 to 6.5 s for the plain room, and a second splat mesh over the same 500,000 splats took 11.75 s. The swap took a median of 11.7 s a frame at 1920x1080. MEASURED. A second room file in the frame was not tried: UNKNOWN. Limits: one sample room of 500,000 splats, no motion judged, nothing on a Quest 3. `planning/research/spikes/breaking-splat-rooms/RESULTS.md`
- The length of the walk, three things kept apart. `walk.routeMinutesEstimate`: the outline's estimate of an unhurried first walk. STATED, not a measurement. `walk.measured`: what `world/layout.json` gives, 514 s (8:34) walked, or 459 s (7:39) with the escape run at `walk.runSpeedMps`. MEASURED from its path points at `walk.walkSpeedMps`, with the layout maker's planned stops, which are choices and not measurements. It is the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes`. Of the 514 s, 294 s are walking and 220 s are planned stops, with the treasury in; with the escape run it is 459 s. Against the 600 s of `walk.minPlayMinutes` that is about 86 s short, or about 141 s with the escape run. `walk.minPlayMinutes`: the floor that Brandon's 2:58 PM words set for the performer's whole unhurried play of the route (the manager's call, Dec 1, 2026). Measured in Phase 2 on the blockout and again in Phase 6. If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. The manager answers by addendum. A short play holds no gate: the build goes on (the manager's call, Dec 2, 2026).
- STATED by Spark's makers, not measured: "Quest 3: 1 million splats or less" (https://sparkjs.dev/docs/performance/).
- Never measured in planning: anything on a real headset; anything heard by a person; any ElevenLabs price.

How these are used: `kit/03-METHOD.md`, What has been measured before.

### Settled points

Named in `config/showcase.json` (`settled`), each with its id, its point and where it comes from. On these the kit beats the picture. They are the manager's rulings (Dec 1, 2026). They are the manager's calls, not Brandon's approvals. He was told of them on Dec 1, 2026, 11:30 PM MT, and his word changes any of them. Only a point that rests on a pending picture waits for his last look, with that picture: `SP3`, `SP5`, `SP7`, `SP8`, `SP9`, `SP12`, `SP13`, `SP14` and `SP19` (the `from` field of each in `settled`). No other point is pending. `settled` holds `SP1` to `SP19` and the layout entry, whose id is `layout`: it is not an SP point, and it records the layout's rulings and its sha256. The manager's rulings of Dec 2, 2026 made no new id; they are under "Calls by the manager" above.

- `SP1`: a place starts in the state before the walker acts; the picture shows the state after.
- `SP2`: danger is the set-back. No health bar, no score, no game over.
- `SP3`: a carried disc is sized to be carried in two hands; its socket is made to fit it.
- `SP4`: `world/layout.json` wins over an ESTIMATED size read off a picture.
- `SP5`: every room inside starts dark and the walker lights it.
- `SP6`: the kings in the gallery are standing gold statues on plinths, not sarcophagi.
- `SP7`: four mirrors in the hall of pillars, and oil troughs in front of the columns.
- `SP8`: the treasury: a gold scorpion jewel is taken; the wall is carved and painted relief that the brush clears; the chest starts shut and is pried open.
- `SP9`: the bridge has half-moon blades on pairs of chains.
- `SP10`: the door seal at the tomb front starts under sand and is brushed clear.
- `SP11`: a dart hit sets the walker back to the top of the ramp; a fall from the bridge, to the start of the bridge.
- `SP12`: the escape runs back through the gallery, the key room, the bridge, the hall of pillars, the ramp, the tomb front and the canyon, and ends at the canyon mouth, looking out over open sand to the camp lamp (`S13b`). The walk does not go on to the camp. Reworded 11:54 PM MT to match the World Layout; the key room named Dec 2, 2026.
- `SP13`: `LOOK` is not the target for its clean surfaces or for where its scorpion stands; `S08` shows the aisle empty, and `S09`, `T-G`, `T-H` show the scorpion.
- `SP14`: no fire inside the tomb burns before the walker lights it. The walker's torch is lit at the oil lamp on the camp's map table, not at the ramp brazier, which the walker lights. The two fire bowls on the far ledge of the bridge are fed by a stone oil gutter along the wall from a basin on the near ledge, so the crossing is lit as `S06` shows it. From the manager's ruling on the World Layout, 11:14 PM MT; it changes one line of the outline.
- `SP15`: the sun disc rides in a canvas satchel on the walker's left hip until it is set in the door seal; it stays in the slab and goes down with it. Ruled about 11:16 PM MT, on a point the World Inventory left open.
- `SP16`: the pry bar comes free from the gears once the far door of the key room has lifted and locked open; the walker takes it back. Ruled about 11:16 PM MT: the outline needs the bar again at the sarcophagus lid.
- `SP17`: "dark" allows the light that comes through an opening `world/layout.json` gives (the roof hole of the hall of pillars, the doorway at the top of the ramp). Every fire starts unlit. From the rulings on the World Layout, 11:14 PM MT, ruling 8.
- `SP18`: the gallery's sixteen torches are each lit by the walker's touch; none catches by itself. From the same rulings, ruling 9.
- `SP19`: the far ledge of the bridge keeps the gilded surround, the sun disc and the two pillars of `S06`; the doorway stands open, with the key room's drop slab behind it. Only the shut gilded leaves are not built. From the same rulings, ruling 7.
- The World Layout is ruled. Its rulings are the settled points above and `world/layout.json`, which is final. The rulings file is `planning/Desert Tomb Expedition - World Layout Rulings.md`. The layout's working files are in `planning/research/spikes/world-layout/`.

### Still Brandon's

Open, each written as a slot in `config/showcase.json` and nowhere in this file. The first five must be filled before a start. The cap alone may stay empty, and empty means no call to ElevenLabs of any kind, not even a test. Where a slot takes a number, the number alone goes in it and his words with their date go in the key named beside it. Before a build has started the manager fills a slot by an edit to the config:

- His word lifting the hold on the final plan: `hold.liftedWords`. Only his own words lift it, in words that name it, quoted with their date (`hold.note`).
- The quality hours: `quality.hours` (the number alone) and `quality.pickedOn` (his words with their date). The start check needs both.
- The final resolution: `film.finalResolution`. His answer may be "Ask before final render".
- His answer on the review stops: `review.words`.
- His last look at the scene and thing pictures in `keysPending`: `keysPendingWords`. Until then `keys` holds his own pick alone. An entry moves from `keysPending` to `keys` by the manager's edit to the config, with his words and the time, before a build has started; by addendum once a build has started.
- The ElevenLabs cap: `elevenlabs.cap` (the number alone) and `elevenlabs.capWords` (his words with their date). A cap that is not a number does not fail the start; it means no call. Once a build has started it changes only by the manager's addendum. The credits kept for his notes (`elevenlabs.heldForNotes`) are not a slot: they are the manager's number, set with the cap.

Asked during the build, not before it:

- The exact prompt text for the With Prompt cut, at the rough cut (Phase 1). It holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it.
- His music file. The final render waits for it.
- The final resolution, before the final render, with the measured numbers, and only if `film.finalResolution` reads "Ask before final render".
- The render host, in a later status, after the final resolution, with the hours and the disk space each way. One question a message (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery).
- Parked units get no question of their own: they are shown together at Review stop 3 or at the quality check, whichever comes first, and his one answer there covers them (the manager's call, Dec 2, 2026; `kit/07-QUALITY-BAR.md`, The critics).
- The walker's own hands, which no picture settles, are among the things to check at Review stop 1; they get no question of their own. Until he says otherwise: plain bare hands, no gloves (the planner's call, Dec 1, 2026).

Picked by the manager, and his to change at any time:

- The sound model: `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). He hears both models in the model test, marked A and B, and may overrule by ear; then the manager's addendum sets `elevenlabs.soundModel` and `elevenlabs.soundModelWords` (`kit/12-SOUND.md`, 5. Spending).
- The look of the pick-up messages: floating words, warm white, soft shadow, no panel (`messages.look`). The manager's pick from the design study (Dec 1, 2026), shown to Brandon (see "Brandon's words of 11:51 PM MT" below). If he picks another look, the manager changes `messages.look` by an edit to the config before a build has started, by addendum once a build has started.
- The walker's own breath and effort: none is made (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 2. The direction).
- Music in the live world: the live world plays no music (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 7. Music).

Open art item for Brandon: none in this project.

### Brandon's words of 11:51 PM MT

- Dec 1, 2026, 11:51 PM MT, on the pictures he had been sent one minute before: "These look great!"
- What he had been sent: the floating-words picture of the pick-up messages, which is a Desert Tomb Expedition design study, and Desert Tomb Expedition picture sheet 2 with its two new ending pictures.
- What it covers in this project: the look of the pick-up messages (`messages.look`), as seen by him, and `S13` and `S13b` having been seen by him. Both stay in `keysPending`.
- What it does not cover: it is not his last look at the scene and thing pictures (`keysPendingWords`), it settles no number, and it does not lift the hold.
