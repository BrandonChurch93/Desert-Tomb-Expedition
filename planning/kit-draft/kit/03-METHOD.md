# 03 · How each part is made

Project: Desert Tomb Expedition.

This file sets what must be true of any technique, how parts are tracked and fall back, and the planned method for each part. If you find a better technique that meets the same bar, use it and log it in `kit/PROGRESS.md`.

Starting baseline: the Metal Cabin way. Metal Cabin is the studio's last headset test (Nov 30, 2026), on this same stack (`kit/05-ARCHITECTURE.md`, Stack). Take from it what fits: places and props modelled by headless Blender scripts, light path-traced once and kept per lamp, one look file tuned by measuring patches against the pictures, the frame-stepped capture of the emulated headset view, the fixed clock, the way a grip is authored, and the check at every tick. Improve it where it scored 6: its light was bright and even, and its surfaces were too clean. Here the light is dim and pooled, and every surface is dirty, worn and uneven (`kit/04-LOOK.md`, 3. The light).

The manager's call (Dec 1, 2026), until Brandon says otherwise: this repo is public and the Metal Cabin repo (`BrandonChurch93/metal-cabin`) is private, so none of its files or code is copied here. Use its methods and numbers, and write the code again for this project. If the lead cannot read that repo, the numbers below stand.

Two additions to the baseline are OFF: scenery made from the pictures (`method.scenery`) and paid hero meshes (`method.heroMeshes`). Each is switched on only by a manager's addendum after Brandon's own sign-up and spend. The build never signs up and never spends. At $0 the baseline is the method, and nothing in this plan waits on either addition.

## What has been measured before

None of this was measured by this build. A label below says how the source itself knew it. The build measures again before it relies on a number.

### Metal Cabin

From the Metal Cabin `REPORT.md` (MEASURED there, Nov 29 and 30, 2026; STATED here).

- The whole route worked in under ten hours with eleven agents: pictures, a room modelled by scripts, baked light, a headset app with working grabs, and a film captured frame by frame from the emulated headset view. Frames were byte-identical across machines.
- Drawing is by software in the cloud: 4 to 7 seconds a frame at 1920x1080, and 90 to 100 seconds to load. Those were frames of one small room (988,520 triangles and 254 draw calls in the headset view), with one draw for each frame as far as the report says. A film-tier frame here averages `tiers.film.samples` draws, so expect it to cost about that many times more, until Phase 0 measures this build's own heavy test scene (`npm run budget`). Plan every check around that.
- Its honest score was 6 against its photos, by the builder's own eye. What gave it away was the light: bright and even where the photos were a dim room with warm pools and dark corners, and every surface too clean.
- Light kept per lamp paid off: the final light mix was made by re-weighting the stored per-lamp images in 4 to 7 minutes, with no new path tracing (`planning/research/prior_webxr_builds.md`).
- A mirror floor cost a second pass of the whole room: 57 draw calls and 232,158 triangles (same file). Gold that reflects the room is the same kind of cost over a much larger place.
- One room was 83.8 MB to download (same file), against `budgets.site` for the whole of this world.
- Grips: the first four took about three hours, then 15 to 25 minutes each, with up to three attempts. Thumbs were the hard part. Faults were found only by checking every tick, not by sampling.
- Not built there, and needed for a headset: the drawn hand must snap to the authored grip at the moment of the grab.
- A thin thing fell through a table when the physics step was long. The step is fixed and short here (`clock`), and thin or fast things are swept along their path (The hands and the tools, below).
- Files over 10 MB were served by the preview host through a redirect to a file store (`repo.hostedFileMaxMb`).
- Nothing was run on a real headset. Frame rate, comfort and tracked hands on a Quest are UNKNOWN.

### The Carcass

- STATED in its `kit/PROGRESS.md`: with every surface shaped in code, its judged frames scored 4 to 6 of 10 against a minimum of 7, however long they were worked on. Motion, light, particles and timing written in code did well there.
- So here: surfaces come from generated and photographed data (colour, roughness, height and normal maps). Code is kept for motion, light, air, water, fire and timing.

### Planning tests, Dec 1, 2026

Run in the evening of Dec 1, 2026 (MT) on a 4-core cloud machine with no graphics card, drawing in software. Each has a write-up at `planning/research/spikes/<name>/RESULTS.md`; the summary is `planning/research/Desert and Swamp - World-Making Research.md`. All splat test material was a vendor sample room. None of it ships.

