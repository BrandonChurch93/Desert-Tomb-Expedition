# Prior WebXR builds: what we already had, and what it did not give us

Written Dec 1, 2026, about 10:05 to 10:55 PM MT, by the research agent, for the Desert and Swamp VR manager.

Sources: local clones only. `tmp_prior/metal-cabin/` (private repo, large files left out) and `tmp_prior/VR-Poker/` (public repo). No GitHub call was made.

Labels: MEASURED means measured in that project, or by me tonight. STATED means written there; the file and line or a short exact quote is given. UNKNOWN means nobody has shown it. Lines marked JUDGMENT are my reading, not a measurement. Paths below are relative to `/home/user/workspace/tmp_prior/`.

## The plain answer

1. We already had a working WebXR route that is proven end to end in the cloud: one room modelled by Blender scripts, light path-traced once and baked, an app on Meta's Immersive Web SDK, grabbing by controller and by pinch, and a frame-stepped film of the emulated headset view. Metal Cabin did all of that in under ten hours with eleven agents (MEASURED there).
2. It gave real objects: six props that can be picked up, a floor and walls that stop the walker, 27 of 30 headset-emulator tests passing, all in 83.8 MB (MEASURED there).
3. It did not give the look. The builder's own score was 6 out of 10 against the reference photos, below the minimum of 7, for one small room of flat metal panels: "bright and even, and every surface is too clean" (STATED, `metal-cabin/REPORT.md:19`).
4. It did not give anything on a real headset. "The app was never opened on a Quest" (STATED, `metal-cabin/REPORT.md:126`). Frame rate, memory, load time, comfort and real tracked hands are all UNKNOWN. Dusk Range and VR Poker have not closed that gap either.
5. So the route is proven for mechanics, capture and teamwork, and those carry over. What is not proven is a 7-or-better look for 13 to 15 large organic places, and that is the reason for the picture-to-splat tests. Tonight's test shows the two can share one toolkit, with named limits: Spark splats draw correctly inside an IWSDK app on its own three.js build, on a flat screen and in the headset emulator (MEASURED tonight, `planning/research/spikes/spark-on-iwsdk/RESULTS.md`). The drawing path a real Quest uses (multiview) is not tested and stays UNKNOWN.

## 1. The three builds

### Metal Cabin (Nov 30, 2026)

- What it was. A test brief at 01:09 MT: a photoreal metal spacecraft room in VR with a table, plus a low resolution film of picking things up and walking, hard stop 11:00 MT. STATED, `metal-cabin/PLAN.md:3`.
- Route. AI reference photos (one locked picture, four more angles and a plan) to a room modelled only by Blender scripts, to Cycles path-traced light baked per lamp group into two 2048 pixel half-float lightmaps and two 2048x1024 reflection captures, to a WebXR app, to one look file tuned by measuring patches against the photos at six cameras, to a frame-stepped capture of the emulated headset view. STATED, `metal-cabin/REPORT.md:18` and `PLAN.md:13-15`.
- Versions. `@iwsdk/core` 1.1.0, `three` as `npm:super-three@0.185.0`, Vite 7, `@pmndrs/uikit` 1.0.x. MEASURED by me tonight in `metal-cabin/app/package.json`. The emulator is `iwer` 2.8.0 with the Quest 3 profile (`package-lock.json:3295`, `film/lib/driver.mjs:46`).
- Hours. 01:09 to 11:00 MT for the room and film, "under ten hours" (STATED, `REPORT.md:18`). Then 10:11 to 13:05 MT for hand grips (MEASURED there, `REPORT.md:36`).
- Team. "Eleven agents on separate machines": five modellers, a hub that rebuilt the whole room and rendered it beside the photos, a look developer, a bake engineer, a runtime engineer, a film engineer and a materials artist. One owner per file. One shared numbers file, `blender/common.py`, reached revision 15. STATED, `REPORT.md:75`, `SPEC.md` roles table and `CI.md:77`.
- Delivered. A 57.0 second film at 960x540 (1710 frames, 31,154,168 bytes). A 37.4 second hand-grips clip (1122 frames). The app as a preview, not published. The repo. MEASURED there, `REPORT.md:84` and `:44`.

### Dusk Range (Nov 28 to Nov 30, 2026)

