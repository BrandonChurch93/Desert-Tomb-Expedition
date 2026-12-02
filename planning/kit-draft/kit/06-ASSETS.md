# 06 · Assets

Project: Desert Tomb Expedition.

## The approved images

Every picture of the final picture set is a key (`keysPendingWords`), and `keys` in the config lists them. Each stands in `references/approved/`, a copy, byte for byte, of its file under `references/drafts/` (`now` in its entry of `keys`), and is pinned by SHA-256 hash in `references/approved/MANIFEST.sha256`. The files under `references/drafts/` stay where they are and are never edited. One key is Brandon's own look pick. Its id is `LOOK`.

- Brandon, Dec 1, 2026, 4:34 PM MT, his look pick (Round 2, pictures 1A and 1B): "For the Desert to my favorites are 1 AM one B I really can't tell the difference between them. Everything else looks great as well." (voice-typed; read as: my favorites are 1A and 1B. The manager took 1B as the single target on Dec 1, 2026, because he could not tell them apart.)

| File | Key | Target for |
| --- | --- | --- |
| `references/approved/Desert Tomb Expedition - R2 1B - 2720x1530.png` | `LOOK` | `gallery`, the look-sample unit, and the look of every inside unit: the gold, the pillars, the deep colour of the walls, the low dust and the black far end. Not its clean surfaces or where its scorpion stands (settled point SP13; `kit/04-LOOK.md`, 1. The bar) |

### The scene pictures and the thing pictures

`keys` in the config lists the scene pictures and the thing pictures, each with its file in `references/approved/`, the file it was copied from under `references/drafts/` (`now`), its sha256 and its unit. The pictures and their files under `references/drafts/` are exactly as `planning/Desert Tomb Expedition - Final Picture Set.md` lists them. That file wins over the tables below.

- The manager accepted them under Brandon's delegation. Brandon, Dec 1, 2026, 4:34 PM MT: "I'll leave it to you to keep iterating all the different scenes that you were explaining earlier once everything is done share with me here all of the scenes for the desert and the jungle so I can review and make sure that we're aligned"
- Each is a key of the final picture set (`keysPendingWords`). The opener Brandon pastes to start the build says that the final picture set is approved and that its pictures are the targets, and his paste is his word for it (`kit/10-KICKOFF.md`, Start the build). On Dec 2, 2026 each was copied to `references/approved/`, `MANIFEST.sha256` got its hash, and its entry moved from `keysPending` to `keys`, by the manager's edit to the config, before a build had started. `keysPending` is empty.
- A key is what its unit is built toward and what a still of that unit sits beside.
- A picture the manager adds later comes by addendum and stands in `keysPending` (`keysPendingWords`). It is a pending picture and not a key. It becomes a key only on Brandon's own words on it, once the manager's addendum has put them in the config. Then it is copied to `references/approved/`, `MANIFEST.sha256` gets its hash, and its entry moves from `keysPending` to `keys`, by addendum. Until then a pending picture is what its unit is built toward and what a still of that unit sits beside. It is always shown as pending and never called approved.
- Every file below exists at its path and matches the hash the Final Picture Set gives (MEASURED Dec 1, 2026). Every copy in `references/approved/` matches the sha256 its entry in `keys` gives (MEASURED Dec 2, 2026).

Scene pictures, in walking order (each file as it stands under `references/drafts/`; its copy in `references/approved/` has the same name, with no folder before it):

