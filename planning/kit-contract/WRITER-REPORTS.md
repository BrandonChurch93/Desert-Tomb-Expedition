# Kit writers' reports, digest (manager's working file, not part of any kit)

Written as reports arrive, Dec 1, 2026, Mountain Time. Each entry: what was written, new config keys, rulings needed, source disagreements.

## 05-ARCHITECTURE (kit_architecture_writer), reported 11:06 PM
- Files: both `kit/05-ARCHITECTURE.md`, about 33 KB each. No FILL. Diff is project facts only (10 places).
- Marked planner's calls: pipeline subfolders and owners (blender/<unit> build team, blender/look quality team, sound build team); seed `seed` in every mode; review menu is address parameters (`tier`, `seed`, `preset`, `view`, `stats`); review page sections in order (film; what the piece is; the look beside the built place; units beside their pictures; the performer; the sound; the numbers; credits); tests never wait on wall time.
- Unmarked calls: frame interface calls `setTier`, `loadTake`, `frame`, `still`, `step`, `state`, `inputs`, `events`; presets file `src/capture/presets.ts`; `out/work/` per command, `status` writes `out/status/`; H.264 MP4 with AAC; a `quality.hours` that is not a number fails startup, an `elevenlabs.cap` that is not a number does not; never-tuned list and tunable list.
- Config keys needed: `clock.tickHz`, `clock.physicsSubsteps`, `clock.captureFps`, `clock.maxCatchUpTicks`. Rules: captureFps divides tickHz; `film.fps` and `formats.preview.fps` equal captureFps; `film.bodySeconds` not over `film.maxSeconds`; `film.moments` holds nine; `budgets.site.largestFileMb` equals `repo.hostedFileMaxMb`; every unit has view `<unit>.test`; `keys` and `world` carry sha256. Sub-keys: `danger.flashSeconds`, `host.xrCheck`, `work.sharePsnrDb`, `work.stepMinutes`, `work.freeDiskGb`, `work.renderProcessesPerMachine`, `work.tuningLooksPerPartPerRound`, `work.statusScreenshots`, `messages.returnSeconds`, `film.cuts`.
- Gap: a judged still with no picture beside it needs a size key. RULING (manager, 11:10 PM): add `formats.sceneStill` = 2720x1530.
- To fix: Desert folder block shows "water" and "wading" (section 10 copied word for word). Desert sun disc: where it rides when not held is not given.
- Kept: `fires` view in Swamp ("the lantern"); `render:local` "on the machine he picks"; `clock` and `sound` commands as the stated exception to "only keep and status write to tracked folders"; Vercel STATED.

## AGENTS.md (kit_agents_writer), reported 11:08 PM
- Files: both `AGENTS.md`, about 39 KB. No FILL. Diff 8 lines.
- Marked calls: reading of the 3:44 PM words; "the wait for his answer" is one unlimited wait covering Review stop 1 (full film), Review stop 3 (final render), the music file, the resolution and render host; a missing or changed `keysPending` picture is not stop condition 1; house rule 3c unit by unit; last line of What matters most (Swamp "black water, fog, rays through the canopy"; Desert "gold, fire light, hanging dust"); manager's calls: 1B as the single Desert target; quality never trimmed to fit the cap.
- Unmarked additions: a blocked turn pauses the wake-up (third unlimited wait); every agent brief carries the no-grid rule; logged under "Blocked turns" in kit/PROGRESS.md; skills named; one agent buys sound; never edit `references/drafts/`; "marked timing grid" for music.
- Source disagreements: section 7 says `keysPending` pictures are in `references/drafts/final-set/`, MEASURED that folder holds three sheets per project only; picture files are in the round and design-studies folders. Config and 06-ASSETS must give real paths. Look pick time 4:34 PM used.
- Rulings needed: (a) an unanswered Review stop 1 leaves the build waiting with nothing to do: 08-BUILD-ORDER must say the same as AGENTS.md; (b) which of the five slots must be filled before a build may start: 08 or 10 should carry a "kit is a draft" check; (c) PROGRESS.md headings needed: "Opener", "Wake-up" under Status, "Calls by the manager", "Blocked turns", "Running jobs", "Running agents", "Decisions made by the Builder", "Notes from Brandon", "Latest pictures", "Workspace record", "Quality check", "Review", "Build", "Sound".
- Config keys used beyond section 11: `host.whileBuilding`, `tiers.film.samples`, `manager.name`, `elevenlabs.paidRetries`, `music.file`, `film.fps`.