Little exists. There is no separate repo in the clones. Everything I found is the first 50 lines of `metal-cabin/app/LOG.md` (headed "VR capability test"), two film choreography files (`film/choreo_dusk.mjs`, `film/choreo_dusk_hand.mjs`), and passing mentions (`PLAN.md:15` "the same toolkit that passed the Quest 3 test on Nov 28", `PLAN.md:38`, `LOG.md:196`). The name "Quest 3 test" there means the emulator's Quest 3 profile; no headset was used.

- What it was. A solo capability test: "a twilight terrace throwing range. All models procedural (no downloads), one 128px procedural tile texture, sounds synthesized with ffmpeg". STATED, `metal-cabin/app/LOG.md`.
- Route. Scaffold from `npm create @iwsdk@latest` (1.1.0), `@iwsdk/core` 1.1.0, super-three 0.185.0, Vite 7, Playwright 1.65.1, on a 2-core machine with 7.8 GB and no graphics card. STATED there.
- Hours and team. One agent, about 1 hour 33 minutes of a 3 hour limit. STATED there.
- Delivered. A small throwing game published at a pplx.app address at organization visibility. A signed-out visitor gets 401, and the embedded preview blocks WebXR, so the log's open issue 6 reads "no sign-in-free link that can enter VR". STATED there.
- No reference pictures and no score exist for it.

### VR Poker (started Dec 1, 2026, 8:59 PM MT)

- What it is. A full game build on the same toolkit, in Phase 0 tonight. Nothing playable yet. STATED, `VR-Poker/kit/PROGRESS.md`.
- Route. `@iwsdk/core` 1.1.0, `three` as `npm:super-three@0.185.0`, Vite 8.4.1, TypeScript 7.0.2, vitest 4.1.12, playwright-core 1.65.2. MEASURED by me in `VR-Poker/package.json`.
- Team. Multi-agent, ten at once, split into a build team and a quality team. Aim 9, minimum 7, 36 quality hours. STATED, `VR-Poker/config/showcase.json`.
- Delivered so far. A kit of rules, a config, helper commands, a heavy test scene, 54 passing tests in 4 files (`kit/PROGRESS.md:181`).

## 2. What is proven, with the numbers

All lines are MEASURED in the named project, in software rendering in the cloud, unless marked.

Metal Cabin, geometry and drawing:

- Room geometry frozen at 232,374 triangles (`CI.md:77`).
- Flat-screen opening view: 110 draw calls, 455,554 triangles. Headset stereo with both hands: 254 draw calls, 988,520 triangles. The floor mirror pass alone is 57 draw calls and 232,158 triangles (`REPORT.md:103`).
- Surface textures: 1K and 2K JPEG sets from ambientCG, 42 files, 12.7 MB; planet and stars at 2048x2048 (`ASSETS.md:23-47`).
- Lightmaps: two at 2048 pixels, half float, 14.6 MB and 16.3 MB as EXR. Reflection captures: two at 2048x1024. Room model: 24.1 MB (`LOG.md:287`, `SPEC.md:181`).
- Download: 9.0 MB without the room files, 83.8 MB with them, 35 files. The three files over 10 MB were served by a redirect to a file store (`REPORT.md:109`, `LOG.md:287`).
- Load in software: 21 seconds to ready, 37 seconds to the first settled frame. 92 to 103 seconds on the lead machine.

Metal Cabin, seconds per frame in software:

- 4.4 to 6.8 seconds a frame for the film (drawn at 1920x1080, delivered at 960x540). 6.4 to 7.2 for the grips clip. The emulator ran at about 2.4 frames a second.
- Film capture: 35 minutes 52 seconds on six machines for capture 1, about 41 minutes for capture 2. 1710 of 1710 frame hashes matched, and 111 frames drawn twice were byte-identical.

Metal Cabin, bake:

- Full bake 04:25 to 04:47 MT: 49 file pairs from six machines in 22 minutes, 1488 samples per texel.
- Final light mix: 2640 samples per texel over eight lamp groups, made by re-weighting stored per-lamp images in 4 to 7 minutes with no new path tracing (`REPORT.md:98`).

Metal Cabin, tests, hands and grabs:

- Headset suite in the emulator with the Quest 3 profile: 27 of 30 on the final build. Flat screen: 22 of 23 (`REPORT.md:92`).
- All six props lift 0.30 m by controller squeeze and by tracked-hand pinch.
- The three fails: the wrench falls through the table at a physics step of 1/30 second (lands at 1/72); a throw travels 0.14 m against 0.25 m wanted; the case tips off the table edge.
- Put-down fix shipped: props return within 1 mm of rest (`REPORT.md:95`).
- Authored hand grips: about three hours for the first four, then 15 to 25 minutes each. A check at every one of 2244 ticks found faults that sampling missed. Wrench thumb 18.8 mm and 12.9 mm from its seat; skin-deep overlaps 3.5 to 4.6 mm.
- Brandon on the grips clip, Nov 30, 1:37 PM MT: "The grip looks great! It can grip stuff correctly. It currently looks like an AI machine is doing it and not an actual person but that's OK..." (STATED, quoted in `VR-Poker/kit/03-METHOD.md`).

Dusk Range:

- In the emulator: enter VR, controller ray press, grip grab, a throw stepped at 72 Hz that flew 4.5 m and hit the target, emulated pinch grab, smooth slide, 45 degree snap turn, teleport, passthrough toggle.
- Draw calls cut from 232 to 154 by merging; shadow casters from 65 to 41.
- A 1024 pixel KTX2 texture (159 KB) loads. Which compressed format a Quest picks is UNKNOWN.
- Production build 6.4 MB, about 2 MB gzipped, 20 requests.
- Software drawing about 0.5 to 0.7 seconds a frame at 800x800; the film harness later ran 0.356 seconds a frame at 960x540 on this scene (`metal-cabin/LOG.md:24`).

VR Poker tonight:

- 54 tests in 4 files pass (`kit/PROGRESS.md:181`).
- Browser capabilities in the cloud: WebGL 2.0 on SwiftShader, largest texture 8192, the multiview extension present, no WebXR object without the emulator.
- Heavy test scene: 180,532 triangles as built; one sample draws 350,058 triangles in 85 draws including the shadow pass (`kit/PROGRESS.md:157`).
- A 1280x720 preview still with 4 samples drew in 1.82 seconds and was byte-identical on two machines.
- Emulator: STATED by a helper at 9:47 PM MT, final numbers still to come, that plain `iwer` 2.9.2 runs a scripted session with both eyes, head and hands (`kit/PROGRESS.md:168`).

## 3. Score against the reference pictures, and the visible faults

Metal Cabin is the only one of the three that was scored against pictures.

- Score: "It is not photoreal. My honest score against the reference photo is 6 out of 10, below your minimum of 7." STATED by the builder, `metal-cabin/REPORT.md:19`. This is the builder's own score. No fresh reviewer and no person scored it.
- "What gives it away at a glance is the light: the photos are a dim room with warm pools under each lamp, dark corners and a deep blue glow on the floor; ours is bright and even, and every surface is too clean." STATED, same line.
- MEASURED there: mean distance from the photos over 15 patches at three cameras fell from 0.34 stop (capture 1) to 0.25 stop (final) (`REPORT.md:86`, tables in `CI.md`).

The open issues, quoted from `REPORT.md:174-181`:

- "1. The light is too even." Walls sit 0.2 to 0.45 stop over the photos.
- "2. The ceiling reads as flat grey plates with cream rectangles for lamps".
- "3. The blue pool on the floor behind the table is weak and in the wrong place: 0.87 stop under the photo".
- "4. The table top looks like matte grey sheet from above."
- "5. The room is cooler than the photos everywhere except the aft view".
- "6. The bench looks like grey cloth blocks, not dark leather pads."
- "7. The walls are too clean: no smudges, uneven sheen or warm streaks, which is what makes a frame look rendered at a glance."
- "8. The aft view is a little dim (-0.19 stop)".

The VR Poker kit repeats the lesson: "Gives it away: the far wall as bright as the table. This is what held the Metal Cabin test at 6." STATED, `VR-Poker/kit/04-LOOK.md:28`.

Dusk Range: no reference, no score. VR Poker: nothing scored yet; `kit/FAULTS.md` lists "none" for every unit because nothing is built.

## 4. What stayed UNKNOWN

- A real headset. "The app was never opened on a Quest. Enter VR, comfort, controller feel and tracked hands on real hardware are all untested." STATED, `metal-cabin/REPORT.md:126`.
- Frame rate on a Quest. The builder wrote that 988,520 triangles and 254 draw calls would probably need reduction to hold 72 frames a second, and called that a guess (`REPORT.md:127`). It is an opinion, not a measurement.
- Memory and load time on a headset.
- A throw at real hand speed.
- Whether the drawn hand can snap to an authored grip in the headset. "Snapping the drawn hand to them in the headset app is not built." STATED, `REPORT.md:68`.
- The film in real-time playback. Nobody watched the MP4 play.
- Whether a published copy serves the large files. One load ended in "Failed to fetch" (`REPORT.md:133`).
- Dusk Range on a headset: frame rate, audio, passthrough and the controller model download were never tested. A link that enters VR without a sign-in was never produced.
- VR Poker: "Nothing was run on a real headset. Frame rate, comfort and tracked hands on a Quest are UNKNOWN, and stay UNKNOWN in this plan unless Brandon tries it" (STATED, `VR-Poker/kit/03-METHOD.md:22`). Its Quest budgets are starting numbers, not measurements.

