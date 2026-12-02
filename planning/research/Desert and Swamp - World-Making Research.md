# Desert and Swamp - World-Making Research

Written December 1, 2026, 8:58 PM MT, by the Desert/Swamp VR manager, for Brandon. One doubt about the draft price was added to step 4 of "How one area would be made with the mix" at 9:06 PM MT. Added December 2, 2026, 12:41 AM MT: the section "Tested after this was written", the section "The baseline route: the Metal Cabin way", and the lines marked "(Dec 2)". Nothing else was changed, so the text below still reads as it did on the evening of December 1.

This is research with a tool recommendation. It is not the master plan. The master plan stays on hold until your open questions are answered.

Labels used throughout: MEASURED means it was tested and the files exist. STATED means a source says so, and the source is linked. UNKNOWN means nobody has shown it yet.

## Short answer

- The surfaces of these worlds should come from generated data, not from shapes and shaders written in code. On The Carcass, where every surface was shaped in code, fresh judges put the final 3840x2160 frames at 4 to 6 out of 10 against a floor of 7, and the film stayed below the bar. STATED in [The Carcass log](https://github.com/BrandonChurch93/The-Carcass-Perplexity/blob/main/kit/PROGRESS.md).
- Recommended direction: a mix. Fixed scenery as Gaussian splats made from the accepted pictures with World Labs Atlas. Real 3D meshes for everything that moves, is held, or is seen close. Code for fire, light, dust, water, traps and motion.
- This direction is not proven yet. Atlas opened to everyone on November 12, 2026, and no outside group has tested its quality ([The Batch](https://charonhub.deeplearning.ai/amds-world-model-arrives/), [AI Tools Review](https://aitoolsreview.co.uk/insights/world-labs-atlas)). Whether a room made this way scores 7 or more against your pictures is UNKNOWN until we run one. The first test should cost nothing, because sign-up comes with free credit.
- The film version is safe on machine time. MEASURED tonight: a 2,000,000-splat room draws correctly, frame by frame, at 3840x2160 on a machine with no graphics card, in 26.6 seconds a frame.
- The first open risk is the Quest version. No measured frame rate exists anywhere for splats in the Quest 3 browser. I am having a three-minute check page built for your headset.
- The second open risk is the carried light. Splats have their light baked in. MEASURED tonight on a sample room: a torch that brightens the splats by distance gives a warm pool that follows the walker, but it throws no shadows and cannot remove light that is already baked in. So each room has to be made in the light it should end in, with real light and shadow kept for the meshes.
- I need four things from you. They are listed under "Decisions for you". Cost to start: $0.

## What the worlds have to do

From your words:

- A world you can walk around in with WebXR, that feels like exploring.
- Two versions: an ultra-quality version the showcase film is made from, then a playable version in the Quest browser.
- A film of three minutes or less, with cuts, that looks human-played.
- The accepted pictures are the quality measure. Aim 9, floor 7.
- "So visually appealing that a user is just shocked that it's possible that this was made with AI."

From the Desert World Inventory (delivered by the Desert lead at 8:23 PM MT, in the Desert repo under planning/):

- 10 areas: 2 outside, 7 rooms, and the escape, which runs back through 5 of them and out onto the sand at night. About 100 metres of walking in.
- Rooms run from 4 x 4 x 3 metres (the key room) to 32 x 8.8 x 6.5 metres (the gallery of kings). All sizes are estimates read off the pictures.
- The walker lights the fires. Rooms go from dark to lit. This matters a great deal for the route (see "Where it will be weak").
- 15 mechanisms (door and sun disc, darts, oil channels, mirrors and a sun shaft, bridge, swinging blades, spiked ceiling, sarcophagus lid, the collapse).
- One 3-metre scorpion that walks and fights, small scorpions, scarabs.
- 37 views the pictures do not show yet (backs of rooms, joins between areas, rooms before the fires are lit).

From the Swamp World Inventory (delivered by the Swamp lead at 8:33 PM MT, in the Swamp repo under planning/):

- 11 areas: 5 outside on open water (landing, boardwalk, crossing, causeway, gate), 5 rooms inside the temple, and the escape back out to the boat at dusk. The lead's lengths add up to about 100 to 120 metres of walking in.
- Rooms run from 2.5 x 2.8 x 2.2 metres (the side room) to 15 x 5 x 6.5 metres (the hall of roots). The heart is about 10 metres across and open to the sky. All sizes are estimates read off the pictures.
- Water nearly everywhere: open black water outside, a waist-deep crossing, a flooded room, the walker's head going under, then a flood and a wave.
- Giant trees, hanging moss, and vines, roots and webs that the machete cuts. Light shafts through holes in the roofs.
- 15 mechanisms (the disc and round door, spiked logs on ropes, rings in the flooded room, the idol and the flood, the collapse).
- An alligator of 3.5 to 4 metres, a spider 3 to 4 metres across, and small life (fish, fireflies, frogs, bats, a snake).
- 31 views the pictures do not show yet.
- The swamp is the harder of the two for this route. Open water, foliage, thin parts and far distance are exactly what Atlas names as weak.

## What past builds teach

- Worlds shaped by code (every landscape, rock, plant and creature written as functions and shaders) stayed below your floor however long they were worked on. The log has "every one stands at 4 to 6 of 10 against a floor of 7" for the 35 judged frames at full size, single frames at 6.5 to 7 after the last mends, and the film below the bar. STATED in [The Carcass log](https://github.com/BrandonChurch93/The-Carcass-Perplexity/blob/main/kit/PROGRESS.md).
- What the judges saw there, in the builder's words: "smooth walls like clay", "backgrounds that look flat and grounds that lack detail". A walk-through at eye height would show that more, not less.
- Code is good at other things: motion, cameras, light, particles, timing, sound. Those builds scored well there.
- Your frame-by-frame recorder exists and works, so the film version does not have to run in real time.
- Your Windows PC with the RTX 5080 drew 3840x2160 at about 1.1 seconds a frame on The Carcass. STATED in the same log.

## The routes compared

| Route | What it is | Strong at | Weak at | Verdict |
|---|---|---|---|---|
| 1. Shaped in code | Every surface written as code | Motion, light, effects | Surfaces stayed below 7 on The Carcass | Rejected for surfaces. Kept for motion, light and effects. |
| 2. Mesh kit | Every piece made as a 3D mesh by an image-to-3D model, materials generated, rooms assembled and lit in three.js | Real light and shadow, so a torch works. Sharp. Things can move. Light enough for Quest. | The assembled room rarely matches a picture. Assembly and lighting in code is where earlier builds fell short. A swamp needs thousands of plants. | Needed for the hero objects in any case. As a whole-world route: the fallback. |
| 3. Picture to splat room | The accepted picture goes in, World Labs Atlas returns a walkable photoreal room | The look comes from the accepted picture itself. About $6 a room. Minutes, not days. | Light is baked in. Soft up close. Nothing moves. Weak on sky, foliage, thin parts, large plain walls and windows. Never measured on Quest. | Best fit for "the pictures are the measure". Cannot carry a whole adventure alone. |
| 4. The mix | Route 3 for scenery, route 2 for hero objects, code for effects | Each part does what it is good at | The joins: a mesh lit to match the room around it, shadows on splats, the carried light | Recommended. To be proven by tests before the master plan. |
| 5. AI video as the film | Film clips generated straight from the pictures | Looks good quickly | It is not a recording of a real walkable world, and the Quest version could never match it | Rejected as the film. Possibly useful for small loops (a flame, a water sheen). |
| 6. Free tools on your RTX 5080 PC | Open models run on your own card | No fees. Could make sharper splats and free meshes. | Needs your PC on and driven by Claude Code. Unproven for whole rooms. Licence flags on the open mesh tools. | Backup and booster, not the first step. |

Sources for the weaknesses of splats:

- Light is baked into the colours, splats do not collide, and splats are mostly static. STATED by [PlayCanvas](https://developer.playcanvas.com/user-manual/gaussian-splatting/what-is-gaussian-splatting/).
- Weak content named by World Labs itself: large open spaces go fuzzy with distance, sky shows streaks and blobs, leaves and small branches blur together, large plain walls bulge, thin parts lose segments, windows reconstruct poorly. STATED in the [Atlas best-practice guide](https://docs.atlas.worldlabs.ai/splat-best-practices.md).
- Views that disagree with each other come out as ghosted or doubled objects. STATED in the same guide.
- A hands-on test of the earlier World Labs tool in a headset found a small sharp core and worse quality with distance. MEASURED by [design4real](https://design4real.de/en/world-labs-marble-practical-test/) and [UploadVR](https://www.uploadvr.com/marble-turns-an-image-into-a-webxr-volumetric-scene-in-minutes/), without numbers.

Shipped examples of the mix: [Render Zero](https://developers.tripo3d.ai/en/showcase/render-zero) (two environments from concept art, a 1.9-million-point splat with a collider mesh for walking, three.js, Spark and WebXR) and ICARE (seven splat worlds streamed with Spark, listed at [xrguide.app](https://xrguide.app/webxr)). Neither publishes frame rates. STATED.

## How one area would be made with the mix

1. Boxes. The room is laid out to scale as simple boxes, with a camera that matches each accepted picture. This gives size, collision, the walk path and the film camera path. Every route needs it, so both leads are doing it now (the Desert lead started at 8:32 PM MT).
2. Views. Atlas paints the room from many camera positions, each 1280x720. Two ways, both to be tested. Picture first: the accepted picture goes in and Atlas works out the rest of the room ([Atlas generate](https://docs.atlas.worldlabs.ai/atlas-generate.md)). Boxes first: our boxes fix the layout and the accepted picture fixes the look ([Atlas Chisel](https://docs.atlas.worldlabs.ai/depth-guided-generation.md)). Atlas says of the second way: "Depth guides generation; it does not guarantee exact geometric reproduction." STATED in the [Atlas Chisel tutorial](https://docs.atlas.worldlabs.ai/atlas-chisel-tutorial.md), where the model turned a low solid wall into a fence.
3. Check. All views go on one sheet and are checked by eye for disagreement before a splat is paid for.
4. Splat. A draft takes about 30 seconds and costs $0.50. A refined one takes 15 to 30 minutes and costs $5. Failed runs are free. STATED in the [Atlas splat guide](https://docs.atlas.worldlabs.ai/posed-images-to-splats.md). One doubt, raised by the Swamp lead's helper and checked by me at 9:06 PM MT: the guide turns the draft on with `refine: false`, but the request format in the [Atlas API reference](https://docs.atlas.worldlabs.ai/api-reference/posed-images2-splats.md) lists no `refine` field and refuses fields it does not list, while its own text mentions drafts. Whether a draft request is accepted is UNKNOWN until the first call. If it is refused, every look at a room costs $5. The test costs in this document already assume one $5 splat per room.
5. Mesh copy. Atlas can also export the room as a mesh with textures up to 8192 pixels and collider boxes ([mesh export](https://docs.atlas.worldlabs.ai/api-reference/splats2-mesh.md)). Use: collision, catching shadows, and possibly the Quest version.
6. Heroes. Every object that moves, is held or is seen close is made as a mesh from its design picture: the scorpion, the kings nearest the path, the mask, the idol, the torch, blades, doors, lids.
7. Join. Each mesh takes its fill light from a picture of the splat room rendered at the spot where it stands. Fires and the torch are real lights on the meshes. Shadows on the splat floor come from the mesh copy or from the new [spark-shadow](https://radiancefields.com/spark-shadow-adds-real-time-gaussian-splat-shadows-to-spark) add-on (version 0.1.0, approximate, STATED).
8. Score. A frame from the accepted picture's camera is put beside the picture and scored. 7 is the floor.

## Where it will be weak, and the fallback for each

- Away from the picture's camera. Atlas says: "From a single image, a camera can turn about half the field of view, or move about a third of the typical depth, and still show mostly what the image showed. Beyond that, Atlas invents what the view shows." STATED in the [Atlas scene guide](https://docs.atlas.worldlabs.ai/build-a-scene.md). So the accepted picture fixes one view, and the rest of the room is Atlas's invention in that style. Whether the invented parts hold 7 is the heart of RT1. Fallbacks: check every invented view before paying for a splat, repaint a weak view with the picture model and feed it back, or go boxes first so the invention has to follow our layout.
- Close-ups. Atlas views are 1280x720 at most. STATED. My arithmetic: a view taken 1 metre from a wall holds about 1.6 millimetres per pixel, and a 3840-wide film frame at 1 metre shows 0.5 millimetres per pixel. So a splat wall looks soft when the film camera comes closer than about three times the distance of the nearest source view. Fallbacks: extra close views where the camera goes close (up to 512 views per room, about one cent each), keep the film camera 1.5 metres or more from splat walls, and use meshes for anything the walker inspects.
- The carried light. A torch cannot light a splat the way it lights a mesh. MEASURED tonight on a sample room, stills only: brightening the splats by their distance from the torch gives a warm pool that moves with the walker and adds no cost I could measure. But nothing casts a shadow, the light passes through walls, and light baked into the room stays (a daylit window kept glowing at night). My reading: it shows where the light is, and it does not pass as real torch light. The new shadow add-on made the room shadow itself and let a mesh statue shadow the floor. Its first version also left black wedges that match no object, and the frame took 4.6 times as long. Fallbacks, in this order: make each room in the light it should end in (fire-lit, no daylight) so the baked light is already right and the torch only adds a near glow. Keep real light and real shadows on the meshes (hands, torch, hero objects) and on the mesh copy of the floor. Use the shadow add-on in the film only if its faults clear on our own rooms. How any of this reads in motion is UNKNOWN.
- The swamp lantern. The accepted indoor swamp pictures show the lantern's orange glow on the walls. If that glow goes into the room it stays stuck to one wall when the walker moves. It has to be taken out of the picture before the picture becomes a room, then added back as the moving near glow. Logged for the plan stage.
- Lighting the fires (Desert). The accepted pictures show each room lit. The idea to test: the splat holds the lit room, starts darkened, and the baked light is revealed outward from each fire as the walker lights it. The end state is then the accepted picture itself. UNKNOWN until tested on our own room.
- Outdoors (the swamp, the dig camp, the canyon). Sky, foliage and thin parts are the content Atlas names as weak. Fallbacks: the sky as a painted dome, water as a real surface, plants near the path as meshes that sway, splats for trunks, ground and ruins. This is the hardest case and gets its own test.
- Water. It has to be a real surface with a shader. Whether a three.js water reflection shows splats correctly is UNKNOWN. No test was found.
- The collapse and other breaking scenery. Falling pieces as meshes with dust and camera shake are safe. Cutting a splat room into pieces that fall is UNKNOWN.
- Repeated things (16 kings, rows of pillars). These are the likeliest to come out doubled. The boxes-first way exists for this.
- Joins between areas. Each area would be its own set, joined at dark thresholds and at film cuts. A 2,000,000-splat room is about 30 MB (MEASURED on the sample), so the splat files live outside git.
- Scale. Atlas states no units or scene size. Boxes first fixes scale by construction. Picture first needs a measured fit afterwards.

## Film version and Quest version

Film version:

- It is recorded frame by frame, so a frame may take seconds. Splat counts, picture size and effects can all be set high.
- MEASURED tonight on my machine (4 processor cores, no graphics card, headless Chromium with software drawing, Spark 2.4.0, three.js 0.187.0), sample room from World Labs:

| Splats | Picture size | Median seconds a frame | Worst |
|---|---|---|---|
| 500,000 | 1920x1080 | 6.25 | 6.63 |
| 500,000 | 3840x2160 | 10.00 | 11.08 |
| 2,000,000 | 1920x1080 | 20.83 | 21.78 |
| 2,000,000 | 3840x2160 | 26.60 | 28.48 |

- The picture is correct and repeatable: the same frame from two fresh browsers is identical in every pixel, and a mesh box is hidden correctly behind splat objects. MEASURED.
- Arithmetic: a three-minute film at 30 frames a second is 5,400 frames, about 40 machine-hours at 2,000,000 splats in 3840x2160. At 60 frames a second it is 10,800 frames, about 80 machine-hours. Spread over 14 helper machines that is about 3 or 6 hours.
- On your RTX 5080 it should be far faster. UNKNOWN: nobody has published Spark at 3840x2160 on that class of card. Nearest: an RTX 5070 Ti kept a steady 16.7 milliseconds a frame, the limit of a 60 Hz screen, at 1280x720 with 2,000,000 splats (Spark 2.4.0, three.js 0.187.0). MEASURED by [Digital Garden](https://digitalgarden.si/blog/threejs-gaussian-splat-renderer-comparison/).
- Not tested yet: rooms of 3 to 5 million splats, and repeatability at 3840x2160 along a moving path.

Quest version:

- Spark's guide gives Quest 3 a budget of "1 million splats or less, not too many splats concentrated in a small area". STATED in the [Spark performance guide](https://sparkjs.dev/docs/performance/). A Spark maintainer wrote that Quest 3 can "only barely do 500K-1M splats" at full resolution and suggested half resolution. STATED in [Spark issue 400](https://github.com/sparkjsdev/spark/issues/400).
- No frame rate measured inside the Quest 3 browser was found anywhere, for any web splat drawing tool. UNKNOWN.
- A known problem: on Quest 3, a Spark scene with edge smoothing switched on and a shadow redrawn every frame hangs within two seconds. Drawing the shadow once instead of every frame avoids it, at the price of no moving shadows. STATED in the same issue, which is still open.
- Frame budget on Quest: 13.7 milliseconds at 72 frames a second, 11.1 at 90. STATED by [Meta](https://developers.meta.com/vr/documentation/web/webxr-perf-workflow/).
- Likely shape of the Quest version: fewer splats per room, or the mesh copy of each room in place of splats (a mesh with baked textures is cheap for the headset to draw), simpler fire, few live shadows. Which of the two looks better in the headset is UNKNOWN. Your eyes decide that.
- The check page for your headset is being finished tonight. It runs six stages of 12 seconds by itself: a room of 500,000 splats, the 2,000,000-splat room held to 1,000,000, the same room in full, the room with lit meshes in it, the same with the headset's edge blurring at its strongest, and an outdoor street. Then you can walk around, switch the splat count, and judge sharp or soft at a wall. It ends with one short result code to read back to me.
- It must be published to a pplx.app address to run in the headset. A preview sits inside a frame, and WebXR does not start inside a frame. Publishing needs your approval. The page stores nothing and sends nothing. It loads World Labs' and Spark's public sample rooms, not our pictures.

## What I tested tonight

1. Drawing splats for the film on a machine with no graphics card. Done. Numbers above. Full write-up: planning/research/spikes/splat-software-render/RESULTS.md in both repos.
2. A carried light on a splat room. Done, stills only, on the World Labs sample kitchen (2,000,000 splats, 1920x1080). A torch that scales each splat's colour by distance: reads as between a torch and a colour grade, better when carried than when fixed, and under 3 percent of a frame. A mesh statue beside the splats under the same torch: lit from the correct side, but it looks pasted in, because it has a dark side and the splats do not, and it has no shadow on the floor. The shadow add-on (spark-shadow 0.1.0): installs free, gives real shadows, leaves black faults, 191 seconds a frame against 42 without it on this machine, and needs three.js below 0.187. Full write-up: planning/research/spikes/torch-on-splats/RESULTS.md.
3. Hero meshes from our own pictures with free tools. Blocked, so most of this question stays UNKNOWN. The free route without an account (public Hugging Face demos) allowed one 60-second run all evening. MEASURED. That run made one untextured king statue of 538,720 triangles with Tencent's Hunyuan3D 2.1, a model already ruled out by its licence. The outline and proportions are right. The face has no eyes, the crown plumes are fused and the hands are lumps. As bare shape I put it at 3 of 10 from 1 to 2 metres. Textures, the scorpion, the idol and every better model were not reached. Clean single-object pictures of the king, the scorpion and the idol are made and ready, so the paid test (RT4) can start within minutes of a fal.ai balance. Full write-up: planning/research/spikes/hero-mesh-test/RESULTS.md.
4. The Quest 3 check page. In progress. The page is written and is being run against an emulated headset on my machine. An emulator proves the page works. It says nothing about speed in the real headset. It reaches you as a separate short message with the address form once it has passed my checks.

## Tested after this was written

Five more tests ran on my machine between 9:45 PM and 11:17 PM MT on December 1. All of them used the vendor's sample room (a kitchen), not a room made from our pictures. All scores are the tester's own reading of still frames; 7 is the pass mark. Nothing was seen on a headset, and nothing was judged playing at speed.

1. Water on a splat room. Works. MEASURED: code-drawn water sits on and in a splat room with no mesh copy of the room. The reflection, the see-through tint, the waterline, a boat in the water and the view under the surface all draw in one page. Scores: waist-deep water from above 7, the view under the surface 7, sun glitter 7; shallow water 6, depth tint 6, the waterline 6; a mesh boat in the water 5; the light net on the walls 4, the waterline zoomed far in 4. Two fallbacks for far water: a stored reflection of the place 4, no reflection 3. Cost: 1.7 to 2 times a plain frame, because the splats are drawn three times. Full write-up: planning/research/spikes/water-on-splats/RESULTS.md.
2. Rooms that break. Cutting pieces out of a splat room does not work: the room is a shell one layer thick, so a piece that falls shows no thickness and leaves a black hole (3 to 4). What works is leaving the room whole and adding things in front of it: splat dust 6, pouring sand 5, mesh blocks with painted contact shadows 5, a tremor 5, hairline cracks 5. The best result of the test: change the whole room to its broken state behind a rolling front of dust. 6 as a whole, with two of its frames at 7. So the two escapes are planned as rooms that are swapped for a second, broken room under dust, with falling blocks and sand in front. A single hero piece that must be seen to fall (a lintel, a ceiling slab) is a mesh from the start. Full write-up: planning/research/spikes/breaking-splat-rooms/RESULTS.md.
3. Creatures moved by code alone (no hand-made animation, no motion capture). Partly. MEASURED: the feet never slide, the legs never over-reach, the stepping order is the real one, the feet find low blocks, and the animal catches itself after a shove. The acting does not pass: scorpion 5.6 of 10, spider 5.3, and no single action reaches 7. It reads as a puppet: left and right mirror each other, held poses are too still, nothing lags or overshoots. The tester lists nine changes, all code, in order of expected gain; that they are enough is UNKNOWN. Four clips exist (two views of each animal, 1280x720, grey stand-in bodies). Full write-up: planning/research/spikes/creature-motion/RESULTS.md.
4. The splat drawer inside your usual WebXR kit. Works, with named limits. MEASURED: Spark 2.4.0 draws a splat room correctly inside an app built on Meta's Immersive Web SDK 1.1.0 with its own three.js build, which is the pair Metal Cabin ran on and VR Poker pins. Flat screen and the headset emulator, one eye and both, with the kit's movement, grabbing and physics running. Where only splats are in view the picture differs from plain three.js by at most 4 levels out of 255. Not tested and UNKNOWN: the drawing path a real Quest switches on (multiview), the cost of the kit's forced edge smoothing on a Quest, and walking or grabbing inside a splat room. Full write-up: planning/research/spikes/spark-on-iwsdk/RESULTS.md.
5. Your earlier WebXR builds, read for what carries over (Metal Cabin, Dusk Range, VR Poker). The findings are the next section. Full write-up: planning/research/prior_webxr_builds.md.

## The baseline route: the Metal Cabin way

This answers the question of why all this is needed when a WebXR application has already been built.

- What we already have, proven end to end in the cloud: a room modelled by Blender scripts, its light path-traced once and baked, an app on Meta's Immersive Web SDK, grabbing by controller and by pinch, and a film recorded frame by frame from the emulated headset view. Metal Cabin did all of that in under ten hours with eleven agents. MEASURED in that project.
- What it gave: six props that can be picked up, a floor and walls that stop the walker, 27 of 30 headset-emulator tests passing, all in 83.8 MB. MEASURED in that project.
- What it did not give: the look. The builder's own score was 6 out of 10 against the reference photos, below your floor of 7, for one small room of flat metal panels ("bright and even, and every surface is too clean", STATED in that project's report). These two projects need 13 to 15 large places of carved stone, roots, sand, water and gold.
- What it did not give: anything on a real headset. "The app was never opened on a Quest" (STATED in that project's report). Frame rate, memory, load time and comfort are UNKNOWN there too.
- So everything from that route carries over and is not being redone: the app kit, grabbing, collision, the team shape, the frame-by-frame film, the emulator tests. The one thing being tested anew is where the surfaces come from, because that is the part that scored 6.
- The Metal Cabin way is the baseline. If a room made from our pictures does not reach 7 at its best settings, the rooms are built the Metal Cabin way (modelled, light baked), with generated meshes for the hero objects, and I will say plainly what look that route has reached before.
- Test 4 above shows the two routes can live in one app: splat rooms draw correctly inside the same kit.

## Tests proposed

Small throwaway tests in a spikes/ folder. None of them is the build.

| Test | What it proves | Needs | Cost | Who runs it |
|---|---|---|---|---|
| RT1 Picture first | Gallery of Kings from the accepted picture. Does the room hold 7 or more from the picture's camera, and 2 metres off it? | Atlas key | About $6 | Desert lead |
| RT2 Boxes first | Burial chamber from our boxes with the accepted look. Does the layout land where the boxes are? | Atlas key | About $6 | Desert lead |
| RT3 Outdoor hard case | One open swamp view. Expect failures in sky, foliage and water, then test the fallbacks. | Atlas key | $6 to $12 | Swamp lead |
| RT4 Hero meshes | Idol, king statue and scorpion across the best paid generators, lit by a torch at 1 to 2 metres | fal.ai balance | About $15 | Manager |
| RT5 Carried light and shadows | The torch, the fires and mesh shadows on our own splat room | RT1 result | $0 | Manager |
| RT6 Quest 3 check | Frames per second and sharpness in your headset | Three minutes of your time | $0 | You and the manager |
| RT7 Film frame cost | Seconds a frame for the film | Done tonight | $0 | Manager |
| RT8 Mesh room | The same room as a mesh, beside the splat room, for the Quest version | RT1 result | About $1 | Manager |
| RT9 Creature motion | The scorpion walking: a paid rig or leg stepping written in code | RT4 result | Under $2 | Desert lead |

(Dec 2) The code half of RT9 has been run on grey stand-in bodies: see "Tested after this was written", item 3. The half that needs a real mesh still waits for RT4.

RT1 decides whether the route lives. If RT1 fails at its best settings, the fallback is the mesh kit (route 2) with baked light, and I will say so plainly.

## Tools and terms

| Job | Tool | Terms | Cost | State |
|---|---|---|---|---|
| Engine | three.js 0.187 | MIT | Free | MEASURED working |
| Drawing splats | Spark 2.4.0 | MIT | Free | MEASURED working for film frames |
| Making rooms | World Labs Atlas | You own what paid use makes. What free credit makes belongs to World Labs and is for personal use only. | About $6 a room test | UNKNOWN quality. RT1. |
| Hero meshes, paid | Hi3D v3.0, Meshy 7.1, Tripo H3.1 through fal.ai | To be checked model by model before use | $0.30 to $2.10 a mesh | RT4 |
| Hero meshes, free | TRELLIS.2 (open, MIT) on your RTX 5080 | Licence flag, see note below | Free | Not reached tonight. Test tool only until the flag clears. |
| Materials | fal PATINA | Tagged for commercial use | $0.06 to $0.61 a set | Later |
| Creature rig | Tripo rig service, or leg stepping in code | To be checked | $0.25 a rig | RT9 |
| Film render | Your recorder on helper machines or your PC | Yours | Free | MEASURED |
| Quest | three.js with WebXR. Meta's IWSDK 1.1.0 as an option. | MIT | Free | UNKNOWN frame rate. RT6. |

Notes on terms:

- Atlas. Paid use through the developer key: "Customer owns Outputs generated through Eligible Paid Access" and may use them for any purpose including commercial. Free, trial or promotional use: World Labs keeps the rights and grants personal, non-commercial use only. The rights are fixed at the moment of generation and do not change if you upgrade later. STATED in the [Atlas terms](https://docs.atlas.worldlabs.ai/terms-of-service.md), sections 2.3 and 9.30, last updated November 10, 2026. The terms do not name the sign-up credit, so I read it the safe way: anything made on the free credit is a test only and never ships. Final rooms are made again on bought credit.
- What we upload on free credit (our accepted pictures) stays ours, but World Labs keeps a lasting licence to use it, training included, with no way to switch that off. STATED in the same terms, section 2.6. The pictures are already public in the project repos, so I judge this acceptable for tests. If you would rather not, say so and the tests start on bought credit instead.
- On paid use, Atlas may also use what you put in and get out to train its models, and you can switch that off in the account settings. Provenance data in the outputs may not be removed. Outputs may be public by default on some account levels. STATED in the same terms, sections 2.6, 2.7 and 2.9.
- Atlas replaced World Labs Marble, which stops on January 8, 2027 and takes no new accounts. STATED in the [Marble notice](https://docs.worldlabs.ai/discontinuation).
- Human-vote ranking of image-to-3D models on December 1, 2026: Hi3D v3.0 1378, Meshy v7.1 1298, Tripo H3.1 1249, and the best open model, TRELLIS.2, 999. MEASURED by [benchmark.ai](https://www.benchmark.ai/image-to-3d).
- Prices checked on fal.ai tonight: Hi3D v3.0 $2.10 a mesh at its standard quality and $9.10 at its top quality ([fal](https://fal.ai/models/hitem3d/hi3d/v3.0/image-to-3d/llms.txt)), Tripo H3.1 $0.30 with standard textures and $0.40 with HD textures, plus $0.20 for detailed geometry ([fal](https://fal.ai/models/tripo3d/h3.1/image-to-3d/llms.txt)), Meshy 7.1 $1.20 textured ([fal](https://fal.ai/models/fal-ai/meshy/v7.1/image-to-3d)). STATED.
- TRELLIS.2 itself is MIT, but its code uses two NVIDIA parts (nvdiffrast and nvdiffrec) that have their own licence. STATED in the [TRELLIS.2 readme](https://github.com/microsoft/TRELLIS.2). That licence allows use "for research or evaluation purposes only and not for any direct or indirect monetary gain". STATED in the [nvdiffrast licence](https://github.com/NVlabs/nvdiffrast/blob/main/LICENSE.txt). The question whether meshes made with it may be used commercially is still open with no official ruling. The model's author wrote that the two parts are "used only for visualization" and can be left out, and other users describe replacements. STATED in [TRELLIS.2 issue 22](https://github.com/microsoft/TRELLIS.2/issues/22). Until that is settled I treat the free local route as a test tool, not a source of shipped meshes.
- The TRELLIS.2 readme asks for a graphics card with at least 24 GB. A community build ran it on an RTX 5080 with 16 GB in 53 to 145 seconds a mesh, at 97,000 to 692,000 triangles. MEASURED by [Local3D](https://github.com/arashsajjadi/Local3D/blob/main/docs/QUALITY.md).
- Not recommended: Tencent's open world and mesh models. Their licence does not apply in the European Union, the United Kingdom or South Korea and bars showing outputs there, which does not suit a public showcase. STATED in the [licence](https://github.com/Tencent-Hunyuan/HY-World-2.0/blob/main/License.txt).
- Named backup for making rooms if Atlas fails: SpAItial Echo. $1.60 a world, exports splats and a collision mesh, but commercial rights are listed only on the $99.99 a month plan. STATED in its [price page](https://docs.spaitial.ai/api/credits-billing.md). Untested.

## Cost

Atlas prices: 1,000 credits to the dollar, bought credits do not expire, and a monthly spend limit can be set per account or per project. STATED in [Atlas billing](https://docs.atlas.worldlabs.ai/billing.md). The official price list for generating views sits behind sign-in. Two outside sources agree on it: 4 cents for the first view of a request and 0.8 cents for each further view (5 cents and 1 cent with depth), 0.2 cents to pose a picture, and 50 cents for a mesh export. STATED by [The Batch](https://charonhub.deeplearning.ai/amds-world-model-arrives/) and an unofficial guide, [atlasworldmodel.com](https://atlasworldmodel.com/atlas-api). To be confirmed when you sign in.

- Sign-up credit: "Users receive $10 of free API credits and a separate $10 for the web apps to get started." STATED by [The Batch](https://charonhub.deeplearning.ai/amds-world-model-arrives/). The unofficial guide reports that it expires one year after sign-up. UNKNOWN until you sign up.
- The Atlas tests (RT1 to RT3): about $20 in all. The first $10 should be free.
- The fal.ai tests (RT4, RT8, RT9): about $20.
- Final rooms for both projects, if the route passes: my arithmetic gives roughly $250 to $500 on Atlas, depending on how many tries each room needs. Hero meshes: roughly $50 to $150 paid. Free on your PC only if the licence flag on the open tool clears.
- ElevenLabs is separate and still waits for your cap per project.

## Decisions for you

1. The working direction. You approve: the mix (route 4) as the direction for the tests above. It is not the master plan and commits nothing. Cost: $0. My recommendation: yes.
2. A World Labs Atlas account. You approve: creating a free account at [atlas.worldlabs.ai](https://atlas.worldlabs.ai), making one developer key at [atlas.worldlabs.ai/developers](https://atlas.worldlabs.ai/developers), setting a monthly spend limit of $25, and handing me the key through the secure form in this chat. Never paste a key into the chat. Cost: $0 now. About $10 more if all three room tests run to the end. My recommendation: yes. It is the only way to find out whether the route lives.
3. A fal.ai balance of $20 for the hero mesh tests. Cost: $20. My recommendation: yes, but it can wait until RT1 has an answer. The free route is shut: it allowed one run tonight and the result was a bare shape at 3 of 10.
4. The Quest 3 check. You approve: publishing the small test page to a pplx.app address, and about three minutes in your headset. The address form reaches you separately tonight, when the page has passed my checks. Submitting that form is what publishes it. Cost: $0. My recommendation: yes. It is the one missing number that nobody else has measured.

Still open from before: the idol form, the ElevenLabs cap per project, Sound Effects v3 yes or no, breath sounds, and anything missing from the sound lists.

## What is still unknown

- Whether an Atlas room made from our pictures reaches 7 against the picture, and how far from the picture's camera it holds.
- Whether Atlas keeps our layout when given boxes.
- How an outdoor swamp comes out.
- Frames per second in the Quest 3 browser at any splat count.
- How fast the film draws on your RTX 5080.
- Whether a moving light and moving shadows can be made convincing on a splat room.
- Whether water reflections show splats correctly. (Dec 2) Answered in stills on the sample room: yes, 7 at best. Still UNKNOWN in motion, on a headset, and on a room made from our pictures.
- Whether a splat room can be cut into pieces that fall. (Dec 2) Answered in stills on the sample room: not well (3 to 4). A swap to a broken room behind dust scored 6. Still UNKNOWN in motion.
- (Dec 2) Whether the splat drawer is correct on a real Quest in the drawing path the WebXR kit switches on there (multiview).
- (Dec 2) Whether creature acting written in code can reach 7. The first try stands at 5.3 to 5.6.
- The real Atlas prices for generating views, until you sign in.
- Whether the sample rooms used in tonight's tests may be reused. They are test-only and will not ship.

## Where the research is saved

Both project repos, under planning/research/:

- This document.
- worlds_and_webxr.md: generated worlds, splats, Quest browser, free local tools (about 190 sources).
- assets_and_rendering.md: image-to-3D models, creature rigs, materials, three.js effects, baking light, human-played camera motion.
- past_builds_evidence.md: what your earlier builds measured.
- prior_webxr_builds.md: Metal Cabin, Dusk Range and VR Poker, read for what carries over. (Dec 2)
- spikes/: the test code and results. Ten folders: splat-software-render, torch-on-splats, hero-mesh-test, quest-check-page, atlas-runner, water-on-splats, breaking-splat-rooms, creature-motion, spark-on-iwsdk and world-layout. (Dec 2)
- Pictures made from a vendor's sample room are not in the public repos. No licence is stated for the sample, so those pictures are kept on the manager's machine, and each test folder has a file NOT-IN-REPO.md that names every one and says what it showed. The numbers, the code and the results are in the repos. (Dec 2)