## 01-BRIEF (kit_brief_writer), reported 11:09 PM
- Files: both `kit/01-BRIEF.md`, about 25 KB; generated from `<manager's machine>/kitgen/work-brief/` (template.md, gen.py). No FILL. Timing rows add to 165.
- Marked calls: `film.hookSeconds`; frame 0 of the body (Swamp: boat gliding to the dock as S01; Desert: the dig camp at sunset as S01); music starts on frame 0 of the body, prompt opening carries none; areas with no moment need not be in the film (Swamp: causeway, side room; Desert: treasury, key room); starting seconds m1 to m9 then ending (Swamp 18, 14, 24, 16, 12, 22, 16, 18, 19, 6; Desert 16, 18, 12, 16, 14, 18, 26, 20, 19, 6); one hit a moment, moment 8 takes the track's strongest event; `music.grid`; world moves the walker's view only for a set-back (Swamp also the boat); no placed camera; performer never caught; card line; card loop; crops 4:3 and square; no vertical cut unless asked.
- New config keys: `film.hookSeconds` 3; `film.timing` list of {id, seconds, hit}; `film.minShotSeconds` 2; `film.cutToleranceFrames` 1; `music.grid.bpm` 120, `music.grid.beatsPerBar` 4; `music.file` "None yet"; `film.loop.minSeconds` 6, `film.loop.maxSeconds` 9, `film.loop.crops` ["4:3","1:1"].
- Disagreements: id clash, settled points S10 to S13 share strings with scene pictures S10 to S14 (a different prefix would remove the risk); prompt opening kept outside the body (15 s at most); Desert outline words against section 8 (three mirrors/four; standing gold sarcophagi/statues; axes/half-moon blades; gold scarab/gold scorpion jewel); Swamp wake behind the boat against S01; 2:58 PM quote cut to its first sentence because it has "the poker chat"; 7:06 PM "pot in the tomb" quote is in both versions.
- Not verified by the writer: 08 Phase 7 sends the portfolio package; 12-SOUND section 8 covers film sound from world events; 04-LOOK section 4 gives the film's lens.