## 5. What the VR Poker kit took from Metal Cabin

Taken over, in the kit's words (`VR-Poker/kit/03-METHOD.md:7-22`): "the room built by Blender scripts, light path-traced once and kept per lamp, one look file tuned by measuring patches against the pictures, the frame-stepped capture of the emulated headset view, and the way a grip is authored and checked". The kit starts from "the pair the Metal Cabin test ran" for SDK and three.js versions (`kit/05-ARCHITECTURE.md:10`). It names what was missing: "Not built there, and needed here: in a headset the drawn hand must snap to the authored grip at the moment of the grab".

Budgets and graphics limits (`VR-Poker/config/showcase.json`, budgets block near line 1011):

- Rough (live) tier: 200,000 triangles, 100 draw calls, 256 MB of textures. Its own note: "STATED starting numbers for a Quest 3 browser, not measured; Plan 3 owns the real ones". For scale, Metal Cabin's headset view drew 988,520 triangles and 254 draw calls, about five times and two and a half times those numbers.
- Site: 400 MB in total, 10 MB for the largest file, 25 MB for the first load.
- Film tier: "no live budget; drawn frame by frame". Samples per tier: rough 1, preview 4, film 16.
- Clock: 60 ticks a second, 2 physics substeps, capture at 30 frames a second.
- Hand checks set beside Metal Cabin's measurements: skin-deep 4 mm, thumb seat 8 mm, return 2 mm.

Rules a Desert or Swamp kit would have to follow too, quoted:

- "Pure function of state: the game is stepped on a fixed clock from a seed and a list of inputs." (`kit/03-METHOD.md:30`)
- "Portable rendering: WebGL2 core and only the extensions verified portable in Phase 0, so software rendering in the cloud matches a real graphics card" (`kit/03-METHOD.md:31`)
- "One game, three tiers (`tiers`). A tier changes how a thing is drawn, never what it is, where it is, or what it does." (`kit/03-METHOD.md:33`)
- "Never slide a flat image in place of a 3D object except at the last resort of the fallback chain." (`kit/03-METHOD.md:29`)
- "One render path in every mode and on every machine: WebGL2 through the SDK's three.js. The cloud draws it in software." (`kit/05-ARCHITECTURE.md:16`)
- "No shipped file is over `repo.hostedFileMaxMb`: split light maps, models and long audio to fit." (`kit/05-ARCHITECTURE.md:175`). The number is 10 MB.
- The headset needs the page to be allowed `xr-spatial-tracking` over HTTPS (`kit/05-ARCHITECTURE.md:176`).
- "never report the emulator as a headset" (`AGENTS.md:147`).
- "Hand work in a Blender window is not possible here and is not allowed: nothing ships that a script cannot rebuild" (`kit/06-ASSETS.md:77`).
- Code licences: "packages from npm under MIT, Apache 2.0, BSD or ISC licences. A tool under GPL or AGPL may be used at build time under `pipeline/` and never ships to the browser" (`kit/06-ASSETS.md:89`).
- Asset licences: "Only public domain, CC0, or a licence that clearly allows commercial use in a public game and a published video." (`kit/06-ASSETS.md:94`)
- Thin or fast things are swept, not left to the physics step (`kit/06-ASSETS.md:97`). This comes from the wrench that fell through the table.
- A grip is verified "at every tick and never by sampling" (`kit/06-ASSETS.md:124`).

On generated 3D models (`kit/03-METHOD.md:179`): "Image-to-3D tools: allowed for small props only (a dart, a flare, a cap), cleaned up and re-surfaced in the room's materials; never for a man, a hand or the room." I found no mention of splats anywhere in the VR Poker kit or in Metal Cabin (MEASURED: grep for "splat" and "gaussian" returns nothing). A picture-to-splat room would break this rule as written. A Desert or Swamp kit has to change that line on purpose and say why.

Quality rules (`kit/shared/quality-bar.md`):

