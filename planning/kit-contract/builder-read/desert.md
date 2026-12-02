# Builder's first read: Desert Tomb Expedition

- Started: 4:30 AM MT
- Finished: 4:40 AM MT
- Read by: a fresh reader in the builder's seat. Nothing was built or changed.
- Paths below are written as the kit writes them (`AGENTS.md`, `kit/...`, `config/...`, `world/...`). Today each sits under `planning/kit-draft/`.
- Labels: MEASURED means I checked it in a file or on this machine. STATED means a file says so. UNKNOWN means neither.

Counts by mark: STOPS A BUILD 1, MISLEADS 3, NOTE 12.

What I read and what I did not:

- Read in full: `README.md`, `AGENTS.md`, `kit/00-README.md`, `kit/01-BRIEF.md`, `kit/04-LOOK.md`, `kit/05-ARCHITECTURE.md`, `kit/06-ASSETS.md`, `kit/08-BUILD-ORDER.md`, `kit/shared/HOUSE-RULES.md`, `kit/shared/quality-bar.md`.
- Read most of: `kit/03-METHOD.md` (all of Part-by-part methods and the tools section), `kit/07-QUALITY-BAR.md` (the checks, Measures, Judged views, The critics, The pass bar; not R2 to R9 one by one, not Rounds and their limits).
- Read in part: `kit/02-SUBJECT.md` (the opening, The route, Creatures, Light by area, Air and surface effects, Materials, The units, Views no picture shows, Points the pictures do not settle, Framing checks). Not reached in full: Mechanisms, What the walker can do, How danger works, The pick-up messages, The app.
- Headings only: `kit/09-QA-GAUNTLET.md`, `kit/10-KICKOFF.md`, `kit/12-SOUND.md`, most of `kit/PROGRESS.md`. `sound/cues.json` was not opened.
- Data files: layout learned and looked up with jq for area 7 (the gallery) and the config keys the first unit uses.
- No picture was opened. What a picture shows is taken from the kit's own words about it.

## 1. First day

Each step names the file and heading that tells the builder to do it.