| Id | File | Unit | Shows |
| --- | --- | --- | --- |
| `S01` | `scene-round-1/Desert Tomb Expedition - SR1 01 Dig Camp - 2720x1530.png` | `camp` | The dig camp |
| `S02` | `scene-round-2/Desert Tomb Expedition - SR2 02 Tomb Front - 2720x1530.png` | `front` | The tomb front |
| `S03` | `scene-round-3/Desert Tomb Expedition - SR3 03 Entry Ramp - 2720x1530.png` | `ramp` | The entry ramp. Accepted with layout misses logged in the World Inventory |
| `S04` | `scene-round-1/Desert Tomb Expedition - SR1 04 Hall of Pillars - 2720x1530.png` | `pillars` | The hall of pillars |
| `S05` | `scene-round-2/Desert Tomb Expedition - SR2 05 Treasury - 2720x1530.png` | `treasury` | The treasury |
| `S06` | `scene-round-3/Desert Tomb Expedition - SR3 06 Blade Bridge - 2720x1530.png` | `bridge` | The blade bridge. Accepted with layout misses logged in the World Inventory |
| `S07` | `scene-round-1/Desert Tomb Expedition - SR1 07 Key Room - 2720x1530.png` | `keyroom` | The key room |
| `S08` | `scene-round-3/Desert Tomb Expedition - SR3 08 Gallery of Kings C - 2720x1530.png` | `gallery` | The gallery of kings, with the aisle empty |
| `S09` | `scene-round-3/Desert Tomb Expedition - SR3 09 Scorpion A - 2720x1530.png` | `gallery`, `scorpion` | The scorpion |
| `S10` | `scene-round-2/Desert Tomb Expedition - SR2 10 Burial Chamber - 2720x1530.png` | `burial` | The burial chamber |
| `S11` | `scene-round-1/Desert Tomb Expedition - SR1 11 Mask - 2720x1530.png` | `burial` | The mask |
| `S12` | `scene-round-3/Desert Tomb Expedition - SR3 12 Escape Inside B - 2720x1530.png` | `escape` | The escape, inside |
| `S13` | `scene-round-4/Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png` | `escape` | The escape, outside: the tomb front falls in the canyon court, at night, seen from inside the slot canyon between two dark walls. Pale cool light from high above on the front, a strip of stars above it, dust low over the sand. No fire and no moon in frame. 2752x1536 |
| `S13b` | `scene-round-4/Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png` | `escape` | The escape, outside: the last view, from 6 m inside the canyon mouth over open rippled sand to the camp, under the stars and the band of the galaxy. The camp's oil lamp is the only warm light, with a warm pool on the sand. A thin drift of dust at the mouth. No moon in frame. 2752x1536. Where the camp stands and how it is turned is as `world/layout.json` gives it |

`S13` and `S13b` are the round 4 pictures. In `world/layout.json` their cameras are keyed `13a` and `13b`. Brandon has seen both. Brandon, Dec 1, 2026, 11:51 PM MT, on the pictures he had just been sent, among them the sheet that holds these two: "These look great!" Both are keys of the final picture set (`keysPendingWords`).

- `S13`: `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png`, sha256 `19703bfc7b41b6e8cfd69e4af6a9533c5d0788a5d57293c693758b73d05d8a4a`.
- `S13b`: `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png`, sha256 `01a86df27d7ca47fadcdc5e73fc6f8dabae9f7c9fa3e315b6f588667f2d3f4eb`.
- The earlier `S13`, `references/drafts/scene-round-2/Desert Tomb Expedition - SR2 13 Escape Outside B - 2720x1530.png`, is retired. It is no key and no pending key, and nothing is built toward it. It stays in `references/drafts/`. It showed the tomb front on an open cliff; the route has it in the canyon court of `S02`.

Thing pictures (files named the same way):

| Id | File | Unit | Shows |
| --- | --- | --- | --- |
| `T-A` | `design-studies/Desert Tomb Expedition - DS T1 - 2720x1530.png` | `hands` | The torch |
| `T-B` | `design-studies/Desert Tomb Expedition - DS P1 - 2720x1530.png` | `hands` | The pry bar |
| `T-C` | `design-studies/Desert Tomb Expedition - DS D1 - 2720x1530.png` | `hands` | The sun disc |
| `T-D` | `design-studies/Desert Tomb Expedition - DS K1 - 2720x1530.png` | `gallery` | Kings 1 to 4 |
| `T-E` | `scene-round-1/Desert Tomb Expedition - SR1 Anchor Kings 5 to 8 - 2720x1530.png` | `gallery` | Kings 5 to 8 |
| `T-F` | `scene-round-1/Desert Tomb Expedition - SR1 Anchor Mask - 2720x1530.png` | `burial` | The mask |
| `T-G` | `design-studies/Desert Tomb Expedition - DS S1 - 2720x1530.png` | `scorpion` | The scorpion, from above |
| `T-H` | `design-studies/Desert Tomb Expedition - DS S3 - 2720x1530.png` | `scorpion` | The scorpion, head-on |

The three sheets in `references/drafts/final-set/` are the overview of the scene pictures and the thing pictures as it was put to Brandon on Dec 1, 2026. They are made from the files above and add nothing. They are not critic targets.

Sizes, read from the files (MEASURED Dec 1, 2026): `LOOK` and every other key are 2720x1530, except `S13` and `S13b`, which are 2752x1536. A judged still is made at the size of the picture it sits beside (`kit/04-LOOK.md`, 4. The lens and camera).