- Rule 1: "The aim is 9. The minimum is 7." Rule 3: the project score is the lowest scene. Rule 4: "Nothing below 7 is delivered as finished".
- Rule 16: two rounds with no gain means change how the scene is made.
- Rule 30: three fresh reviewers who get the files only. Rules 31 to 34: ranking against four Delivered and four Sent back pictures.
- Rule 35: "A placeholder anywhere in a scene holds its score at 4 or less. An open severe fault holds it at 6 or less."
- Rule 40, the fault kinds: "Blurry where it should be sharp. Stretched or smeared surface. Visible seam or edge. Flicker or pop. Motion that stutters or floats. One thing reads as another. Parts pass through each other. Empty or unfinished area. Flat or plastic material. Does not match the approved picture". Rule 42: only a fresh reviewer closes a fault.
- JUDGMENT: several of those fault kinds are the known weak points of splats (blurry up close, smeared surfaces, flicker or pop when the sort changes). A splat room is judged by the same list.

Two teams (`quality-bar.md` rules 46 to 54): a build team and a quality team, one owner per folder, requests across the line through `kit/REQUESTS.md`, "The lead builds nothing" (rule 49), the quality team starts on the look sample, and "Quality is the last thing to finish." (`:187`).

Fault list: `kit/FAULTS.md` keeps one list per unit. All read "none" tonight because nothing is built.

Quest limits it states (`kit/shared/PERPLEXITY-FACTS.md` and the config): cloud machines have no graphics card (MEASURED there); "A 4K final can take many hours in the cloud. One film's 4K render was costed at 38 to 48 hours" (STATED, `:31`); GitHub blocks files over 100 MiB; a pplx.app site at organization visibility answers 401. No measured Quest number exists in the kit.

## 6. For the Desert and Swamp plan

Parts that carry over unchanged:

- The toolkit: `@iwsdk/core` 1.1.0 on super-three 0.185.0, with Vite. It gives the session, controllers, tracked hands, grabbing, physics, movement and the Quest 3 emulator. Spark draws inside it on a flat screen and in the emulator (MEASURED tonight, part 2); the multiview path a real Quest uses is UNKNOWN.
- The fixed clock: state stepped from a seed and a list of inputs, so film and tests repeat exactly.
- The frame-stepped capture of the emulated headset view, split across machines, with frame hashes.
- One look file, tuned by measuring patches against the approved pictures at fixed cameras.
- Props and anything that is grabbed or moves, as Blender-script meshes with real-time light.
- Grabbing by squeeze and by pinch, the authored grip method, and the every-tick check.
- Collision meshes and sweeping for thin or fast things.
- The test suites in the emulator, and the rule that the emulator is never reported as a headset.
- The 10 MB hosted file limit, the licence rules, the two-team split, the fault list and the quality bar.
- The per-lamp bake idea, for any part that stays a mesh: bake once per lamp, re-mix in minutes.

Parts that fit badly with 13 to 15 large organic places, and why. All of this is JUDGMENT unless a measurement is named.

- Script modelling of organic shapes. Metal Cabin was one room of flat panels, rivets and boxes, and eleven agents took a night to reach 6. Carved stone, roots, rubble and sand have no flat panels to measure and repeat. The Carcass log, a code-shaped organic world, has "every one stands at 4 to 6 of 10 against a floor of 7" (STATED there, quoted in `Desert and Swamp - World-Making Research.md`).
- "Too clean" was fault 7 on metal walls. Dirt, wear and unevenness are the whole look of a tomb or a swamp, so the fault that held Metal Cabin back is larger there.
- Scale of the work. One room took about ten hours with eleven agents (MEASURED there). At the same rate 13 to 15 places is 130 to 150 team-hours before any rework, and each place is larger and harder than that room. This is arithmetic on one data point, not a forecast.
- Triangles. One 5 by 6 metre room drew 988,520 triangles in the headset view, about five times the VR Poker starting budget of 200,000. Organic places need more triangles per square metre than flat panels, not fewer.
- Download. One room was 83.8 MB. Fifteen at that size is about 1.26 GB, against a starting site limit of 400 MB. Lightmaps for large open places grow with area.
- Baked light against a carried torch. The bake fixes the light. Metal Cabin kept light per lamp group, so a torch could be one more group that is switched on, but only at fixed places. A torch that moves with the walker over baked walls was not built or tested there. UNKNOWN.
- Open water and gold. Metal Cabin's floor mirror cost a full second pass of the room (57 draw calls, 232,158 triangles). Open water with reflections and gold with sharp reflections need the same kind of pass over much larger scenes. Cost on a Quest is UNKNOWN.
- The image-to-3D rule. The kit bans generated models for "the room". Either the Desert and Swamp places are modelled by scripts (the route that scored 6), or that rule is changed for splat rooms.