1. Run the start check: the kit is not a draft, the five slots hold Brandon's words. `kit/08-BUILD-ORDER.md`, Before Phase 0, in every task; `AGENTS.md`, Stop conditions.
2. Check stop condition 1: `references/approved/MANIFEST.sha256` exists, the `keys` picture exists and its hash matches; check the `keysPending` files in the same pass. `AGENTS.md`, Stop conditions, 1; `kit/00-README.md`, Working protocol, 1. Tool: sha256 of each file. No tool is named; none is needed.
3. Fetch and merge the branch (`repo.branch`, main). Read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/`, `kit/shared/`. `kit/08-BUILD-ORDER.md`, Before Phase 0, step 1. Tool: git. No version named.
4. Read the whole kit in the order of `kit/00-README.md`, Reading order, then again `kit/05-ARCHITECTURE.md`, the measured section of `kit/03-METHOD.md`, and The critics in `kit/07-QUALITY-BAR.md`. `kit/08-BUILD-ORDER.md`, Phase 0, Read first.
5. Check the opener, switch to its mode, set the wake-up and write its state. Phase 0, step 1; `kit/shared/openers.md`; `AGENTS.md`, Waits.
6. Copy the six shared rule files from studio-workflow (`repo.sharedRulesUrl`) into `kit/shared/` and record the commit. If the fetch fails, keep the copy in the repo and say so. Phase 0, step 2.
7. Write `in progress` on the "Build:" line of `kit/PROGRESS.md` and push. Phase 0, step 3.
8. Confirm `ffmpeg` and `ffprobe`. Build `npm run clock`, `npm run look`, `npm run caps`. Phase 0, step 4. No version of ffmpeg is named. MEASURED on this machine: `/usr/bin/ffmpeg` and `/usr/bin/ffprobe` are there.
9. Deliver the opening status with `LOOK` and one short test video made from it with ffmpeg. Measure the largest file each hand-off way carries. Phase 0, step 5.
10. Record the workspace and pin every version. Phase 0, step 6; `kit/05-ARCHITECTURE.md`, Stack. Named there: TypeScript, Vite, `@iwsdk/core` 1.1.0 with `three` as `npm:super-three@0.185.0`, vitest, playwright-core on the workspace's pinned Chromium, ffmpeg and ffprobe, headless Blender, and Spark `@sparkjsdev/spark` 2.4.0 only if switched on. A version is named for the SDK, its three.js and Spark only. The rest are for the builder to pin (see NOTE N3).
11. Test whether a sandbox agent can clone, return a video and push; measure the largest image a reviewer sees unscaled. Phase 0, step 7.
12. Scaffold the config loader, seeded random, sampler, frame interface and `capture` mode, with the heavy test scene: a dark hall, sixteen reflecting gold figures, sixteen live fires lit one at a time, dust, painted walls. Phase 0, step 8.
13. Build "the remaining Phase 0 helper commands" and run `npm run budget`, the cross-machine PSNR test (at or above `work.sharePsnrDb`, 50) and the take-hash comparison. Phase 0, steps 8 and 13; `kit/05-ARCHITECTURE.md`, The helper commands (see NOTE N1).
14. Run the quality scale test. It cannot run as written, because there is no `anchors/` folder; follow `kit/07-QUALITY-BAR.md`, The critics, and say so in the first status. Phase 0, step 9.
15. Deploy, create the root `README.md` with the live address, record the address. Phase 0, step 10. Service: "the build chat's own app hosting" (`host.whileBuilding`).
16. Check every `keys` and `keysPending` file against its sha256 in the config. Phase 0, step 11.
17. Build and run `npm run world`: the two world files against their hashes in the config, every unit has its area, every view has its camera, and the plan is drawn from the data. Phase 0, step 12.
18. From `npm run budget`, record seconds a frame at each tier and size, and write the first estimate of a whole-film preview and a final render. Phase 0, step 14.
19. Start `kit/FAULTS.md`, `kit/REQUESTS.md` and `parts/PARTS.json`. Phase 0, step 15. Write the Terms of the tools rows in `ASSETS.md`: `kit/06-ASSETS.md`, line 119.
20. Deliver the Phase 0 status with the test-scene still and what was measured. Phase 0, step 16. Then run `npm run gate -- --phase 0`, mark the phase done, commit, push, deploy. `kit/08-BUILD-ORDER.md`, line 5.
21. Start Phase 1: the state table, the route written out step by step, the cut list, and the rough cut from the pictures with `npm run animatic`; ask for the prompt text. `kit/08-BUILD-ORDER.md`, Phase 1.

A builder who reads at a steady pace does not reach step 12 on the first day. Steps 4 and 10 to 13 are the long ones.

## 2. Stops

- STOPS A BUILD (S1). The tool that makes pictures is never named.
  - What I needed: which tool makes the generated surface maps, the wall paintings, the star ceiling and the working pictures, and whether using it counts as a paid call.
  - Where I looked: `kit/03-METHOD.md`, Where image generation and other tools help (line 330); `kit/06-ASSETS.md`, Generated and working pictures (lines 108 to 112) and line 151; `kit/01-BRIEF.md`, line 201; `AGENTS.md`, The workspace and Never; the config (searched for a tool, a model or a version).
  - What I found: `kit/03-METHOD.md` line 330 says "Image generation: material sheets, height and normal maps, the wall paintings, the star ceiling and the map, and a working picture for each view no picture shows". `kit/06-ASSETS.md` line 151 asks each recipe for "the tool and its version". No file names a tool, a model or a version (MEASURED by search). `kit/01-BRIEF.md` line 201 puts out of the project "Any paid call the kit does not name", and `AGENTS.md` says the builder never spends. Whether the workspace's own picture maker costs anything is UNKNOWN to me.
  - Why it stops the first unit: `kit/03-METHOD.md` line 110 says surfaces are "generated and photographed data" and "Never a shape or a pattern written in code". The gallery's star walls, star ceiling, painted pillar bands and the kings' inlay are painted designs. In my reading the two free collections the kit names for surfaces (Poly Haven, ambientCG; `kit/06-ASSETS.md`, Where to look) hold plain stone, sand and wood, not these; I did not check the collections. So the look sample cannot be surfaced until someone says which tool is allowed. One line in the kit naming the tool and saying its calls are allowed would clear it.

No other hard stop was found in what I read. Three things come close and are listed as notes: the private rules repo (N7), Blender (N3) and the missing approved folder (N4).

## 3. Guesses

- MISLEADS (M1). Which state the two judged stills of the gallery are taken in.
  - `kit/07-QUALITY-BAR.md` line 129: "A still is taken in the state its picture shows, which is the state after the walker has acted there (settled point SP1)."
  - `kit/03-METHOD.md` line 160: "then fully lit at `gallery.look` beside `LOOK`".
  - `kit/02-SUBJECT.md` line 157: "inventory: 08 shows six already burning" and "Far end of the hall black". Line 170: "The performer's planned path lights eight, on alternate sides; the other eight may be lit."
  - `kit/07-QUALITY-BAR.md` line 130: both stills are "taken at the same tick".
  - The readings: six torches lit as `S08` shows (which six is not said); the eight on the performer's path; or all sixteen. The kit names a tick for `scorpion.test` and `hands.test` and asks the builder to record it, but names none for `gallery.test`.
  - Why it matters: `kit/04-LOOK.md` line 18 makes "a black far end" part of the target. With all sixteen lit the far end is lit. Also, the scorpion comes out when the torch on right pillar 7 is lit (`kit/02-SUBJECT.md` line 80), so any state with that torch lit is a state during or after the fight, and the kit does not say where the fallen scorpion lies. `S08` shows the aisle empty. A builder who follows line 160 shows Brandon a brighter hall than his pick; one who follows line 129 shows a darker one.

- MISLEADS (M2). Which king stands on which plinth.
  - `kit/02-SUBJECT.md` line 468: "The depth of the shaft and the order of the kings are as `world/layout.json` gives them."
  - `world/layout.json` line 4655: "Gold king, left 5: king 5 on the left (design not determined)". The same words are on lines 4693, 4731, 4773, 5286, 5324, 5366 and 5404. Line 5248 reads "Gold king, right 4: King 5 (probably)".
  - MEASURED: the layout gives a design for seven plinths, a probable one for an eighth, and none for the other eight. The kit says the point is settled by the layout, so the builder is not told it is his to choose and log. The eight designs are on `T-D` (kings 1 to 4) and `T-E` (kings 5 to 8). The walker passes every king at arm's length, and Review stop 1 may not go out with a stand-in left in the gallery.

- MISLEADS (M3). Whether the third king on the left stands or leans.
  - `world/layout.json` line 4578: "Gold king, left 3: King 3 (toppled against a pillar, broken plinth)".
  - `world/layout.json` line 4594, the note of the same solid: "Rest: standing. In the escape some topple across the aisle".
  - The solid is an upright box with no tilt (MEASURED). The inventory lists "Broken plinth and rubble under the toppled king" as a piece seen in `S08`. Settled point SP6 says the kings are standing statues. `gallery.test` is judged beside `S08`, so a standing king 3 is a fault against the picture, and a leaning one differs from the layout, which wins on where a thing stands.

- NOTE (N12). How finished the hands must be for Review stop 1, and who makes them in time.
  - `kit/02-SUBJECT.md` line 418: "The `hands` unit is built in Phase 4, but the hands and one tool are first seen in the human-motion test clip of Phase 3, which Brandon judges at Review stop 1."
  - `kit/08-BUILD-ORDER.md` line 133: "The walker's hands are in the human-motion clip. No picture settles how they look ... so this stop is where his eye first falls on them."
  - The config note on `hands.test`: "It is taken in the look-sample unit because that unit is built first and Brandon's eye is asked on the hands at Review stop 1." Yet `review.stops[0].shows` lists two stills, a clip and the human-motion clip, and no hands still.
  - The readings: the hands, the torch and their grips are finished before stop 1, so Phase 4 step 1 (`kit/08-BUILD-ORDER.md` line 147) sits on the path of the first unit though Phase 3's "Done when" does not list it; or stop 1 goes out with plain working hands. The rule "never while a stand-in is left in the look-sample unit" names the place, not the hands. The choice changes the one thing Brandon asked to judge himself.

- NOTE (N2). What is picked up in the human-motion clip.
  - `kit/03-METHOD.md` line 252: "Phase 2, one short clip on stand-ins of walking, looking and picking something up. Phase 3, the same in the look sample".
  - The inventory's held things for area 7 are the pry bar and the torch (MEASURED). No loose thing is listed for the gallery in what I read. The builder has to choose: the torch taken back from a holder he placed himself, or a loose thing he adds.

- NOTE (N9). Whether a grey scorpion counts as a stand-in "in the look-sample unit".
  - `kit/08-BUILD-ORDER.md` line 124 makes "the scorpion with its surface" a Phase 3 method test; `kit/02-SUBJECT.md` line 412 builds the `scorpion` unit in Phase 4; `units.gallery.what` in the config counts the scorpion among what the sample holds.
  - Nothing shown at stop 1 has the scorpion in it, so I read it as not holding the stop. The kit does not say so.

## 4. Missing

Checked in the repo clone and the config.

- NOTE (N4). `references/approved/` and `references/approved/MANIFEST.sha256` are not in the repo (MEASURED). `AGENTS.md`, Stop conditions 1, stops the build without them. STATED in the root `README.md`: making the kit final creates them. If that step is skipped, the build stops at its first check with "BLOCKED: the reference images are not approved."
- NOTE (N5). `config/look.json` is not in the draft (MEASURED). `kit/05-ARCHITECTURE.md` line 55 says the quality team owns it and the config says what it holds. No file gives its keys or says who writes the first one. I read it as made by the build.
- NOTE (N6). `anchors/` does not exist (STATED by the kit itself, `kit/07-QUALITY-BAR.md`, The critics). The kit says what to do instead, and it is clear: no unit scores above 6, and `6, clear` is not a pass.
- NOTE (N3). Tools and versions. A version is named only for `@iwsdk/core`, its three.js and Spark. TypeScript, Vite, vitest, playwright-core, Blender, ffmpeg and the texture and mesh packers have none; Phase 0 step 6 tells the builder to pin them. MEASURED on this machine: node, npm, ffmpeg, ffprobe and a Playwright Chromium (build 1255) are present; Blender is not on the path. Whether the build chat's machine is the same is UNKNOWN. `AGENTS.md`, Stop conditions 4, makes Blender a true blocker only if it cannot be installed.
- NOTE (N7). The shared rules repo is private and is read "with Brandon's sign-in" (STATED). Whether the fetch works was not tested. The fallback is named: keep the copy in the repo.
- NOTE (N1). Phase 0 step 8 says "Build the remaining Phase 0 helper commands (`kit/05-ARCHITECTURE.md`, The helper commands, names them)". That table lists every command and does not say which belong to Phase 0 (MEASURED). `npm run gate` is needed to end Phase 0 (`kit/08-BUILD-ORDER.md`, line 5) and is not among the commands Phase 0 names. The builder has to work out the Phase 0 set himself.
- Present and correct (MEASURED): all 23 pictures of `keys` and `keysPending` exist under `references/drafts/` and match their sha256; `world/layout.json` and `world/inventory.json` match `world.layout.sha256` and `world.inventory.sha256`; the eight spike `RESULTS.md` files the kit names exist; every `planning/` and `references/` path quoted in the kit resolves, planning records and research files included, apart from the approved folder above and two folders the build creates (`references/working/`, `references/cache/`). Dotted config keys quoted in the kit prose resolve (checked by a rough script, not line by line).

## 5. The first unit

The look sample is the unit `gallery`, built in Phase 3 by the quality team, on top of the Phase 2 engine and blockout. From nothing to "shown at Review stop 1":

- The hall itself: floor, two walls, two beams, the star ceiling strip, the end wall, two doorways.
  - How: `kit/03-METHOD.md` line 109, headless Blender scripts from `world/layout.json` and the unit's pictures; large forms first, then sculpted detail baked to height and normal maps. Sizes: area 7 `solids` in the layout (77 solids).
  - Good enough: every size against the layout (`kit/07-QUALITY-BAR.md`, Measures); R1 beside `S08` and `LOOK`.
  - Left to the builder: how block joints, cracks and flaked plaster are sculpted by script. Plainly meant.
- Eighteen pillars, sixteen plinths, sixteen kings in eight designs.
  - How: `kit/03-METHOD.md` line 145, sculpted by Blender script from the sheets `T-D` and `T-E`, "The large form is built from proportions measured on the sheet by code."
  - Good enough: one king as it stands in `gallery.test` and in a close still at the film tier beside its sheet (line 147); a still of the thing alone on plain grey laid out as its sheet (`kit/07-QUALITY-BAR.md`, Compare stills).
  - Left to the builder: how a face, hands and a crown come out of a script. The kit says only that they "get the most work" (line 146). This is the largest open "how" in the unit and I do not think it is plainly meant: STATED in `kit/03-METHOD.md`, line 336: "code-shaped organic surfaces scored 4 to 6". Also open: M2 and M3.
- Surfaces for every material in the hall.
  - How: `kit/03-METHOD.md` line 110; the list in `kit/02-SUBJECT.md`, Materials; the best crop of each in `world/inventory.json`, `materials`.
  - Good enough: `quality.measures.texelsPerPixelMin` (1) in the `texels` view; a texture is checked beside the picture it serves (`kit/06-ASSETS.md`, line 111).
  - Left to the builder: the tool (S1).
- Sixteen wall torches, each a fire with its own stored light, plus the carried torch as a live light.
  - How: `kit/03-METHOD.md` lines 156 to 160 and 169; places in area 7 `fires` in the layout.
  - Good enough: the machine checks "Light comes from a thing" and "Every room is dark until one of its fires is lit" (`kit/07-QUALITY-BAR.md`, the checks table, lines 57 and 58); the fires measure (lit fires equal the state, light starts on the tick the fire catches); no seam where live light meets baked light.
  - Left to the builder: the size, layout and file format of sixteen stored lights for a 34 m hall, inside `repo.hostedFileMaxMb` (10 MB a file) and `budgets.site`. Plainly meant, but no starting number is given.
- Gold that reflects the room, and dust in the fans of light, the sand stream and its cone, cobwebs, sparks, pale dust on shoulders and crowns.
  - How: `kit/03-METHOD.md` lines 170 and 171; `kit/02-SUBJECT.md`, Air and surface effects, area 7 (line 203).
  - Good enough: stills at `gallery.look` beside `LOOK`; a clip of `quality.clipSeconds` (8) seconds in which a fire is lit and the dust drifts "without popping, banding or sliding with the view" (line 172).
- Working pictures for the area 7 views no picture shows (the hall dark; the far end; both rows in order), made before each view is built.
  - How: `kit/02-SUBJECT.md` lines 440 and 444; `kit/06-ASSETS.md`, Generated and working pictures. Tool: S1.
- At least one iron holder for the torch in the gallery, placed and logged by the builder. `kit/03-METHOD.md` line 232. Clear.
- The look numbers in `config/look.json`. `kit/03-METHOD.md` line 159; tuned by `quality.measures.patchesPerView` (15) patches against the picture. There is no pass line for the patches, by design.
- The two views the builder places, `hands.test` and `scorpion.test`, with place and tick written under "Decisions made by the Builder". `kit/08-BUILD-ORDER.md` line 127. Clear.
- The scorpion with its surface, walking and striking in the gallery. `kit/03-METHOD.md` lines 181 to 198. Judged by R9 Alive and the foot and timing measures. Not shown at stop 1.
- The human-motion clip in the gallery. `kit/03-METHOD.md` lines 245 to 253. Good enough: the tick checks of line 253, R9 Alive, then Brandon's words. Open: N12 and N2.
- The "Look lock" entry in `kit/PROGRESS.md`. `kit/08-BUILD-ORDER.md` line 131. Clear.
- What goes to Brandon: `gallery.look` beside `LOOK` and `gallery.test` beside `S08`, both at the film tier (16 samples) and 2720x1530; an 8 second clip along the performer's path at the film tier and 1280x720; the human-motion clip. `kit/08-BUILD-ORDER.md` line 135; `kit/07-QUALITY-BAR.md`, Judged views; `formats` in the config. Sent when the unit is `clear` or a quarter of the quality hours are used, never with a stand-in left.

## 6. Risk

The three things most likely to make the first unit look wrong beside its picture, or the first walk fail:

- The kings. Sixteen gold statues with faces, built by script, seen at arm's length and in two stills beside pictures. `kit/03-METHOD.md` line 145 gives the method in one sentence and line 146 says where the earlier try failed. The layout also says `LOOK` is a "look target only for the height of the kings in the frame" (`differences`): STATED there, his pick's kings stand taller in the frame than 3.5 m kings do, so the still beside his own pick will show smaller kings by ruling. Whether the stop 1 block tells him so is UNKNOWN: I did not read the block's text.
- The light state. M1 above. `kit/03-METHOD.md` line 160 ("fully lit") against `kit/07-QUALITY-BAR.md` line 129 ("the state its picture shows") and `kit/04-LOOK.md` line 18 ("a black far end"). The first thing Brandon compares is how bright the hall is and how dark its end is.
- The cost of drawing gold at the film tier. `kit/03-METHOD.md` line 170: "each gold thing near the view reflects a capture of the room taken where it stands", every frame, in software, at 16 samples. No number for it exists yet: the heavy test scene of Phase 0 step 8 is where it is first measured (STATED). The time of a Blender light bake for sixteen separate fires is not measured anywhere that I read. NOTE (N8): that time is UNKNOWN; the Phase 0 timing step measures browser frames only. If either is slow, the named fallbacks change the look of the gold (`kit/03-METHOD.md` line 173).

## 7. Load

- NOTE (N10). Words read before step 1. MEASURED with a word count: the prose a builder is told to read before Phase 0 step 1 ("the whole kit", `kit/08-BUILD-ORDER.md` line 38) is about 118,000 words, not counting the four JSON files. The shortest honest path to the start check (`README.md`, `AGENTS.md`, `kit/00-README.md`, the two shared rule files) is about 15,000 words. `AGENTS.md`, Memory, asks for `kit/PROGRESS.md`, the addenda and the shared files again at each task and after every compaction.
- NOTE (N11). Files a builder cannot hold in mind.
  - `kit/02-SUBJECT.md`, about 24,000 words, with table cells of several hundred words each that carry the picture's reading, the outline's reading and the ruling in one cell. What to do: read the row of the unit in hand and the "From `world/layout.json`" list under The route, and look the rest up by area number.
  - `kit/07-QUALITY-BAR.md` and `kit/03-METHOD.md`, about 12,000 words each, with single paragraphs over 500 words. What to do: for a unit, read Judged views, The critics and the part's own section of Part-by-part methods.
  - `config/showcase.json`: its notes are long prose and repeat rulings. What to do: query keys with jq, do not read notes end to end.
- Files needed open at once to build the first unit: `kit/08-BUILD-ORDER.md` (Phase 3); `kit/03-METHOD.md` (The places, Hero things, Light and the carried light, Fire gold and dust, The creatures, The hands and the tools, The performer); `kit/04-LOOK.md`; `kit/07-QUALITY-BAR.md` (Measures, Judged views, The critics); `kit/02-SUBJECT.md` (area 7 rows, Materials, Views no picture shows); the config (`views`, `units`, `settled`, `look`, `tiers`, `formats`, `creatures`, `hands`, `performer`); area 7 of `world/layout.json`; and seven pictures: `LOOK`, `S08`, `S09`, `T-D`, `T-E`, `T-G`, `T-H`, with `T-A` and `T-B` for the hands. That is seven documents, two data files and nine pictures.
- What worked well in the seat: `kit/00-README.md`, Which file wins, answers most clashes without a question; every phase has "Read first", "Done when" and "Brandon receives"; a fallback is named for every part; the layout gives a place and a size for every solid in the gallery.
