# Builder's first read: Swamp Temple Expedition

Started: 4:30 AM MT
Finished: 4:41 AM MT

Reader: a fresh reader in the builder's seat. Nothing was built, changed, committed, installed or generated. The five open slots, the word draft and the hold were taken as filled and are not reported.

Paths below are as the kit writes them (`AGENTS.md`, `kit/...`, `config/showcase.json`, `world/...`). Today each sits under `planning/kit-draft/`.

Labels: MEASURED means I checked it in a file or by a read-only command. STATED means a kit file says so. UNKNOWN means I could not tell.

## Counts by mark

- STOPS A BUILD: 1
- MISLEADS: 7
- NOTE: 12

## What I read and what I did not reach

- Read in full: `README.md`, `AGENTS.md`, `kit/00-README.md`, `kit/03-METHOD.md`, `kit/04-LOOK.md`, `kit/05-ARCHITECTURE.md`, `kit/06-ASSETS.md`, `kit/10-KICKOFF.md`, `kit/shared/HOUSE-RULES.md`, `kit/shared/quality-bar.md`, `kit/shared/status.md`. The first eight were read before my working memory was compacted part-way through this read; for them I worked from my notes and from fresh look-ups of the lines I quote. Every quoted line below was read again from the file when it was quoted.
- Read most of: `kit/08-BUILD-ORDER.md` (all of Phases 0 to 3 and The three review stops; Phases 4 to 7 skimmed), `kit/07-QUALITY-BAR.md` (the standard, measures, machine checks in part, judged views, packs, the critics as far as R1, Until the sets exist; R3 to R9 and the rounds were not read line by line).
- Read in part: `kit/02-SUBJECT.md` (the opening, The route for areas 1 to 4, Light, Air and Materials for areas 1 to 2a, The app, The units, Views no picture shows, Points the pictures do not settle, Pieces, Framing checks). Mechanisms, Creatures, What the walker can do, How danger works and The pick-up messages were looked up, not read through.
- Skimmed: `kit/shared/PERPLEXITY-FACTS.md`, `kit/PROGRESS.md` (Status, the headings, the planning record in part).
- Not reached: `kit/01-BRIEF.md` beyond its headings and a few lines, `kit/09-QA-GAUNTLET.md` beyond its headings, `kit/12-SOUND.md` beyond its headings, `kit/shared/openers.md`, `kit/shared/closing-blocks.md`, `kit/CLOCK.json`, `kit/addenda/README.md`. None of them is needed for the first unit, but a finding in them would be missing here.
- The four JSON files were used as data: layout learned, then looked up with jq and rg.

## 1. First day

Every step below is before any piece of the world is made. Steps 1 to 3 are "Before Phase 0"; 4 to 23 are Phase 0; 24 and 25 are where the first morning ends.