## 7. The two routes side by side

Evidence for the splat column is in `planning/research/worlds_and_webxr.md`, `Desert and Swamp - World-Making Research.md` and the folders under `planning/research/spikes/`.

| Row | Metal Cabin route (script meshes, baked light, IWSDK) | Picture-to-splat route (World Labs Atlas room, Spark) |
|---|---|---|
| Look against the reference | MEASURED there: builder's score 6 of 10, patches 0.25 stop from the photos, eight named faults. One small metal room. | UNKNOWN for our own pictures: no room has been made from one yet (the Atlas runner is built but has no key). STATED by others: sharp near the start point, worse with distance ([design4real](https://design4real.de/en/world-labs-marble-practical-test/)). |
| Things that move or are grabbed | MEASURED there: six props grabbed by squeeze and pinch, 27 of 30 emulator tests. | Splats are static (STATED, [PlayCanvas](https://developer.playcanvas.com/user-manual/gaussian-splatting/what-is-gaussian-splatting/)). Grabbed things must be meshes beside the splats. MEASURED tonight: a mesh box is drawn and hidden correctly among splats inside an IWSDK app. Grabbing in a splat room: UNKNOWN. |
| Light that changes when the walker lights a torch | UNKNOWN. Light is baked per lamp group and re-mixed offline. A moving torch on baked walls was not built. Props take real-time light (MEASURED there). | MEASURED on a sample room (`spikes/torch-on-splats`): brightening by distance gives a warm pool that follows the walker at no measurable cost, but no shadows, and baked daylight stays visible. The shadow add-on cost 4.6 times the frame time and left black artefacts. |
| Collisions and floors | MEASURED there: collider file, walk area, physics props. One fail: thin wrench fell through at a 1/30 second step. | Splats have no surfaces; a separate collider mesh is needed (STATED, PlayCanvas). Atlas states its mesh step can return optional collider boxes ([Atlas docs](https://docs.atlas.worldlabs.ai/api-reference/splats2-mesh.md)). MEASURED tonight: in an IWSDK app with movement on and no floor mesh the walker fell 2,691 m in two minutes; with an invisible floor mesh in place from the start the walker stood and the splat room drew correctly. Walking, walls and an Atlas-made collider: UNKNOWN. |
| Cost on a Quest | UNKNOWN. Never opened on a Quest. Headset view 988,520 triangles and 254 draw calls in the emulator. | UNKNOWN. No measured Quest browser frame rate found anywhere. Makers state a 500,000 to 1,000,000 splat budget for Quest 3. A check page for Brandon's headset is built (`spikes/quest-check-page`). |
| Cost per film frame (software, cloud) | MEASURED there: 4.4 to 6.8 seconds at 1920x1080. | MEASURED (`spikes/splat-software-render`): 6.25 seconds at 1920x1080 with 500,000 splats; 20.83 seconds with 2,000,000; 26.60 seconds at 3840x2160 with 2,000,000. |
| Download size | MEASURED there: 83.8 MB for one room (9.0 MB app plus room files; largest file 24.1 MB). | MEASURED on the sample: 7.6 MB for 500,000 splats, about 30 MB for 2,000,000, per room. A file over 10 MB must be split or hosted elsewhere. App code size with Spark: see part 2. |
| Licence terms | MEASURED there: IWSDK and three.js MIT; third-party assets CC0 or public domain; everything else made by script. | Spark MIT (MEASURED in the package). Atlas outputs on a paid tier are owned by the customer (STATED, [World Labs terms](https://worldlabs.ai/terms-of-service)); not read by a lawyer. The older Marble tool closes Jan 8, 2027 (STATED, [World Labs](https://docs.worldlabs.ai/discontinuation)). The sample kitchen's licence is unchecked. |
| What is proven today | The whole chain in the cloud, once, for one room: build, bake, app, grabs, emulator tests, film. Not proven: a score of 7, any headset number. | Film frames draw correctly and repeatably in software. Water, torch and breaking effects have sample stills. Spark runs inside IWSDK (tonight). Not proven: a room from our own picture, a score, any headset number. |