- Splat frames in software (`splat-software-render`). MEASURED, median seconds a frame: 6.25 at 1920x1080 with 500,000 splats; 20.83 at 1920x1080 with 2,000,000; 26.60 at 3840x2160 with 2,000,000. MEASURED: the same frame from two fresh browsers was identical in every pixel at 1920x1080. At 3840x2160 and along a moving path: UNKNOWN.
- Spark inside the toolkit (`spark-on-iwsdk`). MEASURED: Spark 2.4.0 draws a splat room correctly inside an IWSDK 1.1.0 app, on a flat screen and in the headset emulator. The multiview path a real Quest uses: UNKNOWN. MEASURED: with the toolkit's movement on and no floor mesh, the walker fell 2,691 m in two minutes. MEASURED: the main script with Spark in it is 9.4 MB.
- A carried light on splats (`torch-on-splats`). MEASURED: brightening the splats by their distance from the light gives a warm pool that follows the walker, at no cost that could be measured. It throws no shadows, and light already baked into the room stays (the tester's own reading of stills). MEASURED: a shadow add-on gave real shadows with black faults at 4.6 times the frame time.
- Water on splats (`water-on-splats`). Scored by the tester's own eye, from stills only. The effects scored between 4 and 7: waist-deep water from above 7, the view under the surface 7, a mesh boat in the water 5, the waterline zoomed far in 4. The two fallbacks scored 4 (a stored reflection of the place) and 3 (no reflection). MEASURED: water with a mirrored pass costs 1.6 to 2.1 times a plain frame. Water in motion: UNKNOWN.
- Hero meshes by the free route (`hero-mesh-test`). MEASURED: the free picture-to-model route with no account allowed one run all evening. It gave one bare shape of a king, with no surface, at 538,720 triangles. The tester scored it 3 of 10: right outline, no eyes, fused crown, lumps for hands. A mesh with a surface, the creatures and every paid tool: UNKNOWN.
- Creature motion (`creature-motion`). A first rig written in code, grey shapes, no surface. By the tester's own eye, from frames (it could not watch video): scorpion 5.6 of 10, spider 5.3, no action at 7. MEASURED: feet do not slide (largest slide under 0.001 mm), no leg fails to reach, and the same frame drawn three times is byte-identical. It reads as a puppet, not a machine. The list of what would raise it is under The creatures, below.
- The runner for World Labs (`atlas-runner`). No key existed, no paid call was made, and no room has been made from this project's pictures. Whether such a room would score 7 against its picture: UNKNOWN.
- Rooms that break (`breaking-splat-rooms`), reported at 11:17 PM MT. Scored by the tester's own eye, from still frames only. No trick reached the pass mark of 7. Best were dust drawn as splats (6 of 10) and swapping the room for an "after" room under a dust front (6 for the strip, with its two half-covered frames at 7). MEASURED: a second splat mesh in the frame took 11.75 seconds a frame against 6.2 to 6.5 for the plain room, at 960x540. One 500,000-splat sample room only; no motion judged; nothing on a Quest 3. The detail is under Rooms that break, below.
- STATED by Spark's makers: "Quest 3: 1 million splats or less" (https://sparkjs.dev/docs/performance/). No frame rate measured in a Quest browser was found anywhere: UNKNOWN.

## What has to be true of any technique

- Match the pictures first in design, colour, light, scale, and mood. Where words and a picture disagree, the picture wins except on settled differences (`kit/06-ASSETS.md`, Settled differences). `LOOK` is the one key: the one picture Brandon picked himself. The pictures in `keysPending` are the working targets, and they become keys only on his last look (`keysPendingWords`).
- Real 3D and real motion: near things pass far things, surfaces react to light, and every judged frame has visible motion even with the view still. Never slide a flat image in place of a 3D object except at the last resort of the fallback chain.
- Pure function of state: the world is stepped on a fixed clock from a seed and a list of inputs. The same seed and inputs give the same state at every tick, and a drawn frame depends only on its take and tick, in any order, on any day (`kit/05-ARCHITECTURE.md`, Determinism). Nothing that reaches a pixel or a decision reads a wall clock.
- Portable rendering: one render path in every mode and on every machine, WebGL2 through the toolkit's own three.js, with only the extensions verified portable in Phase 0, so software drawing in the cloud matches a real graphics card.
- Stable at the size it is judged: no shimmer, crawl or flicker across frames, checked on frames at the size of the picture they sit beside.
- One world, three tiers (`tiers`). A tier changes how a thing is drawn, never what it is, where it is, or what it does.
- Nothing ships that a script cannot rebuild from the repo. The one exception is a splat file, and only if that addition is switched on (Scenery from the pictures, below).
- No shipped file is over `repo.hostedFileMaxMb`. Light maps, models and long sounds are split to fit.
- Every light comes from a thing: a fire, a lamp or an opening. A place lit by nothing is a fault (`kit/07-QUALITY-BAR.md`, The critics).
- Nothing arcade: no health bar, no score, no floating menu (`danger`; `kit/02-SUBJECT.md`, How danger works).
- The emulator is never reported as a headset.
- Two-team folder ownership: see `kit/shared/quality-bar.md`, Two teams (rules 46 to 49). The build team owns staging, mechanisms, creature rigs and gaits, the hands, walking, the performer, the film and the sound; the quality team owns the shared look, materials, light, water, fire, dust, fog, the creatures' surfaces and the grade. Cross-boundary changes go through `kit/REQUESTS.md`.

## The parts register and fallback chain

`parts/PARTS.json` lists every part, its unit, its state (`stand-in`, `built`, `fallback`), its files, and the hash of its stand-in files. Phase 2 creates it with every part as `stand-in`.

- A stand-in is a plain unlit placeholder that flags itself in code and data so the `standins` diagnostic view and automated checks find it. A placeholder anywhere in a scene holds its score at 4 or less [quality-bar.md, rule 35].
- The quality clock starts when the first scene has no placeholder left in it [quality-bar.md, rule 8]. Build work itself has no hour cap [HOUSE-RULES.md, 3].
- A part is more than a model. Every mechanism, every action of a creature, every grip, every pick-up message, every shot of the performer and every sound is a part with a row.

| Part or group | Unit | Method section |
| --- | --- | --- |
| The shared look inside: gold, painted stone, fire light, hanging dust, the star ceiling | `gallery` | The places; Light and the carried light; Fire gold and dust |
| The places outside | `camp`, `front` | The places |
| The places inside | `ramp`, `pillars`, `treasury`, `bridge`, `keyroom`, `gallery`, `burial` | The places; Light and the carried light |
| The kings, the mask, the sarcophagus, the sealed doors, the gold in the treasury | `gallery`, `burial`, `pillars`, `treasury` | Hero things |
| The sun, the sky's soft light, the roof-hole shaft and the mirror beam, every fixed fire, the night of the escape, the torch's light | `gallery`, then every unit | Light and the carried light; Fire gold and dust |
| Flames, oil troughs, sparks, smoke, dust in the shafts, falling and blowing sand | `gallery`, then every unit | Fire gold and dust |
| The tomb door and seal, darts, mirrors, chest, bridge and chain, blades, spiked ceiling and gears, sarcophagus lock and lid | `front`, `ramp`, `pillars`, `treasury`, `bridge`, `keyroom`, `burial` | The hands and the tools; Determinism and simulation caching |
| The scorpion and every action it has | `scorpion` | The creatures |
| Small life: small scorpions, scarabs | the unit of its area | The creatures |
| The collapse, the pouring sand, the fall of the tomb front | `escape` | Rooms that break |
| The walker's hands, the torch, the pry bar, the sun disc and its satchel, the brush, every grip | `hands` | The hands and the tools |
| Walking, the set-back, the state of the adventure | none (code) | Determinism and simulation caching |
| The performer: every shot of the film | none (code) | The performer |
| The pick-up messages | `hands` | Words in the world |
| Every sound file, the mix | none (sound) | Sound and music |

### The fallback chain

A fallback is taken only when the planned technique fails `work.tries` tries, or when a unit has 2 rounds in a row with no gain and changing how it is made requires stepping down [quality-bar.md, rule 16]. Try in order, `work.tries` tries each:

1. The part's named fallback, written in its section below.
2. General fallback (visual parts): plain geometry in the right silhouette with generated colour, roughness and height or normal maps, lit by the scene.
3. Last resort (visual parts): the simplest honest shape that holds along the performer's path, with at least one real moving layer. For motion, light or code parts, step 1 is the last step and must always be buildable.

A part finished via fallback is marked `fallback` with what was tried, logged as an open item, and judged like any other part. A fallback never removes something the walker can do; if it would, it goes to the manager first. Whether a fallback is taken is the manager's to decide when asked; the build does not wait for the answer (`AGENTS.md`, The manager).

## Part-by-part methods

Each part below has its planned method, its early test with the phase, its named fallback, and one line on the headset. Phase 3 holds the method tests, in the look-sample unit (`kit/08-BUILD-ORDER.md`, Phase 3 · The look sample (quality team)).

### The places

- Planned: every place is modelled by headless Blender scripts under `pipeline/`, from `world/layout.json` (sizes, walls, openings, and the camera of each picture) and from the pictures of its unit (`kit/02-SUBJECT.md`, The route). No downloaded place. The large forms come first (cliffs, the canyon, walls, columns, ceilings). Then sculpted detail by script (block joints, cracks, chipped edges, flaked plaster, carved relief), baked to height and normal maps at the size the pictures show it.
- Surfaces are generated and photographed data: colour, roughness, height and normal maps for each material in `kit/02-SUBJECT.md`, Materials. Never a shape or a pattern written in code, and never one map laid evenly over everything.
- Scattered pieces (rubble, pebbles, drifted sand, cobwebs, pots, fallen plaster) are a small set of made pieces placed by the seed: thick where they would gather, thin on the path, never in rows.
- Dirt, wear and damp go where sand, soot, hands and feet would put them. This is what Metal Cabin lacked.
- Far things (the cliffs, the open sand, the night sky) are real geometry out to where dust or dark hides them, and a painted dome beyond that.
- Areas join at dark thresholds, so each can load and be judged by itself (`kit/02-SUBJECT.md`, Performance and audio in the app).
- Verification test (the early test, Phase 3): the look-sample unit `gallery` at `gallery.look` beside `LOOK`, and at `gallery.test` beside its scene picture, each at its picture's size, with the measured distance of `quality.measures.patchesPerView` fixed patches logged each round, `quality.measures.texelsPerPixelMin` met in the `texels` diagnostic view, and the critics' scores (`kit/07-QUALITY-BAR.md`, The critics). The way of working that passes there is the way every other unit is made.
- Named fallback: narrower views. More fog, dark and depth of field where the picture allows it, and fewer, better pieces. The place, its size and the route do not change.

On the headset later: this is the kind of scenery a headset draws most cheaply, but not at this weight. One Metal Cabin room was 988,520 triangles in the headset view and 83.8 MB (STATED), against `budgets.rough` and `budgets.site`. The Quest stage needs fewer triangles, smaller maps and fewer scattered pieces. How far down is UNKNOWN until a real headset is measured.

### Scenery from the pictures

An addition. OFF: `method.scenery` is `"baseline"`.

- What it would be: a picture is turned into a splat room by World Labs, and drawn with Spark (`@sparkjsdev/spark` 2.4.0) beside the meshes. Fixed scenery only. Everything that moves, is held, is cut, breaks or is seen close stays a mesh.
- How it is switched on: only by a manager's addendum under `kit/addenda/`, after Brandon's own sign-up and his own spend, asked once by the manager. The build never signs up, never spends and never asks him for a key. At $0 the baseline is the method. The addendum names the service and quotes the terms for what it makes. A service whose terms limit where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the terms' own words (the manager's call, Dec 2, 2026; `method.sceneryNote`).
- Verification test (the early test, only if switched on, Phase 3): the look-sample unit is made both ways at the same two views (The places, above), and the manager picks by the score. Until that pick is written in a second addendum, every other unit is made the baseline way.
- Named fallback: the baseline (The places, above).