## Core files (kit_core_writer), reported 11:09 PM
- Files, both versions: `kit/00-README.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, `kit/CLOCK.json`, `kit/addenda/README.md`. Slots: 10-KICKOFF holds 4 (final resolution, ElevenLabs budget, quality clock, review stops), CLOCK.json 1 (`quality.hours` as a string). `keysPendingWords` is not in the kickoff (the opener has no field for it); named by its config key.
- Marked calls: 02-SUBJECT wins over world/inventory.json; LOOK wins for the look, the pending picture for what is in its place and where; two pending pictures that disagree: 02-SUBJECT "Points the pictures do not settle" names the reading, otherwise the scene picture wins for where and the thing sheet for form; departures paragraph; plain bare hands, no gloves, until his eye at Review stop 1.
- To check against others: five departures from kit/shared cited to AGENTS.md Waits, 05 Folders, 07 The critics, AGENTS The manager, 08 BUDGET REPORT; PROGRESS has "Wake-up: not set", "Opener", "Calls by the manager", three review-stop lines; approval lines "Review stop <1, 2 or 3> approved." and "Review notes, stop <1, 2 or 3>." (AGENTS and 08 must look for the same); "From planning" at the end of PROGRESS.
- Unclear or to fix: CLOCK.json `quality.pickedOn` is a plain string; spike paths in PROGRESS need the folders copied into both clones before the commit (creature-motion, spark-on-iwsdk; Desert lacks water-on-splats and its water line is Swamp only); breaking-splat-rooms/RESULTS.md line to change when it lands; PROGRESS lists the layout's open points as the manager's to rule (update after the layout rulings); kickoff's opening paragraph says the kit is a draft on hold (rewrite when the hold is lifted); "ElevenLabs" saved credential name STATED in the VR Poker kit only; "Cloud until then" for the render host is the writer's.
- Config keys named: `music.file`, `host.after`, `elevenlabs.modelTest`, `elevenlabs.musicGenerated`, `music.generated`, `messages.look`, `manager.checkMinutes`, `repo.hostedFileMaxMb`, `repo.sharedRulesUrl`, `film.moments`, `method.scenery`, `method.heroMeshes`.

## Manager's rulings on the reports so far (11:12 PM)
- Settled points are renamed `SP1`, `SP2` and so on in the consistency pass (pictures keep `S01`...), to end the id clash at S10 to S13.
- `formats.sceneStill` 2720x1530 added.
- `keysPending` paths are the real paths in the round and design-studies folders; final-set holds the sheets only.
- Slots that must be filled with his words before a build may start: `quality.hours`, `film.finalResolution` (his answer may be "Ask before final render"), `review.words`, `keysPendingWords`. `elevenlabs.cap` alone may stay empty, and empty means no paid call. 10-KICKOFF "Before you start" and 08 Phase 0 carry the check: a kit whose README still says draft, or that sits under planning/kit-draft/, is never started.

## 12-SOUND and sound/cues.json (kit_sound_writer), reported 11:10 PM
- Files: both `kit/12-SOUND.md` (about 33 KB) and `sound/cues.json` (byte copies of the planning files). No FILL.
- Ruling asked: when Brandon picks the sound model. RULING (manager, 11:16 PM): the hold. Only the model test (row 1) is bought before his pick, as the Sound List told him ("1. The model test. You listen and pick."). Rows 2 onward wait for his pick; no other work waits; the manager asks once when the clips go out and repeats it in each status.
- Marked calls: how prompts are written (close and dry, real material and size, fixed ending line), prompts for the whole list written at no cost before the first paid call and kept in `audio/records/<id>.md`; first paid call is the shortest model-test sound; no "no length set" call without an addendum; ledger and a cue's kept files committed before the next cue starts; the live world plays no music until Brandon says; his notes on a sound are severe faults.
- Unmarked: Review stop 2 after row 5; remakes only after the whole first pass; leaving a failed file out of a cue is the manager's call; no library or stand-in sounds ship while the cap is empty; model-test video A and B by seed.
- Disagreements: cues.json holds no prompts (KIT-DESIGN sections 10 and 16 say it does: fix the wording); price is MEASURED on his account for v2 (159 calls, Nov 25 to 29), v3 UNKNOWN (KIT-DESIGN section 2 says STATED: fix); group U cues (messages, set-backs) against "no interface sounds" (kept as quiet real-material sounds; depends on the message look); Desert cue words against settled points (E07 sarcophagus; A15, M18, M19, E09, U03 axe; P19 gold scarab): fix the words in the planning file and the kit copy in the consistency pass; `elevenlabs.paidRetries` has two meanings. RULING: `elevenlabs.paidRetries` 1 is the one paid remake of a file after a failed check; new `elevenlabs.callRetries` 1 is the one retry after a failed call.
- New config keys: `elevenlabs.heldForNotes` (2,000 at a 15,000 cap; set with the cap), `elevenlabs.promptInfluence` 0.3, `elevenlabs.promptMaxCharacters` 450, `elevenlabs.promptEnding`, `mix.bedsBelowEventsDb` 18, `mix.soundUnderMusicDb` 12, `mix.lifeGapSeconds` {min 4, max 20}, `mix.variation` {pitchCents 100, levelDb 2}, `mix.rooms` (one a unit), `mix.muffle` {shutDoorHz 800, underWaterHz 600 Swamp only}, `walk.stepLengthM` 0.7, `music.grid`, `elevenlabs.soundFormats`, `elevenlabs.capNote` (new wording, not his VR Poker quote), `elevenlabs.checks.*` (no perf kind), `export.files.soundSampler`, `elevenlabs.order` (seven rows), `elevenlabs.modelTest` mirrors cues.json `model_test`.

## 04-LOOK and 06-ASSETS (kit_look_writer), reported 11:10 PM
- Files: both `kit/04-LOOK.md` (18 to 19 KB) and `kit/06-ASSETS.md` (about 17 KB). No FILL. MEASURED: every pending picture file exists at its listed path and its sha256 starts with the Final Picture Set's 16 characters (25 Swamp, 21 Desert).
- New config keys: `film.shutterDegrees`, `formats.captureFovDegrees`, `look.file`, `look.lightGroups` (Swamp `sun`, `sky`, `openings`, `lantern`, `dusk`; Desert `sun`, `sky`, `openings`, `fires`, `torch`, `night`).
- Marked calls: the Never list; the hour is tied to the route (Swamp areas 1 to 4 low gold sun, 5 to 7a inside, 8 last direct sun, 9 dusk; Desert 1 and 2 sunset, 3 to 8 inside, 9 night); Swamp escape inside lit by dusk light; Desert hall sun shaft gone or pale moonlight by the escape; a still beside a picture has hands and tools out of frame; one grade, exposure per area; never-in-any-picture list. Unmarked: glows with no source in frame "get their thing or are left out".
- Marked manager's call (STATED in the Scene Round 1 brief): what LOOK is not the target for (Swamp: its alligator, vine stems, carved heads; Desert: its clean surfaces and where its scorpion stands). Writer asks for this as a settled point in each config. RULING: yes, added as the last settled point of each project in the consistency pass.
- Disagreements: `final-set/` holds sheets only (same finding as the AGENTS writer); outline "Light your torch at a brazier" against "every room starts dark" (see the Desert layout rulings: the torch is lit at the camp lamp).
- Left to others: the walker's hands (02-SUBJECT); where his music file is kept ("under `audio/`", 12-SOUND should name the subfolder).
- RULING: a pending picture's entry moves from `keysPending` to `keys` by the manager's edit to the config with his words and the time while the kit is a draft, and by addendum once a build has started.

## 08-BUILD-ORDER (kit_build_order_writer), reported 11:11 PM
- Files: both `kit/08-BUILD-ORDER.md`, about 39 KB; generated from `<manager's machine>/kitgen/out/build_order/` (08-template.md, gen.py). No FILL.
- Marked calls: Phase 0 heavy test scene (Swamp open black water with reflections, fog with shafts; Desert a dark hall with eight reflecting gold figures, fires lit one at a time); Review stop 1 delivered when the look sample is `clear` or a quarter of the quality hours are used; Swamp carried-light test also in a plain dark stone test room; Swamp spider motion-tested in Phase 3 beside the alligator; Phase 4 order (`hands` and the escape test from the start; second sample Swamp `roots`, Desert `camp`; `escape` last); a cap that arrives later starts the buying in whatever phase the build is; music file after the freeze allows re-timing the cut only; prompt text asked again with the resolution and host question.
- Unmarked: "Done when:" gate lines; no paid call in Phase 0; Phase 0 checks every `keys` and `keysPending` sha256 and starts `kit/FAULTS.md`, `kit/REQUESTS.md`, `parts/PARTS.json`; state table under `src/walk/`, cut list in `cut/`; where a Phase 3 method test falls short the build takes the named fallback, logs it and tells the manager; final render starts only when stop 3 is approved, his music file is mapped and his answer on resolution and host is in; "the last wait" names stop 3, the music file, resolution and host, the prompt text; Swamp hero thing the alligator (T-F), Desert one king (T-D); the portfolio package goes out with the manager copied in place of Partner.
- To reconcile: Swamp carried-light test (08: plain dark stone test room; 03-METHOD: the lantern in the trunks' shadow plus one bay of the log run built ahead). RULING: 03-METHOD's version stands; 08 cites it. Portfolio package: RULING: sent to the portfolio chat with the manager and Partner both copied.
- Standing wait named: an unanswered Review stop 1 holds the full-film recording; the manager may not release it. Accepted as written (his review; the manager tells him it is waiting).

## 07-QUALITY-BAR and 09-QA-GAUNTLET (kit_quality_writer), reported 11:11 PM
- Files: both, 07 about 42 KB, 09 about 18 KB. No FILL. Desert gauntlet rows 1 to 22, Swamp 1 to 21.
- Marked calls: judged clip tier (preview in working rounds, film for the record round and review stops); compare stills by `npm run compare` (one from the camera of `LOOK` for the look-sample unit; a plain-grey still for each thing sheet); `hands.test`; bare hands; Desert reading of "dark" (light through an opening the layout gives is allowed; every fire unlit) RULING: confirmed, now SP17; the pick (three candidate stills, three fresh reviewers at phone size); "Until the sets exist" readings; `work.gauntletPasses`.
- Key clash: 09 uses `film.loopSeconds`, 01 uses `film.loop.minSeconds/maxSeconds`. RULING: `film.loop.*` stands; 09 changes; the config drops `film.loopSeconds`.
- Needs ruling: "No tool can be lost" against the pry bar in the gears. RULING: the pry bar comes free once the far door has lifted and locked open (SP16).
- Left out: the model's line about the missing `anchors/` folder. R8 reading test: first review stop after the messages exist.

## 03-METHOD (kit_method_writer), reported 11:12 PM
- Files: both `kit/03-METHOD.md`, about 50 KB; generated from `<manager's machine>/kitgen/out/method/` (03-METHOD.tmpl.md, gen.py; rerun gen.py after any edit).
- New key: `method.creatureChecks` (config writer added it with numbers).
- Marked calls: hero things test adds a close still at the film tier (Swamp T-G, Desert T-D); Swamp carried-light test in two parts; Swamp creatures in Phase 3 (alligator in the look-sample unit, spider on a plain floor lit like its hall); the performer's rules; bare hands; words in the world.
- To do: the breaking-splat-rooms paragraph under "Rooms that break" and one bullet under "Planning tests" (RESULTS.md landed 11:17 PM); copy creature-motion, spark-on-iwsdk, breaking-splat-rooms (both) and water-on-splats (Desert) into the clones before the commit.

## config/showcase.json and world/inventory.json (kit_config_writer), reported 11:15 PM
- Files: both configs (72 to 75 KB), both inventories (byte copies). Exactly five FILL in each config. All picture sha256 values check. Every key cited by the other writers resolves. Both of the manager's key lists folded in.
- Carries both `film.loop` and `film.loopSeconds` until 09 changes. `world.layout.sha256` to be filled by the manager. `mix.rooms` numbers UNKNOWN until the layout. `film.promptText` "asked at the rough cut".
- Marked calls: wade speed 0.7, run speed 2.6, snap turn 45 degrees with smooth as an option, eye height 1.65; flash 0.5 s; set-back points; a lit torch never rides on the walker; messages words; `hands.test`; creatures "never" lists; light groups (differs from the look writer's names: reconcile); clock numbers; shutter 180; capture FOV 70; export file names; music grid; mix numbers.
- Asked: which stands on the model pick. RULED already: 12-SOUND's hold.
- Wording to fix: `settled[0].from` and anything that reads as Brandon having approved the plan or the scene pictures.

## 02-SUBJECT (kit_subject_writer), reported 11:15 PM, updated 11:18 PM
- Files: both `kit/02-SUBJECT.md`, 77 to 83 KB, made by one script from shared text plus project facts. Desert rulings applied; settled points cited as SP.
- Marked calls: bare hands; main button text "Begin the expedition"; phone or tablet shows the still and one sentence; the walker's body is not drawn; loading (a door does not open onto a place that is not loaded); comfort (the flood or collapse shakes things in the world, not the view; one short flash); after a set-back what was done stays done; `hands` test view; framing checks; Swamp desktop key lowers the head under the water.
- New path: `src/copy.ts`. Diagnostic view names used: `path`, `colliders`, `fires`, `water`, `messages`, `light`.
- Fixes sent 11:19 PM: Swamp rulings; lantern message wording ("Your lantern is still on its hook at the dock."); landing wake; new settled points SP13 to SP19 (Desert) and SP14 to SP16 (Swamp).

## Breaking splat rooms (breaking_rooms_tester), reported 11:17 PM
- Folder `<manager's machine>/planning/research/spikes/breaking-splat-rooms/` (README.md, RESULTS.md, out/ with 17 pictures and a sheet 2424x5711).
- Verdicts by the tester's eye from frames (7 is a pass; nothing passes alone): rigid piece 4; hole 3 (stone mesh behind 4); pieces 3; mesh blocks 5; cracks by darkening 3, added thin splats 5; dust as splats 6, sand stream 5; tremor 5; topple 3; swap of the room for an "after" room under a splat dust front 6, half-cover frames 7 (before and after full-cover frames differ by 0.11 of 255).
- Costs MEASURED in software: 5 to 9 s a frame; a second SplatMesh 11.75 s against 6.2 to 6.5 s at 960x540.
- Tester's opinion: build both escapes as splat rooms swapped for an "after" state under a splat dust front, with tremor, mesh blocks and sand; any hero falling piece a mesh from the start; do not cut the splats; do not go to full mesh rooms.
- Limits: 500k file only, no motion judged, nothing on Quest 3, kitchen licence unchecked.

# Later rounds (written 2:25 AM MT, Dec 2, 2026)

What is kept, and what is not:

- Rounds two and three (C1 to C40): the writers' reports were read by the manager as they came and were not kept as files. What they raised is recorded as the rulings themselves, in `CONTRACT-CHANGES.md`.
- Round four (C41 to C63) and the lists after it (C64 to C75): the manager's digest follows. Each writer was asked to save its own reports of these rounds, word for word, under `writer-reports/`.
- Times are the writers' own stamps. Some ran a few minutes ahead of the clock; where the manager read the clock, it says so.

## Round four: who reported, and when

- Fix list sent at about 2:06 AM MT, Dec 2 (`FIX-LIST-4.md`), on 81 findings of four reviewers (`reviews/`).
- Reported between 2:09 and 2:14 AM MT: agents, sound, brief, architecture, look, quality, method, core, build order.
- Reported 2:21 and 2:22 AM MT: config (one pass for C41 to C63 and for C64, C66, C67, C71, C72).
- Subject (`kit/02-SUBJECT.md`): not yet reported when this was written. Its own estimate at 2:24 AM MT: both files generated and checked by about 2:55 AM MT.

## Round four: the writers' own calls, confirmed by the manager (C74)

- Brief: Desert, the ending is seen from the canyon mouth, where the walk ends; `S13b` shows the same view from the layout's camera `13b`, a little way inside the mouth.
- Architecture: "the escape's clock" is gone from the state; the state holds how far the water or sand has risen in each room and how far the round door, the temple or the cave-in has come. The check of `quality.pickedOn` fails while its text begins "Not picked yet."
- Method: the rise of the water or sand is stepped on the fixed clock from where the walker is, and written into the take; falling pieces likewise.
- Quality: fireflies are switched off with the lights for the draw with every source off; the escape is checked in three lists; "No tool can be lost" also drops each thing of `messages.neededLater`.
- Look: the fourth of the manager's differences in the Desert `kit/06-ASSETS.md` cites `kit/02-SUBJECT.md`, What the walker can do, for the holders; the row of `S13` and the `fires` diagnostic wording stand as the look writer wrote them.
- Build order: a missing or changed pending picture in Phase 0 is a warning and one line to the manager; `BUILD COMPLETE` waits for both cuts.
- Core: the row of stop 3 in `kit/10-KICKOFF.md` says approving it ends the quality work and the hours left go unused; the closing call of `kit/PROGRESS.md`.
- Sound: "the samplers are single sounds, not a mix"; `elevenlabs.heldForNotes` is "not Brandon's number".
- Agents: its wording of the five-key rule.

## Round four: what the writers put to the manager, and the ruling

- Sound, core: where the levels are settled. Ruled C64: at Review stop 3, in the whole-film preview, the first mix he hears.
- Sound: the name of Desert cue H19 against the holders of C57. Ruled C65: the cue file is not edited; `kit/12-SOUND.md` explains the name.
- Architecture: a program cannot tell the manager's proposed model from Brandon's pick. Ruled C66: a new key, `elevenlabs.soundModelWords`.
- Architecture: the three walker's stills had no look targets in the contract. Ruled C67, then amended to the config writer's own lists.
- Architecture: offered a test of the escape rule. Ruled C68: added, in the words of the gauntlet and the method file. The architecture writer corrected the ruling for the Desert, which has no wading speed.
- Quality, method, build order: the Swamp layout's line on who the water catches is narrower than C53. Ruled C69: C53 is the rule; the layout is left as it is.
- Look: the camera of Desert `S10` (the layout's prose says "about 3", its camera gives 3.08 m). Ruled C70: "3.1 m over the floor" stands.
- Look, method: what the Desert light group `night` covers inside. Ruled C71.
- Build order: how a unit with no picture at its camera is shown at Review stop 3. Ruled C72: beside its look targets, marked as such. The build-order writer's wording of the last sentence stands ("against the pictures they were made from").
- Core, build order: two numbers with no config key (7.5 m, 0.28 m). Ruled C73: each is cited from where it is written; no key is made.
- Quality: the gauntlet did not name the key of the model pick. Ruled C75.

## The lists after round four (C64 to C75): who applied what

- Agents (2:19 AM MT): C66 in `AGENTS.md`, Sound, two lines. Both files 250 lines.
- Architecture (2:19 AM MT): C66, C67, C68 in `kit/05-ARCHITECTURE.md` (Swamp 286 lines, Desert 285).
- Core (2:20 AM MT): C64 and C66 in `kit/10-KICKOFF.md`, `kit/addenda/README.md`, `kit/PROGRESS.md`, `kit/00-README.md`; C73 in the Desert `kit/PROGRESS.md`. The five slots unchanged.
- Sound (2:19 AM MT): C64, C65, C66 in `kit/12-SOUND.md` (Swamp 207 lines, Desert 206). No ElevenLabs call. `sound/cues.json` not touched.
- Quality (2:19 and 2:21 AM MT): C66 and C67 in `kit/07-QUALITY-BAR.md`; C75 in `kit/09-QA-GAUNTLET.md`; C67 as amended.
- Build order (2:20 AM MT): C66, C72, C73 in `kit/08-BUILD-ORDER.md` (Swamp 284 lines, Desert 283); C72 also carried to the quality loop's line.
- Config (2:21 and 2:22 AM MT): everything of C41 to C72 that names the config, in both `config/showcase.json` (Swamp 1558 lines, Desert 1488). Five slots in each. Swamp `world.layout.sha256` is c5b36392...3486.

## Open points the config writer raised, and what was done

- `KIT-DESIGN.md` section 8, the Swamp layout bullet, prints earlier checksums and 129.9 m: kept on purpose. It is the contract's own history of the passes, each marked "before that".
- `KIT-DESIGN.md` section 8, Desert SP16, did not say both slabs lift: added (C59's sentence).
- Desert, the point [0, -3.5, -65.0] is not a listed point of the escape path: it lies on the path between its points at z -66.0 and z -63.5, in the key room's doorway. No change.
