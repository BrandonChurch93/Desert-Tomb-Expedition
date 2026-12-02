# 05 · Architecture

What every phase relies on. Inner workings are the builder's choice; a better structure is allowed if it keeps these names and rules, and is logged.

Project: Desert Tomb Expedition. Kind: interactive 3D piece (also gets a film).

## Stack

- TypeScript, Vite, and Meta's Immersive Web SDK (`@iwsdk/core`) with the three.js build it ships with (`three` is installed as an alias of `super-three`). The SDK gives the headset session, tracked hands and controllers, grabbing, movement, physics, and a headset emulator. The test runner is vitest.
- Starting versions: `@iwsdk/core` 1.1.0 with `three` as `npm:super-three@0.185.0`, the pair the studio's last headset test and the VR Poker kit use (STATED in the VR Poker kit). Phase 0 pins every version with a lockfile and moves up only for a fix this build needs, logged.
- A headless browser driver, playwright-core, on the workspace's own pinned Chromium. Installing never downloads a browser. If the workspace has none, Phase 0 installs one into a git-ignored folder and records its version.
- `ffmpeg` and `ffprobe` for every video and every sound measurement.
- Build-time tools live under `pipeline/`: headless Blender, run by script (every model, rig and light bake), and the scripts that buy and measure the sounds. None of them ships.
- Spark (`@sparkjsdev/spark` 2.4.0) is added only if the scenery addition is switched on by an addendum (`method.scenery`; `kit/03-METHOD.md`, Scenery from the pictures). Until then it is not installed.
- Ruled out: a second renderer or 3D engine, a page framework, any network call at run time other than the site's own files, analytics, and anything that reads a wall clock on the way to a pixel or a decision.
- One render path in every mode and on every machine: WebGL2 core through the SDK's three.js, with only the extensions Phase 0 proves portable, so software drawing in the cloud matches a real graphics card.

## Folders

One owner per folder, so agents can work at once. From the blockout on, the build team and the quality team own separate folders; a change across the line goes in `kit/REQUESTS.md` and the lead passes it on. See kit/shared/quality-bar.md, Two teams.

```
config/showcase.json   every number, id, name and path the kit sets
world/                 inventory.json and layout.json: the planning data, changed only by addendum
sound/                 cues.json: the sound list (name and description of every cue), changed only by addendum
pipeline/              build-time tools: Blender scripts, bakes, sound buying   (owner per subfolder)
src/core/              renderer, sampler, seeded random, time, post             (quality team: look settings)
src/world/<group>/     shared look: materials, light, fire, dust, sand          (quality team)
src/scenes/<unit>/     one folder a unit: staging, mechanisms, timing           (build team)
src/creatures/<id>/    rig, gait and behaviour                                   (build team; surfaces are the quality team's)
src/hands/             tools, grips, holders, the pick-up messages              (build team)
src/walk/              moving, the set-back, state                              (build team)
src/perform/           the performer: the written performance for head and hands (build team)
src/film/              timeline, shots, the cut, the portfolio loop             (build team)
src/capture/           the frame interface
public/                what ships; public/audio/ holds the sound packs, copied in at build time, ignored by git
audio/  cut/           the sound records and the ledger (text only), music map, cut list (build team)
audio/private/         the private sound repo, cloned here and ignored by git   (build team)
.gitignore             ships with the kit with two lines, audio/private/ and public/audio/; the build adds its own
parts/PARTS.json       every part, its unit, its state
tools/                 helper commands
references/            approved/ and drafts/, never rewritten
review/                source of the public review page
deliver/               files for Brandon; large films ignored by git
out/                   kept stills and clips; out/work/ ignored by git
kit/shared/            house rules and shared files, copied in at planning and again at Phase 0
kit/sheets/            one page a unit, <unit>.md: what that unit needs         (the unit's owner)
```