If it is switched on, these hold (from `planning/research/spikes/spark-on-iwsdk/RESULTS.md` unless another file is named):

- Every splat room has its own plain collision mesh, floor and walls, in place before the walker arrives (MEASURED: with no floor mesh the walker fell 2,691 m in two minutes).
- The main script is split. With Spark in it the script is 9.4 MB (MEASURED), against `repo.hostedFileMaxMb`. A 2,000,000-splat room is about 30 MB (MEASURED on the sample, `planning/research/spikes/splat-software-render/RESULTS.md`), so splat files are split or stored outside git.
- Splats carry their light baked in. A carried light gives only a warm pool with no shadows (MEASURED on a sample room, `planning/research/spikes/torch-on-splats/RESULTS.md`). So each room is made in the light it should end in, and real light and shadow stay on the meshes.
- Check the frame cost first with `npm run budget`: the planning numbers above are one draw a frame, and a film-tier frame averages `tiers.film.samples` draws.
- Walking, grabbing and collisions inside a splat room were not tested: UNKNOWN.
- A room made on free or trial credit never ships. STATED in the vendor's terms: what free use makes is for personal use only (`planning/research/Desert and Swamp - World-Making Research.md`, Tools and terms).
- A splat file is the one thing that ships without a script that can rebuild it for free. The addendum that switches this on records the paid call that made each file.

On the headset later: UNKNOWN, and the main risk for the Quest stage. STATED by Spark's makers: "Quest 3: 1 million splats or less". The toolkit always asks for multiview and antialiasing, and the emulator does not use the multiview path, so whether Spark draws correctly on a real Quest is not known. If it does not, the mesh way of The places stands in.

### Hero things

The things the eye rests on: the kings (`T-D`, `T-E`), the mask (`T-F`), the sarcophagus, the sealed doors and the sun disc (`T-C`). The creatures have their own section.

- Planned: sculpted by Blender script from their sheets. The large form is built from proportions measured on the sheet by code. Detail is geometry where it is large (faces, hands, crowns, sceptres, collars) and height and normal maps where it is fine (chevron bands, inlay, beads, hammer marks, dust on upper faces). Surface maps are generated with the sheet as the reference (`kit/06-ASSETS.md`, Generated and working pictures).
- Faces and hands get the most work. The free picture-to-model shape in planning failed exactly there (MEASURED: 3 of 10).
- Verification test (the early test, Phase 3): one hero thing in the look-sample unit: one king (`T-D`), as it stands in `gallery.test`, and in a close still at the film tier beside its sheet. The close still is the planner's call (Dec 1, 2026): the walker passes the kings at arm's length in the aisle.
- Named fallback: the script route stands, with tighter framing: the thing is seen from further off, partly in shadow, or for a shorter time.

Paid hero meshes are an addition. OFF: `method.heroMeshes` is `"script"`. A paid picture-to-model service is Brandon's spend, asked once by the manager, and switched on only by a manager's addendum. The build never signs up and never spends. If it is switched on: each mesh is cleaned up, cut to a workable triangle count and re-surfaced in this world's materials by script; its tool and terms get a row in `ASSETS.md`; the addendum records the paid call that made it. Never for the walker's hands. The addendum names the service and quotes the licence of its outputs. A service whose licence limits where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the licence's own words. No part of the build rests on such a service: the script route carries no such limit (the manager's call, Dec 2, 2026; `method.heroMeshesNote`).

On the headset later: yes, with lighter copies. The same things at lower triangle counts and smaller maps, as the `rough` tier already asks. How light is UNKNOWN until a real headset is measured.

### Light and the carried light