The design study of the pick-up messages is in `references/drafts/design-studies/`. The look the manager picked, floating words, is shown in `Desert Tomb Expedition - DS Message 2D Floating Lettering - 2720x1530.png` (`messages.look`; `kit/04-LOOK.md`, 2. What sells the subject). The other message pictures in that folder are earlier takes and looks that were not picked, and are there for reference only. None of the message pictures is a key or a critic target, and the letter size comes from the reading test in the build, not from a picture.

### Rules for every picture

- Never regenerate, replace or alter a key or a picture that stands in `keysPending`. Verify the hashes in every task (`AGENTS.md`, Stop conditions).
- Never draw on a picture or a render: no grid, cells, numbered squares, rulers or lines, and never open a copy that has them (`AGENTS.md`, Blocked turns). Compare pictures side by side, unmarked. Measure from `world/layout.json` and from the scene by code.
- How they are used: as targets to match and to measure against, and as the pictures a still sits beside. They are drawn whole only in the rough cut of Phase 1 (`kit/08-BUILD-ORDER.md`, Phase 1 · The adventure on paper and the rough cut). In the world they are never drawn whole, never used as a backdrop and never cut up for textures. A picture is turned into scenery only if the manager switches that on by addendum (`kit/03-METHOD.md`, Scenery from the pictures).
- A view that no picture shows is built from a working picture (below) and judged against the look of `LOOK` and of its unit's pictures.
- `references/drafts/` holds every round, the design studies and the rejected takes. Read only. Rejected directions are listed in `kit/02-SUBJECT.md`, Settled differences and rejected directions.

### Settled differences