1. Check that the approved picture and its manifest are there and unchanged, and the 25 pending pictures against their hashes. `AGENTS.md`, Stop conditions, item 1. Tool: sha256 (no tool named; any will do).
2. Fetch and merge the build branch; read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/`, `kit/shared/`. `kit/08-BUILD-ORDER.md`, Before Phase 0, in every task, step 1. Tool: git (named in `AGENTS.md`; no version).
3. Read the whole kit in the order of `kit/00-README.md`, Reading order, then again `kit/05-ARCHITECTURE.md`, `kit/03-METHOD.md` What has been measured before, and `kit/07-QUALITY-BAR.md` The critics. `kit/08-BUILD-ORDER.md`, Phase 0, Read first.
4. Log the start check with its five values. `kit/08-BUILD-ORDER.md`, Phase 0, Before step 1.
5. Check the opener, record it word for word, set the wake-up. Phase 0 step 1; `kit/shared/openers.md`; `AGENTS.md`, Waits. Tool: the workspace's own repeating wake-up (named by what it does, not by name).
6. Copy the six shared files from studio-workflow into `kit/shared/` and record its commit. Phase 0 step 2. Service: GitHub, private repo, `repo.sharedRulesUrl`; fallback is the copy already in the repo.
7. Write `in progress` on the Build line and push. Phase 0 step 3.
8. Confirm `ffmpeg` and `ffprobe`. Phase 0 step 4. Tools named, no version; Phase 0 step 6 pins whatever is found.
9. Build `npm run clock`, `npm run look`, `npm run caps`. Phase 0 step 4; `AGENTS.md`, Memory says clock comes first. Tools: Node and npm (no version named), TypeScript and Vite (`kit/05-ARCHITECTURE.md`, Stack; no version named).
10. Deliver the opening status with `LOOK` and a short test video made from it. Phase 0 step 5; `kit/shared/status.md`.
11. Record the workspace and pin every version: `@iwsdk/core` 1.1.0, `three` as `npm:super-three@0.185.0` (both named with versions in `kit/05-ARCHITECTURE.md`, Stack), playwright-core on the workspace's Chromium (named, no version), vitest (named, no version), Blender run with no window (named in `kit/03-METHOD.md`, The places; no version anywhere), ffmpeg. Phase 0 step 6.
12. List the workspace's skills and record them: `film-sound`, `custom-credentials`, `beat-sync`, `synthetic-query-typing`, `film-finish`, `reference-derby`. `AGENTS.md`, The workspace.
13. Test that a sandbox agent can clone, return a video and push; find the largest image a reviewer sees unscaled; read the ElevenLabs credits left at no cost. Phase 0 step 7. Service: ElevenLabs, through the saved credential (`kit/12-SOUND.md`, 4. Making a sound).
14. Scaffold the config loader, seeded random, sampler, frame interface and `capture` mode, with the heavy test scene. Phase 0 step 8; `kit/05-ARCHITECTURE.md`, Stack and Modes.
15. Build the remaining Phase 0 helper commands and `npm run budget`; run the cross-machine test (PSNR at or above `work.sharePsnrDb`, which is 50) and the take hash. Phase 0 steps 8 and 13.
16. Run the quality scale test of rule 37. It cannot run: there is no `anchors/` folder. Follow `kit/07-QUALITY-BAR.md`, Until the sets exist. Phase 0 step 9.
17. Deploy; create `README.md` with the live address. Phase 0 step 10; `kit/05-ARCHITECTURE.md`, Hosting. Service: Vercel (named there; I did not check for a version or plan).
18. Check every picture hash in `keys` and `keysPending`. Phase 0 step 11.
19. Build and run `npm run world`. Phase 0 step 12.
20. Record which render extensions the one render path uses. Phase 0 step 13.
21. Record seconds a frame at each tier and size, and the load time; write the first estimates. Phase 0 step 14.
22. Start `kit/FAULTS.md`, `kit/REQUESTS.md` and `parts/PARTS.json`. Phase 0 step 15.
23. Write `ASSETS.md`, Terms of the tools: one row for each tool that makes a picture, a sound or a model. `kit/06-ASSETS.md`, Terms of the tools. The picture tool is not named anywhere in the kit (see Stops, item 2).
24. Deliver the Phase 0 status and run `npm run gate -- --phase 0`. Phase 0 step 16 and Done when.
25. Start Phase 1: the walk as a state table under `src/walk/`, proven by program, then the cut list and the rough cut. `kit/08-BUILD-ORDER.md`, Phase 1, steps 1 to 4.

Notes on the order:

- NOTE. Step 9 builds npm commands before step 14 makes the scaffold, while `AGENTS.md`, The workspace says "Install npm packages only from the repo root after `package.json` exists." A builder makes `package.json` at step 9. No harm. STATED.
- NOTE. The first unit is three phases away. Phase 1 (paper) and Phase 2 (the whole walk on grey stand-ins) come before it, though Phase 2 says the quality team "starts on the recipes of the look sample (Phase 3) as soon as the engine draws a room" (`kit/08-BUILD-ORDER.md`, line 89). STATED.

## 2. Stops

Places where I could not go on from the files without asking. The kit has a general rule against stopping (`kit/00-README.md`, line 53: take the better reading, log it, tell the manager, do not wait), so none of these halts the work. Item 1 is marked as a stop because the plain reading builds the wrong thing for the one review Brandon releases himself.

1. STOPS A BUILD. How finished the temple front, its tree, the flight, the causeway and the carved heads must be in the two stills of Review stop 1.
   What I needed: both stills look straight down the axis at the temple (`world/layout.json`, area 2, "Boardwalk, last run to the break": "On the temple axis, so picture 02 looks straight at the door"). Those things belong to the units `causeway` and `gate`, which are Phase 4 (MEASURED: `units.causeway`, `units.gate` in the config; `kit/02-SUBJECT.md`, The units).
   Where I looked: `kit/08-BUILD-ORDER.md` Phase 3 (lines 115 to 137) and The three review stops; `kit/07-QUALITY-BAR.md`, Machine checks (line 40), Judged views, Until the sets exist; `kit/03-METHOD.md`, The parts register (lines 67 to 73), The places, Hero things; `kit/02-SUBJECT.md`, The units and Framing checks; `AGENTS.md`, What matters most and line 170.
   What I found: the rule for stop 1 bars a stand-in only "in the look-sample unit" (`kit/08-BUILD-ORDER.md`, lines 133 and 136). The parts check is "For a unit: no part in state `stand-in` in `parts/PARTS.json`, no flagged pixel in the `standins` view" (`kit/07-QUALITY-BAR.md`, line 40). `AGENTS.md`, line 236 says "A place is never a stand-in in anything Brandon is asked to judge." The only far thing the kit names for early building is one head (`kit/03-METHOD.md`, line 149), and Phase 3's own list does not name even that (see Guesses, item 1). Nothing says who builds the temple front, the second head type, the flight, the kerbs and the tree over the roof for Phase 3, to what finish, or under whose unit in `parts/PARTS.json`. Read by the Phase 3 text alone, the stills go to Brandon with a grey temple in the middle of the frame. Read by `AGENTS.md`, the look sample quietly grows to hold the far face of two more units, with the hero method still untested. STATED for each line; the gap itself is MEASURED by search (no line found).

2. MISLEADS. Which tool makes the generated pictures, and whether using it counts as spending.
   What I needed: the kit asks for generated material sheets, height and normal maps and working pictures (`kit/03-METHOD.md`, lines 111, 147 and 338; `kit/06-ASSETS.md`, Generated and working pictures). Surfaces must be "generated and photographed data ... Never a shape or a pattern written in code" (`kit/03-METHOD.md`, line 111), so the first unit cannot be finished without one.
   Where I looked: `kit/03-METHOD.md`, Where image generation and other tools help; `kit/06-ASSETS.md`, Generated and working pictures, Terms of the tools, Where to look; `AGENTS.md`, The workspace; `kit/01-BRIEF.md`, Not in this project.
   What I found: no tool, model or version is named (MEASURED by search). `kit/06-ASSETS.md` has Phase 0 write a row "for each tool that makes a picture" and "Prefer a tool whose terms clearly allow these uses", which leaves the pick to the builder. Against that, `kit/01-BRIEF.md`, line 201 rules out "Any paid call the kit does not name", and `AGENTS.md`, line 40 says "You never sign up for a service and never spend." Whether the workspace's own picture generator is a paid call is not said. The plain intent is that it is used (the `reference-derby` skill is named for working pictures in `AGENTS.md`, line 185), so I would use it, log it and tell the manager. A stricter builder could refuse and fall back to Poly Haven and ambientCG alone.

3. NOTE. Blender has no version and may not be there. It carries every model and every baked light (`kit/03-METHOD.md`, The places, Light). The kit covers its absence: `AGENTS.md`, Stop conditions, item 4 makes it a Phase 0 blocker if it "cannot be installed and has no substitute". MEASURED on the machine I read on: `ffmpeg`, `ffprobe` and `node` are present, `blender` is not. Whether the build's workspace has it is UNKNOWN.

4. NOTE. `config/look.json`, the quality team's one file of look numbers. `look.file` names it and `kit/05-ARCHITECTURE.md`, line 55 says what it holds, but no step says who creates it or what its keys are. It is not in the draft (MEASURED). I would create it in Phase 3 with the keys `look.note` lists. Plainly the builder's.

## 3. Guesses

Places where two readings are open and the choice changes what is built or shown.

1. MISLEADS. Which hero thing is tested in Phase 3.
   `kit/08-BUILD-ORDER.md`, line 121: "One hero thing (Hero things): the alligator, sculpted by script from its sheet `T-F`, with its surface."
   `kit/03-METHOD.md`, line 149: "Verification test (the early test, Phase 3): one hero thing in the look-sample unit: one causeway head (`T-G`), as it stands far off in `boardwalk.test`, small and in the top third of the frame, and in a close still at the film tier beside its sheet."
   `kit/03-METHOD.md`, line 145 also says of Hero things: "The creatures have their own section." And `kit/08-BUILD-ORDER.md`, line 117 says each Phase 3 test "is the early test that `kit/03-METHOD.md`, Part-by-part methods, names for its part".
   What changes: whether a causeway head and its close still are made before stop 1. The Phase 3 gate asks for "every method test above" (line 136), which by 08 leaves the head out. `kit/00-README.md`, Which file wins gives "How a part is made" to 03 and "What happens in which phase" to 08, so the table does not settle it. I would do both and log it.

2. MISLEADS. Whether a stand-in may be in a picture shown to Brandon if it is named.
   `AGENTS.md`, line 170: "A pending picture is named as pending, a stand-in is named as a stand-in, and a working picture is never shown as a target."
   `AGENTS.md`, line 236: "A place is never a stand-in in anything Brandon is asked to judge."
   What changes: this is the way out a builder would take for Stops, item 1: show the far temple grey and say so in the words. Line 236 and `kit/08-BUILD-ORDER.md`, line 133 read against it; line 170 reads for it.

3. MISLEADS. The tick of the two stills, where the walker and the lantern stand at that tick, and whether the alligator is in the frame.
   `kit/04-LOOK.md`, line 64: "A still that sits beside a picture is made as the picture was made: the walker's hands and tools out of frame, the walker's own light in it".
   `kit/07-QUALITY-BAR.md`, line 129: "`boardwalk.look` is taken at the same tick as `boardwalk.test`, so the two stills show one state from two cameras".
   `kit/07-QUALITY-BAR.md`, line 128: "A still is taken in the state its picture shows, which is the state after the walker has acted there".
   What is open: the two cameras stand 3.4 m apart on the deck (MEASURED: z 42.6 and z 46.0 in `world/layout.json`) and neither is at the walker's eye (both 1.25 m over the deck; the eye is 1.65 m). No line says which tick, or where the walker stands at it. The lantern's pool "gone within a few steps" (`kit/04-LOOK.md`, line 34) falls on different planks, or in front of one camera's lens, depending on that. The same tick also fixes the alligator: `S02` shows it far off, the walker's stop at the broken end is when it glides past (`world/layout.json`, area 2 path, 8 s stop), and the kit says the boardwalk "holds what `S02` shows" (`kit/00-README.md`, line 50). For `alligator.test` and `hands.test` the kit says outright that the builder places the view and records the tick (`kit/08-BUILD-ORDER.md`, line 127). For the two stills Brandon judges first it does not.

4. MISLEADS. What the performer picks up in the human-motion clip of stop 1.
   `kit/08-BUILD-ORDER.md`, line 135: "the human-motion test clip made inside the look sample: walking, looking and picking something up."
   `kit/03-METHOD.md`, line 260: "Phase 2, one short clip on stand-ins of walking, looking and picking something up. Phase 3, the same in the look sample".
   What is open: in Phase 2 the clip is at the landing, where the machete and the lantern are picked up (`kit/08-BUILD-ORDER.md`, line 100). On the boardwalk the route gives nothing to pick up: the walker cuts the curtain and walks to the break (`kit/02-SUBJECT.md`, The route, area 2), and the layout lists no loose thing there (MEASURED: 13 solids, none loose but the plank standing on end). Readings: a stone the builder places (stones are "not pictured" and listed in area 7 only, `kit/02-SUBJECT.md`, line 150; Phase 3's water test does throw one, line 123); the lantern lifted off the belt hook; or the clip made at the landing after all. This is the clip Brandon judges for the human feel, and it is repeated until he says yes.

5. NOTE. When `parts/PARTS.json` begins.
   `kit/08-BUILD-ORDER.md`, line 59: "Start ... `parts/PARTS.json` with every unit in `units`."
   `kit/03-METHOD.md`, line 69: "Phase 2 creates it with every part as `stand-in`."
   Harmless: Phase 0 makes the file with the units, Phase 2 fills in the parts.

6. NOTE. The carried-light early test.
   `config/showcase.json`, `method.unknowns`: "earlyTest": "Phase 3, the look-sample unit in its dark state".
   `kit/03-METHOD.md`, line 162: "the look-sample unit has no dark inside, so the test has two parts".
   The prose is clear and I would follow it. The config line is the older wording.

## 4. Missing

Checked in the repo clone and the config. What the build itself creates is left out.

- NOTE. `references/approved/` and `references/approved/MANIFEST.sha256` are not in the repo (MEASURED). `keys.LOOK.file` points there. The draft `README.md`, What makes it final, has the manager make them when the hold is lifted. If that step were skipped, the first check of every task would stop the build with "BLOCKED: the reference images are not approved." The picture itself is at `references/drafts/round-2/` and its hash matches `keys.LOOK.sha256` (MEASURED).
- Checked and found in place (not a finding). MEASURED: all 25 `keysPending` files exist and match their hashes; `world/inventory.json` and `world/layout.json` match `world.inventory.sha256` and `world.layout.sha256`; the eight planning write-ups `kit/03-METHOD.md` names each have a `RESULTS.md`; `@iwsdk/core` 1.1.0, `super-three` 0.185.0 and `@sparkjsdev/spark` 2.4.0 exist on npm; studio-workflow can be read with the workspace's sign-in, its head is `f3d58b2` as `kit/PROGRESS.md` records, it has `HOUSE-RULES.md`, `PERPLEXITY-FACTS.md` and four files under `shared/`, and it has no `anchors/` folder, as the kit says.
- NOTE. Things to know where to find. The alligator's line through the water is stored under area 1 in `world/layout.json` (solid "Alligator (wake)", field `line`), not under area 2 or 2a. The one outdoor sun shaft point is also under area 1 (`fires`, at [12, 9, 40]); areas 2, 2a, 3 and 4 have empty `fires` lists (MEASURED). `kit/04-LOOK.md`, line 102 says the `fires` key "holds the sun shafts", so a builder who looks up area 2 finds none. The sun's direction is in the top-level `sun` key.
- NOTE. The heavy test scene of Phase 0 step 8 is to hold pieces "up to the count the boardwalk is expected to hold". No count is given in the kit, the config or the layout (MEASURED by search). The builder estimates it. Plainly the builder's.

## 5. The first unit

The look sample, `boardwalk`, from nothing to "shown at Review stop 1". It starts after Phase 2 has the engine, the grey boardwalk at layout size, the grey alligator on its line and the performer.

Things to make, in the order I would make them:

1. The large forms: the three deck runs, the snapped posts, the plank standing on end, the fallen branch, the vine curtain, four giant trunks, the water and its bed.
   How: headless Blender scripts under `pipeline/`, from `world/layout.json` and the pictures (`kit/03-METHOD.md`, line 110). The layout gives every one as a plain box or cylinder with a size and a place (MEASURED).
   Left to me: the real shapes. The trunks are cylinders 2.4 to 2.8 m across and 18.2 m high in the layout; their buttressed bases, the canopy and every crown come from the pictures alone (`world/layout.json`, `could_not_determine`: "The top of every tree: out of frame"; "The middle of the boardwalk and the vine curtain: not pictured"). Plainly meant: `kit/03-METHOD.md` says the pictures of the unit are the source, and `kit/05-ARCHITECTURE.md` leaves inner workings to the builder.
   Test: `npm run measure`, sizes and places against the layout; "A size that differs from the layout is a fault" (`kit/07-QUALITY-BAR.md`, line 72).

2. Three working pictures first, for the views no picture shows in area 2: the vine curtain before and after the cut, the middle of the boardwalk, the broken end close up (`kit/02-SUBJECT.md`, Views no picture shows, rows 1 to 3).
   How: `kit/06-ASSETS.md`, Generated and working pictures; at most `work.takesPerAsset` (4) takes; `LOOK` and `S02` passed as references; the `reference-derby` skill loaded first.
   Left to me: the tool (Stops, item 2).
   Test: none. A working picture "never waits for a pick" and is never a target.

3. Sculpted detail baked to height and normal maps: bark ridges, rot, chipped edges.
   How: by script, "at the size the pictures show it" (`kit/03-METHOD.md`, line 110).
   Left to me: the whole technique. Plainly meant.
   Test: `quality.measures.texelsPerPixelMin` (1) met in the `texels` view (`kit/03-METHOD.md`, line 116).

4. Surfaces for black swamp water, dock and boardwalk wood, swamp trunk bark, hanging moss, duckweed, bracket fungus (`kit/02-SUBJECT.md`, Materials).
   How: generated and photographed maps; Poly Haven and ambientCG first (`kit/06-ASSETS.md`, Where to look); each with a row and a recipe in `ASSETS.md`.
   Left to me: the tool again, and how to keep "never one map laid evenly over everything".
   Test: "A texture is checked beside the picture it serves before it is kept" (`kit/06-ASSETS.md`). By whose eye is not said; R3 and R4 judge later.

5. Scattered pieces placed by the seed (1936): vines, hanging moss, duckweed, fungus, roots, leaves.
   How: "a small set of made pieces placed by the seed: thick where they would gather, thin on the path, never in rows" (`kit/03-METHOD.md`, line 112).
   Left to me: how many, and the placing rule. Plainly meant.
   Test: the determinism check; `kit/04-LOOK.md`, line 31, "Nothing twice".

6. The far things seen from both cameras: far trunks as flat grey shapes, and the temple front, flight, causeway and heads.
   How: far trunks are "real geometry out to where fog hides them, and a painted dome beyond that" (`kit/03-METHOD.md`, line 114); area 2's `fog_end_m` is 45. For the temple and heads: not said for this phase (Stops, item 1).
   Test: for the temple's reflection, "lies under the temple front where `world/layout.json` has it" (`kit/03-METHOD.md`, line 176).

7. The fixed light, baked: the `sun` and `sky` groups, path-traced once in Blender, added together by the app (`kit/03-METHOD.md`, line 158).
   Left to me: the bake settings, map sizes and how the app adds them. Plainly meant.
   Test: the `light` view and the machine check "Light comes from a thing": every judged view drawn again with the light's parts off must be black.

8. The fog and the rays in the air.
   How: not given as a method. The `sun` group is baked "with its shafts" (`kit/03-METHOD.md`, line 158) and baked groups are "stored pictures added together" (line 165). `kit/04-LOOK.md`, line 27 asks for shafts that "are broken and patchy, they have soft edges, and the air inside them moves" and names as a give-away "a shaft that stays put while the fog drifts". The fog and dust amounts live in `config/look.json`.
   Left to me: everything about how fog and shafts are drawn in the air, live or stored, and how they move on the fixed clock. Not plainly meant: this is the first thing his words praise and the kit gives it no method section, no early test of its own and no fallback of its own. See Risk, item 1.
   Test: the patches measure, which has "No pass line"; R1 beside `LOOK`.

9. The water: mirrored reflections, rings from the walker and from a thrown stone, the V wake, the skin of duckweed, the look under the surface, one fish school on the crossing's blockout.
   How: `kit/03-METHOD.md`, Water (lines 167 to 177).
   Test: line 176: reflections of the trunks "land where the picture has them"; an 8-second clip in which "the ripples move without popping, banding or sliding with the view"; the `water` view.

10. The lantern as a live light, and one dark bay of the log run built ahead as a test piece.
    How: `kit/03-METHOD.md`, lines 159 and 162.
    Test: "the pool moves with the hand, the shading follows the normal maps, and no seam shows where live light meets baked light".

11. The alligator with its surface, gliding past the broken end; the spider with its surface on a plain floor lit like its hall.
    How: `kit/03-METHOD.md`, The creatures. The alligator "was not tested in planning: UNKNOWN" (line 198).
    Test: the foot and leg checks for the spider; R9 Alive for both.

12. The hands with the machete and the lantern, for `hands.test` and the human-motion clip.
    How: `kit/03-METHOD.md`, The hands and the tools. Their look is "plain bare hands in the look of the pictures' period" (`kit/07-QUALITY-BAR.md`, Judged views, the planner's call).
    Test: Brandon's eye at stop 1. No picture settles them.

13. The stills and clips: `boardwalk.look` beside `LOOK` and `boardwalk.test` beside `S02`, film tier, 2720x1530, same tick; `alligator.test` and `hands.test` beside their look targets; the 8-second clip ("The first vine curtain is cut and the walk goes on to the broken end"); the human-motion clip.
    How: `npm run still`, `npm run compare`, `npm run perform` (`kit/05-ARCHITECTURE.md`, Commands); names from `export`.
    Left to me: the tick and the walker's place (Guesses, item 3), where the 15 patches sit (not said; plainly the builder's), and what is picked up (Guesses, item 4).

14. The record: Look lock with recipes for black water, fog and rays, rotten wood, moss, trunks, roots and vines, worn stone, lantern light and creature skin; the faults in `kit/FAULTS.md`; the placed views and ticks under "Decisions made by the Builder"; the `REVIEW` block (`kit/08-BUILD-ORDER.md`, lines 131 and 136).
    Note: "worn stone" needs a stone thing built in this phase, which again points at a head or the temple front.

The test that says the unit is good enough to show:

- There is no scale. studio-workflow has no `anchors/` (MEASURED), so "no unit is given more than 6" (`kit/07-QUALITY-BAR.md`, line 186). The sample goes to stop 1 when it is `6, clear` (no stand-in, no open severe fault) or when a quarter of the quality hours are used (9 of 36), "but never while a stand-in is left in the look-sample unit" (`kit/08-BUILD-ORDER.md`, line 133).
- So the tests that count are: the parts check green; two fresh reviewers finding no severe fault at phone size; the sizes measure against the layout; the texels measure. The patches measure is logged with no pass line. Whether the unit looks like `LOOK` is, in the end, R1's words and Brandon's eye. That is plainly meant and plainly said.

## 6. Risk

The three things most likely to make the first unit look wrong beside its picture.

1. The rays and the fog. This is the look he picked ("I appreciate the sunrays poking through"), and the kit gives no method for light seen in the air.
   Lines that leave it open: `kit/03-METHOD.md`, line 158 (the `sun` group, baked, "with its shafts") beside `kit/04-LOOK.md`, line 27 ("the air inside them moves ... a shaft that stays put while the fog drifts"). `kit/03-METHOD.md`, Part-by-part methods has no part for air, fog or shafts, so there is no named fallback and no early test apart from the place's own. The canopy that breaks the sun into "a few shafts" is not in the layout (the tree tops are out of every frame), and area 2 has no shaft points (MEASURED). The only measure is the patches one, with no pass line (`kit/07-QUALITY-BAR.md`, line 71). The give-aways to avoid are well described; how to get there is the builder's. MISLEADS.

2. The far temple and heads, in both stills.
   Lines that leave it open: `kit/06-ASSETS.md`, line 81: `S02` "draws the temple front, the flight and the heads about 2.8 times larger than they stand from there"; line 89: `LOOK` is not a target for how far they stand or for "the causeway lying at the water with no flight". The layout marks the `S02` camera "Does not pass" (MEASURED: worst 619 px, 22.7 percent of the width). So the built still, made right, shows a much smaller temple than the picture beside it, with a flight of steps `LOOK` does not have. The kit treats this as settled, but I found no line that has the stop 1 words tell Brandon so: `AGENTS.md`, line 170 covers pending pictures and look targets only, and a search of `kit/10-KICKOFF.md` and `kit/shared/closing-blocks.md` for the words of the difference found nothing (MEASURED by search; I did not read `closing-blocks.md` through). Added to that, how finished those far things are at stop 1 is open (Stops, item 1). This is the STOPS A BUILD finding seen from Brandon's side.

3. Large organic surfaces made by script: trunks, bark, vines, moss.
   Lines that leave it open: the config's own first unknown is "Large organic places at a score of 7 or more". `kit/03-METHOD.md`, line 344: "script-built scenery scored 6 for one small room of flat panels, and code-shaped organic surfaces scored 4 to 6. These places are large and organic." The method answers with generated maps and sculpt by script, but names no picture tool (Stops, item 2) and gives the trunks as bare cylinders. The fallback is "Narrower views: more fog, dark and depth of field", which the two fixed cameras do not allow much of. STATED.

Also worth knowing, on the first walk and the first clips:

- NOTE. The first walk (Phase 2, `npm run walk`) rests on the toolkit's movement over colliders made from layout boxes. Planning measured that with the toolkit's movement on and no floor mesh "the walker fell 2,691 m in two minutes" (`kit/03-METHOD.md`, line 43). The kit says so; a floor mesh under every path point is the first thing to make.
- NOTE. The thing most likely to keep stop 1 open is not the picture but the human-motion clip: "feels human" stays UNKNOWN until Brandon says so (`kit/03-METHOD.md`, line 261), and nobody in the build can watch a clip at speed. The kit says this plainly and plans for rounds.
- NOTE. Cost of the stop 1 files is UNKNOWN until Phase 0 step 14. From the kit's carried numbers (4 to 7 seconds a frame at 1920x1080 for the last headset room, times `tiers.film.samples`, 16), a film-tier 8-second clip is 240 frames at roughly half a minute to a minute each at 1280x720, and each 2720x1530 still is some minutes. My arithmetic from STATED numbers, not a measurement.

## 7. Load

- About 115,000 words of prose before step 1 of Phase 0, if "Read first: the whole kit" is taken as written: `README.md` 742, `AGENTS.md` 7,431, the thirteen kit files and `kit/PROGRESS.md` 99,352, `kit/shared/` 6,876, `kit/addenda/README.md` 551 (MEASURED with a word count). The four JSON files add about 72,000 words that are looked up, not read.
- MISLEADS. That is more than a builder can hold while working. `kit/shared/PERPLEXITY-FACTS.md` itself says a repo file "has to be read again" after a compaction. In this read I was compacted once before finishing the kit, and worked from notes after that. The two-reading places in Guesses are exactly what a builder working from memory of 115,000 words walks into.
- The one file that cannot be held in mind: `kit/02-SUBJECT.md`, 22,972 words, most of it wide tables whose cells carry several rulings each (one cell for area 2 holds the outline's reading, the inventory's reading and a settled point). What I would do: never read it through for a unit. For the boardwalk, pull the area 2 row from each table (The route, Light by area, Air and surface effects, Mechanisms, Creatures), plus The units, Views no picture shows rows 1 to 3 and Framing checks, into a one-page unit sheet at the start of Phase 3, logged, and work from that.
- `kit/07-QUALITY-BAR.md` (11,081 words) and `kit/03-METHOD.md` (11,601) are long but each is read by section. `kit/08-BUILD-ORDER.md` works well a phase at a time; its "Read first" lines are the best guide in the kit.
- Files that must be open at once to build the first unit: `kit/08-BUILD-ORDER.md` Phase 3; `kit/03-METHOD.md` (The places, Hero things, Light, Water, The creatures, The performer, the fallback chain); `kit/04-LOOK.md`; `kit/07-QUALITY-BAR.md` (Measures, Judged views, Until the sets exist); `kit/06-ASSETS.md` (Settled differences, Generated and working pictures); the area 2 rows of `kit/02-SUBJECT.md`; the config (`views`, `units`, `tiers`, `formats`, `look`, `quality`, `settled`); `world/layout.json` areas 1 to 4 and the `sun` key; `kit/PROGRESS.md`; and six pictures: `LOOK`, `S02`, `T-F`, `T-G`, `T-A`, `T-B`. Ten files and six pictures.
- What helped (not a finding): `kit/00-README.md`, Which file wins, and its line 53 (take the better reading, log it, do not wait). With that rule a builder is never truly stuck, which is why only one finding here is marked as a stop.