- Planned, the fixed light: path-traced once in Blender and kept as separate groups (`look.lightGroups`; `kit/04-LOOK.md`, 3. The light), which the app adds together. The baked groups are `sun` (the direct low sun outside), `sky` (the open sky's soft light outside), `openings` (the light that comes in through an opening `world/layout.json` gives: the roof hole of the hall of pillars, the doorway at the top of the ramp), `fires` (the fixed fires in the world, each stored on its own: a brazier, a wall torch, a fire bowl, a length of oil trough, and the camp's oil lamp) and `night` (the light of the escape, when it is night: a moon high overhead, out of frame in `S13` and `S13b`, as its key light, with the stars as its soft light; the manager's call, Dec 1, 2026). What an opening lets in follows the hour (the manager's call, Dec 2, 2026). On the way in it is the day's last light, in `openings`. In the escape the sun shaft of the hall of pillars and the mirror beam are gone: the roof hole lets in a pale cool shaft of moonlight, nearly straight down and weak beside the fires, and the doorway at the top of the ramp gives only pale cool light at the threshold, both in `night`. `torch` is the walker's carried light. There is no fill group: a place is lit only by the sky or by a thing in it. Every room inside starts dark and the walker lights it (settled point SP5). "Dark" allows the light of `openings`, and no fire inside the tomb burns before the walker lights it (settled points SP14 and SP17). The camp's oil lamp burns on arrival, and it is the one fire that does. A fire's stored light comes up when the torch touches that fire, so a room is lit one fire at a time and ends as its picture shows it. The gallery's sixteen torches are each lit by the walker's touch; none catches by itself (settled point SP18). An oil trough is a run of stored lights that come up in order as the fire runs along it.
- Planned, the carried light: the torch is a real-time light at its flame. It lights surfaces through their normal maps, throws shadows from near things at the film tier, and flickers as a function of the tick and the seed. It lights only a few metres. It can be set in an iron holder, where it stays lit and lights from there, and taken back (The hands and the tools, below).
- Moving things (the hands, the tools, the creatures, loose things) are lit by live lights that match each lit group, by the carried light, and by bounce light stored per group.
- The look numbers (strength and colour of each group, the carried light's reach, exposure, tone curve) live in `look.file`, tuned by measuring patches of frames against the same patches of the pictures.
- Verification test (the early test, Phase 3): the look-sample unit in its dark state: the gallery with no fire lit and only the torch, then with its fires lit one at a time, then fully lit at `gallery.look` beside `LOOK`. The torch's pool moves with the hand across a king's gold and the painted wall, the shading follows the normal maps, and no seam shows where live light meets baked light. The `light` and `fires` diagnostic views show what is baked and what is live.
- Named fallback: the carried light as a real-time pool with no shadows, and one extra baked set "torch near" per zone, faded in as the carried light comes near.

On the headset later: the baked groups carry over as they are in kind: they are stored pictures added together, and the cost is memory. The real-time carried light with shadows may be too dear for a headset; the named fallback is its likely form there. UNKNOWN until a real headset is measured.

### Fire gold and dust

Brandon, Dec 1, 2026, 3:23 PM MT: "I think the inside of the desert tomb would have to be spectacular. It's esophaguses gold just this beautiful underground area. It would be cool if there were other torches that we could lie along the way to really like illuminated room to be able to see all the beautiful visuals in there" (voice-typed; read as: sarcophaguses, gold; other torches we could light along the way). And at 3:57 PM MT, after Look Round 1: "on the ground. You can see the dust. I think that looks really good, but on E the gold on the actual statues really pops. It looks great. I think the pillars also look better on E."

- Planned, fire: fire is light first. What sells a fire is what it does to the room: its group coming up on the walls, the flicker, the gold answering, the shadows leaning. The flame itself is a few drawn layers with sparks and a little smoke, a function of the tick and the seed, never a looping film of a flame. A fire catches over a short moment when the torch touches it, and stays lit.
- Planned, gold: gold shows real reflections of the room as it is lit at that tick. At the film tier each gold thing near the view reflects a capture of the room taken where it stands, with the lit fires in it as bright moving points. Its roughness, dents, hammer marks and dust break the reflection up, so it never reads as a clean mirror or as yellow paint. Gold flickers as the flame moves (`kit/02-SUBJECT.md`, Mechanisms).
- Planned, dust: dust hangs in every shaft of light: the sun shaft, the mirror beam, and the fans of light from each torch. It is drawn as lit air inside the light's own shape, with drifting specks that are a function of the tick and the seed. Dust lifts where the walker steps and where the scorpion's feet land, and sand trickles from cracks.
- Verification test (the early test, Phase 3): the gallery has all three. Stills at `gallery.look` beside `LOOK`: the gold pops as his 3:57 PM words ask, and the dust shows near the ground and in the fans of light. A clip of `quality.clipSeconds` seconds in which a fire is lit, the flicker moves on the gold, and the dust drifts without popping, banding or sliding with the view. The `fires` diagnostic view shows which fires are lit.
- Named fallback: reflections from one capture of the room for each zone, re-made when a fire is lit. Dust as layered soft sheets inside each shaft.

On the headset later: partly. The baked fire groups carry over. Reflections captured where each gold thing stands, every frame, do not: the likely headset form is the named fallback. Lit air would become the layered sheets. Frame rate on a real Quest is UNKNOWN.

### The creatures

The scorpion (`T-G`, `T-H`) is fought in the gallery of kings. Small life: small scorpions and scarabs that scatter from the light. What each does, how many hits it takes and what it never does: `creatures` and `kit/02-SUBJECT.md`, Creatures.

- Planned: each creature is built by Blender script as a body in parts on pivots, with a rig written in code under `src/creatures/<id>/`. The gait is driven by the ground and the target, not a fixed loop: foot targets on the real floor, each leg solved to its planted foot, the stepping order and the time on the ground of the real animal, and the body's height, pitch and roll taken from the planted feet. Springs carry the weight shift and the tail, claws and sting. It is stepped on the fixed clock and written into the take. Its surface (glossy black armour in firelight) is the quality team's, from its sheet.
- The starting point is the planning test (`planning/research/spikes/creature-motion/RESULTS.md`, Dec 1, 2026): a first rig in code on grey shapes. Scorpion 5.6 of 10 and spider 5.3 by the tester's own eye from frames; no action reached 7. The feet did not slide and no leg failed to reach (MEASURED). It read as a puppet, not a machine. Port its method, not its score.

What the tester lists to raise the motion, in its order. None of it is built. This is where the work on the creatures starts:

1. Break the mirror and the unison: offsets of a few frames between the two sides and between legs, on every pose change, curl and landing.
2. Life in held poses: tremor, pincers and mouth parts working, feet re-planting, the tail tip twitching. A hold is never only a slow sway.
3. Follow-through: the tail, the rear body and the claws lag the body and overshoot after every fast move and every hit.
4. Different timing for each action: a snap needs a held wind-up and a hard stop, a flinch a sharp start, a death an uneven give.
5. Bend, buckle and stumble on a hit, not a rigid shove.
6. A second strike that is not a copy of the first.

- Also from that test: fast snaps are drawn as short streaks across the shutter at the film tier. The claws must spread as wide as the scene picture `S09` shows them (the test's display pose was narrower). How the motion looks on a real body, cut into parts or skinned, is UNKNOWN: the grey shapes hid the joints.
- What brings the scorpion out (the manager's call, Dec 2, 2026; `creatures.scorpion`): it comes out of the dark end bay when the torch on right pillar 7 is lit or the walker passes that pillar, whichever comes first.
- The scorpion after a set-back (the manager's call, Dec 2, 2026): the walker stands at the gallery door from the key room (`world/layout.json`, area 7). The scorpion is whole again, back in the dark end bay, and comes out when the walker next passes that pillar. Hits landed before do not count. Torches the walker lit stay lit.
- Small life is simple and never still in a row: each kind moves by a rule from the seed and the tick, and answers the walker's light, hand and steps (`kit/02-SUBJECT.md`, Mechanisms).
- A hit on the walker flashes the picture and sets the walker back to the start of that obstacle (settled point SP2). In the fight the walker stands at the path point "The scorpion fight" in `world/layout.json`, and the scorpion comes out of the dark end bay to within striking reach of that point, not onto it.
- Verification test (the early tests): Phase 2, the grey scorpion in its hall on the blockout, through every action in `creatures`, measured at every tick by `method.creatureChecks` (foot slide, legs that cannot reach, joints past their limits, parts through the floor or the body), and the same frame drawn three times byte-identical. Phase 3, with its surface: the scorpion in the look-sample unit at `scorpion.test` (at `walk.eyeHeightM` on the centre line of the aisle, looking toward the burial end, 7.5 m from the scorpion, at the tick it has come out of the dark end bay and stands whole in the torchlight; `S09`, `T-G` and `T-H` are look targets for the animal, not for where it stands). The builder places that view and records the place and the tick in `kit/PROGRESS.md`. R9 Alive judges it (`kit/07-QUALITY-BAR.md`, The critics).
- Named fallback: shorter looks at it: partly hidden, in shadow, behind the falling sand and the kings. It still does everything in `creatures`.

On the headset later: the motion can come down as it is in kind: the planning rig was plain arithmetic for 42 to 48 parts a creature, though its cost on a headset was not run (UNKNOWN). The surface is what must come down: armour that reflects the fires is drawn here at a cost no headset has been measured to carry.

### Rooms that break

Lifting the mask caves the tomb in and fills it with sand; the walker runs back out under the stars. What happens where: `kit/02-SUBJECT.md`, Mechanisms.

- Planned: the pieces are broken ahead of time by script in Blender: ceiling pieces, columns, kings, the bridge, the blades, the tomb front. Each piece's fall is stepped on the fixed clock from the seed and from where the walker is, and written into the take, so any frame draws alone. Nothing breaks by chance at draw time.
- The rising sand is a moving surface. Its height in each room is stepped on the fixed clock from where the walker is and which way the walker is going (the rule is below), and written into the take, with streams from every seam, cones where they land, and dust clouds as particles from the tick and the seed. 
- The shaking is in the world, not only in the view: things rattle, grit falls, cracks run. The view's own shake stays small enough to watch.
- Each room of the escape is one obstacle (the manager's call, Dec 2, 2026). There are six: the burial chamber, the gallery, the key room, the bridge room, the hall of pillars and the ramp. Each has one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus. `world/layout.json` gives the escape no set-back point of its own: the points are read from its escape path and its doors, and `danger.causes` holds them. When the rising sand catches the walker, the picture flashes and the walker is set back to a room's point (settled point SP2); which room's is in the next line. The room's sand then starts again from where it stood when the walker came into the room.
- What a set-back puts back in the escape (the manager's call, Dec 2, 2026): the room of the walker's set-back point, as it stood when the walker came into it on the way out. Its sand is at that level, and what falls or breaks in that room stands again, to fall again as the walker goes; in the bridge room the bridge is whole and the four blades hang again, to fall into the shaft again before the walker reaches each. So a fall written into the take is stepped again from the set-back. Rooms behind the walker stay as they are, and what the walker did on the way in stays done. The set-back point is that of the room furthest toward the way out that the walker has come into: a room counts as come into when the walker passes its point going out; the point is set as the walker passes that room's point going out, and it never moves back. At the start of the escape the room is the first one, the burial chamber. The sand of a room behind that point does not catch the walker who stands at or beyond it. If the walker goes back past the point, it catches the walker as before. In the escape the obstacle of the general rule is the room of the walker's set-back point, wherever the sand catches the walker. Any fall into the shaft in the escape is a catch like the others: the walker is set back to the point the state keeps. After any set-back in the escape the mask is in the walker's hand. The full rule: `kit/02-SUBJECT.md`, How danger works.
- When it catches: the sand gets the walker when it closes over the walker's eyes. It gains on a walker who stops or turns back. A walker who keeps moving toward the way out is never caught, however slowly the walker goes. The builder sets the rise in each room by that rule and logs it. This is not a race against a clock (`kit/02-SUBJECT.md`, How danger works).
- Nothing that falls in the escape lands on the walker: not a king, a column, a ceiling block or a blade. The builder sets where and when each thing falls, beside the way and never on the walker, keeps the way passable, and logs it. The builder picks which columns of the hall of pillars come down. Kings fall across the aisle as `S12` shows, and the way round them stays open.
- The run goes back through the gallery, the key room, the bridge room, the hall of pillars, the ramp, the tomb front and the canyon, and ends at the canyon mouth (settled point SP12; the key room is named with it by the manager's call, Dec 2, 2026). The walk does not go on to the camp. Both doors of the key room stand open, and its ceiling slab stays where it stopped. The fires still burning stay as their stored lights in `fires`, dimmed by the dust.
- The bridge room is the one room where sand cannot rise under the walker on the span (the manager's call, Dec 2, 2026). The four blades fall into the shaft before the walker reaches each, and no blade strikes in the escape; the builder sets when, and logs it. The span breaks away piece by piece from the far-ledge end, behind the walker as the walker crosses. What gets a walker who stops or turns back on the span is the stone going from underfoot: a fall, and the walker is set back to the doorway on the far ledge, with the bridge whole again and the four blades hanging again. On either ledge the sand catches as in any room.
- The tomb front follows the walker, not a clock (the manager's call, Dec 2, 2026): it falls in and chokes the doorway as the walker gets out, and it never shuts the walker in. Outside the doorway nothing catches the walker. It falls in the canyon court, at night, as the scene picture `S13` shows it from inside the canyon: pale cool light from high above on the front, the canyon walls nearly black, dust low over the sand. The walk ends at the canyon mouth itself, looking over open sand to the camp lamp under the stars. `S13b` shows that view from the layout's camera `13b`, 6 m inside the mouth: the lamp is the only warm light. Outside, the light is the `night` group. Where the camp stands and how it is turned is as `world/layout.json` gives it, not as `S13b` draws it.
- Verification test (the early test, Phase 4): on the `escape` unit's blockout, the whole collapse on grey pieces, judged in motion. Stepped twice from the same seed it ends in the same state. No falling piece touches the walker's shape (round, seen from above, and `walk.bodyWidthM` across) at any tick, and the way out stays passable (the `path` and `colliders` diagnostic views). Three scripted walkers go through each room of the escape. One stops, and is caught and set back to that room's point. One turns back, and is caught and set back to that room's point. One keeps moving toward the way out at a quarter of `walk.walkSpeedMps` and is never caught and never shut in by the tomb front. A walker who stops and is never caught is a fault, and so is a moving walker who is caught. On the span of the bridge the walker who stops or turns back falls with the stone and is set back to the doorway on the far ledge. A quarter is the test's number: it has no config key, the build does not tune it, and it does not weaken the rule, so a slower walker who is caught is a fault too (the manager's call, Dec 2, 2026). The lists for each doorway between two rooms of the escape are in `kit/07-QUALITY-BAR.md`, Machine checks. After each set-back the room is put back as the line on set-backs above says. The performer gets out at `walk.runSpeedMps` with the rising surface behind it. One clip of `quality.clipSeconds` seconds.
- Named fallback: fewer, larger pieces and more dust; cut away in the film.
- Under the baseline (`method.scenery` is `"baseline"`) the rooms are meshes and break as meshes, as above.
- If the manager switches `method.scenery` to splats by addendum, the splats are not cut. Each room of the escape is swapped for an "after" room while a dust front covers the view, with tremor, mesh blocks and sand. Every hero falling piece is a mesh from the start, and its room is made without it. Nothing within about half a metre of the walker changes in the swap.
- Why, from the planning test (`planning/research/spikes/breaking-splat-rooms/RESULTS.md`, reported Dec 1, 2026, 11:17 PM MT; scores by the tester's own eye, from still frames of one 500,000-splat sample room): a splat room is a shell one splat thick, so a piece cut from it does not read as a room breaking. A rigid piece scored 4 of 10, the hole it leaves 3, smaller pieces 3, a toppled thing 3. What is added to an untouched room did better: mesh blocks 5, added cracks 5, sand 5, tremor 5. No trick reached the pass mark of 7. Best were dust drawn as splats (6) and the swap under a dust front (6 for the strip, with its two half-covered frames at 7).
- MEASURED there, in software: at 960x540 each trick cost about the same as the plain room (5.3 to 6.6 seconds a frame against 6.2 to 6.5), and a second splat mesh in the frame took 11.75. The swap strip took a median of 11.7 seconds a frame at 1920x1080. UNKNOWN: anything in motion, a second room file held in memory, a room made from this project's pictures, and anything on a Quest 3.

On the headset later: partly. Pieces that play back stored falls are cheap. The moving surface with streams and dust clouds is not, and would be thinned. Splat rooms swapped under dust were not run on a headset. Frame rate on a real Quest is UNKNOWN.

### The hands and the tools

- The look of the hands is not settled by any picture (`kit/02-SUBJECT.md`, Points the pictures do not settle). The planner's call (Dec 1, 2026): plain bare hands in the look of the pictures' period, no gloves unless a picture shows them, pending Brandon's eye at Review stop 1. They are built by script, never by a picture-to-model service.
- The tools: the torch (`T-A`), the pry bar (`T-B`), the sun disc (`T-C`) in its satchel, and the brush. Where each rides when it is not held, and in which hand it is used: `hands`.
- Grabbing: every thing the walker can hold has an authored grip in its own frame. When the walker closes a hand on it, the drawn hand moves into that grip and the thing is held the way a person holds it. The disc is carried in two hands (settled point SP3). Letting go puts the thing down or throws it with the hand's real speed.
- Using: each tool does what it is for, read from what the tool really did. The torch is lit at the oil lamp on the camp's map table (settled point SP14). It lights a fire when its flame touches it, and sets into an iron holder (below). The pry bar levers a lid, presses the trap stone, jams the gears and strikes the scorpion; its tip is swept along its path every tick. Jamming the gears stops the ceiling and lifts both door slabs of the key room, which lock open; then the bar comes free and the walker takes it back (settled point SP16). The brush clears sand and dust where it passes, and what it has cleared is written into the take. The disc rides in the satchel on the left hip until it is fitted into the seal and turned; it stays in the slab and goes down with it (settled point SP15). The satchel is empty from then on, and the key rides in it from the key room to the lock at the foot of the sarcophagus, so the walker has both hands for the pry bar and the torch through the gallery (the manager's call, Dec 2, 2026; `hands.items.key.ridesAt`). The mask is carried in the main hand to the end and has no place to ride. The mirrors turn by hand. A thrown jar breaks where it lands (his 7:06 PM words, `kit/12-SOUND.md`, 1. What Brandon said).
- The torch's holders (the manager's call, Dec 2, 2026): `world/layout.json` places no holder and no picture shows one, so the builder places them and logs each one in `kit/PROGRESS.md` under "Decisions made by the Builder". There is at least one in every room inside the tomb, and one on each ledge of the bridge room, beside the way and within reach, and one within reach of each of the two stops where both hands are wanted. At the door seal of the tomb front it is an iron stake with a ring, the dig's own, driven into the sand of the drift beside the door, so nothing is fixed to the carved front. At the sarcophagus lid it is a standing iron holder on the platform beside the box. A holder is plain black iron, empty, and of the make of the wall-torch brackets of its room; where a room has wall torches it may be one more bracket of the same row. It is small and never a feature, and it is made with its room. A torch set in one stays lit and lights from there. That no picture shows a holder is a settled difference (`kit/06-ASSETS.md`, Settled differences).
- A use is forgiving: it is read by where things end up, not by a precise gesture.
- Thin and fast things (the bar, the darts, a thrown jar) never rely on the physics step to stay out of a wall or a floor: they are swept along their path.
- The same hands and the same code are driven three ways: by a visitor in `live` (mouse and keys at a desktop, or a headset through WebXR), by the performer, and by tests (`kit/05-ARCHITECTURE.md`, Modes).
- Verification test (the early test, Phase 2, on stand-ins; then each grip again once its thing is built): at every tick and never by sampling, a scripted reach, grab, use and put-down of each thing in `hands`. Nothing passes through the hand, the thing or the world. Every action in `kit/02-SUBJECT.md`, What the walker can do, can be made by the performer, by mouse and keys, and by emulated hands and controllers in the Quest 3 profile.
- Named fallback: for one thing whose grip will not pass, a plain firm grip with nothing passing through, logged as an open item.

On the headset later: the grips and the tool code carry over. One thing is built nowhere yet: the drawn hand snapping to the authored grip at the moment a real hand grabs (STATED, Metal Cabin). Tracked hands, controllers and comfort on a real Quest are UNKNOWN.

### The performer

Brandon, Dec 1, 2026, 6:26 PM MT: "the actual showcase video it's going to be created with AI not me so we need to really work on that so it looks like an actual human is doing stuff and not a robot. That's probably gonna take some trial and error, which is totally fine. Just wanted to point that out now and buy more human like I don't mean it just makes a bunch of noticeable mistakes. It needs to feel fluent smooth with style."

- Planned: the film is cut from a written performance for the head and both hands (`src/perform/`), played through the real world in `capture`. It is not a camera path. The performer is a list of inputs on the fixed clock, and it goes through the same walking, grabbing and tool code as a visitor. What the film shows is what the world does.
- How it moves (`performer`): the way a confident person moves. Eyes and head lead before the body turns. Turns ease in and out. A small rise and fall with each step. Pauses to look at things. Hands reach in curves and settle. Weight shows when lifting. No fake stumbles or fumbles.
- The planner's call (Dec 1, 2026), from what the creature test and the Metal Cabin grips showed: no two reaches alike, no straight lines, no constant speeds, the two hands never in step, and a pause is never frozen.
- The film shows the nine moments in order (`film.moments`), cut, not beginning to end (his 2:58 PM words; `kit/01-BRIEF.md`, The nine moments). Each shot is a take: a seed and a list of inputs, recorded with `npm run perform`.
- The first pick-up message is shown once, in moment 1. Brandon sees it in the rough cut.
- The torch and the key in the film (the manager's call, Dec 2, 2026): where both hands are wanted, at the door seal and at the sarcophagus lid, the performer sets the torch in its holder and takes it back. The key goes into the satchel in the key room and comes out at the lock (The hands and the tools, above).
- The key room in the film (the manager's call, Dec 2, 2026): the performer jams the gears at about the moment `S07` shows, with the spike tips just above the eyes. The seconds before it are the performer's: looking up, trying the far door, finding the gears. They are set in the cue sheet of Phase 1. `keyroom.test` is taken in the state `S07` shows (`kit/07-QUALITY-BAR.md`, Judged views).
- Verification test (the early tests): Phase 2, one short clip on stand-ins of walking, looking and picking something up. Phase 3, the same in the look sample: the human-motion test clip. Brandon judges it at Review stop 1, and it is repeated until he says it feels human. The full film is not recorded before that. Only his words release it; the manager may not (`kit/08-BUILD-ORDER.md`, The three review stops). How many rounds it takes is UNKNOWN.
- Checks that need no eyes, at every tick: the head turns before the body, speeds and turn rates change smoothly, the hands and the head keep clear of each other and of the world. R9 Alive judges the rest (`kit/07-QUALITY-BAR.md`, The critics). Nobody in the build can watch a clip at speed as a person does, so "feels human" stays UNKNOWN until Brandon has said so.
- Named fallback: shorter shots cut on action, each showing one clean movement.

On the headset later: nothing to bring down. In a headset a person is the walker. The performer stays as `autopilot` and as the driver of tests.

### Words in the world

Brandon, Dec 1, 2026, 6:26 PM MT: "would be cool if we got like messages at the beginning, telling you to pick up your stuff from the camp, for example like your crowbar in your light and then if you drop them on the ground, you have like an onscreen thing that says to pick them up I'll be good for user experience"

What follows beyond his words is the planner's call (Dec 1, 2026). The full rules are `kit/02-SUBJECT.md`, The pick-up messages, and `messages`.

- Planned: a message floats in the world near its thing, turned to the walker, sized to read at `messages.readDistanceM`. It is never fixed to the screen. STATED (Plan Inputs): words fixed to the screen are uncomfortable to read in a headset.
- When they show: at the start, one beside each thing the walker must carry (the torch, the pry bar and the sun disc in the open crate), with the words in `messages.items`; at the shut way forward (the sun disc will not turn in the door seal) if the walker comes without one (its `leftBehind` words if it was never picked up, its `dropped` words if it was picked up and let go); and above a dropped thing after `messages.dropSeconds`, or once at reading distance if the walker is further off than `messages.dropFarM`. The brush is on the walker's belt from the start, so it has no start message; dropped, it gets its words like any tool (the manager's call, Dec 2, 2026; `messages.neededLater`). A walker who comes to the door seal without the brush sees its `dropped` words the same way.
- A thing that cannot be reached comes back at its `returnsTo` after `messages.returnSeconds`, with no message, and it gets no dropped words while it is out of reach (`messages.items`, `messages.neededLater`): the torch in the walker's hand, lit if it was lit; the pry bar in the loop on the belt; the brush on the belt; the sun disc and the key in the satchel on the left hip; and the mask in the walker's hand. The mask comes back to the hand and not to the ground because it is carried only in the escape, where a walker who stops to pick a thing up is caught (the manager's call, Dec 2, 2026). A thing that comes back to a hand takes the hand that held it, or the other if that one is full. If both are full, the hand that held it gives way: what it holds goes to its own `returnsTo`, or is let fall if it has none, and the thing takes that hand. If that hand holds the torch or the mask, the other hand gives way instead, in the same way, and the thing takes the other hand. Neither the torch nor the mask is ever let fall by this rule. The thing stays in the hand, with no grip asked of the walker, until that hand next closes and opens. In the escape a thing that has gone under the rising sand counts as out of reach whatever the depth. Words already showing for a thing that cannot be reached go at once. The known places are in `messages.unreachable`, and the rule is in `kit/02-SUBJECT.md`, The pick-up messages.
- The look (`messages.look`, "floating words, warm white, soft shadow, no panel"): plain serif letters in warm white with a soft dark shadow, and nothing else. No panel, box, tag, card, underline, arrow, glow or icon. It is the manager's pick from the design study (Dec 1, 2026), and it is one look for both projects. It was shown to Brandon in a Desert Tomb Expedition study picture, and he answered on Dec 1, 2026, 11:51 PM MT: "These look great!" His eye can still change it. A line never lies across another thing the walker must take: where two things are close, the line moves to the free side of its own thing. The study picture: `references/drafts/design-studies/Desert Tomb Expedition - DS Message 2D Floating Lettering - 2720x1530.png`. The lettering is sharp at the film tier and readable at the rough tier. English only.
- A message makes no sound. With floating words nothing in the world makes one.
- Other words (the map, the painted walls) are surfaces of the world and belong to their places. The page outside the world is plain HTML (The interface, below).
- Verification test (the early test, Phase 2): on the blockout, at a desktop and in the emulator with the Quest 3 profile, a scripted run: pick up, drop near, drop far, drop out of reach, arrive without a tool. Every message appears where and when `messages` says, faces the walker, stays inside the view and never hides the thing it names. The same run is the reading test that sets the letter size: each line is read at `messages.readDistanceM`, against the brightest and the darkest place a message shows. The `messages` diagnostic view shows where each floats. R8 Interface reads them (`kit/07-QUALITY-BAR.md`, The critics).
- Named fallback, if floating letters cannot be read against a bright place: the same letters with a stronger shadow. Never a card.

On the headset later: yes, as it is: a few words in the world are cheap to draw. Whether it is comfortable and readable on a real Quest is UNKNOWN; `messages.readDistanceM` is a starting number.

### Determinism and simulation caching

- Everything that moves is either a function of the tick, or stepped at `clock.tickHz` from the seed and the inputs. A capture is a seed and a list of inputs. It is run once without drawing and written down as a take (`kit/05-ARCHITECTURE.md`, Determinism): what every drawn thing needs at every tick, every sound event, and every disturbance of fire, dust, sand and loose things. Frames are then drawn from the take, alone and in any order, on any machine. Takes live under `out/work/` and are never committed.
- Mechanisms are functions of the tick wherever they can be: a swinging blade's angle is known at any tick without stepping, and the ceiling's height is known from the tick the key was taken until the gears are jammed, so a recorded frame and a live moment agree.
- Walking, the set-back and the state of the adventure are plain tested code under `src/walk/`, with no picture. `npm run walk` plays a list of inputs through the whole route with no drawing and reports where it ended and how long the play ran. The performer's whole play is checked against `walk.minPlayMinutes` in Phase 2 and again in Phase 6.
- Fast thin things (darts, sparks, the blades, the sting in a strike) are drawn as short streaks across the shutter at the film tier, so a low sample count does not break them into dots.
- The portfolio loop (`npm run loop`): the loop is between `film.loop.minSeconds` and `film.loop.maxSeconds` long, and every moving layer in it runs on a closed path whose period divides the loop length exactly, so the frame after the last matches the first.

## Sound and music

- See `kit/shared/HOUSE-RULES.md`, Music and sound (rule 17: the budget is `elevenlabs.cap`, in Brandon's words; until it holds a number there is no call, not even a test) and `kit/12-SOUND.md`, whole. There is no voice and no narrator.
- No music is generated. The music is Brandon's own file, treated as cleared (rule 16). There is none yet. When it arrives it is kept under `music.sourceDir` (`audio/music/source`). The cut is made on a marked grid until his file arrives; then `npm run audiomap` maps it with the `beat-sync` skill and writes the map to `out/work/audiomap/`, `npm run keep` copies the map to `cut/MAP.json`, and the cut is re-timed in whole bars. `npm run audiomap` must still work by itself. The final render waits for his file.
- Live: every sound comes from a thing in the world and from where that thing is, mixed by `mix`. For a video: `npm run mix` makes a deterministic offline mix from the event log of the capture and `cut/CUTLIST.json`, by the same numbers.
- Plan every paid call and its cost in `audio/LEDGER.csv` before it is made (`kit/12-SOUND.md`, 5. Spending). Record every kept file under `audio/records/` (`kit/06-ASSETS.md`, Music and sounds).
- Listening limit: nobody in the build can hear a mix (`kit/shared/PERPLEXITY-FACTS.md`). Verify length, clipping, loudness and spectral balance by measurement, and label how it feels `UNKNOWN` until Brandon has heard it. What he hears, and when: `kit/12-SOUND.md`, 9. What Brandon hears. The first mix he hears is the whole-film preview at Review stop 3.

## The prompt opening

Only the With Prompt cut has it.

- In Phase 0, locate the workspace skill that renders the product prompt screen and build screen (`synthetic-query-typing` or the current workspace equivalent) and log its name.
- The exact prompt text is Brandon's. It is asked at the rough cut in Phase 1 (`film.promptText`) and is never written for him (`kit/01-BRIEF.md`, Rules for the opening). The prompt text holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it. When he gives the text in the build chat, the builder writes it word for word into `film.promptText` and logs it (the manager's call, Dec 2, 2026; `kit/08-BUILD-ORDER.md`, Phase 1).
- Drive all typing and build steps from the film clock, never wall timers, so frame-by-frame rendering is exact.
- Named fallback if no skill is found after `work.tries` checks: build a plain dark prompt and build-step page matching the product look and note it in `BUILD COMPLETE`.

## The live picture

- The same world, materials and code as the captured frames. `rough` is the tier that must run live, at a desktop and through WebXR, with the smaller set of assets (`tiers.rough.what`; `kit/06-ASSETS.md`, Sizes and formats).
- Performance budgets: `budgets`. `budgets.rough` is what the rough tier aims at. Its numbers are STATED starting numbers for a Quest 3 browser, not measured; they are recorded, not gated (`kit/07-QUALITY-BAR.md`, Measures). Cloud workspaces have no graphics card (`kit/shared/PERPLEXITY-FACTS.md`), so a real frame rate cannot be measured here. `?mode=probe` and `npm run probe` give a frame-rate readout that ends in copyable text, for Brandon's own machines.
- Progressive loading: `kit/02-SUBJECT.md`, Performance and audio in the app. Each area loads as the walker nears it. Never stall a frame while something loads.
- Deployment: the repo builds to a static `dist/` (`npm run build`). See `kit/shared/HOUSE-RULES.md`, Repos (deploy check). Hosting: `kit/05-ARCHITECTURE.md`, Hosting and the live address.

## The interface

- Stack: the world has no interface outside the world. The page (`kit/02-SUBJECT.md`, The page) is plain HTML and CSS over the canvas.
- Inside the world there is no health bar, no score and no floating menu. The only words that are not part of a surface are the pick-up messages (Words in the world, above).
- Everything that animates in the world runs on the world's clock, never browser timers, with fonts loaded before a capture.
- Never draw the page's pixels in a film frame. A pick-up message is part of the world; the film shows the first one once, in moment 1, and no other.
- Named fallback: plain unstyled accessible controls in the same layout with the same labels.

## On the headset later

Brandon, Dec 1, 2026, 3:09 PM MT: "the goal is to build the film and the other deliverables for the portfolio first and then once that has been approved, we will go ahead and start with the secondary version that will launch on quest headsets live in the browse"

- A real headset is not in this plan. The version that runs smoothly on Quest headsets is a later stage with its own plan, added under `kit/addenda/` after this one is finished and approved.
- Nothing in this kit is a number from a headset. The emulator is never reported as a headset. Each "On the headset later:" line above is a reading of what would have to change, not a measurement.
- What this build does for that stage: it keeps the `rough` tier entering and running through WebXR in the emulator; it records its triangles, draw calls and texture memory beside `budgets.rough`; it gives the probe (The live picture, above); and it writes `QUEST.md` with every measured number and, for each method in this file, what would have to change.
- What carries over in kind: the stack, the fixed clock, the world data, the mechanisms, the grips and tool code, the creature rigs, the baked light groups, the pick-up messages, the sounds.
- What must come down: the weight of the places and hero things, the carried light's shadows, gold reflections captured every frame and lit dust, the creatures' surfaces, and the particles of the escape.
- What is UNKNOWN until someone measures a real Quest: frame rate, memory, load time, comfort, tracked hands, and whether splats can be drawn there at all if that addition is ever switched on.
- STATED by others, for the hand-over only: Spark's makers give "Quest 3: 1 million splats or less" (https://sparkjs.dev/docs/performance/); Meta gives a frame 13.7 milliseconds at 72 frames a second (cited in `planning/research/Desert and Swamp - World-Making Research.md`).
- If Brandon opens the live address in his own headset and says what he saw, that goes into `QUEST.md` in his words with the date, as STATED by him.

## Where image generation and other tools help

- Image generation: material sheets, height and normal maps, the wall paintings, the star ceiling and the map, and a working picture for each view no picture shows (`kit/02-SUBJECT.md`, Views no picture shows) before that view is built. Working pictures go in `references/working/`. They guide the build; they are never critic targets and are never shown to Brandon as approved. Always pass `LOOK` and the unit's own pictures as references. Limit: `work.takesPerAsset` takes per asset. Every kept file gets a row in `ASSETS.md`.
- Never draw a grid, cells, rulers or lines on a picture or a render, and never open one that has them (`AGENTS.md`, Blocked turns). Measure from `world/layout.json` and from the scene by code.
- Study references: real photos or footage of rock-cut tombs, gold by firelight, burning oil, blowing sand and scorpions, and of people walking, looking and handling tools, in `references/cache/` (never committed, never shipped), limit `work.studySources`.
- Video models: motion study only, never for a shipped frame.
- Headless Blender: everything modelled, by script, so every model can be rebuilt from the repo.
- Picture-to-model and picture-to-world tools. This is the one rule changed on purpose from the VR Poker kit, in this one place. That kit says such tools are for small props only, never the room. This kit says: scenery made from the pictures as splats, and hero things from a paid picture-to-model service, are each allowed only when the manager switches them on by addendum after Brandon's own sign-up and spend (`method.scenery`, `method.heroMeshes`). The rule on a service's terms is in Scenery from the pictures, above, and on its licence in Hero things, above. Never for the walker's hands. A splat file is the one thing that ships without a script that can rebuild it for free; the addendum that switches it on records the paid call that made each file.
- Why the change (the manager's call, Dec 1, 2026): script-built scenery scored 6 for one small room of flat panels, and code-shaped organic surfaces scored 4 to 6. These places are large and organic. So the door is left open, behind Brandon's own spend, and shut at $0.
- Free picture-to-model demos are not used. MEASURED in planning: the route with no account allowed one run and gave a bare shape at 3 of 10. STATED there: the licence of the model that ran bars showing its outputs in the European Union, the United Kingdom and South Korea, which does not suit a public page.
- Small props (a jar, a coin, a crate) are made by script like everything else. A tool that fails `work.tries` times is dropped for that part.
- Tuning cap per part per round: `work.tuningLooksPerPartPerRound` low-tier looks.
- Attach generated working pictures as files in delivered status messages (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4).