- A unit of `units` that is an area has its folder in `src/scenes/<unit>/`. A unit that is a creature (`scorpion`) has its folder in `src/creatures/<id>/`. The unit `hands` is `src/hands/`.
- `pipeline/` by subfolder (the planner's call, Dec 1, 2026, after the VR Poker kit): `pipeline/blender/<unit>/` holds a unit's shape, rig and export scripts (build team); `pipeline/blender/look/` holds materials, surface maps and light bakes (quality team); `pipeline/sound/` holds the paid calls, cutting, measuring, packing and the ledger (build team).
- `gallery` is the look sample. Until "Look lock" is written in `kit/PROGRESS.md`, the quality team also owns `src/scenes/gallery/` and `pipeline/blender/gallery/`; then they pass to the build team, logged. In Phase 3 the quality team also builds the parts of `burial`, `keyroom`, `bridge` and `pillars` that a frame of Review stop 1 has in a straight line of sight, to the finish the frames of the stop need and no further (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Each stays a part of its own unit in `parts/PARTS.json`, where its row carries the mark `sample` until its unit has finished it, and is finished in Phase 4 with its unit: a unit goes to its critics with no row still marked `sample`. Each is made in a subfolder `sample/` of its unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those subfolders as it owns the gallery's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line. In Phase 4 the build team finishes each part with its unit and does not start it over: what Phase 3 made is kept and built on, and where the stop had a part only far off it stays as the part's far form. The scorpion, which the stop has in sight where it rests, is built in Phase 3 in its own folders, `src/creatures/scorpion/` and `pipeline/blender/scorpion/`, by the build team, with its surface by the quality team (the manager's call, Dec 2, 2026).
- `world/` and `sound/` change only by an addendum in `kit/addenda/`. The build never edits a size, a place or a cue's name or description in them. The prompt of each sound is written by the build, at no cost, and kept in `audio/records/`: the prompts of the model test and of the test list before the first paid call, the prompts of the rest of the list before row 2 of `elevenlabs.order` (`kit/12-SOUND.md`, 4. Making a sound).
- Where the sound files live (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 10. Where the sound files live). No generated sound is committed to this repo as a file of its own, and none is published at an address by itself. The private sound repo (`elevenlabs.sourceRepo`) is cloned at `audio/private/`, which this repo ignores. Its folders: `audio/private/sfx/source/` holds every take as bought, `audio/private/sfx/ship/` the files the world's packs are made from, `audio/private/packs/` the packs, `audio/private/videos/` the samplers and the videos of the sound test, `audio/private/mix/` the stems and the mixed soundtracks, and `audio/private/music/source/` his music file, unchanged (`music.sourceDir`). `public/audio/` holds the packs, copied in at build time, and this repo ignores it too. Of sound this repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index, `audio/packs.json` (`elevenlabs.sourceRepo.packIndex`): text that names each pack, each sound in it, and that sound's start and length. It is not under `public/audio/`.
- `kit/sheets/<unit>.md` is a unit's sheet. The unit's owner writes it before work on the unit starts, and makes it again after any addendum that names the unit. Where the quality team builds parts of a unit in Phase 3, in the unit's `sample/` subfolders, the unit's owner writes the sheet before those parts are started. It gathers what the kit says of that one unit, each line with its file and heading, and adds nothing: where the sheet and a kit file differ, the kit file is the plan (`AGENTS.md`, Memory). It is not a contact sheet, which `npm run sheet` makes.
- One agent per unit folder at a time; a `sample/` subfolder counts as a folder of its own while the quality team owns it (above). The split may be changed if one owner per folder is kept and the change is logged.

## The config

- `config/showcase.json` holds every number, id, name and path, validated at startup. No other file repeats its values. `config/look.json` holds the look's numbers and nothing else (`look`); the quality team owns it. It does not exist at the start: the quality team creates it in Phase 3, with the keys `look.note` lists (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)). Until then its absence is not a startup failure.
- Startup fails loudly on a missing key; a reference to a unit, view, key, creature, tool or sound id that does not exist; a unit with no view `<unit>.test`, or a look-sample unit with no view `<unit>.look`; a view whose `beside` is "none" and whose `lookTargets` list is missing or empty, or names an id that is not in `keys` or `keysPending`; a picture of `keys` that is missing, or whose sha256 is not the one recorded there; a `world/layout.json` whose sha256 is not `world.layout.sha256`, or a `world/inventory.json` whose sha256 is not `world.inventory.sha256`; a `clock.tickHz` that `clock.captureFps` does not divide evenly; a `film.fps` or `formats.preview.fps` that is not equal to `clock.captureFps`; a `film.bodySeconds` over `film.maxSeconds`; a `film.moments` that does not hold nine; a `budgets.site.largestFileMb` that is not equal to `repo.hostedFileMaxMb`; a thing in `messages` that `hands` does not name; a `danger.healthBar` or `danger.gameOver` that is not false; a `quality.hours` that is not a number; a `quality.pickedOn` that does not hold Brandon's words with their date (while it still begins "Not picked yet." it does not); or a `hold.liftedWords` that does not hold Brandon's own words lifting the hold on the final plan, with their date (while the slot is open it does not).
- A picture of `keysPending` that is missing, or whose sha256 is not the one recorded there, is not a startup failure. Startup logs a warning, the build goes on from the rest, and the status carries one `FOR THE MANAGER:` line (`AGENTS.md`, Stop conditions).
- An `elevenlabs.cap` that is not a number is not a startup failure, and neither is an `elevenlabs.heldForNotes` that is not a number. A paid call needs the cap and the credits kept for his notes, each a number: while either is not a number no call to ElevenLabs of any kind is made, not even a test (`kit/12-SOUND.md`, 5. Spending).
- A build with no sound packs is not a startup failure either. A deploy made from this repo alone builds a silent world (Hosting and the live address, below).
- `quality.aim` 9, `quality.minimum` 7 [HOUSE-RULES 3]. `quality.hours` is settled by Brandon's words of Dec 2, 2026 (`quality.pickedOn`) [HOUSE-RULES 3]. So are the final resolution (`film.finalResolution`; `film.finalResolutionWords`) and the three review stops (`review.stops`; `review.words`). He named none of the three himself. A number stands alone in `quality.hours` and in `elevenlabs.cap`; the words it rests on, with their date, stand in `quality.pickedOn` and `elevenlabs.capWords`. His words lifting the hold stand in `hold.liftedWords`, with their date, and the whole exchange of that morning, in order, in `hold.exchange`. `elevenlabs.cap` holds the cap in force: the first cap, for the sound test. Its number is inside his words and is what the manager told him on Dec 2, 2026; it is named in the opener he pastes (`kit/10-KICKOFF.md`, Start the build); it is not a number he named. The full cap, his own number, stands in `elevenlabs.capAfterSoundTest` and is not in force. The cap is raised only by the manager's addendum, which puts his own words approving the sound test, with their date, in `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending). `elevenlabs.heldForNotes` is the manager's number, not Brandon's: the manager sets it with the cap.
- The config name, README heading, package name, page title and every exported file prefix are the project name. See kit/shared/HOUSE-RULES.md, Project names.

The top-level keys, in the file's order:

| Key | What it holds |
| --- | --- |
| `version` | The version of the config's shape |
| `name` | The project's name, in full |
| `slug` | The name for addresses and the package |
| `kind` | The kind of project |
| `plan` | Which plan this kit is: the showcase version, and what comes after it |
| `hold` | Brandon's hold on the final plan, which he lifted on Dec 2, 2026: his own words that lifted it, with their date (`hold.liftedWords`), the whole exchange of that morning, in order (`hold.exchange`), and the note that tells the hold (`hold.note`). The start check stays as a rule: nothing starts from a kit whose `hold.liftedWords` does not hold his words with their date (`kit/08-BUILD-ORDER.md`, Before Phase 0, in every task) |
| `seed` | The one seed of the world, the tests and the takes |
| `seedNote` | Where the seed is used and when another may be named |
| `repo` | The repo's address and branch, the file size limits, that it is public, and where the shared rules come from |
| `host` | Where the live address is hosted while building and afterwards, the headset feature to check, and how the sound packs reach the live address (`host.note`) |
| `quality` | The aim, the minimum, the hours and the words that settle them (`quality.pickedOn`), the judged clip's length, the measures |
| `review` | Brandon's words on the review stops, and the stops: phase, what each shows, what each holds |
| `manager` | The manager's name and chat, Brandon's words on it, how often it looks, the two line openers |
| `work` | The working numbers: tries, waits, gaps between statuses, agents at once, step length, free disk, status screenshots |
| `units` | Every unit by id: its name, area, whether it is the look sample, what it is, its pictures |
| `views` | One test view a unit (`<unit>.test`), the look sample's view at the camera of `LOOK` (`<unit>.look`), and `whole.film`. `beside` names the one picture a still sits next to. A view that stands at no picture's camera has `beside` "none" and a list `lookTargets`, the pictures the critics read for the look of the thing or place, not for the camera |
| `keys` | Every picture of the final picture set, with file, sha256 and unit: the picture Brandon picked himself, `LOOK`, with his words, and every scene and thing picture. Each is a key of the final picture set (`keysPendingWords`) |
| `keysPending` | Empty. It stays for a picture the manager adds later by addendum, which stands here until Brandon's own words on it are in the config; its rules stay (above) |
| `keysPendingWords` | Brandon's words of Dec 2, 2026 on which every scene and thing picture became a key, and what those words answer |
| `settled` | The settled points, on which the kit beats a picture |
| `world` | The paths of `world/inventory.json` and `world/layout.json`, with their sha256 (`world.inventory.sha256`, `world.layout.sha256`) |
| `walk` | Eye height, the body's width (`walk.bodyWidthM`), walking and running speeds, the turn rules. The walk's length, three things kept apart: the outline's estimate (`walk.routeMinutesEstimate`), what `world/layout.json` gives (`walk.measured`), and the floor for the performer's whole play (`walk.minPlayMinutes`) |
| `danger` | No health bar, no game over, the set-back, the flash. Each cause in `danger.causes` carries the id of its set-back sound (`cue`); `danger.returnCue` is the sound of the return. The escape has one cause for each of its rooms |
| `hands` | The tools, where each rides when it is not held, which hand |
| `messages` | The pick-up messages: his words, the things, the words of each, where they float, their look, the numbers. The things taken later in the walk (`messages.neededLater`); the brush, which is on the belt from the start, is listed there too. Where each thing comes back when it cannot be reached (`returnsTo`) |
| `creatures` | Each creature: its unit, what it does, hits to fall, what it never does |
| `performer` | His words on the film looking played by a person, and the performer's rules |
| `method` | Which scenery and hero-thing method is on, and the method notes |
| `look` | The look file `config/look.json`, the target `LOOK`, his words on the bar, and the light groups (`look.lightGroups`; `kit/04-LOOK.md`, 3. The light) |
| `clock` | The fixed clock: ticks a second, steps inside a tick, the capture rate, the catch-up limit |
| `formats` | Sizes and rates: `formats.preview`, `formats.sceneStill`, the field of view in capture, and where the final size comes from |
| `tiers` | `rough`, `preview` and `film`: samples a frame and what each is for |
| `film` | Length limits, frame rate, final resolution and the words that settle it (`film.finalResolutionWords`), the two cuts, the nine moments, the prompt text, the shot and cut rules, and the portfolio loop (`film.loop`) |
| `export` | The name of every delivered file |
| `elevenlabs` | The cap in force, which is the first cap, and the words it rests on (`elevenlabs.capWords`); the full cap (`elevenlabs.capAfterSoundTest`); the credits kept for his notes (`elevenlabs.heldForNotes`, the manager's number); the sound model, which is the manager's pick, and Brandon's words if he names one (`elevenlabs.soundModelWords`); the sound test with its test list (`elevenlabs.soundTest`, `elevenlabs.soundTest.cues`) and his words approving it, once he has (`elevenlabs.soundTest.approvedWords`); the model test, the price test and the bracket test (`elevenlabs.bracketTest`); the private sound repo (`elevenlabs.sourceRepo`); stated prices, the order of spending, the retries, the checks |
| `music` | That no music is generated, his words, the file and the folder it is kept in, in the private sound repo (`music.sourceDir`), the grid rules |
| `mix` | Loudness, peak, and how beds and events sit against each other |
| `budgets` | Live limits at the `rough` tier, none at `film`, and the site's sizes |

- Keys the builder may tune, each change logged with the reason: everything a config note calls a starting number (the body's width, the speeds, the step length and the turn numbers in `walk`, `danger.flashSeconds`, the numbers in `messages`, `clock.physicsSubsteps`, `budgets.rough`, `budgets.site.totalMb` and `budgets.site.firstLoadMb`, `mix`, `elevenlabs.checks`), each until the point its own note names, and what `kit/01-BRIEF.md`, What the Builder may tune, lists. A number in `elevenlabs.checks` is changed only when a check is shown to misread a file; the reason is logged and every kept file is checked again.
- Never tuned by the build: `hold`, `quality`, `review`, `keys`, `keysPending`, `keysPendingWords`, `settled`, `world`, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords`, `elevenlabs.capAfterSoundTest`, `elevenlabs.soundTest`, `elevenlabs.bracketTest`, `elevenlabs.sourceRepo`, `music`, `film.maxSeconds`, `film.finalResolution`, `film.finalResolutionWords`, `film.moments`, `walk.routeMinutesEstimate`, `walk.measured`, `walk.minPlayMinutes`, the words in `messages`, and what `danger` forbids. `method.scenery` and `method.heroMeshes` change only by the manager's addendum. Once a build has started, six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
- Any other key changes only on Brandon's word, or by the manager inside what `AGENTS.md`, The manager, lets the manager decide.

## The state

- There is one state for the whole walk. The picture is a function of that state and the tick.
- The state is: where the walker is, and the pose of the head and both hands; what each hand holds, and where each tool rides when it is not held (the torch in an iron holder, the pry bar in its belt loop, the brush on the belt, the sun disc and later the key in the canvas satchel on the left hip); which fires are lit, the torch among them; which mechanisms are done (the seal brushed clear, the disc fitted and turned, the mirrors, the chest, the bridge chain, the key, the gears jammed, the lid, the mask taken); where every loose thing lies; the creature's state (the scorpion's place, mood and hits taken); the set-back point of the obstacle the walker is in (in the escape, the point of the room named below, wherever the walker is caught); which messages show; and, in the escape, the room furthest toward the way out that the walker has come into (at the start of the escape, the burial chamber), how that room stood when the walker came into it, how far the sand has risen in each room and how far the cave-in has come.
- The state changes only at a tick, from the seed and the inputs of that tick: the poses of the head and both hands, what each hand grips or lets go, and the move and turn asked for. A headset's tracked hands or controllers, a desktop's mouse and keys, and the performer all become the same inputs. The performer and a live visitor drive the same state through the same code.
- A hit, a fall or the rising sand catching the walker does three things and nothing else: the picture flashes for `danger.flashSeconds`, the walker stands at the set-back point, and the obstacle is put back as `kit/02-SUBJECT.md`, How danger works, says for it.
- In the escape a set-back puts the room of the walker's set-back point back as it stood when the walker came into it on the way out: its sand at that level, and what falls or breaks there standing again, to fall again as the walker goes; in the bridge room the bridge whole, the four blades hanging again and falling into the shaft again before the walker reaches each. Rooms behind the walker stay as they are, and what the walker did on the way in stays done. The sand of a room behind the set-back point does not catch the walker who stands at or beyond that point. The set-back point is that of the room furthest toward the way out that the walker has come into: a room counts as come into when the walker passes its point going out (the line through the point, across the way), it is set as the walker passes that room's point going out, it never moves back, and where the walker stands when caught does not change it. After any set-back in the escape the mask is in the walker's hand (the manager's call, Dec 2, 2026; `kit/02-SUBJECT.md`, How danger works).
- It enters by a preset and a seed. `src/capture/presets.ts` names the presets: the start, the start of every unit, every set-back point, the look sample before and after the walker's work on it, and the start of the escape. An address may name a preset (Modes, below). A bad value is repaired to the nearest good one with a console note; it never fails a visitor.
- Nothing is kept between visits (`kit/01-BRIEF.md`, Not in this project). A reload starts at the dig camp.
- Load order and memory: `kit/02-SUBJECT.md`, Performance and audio in the app. In `capture`, everything a take needs is loaded before a frame is drawn.

## Determinism

A drawn frame is a pure function of its take, its tick, the format, the tier and the committed inputs. This is what makes frame-exact recording possible.

- No `Math.random`, `Date.now` or `performance.now` in anything that reaches a pixel or a decision. One seeded generator, with a named stream per system so that adding a call in one system does not shift another.
- The seed is `seed` in every mode (the planner's call, Dec 1, 2026): every visitor walks the same world, and the film is recorded from that world. A test or a take may name another (`seedNote`).
- The fixed clock: the world steps `clock.tickHz` times a second, with `clock.physicsSubsteps` physics steps a tick, always the same length. In `live` the ticks follow real time in whole ticks. A slow frame runs several, at most `clock.maxCatchUpTicks` for one drawn frame, so a slow machine runs slow and never skips or spirals. In a test the test steps the ticks itself (Tests, below). In `capture` time is the frame index over `clock.captureFps`.
- The performer is a list of inputs. The same seed and inputs give the same state at every tick.
- A take is a preset, a seed and a list of inputs. `npm run perform` makes it: the list is run through once without drawing, and what every drawn thing needs at every tick is written down, with every sound event and every disturbance of fire, dust, sand and falling pieces (`out/work/takes/`, never committed). Frames are then drawn from the take, alone and in any order, on any machine, on any day. Frame B after frame A equals B on a fresh load; `npm run determinism` proves it. What is cached and how: `kit/03-METHOD.md`, Determinism and simulation caching.
- Phase 0 measures two things across two machines and logs both: the hash of the same take, made here and made again by a helper on its own machine, and the PSNR of the same still. If takes differ, a take is made on one machine and handed to the others. Two machines share a shot only above `work.sharePsnrDb`.
- Tiers (`tiers`): `rough` is one sample and runs live; `preview` and `film` average more samples a frame over pixel, lens and shutter, accumulated in linear light, with the grade once after. A tier changes how a thing is drawn, never what it is, where it is or what it does. `tiers.film` is never lowered for speed.
- Sound never changes a pixel.

## Placeholders

- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it. A part built in Phase 3 for the frames of Review stop 1 carries the mark `sample` until its unit has finished it (Folders, above).
- A stand-in flags itself in code and in a `standins` view. The parts check passes only when the state is not `stand-in`, the hash changed since it was one, and no flagged pixel or code path remains. A relabel never passes. Placeholder scoring: see kit/shared/quality-bar.md, rule 35.

## The frame interface

One object on `window`, at least: `ready`; `info()` (frame rate, format, tier, hashes, versions, stand-ins); `setFormat`; `setDiagnostic`; a call that renders one clean frame or still and resolves when it is drawn; for films, `film()` (frame count, shots, key frames) and `filmState(frame)` (camera and shot, without drawing).

This project's calls:

- `info()` also gives the tick rate, the preset and the seed.
- `setTier`.
- `loadTake(take)` and `frame(index)`: the call that draws one clean frame of the take and resolves when it is drawn.
- `still(view)`, for the views of `views`: every `<unit>.test`, and the look sample's `<unit>.look` (`kit/07-QUALITY-BAR.md`, Judged views).
- `step(ticks)`: for tests. The clock stops following real time and is stepped that many ticks.
- `state()`: the state as plain data at the current tick, for tests and for `npm run walk`.
- `inputs(list)`: runs a list of inputs, each at its tick number, for tests and takes.
- `events()`: the take's sound events, for `npm run mix`.

The camera of a frame is the walker's eyes from the take, unless a shot in `src/film/` gives another (`kit/01-BRIEF.md`, The camera).

Diagnostic views, set by `setDiagnostic` (the names are fixed; the template's four, `ids`, `albedo`, `normals` and `depth`, stay beside this project's own; what each must show is `kit/04-LOOK.md`, 9. Diagnostic views):

- `standins`: every part still a stand-in.
- `ids`: a flat colour per part.
- `albedo`: base colour before lighting.
- `normals`: surface normals.
- `depth`: distance from the camera.
- `texels`: texture points per pixel.
- `light`: the baked and live light without surfaces.
- `fires`: which fires are lit.
- `colliders`: what the walker and loose things collide with. The walker's shape is round, seen from above, and `walk.bodyWidthM` across.
- `path`: the performer's path and the walker's allowed floor.
- `messages`: every message, where it floats and why it shows.

A diagnostic view is drawn by code from the scene. Nothing is ever drawn across a picture or a finished render (`AGENTS.md`, Blocked turns).

## Modes

Set by `?mode=`:

- `live`: what a visitor uses, and what the live address opens. Mouse and keys at a desktop, or a headset through WebXR.
- `autopilot`: the performer plays the walk in real time, for a look. Never used for recording. In a test its clock is stepped like any other.
- `capture`: draws only when asked; used by every helper command and the final render.
- `probe`: measures frame time on the visitor's own graphics card or headset and ends in text that can be copied into the chat. It stays in the build for the Quest stage. Nobody is asked to run it.

At a desktop the keys move the walker, the mouse turns the head and aims a hand, and a press grabs, uses or lets go, through the same grab and use code as a headset. Everything in `kit/02-SUBJECT.md`, What the walker can do, can be done this way. The exact keys are the builder's, listed on the page and in `README.md`. Full text: `kit/02-SUBJECT.md`, Moving and hands.

The review menu is a set of address parameters, never shown on the page (the planner's call, Dec 1, 2026): `tier`, `seed`, `preset`, `view` (a diagnostic view) and `stats`. `README.md` lists them with one example each.

## The helper commands

Scripts in `tools/`, run through npm. The names are fixed because the phases call them; the builder builds them (see `kit/08-BUILD-ORDER.md`). This project adds `world`, `walk`, `perform`, `sound` and `probe`.

| Command | What it does | What it writes |
| --- | --- | --- |
| `build` | Builds the static site from a clean clone | `dist/` |
| `caps` | Reads the graphics limits of this machine and browser, and which extensions are there | `out/work/caps/` |
| `budget` | Measures seconds per frame at each tier and size, and estimates render times | `out/work/budget/` |
| `clock` | Keeps the quality clock (below) | `kit/CLOCK.json` |
| `look` | Draws a low-tier look of one part for the agent tuning it | The still in `out/work/looks/` and a row in the look log, `out/work/looks.csv` |
| `status` | Gathers the newest screenshots, the newest finished preview, the live address and the status lines | `out/status/` |
| `still` | Draws one frame of a take, or one view | A PNG in `out/work/stills/` |
| `crops` | Cuts full-size crops from a still | `out/work/crops/` |
| `compare` | Puts a frame beside its picture, a key of the final picture set, both unmarked. A unit's test view whose `beside` is "none" is put beside its look targets | `out/work/compare/` |
| `sheet` | Makes contact sheets of stills | `out/work/sheets/` |
| `seq` | Draws a run of frames | `out/work/seq/` |
| `measure` | Takes the measures of `kit/07-QUALITY-BAR.md`, Measures | `out/work/measure/` |
| `pack` | Builds a reviewer's pack for a unit and a round | `out/work/packs/` |
| `gate` | Runs a phase's checks and gives its pass or fail lines | The lines, printed and in `out/work/gates/` |
| `determinism` | Makes the same take twice, draws the same frames alone, in a run and out of order, and compares the hashes | `out/work/determinism/` |
| `audiomap` | Maps the music file in `music.sourceDir`: beats, bars, sections. With no file, the marked grid | `out/work/audiomap/` |
| `cut` | Checks the cut list against the music map and `film`: no gap, no overlap, whole bars, the nine moments in order | The checked list with frame numbers, in `out/work/cut/` |
| `mix` | Mixes a take's sound events and the music into the soundtrack | The soundtrack and its measured loudness, in `out/work/mix/` |
| `animatic` | Makes the rough cut from the pictures on the cut list. No 3D | An MP4 in `out/work/animatic/` |
| `film` | Draws the film in chunks cut at shot boundaries, resumable, and joins them | Chunks and the joined film in `out/work/film/` |
| `loop` | Makes the portfolio loop, between `film.loop.minSeconds` and `film.loop.maxSeconds` long, with its crops (`film.loop.crops`), and the portfolio screenshot | `out/work/loop/` |
| `stress` | Encodes the hardest shots at the delivery settings and checks what compression does to them | `out/work/stress/` |
| `render:local` | The final render on Brandon's own machine (Recording and rendering, below) | Frames and the film on that machine, under `out/work/` and `deliver/` |
| `keep` | Copies chosen outputs to tracked folders, each with its record | `out/`, `cut/`, `deliver/` |
| `review` | Builds the review page from `review/` | The page, in `out/work/review/` |
| `hostcheck` | Builds clean and measures the site against `budgets.site` and `repo.hostedFileMaxMb`; checks the headset feature in `host.xrCheck` at the live address | `out/work/hostcheck/` |
| `world` | Checks `world/` against the config, `walk.measured` included, and draws the plan from the data | The check's lines and the plan, in `out/work/world/` |
| `walk` | Plays a list of inputs through the whole route with no drawing and reports where it ended and how long it took | The report, in `out/work/walk/` |
| `perform` | Records the performer's take for a shot or the whole film | The take, in `out/work/takes/` |
| `sound` | Buys sounds by the order of spending (`elevenlabs.order`), only once the config holds the cap and the credits kept for his notes, each a number, and the private sound repo exists; runs their checks, keeps the ledger and builds the packs | The takes, the kept files and the packs in `audio/private/`; their records in `audio/records/`, rows in `audio/LEDGER.csv` and the pack index |
| `probe` | Serves the page in `probe` mode and gives its address; the page measures frame rate on a real graphics card or headset and ends in copyable text | The text, on the page; a cloud run is labelled software |
| `test`, run as `npm test` | Runs the tests of this file (Tests, below) with vitest | Pass or fail lines |

- Phase 0 must have these commands outright: `build`, `still`, `budget`, `determinism`, `gate`, `status` and `test`, besides `clock`, `look` and `caps` from its step 4 and `world` from its step 12 (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth). Any other command a step of Phase 0 runs is built in that step.
- Flags: `npm run clock -- --start` marks the start of a task, so the time in which no task was running is not counted (kit/shared/quality-bar.md, rule 7). `npm run gate -- --phase <N>` gives the pass or fail lines of phase N. `npm run walk -- --inputs <file>` plays that list. `npm run perform -- --shot <id>` records one shot. `npm run look -- --part <id>` draws one look.
- A look is a low-tier still that an agent draws to see what it is tuning. It is never a judged view. Past `work.tuningLooksPerPartPerRound` looks of one part in one round `look` draws nothing and says so: the part goes to that round's review as it stands.
- Outputs go to `out/work/`; only `keep` and `status` write to tracked folders. Two records are the exception: `clock` writes `kit/CLOCK.json`, and `sound` writes its records in `audio/records/`, the rows of `audio/LEDGER.csv` and the pack index here, and its takes, kept files and packs in `audio/private/`. No sound is written to a tracked folder as a file of its own: samplers, the videos of the sound test, stems and the mixed soundtrack are never committed to this repo and never published at an address, and they reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture (`kit/12-SOUND.md`, 10. Where the sound files live). Each output carries a record (code hashes, format, tier, machine) and is reused only while it matches.
- A command that can outrun one step (`work.stepMinutes`) works in resumable chunks, detached, with a log.
- Every render checks free disk (`work.freeDiskGb`) and deletes frames once their chunk is encoded.
- `sound` never makes a call that is not in the ledger's plan and never passes `elevenlabs.cap`, the cap in force. It buys only once the config holds the cap and the credits kept for his notes, each a number: while `elevenlabs.cap` or `elevenlabs.heldForNotes` is not a number it makes no call at all. It makes no paid call until the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`). It makes no paid call unless the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). After each cue the ledger row and the record are committed and pushed to this repo, and the kept files to the private sound repo, before the next cue is started (`kit/12-SOUND.md`, 10. Where the sound files live).
- Row 1 of `elevenlabs.order` is the sound test (`elevenlabs.soundTest`). It is bought first, from the start of Phase 2, inside the first cap less `elevenlabs.heldForNotes`, in this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`; then, after the free fixes, one remake of each take of the test list that failed a check. A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again. The bracket test is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. If the account refuses the model or the call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on (the manager's call, Dec 2, 2026).
- Review stop 2 stands between row 1 and row 2. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought only once `elevenlabs.soundTest.approvedWords` holds his words, in whatever phase the build then is, on `elevenlabs.soundModel`: the model is the manager's pick (Dec 2, 2026). Until then nothing else is bought but the remakes his own notes on the test ask for, from what is left under the cap in force (row 7). Rows 1 to 5 stay within the cap in force less `elevenlabs.heldForNotes`; row 7 within the cap in force. A number, a model's name or an approval of the sound test typed in the build chat changes no config and starts no buying: the builder logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line and keeps building. If he names a model there, nothing more is bought on rows 2 to 5 until the manager's addendum; no other work waits. Once a build has started, six keys change only by the manager's addendum: the cap, its words, the credits kept for his notes, the sound model, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
- `sound` builds the packs the live world loads, from `audio/private/sfx/ship/`: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. The packs are copied into `public/audio/` at build time. A loop is proven on what the world plays: its slice of the decoded pack (`kit/12-SOUND.md`, 6. Checks that need no ears; 10. Where the sound files live; the manager's call, Dec 2, 2026).
- The plan that `world` draws is made from `world/layout.json` alone. It is never drawn over a picture.

### The quality clock

`npm run clock`, the first command built, keeps `kit/CLOCK.json` by kit/shared/quality-bar.md, rules 6 to 10 and 24 to 25. It logs build time per phase as a measurement only: build work has no hour cap [HOUSE-RULES 3]. A tick after a restart adds no time. The script decides nothing.

### Status pictures

`npm run status` gathers the newest screenshots (`work.statusScreenshots`), the newest finished preview, the live address, and the status lines. It never waits for a render. Delivery: kit/shared/status.md and kit/shared/HOUSE-RULES.md, rules 4 to 6.

## Recording and rendering

- Recording is frame-exact: each frame drawn alone in `capture` from a recorded take, at the film's rate, never screen-recorded. Frames may be drawn in any order and on any machine. Before and after, check frame count equals length times rate.
- Cloud machines record in software [PERPLEXITY-FACTS]. Never lighten a scene to fit a render; lower the tier or the size of a preview instead, and say which. A judged still or clip keeps the tier and size that `kit/07-QUALITY-BAR.md`, Judged views, gives it.
- Chunks are cut at shot boundaries and encoded with final settings so they join without re-encoding; sound is added at the join. Render agents return chunks as attachments or on their own branch, fetched and never merged. At most `work.renderProcessesPerMachine` render processes run on one machine.
- Nothing unchanged is rendered again. A chunk is keyed by its take, its tier, its size and the commit of the code that draws it; a chunk whose key has not changed is reused, and the render log names the chunks reused and the chunks drawn.
- Resolution, local render space, detail check, file names: kit/shared/HOUSE-RULES.md, rules 8 to 15. Names: `export`.
- The final render's size is settled by Brandon's words of Dec 2, 2026: `film.finalResolution`, with the words in `film.finalResolutionWords`. It is not asked again before the final render. One question is asked before the final render, the render host. It is asked once, in a status that carries no other question (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery), with the seconds per frame at the film tier at that size from `npm run budget`, the frame count, and the hours and the disk space each way.
- Where it can be rendered: in the cloud, in software, or on one of Brandon's own machines. STATED by Brandon in other projects' kits: he has a Windows PC with an RTX 5080 and a MacBook Pro M4 Pro. How fast this film draws on either is UNKNOWN until `render:local` has run its test there. The free space on his MacBook is not asked: the plan for a local render fits in the space kit/shared/HOUSE-RULES.md, rule 9, states, and says so with its own measured peak.
- `render:local` runs from a fresh clone on the machine he picks, with Chrome and its graphics card: `--test` (one still with its PSNR against the same still drawn here, the seconds it took, stop), then `--go` (the whole film, resumable). `README.md` carries the steps for the MacBook Pro. Sound is added at the join, and the mixed soundtrack and his music file are in the private sound repo: before `--go` it is cloned at `audio/private/` on that machine, and `README.md` gives the step. The render files are deleted afterwards [HOUSE-RULES 9].
- Formats: `formats`. Previews and status clips are made at `formats.preview`. A judged still is made at the size of the picture it sits beside, read from that picture's file (most are 2720x1530; `S13` and `S13b` are 2752x1536); a judged still with no picture beside it is made at `formats.sceneStill`. The final is made at `film.finalResolution` and `film.fps`. H.264 in MP4 with AAC sound, playable on a phone.
- The two cuts, With Prompt and Without Prompt (`film.cuts`), are made from the same frames; only the opening differs (`kit/03-METHOD.md`, The prompt opening). The With Prompt cut is at most `film.maxSeconds`.
- The rough cut needs no 3D: the pictures on the cut list with a small shot label under each, never across it. There is no music file yet (`music`). Until Brandon's file arrives the cut is made on a marked grid. When it arrives it is kept unchanged under `music.sourceDir`, in the private sound repo and not in this repo, and mapped with the `beat-sync` skill (beats, bars, sections), the map is checked two ways that need no ears, and the cut is re-timed in whole bars. Where the private sound repo does not exist when his file arrives, the file is kept at the same path in the lead's workspace, which this repo ignores, and is pushed once the repo exists; it is never committed to this repo. The final render waits for his file (`kit/01-BRIEF.md`, The soundtrack).

## Hosting and the live address

Two places host this, for two purposes (`host`).

- While the build runs: the build chat's own app hosting, so Brandon can open the world from the thread. Use `slug` for the address and `name` for the site's name. Publish it so that it opens signed out, and check that in a fresh browser after every publish, keeping a still. A sign-in wall, or a bare `auth_required`, means it is not public [PERPLEXITY-FACTS]; fix the publishing yourself. The live address is deployed from the lead's workspace, so it carries the sound packs.
- Afterwards: Vercel. STATED in the VR Poker kit: Brandon's other projects are there. The repo must deploy there as it stands. A deploy made from this repo alone builds a silent world, because no generated sound is in this repo, and that is not a startup failure. How Brandon's own hosting gets the packs waits on his answer to the question of where generated sound may live (`host.note`; `kit/12-SOUND.md`, 10. Where the sound files live; the manager's call, Dec 2, 2026). Whether a Vercel project is connected to this repo is UNKNOWN; Phase 0 reads it and logs it.

For both:

- `npm run build` on a clean clone with only the repo's packages makes the whole static site in `dist/`: relative paths, no server code, no outside calls, no Blender. Where the packs stand in `audio/private/packs/`, the build copies them into `public/audio/`. Where they do not, the build goes on and the world it makes is silent.
- `vercel.json` names the build command and the output folder. `.vercelignore` lists what must not ship; `/audio/private/` is one of its lines, so that a deploy made from a workspace never uploads the source sounds. Deploy check: kit/shared/HOUSE-RULES.md, Repos.
- Limits: `budgets.site`. No shipped file is over `repo.hostedFileMaxMb`: split light maps and models to fit. Sound ships as packs: no pack is over it, and no pack holds one sound alone. `npm run hostcheck` measures all of it on a clean build with the packs copied in.
- A headset can enter the world only from a page that is allowed the browser feature named in `host.xrCheck`, over HTTPS. Phase 0 measures this at the live address, as a visitor would open it: whether the world is the top page or sits inside a frame, and whether the feature is allowed there. If it is not, find the address that serves the site as its own page, or publish it a second way, and give that address in every status as the one to open in a headset. If no route allows it, tell the manager in one line and carry on: the desktop world and every capture are not affected.
- The emulator is never reported as a headset. A run in the SDK's headset emulator is called an emulator run in every log, status and file. How the world runs on a real Quest is UNKNOWN in this plan and stays UNKNOWN until someone has worn one (`kit/03-METHOD.md`, On the headset later).
- Browsers: current Chrome and Edge at a desktop. Firefox and Safari at a desktop get the world if WebGL2 runs it; if a second engine can be driven in the workspace, load the page in it and keep a still; if not, log that it was not tested.
- The public review page is for the film. It is plain HTML where everything plays, never part of the app or a hash, made new at the end from `review/` in this repo, published so it opens signed out, and opened signed out before it is reported: kit/shared/HOUSE-RULES.md, Portfolio Live link. Sections, in order (the planner's call, Dec 1, 2026): the final film at the top; what the piece is, in a few lines; the look Brandon picked beside the built place; the units, each beside its picture, and a unit with no picture at its camera beside its look targets, named as look targets in the words that go with them; how the film was played by the performer; the sound; the numbers measured; credits. Its fonts, colours, controls and wording come from the world itself, so the page feels like part of the project. No sound is on that page as a file of its own, and no sampler and no video of the sound test is on it: its part on the sound is words and numbers, and what is heard on the page is the film (`kit/12-SOUND.md`, 10. Where the sound files live).
- On the portfolio the Live link goes to the world's live address and its button reads "Try it out"; "How it's made" goes to the film's public review page. That page carries no link to a live version of the film (kit/shared/HOUSE-RULES.md, Portfolio Live link; `kit/01-BRIEF.md`, What Brandon receives).

## Tests

The test runner is vitest. Tests never wait on wall time (the planner's call, Dec 1, 2026, as in the VR Poker kit). Every test steps the fixed clock itself, gives its inputs by tick number, and runs at the `rough` tier unless it is a picture test. Nothing in a test sleeps or waits for a real second: a wait of the world (a message's delay, a creature's pause, the rise in a room of the escape) is reached by stepping its ticks. A test that takes long because the workspace draws slowly is not a fault.

- Config failure cases, each of the startup failures above. And the four cases that must not fail: a missing or changed picture of `keysPending` (a warning), an `elevenlabs.cap` that is not a number (no call), an `elevenlabs.heldForNotes` that is not a number (no call), and a build with no sound packs (a silent world).
- Seeded random: same seed and stream, same values.
- The fixed clock: the same inputs give the same state at tick N whether the ticks ran one at a time or in groups.
- The state: every mechanism goes from not done to done by its inputs and by nothing else; each tool rides where `hands` says when it is let go at its holder; the way forward stays shut until every tool is with the walker, in a hand or in the place where it rides; the messages follow `kit/02-SUBJECT.md`, The pick-up messages, with the numbers in `messages`; a thing that cannot be reached is back at its `returnsTo` after `messages.returnSeconds` and shows no dropped words meanwhile.
- The walk: `npm run walk` plays a list of inputs from the start to the end of the route with no drawing, and the route is finished: the last state is the end of the escape. The performer's own list for the whole walk is one such list. For every cause in `danger.causes`, each room of the escape among them, a second list takes the hit: the walker is at that obstacle's set-back point once the flash is over (in the escape the obstacle is the room of the walker's set-back point, wherever the walker is caught), and the route can still be finished from there. At no tick does the walker leave the allowed floor, and at no tick is the walker stuck with no input that moves on.
- The length of the walk: `npm run walk` reports how long the list ran, in ticks and in minutes. The performer's whole unhurried play of the route, every stop and the treasury included, is read against `walk.minPlayMinutes` in Phase 2 on the blockout and again in Phase 6 (`kit/08-BUILD-ORDER.md`). A short play is reported, not failed, and the build answers it itself first (the manager's call, Dec 2, 2026). If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length. A short play holds no gate: the phase's other checks decide whether the phase is done, and the build goes on (the manager's call, Dec 1, 2026). `walk.measured` is the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes`. How much of it is moving, how much is planned stops and how far short it is: `walk.measuredNote`.
- Danger: no hit, fall or catch ends the walk or changes a count shown to the walker; there is none to change.
- The escape, in every room, by three lists of inputs: a walker who stops is caught and set back to that room's point; a walker who turns back is caught and set back to that room's point; a walker who keeps moving toward the way out at a quarter of `walk.walkSpeedMps` is not caught and is never shut in. On the span of the bridge: a walker who stops or turns back falls with the stone and is set back to the doorway on the far ledge. A walker who stops and is never caught is a fault, and so is a moving walker who is caught. A walker caught after turning back through a doorway stands at the point of the room furthest toward the way out that the walker has come into, and the room of that point is as it stood when the walker came into it (The state, above). One list is run for each doorway between two rooms of the escape. A fall into the shaft in the escape is a catch like the others.
- Takes: a take made twice is the same file; a frame drawn alone equals the same frame drawn in a run and out of order. `npm run determinism` proves it at the phase gates (`kit/08-BUILD-ORDER.md`).
- The world data: `npm run world` passes; every size and place in the scene comes from `world/layout.json`.
- The film: no gap or overlap in the cut list; the nine moments in order; the length inside `film.maxSeconds`.
- The quality clock: a tick after a restart adds no time; hours added are logged.
- Sound files: `kit/12-SOUND.md`, 6. Checks that need no ears. A loop is proven on what the world plays: its slice of the decoded pack. The packs: the index names each sound's start and length, no pack holds one sound alone, and none is over `repo.hostedFileMaxMb`.
- The page: keyboard-only run, no WebGL, phone width; a reload starts at the start.