- `settled` in the config holds the settled points, SP1 to SP19 and the layout entry. The entry whose id is `layout` is not an SP point: it records the rulings of `world/layout.json` and its sha256. The SP points are where the kit differs on purpose from what a picture shows. There the kit wins; everywhere else the picture wins. Each point says where it comes from. The ones that change what a view looks like: SP1 (a place starts in the state before the walker acts), SP3 (the disc), SP5 (every room inside starts dark), SP6 (the kings), SP7 (the mirrors and the oil troughs), SP8 (the treasury), SP9 (the blades), SP10 (the door seal under sand), SP13 (what `LOOK` is not a target for), SP14 (fire: the torch is lit at the camp lamp, the walker lights the ramp brazier, and the oil gutter feeds the far bowls of the bridge), SP17 (what "dark" allows), SP18 (the gallery's sixteen torches) and SP19 (the far ledge of the bridge). The full list is in `kit/02-SUBJECT.md`, Settled differences and rejected directions.
- The points are the manager's rulings of Dec 1, 2026, each following Brandon's words or the outline he read. Brandon's word changes any of them. These points rest on keys of the final picture set (`keysPendingWords`): SP3, SP5, SP7, SP8, SP9, SP12, SP13, SP14 and SP19 (the `from` field of each in the config says so).
- A new settled point comes only from the manager: by an edit to the config before a build has started, by addendum under `kit/addenda/` once a build has started. A point that changes the look, the story, a room or a creature needs Brandon's quoted words with their date (`AGENTS.md`, The manager). A conflict nobody foresaw is logged in `kit/PROGRESS.md`, sent to the manager in one line, and until an answer comes the build stays closest to the picture.

The pictures as targets. `world/layout.json` lists under `differences` each thing for which a picture is a target for the look only: for that thing the picture does not say where it stands or how large it is, and the layout wins (settled point SP4). The list below repeats `differences`, one line for each entry and in the layout's order, and its numbers are the layout's, in metres. If the two lists differ, `world/layout.json` wins.

- `LOOK`: not a target for the height of the kings in the frame (the nearest crown is just over the mark) or for where the scorpion stands (settled point SP13).
- `S01`: not a target for the height of the cliff behind the camp. The cliff tops are out of frame.
- `S03`: not a target for the right ceiling edge of the ramp or for the slope. The picture reads level; the ramp drops 3.5 over 28.
- `S04`: not a target for the size of the far door. It is built 4.0 x 6.0; the picture reads about 5.3 x 8.
- `S07`: not a target for the heights in the key room. The far door reads 1.65 high against 2.0 built, and the far torch 1.1 up against 1.9.
- `S09`: not a target for where the scorpion stands. The picture has it at the key room end; the fight is at the far end, as the outline has it.
- `S10`: not a target for the eye height (a raised view; the camera stands 3.1 m over the floor), the short troughs or the front step.
- `S11`: not a target for the lid's push or the fire beside the box.
- `S12`: not a target for the end wall of the gallery. The picture shows it much nearer than the gallery's length allows.
- `S13` (`13a` in the layout): not a target for where the broken lintel, the cracks, the split figure and the sand pour are or how large they are. The layout does not hold them as boxes.
- `S13b` (`13b` in the layout): not a target for where the camp's things stand or how near the camp looks. The picture has the tent, the table with the lamp and the open crate from left to right, with the camp about half as far off. The camp stands as `S01` and the layout have it: about 30 out, with its things in the mirror order of `S13b`, since the last view looks at the camp from behind. `S13b` is the target for the night, the stars, the canyon mouth and the lamp's glow.
- `S06`: not a target for the shut gilded door leaves. The doorway is built open and plain inside the gilded surround, under the sun disc, between the two pillars (settled point SP19).
- `S10`, the size of the room: not a target for the room's proportions against its doorway. The chamber is built 1.25 times the size the picture reads (6.25 x 7.5 against 5 x 6; the sarcophagus 1.0 high against about 0.6 to 0.8), the doorway stays 2.2 wide, and the ceiling is 4.2.
- `S11`, the size of the box: not a target for the mask against the box. The box is built 1.5 wide and the mask stays life size, so the mask fills less of the box than the picture shows.

More differences are rulings of the manager (Dec 2, 2026), not lines of `world/layout.json`:

- `S03`: not a target for where the pale shafts enter. They are daylight through the doorway at the top of the ramp, behind the walker.
- `S06`: not a target for a shaft of light from above the far door. That light is the fire bowls' on dust and smoke; no opening is built.
- `S12`: not a target for a light of its own in the far doorway. The haze is dust in torchlight.
- Every picture: not a target for the torch's holders, which no picture shows. The builder places them, as the outline has them (`kit/02-SUBJECT.md`, What the walker can do).

## Generated and working pictures

- What may be generated (`kit/03-METHOD.md`, Where image generation and other tools help): material sheets, height maps and normal maps for the materials in `kit/02-SUBJECT.md`, Materials; and one working picture for each view in `kit/02-SUBJECT.md`, Views no picture shows.
- With what (the manager's call, Dec 2, 2026): pictures are generated with the workspace's own picture generator, the one the build chat has without any account or key of Brandon's. Using it opens no new account and needs no card. It uses the credits of the chat it runs in: how many is UNKNOWN, and what bounds it is `work.takesPerAsset` takes of one asset. Its terms for what it makes are unread, so no picture the build generates is committed to the public repo before Phase 0 has read them and written their row (Terms of the tools, below). The recipe of each kept picture records the tool and its version as the workspace names them. If the workspace has no picture generator, the builder says so on one `FOR THE MANAGER:` line and makes surfaces by script and from photographs whose terms allow it (Terms of the tools, below).
- A working picture is made before its view is built, in the look of the keys, and kept in `references/working/<unit>/`. Pass `LOOK` and the unit's pictures as references, so that what comes back belongs to the same world. At most `work.takesPerAsset` takes of one asset; then use the best one and log it.
- A working picture guides the build. It is never a critic target, never the bar, and never shown to Brandon as approved. Its row in `ASSETS.md` says "working picture", which view it stands for and which pictures were passed to it.
- A generated picture that becomes a texture gets a row in `ASSETS.md` and its recipe (below) before it is used. A texture is checked beside the picture it serves by its maker's own eye before it is kept.
- Kept working pictures are attached to a delivered status, named as working pictures (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4). A working picture never waits for a pick.
- The walker's hands are not made from a picture-to-model tool, in any case (`kit/03-METHOD.md`, Where image generation and other tools help).
- Never in any picture, generated or built (the planner's list, from the look briefs): a real person or a likeness of one; a real brand or logo; a copy of a real monument, statue, mask or carving; readable text that the kit did not ask for.
- Every frame of the film is drawn from the world in `capture` (`kit/03-METHOD.md`, The performer). No frame of the world or of the film comes from a video generation model.

## Terms of the tools

- In Phase 0, write in `ASSETS.md`, Terms of the tools, one row for each tool that makes a picture, a sound or a model: the tool, the address of its terms, the date read, and what the terms say about use in a public world on the web and in a published film. Label each claim MEASURED, STATED or UNKNOWN (`kit/shared/HOUSE-RULES.md`, Reporting).
- Prefer a tool whose terms clearly allow these uses. A clear restriction goes under "For Brandon to decide" in `kit/PROGRESS.md` and to the manager in one line; it does not block the work, and the keys are kept either way.
- A tool that needs a sign-up or a spend of Brandon's (scenery from the pictures, which would be made with World Labs Atlas; a paid picture-to-model service, of which none is named) is used only after the manager has switched it on by addendum (`method.scenery`, `method.heroMeshes`). Its terms get their row before its first file is kept. The build never signs up for a service and never spends on one. For either one the addendum names the service and quotes the terms for what it makes; for a paid picture-to-model service that is the licence of its outputs. A service whose terms limit where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the terms' own words. No part of the build rests on such a service: `method.scenery` is "baseline" and `method.heroMeshes` is "script", and the script route carries no such limit (the manager's call, Dec 2, 2026; `kit/03-METHOD.md`, Scenery from the pictures and Hero things).
- A photograph or a surface set from outside is an outside file. Its terms are read and its row is written before it is used, as Third-party files, below, says: public domain, CC0, or a licence that clearly allows these uses. A web photograph kept as a study reference is never one of them.

The tools the kit names, each with what planning read of its terms (the manager's call, Dec 2, 2026). Phase 0 reads every one again and writes its row:

- World Labs Atlas (scenery from the pictures; off: `method.scenery` is "baseline"). Terms: https://docs.atlas.worldlabs.ai/terms-of-service.md, sections 2.3 and 9.30, last updated November 10, 2026. STATED there: what paid use through the developer key makes is the customer's, for any purpose; what free, trial or promotional credit makes stays World Labs' and is for personal, non-commercial use only. So a room made on free credit never ships. The rest is in `kit/03-METHOD.md`, Scenery from the pictures.
- ElevenLabs (every generated sound; `kit/12-SOUND.md`). Terms: https://elevenlabs.io/terms-of-use and https://elevenlabs.io/creative-terms, Exhibit 4 (Sound Effects), section 2 (Use of Output); each says it was last updated 09 October 2026; read by the manager Dec 2, 2026. STATED there: a user on a paid plan "may use the Services for commercial purposes"; "as between you and ElevenLabs, you retain all rights in and to your Output", except as the terms set out; Output may be used "by incorporating it into films, trailers, advertising, video, games, applications, and other productions", "for commercial purposes only where your plan permits commercial use"; those rights hold "only in respect of Output combined with other material"; and you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds". Brandon's plan: Creator, on the calls of Nov 25 to 29, 2026 (STATED, `planning/ElevenLabs Sound Effects - Model and Price Research.md`); his plan now is UNKNOWN: it is read from the account in Phase 0, at no cost, now that the cap and the credits kept for his notes each hold a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`; `kit/12-SOUND.md`, 5. Spending), and the builder writes the plan in the row of `ASSETS.md`. So the build offers no sound on its own: not as a download, not as a sample, not as a library. The rule, until Brandon has answered the question of where generated sound may live: no generated sound is committed to this repo as a file of its own, and none is published at an address by itself (the manager's call, Dec 2, 2026). The sound files live in the private sound repo, cloned at `audio/private/`, which this repo ignores (`elevenlabs.sourceRepo`). The live world loads packs, several sounds in one file, copied into `public/audio/` at build time, and `public/audio/` is ignored by this repo too. Samplers, the videos of the sound test, stems and the mixed soundtrack as files of their own are never committed to this repo and never published at an address: they reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture. All of it is in `kit/12-SOUND.md`, 10. Where the sound files live. The clips of the bracket test come from a speech model, which Exhibit 4 does not cover. STATED in ElevenLabs' terms of use (https://elevenlabs.io/terms-of-use, read by the manager Dec 2, 2026): "Except as expressly set forth herein, as between you and ElevenLabs, you retain all rights in and to your Output." Whether another term limits a sound made by the speech model is UNKNOWN. The clips are kept as every generated sound is kept, in the private sound repo, and reach Brandon in the chat; none ships.
- The workspace's own picture generator (working pictures, material sheets and surface maps). UNKNOWN: read in Phase 0, before any picture the build generates is committed to the public repo. If its terms clearly forbid use in a public world on the web or in a published film: no generated picture is committed or ships, surfaces are made by script and from photographs whose terms allow it, and the restriction goes to the manager in one line and under "For Brandon to decide". If its terms are silent or unclear, or cannot be found: the row says UNKNOWN with what was looked for, one `FOR THE MANAGER:` line says so, and the work goes on with generated pictures (the manager's call, Dec 2, 2026). If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question.
- Blender, run with no window (models, skeletons, actions, pre-broken pieces and the baked light). UNKNOWN: read in Phase 0.
- `ffmpeg` and `ffprobe` (every video and every sound measurement). UNKNOWN: read in Phase 0.
- The code the world runs on and is tested with (TypeScript, Vite, Meta's Immersive Web SDK with the three.js build it ships with, vitest, playwright-core on the workspace's Chromium; `kit/05-ARCHITECTURE.md`, Stack). UNKNOWN: read in Phase 0.
- Spark (it draws splat scenery, and is used only if scenery from the pictures is switched on). UNKNOWN: read in Phase 0.
- The two hosts, the build chat's own app hosting and Vercel (`kit/05-ARCHITECTURE.md`, Hosting and the live address). UNKNOWN: read in Phase 0.
- A paid picture-to-model service. None is named and none is in use (`method.heroMeshes` is "script"). If one is ever switched on, the addendum names it and quotes its licence, as above.

## Music and sounds

- House rules: `kit/shared/HOUSE-RULES.md`, Music and sound. The rules of this project: `kit/12-SOUND.md`.
- The music is Brandon's own file, hand-picked by him. There is none yet (`music.file`). When it arrives it is logged in `ASSETS.md` as cleared, kept unchanged under `music.sourceDir` (`audio/private/music/source`, in the private sound repo and not in this one; `kit/12-SOUND.md`, 10. Where the sound files live), and no licence question is raised [HOUSE-RULES.md, 16]. What the film plays is made from it by `kit/12-SOUND.md`, 7. Music. No music is generated (`music.generated`).
- The sounds are the cues of `sound/cues.json` (`kit/12-SOUND.md`, 3. The list). No call to ElevenLabs of any kind is made, not even a test, before the cap and the credits kept for his notes are each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`) [HOUSE-RULES.md, 17; for the credits kept, the manager's call, Dec 2, 2026]. No paid call is made before the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). The sound model is `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). The sound test is row 1 of `elevenlabs.order`, and it is bought inside the first cap (`elevenlabs.cap`) less the credits kept for his notes. The full cap (`elevenlabs.capAfterSoundTest`) comes into force only by the manager's addendum, once he has approved the sound test (`elevenlabs.soundTest.approvedWords`). The clips of the model test are part of Review stop 2, marked A and B, with no model name, and do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. If he names a model, the manager's addendum sets it (`kit/12-SOUND.md`, 5. Spending).
- A pick-up message makes no sound. Cues U01 and U02 stay in `sound/cues.json` and are not bought while `messages.look` is floating words.
- Every kept generated sound gets a row in `ASSETS.md` and a committed record in `audio/records/<cue-id>.md`: tool and model, the prompt as sent, settings, credits by the API's own answer, takes, measured length, loudness and peak, the check results, listening status `UNKNOWN`, and the date.
- Every paid call is in `audio/LEDGER.csv` (`kit/12-SOUND.md`, 5. Spending).
- There is no voice in this project (`elevenlabs.voice`): none in the world and none in the film. The bracket test of the sound test is the one use of a speech model, and its clips are heard there and nowhere else (`elevenlabs.bracketTest`).

## Built assets

### Sizes and formats

- Models: binary glTF (`.glb`) written by headless Blender, with skeletons and actions inside for the creatures and for anything that swings, rolls or breaks. Geometry compressed with meshopt where the three.js build in use reads it.
- Textures: KTX2 (Basis) where the workspace can make and read it, with PNG or WebP as the fallback, logged. Colour maps in sRGB; normal, roughness, height and light maps as linear data. Light maps keep enough range not to band in the dark (`kit/04-LOOK.md`, 7. Grain and banding).
- Baked light: one set for each fixed source, so that each can be on or off by itself (`kit/03-METHOD.md`, Light and the carried light).
- Two sets from one source: the full set for the `film` and `preview` tiers, and a smaller set for `rough` inside `budgets.rough`. A tier changes how a thing is drawn, never what it is, where it is or what it does.
- Sound the world loads: packs, in the format `kit/12-SOUND.md` settles in Phase 0; sources stay lossless in the private sound repo, under `audio/private/sfx/source/`, where the account allows it (`kit/12-SOUND.md`, 10. Where the sound files live).
- Size caps: no committed file over `repo.maxFileMb` MB. No shipped file over `repo.hostedFileMaxMb` MB: split a large light map, model, script or long sound to fit. The whole shipped site fits `budgets.site` (`npm run hostcheck`). See `kit/shared/PERPLEXITY-FACTS.md`, Hosting limits.

### Recipes

Every asset the world loads can be made again from the repo.

- A model, skeleton, action, pre-broken piece or light bake is made by a script under `pipeline/`, from `world/layout.json` and the pictures. The script is the recipe. Hand work in a Blender window is not possible here and is not allowed: nothing ships that a script cannot rebuild.
- The one exception is a splat file, and only if the manager has switched scenery from the pictures on. The addendum that switches it on records the paid call that made each file (`kit/03-METHOD.md`, Where image generation and other tools help).
- A `.blend` source that a script reads or writes is committed beside the script while it is under the size cap; otherwise the script builds it from nothing.
- A generated picture or texture has `RECIPE.md` in its own folder under `pipeline/` or `references/working/`: the files it covers, the tool and its version as the workspace names them, the inputs, the exact prompt or command, how many takes were made, why this one was kept, and the date.
- A bought sound is kept in the private sound repo, and its record (above) is committed in this one. The record holds what was sent, so the sound is never bought a second time to rebuild it. The packs the world loads are built from `audio/private/sfx/ship/` at build time (`kit/12-SOUND.md`, 10. Where the sound files live).
- The performer's take is a list of inputs under `src/perform/`. With `seed` it is the recipe of every frame of the film (`npm run perform`).
- `parts/PARTS.json` holds the hash of every part's file (`kit/05-ARCHITECTURE.md`, Placeholders).

## Third-party files

### Where to look

- Public domain and CC0 collections first: Poly Haven for surfaces, skies and lights, ambientCG for surfaces. Fonts under the SIL Open Font License, served from the site itself and never from another host.
- Code: packages from npm under MIT, Apache 2.0, BSD or ISC licences. A tool under GPL or AGPL may be used at build time under `pipeline/` and never ships to the browser.

### Rules

- Every outside file gets its row in `ASSETS.md` (file, address, licence, credit, date) before it is used, and its line in `CREDITS.md` with its source and its licence in the same commit.
- Only public domain, CC0, or a licence that clearly allows commercial use in a public world on the web and in a published film. A licence that asks for credit also gets its line in the credits of `README.md`.
- Nothing taken from a game, a film or a paid pack. No real brand or logo. Open and look at every outside file before it ships.
- The vendor sample files used in the planning tests are evidence only and never ship (`kit/03-METHOD.md`, What has been measured before).
- Nothing is copied from the studio's Metal Cabin repo: it is private and this repo is public (`kit/03-METHOD.md`, What has been measured before).
- Web photographs and frames are study references only, in `references/cache/`, which git ignores. At most `work.studySources` of them. They are never traced, never used as a texture and never shipped.

## What is committed

See `kit/shared/HOUSE-RULES.md`, Repos and Portfolio Live link.

| Committed | Not committed |
| --- | --- |
| Code, configs, `world/`, `sound/`, pipeline scripts, recipes, prompts, sound records, the ledger, scorecards, logs | Takes that were not kept, caches, checkpoints, drawn frames and video chunks (`out/work/`) |
| What the world loads (`public/`), under the caps, but for the sound packs in `public/audio/` | Large films and full clips (`deliver/`, ignored by git): they reach Brandon attached to a message and on the review page |
| Kept stills and comparison images (`out/`), kept working pictures with their recipes (a generated one only once the row of the picture generator is written; Terms of the tools), the source of the review page (`review/`), and, of the sound, text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index, `audio/packs.json` | Study photographs (`references/cache/`), any file over the cap, and any generated sound as a file of its own: every take, every kept sound file, the packs (`public/audio/`), the samplers, the videos of the sound test, stems and the mixed soundtrack (`audio/private/mix/`). The sound files and his music file are in the private sound repo, cloned at `audio/private/`, which this repo ignores (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live) |
| `references/approved/` with its manifest, and `references/drafts/`, never rewritten | Keys, tokens and passwords, in any form |

Commit built binaries when a unit or a phase lands, after the best take is chosen, not while tuning.
