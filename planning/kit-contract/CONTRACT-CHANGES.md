# Kit contract changes and fix lists (manager's working file, not part of any kit)

Written by the manager, Dec 1, 2026, 11:50 PM MT. `KIT-DESIGN.md` in this folder is updated to match; where this file and `KIT-DESIGN.md` differ, tell the manager. Read "For every writer", then your own section. Files made by a generator are changed in the template or the facts, then generated again; never by hand in the output.

Kit drafts:
- `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/`
- `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`

Still the rule: write only your own files. No commit, no push, no deploy, no account, no paid service. Text that does not depend on the project stays word for word the same in both versions. Plain words, flat lists, no emojis, no italics. Exactly five slots stay in each kit (`quality.hours`, `film.finalResolution`, `elevenlabs.cap`, `review.words`, `keysPendingWords`); add none.

## For every writer

C1. Settled points are cited `SP1`, `SP2` and so on. An old settled id `S<n>` becomes `SP<n>` with the same number. Pictures keep `S01` to `S14` (always two digits). Wherever your file has `S10` to `S13`, decide which it meant. The points are in `KIT-DESIGN.md` section 8: both projects SP1 to SP4; Swamp SP5 to SP16; Desert SP5 to SP19. New since you wrote: Swamp SP14 (what `LOOK` is not a target for), SP15 (the flooded room), SP16 (the escape: logs, water, sinking); Desert SP13 (what `LOOK` is not a target for), SP14 (fire, the torch lit at the camp lamp, the oil gutter at the bridge), SP15 (the sun disc rides in a satchel), SP16 (the pry bar comes free), SP17 (what "dark" allows), SP18 (the gallery's sixteen torches), SP19 (the far ledge of the bridge). A range such as "S1 to S12" becomes "SP1 to SP16" (Swamp) or "SP1 to SP19" (Desert).

C2. Desert scene pictures. `S13` is now the round 4 remake and `S13b` is new. Both are in unit `escape`, both are 2752x1536.
- `S13`: `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13a Front Falls Take 2 - 2752x1536.png`, sha256 `19703bfc7b41b6e8cfd69e4af6a9533c5d0788a5d57293c693758b73d05d8a4a`. The escape, outside: the tomb front falls in the canyon court, at night, seen from the canyon.
- `S13b`: `references/drafts/scene-round-4/Desert Tomb Expedition - SR4 13b Last View Take 3 - 2752x1536.png`, sha256 `01a86df27d7ca47fadcdc5e73fc6f8dabae9f7c9fa3e315b6f588667f2d3f4eb`. The escape, outside: the last view, out of the canyon mouth over open sand to the camp lamp, under the stars.
- The earlier `S13` (`scene-round-2/Desert Tomb Expedition - SR2 13 Escape Outside B - 2720x1530.png`) is retired: no key, no pending key. It showed the tomb front on an open cliff; the route has it in the canyon court of `S02`. Any line that describes a cliff, dunes at the foot of the front, or "the warm red light on the cliff" from the old picture goes or is rewritten from the new pictures.
- Where the camp stands and how it is turned is as `world/layout.json` gives it, not as `S13b` draws it.
- Desert now has fourteen scene pictures (`S01` to `S13` and `S13b`) and eight thing pictures: twenty-two pending pictures. Swamp is unchanged: fifteen and ten, twenty-five.
- The Final Picture Set file has both rows: `<manager's machine>/planning/final-sets/Desert Tomb Expedition - Final Picture Set.md`.

C3. The World Layout is ruled. Nothing about the layout is "still open", "the manager's to rule" or "until the World Layout is delivered" any more. The rulings are in `KIT-DESIGN.md` section 8 (the last bullets of each project) and in:
- Swamp: `<manager's machine>/layout/swamp/MANAGER-RULINGS.md`; the layout itself, final: `<manager's machine>/layout/swamp/planning/Swamp Temple Expedition - World Layout.json` and `.md`. It is already copied to the Swamp kit draft as `world/layout.json` (sha256 `164953ca6918dc7a428a6e7500dcd302b8efd21d2ad0b69b44d4b0d70e444de3`).
- Desert: `<manager's machine>/layout/desert/MANAGER-RULINGS.md`; the layout itself, final (third pass, 11:44 PM MT): `<manager's machine>/layout/desert/planning/Desert Tomb Expedition - World Layout.json` and `.md`. It is already copied to the Desert kit draft as `world/layout.json` (sha256 `b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8`). The third pass set the canyon bend at 35 degrees (the tomb front is cut off from view 2.58 m inside the mouth, MEASURED in plan), added the cameras of `S13` and `S13b` (keyed `13a` and `13b` in the file), and retired the old 13. It has fourteen `differences`. The escape at the running speed of 2.6 m/s takes 1:05 with its two stops; walked, 2:00.
- In both layout files a line under `differences` reads "look target only for <a thing>": for that thing the picture is a target for the look and not for where it stands or how large it is; the layout wins.
- Cite `world/layout.json` for a size or a place. Copy a number only where your file needs it to be read, and say it comes from the layout.

C4. Swamp, the flooded room (SP15). Do not write "a sunken pool in its middle". The stair comes down into waist-deep water (1.0 m). The waist-deep floor is a wading ledge on three sides: a landing 1.2 m deep at the foot of the stair, a ledge 1.4 m wide along the walker's right wall, and a ledge 1.4 m wide in front of the back wall, widened at its left end to meet the side doorway. Everything else, out to the left wall, is the deep pool: floor 2.0 m under the surface, a stone kerb 0.2 m high at its edge, the walker stopped 0.15 m short of the kerb. The pool is looked into, and the head can go under at its edge; it is not walked into. The sunken heads, the fish and the ring head under the surface are in the pool. Four rings: back wall left, back wall right, the far half of the right wall (half in the water), and one under the surface at the edge of the landing. The middle head, with no ring, rides on the far door.

C5. The pick-up messages have a look (`KIT-DESIGN.md` section 20, changed). `messages.look` is "floating words, warm white, soft shadow, no panel". Plain serif letters in warm white with a soft dark shadow, and nothing else: no panel, box, tag, card, underline, arrow, glow or icon. The letter size is set by a reading test in the build (Phase 2) at `messages.readDistanceM`. A line never lies across another thing the walker must take. It is the manager's pick from the design study (Dec 1, 2026), shown to Brandon; his eye can change it. Replace every "pending the design study" and every "plain card". The named fallback, if floating letters cannot be read against a bright place: the same letters with a stronger shadow, never a card. Study picture: `references/drafts/design-studies/Desert Tomb Expedition - DS Message 2D Floating Lettering - 2720x1530.png`. Swamp has no picture of this look.

C6. A message makes no sound. With floating words nothing in the world makes one. Cues U01 and U02 stay in `sound/cues.json` and are not bought while `messages.look` is floating words; their credits stay unspent.

C7. Light groups (`look.lightGroups`) are the names in `kit/04-LOOK.md`, and the config follows: Swamp `sun`, `sky`, `openings`, `lantern`, `dusk`; Desert `sun`, `sky`, `openings`, `fires`, `torch`, `night`. Meanings in `KIT-DESIGN.md` section 11, `look`. Do not write `daylight` as a group name.

C8. The portfolio loop: `film.loop.minSeconds` 6, `film.loop.maxSeconds` 9, `film.loop.crops`. `film.loopSeconds` is gone.

C9. His music file is kept under `music.sourceDir`, `audio/music/source`. Name that folder, not "under `audio/`".

C10. The sound model: Brandon picks it after hearing the model test. Only the model test is bought before his pick; every later row waits for it; no other work waits. Cite `kit/12-SOUND.md`, 5. Spending. `elevenlabs.paidRetries` 1 is the one paid remake of a file after a failed check; `elevenlabs.callRetries` 1 is the one retry after a failed call.

C11. The portfolio package goes to the portfolio chat with the manager and Partner both copied.

C12. A pending picture's entry moves from `keysPending` to `keys` by the manager's edit to the config, with Brandon's words and the time, while the kit is a draft; by addendum once a build has started.

C13. Before a start. A kit that says draft, or that sits under `planning/kit-draft/`, is never started. Four slots must hold Brandon's words before a start: `quality.hours`, `film.finalResolution` (his answer may be "Ask before final render"), `review.words`, `keysPendingWords`. `elevenlabs.cap` alone may stay empty, and empty means no paid call, not even a test.

C14. Formats. A judged still is made at the size of the picture it sits beside, read from that picture's file (most are 2720x1530; Swamp `S06` is 2480x1395; Desert `S13` and `S13b` are 2752x1536). A judged still with no picture beside it is made at `formats.sceneStill`, 2720x1530.

C15. Views. Every unit has `<unit>.test`. The look-sample unit also has `<unit>.look` (Swamp `boardwalk.look`, Desert `gallery.look`), at the camera of `LOOK`, beside `LOOK`. A camera whose match is weak or fails is still the view's camera; what its picture is not a target for is listed in `world/layout.json` under `differences`.

C16. Rooms that break (the planning test reported 11:17 PM MT; `planning/research/spikes/breaking-splat-rooms/RESULTS.md`; corrected 11:55 PM MT against that file, after three writers found my first wording loose). No trick reaches the pass mark of 7, by the tester's own eye from still frames. Best: dust drawn as splats (6) and the swap of the room for an "after" room under a dust front (6, with its two half-covered frames at 7). Not "6 to 7". Pieces cut out of the splat room scored 3 to 4. MEASURED cost in software: each trick 5.3 to 6.6 s a frame against 6.2 to 6.5 s for the plain room at 960x540; a second splat mesh over the same 500,000 splats 11.75 s (not a second room; a second room file was not tried and is UNKNOWN); the swap strip a median of 11.7 s a frame at 1920x1080. Limits: a 500,000 splat sample room only, no motion judged, nothing on a Quest 3. `KIT-DESIGN.md` section 12 now carries this paragraph.

C17. `kit/PROGRESS.md` headings and lines that other files may name: `KIT-DESIGN.md` section 18, the `kit/PROGRESS.md` line.

## kit_agents_writer (`AGENTS.md`, both)

- C1 (one id), C2 (the Desert count of pending pictures and the id range), C5, C10 (under Sound), C11, C12, C13.
- The line on `references/drafts/final-set/` is right as it stands (sheets only); keep it.
- Under Never, add one line from C13: never start from a kit that says draft or sits under `planning/kit-draft/`.
- Check every `kit/PROGRESS.md` heading and Status line you name against C17, and every review state against `not reached`, `waiting`, `approved`. Change your wording to match the list; the core writer adds what is missing there.
- Report: the lines changed, and any heading you name that C17 does not have.

## kit_core_writer (`kit/00-README.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, `kit/CLOCK.json`, `kit/addenda/README.md`, both)

- C1 in 00 and PROGRESS (the settled list in "From planning" follows section 8, SP1 to the last, with the new points).
- C2 in the Desert vocabulary row and anywhere a range or count of pictures is given.
- C3: PROGRESS "From planning" no longer lists layout points as still open. Replace that line with: the World Layout is ruled; the rulings are settled points and `world/layout.json`; the rulings files are `planning/<Project> - World Layout Rulings.md`.
- C5 in 10 ("Things only you decide" keeps the look of the messages as his to change, with the manager's pick named) and in PROGRESS.
- C10 in 10 and PROGRESS ("Sound model" line).
- C13 in 10, "Before you start": the draft check, the four slots, and the cap as the one slot that may stay empty. The kit is final when a search for the slot marker finds nothing, or finds only the ElevenLabs cap.
- C16: replace the breaking-rooms line in PROGRESS "From planning" with the result.
- C17: add `## Blocked turns` and anything else the list has that PROGRESS lacks; keep the template's other headings.
- Spike paths in PROGRESS: the manager copies these folders into both clones under `planning/research/spikes/` before the commit: `splat-software-render`, `spark-on-iwsdk`, `torch-on-splats`, `water-on-splats`, `hero-mesh-test`, `creature-motion`, `atlas-runner`, `breaking-splat-rooms`, `world-layout`. Name only these. The Desert version may cite the water test as a Swamp test.
- Report: the lines changed.

## kit_brief_writer (`kit/01-BRIEF.md`, both, through its generator)

- C1.
- C2 in the Desert version: moment 9 cites `S12`, `S13` and `S13b`; the ending line cites `S13b` (the last view), and the falling front is `S13`.
- C4 if the Swamp version describes the flooded room's floor.
- C5 if the brief describes how the first message looks in moment 1.
- C11 under "What Brandon receives" if it says who the portfolio package goes to.
- Desert, SP14: the torch is lit at the oil lamp on the camp's map table. No line may have it lit at a brazier.
- Report: the lines changed.

## kit_subject_writer (`kit/02-SUBJECT.md`, both, through its script)

- C2: the Desert units table, the Areas row of area 9, Light by area for area 9 (night; the old picture's "warm red light on the cliff" goes), "Views no picture shows" (take out any view that `S13` or `S13b` now shows, and report the new count), "Points the pictures do not settle".
- C3: every "still open" line about the layout goes. Fold in the layout's numbers where the tables carry sizes, marked as from `world/layout.json`. Swamp set-back points: the boardwalk's broken end, the door end of the log run, the cut webs, the top of the flooded stair. Desert: the canyon is 12 m straight, one bend, then 8 m, 2.5 m wide; the camp stands about 30 m out on open sand; the hall's far door frame is 4.0 x 6.0; the oil gutter at the bridge and a covered floor channel to the right bowl; the burial chamber 6.25 x 7.5 with a ceiling of 4.2; set-back points at the darts, the bridge, the ceiling and the scorpion.
- C4: all four places in the Swamp version.
- C5 and C6 under "The pick-up messages".
- Route lengths, if given: Swamp way in 129.8 m, escape 72.6 m, the side room adds 8.2 m; Desert way in 240 m, escape 143 m. From the layout; nothing is shortened to fit the film.
- Report: the lines changed, and the new count of views no picture shows for Desert.

## kit_method_writer (`kit/03-METHOD.md`, both, through `<manager's machine>/kitgen/out/method/`)

- C1.
- C16 under "Rooms that break" and as one bullet under "Planning tests". The method that follows from it: both escapes are built as rooms swapped for an "after" state under a dust front, with tremor, mesh blocks and sand (Desert) or water (Swamp); every hero falling piece is a mesh from the start; the splats are not cut. It applies only if the manager switches `method.scenery` to splats by addendum; under the baseline the rooms are meshes and break as meshes. Say both.
- C2 in the Desert version: the fall of the tomb front cites `S13`; the last view cites `S13b`.
- C5 under "Words in the world", with the named fallback as C5 gives it. C6.
- C9.
- C7 if a group name is used.
- Report: the lines changed.

## kit_look_writer (`kit/04-LOOK.md`, `kit/06-ASSETS.md`, both)

- C1 in both files.
- C2 in the Desert versions: the id range in 04; the sources left out of frame (the old `S13` line goes; add what `S13` and `S13b` leave out, if anything); the pictures table in 06 with both new rows, their sizes and full paths; one line that the old `S13` is retired and stays in `references/drafts/`.
- C12 in 06 (the line now says "by addendum" only).
- C9 in 06.
- C5 in 04 where the look of the messages belongs (the `messages` diagnostic view row stays), and the study pictures' folder in 06.
- 06, "Settled differences": add what each picture is not a target for, from the layout's `differences`, one line each, and say `world/layout.json` wins if the two lists differ. Swamp nine lines, Desert fourteen, both in the layout files now. Desert `S13b`: the camp stands as `S01` and the layout have it (about 30 m out, its things in the mirror order of `S13b`, since the last view looks at the camp from behind); `S13b` is the target for the night, the stars, the canyon mouth and the lamp's glow.
- Desert 04: SP14 (the torch is lit at the camp lamp; the ramp brazier is lit by the walker; the bridge's far bowls are fed by the oil gutter) and SP17.
- C7: your names stand. Check the meanings in section 11 against your text.
- Report: the lines changed.

## kit_architecture_writer (`kit/05-ARCHITECTURE.md`, both)

- The Desert folder block must not show water or wading. Desert's shared look is materials, light, fire, dust, sand; moving is walking and the set-back.
- C14 and C15.
- C9, C8 if either is named.
- Desert: the sun disc rides in a canvas satchel on the walker's left hip (SP15).
- Startup checks: `world.layout.sha256` and `world.inventory.sha256` are checked beside the pictures' hashes.
- C13 where the file says what fails startup: a `quality.hours` that is not a number fails; an `elevenlabs.cap` that is not a number does not.
- Report: the lines changed.

## kit_quality_writer (`kit/07-QUALITY-BAR.md`, `kit/09-QA-GAUNTLET.md`, both)

- C1 in both files.
- C8 in 09.
- "No tool can be lost", Desert: the pry bar in the gears is not lost. It comes free once the far door of the key room has lifted and locked open, and the walker takes it back (SP16). The sun disc stays in the slab by design (SP15) and is not a lost tool.
- C11 where the package is named.
- C2: the Desert judged pictures of `escape` are `S12`, `S13` and `S13b`.
- C15: the compare still "from the camera of `LOOK`" is the view `<unit>.look`.
- C5: the R8 reading test names the look; C6.
- Desert 07, the brazier lines: check them against SP14 and SP17.
- C4 if the Swamp version checks the flooded room's floor.
- Report: the lines changed.

## kit_build_order_writer (`kit/08-BUILD-ORDER.md`, both, through its generator)

- Swamp carried-light test and spider test: as `kit/03-METHOD.md` has them (the lantern in the trunks' shadow on the boardwalk plus one bay of the log run built ahead; the spider on a plain floor lit like its hall). Cite it; drop the plain dark stone test room.
- C11: the portfolio package.
- C10: cite `kit/12-SOUND.md`, 5. Spending for the model pick; say plainly that only the model test is bought before his pick.
- C5: the rough cut and the Phase 2 messages test show floating words; the reading test sets the size.
- C13 under "Before Phase 0, in every task" and in Phase 0: the draft check and the four slots. Phase 0 also checks `world.layout.sha256` and `world.inventory.sha256`.
- C16 where Phase 3 or 4 tests the escape.
- An unanswered Review stop 1 leaves only the full-film recording waiting; say the same as `AGENTS.md`, Waits.
- Report: the lines changed.

## kit_sound_writer (`kit/12-SOUND.md`, both; `sound/cues.json` is copied by the manager)

- The Desert cue words are fixed in the planning file and the kit copy (done by the manager, 11:43 PM MT): A15 "Blade machinery"; M18 "Blade swings past", "A great bronze half-moon blade through air, on its chains."; M19 "Blade chains groan"; E07 "A tall gold statue tips off its plinth and crashes. The gallery."; E09 "Blades fall"; U03 "Blade, scorpion and darts."; P19 "Gold scorpion jewel lifted from the coins". No count, length or credit changed. Take the "found at planning" disagreement note out of Desert 12-SOUND, fix "the bridge and axes" to "the bridge and blades", and fix any row you quote.
- C1 in the Desert version (three ids).
- C6, with C5 as its reason, in place of "depends on the message look".
- C9 in 7. Music. C10 in 5. Spending (it is yours; check the two retry keys).
- Report: the lines changed.

## kit_config_writer (`config/showcase.json`, both)

- C1: every `settled` id becomes `SP<n>`; add the new points with their words from section 8 (Swamp SP14 to SP16 and the layout line; Desert SP13 to SP19 and the layout line). Swamp SP15 as C4 has it. Every `from` says whose ruling it is: "the manager's ruling (Dec 1, 2026)" with what it follows. Take out "pending Brandon's last look (keysPendingWords)" from `from` on points that do not rest on a pending picture; nothing may read as Brandon having approved the plan, the settled points or the scene pictures.
- C2: Desert `keysPending.S13` replaced, `S13b` added, `units.escape.pending` is `S12`, `S13`, `S13b`. Full sha256 from the files.
- C3: `world.layout.sha256` (Swamp `040a7149f5b2c5e534b7fa8eb1e7dddd22ec6d97596c78d449eae22efe3b0ce1`, changed 11:56 PM MT, see C24; it was `164953ca…`; Desert `b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8`), `world.stillOpen` empty with its note rewritten, `world.note` rewritten (the layout is delivered and ruled). `mix.rooms` sizes from the layout files. `danger` set-back points from the layout's `obstacles`. Desert: the escape's running speed is 2.6 m/s (the layout's `totals_note`); the camera keys for `S13` and `S13b` in the layout file are `13a` and `13b`.
- C5: `messages.look` and its note. C6 as a note under `messages` or `elevenlabs.order`.
- C7: `look.lightGroups` and the note.
- C8: drop `film.loopSeconds`.
- C10: `elevenlabs.callRetries` 1; the model-pick note.
- C15: add `boardwalk.look` (Swamp) and `gallery.look` (Desert).
- `elevenlabs.order` in Desert: "the bridge and blades" (the Sound List's words changed). Desert `sound/cues.json` changed (words only); if the config carries its sha256, it is now `92be7677ae77679e6c2a73166a1969c6e46d37a6d04836b5cf6c1af7b01c19ee`.
- Check after: valid JSON; exactly five slots; every id in `units.*.pending` is in `keysPending`; every `keysPending` file exists with that sha256.
- Report: the keys changed.

## Added 11:55 PM MT, after the first reports (for every writer whose file is named)

C18. The length of the walk (config, `kit/01-BRIEF.md`, `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md`, `kit/09-QA-GAUNTLET.md`, `kit/08-BUILD-ORDER.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`). "Nothing about its length is measured yet" is no longer true. Three things, kept apart (`KIT-DESIGN.md` section 11, `walk`, has the same words):
- `walk.routeMinutesEstimate` 22: the outline's estimate of an unhurried first walk. STATED, not a measurement.
- `walk.measured`: what `world/layout.json` gives, MEASURED from its path points at `walk.walkSpeedMps` (and `walk.wadeSpeedMps` in water), with the layout maker's planned stops, which are choices and not measurements. Keys: `wayInM`, `wayInSeconds`, `escapeM`, `escapeSeconds`, `wholeSeconds`, `sideRoomM`; Swamp also `wadedM` and `boatLegM`; Desert also `escapeRunSeconds`. Swamp: 129.8 m in (36.3 waded), 267 s; escape on foot 72.6 m (42.6 waded), 95 s; whole 362 s (6:02); side room 8.2 m more; boat leg 36.2 m, not timed. Desert: 240 m in with the treasury (219 without), 394 s; escape 143 m, 120 s walked, 65 s at `walk.runSpeedMps`; whole 514 s (8:34) walked, 459 s (7:39) with the escape run. Check each against the layout file and its `.md` before you write it. These are the path walked without stopping to look: the shortest a full pass can be, not how long a visit is.
- `walk.minPlayMinutes` 10: the floor his 2:58 PM words set ("at least 10 or 15"). The performer's whole unhurried play of the route, every stop and the side room included, runs at least that long. Measured in Phase 2 on the blockout (the performer's first whole take, read from its input list; `npm run walk` reports the length) and again in Phase 6. If it runs short the builder shortens nothing and pads nothing: one `FOR THE MANAGER:` line, and the manager rules. The film is cut from that play (`film.maxSeconds`); nothing in the world is shortened to fit the film.
- Marked "the manager's call (Dec 1, 2026)", resting on his words.

C19. Desert, where the escape ends (SP12, reworded): the escape runs back through the gallery, the bridge, the hall of pillars, the ramp, the tomb front and the canyon, and ends at the canyon mouth, looking out over open sand to the camp lamp (`S13b`). The walk does not go on to the camp. The film's moment 1 hit in Desert is "the torch catches at the camp's oil lamp" (the brief writer's change, accepted).

C20. Desert sound words, second change (11:53 PM MT, words only, no count or credit changed): H15 "Torch catches at the camp lamp"; A07 "On your torch, from the moment it is lit at the camp."; A09 adds the two fire bowls on the far ledge of the bridge; A10 adds the oil gutter at the bridge; M28 adds the oil basin at the bridge; E13 "The carved front slumps and seals the door. Outside, in the canyon court." Desert `sound/cues.json` in the kit draft is re-copied; its sha256 was `adacd04b…` after this change and is `7747c17a33ea4ed69bb4674933c157e36a0c2d300de4ecf587df48dead265081` after the U01 and U02 rewording of 11:59 PM MT (C25). Swamp `sound/cues.json` is `10ca4a1345e5c58ddedb6fd6d773744cccf0f5c5390601523ae65398e343435e` after the same rewording. The bridge's fires play A09, A10, A11 and M28 (the sound writer's call, accepted). A01 and F01 keep "dunes".

C21. States and the draft lines (`kit/PROGRESS.md`, `kit/10-KICKOFF.md`, `AGENTS.md`, `kit/08-BUILD-ORDER.md`):
- The "Quality check:" line ends in `not reached`, `waiting` or `answered`.
- The "Build:" line of a kit that is not final reads "Build: not started. This kit is a draft and on hold." That line, and the first lines of `kit/10-KICKOFF.md`, are what "a kit that says draft" means. The manager rewrites them when the kit is made final. No other line in any kit file calls the kit a draft.
- If the before-a-start check fails: build nothing, say what is missing in one `FOR THE MANAGER:` line, end the turn. That is not a stop of the build, because no build has begun (the AGENTS writer's sentence, accepted).
- The opener's ElevenLabs line. If Brandon starts a build with no number, the manager writes this in place of the slot when the kit is made final: "ElevenLabs budget: none yet. No paid sound call, not even a test, until Brandon gives a number." The config's `elevenlabs.cap` then keeps its slot and is the only slot the search finds.

C22. The model test and Review stop 2 (`KIT-DESIGN.md` section 9 is changed to match C10): the model test goes to Brandon in the first status after it is kept, from Phase 2 once the cap holds a number. His pick of the model comes before the first pass. Review stop 2 shows the first sounds on the model he picked, one sampler a group, with the credits spent, and the model test again beside them.

C23. Brandon's words of 11:51 PM MT, "These look great!" (`KIT-DESIGN.md` section 4 has the entry and what it covers). What he had been sent one minute before: the floating-words picture and Desert picture sheet 2 with `S13` and `S13b`. It is quoted only for the look of the pick-up messages (`messages.look`, as seen by him) and for `S13` and `S13b` having been seen by him. It is not his last look, it settles no number and it does not lift the hold. `S13` and `S13b` stay in `keysPending`.

C24. Swamp `world/layout.json`, one line reworded (11:56 PM MT). Two writers found that the first line of its `rulings.changed` still read "a sunken pool about 2.0 m deep in its middle". It now reads: "The flooded room has a deep pool, about 2.0 m, with a kerb at its edge; the walker wades waist-deep beside it and does not walk into it. Where the pool lies is in the third-pass line below." No number, area, solid, camera, path or difference changed. The file's sha256 is now `040a7149f5b2c5e534b7fa8eb1e7dddd22ec6d97596c78d449eae22efe3b0ce1`; the kit draft's copy is replaced. The ledges are 1.4 m wide (the layout's solids and section 8; the rulings file's "about 1.3" was the asking figure).

C25. Rulings on the questions in the second reports (the manager's calls, Dec 1, 2026, 11:59 PM MT):
- Swamp, the crossing: the alligator never sets the walker back and never touches the walker (SP6). The crossing's only set-back is a fall off the broken end into the water beside the path, and that sets the walker back to the broken end of the boardwalk. The layout's obstacle name "The crossing (the alligator; falling in off the path)" is a name, not a rule.
- Swamp, "No tool can be lost": the crossing is waist-deep and a tool dropped there is within reach, so the crossing is not an unreachable place. The unreachable places are the deep pool of the flooded room past its kerb and the water beside the boardwalk and causeway away from the path.
- Desert, the escape's set-back: the layout gives none, and none is needed there. Each room of the escape is one obstacle, and the rising sand catching the walker sets them back to the door they came into that room by (the planner's call, kept).
- Desert, the scorpion's test view: `scorpion.test` is not the camera of `S09`. It is a view at the walker's eye height (`walk.eyeHeightM`) from the scorpion's set-back point in the gallery, looking at the scorpion where the layout has it, in the dark end bay, at the moment it comes into the torchlight. `S09`, `T-G` and `T-H` are the look targets for the animal (form, plates, gold, scale against a king's plinth), not for where it stands. The builder places the camera and records it in `kit/PROGRESS.md` under "Decisions made by the Builder".
- A test view below eye height (Swamp `roots`, `spider` and the escape's inside view stand about 0.3 m over the floor because that is where the picture's camera sits): the still at that camera is the match still, judged by R1 only. Every other critic judges the unit from the clip along the performer's path, which is at eye height. No unit is passed on a still alone.
- Swamp `escape`: `S13` is the test view, as section 6 orders them; `S14` is its second match still.
- `<unit>.look` is taken at the same tick as `<unit>.test` (the quality writer's call, accepted).
- Light groups: the camp's oil lamp (Desert) is in `fires` with a flag that it burns on arrival; it is the one fire that does. Section 11's meaning of `fires` becomes "fires in the world: lit by the walker, except the camp's oil lamp, which burns on arrival".
- Desert, the night outside (`S13`, `S13b`): there is a moon, high overhead, out of frame in both pictures. It is the thing the pale cool light on the fallen front comes from, and it is the key light of the `night` group, with the stars as its soft light. Marked "the manager's call (Dec 1, 2026)".
- Diagnostic views: section 18's eight are added to the template's four (`ids`, `albedo`, `normals`, `depth`), which stay.
- `sound/cues.json`, U01 and U02 (both projects): not bought (C6). Their descriptions are reworded by the manager so that nothing reads as a paper card; the rows stay so that the ids do not shift.
- The voice-typing note in `kit/02-SUBJECT.md` ("voice-typed; the planner's reading: axes swinging from the ceiling") stays as rewritten.

C26. What the two new Desert pictures show, for the files that describe light and air (the manager looked at both at full view, 12:02 AM MT, Dec 2; writers do not need to open them):
- `S13`, the front falls: seen from inside the slot canyon, between two dark walls. The carved front fills the end of the canyon: a cracked lintel with a carved row of stars, two seated carved kings with sun crowns, one split by a crack, the doorway between them choked with fallen blocks and sand. Pale cool light from high above lies evenly on the front; the canyon walls are nearly black; a strip of stars shows above the front. No fire, no beam, no moon in frame, no band of the galaxy. Dust rolls low over rippled sand in front of the doorway; loose blocks lie on the sand.
- `S13b`, the last view: seen from just inside the canyon mouth, its walls dark at the left and right. Open rippled sand in pale cool light. The camp: a canvas tent, crates, cans, a shovel, the folding map table with the oil lamp lit on it, an open crate with straw. The lamp is the only warm light, with a warm pool on the sand round the table. Low dunes on the horizon. The sky is full of stars with the band of the galaxy rising from the middle to the upper right. A thin drift of dust lies low at the mouth. No moon in frame.
- So for area 9 outside: "a pale beam from the upper right" is not in either picture; "a pool of light on the sand" is the lamp's warm pool in `S13b`; "the band of the galaxy" is in `S13b` and not in `S13`. The camp's place and order in `S13b` are not the target (`S01` and the layout win).

## Third round (Dec 2, 2026, 12:33 AM MT)

C27. Test views and the walker's eye (the manager's call, Dec 2, 2026; it replaces the C25 bullet that begins "A test view below eye height", and the words "match still", in every file that carries them).
- MEASURED from both layouts: the height of every picture camera against the walker's eye, which is the floor plus `walk.eyeHeightM` at the nearest point of the route. (`S14`, a compare still, is taken from the boat; its camera is stored against the sunk temple, as the layout's note says, and is not in this list.) Swamp: landing `S01` -0.06; boardwalk `S02` -0.40 (after the fourth pass, C28); `LOOK` -0.40; crossing `S03` +1.72; causeway `S04` +1.50; gate `S05` -0.58; log run `S06` -0.83; roots `S07` -1.38; spider `S08` -1.38; flooded `S09` +0.62; `S10` -0.96 (under the water); side room `S11` -0.28; heart `S12` +0.58; `S12b` -0.36; escape `S13` -1.38. Desert: camp -0.30; front 0; ramp +0.24; pillars -0.36; treasury -0.27; bridge +0.03; key room -0.12; gallery `S08` +0.37; `LOOK` -0.06; burial `S10` +1.43; `S11` -0.20; escape `S12` +0.37; `S13` 0; `S13b` 0.
- A low view is a test view whose camera stands more than 1 m below the walker's eye. There are three, all Swamp: `roots.test`, `spider.test` and `escape.test`. Each camera stands 0.28 m over the floor. Desert has none.
- A low view's test still is judged by R1 only. Each of the three units also gets a walker's still, `<unit>.walker` in `views`: the same place in plan, the same heading, the same state and the same tick as `<unit>.test`, raised to `walk.eyeHeightM` over the floor, level, `formats.captureFovDegrees` wide, at the film tier, at `formats.sceneStill`, with no picture beside it. Every critic but R1 judges the walker's still. R3's crops and the texels measure read the walker's still in place of the test still.
- Every other test view is judged by every critic, as any test view is. That includes the raised ones: Swamp `crossing.test` and `causeway.test`, Desert `burial.test`. The earlier words "burial, a raised view, R1 only" are undone.
- The words "match still" go. "Compare still" keeps the meaning `kit/07-QUALITY-BAR.md` gives it. Swamp `escape`: `S13` is the test view and `S14` is judged by its compare still.
- At a review stop every unit is shown as its test still beside its picture, as the files already say. The walker's stills are for the critics and are not added to a review stop.
- "No unit is passed on a still alone" stays.
- Files: `kit/02-SUBJECT.md` (Framing checks), `kit/04-LOOK.md`, `kit/07-QUALITY-BAR.md` (Judged views and the table), `kit/08-BUILD-ORDER.md`, `kit/PROGRESS.md` (Calls by the manager), the config (`views`, `world.note`), both projects.

C28. Swamp `world/layout.json`, fourth pass (delivered 12:28 AM MT, Dec 2; the manager looked at the re-made match sheet).
- Why: the solved camera of `S02` stood over the water at z 35.5, 5.1 m past the broken end of the boardwalk, so a still from it could not show the broken planks.
- The camera of `S02` is now held on the deck at the broken end: place [0.508, 0.55, 42.6], look-at [0.537, -0.583, 37.73], 42.72 degrees top to bottom. It stands 1.25 m over the deck, 2.0 m behind the walker's stop at the broken end, tilted down 13.1 degrees. It does not pass (MEASURED over 14 points: mean 362 px, worst 619 px, 22.7 percent of the picture's width). The still shows the broken planks across the bottom, the water, and the whole temple front small in the top third.
- The first line of `differences` now reads: "02 (does not pass, worst 619 px, 22.7 percent of width): look target only for how far the stone heads and the temple stand beyond the break, and for the length of the causeway. Held on the deck at the broken end, the broken planks lie across the bottom of the frame as the picture has them; the picture draws the temple front, the flight and the heads about 2.8 times larger than they stand from there, and the causeway about 23 m long where the layout has 16 m." The count of lines under `differences` is still 9. `rulings.changed` has 6 lines.
- sha256 is now `f2c49e455a7dc8dc24bf713d13668280407bfa0f35e43a11b6493a14fc59d5fe`. The kit draft's copy is replaced. Nothing else in the file changed (checked by a walk of both trees).
- Lengths. The unrounded sums from the path points are: way in 129.850 m, escape on foot 72.636 m, whole walk on foot 202.487 m, boat leg 36.224 m. So the way in is 129.9 m and the whole walk on foot is 202.5 m. The earlier 129.8 and 202.4 had added up rounded rows. `walk.measured.wayInM` is 129.9. No time changed.
- `boardwalk.test` stays the camera of `S02`.
- `alligator.test` is no longer the camera of `S02`. From that camera the alligator's line, which crosses the axis half a metre past the end of the deck, is hidden under the planks. `alligator.test` is a view at `walk.eyeHeightM` from the walker's stop at the broken end (the layout's path point, [0, -0.7, 40.6]), looking down at the water just past the end of the deck, at the tick the alligator glides past below with its eyes shining in the lantern. No picture is taken at this camera. `S02` and `T-F` are the look targets for the animal (form, hide, eyes, how much of it shows above the water), not for where it swims. The builder places the view and records the place and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder". This is the same rule as Desert `scorpion.test` (C29).

C29. Desert `scorpion.test` (replaces the C25 bullet "the scorpion's test view").
- The view is at `walk.eyeHeightM`, on the centre line of the gallery aisle, looking toward the burial end, 7.5 m from the scorpion, which is the distance `S09` shows it at. It is taken at the tick the scorpion has come out of the dark end bay and stands whole in the torchlight. The builder places it and records the place and the tick in `kit/PROGRESS.md` under "Decisions made by the Builder".
- Why the change: the set-back point is the gallery door from the key room (z -70.2), about 30 m from the end bay. A view from there shows the animal too small to judge.
- The set-back point itself is unchanged.
- The fight: the walker stands at the layout's path point "The scorpion fight", [0, -3.5, -96.0]. The scorpion comes out of the end bay to within striking reach of that point, not onto it. The layout's "comes out about 7 m to the middle of the aisle near z -96" is a rough figure.
- `S09`, `T-G` and `T-H` stay the look targets for the animal, not for where it stands.

C30. `KIT-DESIGN.md` section 10: Swamp's `src/world/<group>/` is "shared look: materials, light, water, fog, dust". The Swamp has dust in its shafts of light and in the escape. (`kit/05-ARCHITECTURE.md`, Swamp.)

C31. `KIT-DESIGN.md` section 12, two lines corrected to their sources:
- Water on splats, by the tester's own eye (`spikes/water-on-splats/RESULTS.md`): 7 waist-deep from above, 7 under the surface, 7 sun glitter; 6 shallow water, 6 depth tint, 6 the waterline; 5 a mesh boat; 4 the waterline zoomed in, 4 a light net on walls; the two fallbacks 4 (a static cube map) and 3 (no reflection).
- Creatures, the early test: Phase 2, a grey creature in its own hall on the blockout, through every action in `creatures` (the method writer's words, accepted); Phase 3 with its surface.

C32. `KIT-DESIGN.md` sections 7 and 20 and `kit/06-ASSETS.md`: "while the kit is a draft" becomes "before a build has started", so that no line but the two of C21 calls the kit a draft. Section 20's "under deep water" becomes the Swamp places of C25: in the deep pool of the flooded room past its kerb, in the water beside the boardwalk and the causeway away from the path. "Behind a shut door" stays.

C33. Set-back sounds (words only, 12:25 AM MT, Dec 2; no count, length or credit changed).
- Swamp U04 "Set-back, water" now reads: "The surface closes over. The flood, and a fall off the broken end of the boardwalk into the water." Desert U04 "Set-back, crushed" now reads: "Weight and dark close in. The spiked ceiling, and the rising sand in the escape."
- Swamp `sound/cues.json` is now sha256 `a25d3f274bb58f01dba3d752353277fba0fad7bb566d57b6a369db6a3b7ec863`; Desert is `392e86441589e1c8b1881448f2273332fdb6e69208bc665206aa95f0ad35aabc`. Both kit drafts' copies are replaced.
- Each entry of `danger.causes` names its cue in a new field `cue`, and `danger.returnCue` names the sound of the return. Swamp: a fall off the broken end, U04; a swinging log, U03; the spider's strike, U03; the rising water in the escape, U04; the return, U05. Desert: a dart, U03; a blade on the bridge, U03; a fall from the bridge, U05; the spiked ceiling, U04; the scorpion's strike, U03; the rising sand, U04; the return, U06.

C34. A short play holds no gate. If the performer's whole play runs under `walk.minPlayMinutes`, the `FOR THE MANAGER:` line is written, the phase's other checks decide whether the phase is done, and the build goes on. The manager answers by addendum. (`kit/08-BUILD-ORDER.md` Phase 2 and Phase 6, `kit/09-QA-GAUNTLET.md` row "The play is long enough", `kit/07-QUALITY-BAR.md` the length row.)

C35. Swamp files that quote Brandon's 11:51 PM words say what he was looking at: the floating-words picture is a Desert Tomb Expedition design study, and the look is one look for both projects. This project has no picture of it. `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md`, `kit/PROGRESS.md` and the config's `lookNote` already say so. To change: `AGENTS.md` line 38, `kit/01-BRIEF.md` line 96, `kit/03-METHOD.md` line 261, `kit/04-LOOK.md` line 39, `kit/10-KICKOFF.md` line 190.

C36. Desert `S13` and `S13b`, when Brandon saw them: first shown about 11:31 PM MT as two single pictures (STATED in the Final Picture Set file; the order of the shared pictures agrees; the history index stops at 9:24 PM so it cannot be verified from there), and shown again on sheet 2 at 11:50 PM MT. This agrees with C23.

C37. Config notes.
- Desert `world.inventory.sha256` is now `53bbcc174196d2c7ab114cdcab0e50098744aca8314b6b51e99f62b05f21d5b2` (the inventory was re-read with `S13` and `S13b`: 22 pictures, new code `P13b`).
- `walk.measured.wholeSeconds`: Swamp leaves the side room out; Desert has the treasury in. Each note says so.
- Desert `walk.measured.escapeM` is 143; the path points sum to 142.5. The layout's own figure, 143, stands; the note says so.
- Swamp `walk.measured.wayInM` is 129.9 (C28).

C38. Swamp, two lights the pictures leave out of frame, ruled (the manager's call, Dec 2, 2026, 12:27 AM MT, after looking at both pictures at full view). They are no longer "Not settled".
- `S06`, the log run: the warm orange on the near left wall and root is the walker's lantern. The small orange glow low on the left wall, 6 to 8 m in, is not built. No fire stands in the log run, as `world/layout.json` has it. `S06` is a look target only for that small glow.
- `S14`, the boat: the warm orange-pink light on the inside of the boat is the walker's lantern, in the boat with the walker and out of frame. The walker still has it: no tool can be lost.
- So nothing in the Swamp is lit by a light with no thing behind it, and the `lantern` light group covers both.
- Files: Swamp `kit/04-LOOK.md` (Sources the pictures leave out of frame), `kit/02-SUBJECT.md` (Light by area, rows 5 and 9; Points the pictures do not settle), `kit/06-ASSETS.md` if it lists them.

C39. `hands.test` (the manager's call, Dec 2, 2026, 12:35 AM MT). Two files said two things: the config had "the camera of S01, lowered", at the place the tools are picked up; `kit/02-SUBJECT.md` and `kit/07-QUALITY-BAR.md` have it in the look-sample unit. The look-sample unit wins, because it is built first and Brandon's eye is asked on the hands at Review stop 1. `hands.test` is the walker's own view, at `walk.eyeHeightM`, of both hands with the tools held up, taken in the look-sample unit on the performer's path, in that unit's light: Swamp on the boardwalk in the shadow of the trunks, where the lantern's light shows; Desert in the gallery with the torch lit. The builder places it and records the place and the tick in `kit/PROGRESS.md`. Only the config changes (`views.hands.test`).

C40. The portfolio loop stays at the camera of `LOOK` (the manager's call, Dec 2, 2026, 12:41 AM MT, on the brief writer's question).
- MEASURED: the camera of `LOOK` stands 0.40 m below the walker's eye in Swamp and 0.06 m below in Desert. Neither is a low view (C27: more than 1 m).
- The loop of the look-sample unit is taken at `<unit>.look`, as written. `LOOK` is Brandon's own pick, and the card is to stand beside it. The brief's words "seen in first person" stand; no file says "at the walker's eye height" for the loop.
- Files: none to change.


## Fourth round (Dec 2, 2026, 1:52 AM MT)

From the fourth review: 81 findings in `reviews/swamp_world_reviewer.md` (SW), `reviews/swamp_process_reviewer.md` (SP-r), `reviews/desert_world_reviewer.md` (DW) and `reviews/desert_process_reviewer.md` (DP). In this round "SP-r 4" means item 4 of the Swamp process review; "SP4" with no "-r" is still a settled point. Every entry below is the manager's call (Dec 2, 2026). Where a finding is not named below, the reviewer's fix stands as written. No new settled-point id is made in this round: these rulings live in `world/layout.json` (Swamp), `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md` and the config. Line numbers are the reviewers' and may have moved; find the words.

### Process (both projects)

C41. A cap or a model pick that arrives after a build has started (the manager's call, Dec 2, 2026). [SP-r 1, DP 1, SP-r 15, DP 11]
- One rule, written in `kit/12-SOUND.md`, 5. Spending, and cited by every other file: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes` and `elevenlabs.soundModel` change only by the manager's addendum, a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The same addendum that sets the cap sets `elevenlabs.heldForNotes`.
- `npm run sound` buys only once the config holds the number. Row 1 of `elevenlabs.order` (the model test) starts when the cap is in the config. Row 2 and on start when his pick of the model is in the config.
- A builder who gets a number or a pick typed in the build chat logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line, edits no config, buys nothing, and keeps building. Quoted words alone start no buying.
- `kit/addenda/README.md`: "Three things in this project change only here" becomes four, and the fourth is this one. "The three things above are not changed that way" becomes "the four".
- Before a build has started the manager fills the cap by an edit to the config, as now (C47).
- Files: `kit/12-SOUND.md` (5. Spending; the lines on a later cap and on the pick), `kit/08-BUILD-ORDER.md` (Phase 2 step 9; Phase 5, "A cap that arrives later"; After the review), `kit/05-ARCHITECTURE.md` (what the build never tunes; the `sound` row), `kit/addenda/README.md`, `AGENTS.md` where it speaks of the pick, the config (`elevenlabs.heldForNotesNote`, `elevenlabs.soundModelNote`, `elevenlabs.capNote`).

C42. A missing or changed pending picture does not stop the program (the manager's call, Dec 2, 2026). [DP 2]
- Startup fails loudly for a picture of `keys` that is missing or whose sha256 is not the one recorded. For a picture of `keysPending` it logs a warning, the build goes on from the rest, and the status carries one `FOR THE MANAGER:` line. This is what `AGENTS.md`, Stop conditions, already says.
- Files: `kit/05-ARCHITECTURE.md` (the startup checks), both projects.

C43. The waits with no limit, and the prompt text (the manager's call, Dec 2, 2026). [SP-r 4, DP 3, SP-r 5, DP 14]
- `kit/07-QUALITY-BAR.md` says three waits have no limit and cites `AGENTS.md`, Waits, without restating them: the quality check, the wait for his answer, and the wait after a blocked turn. The wake-up is paused only at these three.
- The prompt text holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it. `kit/08-BUILD-ORDER.md` (Phase 1), `kit/01-BRIEF.md`, `kit/10-KICKOFF.md` and `film.promptNote` say it in those words.
- `AGENTS.md`, Waits, names the prompt text as the fifth thing that can lead to the wait for his answer: Review stop 1, Review stop 3, the music file, the question asked before the final render (the resolution and the render host), and the prompt text if it is still missing. "It covers all four" becomes "all five".
- Files: `kit/07-QUALITY-BAR.md`, `AGENTS.md`, `kit/08-BUILD-ORDER.md`, `kit/01-BRIEF.md`, `kit/10-KICKOFF.md`, the config (`film.promptNote`).

C44. Review stop 1 (the manager's call, Dec 2, 2026). [SP-r 2, SP-r 3, DP 6]
- It shows two stills, as `kit/07-QUALITY-BAR.md` has it: `<look-sample unit>.look` beside `LOOK`, and `<look-sample unit>.test` beside its scene picture. Swamp: `boardwalk.look` beside `LOOK`, `boardwalk.test` beside `S02`. Desert: `gallery.look` beside `LOOK`, `gallery.test` beside `S08`. Then the clip of the unit in motion and the human-motion test clip, as now.
- `review.stops[0].shows` reads: "the look-sample unit as two stills, one beside his look pick and one beside its scene picture; a clip of it in motion; the human-motion test clip (walking, looking and picking something up)".
- It is delivered only once no stand-in is left in the look-sample unit (`AGENTS.md`: a place is never a stand-in in anything Brandon is asked to judge). If a quarter of the quality hours pass first, the quality team spreads to every unit as rule 50 says, one `FOR THE MANAGER:` line says the stop is waiting on the sample, and the stop is delivered as soon as no stand-in is left, with the sample's number as it then stands.
- Files: `kit/08-BUILD-ORDER.md` (Phase 3; The three review stops), `kit/10-KICKOFF.md`, `kit/01-BRIEF.md` and `kit/PROGRESS.md` where they list what stop 1 shows, the config.

C45. Review stop 2 and what Brandon hears (the manager's call, Dec 2, 2026). [SP-r 8, DP 4, DP 5, DP 12, SP-r 7]
- `review.stops[1].shows` reads: "the whole first pass of the sound list on the model he picked, one sampler a group, with the credits spent of the cap; the model test again beside them". `holds` stays "every further paid ElevenLabs call". Every file that says "the first sounds" takes these words.
- Each file that tells him about stop 2 adds what waits there: the credits kept for his notes (`elevenlabs.heldForNotes`). By then the first pass and its remakes are bought.
- `kit/PROGRESS.md`, the Phase 5 row, takes the words of `KIT-DESIGN.md` section 9: the model test goes to him in the first status after it is kept, from Phase 2 once the cap holds a number; stop 2 shows the whole first pass on the model he picked, with the test again beside it.
- "Unlabelled" becomes "marked A and B, with no model name" in every file and in section 9 of the contract.
- `kit/03-METHOD.md`, the line on giving a mix to Brandon "at Review stop 2", cites `kit/12-SOUND.md`, 9. What Brandon hears, and drops the stop. The first mix he hears is the whole-film preview at stop 3.
- Files: the config, `kit/08-BUILD-ORDER.md`, `kit/10-KICKOFF.md`, `kit/01-BRIEF.md`, `kit/00-README.md`, `kit/12-SOUND.md`, `kit/PROGRESS.md`, `kit/03-METHOD.md`, `AGENTS.md` if it says "the first sounds" or "unlabelled".

C46. Settled points are not pending (the manager's call, Dec 2, 2026). [SP-r 6, DP 7, SW 10, DW 12, DW 18, SW 17]
- The settled points are the manager's rulings. Brandon's word changes any of them. No file says they are "pending his last look like the pictures".
- Only a point that rests on a pending picture waits for his last look, with that picture. Swamp: SP3, SP6, SP7, SP8, SP10, SP12, SP14. Desert: SP3, SP5, SP7, SP8, SP9, SP12, SP13, SP14, SP19. If a writer finds the config marks a different set, the config's `from` fields win and the writer tells the manager.
- `settled` holds the SP points and one more entry whose id is `layout`: it is not an SP point; it records the layout's rulings and its sha256. Files that count say "SP1 to SP16 and the layout entry" (Swamp) and "SP1 to SP19 and the layout entry" (Desert). The Desert `layout` entry drops "(section 7)".
- Files: `kit/02-SUBJECT.md`, `kit/06-ASSETS.md`, `kit/07-QUALITY-BAR.md`, the config (Desert `settled`), `KIT-DESIGN.md` section 11.

C47. Where his number and his words go (the manager's call, Dec 2, 2026). [DP 8]
- The slot texts in `quality.hours` and `elevenlabs.cap` stay as they are, and so do their mirrors in `kit/10-KICKOFF.md` and `kit/CLOCK.json`.
- When a slot is filled, the number alone goes there, and Brandon's words with their date go in `quality.pickedOn` and `elevenlabs.capWords`.
- Until then `quality.pickedOn` reads "Not picked yet. When quality.hours is filled, the number alone goes there and Brandon's words with their date go here." and `elevenlabs.capWords` reads "Not set yet. When elevenlabs.cap is filled, the number alone goes there and Brandon's words with their date go here."
- The start check names both: `quality.hours` must be a number and `quality.pickedOn` must hold his words with their date. A cap that is not a number does not fail the start; it means no call.
- Files: the config, `AGENTS.md` (Stop conditions), `kit/08-BUILD-ORDER.md` (before Phase 0), `kit/05-ARCHITECTURE.md` (startup), `kit/10-KICKOFF.md` if it tells the manager how to fill the slots.

C48. Phase 6: the freeze comes before Review stop 3 (the manager's call, Dec 2, 2026). [DP 17, SP-r 17]
- Steps 4 and 5 of Phase 6 change places. Step 4: the build freezes (cameras, timing, the cut and the sound; rule 52), on the commit the whole-film preview was cut from, and the freeze is logged with that commit. Step 5: Review stop 3 is delivered, made from the frozen commit: its stills are taken on it and its block names it.
- Step 3's list of what follows the recording reads "the whole-film preview, the freeze and Review stop 3". "Done when" reads "freeze logged; the `REVIEW` block of stop 3 delivered, naming the frozen commit".
- The freeze binds the teams and the critics, not Brandon. A note of his at stop 3 that changes a camera, the timing, the cut or the sound is worked as a review round; the freeze is then logged again on the new commit, and a new preview and new stills go to him.
- One line where his approval is logged: approving stop 3 ends the quality work (HOUSE-RULES 3c), and the hours left go unused. That is meant.
- The music exception stays as written.
- Files: `kit/08-BUILD-ORDER.md` (Phase 6; After the review), `kit/09-QA-GAUNTLET.md` (the stills "as shown at Review stop 3" are from the frozen commit), `kit/PROGRESS.md` (the Phase 6 row), `kit/07-QUALITY-BAR.md` if it gives the order.

C49. Small process fixes (the manager's call, Dec 2, 2026).
- "0 credits (no budget set)" everywhere; `kit/12-SOUND.md` drops "no cap set". [SP-r 9, DP 9]
- `AGENTS.md`, The floor: the QA gauntlet runs `work.gauntletPasses` passes, not "once". [SP-r 11, DP 10]
- `kit/10-KICKOFF.md`: "shown again after each round of notes", not "shown again once". [SP-r 10, DP 15]
- `kit/12-SOUND.md`: the open question of the model pick stays on the `Decision needed:` line of every status until he answers; it is not asked anew. [DP 16]
- `kit/PROGRESS.md`, Status: the "Build:" line takes one of three values, `not started`, `in progress`, `complete`. [DP 19]
- `kit/08-BUILD-ORDER.md`, the opening rule of the phases: add "except where phases run together, below". [DP 20]
- Desert: the camera of `S10` is "3.1 m over the floor" in every file. [DP 21]
- "rules 3 to 3d" is the one range (HOUSE-RULES has 3, 3a, 3b, 3c and 3d; MEASURED). [SW 19]
- "the approved or pending picture" where a file says "the approved image wins" or "against their approved pictures" of pictures that are pending. [SW 20]
- Desert has no unit called the side room. "The side room" becomes "the treasury" in `AGENTS.md`, `kit/08-BUILD-ORDER.md`, `kit/10-KICKOFF.md`, `kit/01-BRIEF.md` and `kit/05-ARCHITECTURE.md`. [DP 13]
- The Portfolio Video: `export.files` gains `portfolioVideo`, "<Project> - Portfolio Video - 1920x1080.mp4" (HOUSE-RULES 14), in both projects, and `kit/01-BRIEF.md` cites the key. [SP-r 12]
- `kit/03-METHOD.md`: `npm run audiomap` writes to `out/work/audiomap/`, and `keep` copies the map to `cut/MAP.json`. [SP-r 13]
- There is no `team` config key and none is added. [SP-r 16]

C50. Two sound questions are the manager's calls until Brandon speaks (Dec 2, 2026). [SP-r 14]
- The walker's own breath and effort: none. The live world plays no music. Each stands until he says otherwise, and `kit/12-SOUND.md` says so in place of "an open question" and "not settled".
- Both are added to `kit/10-KICKOFF.md`, Things only you decide, as calls he can change, beside the idol and the hands.
- Files: `kit/12-SOUND.md`, `kit/10-KICKOFF.md`, both projects.

C51. Test views that stand at no picture's camera (the manager's call, Dec 2, 2026). [SW 2, DW 11, DP 18]
- `beside` names the one picture a still sits next to. A view with no picture at its camera has `beside: "none"`, a list `lookTargets` of the pictures the critics read for the look of the thing, `fovDegrees: "formats.captureFovDegrees"` and `format: "formats.sceneStill"`, as `spider.walker` has.
- Swamp `alligator.test`: `lookTargets` `S02`, `T-F`. Swamp `hands.test`: `lookTargets` `T-A`, `T-B`. Desert `scorpion.test`: `lookTargets` `S09`, `T-G`, `T-H`. Desert `hands.test`: `lookTargets` `T-A`, `T-B`.
- Desert `hands.test` shows both hands "with the torch and the pry bar held up", in the config and in `kit/02-SUBJECT.md` as in `kit/07-QUALITY-BAR.md`. The sun disc is set in the door seal long before the gallery (SP15), so it is not in this still. `T-C` is judged by its still on plain grey and in the unit's clip, whose sun-disc part is taken at the tomb front: the disc taken from its satchel and set in the door seal. The builder records where each part of the hands clip is taken.
- The table of judged views in `kit/07-QUALITY-BAR.md` shows "none" under Beside for these views and names the look targets in words, as it does now for `scorpion.test`.
- Files: the config (`views`, and one line in the note of `views` or `formats` on `lookTargets`), `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md`, `kit/08-BUILD-ORDER.md` (Phase 3, the two test views), `KIT-DESIGN.md` section 6.

### The Swamp world

C52. Swamp: the layout's fifth pass (the manager's call, Dec 2, 2026, 1:20 AM MT; patched to 1:33 AM MT). [SW 1, SW 3, SW 4, SW 6, SW 9]
- `world/layout.json` was changed on the manager's rulings and is final for this draft. Its sha256 is `c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486`. The old one, `f2c49e45...`, goes from `world.layout.sha256`, from the `layout` entry of `settled`, and from any kit file that prints it. It has 11 areas, 9 lines under `differences` and 7 under `rulings.changed`.
- Changed: the spider fight is at the near end of the hall, the walker at z -16.0 and the spider at z -18.5, 2.5 m off, as picture 08 has it.
- Changed: the three logs are passed in one go (0.4 m between them is "not a place to wait"), and the set-back point of the logs is [0, 0, -0.6], "just inside the round door, on the sill, 1.0 m before the near end of the first log (z -1.6)".
- Changed: the escape has four obstacles, one for each room, and `water.caught` says when the water gets the walker (C53).
- Changed: the round door follows the walker, not a clock (C53).
- Changed: two alligators scatter in the escape (C54).
- Changed: inside, the escape keeps the last daylight (C55).
- The measured figures change (MEASURED from the path points of the new file). Way in on foot 138.9 m (was 129.9). Escape on foot 72.6 m (unchanged). Whole on foot 211.5 m (was 202.5). By boat 36.2 m. Waded on the way in 36.2 m (was 36.3). In water in the escape 42.6 m. Side room 8.2 m. Seconds at the file's speeds with the planned stops: way in 273 s, 4:33 (131 s moving and 142 s of stops; was 267 s with "125 s of walking and wading"); escape 95 s (84 s and 11 s); whole 368 s, 6:08 (was 362 s, 6:02).
- Every file that prints 129.9, 202.5, 267, 362, 6:02, 36.3, "125 s" or "2.2 m before the first log" takes the new figure or words.
- How the logs swing, from the layout's note on area 5: each log swings opposite to the one before it, about 3 s a swing on its 2.2 m ropes; 2.0 m at the walking speed is half a swing, so a walker who goes as the first log swings clear meets each next log swinging clear. The builder tunes the swing's time, phase and width, and logs it. A rope may still be cut, and a cut log drops and stays down.
- Files: the config (`world.layout.sha256`, `settled` entry `layout`, `walk.measured`, `walk.measuredNote`, `danger.causes`), `kit/02-SUBJECT.md` (the areas table, The route, How danger works, the settled table), `kit/01-BRIEF.md` and `kit/10-KICKOFF.md` where they give the length of the walk, `kit/07-QUALITY-BAR.md` (the set-back points), `kit/03-METHOD.md` and `kit/08-BUILD-ORDER.md` where they print a figure, `kit/06-ASSETS.md` (the nine difference lines), `KIT-DESIGN.md` sections 3 and 8.

C53. Swamp: the escape is four obstacles, and when the water catches (the manager's call, Dec 2, 2026). [SW 1]
- Each room of the escape is one obstacle, with its own set-back point in `world/layout.json`, area 9, `obstacles`. There are four.
- The heart, [-0.1, -1.0, -45.9]: the altar, idol in hand, and the water starts again from the burst.
- The flooded room, [0, -2.2, -38.95]: its far door, where the walker came into it, chest-deep again (y -0.8) and climbing.
- The hall of roots, [0, 0, -28.6]: the top of the flooded room stair, knee-deep again (y 0.5) and rising.
- The log run, [0, 0, -13.0]: its door from the hall, knee-deep again (y 0.5) and rising.
- The water gets the walker when it closes over his eyes. In each room it reaches a standing walker's eyes at about twice the time the room takes at the file's speeds; that is a planning number, and the builder sets the rise in each room and logs it. After a set-back the room's water starts again from its level. Outside the round door nothing catches the walker.
- The water gains on a walker who stops or turns back. The builder ties the rise to that, so that a walker who keeps moving toward the way out is not caught, however slowly he goes. This is not a race against a clock (Brandon, Dec 1, 2026, 3:23 PM MT: "it's not a video game. It's like an actual experience.").
- The round door follows the walker, not a clock: it rolls as he comes down the log run, is down to its last gap, about 0.5 m at x -1.5 to -1.0, as he reaches it, and shuts behind him once he is through. It never opens again and never shuts him in. What catches a walker who stops in the log run is the water.
- Nothing that falls in the escape lands on the walker: not a block from the roof, not a root, not a log. The builder sets where and when each falls, beside the way and never on it, keeps the way passable, and logs it. A torrent through a wall may hit the walker and push; it does not set him back.
- The short form, wherever a file names the cause in one line: "the rising water in the escape (each room is one obstacle: the heart, the flooded room, the hall of roots and the log run, each with its point in `world/layout.json`)".
- `danger.causes`: the one escape cause becomes four, each with its room in `what`, its `setBackTo` in the layout's words, `from` "world/layout.json" and cue U04.
- Files: the config (`danger.causes`, `danger.note`), `kit/02-SUBJECT.md` (How danger works; the row Flash and set-back; the escape row), `kit/07-QUALITY-BAR.md` (the set-back points and the danger measure), `kit/03-METHOD.md`, `kit/08-BUILD-ORDER.md`, `kit/09-QA-GAUNTLET.md`, `kit/12-SOUND.md` and `kit/PROGRESS.md` where they name the escape's set-back.

C54. Swamp: creatures (the manager's call, Dec 2, 2026). [SW 3, SW 8, SW 9, SW 11, SW 12]
- The spider's size. The row in `kit/02-SUBJECT.md` and `creatures.spider.size` gain: "Settled (SP4), from `world/layout.json`: body 1.2 m across, leg span about 2.6 m."
- The spider after a set-back, in the layout's words: the walker is set back to the cut webs, [0, 0, -25.6]. The spider is whole again, back up in the webs, and drops again a beat after the walker's return: not under 1 s, set and logged by the builder. Hits landed before do not count. What was cut stays cut. The fight itself is 9.6 m back up the hall, the walker at z -16.0 and the spider at z -18.5.
- Two alligators in the escape: the big one and one more, the two pairs of eyes of picture `S14`. They scatter from the wave in the water of the crossing as the boat passes (cue C05). The 3 or 4 dark shapes in the wave are logs and wreckage, not animals. On the way in there is one, the big one. `creatures.alligator.howMany` reads "one on the way in (areas 1, 2 and 2a); two in the escape: the big one and one more". The sentence "There is one big alligator" gains "on the way in", and the point about the dark shapes in the list of points the pictures do not settle is closed with this ruling.
- Bats. They live in the vault of the hall of roots. They burst out once, from over the near end of the hall, at the walker's first cut into the hanging roots there (the path stop at z -14.6) or when he passes z -17.0, whichever comes first (cue L11), and leave through the roof holes. After that one bat now and then crosses high up, in the hall of roots or the log run (cue L12). Real size, dark, never lit as a thing of their own; they never touch the walker. How many, their paths and the timing are the builder's, logged. `creatures.small` bats: `area` "6 (and one now and then in 5)", `does` in these words.
- Things under the water. In the crossing, two or three times as the walker wades (cue C06): a swirl or a line of ripples that passes close by his legs, and under it a dark shape that is never seen whole. It is never the alligator and never touches hard enough to move him. What it is stays unnamed on purpose. Where and when are the builder's, logged. `creatures.small`, things under the water: `does` in these words, and "what they are is not settled" goes.
- Both are added to the numbered points `kit/02-SUBJECT.md` hands to the builder.
- Fireflies are glow, not lights: each is a small bright point that lights nothing round it, so none belongs to a light group. `kit/07-QUALITY-BAR.md` says so where it asks that every light belongs to one group of `look.lightGroups`.
- Files: the config (`creatures`), `kit/02-SUBJECT.md` (Creatures; How danger works; Points the pictures do not settle; the builder's points), `kit/07-QUALITY-BAR.md`, `kit/03-METHOD.md` (The creatures) if it says where the spider or the bats start.

C55. Swamp: small world fixes (the manager's call, Dec 2, 2026). [SW 4, SW 5, SW 7, SW 13 to SW 16, SW 18, SW 21, SW 22]
- The light of the escape. Inside, in areas 8 to 5, the light is the last daylight through the roof holes, as `S13` shows it, paler than on the way in; its group is `openings`. From the round door out it is dusk. This reverses the line of `kit/04-LOOK.md` that lit the inside of the escape with dusk light. Row 9 of Light by area in `kit/02-SUBJECT.md` takes the same words and loses "no ruling".
- The boardwalk is 21 m long in all: 1.2 m wide for the first 6.4 m, and 1.4 m wide from the first bend to the break. The two "ESTIMATED" widths in the areas table each say which run they mean.
- `S13` and the round door. The differences in `kit/06-ASSETS.md` and `kit/02-SUBJECT.md` carry the layout's line: `S13` is not a target for the camera height or for where the round door is; the picture shows the door at the end of the hall, the door is at the gate, behind that camera, and the glare of the closing door is seen from the log run. `kit/04-LOOK.md` and `kit/02-SUBJECT.md` stop describing that glare as seen in the hall.
- `kit/02-SUBJECT.md` lists nine difference lines, as the layout and `kit/06-ASSETS.md` do.
- The row Flash and set-back names area 2a with 5, 6 and 9.
- "A fire" goes from the lists of light sources in `kit/02-SUBJECT.md`: no fire stands anywhere in this world but the lantern (C38). `kit/04-LOOK.md` says what its `fires` diagnostic shows in this project: the layout's `fires` key holds the sun shafts, so the diagnostic shows which shafts are on.
- The old words "UNKNOWN (not settled)" go from rows 5 and 9 of Light by area, where C38 ruled.
- One wording for `S06` in `kit/02-SUBJECT.md`, `kit/04-LOOK.md` and `kit/06-ASSETS.md`, the one `kit/06-ASSETS.md` has now: "`S06`: not a target for the small orange glow low on the left wall of the log run, 6 to 8 m in. That glow is not built, and no fire stands in the log run."
- `kit/04-LOOK.md` cites a heading that is on the citation list of section 18, not "The pending pictures".
- The stone disc and the machete. The disc is carried in two hands, and the machete is needed twice on the way: at the thick vines on the causeway and at the vines on the door. The walker sets the disc down within reach, on the stone, while the machete works, and picks it up again. `hands.items.disc.ridesAt` reads "none: carried in two hands from the crossing to the gate; set down within reach while the machete works at the causeway vines and at the door, and picked up again". While the walker cuts within reach of a disc he has set down, its dropped words wait; the count of `messages.dropSeconds` starts when the cutting ends. The performer does it this way in the film.
- `units.hands.what` matches the unit's row in `kit/02-SUBJECT.md`: it names the stone disc and the idol in the hand, and the pick-up messages.
- Each entry of `messages.neededLater` gains `returnsTo`: "on the ground in front of the walker, within reach", since the stone disc and the idol have no place to ride. `messages.neededLaterNote` says "at its returnsTo". This gives the two projects' configs one shape (C63).
- The lines in `kit/02-SUBJECT.md` and `kit/07-QUALITY-BAR.md` that say a thing that cannot be reached is "back where it rides on the walker" say it comes back at its `returnsTo`: the machete in its sheath, the lantern on its belt hook, the stone disc and the idol on the ground in front of the walker, within reach.
- Files: `kit/02-SUBJECT.md`, `kit/04-LOOK.md`, `kit/06-ASSETS.md`, `kit/03-METHOD.md` (The hands and the tools; the performer), `kit/07-QUALITY-BAR.md` (the hands clip, if it lists the disc), the config (`hands.items.disc`, `hands.bothHandsFree`, `messages.note`, `units.hands.what`).

### The Desert world

The Desert `world/layout.json` is not edited in this round. Its sha256 stays `b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8`. Every point below is read from it or is a ruling that lives in `kit/02-SUBJECT.md` and the config.

C56. Desert: the treasury's size (the manager's call, Dec 2, 2026). [DW 1]
- "Settled (SP4), from `world/layout.json`: 6 m long (away from the hall), 5 m wide, 2.6 m high." The row had length and width the wrong way round.
- Files: `kit/02-SUBJECT.md` (the areas table, row 4a).

C57. Desert: the torch's wall holders (the manager's call, Dec 2, 2026). [DW 2]
- The outline Brandon read says: "Every room has iron wall holders: set the torch in one and it stays lit there, leaving that hand free to turn, pull and pick things up. Take it back when you move on." His answer to the outlines, Dec 1, 2026, 3:29 PM MT: "Your plans sound awesome! Everything looks good to me." `world/layout.json` places no holder, and no picture shows one.
- The builder places them and logs each one in `kit/PROGRESS.md` under "Decisions made by the Builder": at least one in every inside room (areas 3, 4, 4a, 5 on each ledge, 6, 7 and 8), beside the way and within reach, and one within reach of each stop where both hands are wanted.
- There are two such stops. The door seal of the tomb front (area 2, the stop at [0, -0.1, 1.1]): an iron stake with a ring, the dig's own, driven into the sand of the drift beside the door, so nothing is fixed to the carved front. The sarcophagus lid (area 8, the stop at [-1.312, -3.0, -110.25]; the nearest wall is about 1.8 m off): a standing iron holder on the platform beside the box.
- A holder is plain black iron, empty, and of the make of the wall-torch brackets of its room; where a room has wall torches it may be one more bracket of the same row. It is small and never a feature. A torch set in one stays lit and lights from there.
- The pictures show no holder. That is a settled difference: a fault that asks for a holder to be taken out because no picture shows it is declined [quality-bar.md, rule 45], since the holders are a choice of the outline he read.
- `hands.items.torch.ridesAt` and `hands.bothHandsFree` say where the holders are in these words, in short: "an iron holder: at least one in every inside room, one at the door seal and one at the sarcophagus; the builder places them".
- Files: the config (`hands`), `kit/02-SUBJECT.md` (What the walker can do; a new line under Settled differences; the builder's points), `kit/03-METHOD.md` (The hands and the tools), `kit/06-ASSETS.md` (the manager's differences, C61), `kit/07-QUALITY-BAR.md` (the hands clip already sets the torch in a holder).

C58. Desert: where the key rides, and the mask's hand (the manager's call, Dec 2, 2026). [DW 3, DW 17]
- The key rides in the canvas satchel on the left hip, which has been empty since the sun disc was set in the door seal. `hands.items.key.ridesAt` reads "the canvas satchel on the left hip, empty since the sun disc was set in the door seal". The walker has both hands for the pry bar and the torch through the gallery and takes the key out at the lock.
- The mask is carried in the main hand to the end and has no place to ride: `hands.items.mask.hand` is "main".
- Files: the config (`hands.items`), `kit/02-SUBJECT.md` (the tools table and the paragraph under What the walker can do), `kit/03-METHOD.md` if it says the key is carried in the hand.

C59. Desert: the key room and its set-back (the manager's call, Dec 2, 2026). [DW 4]
- The room, from `world/layout.json`: the entry slab hangs at z -65.85 and travels 2.2 m down; the far door slab hangs at z -70.15 and travels 2.0 m; the spike tips are 2.4 m over the floor at rest (the slab's underside at 3.0 m); the pedestal stands at [-0.6, -3.0, -68.0] and the gears at [-2.875, -2.1, -69.0] in the recess of the left wall.
- Taking the key drops both slabs shut and starts the ceiling down. Jamming the pry bar into the gears stops the ceiling and lifts both slabs, which lock open. The ceiling slab stays where it stopped. Then the pry bar comes free and the walker takes it back (SP16). Both doors stand open from then on, in the escape too.
- The ceiling gets the walker when the spike tips reach his eyes: 0.75 m of travel for a walker standing at `walk.eyeHeightM`. In a headset the eyes are where the head really is.
- The builder sets how fast the ceiling comes down and logs it. The planning number is about 20 s from the key lifted to the catch for a standing walker.
- After a ceiling set-back the walker stands at the layout's point, [0, -3.5, -65.0], the key room door on the far ledge side, and the room is as he first found it: both slabs up, the ceiling at rest, the key back on the pedestal, the gears free. Wall torches he lit stay lit. The pry bar is back on his belt loop. The trap starts when the key is taken again. This is the one case where a thing taken does not stay taken, and `kit/02-SUBJECT.md` says so beside its rule.
- `S07` shows the slab 0.7 m down with the far door shut: the last moment before the catch. `keyroom.test` is taken in that state. The film's performer jams the gears about then, with the tips just above his eyes; the seconds before it are his (he looks up, tries the far door, finds the gears), and they are set in the cue sheet of Phase 1. The layout's 5 s at the gears is the jamming itself.
- Files: `kit/02-SUBJECT.md` (How danger works; the key room rows), the config (`danger.causes` for the ceiling, its `note`), `kit/07-QUALITY-BAR.md` (the `keyroom` row and the still's state), `kit/03-METHOD.md` (the performer, if it times the key room).

C60. Desert: what brings the scorpion out (the manager's call, Dec 2, 2026). [DW 5]
- It comes out of the dark end bay when the torch on right pillar 7 is lit or the walker passes that pillar (z -94.85), whichever comes first. The fight is at the layout's point, [0, -3.5, -96.0].
- After a set-back the walker is at the layout's point, the gallery door from the key room, [0, -3.5, -70.2]. The scorpion is whole again, back in the dark end bay, and comes out when the walker next passes z -94.85. Hits landed before do not count. Torches he lit stay lit.
- `creatures.scorpion.does[0]` reads "comes out of the dark end bay when the torch on right pillar 7 is lit or the walker passes it (z -94.85), whichever comes first".
- Files: the config (`creatures.scorpion`), `kit/02-SUBJECT.md` (Creatures; How danger works; the gallery row), `kit/03-METHOD.md` (The creatures) if it says when it comes out.

C61. Desert: light through openings, by the hour, and three lights the pictures leave out of frame (the manager's call, Dec 2, 2026, after looking at `S03`, `S06` and `S12` at full view). [DW 6, DW 7, DW 8]
- What an opening lets in follows the hour. On the way in it is the day's last light, group `openings`. In the escape it is night, and `kit/04-LOOK.md` already rules a moon high overhead as the key light of the group `night`.
- So in the escape the sun shaft of the hall of pillars and the mirror beam are gone. The roof hole lets in a pale cool shaft of moonlight, nearly straight down, weak beside the fires; its group is `night` and its thing is the roof hole. The doorway at the top of the ramp gives only pale cool light at the threshold. The words "gone or is pale moonlight" go.
- `S03`, the ramp. The pale shafts are daylight through the tomb doorway at the top of the ramp, behind the walker, falling through the dust onto the raised stone: group `openings`, on the way in only. The doorway is 1.2 m wide and 3.2 m high and is the ramp's one opening (SP17). `S03` draws them from the upper right, where the ramp has no opening: it is not a target for where they enter.
- `S06`, the bridge. The dusty light above the far door is the light of the two fire bowls on hanging dust and on their own smoke, thrown back by the gilded surround: group `fires`. The room has no opening, and no shaft from above is built.
- `S12`, the escape inside. The bright haze in the doorway at the key-room end of the gallery is dust lit by the key room's two wall torches and by the gallery's torches: group `fires`. No other light stands in that doorway.
- The treasury's glints are gold catching the torch, never lights of their own, as `kit/04-LOOK.md` has it; `kit/02-SUBJECT.md` takes that line and drops "not settled" and "no ruling".
- `kit/06-ASSETS.md`, Settled differences, gains after the list from the layout, in the form the Swamp file has: "More differences are rulings of the manager (Dec 2, 2026), not lines of `world/layout.json`:" and then one line each. "`S03`: not a target for where the pale shafts enter. They are daylight through the doorway at the top of the ramp, behind the walker." "`S06`: not a target for a shaft of light from above the far door. That light is the fire bowls' on dust and smoke; no opening is built." "`S12`: not a target for a light of its own in the far doorway. The haze is dust in torchlight." "Every picture: not a target for the torch's holders, which no picture shows (C57)."
- Files: `kit/04-LOOK.md` (3. The light: the escape line and the line on sources out of frame), `kit/02-SUBJECT.md` (Light by area rows 3, 4, 4a, 5 and 9; Points the pictures do not settle), `kit/06-ASSETS.md`, `kit/07-QUALITY-BAR.md` if it lists a light with no group.

C62. Desert: the escape, room by room (the manager's call, Dec 2, 2026). [DW 9, DW 10]
- Each room of the escape is one obstacle. A walker who is caught is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus. The layout gives no `obstacle_start` for area 9; the points are read from its escape path and its doors.
- The burial chamber: [-1.312, -3.0, -111.125], beside the sarcophagus where the mask was lifted, mask in hand; the collapse starts again from the first shudder.
- The gallery: [0, -3.5, -104.5], the doorway from the burial chamber.
- The key room: [0, -3.5, -71.0], its far door on the gallery side. Both its doors stand open and the ceiling slab stays where it stopped (C59). The sand can catch the walker there as in any room. The key room is added to SP12 and to the row of the collapse.
- The bridge room: [0, -3.5, -65.0], the doorway on the far ledge, with the bridge whole again.
- The hall of pillars: [0, -3.5, -53.0], its far door.
- The ramp: [0, -3.5, -28.0], its foot.
- The sand gets the walker when it closes over his eyes. It gains on a walker who stops or turns back; a walker who keeps moving toward the way out is never caught, however slowly he goes. A standing walker has about 20 s in any room: a planning number, and the builder sets the rise for each room and logs it. After a set-back the room's sand starts again from where it stood when he came into the room. This is not a race against a clock (Brandon, Dec 1, 2026, 3:23 PM MT: "it's not a video game. It's like an actual experience.").
- The bridge room is the one room where sand cannot rise under the walker on the span. The four blades fall into the shaft before the walker reaches each; the builder sets when, and logs it; no blade strikes in the escape. The span breaks away piece by piece from the far-ledge end, behind the walker as he crosses. What gets a walker who stops or turns back on the span is the stone going from under him: a fall (cue U05). On either ledge the sand catches as in any room (cue U04).
- Nothing that falls in the escape lands on the walker: not a king, a column, a ceiling block or a blade. The builder picks which columns of the hall come down and where each thing lands, keeps the aisle passable, and logs it. Kings fall across the aisle as `S12` shows, and the way round them stays open.
- The tomb front follows the walker, not a clock: it falls in and chokes the doorway as he gets out, and it never shuts him in. Outside the doorway nothing catches the walker.
- The short form, wherever a file names the cause in one line: "the rising sand in the escape (each room is one obstacle; the walker is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus)".
- `danger.causes`: the one escape cause becomes six, one for each room, as in the Swamp config (C53): each has its room in `what` ("the rising sand in the escape: the burial chamber" and so on), unit `escape`, its `setBackTo` (the point above and its words), `from` "the manager's ruling (Dec 2, 2026), read from the escape path and the doors of world/layout.json", and cue U04. A seventh escape cause is added: "the bridge breaking away under a walker who stops or turns back on it in the escape", unit `escape`, set back to the doorway on the far ledge, [0, -3.5, -65.0], with the bridge whole again, cue U05. No new key is made. `danger.note` says the escape's points are read from the layout's escape path and doors, since the layout gives area 9 no `obstacle_start`.
- Files: the config (`danger`, `settled` SP12), `kit/02-SUBJECT.md` (How danger works; the row of the collapse; the settled table), `kit/03-METHOD.md` (where it tells the escape's set-back), `kit/07-QUALITY-BAR.md` (the set-back points and the danger measure), `kit/08-BUILD-ORDER.md`, `kit/09-QA-GAUNTLET.md`, `kit/12-SOUND.md` and `kit/PROGRESS.md` where they name the escape's set-back.

C63. Desert: small world fixes (the manager's call, Dec 2, 2026). [DW 13 to DW 16, DW 19 to DW 21]
- A thing that cannot be reached comes back at its `returnsTo` after `messages.returnSeconds`. The torch: the walker's other hand, lit if it was lit. The pry bar: the loop on the belt. The sun disc and the key: the satchel on the left hip. The mask: on the ground in front of the walker, within reach, since it has no place to ride. Each entry of `messages.neededLater` gains `returnsTo`, and `messages.neededLaterNote` says "at its returnsTo". The two lines in `kit/02-SUBJECT.md` and `kit/07-QUALITY-BAR.md` that say "back where it rides on the walker" take these words.
- `kit/02-SUBJECT.md`, The pick-up messages, gains "Pick up the key." and "Pick up the mask."
- `units.hands.what` matches the unit's row in `kit/02-SUBJECT.md`: every grip, the key and the mask in the hand, and the pick-up messages.
- The row Pick-up messages gains its Settled note: the look is floating words (`messages.look`), and what stays shut until all three things are taken is the door seal (`messages.wayForward`), not the way out of the camp.
- Three more cells gain a Settled note beside their old words: how the pry bar comes back (SP16), how the far door of the hall opens (the layout: two leaves slide apart into the wall), and the torch lit at the camp lamp (SP14).
- The rows of SP15 and SP16 and the line under Points the pictures do not settle take the config's `from`: "made while the kit was written, about 11:16 PM MT". The row of SP13 keeps "STATED in the Scene Round 1 brief".
- `kit/07-QUALITY-BAR.md`: `LOOK` is in `references/approved/` with `MANIFEST.sha256` "from the day the kit is made final"; until then it is in `references/drafts/`, as `kit/06-ASSETS.md` and `keys.LOOK` say.
- The last view. `S13b` is seen from 6 m inside the canyon mouth, the camera `13b` of the layout; the walk ends at the mouth itself. `kit/02-SUBJECT.md` and `kit/04-LOOK.md` use these words, and the compare still of `S13b` is taken from the camera, not from the walk's last point.
- Scarabs are a builder's point, like the Swamp's bats: in the treasury and the burial chamber (cue C02), real size, dark and shining, a few at a time; they sit still until the light reaches them, then run for cracks and under things, and never go onto the walker. How many, where and when are the builder's, logged. `creatures.small` scarabs take these words.
- Files: the config (`messages`, `units.hands.what`, `creatures.small`), `kit/02-SUBJECT.md`, `kit/04-LOOK.md`, `kit/07-QUALITY-BAR.md`.


### After the writers' fourth-round reports (Dec 2, 2026, 2:16 AM MT)

Nine of the eleven writers had reported when this was written; the points below are the ones they put to the manager. Every entry is the manager's call (Dec 2, 2026). A writer's own call that is not named here stands as written.

C64. The mix is first heard at Review stop 3 (the manager's call, Dec 2, 2026). [the sound, core and method writers]
- At Review stop 2 Brandon hears single sounds: one sampler a group, each sound on its own. How a sound sounds stays UNKNOWN until he has heard it there (the model test, earlier).
- The first mix he hears is the whole-film preview at Review stop 3 (C45). The numbers of `mix` are starting numbers, kept by measurement, and his ear settles them at Review stop 3. A note of his on a level at any other time is worked as a note.
- `mix.note` reads "... these are kept by measurement and settled by Brandon's ear at Review stop 3, in the whole-film preview, the first mix he hears." `kit/12-SOUND.md`, 8. In the world, the Levels line, takes the same words.
- `kit/10-KICKOFF.md`: "How loud things sit against each other" moves from the row of stop 2 to the row of stop 3.
- Files: the config (`mix.note`), `kit/12-SOUND.md`, `kit/10-KICKOFF.md`, `KIT-DESIGN.md` sections 11 and 16.

C65. Desert: cue H19 keeps its name (the manager's call, Dec 2, 2026). [the sound writer]
- `sound/cues.json` is not edited, so its sha256 stands. H19 is named "Torch set into a wall holder" and its sound is wood into iron. The one sound serves every holder of C57: a holder on a wall, the stake at the door seal and the standing holder at the sarcophagus.
- `kit/12-SOUND.md` says "set into an iron holder" and, where it names the cue, says that the cue's name speaks of a wall holder and the one sound serves all three.
- Files: `kit/12-SOUND.md` (Desert).

C66. The model pick has its own key (the manager's call, Dec 2, 2026). [the architecture writer]
- `elevenlabs.soundModel` holds the manager's proposal until Brandon picks, so a program cannot tell a proposal from his pick by that key.
- New key `elevenlabs.soundModelWords`. Until he picks it reads "Not picked yet. When Brandon picks the model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum." After his pick it holds his words with their date.
- `npm run sound` buys row 2 and on of `elevenlabs.order` only when `elevenlabs.soundModelWords` no longer begins "Not picked yet." The model test (row 1) needs only the cap as a number.
- The four keys of C41 are five: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords`. Every file that lists the four lists the five.
- Before a build has started the manager fills it by an edit to the config, as with the cap (C47).
- Files: the config (`elevenlabs.soundModelWords`, `elevenlabs.soundModelNote`), `kit/12-SOUND.md` (5. Spending), `kit/05-ARCHITECTURE.md` (what the build never tunes; the `sound` rule), `kit/08-BUILD-ORDER.md` (Phase 5), `kit/addenda/README.md`, `kit/PROGRESS.md`, `kit/10-KICKOFF.md` if it lists the keys, `AGENTS.md` (Sound), `KIT-DESIGN.md` sections 3 and 11.

C67. The three walker's stills have look targets too (the manager's call, Dec 2, 2026; amended 2:19 AM MT). [the architecture writer; amended on the config writer's own lists, which the architecture and quality writers reported]
- `KIT-DESIGN.md` section 6 stands: every view whose `beside` is "none" has a list `lookTargets`. For a `.walker` view the list is its unit's pictures, as the config already had them when this was first ruled: `roots.walker`: `S07`, `S08`; `spider.walker`: `S08`, `T-E`; `escape.walker`: `S13`, `S14`. The first id in each list is the picture the unit's test view sits beside. The critics read them for the look of the place and of the thing in it, not for the camera.
- As first written at 2:16 AM MT this entry gave one id each (`S07`; `S08`; `S13`). That was written without reading the config, which held the fuller lists by 2:18 AM MT. The config's lists stand: they give the critics the spider's own sheet (`T-E`) for a still that shows the spider from the walker's height, which the one-id lists did not.
- The start check: a view whose `beside` is "none" has a `lookTargets` list that is not empty, and each id in it is in `keys` or `keysPending`.
- Files: the config (`views`, Swamp; no change from what it holds), `kit/05-ARCHITECTURE.md` (startup; the `views` row), `kit/07-QUALITY-BAR.md` (the line on the low views, Swamp: the lists as the config has them).

C68. The escape rule is tested three ways (the manager's call, Dec 2, 2026). [the architecture writer's offer; the quality and method writers' calls]
- `kit/05-ARCHITECTURE.md`, Tests, gains the test, in the words `kit/09-QA-GAUNTLET.md` and `kit/03-METHOD.md` now use. In every room of the escape: a walker who stops is caught and set back to that room's point; a walker who turns back is caught and set back to that room's point; a walker who keeps moving toward the way out at a quarter of the speed the config gives for where he is (`walk.walkSpeedMps`, or `walk.wadeSpeedMps` in water) is not caught and is never shut in.
- Desert, on the span of the bridge: a walker who stops or turns back falls with the stone and is set back to the doorway on the far ledge (C62).
- A walker who stops and is never caught is a fault, and so is a moving walker who is caught.
- The Desert has no water and its config has no `walk.wadeSpeedMps`: the Desert test names `walk.walkSpeedMps` only (the architecture writer's correction, accepted).
- Files: `kit/05-ARCHITECTURE.md`, both projects.

C69. Swamp: the layout's line on who the water catches (the manager's call, Dec 2, 2026). [the quality, method and build-order writers]
- `world/layout.json`, area 9, `water.caught`, says: "A walker who keeps moving at this file's speeds is never caught." C53 is wider: a walker who keeps moving toward the way out is not caught, however slowly he goes. C53 is the rule to build. The layout's sentence is true under it and is left as it is, so the layout's sha256 stands.
- `kit/02-SUBJECT.md`, How danger works, says so in one line, so no builder reads the layout's sentence as the limit.
- Files: `kit/02-SUBJECT.md` (Swamp).

C70. Desert: the camera of `S10` (the manager's call, Dec 2, 2026). [the look writer]
- "3.1 m over the floor" stands in every kit file, the list of the layout's lines in `kit/06-ASSETS.md` included. The layout's prose says "about 3"; its camera is 3.08 m over the floor (MEASURED from the camera and the floor it gives). The layout is not edited.

C71. Desert: what the group `night` means (the manager's call, Dec 2, 2026). [the look and method writers]
- `night` is the light of the night in the escape. Outside it is the moon high overhead, out of frame in both `S13` and `S13b`, with the stars as its soft light. Inside it is the moon's light through an opening `world/layout.json` gives: the roof hole of the hall of pillars and the doorway at the top of the ramp (C61).
- `look.note` and `KIT-DESIGN.md` section 11 take these words in place of "the outside light of the escape".
- Files: the config (`look.note`, Desert), `KIT-DESIGN.md` section 11.

C72. A unit with no picture at its camera, at Review stop 3 (the manager's call, Dec 2, 2026). [the build-order writer's call, changed]
- Such a unit (Swamp `alligator` and `hands`; Desert `scorpion` and `hands`) is shown as its still with its look targets beside it, marked "look targets: what this was made from", not as a camera match. It is not shown alone: Brandon judges the animal and the hands against the sheets he was shown.
- Files: `kit/08-BUILD-ORDER.md` (Phase 6, "Brandon receives").

C73. Numbers with no config key (the manager's call, Dec 2, 2026). [the core and build-order writers]
- The 7.5 m of `scorpion.test` is in `views` (`scorpion.test`, `camera`), in words; a file that prints it cites that entry. The 0.28 m of the three low views is MEASURED from the cameras of `world/layout.json`; a file that prints it cites the layout. Neither is a number the build tunes, and no key is made for either.

C74. Calls of the writers that are confirmed (Dec 2, 2026).
- The brief writer: Desert, the ending is seen from the canyon mouth, where the walk ends; `S13b` shows the same view from the layout's camera `13b`, a little way inside the mouth.
- The architecture writer: "the escape's clock" goes from the state; the state holds how far the water or sand has risen in each room and how far the round door, the temple or the cave-in has come. The check of `quality.pickedOn` fails while its text begins "Not picked yet."
- The method writer: the rise of the water or sand is stepped on the fixed clock from where the walker is, and written into the take; falling pieces likewise.
- The quality writer: fireflies are switched off with the lights for the draw with every source off; "No tool can be lost" also drops each thing of `messages.neededLater`.
- The look writer: the fourth of the manager's differences in the Desert `kit/06-ASSETS.md` cites `kit/02-SUBJECT.md`, What the walker can do, for the holders.
- The build-order writer: a missing or changed pending picture in Phase 0 is a warning and one line to the manager (C42); `BUILD COMPLETE` waits for both cuts (C43).
- The core writer: the row of stop 3 in `kit/10-KICKOFF.md` says approving it ends the quality work and the hours left go unused.

C75. The gauntlet names the key of the model pick (the manager's call, Dec 2, 2026, 2:19 AM MT). [the quality writer]
- `kit/09-QA-GAUNTLET.md`, both projects, The film, sound and card: "only the model test was bought before he picked the sound model" names the key, as `kit/07-QUALITY-BAR.md` does: only the model test was bought before `elevenlabs.soundModelWords` held his words.
- Files: `kit/09-QA-GAUNTLET.md`, both projects.

## Fifth round (Dec 2, 2026, 3:04 AM MT)

From the fifth check: the four reports in `reviews5/`. In the square brackets below SW5 is `swamp_world_reviewer.md`, SP5 is `swamp_process_reviewer.md`, DW5 is `desert_world_reviewer.md` and DP5 is `desert_process_reviewer.md`; N1, N2 and so on are that report's new findings.

Counts as the reviewers reported them: 81 old findings, of which 78 FIXED, 1 PARTLY, 2 RULED and 0 NOT FIXED; 25 new findings (7, 4, 5 and 9), of which 0 STOPS A BUILD, 12 MISLEADS and 13 WORDING.

Every finding was read against the files of both projects before it was ruled; most findings one reviewer made for one project were in both. Every entry is the manager's call (Dec 2, 2026). A kit file prints no entry number and names none of the manager's working papers: where a line needs a source it says "the manager's call (Dec 2, 2026)".

C76. The escape test, in one wording in every file. [SW5 N2, SP5 N1, DW5 N2, DP5 N1]
- The rule stands as it is: a walker who keeps moving toward the way out is never caught, however slowly he goes; one who stops or turns back is caught and set back.
- The test, in every file that tells it, is three scripted walkers in each room of the escape. One stops: he is caught and set back to that room's point. One turns back: he is caught and set back to that room's point. One keeps moving toward the way out at a quarter of `walk.walkSpeedMps` (Swamp: a quarter of `walk.wadeSpeedMps` where he is in water): he is never caught and never shut in. A walker who stops and is never caught is a fault, and so is a moving walker who is caught.
- "A quarter" is the test's number, not a number the build tunes: it stays in words and gets no config key. It does not weaken the rule. A builder who finds a slower walker caught has found a fault.
- Desert, on the span of the bridge: as C68 has it.
- Words that go: "at a slow walk" (`kit/03-METHOD.md`) and "more slowly than the layout's speeds" (`kit/07-QUALITY-BAR.md`). `kit/08-BUILD-ORDER.md` (Phase 4, the escape test) and `kit/09-QA-GAUNTLET.md` (row 7) gain the three walkers with the speed. The Desert `kit/05-ARCHITECTURE.md` drops "for where he is": the Desert has one walking speed. The Swamp's keeps it.
- Files: `kit/03-METHOD.md`, `kit/07-QUALITY-BAR.md`, `kit/08-BUILD-ORDER.md`, `kit/09-QA-GAUNTLET.md`, both; `kit/05-ARCHITECTURE.md`, Desert.

C77. A unit with no picture at its camera: C72 in every file that tells what Brandon is shown. [SP5 N3, DW5 N3]
- C72 named one file. The same fact is told in others, and each takes the clause: a unit whose test view stands at no picture's camera (`beside: "none"` in `views`; Swamp `alligator` and `hands`, Desert `scorpion` and `hands`) is shown as its still beside its look targets, marked "look targets: what this was made from", not as a camera match.
- Where: `kit/07-QUALITY-BAR.md` (the Phase 6 line of what each phase delivers; the line on what Review stop 3 shows; in the Swamp also the line that the walker's stills are not added to a review stop); `kit/09-QA-GAUNTLET.md` (the line "One still of every unit at its test view beside its picture"); `kit/PROGRESS.md` (the row of Phase 6); `kit/08-BUILD-ORDER.md` (Phase 4, "Brandon receives: each unit's still beside its picture as it lands").
- `kit/10-KICKOFF.md` (step 8 of the order of things; the row of stop 3) says it in plain words, for Brandon: "Two of them, the alligator and the hands, have no picture taken from that spot. Each comes beside the pictures it was made from, marked so." Desert: "the scorpion and the hands".
- The mark is in the words that go with the pictures (the caption line of the status), never drawn on a still or on a picture (`AGENTS.md`, Blocked turns).
- `AGENTS.md` (the line "A unit is shown beside its picture, side by side and unmarked") and `kit/04-LOOK.md` (the line "At a review stop a unit is shown as its test still beside its picture") take the clause too. `kit/10-KICKOFF.md`, step 6 (Phase 4, as each lands), says it in the same plain words.
- Files: `kit/07-QUALITY-BAR.md`, `kit/09-QA-GAUNTLET.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, `kit/08-BUILD-ORDER.md`, `kit/04-LOOK.md`, `AGENTS.md`, the config (`review.stops`, stop 3, `shows`: where the mark goes), both.

C78. When Review stop 1 is delivered: one sentence, not two. [SP5, old finding 2, PARTLY; the same words are in the Desert file]
- `kit/08-BUILD-ORDER.md`, Phase 3: the first sentence still read as the old rule. It becomes: "Review stop 1 is delivered when the sample is `clear` or a quarter of the quality hours are used, whichever comes first, but never while a stand-in is left in the look-sample unit: a place is never a stand-in in anything Brandon is asked to judge." The sentences after it stay: the team spreads, the one line to the manager, the stop delivered as soon as no stand-in is left.
- Files: `kit/08-BUILD-ORDER.md`, both.

C79. The file name of the model test. [SP5 N2; the same words are in the Desert file]
- `kit/12-SOUND.md`, 9. What Brandon hears: the model test is named by `export.files.soundModelTest`. The words that name it by `export.files.soundSampler` with "Model Test" as its group go.
- Files: `kit/12-SOUND.md`, both.

C80. The walker's body has a width. [SW5 N3]
- New key `walk.bodyWidthM`: 0.4 in both projects, placed after `walk.eyeHeightM`. It is the width of the upright shape under the walker's head, from the floor to the head: walls and solid things stop it, and it is what a log, a blade, a dart, a creature's strike or a falling piece touches when a file says a thing touches, hits or lands on the walker. Water, sand and the spiked ceiling go by the eyes, as ruled before. It is the manager's starting number (Dec 2, 2026); the builder may tune it, logged, and it stays narrower than every gap the route asks the walker through.
- `walk.note` gains those words, with only the things of its own project (Swamp: a log, a strike, a falling piece; water goes by the eyes. Desert: a blade, a dart, a strike, a falling piece; sand and the spiked ceiling go by the eyes).
- `kit/02-SUBJECT.md`, The app, Moving and hands: one line with the same content. `kit/05-ARCHITECTURE.md`: the `walk` row of the config table names the body's width, and the line on the `colliders` view says the walker's shape is `walk.bodyWidthM` wide.
- Swamp, the round door: its last gap, about 0.5 m at x -1.5 to -1.0, stays at least 0.1 m wider than `walk.bodyWidthM` until the walker is through, and he goes through its middle (x -1.25). The layout's path point there, [-1.2, 0, 0], marks the gap; it is not a rail: a body 0.4 wide centred on it would touch the door's edge at x -1.0. A builder who widens the body widens the gap with it, and logs both (`kit/02-SUBJECT.md`, How danger works; `danger.note`).
- The config writer adds the key first. No other file cites it before it is there.
- Files: the config (`walk.bodyWidthM`, `walk.note`; Swamp `danger.note`), `kit/02-SUBJECT.md`, `kit/05-ARCHITECTURE.md`, both.

C81. Swamp: the three logs are passed along the side, and what counts as passable. [SW5 N1]
- CALCULATED by the manager from `world/layout.json`, not run in a build: logs 1.6 long and 0.45 thick, centres at z -2.4, -4.4 and -6.4, swinging 0.8 m to each side, 3 s there and back, each opposite to the one before; a walker at 1.3 m/s with a body 0.4 wide. On the axis no start gets through: the body is beside one log or the next for 6.0 m without a break, each log is clear of the axis for 0.97 s at a time, and 1.54 s is needed. Along a wall, with the body against it (x 1.05), the starts that get through all three make one window of 0.74 s in each 3 s; the window is 0.65 s at x 1.0, 0.49 s at x 0.9 and 0.35 s at x 0.8. With spikes 0.10 m long counted, the window against the wall is 0.57 s.
- The piers (z -7.7 to -7.2) stand 0.15 m proud of each wall just past the third log: a walker along a wall steps in there.
- The layout's sentence ("a walker who goes as the first log swings clear meets each next log swinging clear") holds for a walker along the side, not for one on the axis. The path points on the axis mark the way through the corridor. They are not a rail: the walker and the performer pass the logs along a wall.
- What counts as passable (`npm run walk`): scripted walkers start from the sill 0.1 s apart through one whole swing and walk at `walk.walkSpeedMps` without stopping along the builder's logged line. The starts that reach the far side of the third log untouched make one unbroken window of at least half a second in each swing. One more list starts outside the window, is hit, and ends on the sill. "Half a second" and "0.1 s" are the test's numbers: in words, with no config key.
- The builder tunes the swing's time, phase and width and the walker's line, each logged. A swing time far from the 3 s of a 2.2 m rope reads as false: phase, width and line come first. What stays: the logs' places, sizes and spacing, the rope length, `walk.walkSpeedMps`. A log never waits for the walker. A cut log drops, stays down and is walked round.
- The layout is not edited; its sha256 stands.
- Files: `kit/02-SUBJECT.md` (The route, area 5; Mechanisms, the spiked logs; How danger works), `kit/07-QUALITY-BAR.md` (the set-back check, the log), `kit/08-BUILD-ORDER.md` (where the log run is built and tested), the config (`danger.note`), Swamp.

C82. Things that cannot be reached; the idol and the mask come back to the hand. [SW5 N4, DP5 N3]
- The rule, in one line, in `messages.note` and in `kit/02-SUBJECT.md`: a thing cannot be reached when it rests where the walker's hand cannot get to it from the floor he is allowed on. The places a file lists are the known ones, not the whole rule.
- In the escape a thing that has gone under the rising water (Desert: the rising sand) counts as out of reach whatever the depth: nobody is asked to stop and feel for it. A thing left where the walker can no longer go (Swamp: behind the round door once it has shut, or on the stone once the boat has left; Desert: inside once the tomb front has fallen) is out of reach by the rule itself.
- The known places gain the escape. Swamp `messages.unreachable`: "in the deep pool of the flooded room past its kerb, in the water beside the boardwalk or the causeway away from the path, behind a shut door, under the water of the escape". Desert `messages.unreachable`: "down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape". Every file of a project that lists the places lists the same ones. The tests name the doors: Swamp, the round door once it has rolled shut; Desert, a dropped slab of the key room and the fallen tomb front.
- The idol (Swamp) and the mask (Desert) come back to the walker's hand, not to the ground. Their `returnsTo` becomes "the walker's hand: the hand that held it, or the other if that one is full". Why: each is carried only in the escape, where a walker who stops to pick a thing up is caught. The Swamp's stone disc stays "on the ground in front of the walker, within reach": it is carried before any water rises.
- A thing that comes back to a hand (the idol, the mask, the Desert's torch): if that hand is full it comes to the other. If both are full, what the first hand holds goes to its own `returnsTo`, or is let fall if it has none, and the thing takes that hand. It stays in the hand, with no grip asked of the walker, until that hand next closes and opens.
- After any set-back in the escape the idol or the mask is in the walker's hand, wherever it was.
- `messages.neededLaterNote`: the sentence "A thing with no place to ride comes back on the ground in front of the walker, within reach." is replaced. Swamp: "The stone disc comes back on the ground in front of the walker, within reach. The idol comes back to the walker's hand." Desert: "The mask has no place to ride and comes back to the walker's hand."
- Files: the config (`messages.unreachable`, `messages.neededLater`, `messages.neededLaterNote`, `messages.note`), `kit/02-SUBJECT.md` (The pick-up messages; How danger works, the line "The tools come back with the walker"), `kit/03-METHOD.md` (the pick-up messages, "When they show"), `kit/07-QUALITY-BAR.md` ("No tool can be lost"), `kit/09-QA-GAUNTLET.md` (row 10), both.

C83. What a set-back changes, what it puts back in the escape, and which point. [DW5 N4, DW5 N5; both projects]
- `kit/05-ARCHITECTURE.md`, The state: "changes the state in one way only" goes. A catch does three things and nothing else: the picture flashes for `danger.flashSeconds`, the walker stands at the set-back point, and the obstacle is put back as `kit/02-SUBJECT.md`, How danger works, says for it.
- In the escape a set-back puts the room back as it stood when the walker came into it on the way out: its water or sand at that level, and what falls or breaks in that room standing again, to fall again as he goes. Desert: the bridge whole, the four blades hanging again and falling into the shaft again before he reaches each. Rooms behind him stay as they are. What he did on the way in stays done.
- Which point: in the escape the walker's set-back point is the point of the room furthest toward the way out that he has come into. It is set as he passes that room's doorway going out, and it never moves back. Where he stands when he is caught does not change it: a walker who turns back through a doorway and is caught behind it is set back to the point of the room he turned back from.
- The state keeps it: in the escape, the room furthest toward the way out that the walker has come into is part of the state (`kit/05-ARCHITECTURE.md`, The state).
- Swamp: the hall of roots' point in the escape, [0, 0, -28.6], is the layout's own: the top of the flooded room stair. It stands in the doorway, 0.6 m before the hall's own box in `world/layout.json` (z -28.0 to -13.0), as the logs' point stands on the gate's sill. `kit/02-SUBJECT.md` says so in one line (the table of How danger works, or under it), and that the room is the one the state keeps, not the one a point happens to lie in. The point is not moved and the layout is not edited. (Found by the manager while checking C84 against the Swamp, 3:17 AM MT.)
- The words "after a set-back the room's water (sand) starts again from ..." stay where they are and are true under this rule. A file that tells the escape test adds what else is put back, or cites `kit/02-SUBJECT.md`, How danger works.
- Files: `kit/05-ARCHITECTURE.md` (The state), `kit/02-SUBJECT.md` (How danger works), `kit/07-QUALITY-BAR.md` (the set-back check), `kit/08-BUILD-ORDER.md` (Phase 4, the escape test), `kit/PROGRESS.md` (the decisions carried in), the config (`danger.note`), both.

C84. Desert: the key room's point in the escape. [DW5 N1]
- The point was [0, -3.5, -71.0], which is 0.8 m inside the gallery: the key room is z -70 to -66 and the gallery's door is at z -70.2. It becomes [0, -3.5, -70.0], the key room's own far door, on its line, as the other five points sit on the edge of their rooms.
- With C83 the point no longer hangs on a program telling the room from where the walker stands.
- Files: `kit/02-SUBJECT.md` (the table of How danger works), the config (`danger.causes`, the key room), Desert.

C85. Phase 5 and Review stop 2. [DP5 N2; the same words are in the Swamp file]
- `kit/08-BUILD-ORDER.md`, Phase 5, "Done when" gains: the `REVIEW` block of stop 2 delivered; or, where rows of `elevenlabs.order` wait for his cap or his pick, the stop logged as owed in `kit/PROGRESS.md`; or, with no cap, logged as `not reached`.
- `kit/08-BUILD-ORDER.md`, The three review stops, stop 2, gains: where the buying ends after Phase 5 is marked done, the block of stop 2 is delivered in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is.
- Files: `kit/08-BUILD-ORDER.md`, both.

C86. Swamp: where the walker boards. [SP5 N4]
- `kit/02-SUBJECT.md`, The route: the walker boards at point 14 of the escape's path in `world/layout.json`, "Into the boat (3 s)", 72.6 m from the idol. The layout's `boat_from_index` is 15: the first point reached by boat. The boat leg runs from point 14 to the last point, 36.2 m.
- Files: `kit/02-SUBJECT.md`, Swamp.

C87. Swamp: what the escape's 95 seconds hold. [SW5 N6]
- The figures stand: 95 s for the escape and 368 s (6:08) for the whole. They are the layout's own.
- Every file that prints them as "on foot" says what the 11 s of planned stops are: 2 s at the round door, 3 s getting into the boat, and the 6 s of the last look back, which is made from the boat. A file may add that the escape on foot alone is 89 s. It prints no other whole.
- Files: the config (`walk.measuredNote`), `kit/01-BRIEF.md`, `kit/02-SUBJECT.md`, `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, Swamp.

C88. Swamp: the second alligator in AGENTS.md. [SW5 N5]
- `AGENTS.md`, the creatures line: "one big alligator that is seen and never fought, and one more with it in the escape".
- Files: `AGENTS.md`, Swamp.

C89. Desert: the brush comes back like any tool. [DP5 N4]
- The brush can be let go, and it comes back. `messages.neededLater` gains {"thing": "brush", "dropped": "Pick up your brush.", "returnsTo": "the belt"}. It has no start message: it is on the walker's belt from the start. `messages.neededLaterNote` says that it is listed there for that reason and is treated the same way.
- `kit/02-SUBJECT.md`, The pick-up messages: the brush's words, where it comes back, and why it matters: the door seal cannot be brushed clear without it (SP10).
- The tests that say "each tool" then cover it: `kit/07-QUALITY-BAR.md` ("No tool can be lost") and `kit/09-QA-GAUNTLET.md` (row 10) add the brush to the list of where each thing comes back. `kit/03-METHOD.md` (the pick-up messages) and the `messages` row of the config table in `kit/05-ARCHITECTURE.md` name it too.
- Files: the config (`messages.neededLater`, `messages.neededLaterNote`), `kit/02-SUBJECT.md`, `kit/03-METHOD.md`, `kit/05-ARCHITECTURE.md`, `kit/07-QUALITY-BAR.md`, `kit/09-QA-GAUNTLET.md`, Desert.

C90. Five places where two files told one fact two ways. [DP5 N5, N6, N7, N8, N9; each was read in the Swamp files too]
- `kit/02-SUBJECT.md`, The pick-up messages, both: `returnsTo` is in `messages.items` and `messages.neededLater`, not in `hands.items`. The citation is put right.
- `kit/09-QA-GAUNTLET.md`, row 7, Desert: "nothing done before it is undone, but for the key room, as above".
- `kit/12-SOUND.md`, both: how a sound sounds stays UNKNOWN until Brandon has listened at Review stop 2 (the model test, earlier), and how the mix sounds stays UNKNOWN until the whole-film preview of Review stop 3.
- `AGENTS.md` (Sound) and `kit/10-KICKOFF.md`, both: the later rows wait until `elevenlabs.soundModelWords` no longer begins "Not picked yet.", which is the test the program runs. In `kit/10-KICKOFF.md`, which Brandon reads, the plain words stay and the test is added in brackets.
- `kit/08-BUILD-ORDER.md`, Phase 7, step 2, both: the question for the resolution and the render host also asks for the prompt text again if `film.promptText` still holds none. It was first asked in Phase 1.
- Files: as named.

C91. A paid model service and the licence of what it makes. [the manager, after reading a model's licence in planning; the test notes are in `planning/research/`]
- `kit/03-METHOD.md`, the paragraph on paid hero meshes, and `method.heroMeshesNote`: the addendum that switches a service on names the service and quotes the licence of its outputs. A service whose licence limits where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the licence's own words.
- No part of the build rests on a model-making service: `method.heroMeshes` is "script", and the script route carries no such limit.
- Files: `kit/03-METHOD.md`, the config (`method.heroMeshesNote`), both.

C92. Calls that are confirmed and texts that stand (Dec 2, 2026).
- The subject writer: the Desert area name "The side room (treasury)" stays where it is the layout's name of area 4a. Rulings of Dec 2 that sit under the heading "The planner's calls (Dec 1, 2026)" stay there, each line with its own source and date. The set-back points are printed in the tables of How danger works. The builder's points are numbered Point 16 and Point 17 (Desert) and Point 23 and Point 24 (Swamp).
- Swamp `kit/02-SUBJECT.md`: the two cells that keep the inventory's words with "Ruled" after them stand (the big alligator's "How many"; row 9 of Light by area). The file's rule is to keep the source's words and add the ruling. [SW5 N7]
- Desert, the blades of the bridge: read against the layout and passable as it has them. CALCULATED by the manager, not run in a build: a blade 1.5 wide swinging 1.75 m to each side on 7.45 m chains takes about 5.5 s there and back and is clear of a body 0.4 wide on the centre line for about 1.7 s on each side of each swing; the body needs 0.37 s to pass a blade; there is 1.5 m between blades to wait in. No ruling.

## Fifth round, after the writers' reports (Dec 2, 2026, 3:19 AM MT)

From what the writers reported back on the fifth fix list. Every entry is the manager's call (Dec 2, 2026).

C93. The prompt text: the test a program runs. [the build-order writer's report]
- `film.promptText` reads "asked at the rough cut" until Brandon's text is put there by the manager's addendum. His text is in when `film.promptText` no longer reads "asked at the rough cut": that is the test the program runs, as `elevenlabs.soundModelWords` is tested by its opening words.
- `film.promptNote` gains one sentence that says so. `kit/08-BUILD-ORDER.md`, Phase 7, steps 2 and 3, say "still reads "asked at the rough cut"" and "no longer reads "asked at the rough cut"" where they said "holds no text" and "holds his text". Any other file that tells when the With Prompt cut may be rendered says it the same way.
- Files: the config (`film.promptNote`), `kit/08-BUILD-ORDER.md`, both.

C94. Desert: the torch comes back to a hand by the same rule as the mask. [the config writer's and the method writer's reports]
- The torch's `returnsTo` in `messages.items` read "the walker's other hand, lit if it was lit". "Other" could be read as the hand that did not hold it, or as the hand `hands` calls other. It becomes "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit". One rule now serves every thing that comes back to a hand.
- Every Desert file that tells where the torch comes back says "to the walker's hand, lit if it was lit" and no longer "to the other hand".
- Files: the config (`messages.items`, the torch), `kit/02-SUBJECT.md`, `kit/03-METHOD.md`, `kit/07-QUALITY-BAR.md`, `kit/09-QA-GAUNTLET.md`, `kit/PROGRESS.md`, Desert.

C95. Small places the writers found, each ruled.
- Desert `danger.note`: "Each room of the escape is one obstacle: a walker who is caught is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus." becomes "Each room of the escape is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus." Which room's point a caught walker is set back to is told by the C83 sentences that follow. Any Desert file that still says a caught walker goes "to the door he came into that room by" either names the room as C83 does or cites `kit/02-SUBJECT.md`, How danger works.
- Swamp `danger.note`, the round door: the sentence is split so that the door, not the walker, is what shuts: "... is down to its last gap, about 0.5 m at x -1.5 to -1.0, as he reaches it. The gap stays at least 0.1 m wider than walk.bodyWidthM until he is through, and he goes through its middle. The door shuts behind him once he is through."
- C77 also reaches: `kit/07-QUALITY-BAR.md`, the line on two more rounds with no gain ("shows the unit beside its picture"), and `kit/09-QA-GAUNTLET.md`, the line "Every judged view ... each unit's test still at the film tier beside its picture", both. Each gains the clause for a unit whose test view stands at no picture's camera.
- C85 also reaches: `kit/PROGRESS.md`, the row of Phase 5 in the Phases table (the stop delivered, or logged as owed, or with no cap logged as `not reached`), and `kit/12-SOUND.md`, 5. Spending (where the buying ends after Phase 5 is marked done, the block of stop 2 comes in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is), both.
- C91 also reaches, in short: `kit/01-BRIEF.md`, Not in this project (the line on scenery from the pictures and a paid picture-to-model service), and `kit/10-KICKOFF.md`, Things only you decide (any spend and any sign-up), in plain words for Brandon: "If such a service limits where what it makes may be shown or used, the manager puts that limit to you in the licence's own words, and it is yours to decide." The same rule holds for scenery made from the pictures: `method.sceneryNote` and the scenery paragraph of `kit/03-METHOD.md` gain "The addendum names the service and quotes the terms for what it makes. A service whose terms limit where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the terms' own words."
- Texts that stand: `kit/02-SUBJECT.md`, `kit/05-ARCHITECTURE.md` and `kit/01-BRIEF.md` carry the look-targets clause without saying where the mark goes; `AGENTS.md`, `kit/04-LOOK.md`, `kit/08-BUILD-ORDER.md` and the config say it. The brief's "A big alligator is there from the first minute and is never fought" stands: it gives no count. `kit/08-BUILD-ORDER.md`, Phase 2 ("a tool out of reach is back after `messages.returnSeconds`") stands: it does not say where.
- The writers' own calls reported in this round are confirmed, each as its report gives it.

Added Dec 2, 2026, 3:24 AM MT, after the last two reports (the subject writer's and the quality writer's) and a reading of the Desert files for C95.

C93, one more place. `kit/08-BUILD-ORDER.md`, Phase 6, step 2 (the whole-film preview), both: "The prompt opening is in it if `film.promptText` no longer reads "asked at the rough cut"; if it still does, the preview is the Without Prompt cut and says so."

C96. Desert: the short form of the escape's cause. [the manager, reading the Desert files for C95]
- The short form read "the rising sand in the escape (each room is one obstacle; the walker is set back to the door he came into that room by on the way out, and in the burial chamber to the sarcophagus)". "That room" can be read as the room he stands in when he is caught, which is not the rule (C83). It becomes "the rising sand in the escape (each room is one obstacle, each with its point in `danger.causes`)", as the Swamp's short form names its rooms' points in `world/layout.json`.
- Where a Desert file tells the points in a sentence of its own, the sentence is "each room is one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus", and which room's point a caught walker is set back to is told by the C83 sentences or by a citation of `kit/02-SUBJECT.md`, How danger works.
- No Desert file says any longer that a walker "is set back to the door he came into that room by".
- Files, Desert: `kit/02-SUBJECT.md` (the line that gives the short form; the note in the table row on what happens to a caught walker; the bullet under the planner's calls), `kit/03-METHOD.md` (Rooms that break, the bullet on the six rooms), `kit/07-QUALITY-BAR.md` (the set-back check), `kit/08-BUILD-ORDER.md` (Phase 4, step 2), `kit/09-QA-GAUNTLET.md` (row 7), `kit/PROGRESS.md` (the settled line on the rising sand). `kit/12-SOUND.md` stands: it already names the points by `danger.causes` and cites How danger works.

C97. The escape test has one more list. [the quality writer's report]
- `kit/08-BUILD-ORDER.md`, Phase 4, step 2, both, after the three scripted walkers: "One more list turns back through a doorway into the room behind and stops there: he is caught and set back to the point of the room he turned back from, and that room is as it stood when he came into it."
- `kit/07-QUALITY-BAR.md` has this list (the quality writer's call, confirmed). `kit/05-ARCHITECTURE.md`, Tests, has the sentence. "Three scripted walkers in each room" stands: the one more list is for a doorway, not for a room.
- The tool check with both hands full is told in `kit/07-QUALITY-BAR.md` alone; `kit/05-ARCHITECTURE.md` and `kit/08-BUILD-ORDER.md`, Phase 2, name the check and do not list its lists. That stands.

C98. The Swamp's three logs: the calculated figure checked. [the manager]
- CALCULATED again by the manager at 3:24 AM MT from the layout's figures (logs 0.45 thick and 1.6 long, 2.0 m apart, swinging 0.8 m to each side in 3 s, each opposite to the one before; corridor 2.5 m wide; piers 0.15 m proud at z -7.7 to -7.2; a body `walk.bodyWidthM` wide at `walk.walkSpeedMps`), seen from above, the swing taken as a smooth one: on the axis no start gets through; on a straight line 0.9 m from the axis, which just clears the piers, the window is 0.67 s in each 3 s; along a wall with a step in before the piers it is 0.78 s; with the logs taken 0.2 m thicker for their spikes, 0.52 s and 0.62 s. Not run in a build.
- The kit's "about 0.7 s" and its pass line of half a second stand. The script and its output are kept with the contract (`calc/`).
- No file changes.

The subject writer's and the quality writer's own calls of this round are confirmed, each as its report gives it. Two flags stand as they are: the Swamp inventory's own cell for the logs ("Time your walk between them, or cut their ropes") is the inventory's text and the ruled note beside it tells the way; the walker's body shape is shown in the `colliders` view (`kit/04-LOOK.md`, 9. Diagnostic views, already says so).

## Sixth check (narrow), Dec 2, 2026: rulings written at 3:57 AM MT

The four reviewers read the fifth round's fixes and what they broke (their reports: `reviews6/`). Of the 26 findings of the fifth check 25 are FIXED and 1 is RULED. New findings: 30, none that stops a build, 13 MISLEADS, 17 WORDING, and one line seen in passing. Each is ruled below. Words in quotes are the words a file uses; a writer fits "he" or "the walker" to his own file and changes nothing else in them.

C99. The Swamp's three logs: the spikes count, the pass is a count of starts, and the figure names its line. [SW6 N1, N2, N3, N6; SP6 N7]
- CALCULATED again by the manager (`calc/logs_pass_spikes.py`, output beside it), from the layout's figures, seen from above, for a round body 0.4 m across at 1.3 m/s, the swing taken as a smooth one. Not run in a build. Bare logs: 0.67 s on a straight line 0.9 m from the axis, which just clears the piers; 0.79 s along the wall (the body against it) with a step in between z -6.6 and -7.0. With spikes that reach 0.15 m to each side (the log 0.75 m wide): 0.45 s on the straight line, 0.54 s with the step in; with the phases of logs 2 and 3 tuned, 0.50 s and 0.62 s; with the swing brought in to 0.7 m each side, 0.53 s and 0.65 s. With spikes of 0.20 m: 0.38 s and 0.47 s. With 0.25 m: 0.32 s and 0.40 s, and the log's side passes 0.025 m into the wall. With spikes on a log's two cut ends as well (0.15 m), 0.08 s and 0.12 s. A step in made at the piers themselves lets no start through (the world reviewer's figure). The inventory gives the spikes as "0.15 to 0.25 long, about 15 a log"; picture S06 shows them on the round of the log and none on its cut ends.
- A touch. "A log touches the walker when the log or one of its spikes meets the walker's shape." The spikes count.
- The log seen from above. "Seen from above, a log with its spikes is no wider than 0.75 m and no longer than 1.6 m: the spikes that point to the sides reach 0.15 m beyond the log, the short end of what `world/inventory.json` gives, and the log's two cut ends carry none, as picture `S06` shows them. This is the manager's starting shape (Dec 2, 2026); the builder may tune it, logged, as long as the logs can still be passed."
- The pass. "At least five starts in a row get through" takes the place of "one unbroken window of at least half a second in each swing". The scripted walkers start from the sill 0.1 s apart through two whole swings, not one, so that a run of starts is never cut in two by the end of the list. Five starts in a row prove a window of more than 0.4 s, and a window of half a second always shows five. "Five and 0.1 s are the test's numbers: they stay in words and have no config key." The one more walker who starts outside the run, is hit and ends on the sill stays.
- The three logs keep one swing time between them: the builder tunes the time for all three, and the phase of each.
- How far the swing may be brought in. "At full swing a log with its spikes still leaves less than `walk.bodyWidthM` at the wall, so that nobody can stand beside a log and wait."
- The printed figure. The bullet that begins "CALCULATED by the manager" reads: "CALCULATED by the manager from `world/layout.json`, not run in a build, for a round body `walk.bodyWidthM` across at `walk.walkSpeedMps`, the swing taken as a smooth one. On the axis no start gets through. With bare logs, on a straight line 0.9 m from the axis, which just clears the piers, the starts that get through make a window of about 0.7 s in each 3 s. With spikes that reach 0.15 m to each side the window is about 0.45 s on that line and about 0.55 s along the wall with a step in before the piers; tuning the phases, or bringing the swing in to 0.7 m each side, gives about 0.5 s on that line and about 0.6 s along the wall." The words "against a wall the starts that get through make a window of about 0.7 s" go.
- The line. "A walker along a wall steps in before he reaches the piers, while he is still beside the third log: by z -7.0." takes the place of "A walker along a wall steps in there."
- The fault in the check. "a walker on the logged line is stopped or turned aside by a wall or a pier" takes the place of "touches a wall or a pier". A body may run along a wall or brush a pier's face.
- The body's shape. "round, seen from above" is added where the walker's shape is told: `walk.note` and `kit/02-SUBJECT.md`, The app, both projects; `kit/05-ARCHITECTURE.md` (the `colliders` line) and the settled line in `kit/PROGRESS.md`, both projects. The same shape is used in the Desert.
- When the check is run. In Phase 2 the stand-in logs have the shape of the spiked log seen from above (0.75 m by 1.6 m), and the check is run on them. It is run again in Phase 4 when the unit `logrun` lands, on the built logs, and a change of line, phase, width or time made then is logged like the first.
- What stays from C81: the logs are passed in one go; the builder tunes the swing's time, phase and width and the walker's line, each logged, phase, width and line before time; the logs' places, sizes and spacing, the rope length and `walk.walkSpeedMps` stay; a log never waits for the walker; a cut log drops, stays down and is walked round.
- Files, Swamp: `kit/02-SUBJECT.md` (How danger works, the bullets on the logs; The app, the walker's body), `kit/05-ARCHITECTURE.md` (the logs line of Tests; the `colliders` line), `kit/07-QUALITY-BAR.md` (the row "The three logs can be passed": when, how, faults), `kit/08-BUILD-ORDER.md` (Phase 2, step 3 and Done when; Phase 4, the check run again when `logrun` lands), `kit/PROGRESS.md` (the settled lines on the logs and on the body), the config (`danger.note`, `walk.note`). Desert: `walk.note`, `kit/02-SUBJECT.md` (The app), `kit/05-ARCHITECTURE.md` (the `colliders` line), `kit/PROGRESS.md` (the settled line on the body), for "round, seen from above" only.

C100. The Swamp's round door: the last gap is a thing a walker gets through, with a test and a knob. [SW6 N5]
- MEASURED from the layout by the world reviewer: the corridor's wall face is at x -1.25 until z -1.0; the door's inner face is at z -0.3; the last gap is x -1.5 to -1.0, so its middle lies in line with the wall, and a body 0.4 m across has 0.05 m to spare on each side. Whether a person on a headset gets through at the first try: UNKNOWN.
- The words "and he goes through its middle (x -1.25)" go. In their place: "Its middle, x -1.25, lies in line with the corridor's wall: the walker steps to the side in the 0.7 m between the end of the corridor's walls (z -1.0) and the door (z -0.3). A walker who keeps heading for the gap gets through: the jamb and the door's edge may turn him, and neither stops him."
- The test, under `npm run walk`, with the escape's lists: "Scripted walkers come down the log run on straight lines 0.1 m apart across its width and, from the end of the corridor's walls, head for the middle of the gap. Every one gets through, and none comes to a stop."
- The knob: "The 0.5 m is the layout's figure. If a scripted walker comes to a stop there, the builder holds the door further open for the walker, up to 0.8 m (the door's edge no further than x -0.7), and logs the gap. The door still shuts behind him."
- One line of what is not known: "Whether a person on a headset gets through at the first try is UNKNOWN until one is used (the Quest stage)."
- What stays: the gap stays at least 0.1 m wider than `walk.bodyWidthM` until he is through; the layout's path point [-1.2, 0, 0] marks the gap and is not a rail; a builder who widens the body widens the gap with it and logs both; the door never opens again and never shuts him in.
- Files, Swamp: `kit/02-SUBJECT.md` (How danger works, the round door), the config (`danger.note`), `kit/PROGRESS.md` (the settled line on the round door), `kit/07-QUALITY-BAR.md` (the set-back row: the lists at the round door, and the fault "a scripted walker who heads for the last gap comes to a stop at the round door"), `kit/08-BUILD-ORDER.md` (Phase 4, step 2, one sentence), `kit/09-QA-GAUNTLET.md` (row 7, one clause or a citation). `kit/03-METHOD.md` stands: it cites `kit/02-SUBJECT.md` and prints no figure.

C101. The escape: when a room counts, which room is first, and what "the obstacle" means there. Both projects. [SW6 N7; DW6 N3, N4; DP6 N3, N4]
- When a room counts. "A room counts as come into when the walker passes its point going out." The sentence "It is set as he passes that room's doorway going out" becomes "It is set as he passes that room's point going out". The point is the one the table gives; where a point and a doorway are not on one line (the Swamp's hall of roots, 0.6 m apart), the point rules.
- The first room. "At the start of the escape the room is the first one, the heart" (Swamp); "the burial chamber" (Desert). The state never holds no room.
- The general rule. Where a file says a caught walker stands at the start of that one obstacle, it adds: "in the escape the obstacle is the room of his set-back point, wherever the water catches him" (Desert: "the sand"). So a walker who turned back through a doorway and is caught in the room behind stands at the point of the room he had come into, and no check marks that as wrong.
- Which room is put back. "A set-back in the escape puts the room of his set-back point back as it stood when the walker came into it on the way out" takes the place of "puts that room back".
- What is behind him. "The water of a room behind his set-back point does not catch him while he stands at or beyond that point. If he goes back past the point, it catches him as before." (Desert: "The sand".)
- Desert, a fall in the escape. "In the escape any fall into the shaft is a catch like the others: he is set back to the point the state keeps. The cause "a fall from the bridge", with its point on the near ledge, is a cause of the way in."
- The one more list of the escape test (C97) is told the same way in every file that tells the test: "For each doorway between two rooms of the escape (three here), one list passes the point of the room beyond it, turns back past that point into the room behind and stops there: he is caught and set back to the point he had passed, and that room is as it stood when he came into it." Desert: "(five here)". [SP6 N6; DP6 N7]
- Files, both: `kit/02-SUBJECT.md` (How danger works: the bullets on the escape; Swamp also the paragraph under the table), the config (`danger.note`), `kit/03-METHOD.md` (the bullet on what a set-back puts back; the early test of Phase 4 gains the doorway lists or a citation of `kit/07-QUALITY-BAR.md`, Machine checks), `kit/05-ARCHITECTURE.md` (the state; the set-back lines; Tests), `kit/07-QUALITY-BAR.md` (the set-back row: how, and its first fault), `kit/08-BUILD-ORDER.md` (Phase 4, step 2), `kit/09-QA-GAUNTLET.md` (row 7: "Each time", and the doorway lists), `kit/PROGRESS.md` (the settled line on a catch). Desert also: `kit/02-SUBJECT.md` and `danger.note` for the fall.

C102. Things that come back, and the words for a thing let go. [DW6 N1, N2; DP6 N2, N8; SW6 N4, N8]
- Desert, two full hands. The torch and the mask each come back to a hand, so "what the first hand holds goes to its own `returnsTo`" ran in a circle when the first hand held the other of the two. The rule now reads: "A thing that comes back to a hand takes the hand that held it, or the other if that one is full. If both are full, the hand that held it gives way: what it holds goes to its own `returnsTo`, or is let fall if it has none, and the thing takes that hand. If that hand holds the torch or the mask, the other hand gives way instead, in the same way, and the thing takes the other hand." Neither the torch nor the mask is ever let fall by this rule.
- Desert, the check. The lists "with both hands full" name what the hands hold, each way round. For the mask: the hand that held it holds the pry bar and the other the torch (the pry bar goes to the loop on the belt, the mask is in its own hand); the hand that held it holds the torch and the other the pry bar (the pry bar goes to the loop, the mask is in the other hand, the torch stays). For the torch: the same two lists with the mask in the torch's place. Faults: a hand holds two things; the torch or the mask is let fall; a thing that came back is in no hand.
- The Swamp's rule stands as it is: only the idol comes back to a hand there.
- Both, no words for a thing out of reach. "A thing that cannot be reached gets no dropped words, and words already showing for it go at once." So in the escape nothing asks the walker to stop for the idol or the mask.
- Both, the shut way forward. "A walker who reaches the shut way forward without a thing of `messages.items` sees its `leftBehind` words if he never picked it up. If he picked it up and let it go, he sees its `dropped` words there instead, at reading distance, in the direction of the thing." Desert adds: "The brush is needed at the same door: a walker who comes to the door seal without it sees its `dropped` words the same way."
- Both, the check of the way forward gains one list for each thing picked up and let go within reach on the way (Desert: and one for the brush), and the fault "the `leftBehind` words show for a thing that was picked up and let go, or no words show".
- Both, the check that no tool can be lost: "into every such place it can be carried to" takes the place of "into every place the walker cannot reach" and "into every such place"; and it gains the fault "dropped words show for a thing that cannot be reached".
- Files, both: the config (`messages.note`, `messages.neededLaterNote`), `kit/02-SUBJECT.md` (The pick-up messages), `kit/03-METHOD.md` (the bullets "When they show" and "A thing that cannot be reached"), `kit/07-QUALITY-BAR.md` (the rows "No tool can be lost" and "The way forward stays shut until the tools are picked up"), `kit/09-QA-GAUNTLET.md` (the rows on a dropped tool, on a tool where it cannot be reached, and on the shut way forward), `kit/08-BUILD-ORDER.md` (Phase 2, the pick-up messages test: one clause for the thing let go). Desert also `kit/PROGRESS.md` (the settled line on things that come back).

C103. Phase 5 and Review stop 2: where "owed" is written. Both projects. [SP6 N1; DP6 N1, N6]
- A stop's line under Status holds `not reached`, `waiting` or `approved` and nothing else (C85 did not say where "owed" goes). "Where Phase 5 ends while rows of `elevenlabs.order` still wait for his cap or his pick, the line of Review stop 2 under Status stays `not reached`, and one line under Open items in `kit/PROGRESS.md` says that Review stop 2 is owed and what it waits for. That line goes when the block is delivered."
- A build with no cap is that same case, not a third one. The sentence on it keeps only what is extra: "With no cap the silent events and the reason are logged as well." The words "the stop logged as owed" and "the stop is logged as `not reached`" go.
- The list of what each phase delivers names the stop: "Phase 5: ... the `REVIEW` block of stop 2 delivered, or the stop owed as `kit/08-BUILD-ORDER.md`, Phase 5, says."
- Files, both: `kit/08-BUILD-ORDER.md` (Phase 5, Done when), `kit/PROGRESS.md` (the row of Phase 5), `kit/07-QUALITY-BAR.md` (the line of Phase 5 in what each phase delivers). `kit/12-SOUND.md` and `AGENTS.md` stand.

C104. The prompt text: who puts it in. Both projects. [SP6 N2]
- C93 said the text is "put there by the manager's addendum", and the addenda list does not name it. Ruled: it is no spend and no hold, and the Builder puts it in. "When Brandon gives the text in the build chat, the Builder writes it word for word into `film.promptText`, logs it under "Notes from Brandon" in `kit/PROGRESS.md` with its date and time, and names it in one `FOR THE MANAGER:` line. If he gives it to the manager, the manager's addendum puts it there."
- Files, both: the config (`film.promptNote`: the words "until Brandon's text is put there by the manager's addendum" become "until Brandon's text is put there", followed by the two sentences above), `kit/08-BUILD-ORDER.md` (Phase 1, step 5: one clause that says what the Builder does with the answer), `kit/addenda/README.md` (one sentence after the list: `film.promptText` is not one of these). `kit/05-ARCHITECTURE.md` stands: its list of keys the build never tunes does not name `film.promptText`.

C105. A unit whose test view stands at no picture's camera: three wordings. Both projects. [SP6 N3, N4, N8]
- For the stills of the two such units of each project (Swamp `alligator.test` and `hands.test`; Desert `scorpion.test` and `hands.test`), "no picture at its camera" takes the place of "no picture beside it": the same still is shown beside its look targets at a review stop. The walker's stills of the low views keep "with no picture beside it": they are for the critics and are shown beside nothing. The general line on sizes ("a judged still with no picture beside it is made at `formats.sceneStill`") stands.
- `kit/05-ARCHITECTURE.md`, the `compare` row: "A unit's test view whose `beside` is "none" is put beside its look targets" takes the place of "A view whose `beside` is "none" is put beside its look targets". Where the project has walker's stills, the row adds: "the walker's stills are not".
- `kit/08-BUILD-ORDER.md`, Review stop 3: "the `Attached files:` line of the `REVIEW` block" takes the place of "the caption line of the status".
- One more name in the config: `export.files.unitStillLookTargets`, "<Project> - <Unit> Beside Its Look Targets <NN> - <Res>.png", with one sentence in `export.note`: it is the name for the still of a unit whose test view stands at no picture's camera.
- Files, both: `kit/02-SUBJECT.md` (the bullets on `hands.test` and on the creature's test view), `kit/07-QUALITY-BAR.md` (the two bullets on those views), `kit/08-BUILD-ORDER.md` (Phase 3, the paragraph on the two test views; Review stop 3), `kit/05-ARCHITECTURE.md` (the `compare` row), the config (the notes on the two views, where they say "no picture beside"; `export.files`, `export.note`).

C106. Small places, each ruled.
- The program's test for the model pick, two more lines [SP6 N5]: `kit/07-QUALITY-BAR.md` (the line on the ElevenLabs cap among the numbers) and `kit/09-QA-GAUNTLET.md` (the ledger line) say "no longer begins "Not picked yet."" where they said the key "holds his words" or "held his words". Both projects. `kit/07-QUALITY-BAR.md`, the line on the model test in the sound checks (Swamp line 109, Desert line 110), stands: it already gives the words the key reads until his pick.
- Desert, the key room's point in the escape [DW6 N5]: "Its far door, the door to the gallery, on the door's own line: [0, -3.5, -70.0]" takes the place of "Its far door, on the gallery side". Files: `kit/02-SUBJECT.md` (the table), `danger.causes`, `kit/PROGRESS.md` (the settled line).
- The walker's shape in `kit/PROGRESS.md` [DW6 N6], both: "It is never drawn in the world; the `colliders` view shows it." takes the place of "It is never drawn."
- The rule on a service's terms, two more places [DP6 N5], both: `kit/addenda/README.md` (the bullet on `method.scenery` and `method.heroMeshes`) and `kit/09-QA-GAUNTLET.md` (the line on an addendum that switched one on) each gain: "it names the service and quotes its terms; where the terms limit where what it makes may be shown or used, it quotes Brandon's own decision on that limit (`kit/03-METHOD.md`, Scenery from the pictures and Hero things)".
- The switch for scenery from the pictures [seen in passing by the Swamp process reviewer], both: `method.sceneryNote` said the switch comes "after Phase 3 has made the look-sample unit both ways", and `kit/08-BUILD-ORDER.md` and `kit/03-METHOD.md` say Phase 3 makes it both ways only once the switch is on. The two waited on each other. The order is the one 03 and 08 give. `method.sceneryNote` reads: "It changes only when the manager switches on splat scenery by addendum (kit/addenda/), after Brandon's own sign-up and spend for World Labs. Once it is on, Phase 3 makes the look-sample unit both ways and the manager picks by the score; until that pick is written in a second addendum, every other unit is made the baseline way." The rest of the note stands. Config only.
- The checker searches entry numbers up to C120, and the words this round takes out.
- The writers' own calls of the fifth round that the reviewers read hold, but for the `compare` row (C105).

## Sixth round, after the writers' reports (Dec 2, 2026, 4:20 AM MT)

All eight writers of this round reported (`reports6/`). The manager read every changed sentence of both drafts against the entries, and ran the checker. Two small things follow from the reports (C107, C108); the other points are ruled below and change no file.

C107. Swamp: the logs lie along the corridor, said in words. [kit_subject_writer's report]
- The subject writer read the third log's far face as z -6.625, taking the log's thickness along the corridor. MEASURED from `world/layout.json`: each log has `axis` "z" and `length` 1.6 and is "lying along the corridor"; the centres are at z -2.4, -4.4 and -6.4. So the logs reach from z -1.6 to -3.2, from z -3.6 to -5.2 and from z -5.6 to -7.2, and the piers stand at z -7.7 to -7.2. "while he is still beside the third log: by z -7.0" (C99) holds as written.
- So that no reader takes a log across the corridor, `kit/02-SUBJECT.md` of the Swamp (How danger works, the bullet on the log seen from above) gains, after its first sentence: "Each log lies along the corridor, as `world/layout.json` gives it: the 1.6 m runs along the corridor and the 0.75 m across it. The first log reaches from z -1.6 to z -3.2, the second from z -3.6 to z -5.2 and the third from z -5.6 to z -7.2."
- Files: the Swamp's `kit/02-SUBJECT.md` only. The config, `kit/PROGRESS.md` and `kit/08-BUILD-ORDER.md` cite 02 for the logs and stand.

C108. `kit/PROGRESS.md`: a settled line whose words changed in this round says so. Both projects. [kit_core_writer's report]
- The core writer stamped the logs line "changed Dec 2, 2026, 4:11 AM MT" and left the other changed settled lines with their first time alone. A settled line is a dated record: where its words changed, the line says when. Each settled line changed in this round carries "changed Dec 2, 2026, 4:11 AM MT" after its first time, in the form the logs line has. 4:11 AM MT is the clock reading of the run that changed them all; it is not read again.
- Swamp: the lines on the walker's body, the round door's last gap and a catch (the logs line has it). Desert: the lines on the walker's body, a catch, the key room's set-back point and a thing that comes back to a hand.
- Files, both: `kit/PROGRESS.md`.

Points the reports raise, ruled, no file changed:
- Desert, `messages.wayForward` names the torch, the pry bar and the sun disc, and not the brush [config, quality]. It stands. The key tells the gate on the three things of `messages.items`. The brush is on the belt from the start, the seal cannot be brushed clear without it, and `messages.note` tells its words at the door (C102). The check of the way forward follows the key and has its own list for the brush.
- Desert, the cause "the bridge breaking away under a walker who stops or turns back on it in the escape" keeps the bridge room's point, [0, -3.5, -65.0] [config, core]. It stands. A walker on the span has passed the bridge room's point and not yet the hall's, so the point the state keeps is that one. A walker who has passed the hall's point, turns back and steps off the near ledge is ruled by `danger.note` (C101) and has his own list in `kit/07-QUALITY-BAR.md`. The settled line of 1:52 AM MT in the Desert's `kit/PROGRESS.md` tells the same usual case and stands.
- The general rule at the top of How danger works in 02 does not carry the escape clause [subject]. It stands: the clause is in the bullet on the set-back point, in the same section.
- `kit/05-ARCHITECTURE.md` carries the short sentence on the doorway lists, not the long one [architecture]. It stands: 05 names the checks, and the lists are told in `kit/07-QUALITY-BAR.md`, Machine checks.
- `kit/03-METHOD.md`, the early test of Phase 4, said "the walker's shape (`walk.bodyWidthM` wide)" [architecture]. Asked of the method writer at 4:11 AM MT as an add-on and done: "(round, seen from above, and `walk.bodyWidthM` across)".
- The writers' own calls of this round hold, each read by the manager in the file: the method writer's (three more sentences of C101 in the set-back bullet; "Words already showing for a thing that cannot be reached go at once."; "The thing stays in the hand"; "a second addendum"; one sentence on the prompt text that cites `kit/08-BUILD-ORDER.md`, Phase 1); the build order writer's (the escape clause in Phase 4, step 2; the mark "(the manager's call, Dec 2, 2026)" on the new sentence of Phase 1, step 5); the quality writer's eight (among them the lists "each way round" for two full hands, and the Desert's list for a walker who steps off the near ledge where the span was); the core writer's (whole headings in citations; "the walker" for "he" in the new settled line); the config writer's (the mark on the new sentence of `export.note`); the architecture writer's and the subject writer's placements.
- The checker: two of its new lines were tuned to the entries' own forms. "It names the service and quotes its terms" opens a sentence in the addenda README, so the first letter may be a capital; the key `dropped` stands in code marks in the Desert's 03, as the entry writes it. No kit file was changed for either.
- No reviewer read the drafts after this round. In its place: the checker, and the manager's read of every changed sentence of both drafts against the entries.

## Seventh check (closing), Dec 2, 2026: rulings written at 6:23 AM MT

What was read for this round: the four reviewers' closing read of the drafts as pushed at 4:22 AM MT (`reviews7/`); Partner's check of the kit, thirteen items, received 4:37 AM MT; and two builder reads (`builder-read/`), in which one agent a project read the whole draft as a builder with no memory of the planning would, and reported where it would stop, be misled or have to guess. As the readers reported: Swamp world 2 MISLEADS, Swamp process 1, Desert world 1, Desert process 1, and 0 STOPS A BUILD; the builder reads, Swamp 1 STOPS A BUILD, 7 MISLEADS and 12 notes, Desert 1 STOPS A BUILD, 3 MISLEADS and 12 notes. The kits stay DRAFT, ON HOLD. In brackets: SW7, SP7, DW7, DP7 are the four reviewers; P1 to P13 are Partner's items; SB and DB are the builder reads. A line number is the Swamp's unless marked; writers find the words, not the line. Where an entry gives a sentence in quote marks, that sentence goes into the file as written, fitted only for "he" or "the walker" and for the project's own names.

C109. Swamp: the round door's last-gap test is told by where a list reaches the end of the corridor's walls. [SW7 N1, SP7 N1]
- The test told its lists as coming "down the log run on straight lines 0.1 m apart across its width". Not every straight line down the log run can be walked: the logs, hanging dead or fallen, and the piers stand in it. The lists are told by where they reach the end of the walls.
- `kit/02-SUBJECT.md`, `kit/07-QUALITY-BAR.md`, `kit/08-BUILD-ORDER.md`: "come down the log run on straight lines 0.1 m apart across its width and, from the end of the corridor's walls, head for" becomes "reach the end of the corridor's walls (z -1.0) at places 0.1 m apart across its width and, from there, head for".
- `kit/05-ARCHITECTURE.md`: "lists on straight lines 0.1 m apart across the log run head for the last gap" becomes "lists that reach the end of the corridor's walls at places 0.1 m apart across its width head for the last gap".
- Files: the Swamp's 02, 05, 07, 08.

C110. The doorway lists: which room is "as it stood". Both. [SW7 N2, DW7 N2]
- In the sentence on the doorway lists, "and that room is as it stood" becomes "and the room of that point is as it stood". No other sentence changes.
- The same words stand in `kit/05-ARCHITECTURE.md` (Tests), both, and in the Swamp's `kit/09-QA-GAUNTLET.md` (row 7). They change the same way.
- Files, both: `kit/05-ARCHITECTURE.md` (Tests), `kit/07-QUALITY-BAR.md` (Machine checks), `kit/08-BUILD-ORDER.md` (Phase 4); the Swamp's `kit/09-QA-GAUNTLET.md` (row 7).

C111. Desert: what "has the torch" means at the door seal. [DW7 N1]
- Both hands turn the sun disc, and the torch has no place on the walker: it stands in the iron holder at the door seal. "With the walker" has to say so.
- `messages.wayForward` becomes: "The sun disc will not turn in the door seal until the walker has the torch, the pry bar and the sun disc, each in a hand or in the place where it rides (hands.items, ridesAt). The torch standing in the iron holder at the door seal is with him."
- `kit/02-SUBJECT.md`, The pick-up messages: the same sentence, in the file's own form.
- `kit/07-QUALITY-BAR.md` and `kit/09-QA-GAUNTLET.md`: "is not with the walker" becomes "is neither in a hand nor in the place where it rides". `kit/07-QUALITY-BAR.md` gains one list for the check of the way forward: the torch stands in the holder at the door seal while both hands turn the disc; the disc turns, and no words show for the torch.
- `kit/08-BUILD-ORDER.md`: "until all are held" becomes "until all are with him, in a hand or in the place where each rides". The Swamp's 08 carries the same words and changes the same way: the lantern on its hook and the machete in its sheath are with him.
- Files: the Desert's config, 02, 07, 08, 09; the Swamp's 08.

C112. Desert `kit/PROGRESS.md`: the points that sit on a door's own line. [DP7 N1]
- "the other five points sit" becomes "the points of the gallery, the bridge room, the hall of pillars and the ramp sit". The line carries "changed Dec 2, 2026," and the clock time read when it is changed, in the form C108 gave.
- Files: the Desert's `kit/PROGRESS.md`.

C113. The length of a visit: the label is corrected, the floor becomes a named unknown with its test and its fallback. Both. [P1]
- The drafts called `walk.measured` "the path walked without stopping to look: the shortest a full pass can be". That is wrong. The layouts' times hold the layout makers' planned stops. MEASURED from the two layouts: Swamp, `wholeSeconds` 368 is 215 s of walking and wading and 153 s of planned stops, without the side room and without the boat leg; Desert, `wholeSeconds` 514 is 294 s of walking and 220 s of planned stops, with the treasury in, and 459 s with the escape run. Against `walk.minPlayMinutes` (600 s) the Swamp's figure is about 232 s short and the Desert's about 86 s short (about 141 s with the escape run).
- Gone from every file: "without stopping to look", "walked without stopping", "the shortest a full pass can be". In their place: "the layout's route at walking speed with the layout maker's planned stops and nothing more: it is not how long a visit is, and it is short of `walk.minPlayMinutes`", with the project's own split of moving and stops and its own shortfall, as above.
- A new row of `method.unknowns`, the eleventh, both projects, with the same four fields as the others. `unknown`: "A whole play of at least walk.minPlayMinutes minutes". `method`: "The performer's whole unhurried play of the route, every stop and the side room included, read from its input list" (Desert: "and the treasury included"). `earlyTest`: "Phase 2, the performer's first whole take on the blockout (npm run walk reports its length); again in Phase 6". `fallback`, Swamp: "Taken by the build itself, logged, with one FOR THE MANAGER: line: more time at what already stands. The murals of the hall of roots, the causeway heads, the pool of the flooded room with the head under, the side room with its bones and its journal, stones thrown in the water, roots and vines cut, the tree of the heart. The walker is not slowed, nothing is added and nothing is padded: a pause is never frozen. The take is made again and measured. If it is still short: one FOR THE MANAGER: line with the length, and no gate is held. A new room or a changed route is Brandon's, asked once by the manager". Desert, the same with its own list: "The map at the camp, the crates and chests pried open, the treasury, the sixteen kings, the eight gallery torches off the performer's path, the star ceiling, the gold of the burial chamber."
- `method.note` and `kit/03-METHOD.md`, The fallback chain, gain the exception: "One fallback the build takes itself, without asking: the one for the length of the play (The performer)."
- `kit/03-METHOD.md`, The performer, gains a bullet that tells the unknown, its test and its fallback, with the list above. `kit/08-BUILD-ORDER.md`, the block of Review stop 3, gives the length of the performer's whole play in minutes and seconds.
- One sentence, the same wherever the kit says what happens when the play runs short: "If it runs short, the build first takes the named fallback of `kit/03-METHOD.md`, The performer (more time at what already stands; nothing padded, the walker not slowed, nothing added), and measures again; if it is still short, one `FOR THE MANAGER:` line with the length." "A short play holds no gate" stays. Places: `AGENTS.md` (the bullet on the length of the walk), `kit/01-BRIEF.md`, `kit/02-SUBJECT.md`, `kit/05-ARCHITECTURE.md` (Tests), `kit/07-QUALITY-BAR.md` (the row on the length of the play), `kit/08-BUILD-ORDER.md` (Phase 2, step 6, and Phase 6, step 1), `kit/09-QA-GAUNTLET.md` (row 22), `kit/10-KICKOFF.md`, `kit/PROGRESS.md`, `walk.minPlayMinutesNote`.
- The manager owes Brandon the correction: at about 2:27 AM MT he was told the layouts' times were "walked without stopping to look". It goes in the morning status, in one line.
- Files, both: config (`walk.measuredNote`, `walk.minPlayMinutesNote`, `method.unknowns`, `method.note`), `AGENTS.md`, 01, 02, 03, 05, 07, 08, 09, 10, `kit/PROGRESS.md`.

C114. The hold on the final plan gets its own slot, and the start check reads it. Both. [P2]
- The draft README listed six open things and the config had five slots. Brandon's word lifting the hold had no place to be written and no check read it.
- New key in the config, right after `plan`: `hold`, with two fields. `hold.liftedWords`: "<FILL (Brandon's words, with date): his word lifting the hold on the final plan, in words that name it.>". `hold.note`: "Brandon held the final plan on Dec 1, 2026. 3:29 PM MT: \"Hold off on writing the finalize plan\". 7:06 PM MT: \"let's just hold off on the final plan so all questions have been answered\". Only his own words lift it, quoted in liftedWords with their date. A yes to the pictures, to the numbers or to the review stops is not that word. While liftedWords is open the kit is a draft and nothing starts from it (kit/08-BUILD-ORDER.md, Before Phase 0, in every task). The manager's call (Dec 2, 2026)."
- The start check requires it. `kit/08-BUILD-ORDER.md`, Before Phase 0, in every task, and Phase 0, Before step 1: `hold.liftedWords` holds his words, with the others; "these five as they read" becomes "these six as they read". `AGENTS.md`, Stop conditions, the start check: the same. `kit/09-QA-GAUNTLET.md`: "The four slots a start needs" becomes "The five slots a start needs", and `hold.liftedWords` is named among them. `kit/05-ARCHITECTURE.md`, The config: the startup failure for an open slot names `hold.liftedWords`, and the table of keys gains the row `hold`.
- `kit/10-KICKOFF.md`, Before you start: "Four open lines" becomes "Five open lines" and the hold's line is named there; "The fifth open line" becomes "The sixth open line". The opener keeps its four `<FILL` lines.
- `kit/PROGRESS.md`, Still Brandon's: a bullet for the hold, citing `hold.liftedWords`; "The first four" becomes "The first five". `kit/PROGRESS.md`, The hold: cites the key.
- The slots are now six in the config, four in `kit/10-KICKOFF.md` and one in `kit/CLOCK.json`. The draft README, `KIT-DESIGN.md` (sections 3 and 11) and the checker say so.
- Files, both: config, `AGENTS.md`, 05, 08, 09, 10, `kit/PROGRESS.md`, the draft README.

C115. The draft README, step 7: what the slot search prints. Both. [P3]
- Step 7 said the search for `<FILL` prints nothing. `kit/08-BUILD-ORDER.md` and `kit/10-KICKOFF.md` say the cap alone may stay open. Step 7 reads: the search "prints nothing, or only the ElevenLabs cap".
- Files, both: the draft README.

C116. The sound model is the manager's pick; no row waits for a pick. Both. [P4, P8]
- The drafts held rows 2 and on of `elevenlabs.order` until Brandon had picked a model by ear. That was a fourth hold, and one more question in every status. Under his words of Dec 1, 2026, 3:44 PM MT, the manager picks.
- `elevenlabs.soundModel` stays "eleven_text_to_sound_v3": the manager's pick (Dec 2, 2026). STATED in `planning/ElevenLabs Sound Effects - Model and Price Research.md`: `eleven_text_to_sound_v2` is deprecated and is removed on March 1, 2027.
- Brandon may overrule by ear. The Sound List told him "1. The model test. You listen and pick."; the manager's call changes the order of that, not his say. The manager tells him so once, in the morning status.
- The model test (row 1, both models; Swamp 420 credits for A01, C14 and M07, Desert 288 for A07, P09 and C07, at the stated price) is bought first, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, from Phase 2 on.
- The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks.
- If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on.
- If Brandon names a model: the manager's addendum sets `soundModel` and `soundModelWords`, committed together with the config change. Files already kept are remade only where he asks, from the credits of row 7; if he asks for more than those credits cover, the manager puts the cost to him once. If he names it in the build chat, the builder logs his words under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, and buys nothing more on rows 2 to 5 until the addendum; no other work waits.
- `soundModelWords` becomes: "Brandon has named no model. The first pass is bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). If Brandon names a model, its name goes in elevenlabs.soundModel and his words with their date go here, by the manager's addendum."
- The config writer rewrites to this entry: `soundModelNote`, `order` row 1 ("1. The model test (elevenlabs.modelTest), on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on elevenlabs.soundModel"), `orderNote`, `capNote` (the sentences on when rows start and on a pick typed in the build chat), `modelTest.note`, `statedPrices.note` ("the model in use" for "the proposed model"), and `review.stops`, stop 2, `shows`: "the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which".
- "Not picked yet." stays in three places only: `quality.pickedOn`, `kit/CLOCK.json`, and the line of `kit/05-ARCHITECTURE.md` that tells them. Gone everywhere: "Brandon's pick of the model", "waits for his pick", "wait for his pick", "before his pick", "after he picks", "the model he picked", "until he picks", and every other wording in which a row of buying waits on him.
- Places to follow, both: `kit/00-README.md` (Vocabulary: The model test, The cap); 01 (the sound paragraph); 05 (The config, the `sound` row of the commands, the bullet on `sound`); 06 (Music and sounds); 07 (the checks on sound and the row on stop 2); 08 (the top table, Phase 2 step 9, Phase 5 steps 1 and 2, "A cap that arrives later", Brandon receives, Done when, The three review stops item 2, After the review); 09 (the sound row); 10 ("What you will see" items 4 and 7, the stop-2 row, "One pick comes before stop 2", Steering, Things only you decide); 12 (sections 4, 5, 6 and 9); `AGENTS.md` (Never, the workspace, the sound lines); `kit/addenda/README.md`; `kit/PROGRESS.md` (the sound lines and "Asked during the build").
- The review stops are built in while his answer on them is open. The draft README says once what is rewritten if his answer differs: `review.stops` and `review.note`; `kit/08-BUILD-ORDER.md`, The three review stops and each phase's "Review stop:" line; `AGENTS.md`, Stop conditions, item 3; `kit/10-KICKOFF.md`, The three review stops; the three "Review stop" lines of `kit/PROGRESS.md`.
- Files, both: config, `AGENTS.md`, 00, 01, 05, 06, 07, 08, 09, 10, 12, `kit/addenda/README.md`, `kit/PROGRESS.md`, the draft README.

C117. The credits kept for his notes are unset until the cap is his. Both. [P5]
- `elevenlabs.heldForNotes` held 2000, a number that adds up only at a cap of 15,000, which is a proposal. It becomes the text: "Not set yet. The manager sets it with the cap: by the same edit before a build has started, by the same addendum once one has. The manager's proposal in the Sound List (Dec 1, 2026) was 2,000 at a cap of 15,000."
- `heldForNotesNote` says: it is the manager's number, not Brandon's, and not a slot; it is set in proportion to the cap he gives; while it holds no number no paid call is made, as with the cap. The limits stand: rows 1 to 5 of `order`, cap less heldForNotes; row 7, the cap.
- Wherever the kit says a paid call needs the cap as a number, it says "the cap and the credits kept for his notes, each a number" (`kit/05-ARCHITECTURE.md`, the config failures that must not fail and the bullet on `sound`; `kit/12-SOUND.md`, 5. Spending; `kit/08-BUILD-ORDER.md`, Phase 2 step 9 and Phase 5; `AGENTS.md`). Wherever a file prints 2,000 as the credits kept, it reads the key.
- Files, both: config, `AGENTS.md`, 05, 08, 12, and any other place a writer finds 2,000 as a live number.

C118. Sentences that are wrong or carry the other world's words. [P6]
- `sound/cues.json` holds no prompt text (MEASURED Dec 1, 2026: no row has a prompt field); the prompts are written in Phase 2 by `kit/12-SOUND.md`, 4. Making a sound. Both, `kit/00-README.md`: Reading order item 10, "(the sound list with every prompt)" becomes "(the sound list: every sound, its length and its stated cost; it holds no prompt text)"; the table row "What a sound is, its prompt and its stated cost" becomes "What a sound is, how long it is and its stated cost"; the Vocabulary line on a cue follows. The draft README follows.
- Shared sentences are fitted to each world. Settled point SP2 (config `settled`; 02, Settled differences): "the rising water or sand" becomes "the rising water" in the Swamp and "the rising sand" in the Desert. Unknown row 1, `method`: "(roots, vines, rubble, sand)" becomes "(roots, vines, planks, duckweed)" in the Swamp and "(rubble, sand, shards, bones)" in the Desert; its `fallback`: "more fog, dark and depth of field" stays in the Swamp and becomes "more dark, hanging dust and depth of field" in the Desert. Unknown row 7: "Rooms that break, flood and fill" becomes "Rooms that break and flood" in the Swamp and "Rooms that break and fill with sand" in the Desert; "rising water or sand as a moving surface with spray and dust" becomes "rising water as a moving surface with spray" in the Swamp and "rising sand as a moving surface with dust" in the Desert. Desert unknown row 6, `fallback`: "Shorter looks at it: partly hidden, in shadow, in water" becomes "Shorter looks at it: partly hidden, in shadow". `kit/03-METHOD.md` carries the same rows and follows (The places, its named fallback; the table of unknowns).
- Swamp, `kit/05-ARCHITECTURE.md`, the line on the `fires` key of `world/layout.json`, follows `kit/04-LOOK.md`, 9. Diagnostic views, and the layout. MEASURED from the layout: only area 1 holds a sun-shaft point, at [12, 9, 40]; the `fires` lists of areas 2, 2a, 3 and 4 are empty; the direction of the sun is the top-level key `sun`; the alligator's line is the field `line` of the solid "Alligator (wake)" under area 1.
- Files: both configs, both 00, both 02, both 03, both draft READMEs, the Swamp's 05.

C119. The first unknown can be passed only by his eye. Both. [P7]
- While no comparison pictures exist no unit is given more than 6 (`kit/07-QUALITY-BAR.md`, The critics, Until the sets exist). So the build cannot show that "Large organic places at a score of 7 or more" is met: only Brandon's word at Review stop 1 passes it.
- Unknown row 1, `earlyTest`: "Phase 3, the look-sample unit. No unit's number can pass 6 while no comparison pictures exist, so only Brandon's word at Review stop 1 passes this". Its `fallback` gains: "If he says no at Review stop 1: his notes are logged as severe faults and worked, and the stop is delivered again. The manager rules narrower views, or asks him once for paid scenery. Phase 4 goes on meanwhile".
- `kit/03-METHOD.md`, The places; `kit/07-QUALITY-BAR.md`, Until the sets exist; `kit/08-BUILD-ORDER.md`, The three review stops, item 1; `kit/10-KICKOFF.md`, The three review stops: each says the same in one or two sentences.
- Files, both: config, 03, 07, 08, 10.

C120. One question a message; nothing for him to test. Both. [P8]
- The `Decision needed:` line carries one question. A second question waits for the next status.
- `kit/08-BUILD-ORDER.md`, Phase 7, step 2, is split. First the resolution, and only if `film.finalResolution` reads "Ask before final render". Then, in a later status, the render host, with the hours and the disk space each way. The prompt text, if still open, is named there as still open and is not asked again. `kit/05-ARCHITECTURE.md` (Recording and rendering), `kit/10-KICKOFF.md` (the opener's "Render host:" line, its row in the table under the opener, "What you will see" and Things only you decide), `kit/PROGRESS.md` (Asked during the build), `kit/01-BRIEF.md` (the line on resolution and rendering) and `AGENTS.md` (the line on the final resolution, Waits, and the workspace, Render host) follow: none says the two are asked together. The opener's line reads: "Render host: Asked before the final render, after the final resolution, with the measured numbers. Cloud until then".
- His MacBook's free space is not asked. STATED in `kit/shared/HOUSE-RULES.md`, rule 9: it usually has about 150 GB free. The plan for a local render must fit in that, and says so with its own measured peak.
- `kit/09-QA-GAUNTLET.md`: "`probe` mode is there for Brandon to run." becomes "`probe` mode stays in the build for the Quest stage. Nobody is asked to run it."
- A parked unit (`kit/shared/quality-bar.md`, rule 17; `kit/07-QUALITY-BAR.md`, The critics; `kit/04-LOOK.md`, 10. The ladder): the status says in one line that the unit is parked and shows it beside its picture. The question is not put on the `Decision needed:` line; it goes on a `FOR THE MANAGER:` line. Brandon is asked once for all parked units together, at Review stop 3 or at the quality check, whichever comes first. This departs from `kit/shared/quality-bar.md`, rule 17, in one thing, when he is asked; the kit says so in those words, as the manager's call (Dec 2, 2026), and `kit/00-README.md` lists it among the departures.
- Files, both: `AGENTS.md`, 00, 01, 04, 05, 07, 08, 09, 10, `kit/PROGRESS.md`.

C121. The repo lines say which repo. Both. [P9]
- `kit/PROGRESS.md`: the line labelled "Repo is private:" becomes "Repo: public. MEASURED by the planner, Dec 2, 2026, 5:32 AM MT. It stays public while the build runs (`repo.publicNote`)."
- `repo.sharedRulesNote` begins: "The studio's shared rules, the repo studio-workflow. That repo is private (MEASURED by the planner, Dec 2, 2026): the lead reads it with Brandon's sign-in."
- Files, both: config, `kit/PROGRESS.md`.

C122. Paid tools: what each buys, what it costs, the recommendation, and $0. Both. [P10]
- The service for scenery from the pictures is named in full: World Labs Atlas. STATED in the Marble notice (https://docs.worldlabs.ai/discontinuation): World Labs Marble stops on January 8, 2027 and takes no new accounts; Atlas took its place. The planning tests ran on a vendor sample room; no room has been made with Atlas from this project's pictures.
- Terms, STATED in the Atlas terms (https://docs.atlas.worldlabs.ai/terms-of-service.md, sections 2.3 and 9.30, last updated November 10, 2026): what paid use through the developer key makes is the customer's, for any purpose; what free, trial or promotional credit makes stays World Labs' and is for personal, non-commercial use only. Prices, STATED in Atlas billing (https://docs.atlas.worldlabs.ai/billing.md): 1,000 credits to the dollar, and a monthly spend limit can be set. What Atlas itself names as weak, STATED in its best-practice guide (https://docs.atlas.worldlabs.ai/splat-best-practices.md): open spaces, sky, leaves and thin parts.
- What it buys, in words for Brandon: the look-sample place made a second way, straight from his picture, shown to him beside the built one, so he can see which is nearer the picture. Cost, the manager's arithmetic in `planning/research/Desert and Swamp - World-Making Research.md`: the room tests about $20 in all, of which the first $10 may be sign-up credit (STATED by a third party, https://charonhub.deeplearning.ai/amds-world-model-arrives/; a room made on free credit never ships); final rooms for both projects roughly $250 to $500; paid hero meshes roughly $50 to $150. The manager's recommendation: start at $0 on the baseline, and say yes to the room test only. At $0: the baseline is the method and nothing waits.
- Places: `kit/03-METHOD.md`, Scenery from the pictures and Hero things; `kit/10-KICKOFF.md`, Things only you decide; `method.sceneryNote` and unknown row 2 name World Labs Atlas and cite `kit/03-METHOD.md`, Scenery from the pictures, for the rest. `method.heroMeshesNote` and unknown row 3 name no service: they cite `kit/03-METHOD.md`, Hero things, which tells what a paid service would buy (a hero thing's shape made from its sheet, to be finished by script), the cost above, the recommendation (no: the script route, at $0) and what happens at $0 (the script route stands). No picture-to-model service is named anywhere in the kit; that stands.
- Files, both: config, 03, 10.

C123. Why Metal Cabin alone is the baseline. Both. [P11]
- `kit/03-METHOD.md`, the Starting baseline paragraph, gains: "Why Metal Cabin alone (the manager's call, Dec 2, 2026): of the studio's three builds on this stack it is the only one that took a place from reference pictures to a scored result with measured numbers. Dusk Range (Nov 28 to 30, 2026) was a capability test by one agent, with no reference pictures and no score, and VR Poker had built nothing scored when this plan was written (STATED, `planning/research/prior_webxr_builds.md`)."
- Files, both: 03.

C124. Small things. Both unless marked. [P12]
- (a) `kit/00-README.md` says: "There is no file 11. The sound file keeps the number 12 it has in the VR Poker kit."
- (b) `kit/00-README.md`, Reading order: the loose line on `kit/10-KICKOFF.md` becomes item 11 of the list: "`kit/10-KICKOFF.md`: read once, to know what Brandon was told and asked. It is for Brandon and the manager, and you do not act on it."
- (c) Two stage lines in `kit/08-BUILD-ORDER.md`. Phase 6, step 5, ends with a `FOR THE MANAGER:` line: "Stage: the build is frozen and the last deliverables are being finished; the chat's title can move to (Showcase)." Phase 7, step 9, after `BUILD COMPLETE`, a `FOR THE MANAGER:` line: "Stage: finished and posted; the chat's title can move to (Ready for Review)." The title is Brandon's to change; the builder never renames the chat.
- (d) `kit/05-ARCHITECTURE.md`, Recording and rendering, gains: "Nothing unchanged is rendered again. A chunk is keyed by its take, its tier, its size and the commit of the code that draws it; a chunk whose key has not changed is reused, and the render log names the chunks reused and the chunks drawn." `kit/08-BUILD-ORDER.md`, Phase 7 step 3 and A review round, cite it.
- (e) `kit/00-README.md`, Vocabulary, gains the labels: MEASURED, STATED and UNKNOWN as `kit/shared/HOUSE-RULES.md`, Reporting, has them; and the planner's four: ESTIMATED (read off a picture by eye or by code, never a measurement of the world), CHOSEN (a size or place the layout maker picked where no source gave one), CALCULATED (worked out from MEASURED or STATED numbers; it names them), RULED (settled by the manager, with the date). `AGENTS.md`, the line on labels, points there.
- (f) `AGENTS.md`, The workspace: "so expect it to cost about that many times more" becomes "so it may cost about that many times more: that is the planner's arithmetic from the STATED numbers above, not a measurement, and the cost is UNKNOWN until Phase 0 measures it (`kit/08-BUILD-ORDER.md`, Phase 0, step 14)". `kit/03-METHOD.md`, What has been measured before, Metal Cabin, carries "so expect it to cost about that many times more, until Phase 0 measures" and changes the same way, keeping its own citation of `npm run budget`.
- (g) Swamp, the draft README: the list of what is open gains the form of the idol in `S12b`, as `kit/10-KICKOFF.md` has it.
- (h) `kit/09-QA-GAUNTLET.md` and `kit/05-ARCHITECTURE.md` (Hosting and the live address): the film's public review page carries no link to a live version of the film. On the portfolio the Live link goes to the world's live address ("Try it out") and "How it's made" goes to the review page.
- Files, both: `AGENTS.md`, 00, 03, 05, 08, 09; the Swamp's draft README.

C125. A terms line beside each tool the kit names. Both. [P13]
- Taken. `kit/06-ASSETS.md`, Terms of the tools, gains a list of the tools the kit names, each with the address of its terms or licence and what planning read there, labelled. Where planning did not read a tool's terms the line says "UNKNOWN: read in Phase 0" and nothing more. What planning read: World Labs Atlas (C122); ElevenLabs, as `planning/ElevenLabs Sound Effects - Model and Price Research.md` has it. The look writer writes nothing about a tool's terms that is not in those two files.
- Partner's second proposal is already the rule: his dated decisions are quoted, and talk is paraphrased.
- Files, both: 06.

C126. Review stop 1 shows no stand-in, whoever's unit it is. Both. [SB, STOPS A BUILD; DB]
- Swamp. The two stills of stop 1 look down the axis. They show the causeway (kerbs, flight, heads; unit `causeway`) and the temple front with the round door and the tree (unit `gate`), and those units are built in Phase 4. As written, the stop either showed stand-ins or could never be delivered.
- Swamp, the ruling: the quality team builds those far things in Phase 3, to the finish the two stills and the clip need as seen from the boardwalk through the fog, and no nearer. Each stays a part of its own unit in `parts/PARTS.json`. It is `built` when it holds no flagged pixel in the `standins` view from the two cameras and along the clip. It is finished for near views in Phase 4, with its unit.
- Both: stop 1 is never delivered "while a stand-in is left in the look-sample unit or shows in anything the stop shows". That takes the place of "while a stand-in is left in the look-sample unit" in `kit/08-BUILD-ORDER.md` (Phase 3: the paragraph on the stop, Brandon receives, Done when; The three review stops, item 1), `kit/10-KICKOFF.md`, `review.note` and `kit/07-QUALITY-BAR.md` (the Stand-ins row).
- Both: a status may show a stand-in, named as a stand-in. A review stop never shows one. `AGENTS.md`, Showing the work and What matters most, say it in those words.
- Both: a creature is its own unit. It holds stop 1 only if the stop shows it. The Desert's scorpion is not shown (C129). The Swamp's alligator is.
- Both: the hands and the tools that the human-motion clip shows are built in Phase 3, by the build team with their surfaces by the quality team, to the finish that clip needs. `hands` stays a unit of Phase 4 for the rest.
- Files, both: config (`review.note`), `AGENTS.md`, 07, 08, 10; 03 where The performer and The hands and the tools tell the Phase 3 clip.

C127. The picture tool is named. Both. [DB, STOPS A BUILD; SB]
- The kit told the builder to generate working pictures and surface maps and never said with what, while it forbade every sign-up and spend. A builder could not tell whether generating a picture was allowed.
- The ruling: pictures are generated with the workspace's own picture generator, the one the build chat has without any account or key of Brandon's. Using it is not a sign-up and not a spend of his. The recipe of each kept picture records the tool and its version as the workspace names them. The skill `reference-derby` is loaded first. A texture is checked beside the picture it serves by its maker's own eye before it is kept. If the workspace has no picture generator, the builder says so on one `FOR THE MANAGER:` line and makes surfaces by script and from photographs whose terms allow it (`kit/06-ASSETS.md`, Terms of the tools).
- Places: `kit/03-METHOD.md`, Where image generation and other tools help; `kit/06-ASSETS.md`, Generated and working pictures; `kit/01-BRIEF.md` (the line on what is generated); `AGENTS.md` (the bullet on the switches and "You never sign up for a service and never spend").
- Files, both: `AGENTS.md`, 01, 03, 06.

C128. Swamp: the hero thing of Phase 3 is one causeway head. [SB]
- `kit/03-METHOD.md`, Hero things, names one causeway head (`T-G`) as the early test; `kit/08-BUILD-ORDER.md`, Phase 3, named the alligator. 03 stands. In 08, "One hero thing (Hero things): the alligator, sculpted by script from its sheet `T-F`, with its surface." becomes: "One hero thing (Hero things): one causeway head, sculpted by script from its sheet `T-G`, with its surface, as it stands far off in `boardwalk.test` and in a close still at the film tier beside its sheet." The alligator is the creature test of the same phase and keeps its own line.
- The Desert is already of one mind: one king, `T-D`.
- Files: the Swamp's 08.

C129. The two stills of the look sample: one tick, and what the world holds at it. Both. [SB, DB]
- Both: one tick fixes the state of the world for both stills. The walker's hands and tools are not drawn in them. The carried light is placed for each still at that still's own camera: where it rides on a walker standing at the camera's place in plan. The builder records the tick and the place of the light in `kit/PROGRESS.md`. A still's take need not be the film's take.
- Swamp, the state. The cameras are `S02` at [0.508, 0.55, 42.6] and `LOOK` at [-0.032, 0.55, 46.0], both 1.25 m over the deck; the deck ends at z 40 and the vine curtain hangs at z 44.5. The curtain is cut and its pieces lie on the planks. The tick lies within the walker's 8 s stop at the broken end: the alligator, on its line, has passed the deck's end and glides off to the right of the deck, and the builder picks the tick, through both cameras, at which most of it shows from the camera of `LOOK`. MEASURED by the manager from the layout: the deck's end hides the water over the deck's width nearer than about z 39.0 from the camera of `S02` and z 37.6 from that of `LOOK`, and the line crosses the deck's width at z 39.3 to 39.6; the line shows from `LOOK` for x from about 1.0 to 3.5 and from `S02` for x from about 0.9 to 3.2, so it is whole in neither; on its last leg, toward [7, -1.2, 28.5], it is out of `LOOK`'s frame or behind the near right trunk. Why near: his words of Dec 1, 2026, 3:23 PM MT, and his look pick both have it near. The builder checks these figures in the scene and logs what it finds.
- Desert, the state, as `S08` and `LOOK` show it: the six torches on pillars 2, 3 and 4 of both sides are lit (z -77.35, -80.85 and -84.35), the other ten are dark, the far end is black, and the scorpion is still in its end bay and not seen. MEASURED by the manager: the layout's sixteen fire points were drawn through the camera of `S08` and laid beside the picture; the builder checks it in the scene and logs it. The scorpion comes out when the torch on right pillar 7 is lit, and the performer's path lights left 2, right 3, left 4, right 5, left 6, right 7, then the fight, then left 8 and right 9.
- Desert, `kit/03-METHOD.md`, Light and the carried light, the verification test: "then fully lit at `gallery.look` beside `LOOK`" becomes "then lit as `S08` and `LOOK` show it, six torches burning, at `gallery.look` beside `LOOK`".
- Places, both: `kit/07-QUALITY-BAR.md`, Judged views; `kit/04-LOOK.md`, 4. The lens and camera; the note of `views.<unit>.look` in the config; `kit/08-BUILD-ORDER.md`, Phase 3.
- Files, both: config, 04, 07, 08; the Desert's 03.

C130. What is picked up in the human-motion clip of Phase 3. Both. [SB, DB]
- "Picking something up" had no thing. Swamp: a loose stone is picked up from the deck and thrown into the water, which is also the water test's thrown stone. Desert: the torch is taken back from an iron holder that the builder places in the gallery.
- Places: `kit/08-BUILD-ORDER.md`, Phase 3 (the performer's test and Brandon receives); `kit/03-METHOD.md`, The performer (the verification test); `performer.motionTest`, which names the thing after "picking something up".
- Files, both: config, 03, 08.

C131. Swamp: fog and sun shafts are a part with a method, a test and a fallback. [SB]
- His look pick is this: "I appreciate the sunrays poking through." No part of `kit/03-METHOD.md` said how fog and shafts are made, and two files disagreed: 03 baked the `sun` group "with its shafts", and `kit/04-LOOK.md` asks for air that moves inside a shaft that stays put. Planning tested nothing of it: UNKNOWN.
- `kit/03-METHOD.md` gains the part "Fog and sun shafts", after Light and the carried light, in the form of a part. Planned: the fog is a volume, thicker low over the water and thinning upward, whose density drifts as a function of the tick from the seed. The shafts are not baked. They are the sun's light in that fog: along each eye ray the fog is lit where the sun reaches it, read from a shadow map of the canopy and the trunks drawn from the sun's direction (the top-level key `sun` of `world/layout.json`). So a shaft's edges are cut by real leaves and trunks and stay put, and the fog drifts through it. The baked `sun` group holds the sun on surfaces only. The canopy is not in the layout: the builder builds it over areas 1 to 4 and places its gaps so that shafts fall where `LOOK` and `S02` show them; area 1 has the layout's one sun-shaft point, and for areas 2, 2a, 3 and 4 the builder places the gaps from the pictures and logs each. A thing that moves through a shaft is lit by it and cuts it.
- Verification test (the early test). Phase 0: the heavy test scene has fog with shafts through a canopy, and `npm run budget` gives its seconds a frame. Phase 3: in the look sample, `boardwalk.look` beside `LOOK`: the count and direction of the shafts, their brightness against the fog on measured patches, and in the clip fog that moves through a shaft whose edges hold; the `light` view with `sun` alone; a frame drawn alone equals the same frame drawn in a run.
- Named fallback: shafts as soft-edged volumes of light placed at the canopy's gaps, their brightness varied by the drifting fog, with no shadow map. On the headset later: UNKNOWN; the likely step down is fog by distance and height with shafts on cards, measured at the Quest stage.
- In the sentence on the baked groups, "`sun` (the direct low sun outside, with its shafts)" becomes "`sun` (the direct low sun outside, on surfaces; its shafts in the air are drawn each frame: Fog and sun shafts, below)".
- A twelfth row of the Swamp's `method.unknowns`: `unknown` "Fog with sun shafts that the air moves through"; `method` "A fog volume that drifts on the fixed clock, lit along each eye ray where the sun reaches it through the canopy (a shadow map from the sun's direction); not baked"; `earlyTest` "Phase 0, the heavy test scene (seconds a frame); Phase 3, the look-sample unit beside LOOK"; `fallback` "Soft-edged volumes of light placed at the canopy's gaps, varied by the drifting fog, with no shadow map".
- Files: the Swamp's config, 03; its 04 and 08 where they name the method of the shafts; any count of the unknowns follows the config.

C132. Desert: which king stands where. [DB]
- `world/layout.json` names the near eight: on the left, pillars 1 to 4, Kings 1, 6, 3 and 4; on the right, pillars 1 to 4, Kings 7, 2, 8 and 5. Where the layout says "probably", it is taken as settled. For the far eight the layout says the design is not determined.
- The ruling: the builder chooses the far eight and logs them. Each of the eight designs of `T-D` and `T-E` stands once more among the far eight. No king stands next to its like in its row or face to face with it across the aisle; the kings on the fourth pillars count as neighbours of those on the fifth. The second king of a design differs from the first in what the hands hold or in the colours of the inlay, and in its wear, its dust and what lies at its feet (`kit/04-LOOK.md`, Nothing twice).
- King 3 on the left leans against its pillar on a broken plinth, as `S08` shows it. MEASURED by the manager from the layout: its solid carries `tilt_z_deg` 18.0. The words "Rest: standing" in that solid's note are the note all sixteen kings share and do not mean this king stands upright. SP6 stands.
- Places: `kit/02-SUBJECT.md` (the gallery, and Points the pictures do not settle, the point on the kings); `kit/PROGRESS.md` gains a settled line.
- Files: the Desert's 02, `kit/PROGRESS.md`.

C133. Review stop 1 names the settled differences its stills show. Both. [SB, DB]
- The `REVIEW` block of stop 1 names, one line each, the settled differences that show in the two stills (`kit/06-ASSETS.md`, Settled differences), so that he is not left to find them. Swamp: the temple front, the flight and the heads stand smaller than `S02` draws them, about 2.8 times; the causeway has a flight of steps that `LOOK` does not show; the alligator swims nearer the broken end than the pictures draw it. Desert: the kings stand smaller in the frame than in `LOOK`; the scorpion is not where `LOOK` has it.
- Places: `kit/08-BUILD-ORDER.md`, Phase 3, Brandon receives; `AGENTS.md`, Showing the work; `kit/10-KICKOFF.md`, The three review stops.
- Files, both: `AGENTS.md`, 08, 10.

C134. Small things a builder would have had to guess. Both unless marked. [SB, DB]
- `config/look.json` does not exist at the start. The quality team creates it in Phase 3 with the keys `look.note` lists. `kit/05-ARCHITECTURE.md` (The config) and `kit/08-BUILD-ORDER.md` (Phase 3) say so.
- `parts/PARTS.json` is started in Phase 0 with every unit and no parts, and is filled in Phase 2 with every part as `stand-in`. `kit/03-METHOD.md`, The parts register, says both.
- Swamp, unknown row 4, `earlyTest`: "Phase 3, in two parts: the lantern held up on the boardwalk in the shadow of the trunks, and one bay of the log run built ahead as a dark test piece and lit by the lantern alone", as `kit/03-METHOD.md` has it.
- Swamp, `kit/08-BUILD-ORDER.md`, Phase 0, step 8: the count of pieces in the heavy test scene is the builder's estimate from `world/inventory.json` and `S02`, logged with how it was reached.
- `kit/08-BUILD-ORDER.md`, Phase 0, step 8, names the helper commands Phase 0 must have outright: `build`, `still`, `budget`, `determinism`, `gate`, `status` and `test`, besides `clock`, `look` and `caps` from step 4 and `world` from step 12. Any other command a step of Phase 0 runs is built in that step. `kit/05-ARCHITECTURE.md`, The helper commands, says the same.
- Phase 0, steps 4 and 6: Blender is confirmed to run with no window, and is installed into a git-ignored folder if the workspace lacks it. MEASURED by both builder reads on the planner's machine, Dec 2, 2026: Blender is not on the path; node, npm, ffmpeg and ffprobe are.
- Phase 0, step 14, also bakes one light group of the heavy test scene, records the time and the size of its files, and writes the first estimate for the whole world.
- Files, both: 03, 05, 08; the Swamp's config.

C135. Unit sheets: what one unit needs, on one page. Both. [SB, DB]
- A builder reads about 115,000 to 118,000 words before step 1 (MEASURED by the builder reads). Nobody holds that through a build, and after a compaction less. Before work on a unit starts, the unit's owner writes its sheet, `kit/sheets/<unit>.md`.
- The sheet holds the unit's rows of `kit/02-SUBJECT.md` (The route, Light by area, Air and surface effects by area, Mechanisms, Creatures, Materials, The units, Views no picture shows, Framing checks), its views, its keys and pending pictures, its settled points, and its area in `world/layout.json`. Each line cites its file and heading. The sheet adds nothing: where the sheet and a kit file differ, the kit file is the plan. It is made again after any addendum that names the unit. It is read at the start of every task on that unit and after a compaction.
- Places: `AGENTS.md`, Memory; `kit/00-README.md`, Working protocol; `kit/08-BUILD-ORDER.md` (Before Phase 0, in every task; Phase 3; Phase 4); `kit/05-ARCHITECTURE.md`, Folders (`kit/sheets/`, written by the unit's owner).
- Files, both: `AGENTS.md`, 00, 05, 08.

The slots after this round: six in each config (`hold.liftedWords`, `quality.hours`, `film.finalResolution`, `review.words`, `keysPendingWords`, `elevenlabs.cap`), four in each `kit/10-KICKOFF.md`, one in each `kit/CLOCK.json`. The checker counts them so, searches entry numbers up to C140, and searches the words this round takes out.

### From the writers' reports of the seventh round

C136. The price test: its stop waits on the manager, not on Brandon. Both. Written 6:33 AM MT. [kit_sound_writer's report]
- `kit/12-SOUND.md`, 5. Spending, The price test, ended: "Nothing more is bought until the manager has passed on Brandon's answer." That was one more wait on him. The cap bounds what is spent whatever the price: a price that differs changes how much the cap buys, not how much is spent.
- That sentence becomes: "Nothing more is bought until the manager has answered. Where the first pass and its remakes (rows 1 to 5 of `elevenlabs.order`) still fit inside the limit at the charged price, on the model in use or on the other model, the manager answers alone and names the model; a change of model comes by the manager's addendum, as above. Where they fit on neither, the manager puts the numbers to Brandon once, and buying goes on meanwhile in the order of spending, inside the limit: it stops before the call that would pass it, and the build reports what is unmade and what it would cost. The cap bounds what is spent whatever the price; a price that differs changes how much the cap buys (the manager's call (Dec 2, 2026))."
- No other file tells how this stop ends (searched by the manager: the config's `elevenlabs.modelTest` note says the manager gets the numbers at once and cites 12).
- Files, both: 12.

C137. Swamp: where the layout's sun-shaft points are, and how the shafts inside are made. Written 6:39 AM MT. [kit_architecture_writer's report]
- C118 and C131 said area 1 holds the layout's only sun-shaft point. Wrong: the word "outdoor" was lost on the way into the entries. MEASURED from `world/layout.json`: its `fires` lists hold eight sun-shaft points. Outside: area 1, one, at [12, 9, 40]; areas 2, 2a, 3 and 4, none. Inside: area 5, one (the hole in the roof of the log run); area 6, three (the near hole in the roof, the gap high in the right wall, the hole in the roof above the webs); area 7, one; area 7a, one; area 8, one (the open sky over the heart). Area 9, none: the escape runs back through the same rooms.
- `kit/05-ARCHITECTURE.md`, Modes, the `fires` line gains: "Outside, only area 1 holds a point; the shafts of areas 2, 2a, 3 and 4 come from the gaps of the canopy the builder builds (`kit/03-METHOD.md`, Fog and sun shafts). Inside, areas 5, 7, 7a and 8 hold one each and area 6 holds three."
- `kit/03-METHOD.md`, Fog and sun shafts: "area 1 has the layout's one sun-shaft point" becomes "of the outdoor areas only area 1 holds a sun-shaft point in the layout".
- The same part gains the inside, as a bullet of its own after the planned method: "Inside (areas 5, 6, 7, 7a and 8) a shaft is the daylight of one opening. The layout gives each opening's point in `fires`, with a note on how its shaft falls. It is made the same way with a light of its own: the room's mist and dust is a volume that drifts as a function of the tick from the seed; along each eye ray it is lit where the opening's light reaches it, cut by the opening's own edge and by what hangs in the light (roots, webs, the leaves of the tree). The builder aims each opening's light so that its shaft and its bright patch fall where the unit's picture and the layout's note put them, and logs the direction. The site sun's direction is not used inside (the manager's call (Dec 2, 2026)): MEASURED from the layout, the site sun stands 15 degrees over the horizon on arrival, and the shafts of the pictures fall far steeper (the gap high in the right wall of the hall of roots is at [2.9, 5.4, -17.5] and its bright patch lies near [0.6, 0, -17.5]: a fall of about 67 degrees). Settled point SP10 has the daylight inside as the pictures show it. The baked group `openings` holds the same light on surfaces only, from the same opening in the same direction, so the patch lies where the shaft lands. In the flooded room the shaft goes on under the surface as the rays of Water. In the escape the same shafts are paler and thick with spray and dust."
- The part's verification test gains: "Inside: Phase 4, the unit `roots` as the second sample, each of its three shafts beside its picture: where it starts, where it lands, its brightness against the dark on measured patches, and mist that moves through a shaft whose edges hold." Its named fallback gains: "Inside the same, from each opening to its patch."
- The twelfth row of the Swamp's `method.unknowns` becomes: `method` "A fog volume that drifts on the fixed clock, lit along each eye ray where the sun reaches it through the canopy (a shadow map from the sun's direction); inside, the same from each opening's own light; not baked"; `earlyTest` "Phase 0, the heavy test scene (seconds a frame); Phase 3, the look-sample unit beside LOOK; inside, Phase 4, the unit roots as the second sample"; `fallback` "Soft-edged volumes of light placed at the canopy's gaps and at the openings, varied by the drifting fog, with no shadow map". `unknown` stays.
- `kit/04-LOOK.md`, 1. Sun rays you can see: "(how the fog and the shafts outside are made: ...)" becomes "(how the fog and the shafts are made, outside and inside: `kit/03-METHOD.md`, Fog and sun shafts)". 3. The light, the line on the groups, gains after the sentence on the baked `sun` group: "The baked `openings` group holds the daylight of each opening on surfaces only; its shaft in the mist is drawn each frame the same way."
- `kit/08-BUILD-ORDER.md`, Phase 4, the step on `roots` as a second sample, gains: "The roof-hole shafts are made as `kit/03-METHOD.md`, Fog and sun shafts, tells for the inside, and each is checked beside its picture."
- Files, the Swamp only: config, 03, 04, 05, 08.

C138. Desert: the kings are named by their place, as the layout names them. Written 6:39 AM MT. [kit_subject_writer's report]
- C132 named the near eight "pillars 1 to 4". Wrong name. MEASURED from `world/layout.json`: the kings are "left 1" to "left 8" and "right 1" to "right 8", counted from the key room; the pillars are nine a side, each against the wall midway between the kings, and the wall torches are on pillars 2 to 9. A king's number and a pillar's number are not the same place.
- So: "on the left, left 1 to left 4, Kings 1, 6, 3 and 4; on the right, right 1 to right 4, Kings 7, 2, 8 and 5". "The kings on the fourth pillars count as neighbours of those on the fifth" becomes "the fourth king of a row counts as a neighbour of the fifth". King 3 is at left 3. The torches keep their pillars' numbers (C129 stands).
- `kit/02-SUBJECT.md` already reads so. `kit/PROGRESS.md`, the settled line on the kings, uses the same names.
- Files: the Desert's `kit/PROGRESS.md`.

C139. Swamp: whose files the far parts of Phase 3 are. Written 6:39 AM MT. [kit_architecture_writer's report]
- C126 has the quality team build the far parts of `causeway` and `gate` in Phase 3 and did not say whose files they are. The ruling: they are made in their own units' folders (`src/scenes/causeway/`, `src/scenes/gate/`, `pipeline/blender/causeway/`, `pipeline/blender/gate/`). Until "Look lock" is written in `kit/PROGRESS.md` the quality team owns those folders as it owns the boardwalk's; then all pass to the build team in the same logged line. In Phase 4 the build team finishes each part for near views and does not start it over: what Phase 3 made stays as the part's far form.
- `kit/05-ARCHITECTURE.md`, Folders, the `boardwalk` bullet: the two sentences the writer added stand, and gain that rule. `kit/08-BUILD-ORDER.md`, Phase 3, says it where it tells the far parts.
- Files, the Swamp only: 05, 08.

C140. Swamp: the layout's times are at walking and wading speed. Written 6:39 AM MT. [kit_architecture_writer's report]
- C113's sentence says "the layout's route at walking speed". In the Swamp part of the route is waded, at the layout's wading speed, and `walk.measuredNote` says so. In every Swamp file the sentence reads "the layout's route at walking and wading speed with the layout maker's planned stops and nothing more". The Desert keeps "at walking speed".
- Files, the Swamp only: config (`walk.measuredNote`), 01, 02, 03, and any other place that carries the sentence. 05 already reads so.

C141. Desert: where the carried light is in the two stills of the look sample. Written 6:41 AM MT. [kit_config_writer's report]
- C129 put the carried light "where it rides on a walker standing at the camera's place in plan". That fits the Swamp's lantern, which rides on the belt. The Desert's torch has no place on the walker (`hands.items`, torch, `ridesAt`).
- In every Desert file the sentence becomes: "The carried light is placed for each still at that still's own camera: at the flame of the torch as a walker standing at the camera's place in plan holds it, in the hand `hands.items` gives for the torch, lifted to light the way." The rest of C129 stands: the hands and the torch are not drawn, and the builder records the tick and the place of the light.
- The Swamp keeps C129's words.
- Files, the Desert only: config (the note of `gallery.look`), 02, 04, 07, 08, `kit/PROGRESS.md`.

C142. Desert: neither clip of Review stop 1 shows the scorpion. Written 6:43 AM MT. [kit_quality_writer's question]
- The stop does not show the scorpion (C126, C129), but nothing said where its clips are taken, and the performer's path through the gallery runs on to where the scorpion comes out.
- The sentence, in the entry's words: "Both clips of Review stop 1 are taken on the performer's path in the gallery before the path point [2.6, -3.5, -94.85], where the layout has the scorpion come out: the scorpion is still in its end bay and is seen in neither."
- MEASURED from `world/layout.json`, area 7: the path enters at z -71.0; the note of the path point [2.6, -3.5, -94.85] reads "The scorpion comes out from the end bay about here."
- Files, the Desert only: 08 (Phase 3, where Brandon receives stop 1), 07 (where the stop's clips or the scorpion's absence at stop 1 are told).

C143. Swamp: what the camera of `S02` sees of the alligator's line. Written 6:43 AM MT. [kit_quality_writer's report]
- C129's figures have the line show from the camera of `S02` for x from about 0.9 to 3.2, so "from that camera the alligator's line is hidden under the planks" is not whole. 02 and 07 already tell it rightly.
- The config, `views`, `alligator.test`, `note`, begins: "Not the camera of S02: from that camera the alligator's line is hidden under the planks where it passes the deck, and shows only off to the right of the deck."
- 04, 4. The lens and camera, the bullet on `alligator.test`: "is hidden under the planks." becomes "is hidden under the planks where it passes the deck, and shows only off to the right of the deck."
- Files, the Swamp only: config, 04.

C144. Desert: the scattered pieces of unknown row 1 are things the inventory holds. Written 6:43 AM MT. [kit_method_writer's report]
- C118 gave "(rubble, sand, shards, bones)". Neither "shards" nor "bones" is in the Desert's `world/inventory.json` or `world/layout.json`. The error was the manager's.
- Row 1 of the Desert's `method.unknowns`, `method`: "(rubble, sand, shards, bones)" becomes "(rubble, loose rocks, drifted sand, clay jars)". Each of the four is in the inventory.
- Files, the Desert only: config.

C145. Swamp: the fallback of the rooms that break and flood. Written 6:43 AM MT. [kit_config_writer's report]
- "Fewer, larger pieces and more dust" was the shared sentence. In the Swamp the rooms flood: what covers fewer pieces there is spray and falling water, with stone dust.
- Row 7 of the Swamp's `method.unknowns`, `fallback`: "Fewer, larger pieces and more spray and stone dust; cut away in the film". 03, the named fallback of the same part: "fewer, larger pieces and more spray and stone dust; cut away in the film."
- The Desert keeps "more dust".
- Files, the Swamp only: config, 03.

C146. `hold.note` does not call the kit a draft. Written 6:43 AM MT. [kit_config_writer's report]
- C114's text held "While liftedWords is open the kit is a draft and nothing starts from it". The older rule stands: only the "Build:" line of `kit/PROGRESS.md` and the first lines of `kit/10-KICKOFF.md` call the kit a draft, and they are what "a kit that says draft" means.
- In `hold.note` the sentence becomes: "While liftedWords is open nothing starts from the kit (kit/08-BUILD-ORDER.md, Before Phase 0, in every task)."
- Files, both: config.

Rulings on the writers' other points, 6:43 AM MT:
- `film.note`, both (kit_config_writer's call): stands.
- `heldForNotes` is text until it is a number; a program that reads it treats text as not set (kit_config_writer's call): stands.
- 09 names Partner once in each project, where the portfolio package is copied to the manager and Partner (kit_quality_writer's question): stays, as the house rules have it.
- Swamp 03, the fallback's baked set is named "lantern near" (kit_method_writer's call): stands.
- 03 has no table of unknowns and tells each row in its part (kit_method_writer): accepted; the rows are in the config.
- Swamp 05, "The direction of the sun outside is the layout's top-level key `sun`" (kit_architecture_writer's call): stands.
- Swamp 08, "It is" became "Each is" twice (kit_build_order_writer's call): stands.
- C140 also reaches the Swamp's 07 (Play length row); 10 and `kit/PROGRESS.md` already carry it.

## Closing fixes from the verification read, written 6:57 AM MT, Dec 2, 2026

The four reviewers read every sentence the seventh round changed against its ruling, before the push (`verify7/`). They found seven things, all marked SMALL, none marked as a fix the push must wait for. The manager checked each against the config, the layout and the inventory and ruled as follows. C148 and C153 answer gaps in the manager's own rulings.

C147. `AGENTS.md` does not call the kit a draft for the open hold. [both process reviewers]
- C146 took "the kit is a draft" out of `hold.note`. `AGENTS.md`, Stop conditions, Before a start, still holds the sentence "A kit is also a draft while `hold.liftedWords` is open."
- That sentence is taken out. The sentence after it, which begins "The start check:", stays as it is and holds the start.
- Files, both: `AGENTS.md`.

C148. Swamp: the alligator's line also shows left of the deck. [swamp_world_reviewer; the error was the manager's, in C129 and C143]
- C129 gave only the stretches right of the deck, and C143 then said the line "shows only off to the right of the deck". The layout disagrees.
- MEASURED by the manager from `world/layout.json` after the reviewer (the program is saved with this round's papers, `verify7/manager/alligator_sight.py`; straight sight lines, boxes turned as the layout gives them, the alligator taken as its line with no width, moving things and water left out): near the deck the line shows from the camera of `S02` for x from -1.62 to -1.19 and from 0.83 to 3.43, and from the camera of `LOOK` for x from -2.99 to -2.32 and from 1.01 to 3.49. Between those stretches the deck's end hides it; from `LOOK` the fallen branch across the planks, 0.12 m thick, lies before x -2.30 to -0.97.
- 04 (4. The lens and camera, the two stills of the look sample) and 07 (Judged views, the state at that tick): "the line shows from `LOOK` for x from about 1.0 to 3.5 and from `S02` for x from about 0.9 to 3.2, so it is whole in neither" becomes "near the deck the line shows from `LOOK` for x from about -3.0 to -2.3 and from about 1.0 to 3.5, and from `S02` for x from about -1.6 to -1.2 and from about 0.8 to 3.4: to the left and to the right of the deck, and hidden between, so it is whole in neither".
- "and shows only off to the right of the deck" becomes "and shows only to the left and to the right of the deck, never whole", wherever it stands: the config (`views`, `alligator.test`, `note`), 02, 04 and 07.
- "has passed the deck's end and glides off to the right of the deck" stands everywhere: that is where the alligator is at the tick of the two stills.
- Files, the Swamp only: config, 02, 04, 07.

C149. Desert: 459 seconds is two keys together. [desert_process_reviewer]
- 01 puts "459 seconds" beside `walk.measured.escapeRunSeconds`, which holds 65. MEASURED in the config: `wayInSeconds` 394 and `escapeRunSeconds` 65 together are 459.
- 01: "(459 seconds; `walk.measured.escapeRunSeconds`)" becomes "(459 seconds: `walk.measured.wayInSeconds` and `walk.measured.escapeRunSeconds` together)".
- Files, the Desert only: 01.

C150. Desert: the gallery need not end as its picture shows it. [desert_world_reviewer]
- 03, the fixed light: "so a room is lit one fire at a time and ends as its picture shows it." `S08` and `LOOK` show six of the gallery's sixteen torches lit. MEASURED in `world/layout.json`, area 7: sixteen fire points, eight of them with `on_planned_path` true (left 2, 4, 6 and 8; right 3, 5, 7 and 9).
- The sentence becomes: "so a room is lit one fire at a time and ends as its picture shows it, the gallery excepted: `S08` and `LOOK` show six of its sixteen torches lit, and the performer's path lights eight (`world/layout.json`, `on_planned_path`)."
- Files, the Desert only: 03.

C151. The read of the ElevenLabs account waits for both numbers. [swamp_process_reviewer]
- C117 has no ElevenLabs call of any kind, the read of the account included, until `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number. 08, Phase 0, step 7, still reads the account on the cap alone.
- 08, Phase 0, step 7: "If `elevenlabs.cap` holds a number, test also" becomes "If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also".
- Files, both: 08.

C152. `kit/PROGRESS.md` says what the rows may wait for as 08 says it. [swamp_process_reviewer]
- The row of Phase 5 in `kit/PROGRESS.md`: "still wait for his cap, its line" becomes "still wait for his cap, or for the manager's addendum, its line", the words of 08, Phase 5.
- Files, both: `kit/PROGRESS.md`.

C153. Which side the main hand is. [desert_world_reviewer]
- `hands.note` begins "hand: main is the walker's stronger hand, other is the one left." "The one left" can be read as the left hand, and no kit file says which side the main hand is. C141 places the Desert's carried light "in the hand `hands.items` gives for the torch", which is `other`.
- No picture shows the walker's hands. What the pictures do show is where the carried light falls, and the inventory records it (the Swamp: an orange glow on the near left in the log run and in the hall of roots; the Desert: the torch "from the front right, out of frame" in the treasury, where a torch may stand in a holder). The manager has not read every picture for this and does not rule a side.
- The first sentence of `hands.note` becomes: "hand: main is the walker's stronger hand, other is the other hand. No picture settles which side the main hand is: the builder picks the side once, for the whole film, before the first still that is judged, looking at where the approved pictures have the carried light fall (world/inventory.json), and logs it in kit/PROGRESS.md under Decisions made by the Builder (the manager's call, Dec 2, 2026)."
- Files, both: config.

Rulings on the reviewers' other points, 6:57 AM MT:
- `kit/10-KICKOFF.md`, "Until the cap holds a number the build makes no call, not even a test" (swamp_process_reviewer, not counted by the reviewer): stands. It is true as far as it goes, and items 4 and 5 of the same file give the whole rule.
- The loose stone of the Swamp's motion clip, which the layout does not draw (swamp_world_reviewer, not counted by the reviewer): stands; 02 has stones to pick up in every area.

Rulings on the writers' points on the closing fixes, 7:00 AM MT:
- 08, Before Phase 0, the start check, says "no paid call" twice where the rule of `AGENTS.md`, Sound, is no ElevenLabs call of any kind (kit_build_order_writer's question): stands. It is true as far as it goes, the whole rule is in `AGENTS.md`, Sound, and in 12, and after C151 no step lets a call or a read of the account go ahead on the cap alone.
- 08, Phase 5, "the sound waits for his cap" and "With no cap" name the cap alone (kit_build_order_writer's question): stands. `elevenlabs.heldForNotes` is the manager's number and is set by the same addendum as the cap.
- 01, "short of `walk.minPlayMinutes` by about 232 s" (Desert: 86 s and 141 s), where the key holds minutes (kit_brief_writer's question): stands. The seconds are the shortfall against the key, not the key's value.
- Swamp 07, a short stretch of the alligator's last leg, x about 7.3 to 7.0, shows from the camera of `S02` far from the deck, between the trunks (kit_quality_writer's note; the manager's program shows the same): not added. The kit's sentence speaks of the line near the deck, and the builder checks the figures in the scene.
- 04 has no generator: its writer made C148 by counted exact replacements (kit_look_writer's note): accepted.
- After the closing fixes the manager listed every changed sentence again and compared the listing with the one the reviewers read: the only differences are the sentences C147 to C153 name.

## Added 7:09 AM MT, Dec 2, 2026: a saved check behind C129 and C150 (the Desert's gallery)

- C129 says the manager measured which torches burn in `S08` and `LOOK` by drawing the layout's sixteen fire points through the camera of `S08` and laying them beside the picture. No program was kept from that measurement. Before the push the manager wrote one that repeats it for both pictures and saved it with the round's papers: `calc/gallery_fires.py`, and what it printed, `calc/gallery_fires.out.txt`.
- MEASURED by it: in each of the two pictures six flames, at left 2, 3 and 4 and right 2, 3 and 4, and no flame at any of the other ten fire points. Each flame stands 0.17 to 0.36 m toward the aisle from the layout's fire point. The cameras are fits to the pictures and the torch places are CHOSEN, so the builder checks the lit torches in the scene, as `kit/02-SUBJECT.md` already says.
- C129 and C150 stand as written. No kit file changes.
- Of the six lit torches, left 2, left 4 and right 3 are on the performer's planned path and left 3, right 2 and right 4 are not (`world/layout.json`, `on_planned_path`; each of the three is marked there "May be lit, not on the planned path."). The state of the two stills is the pictures' state, not a moment of the planned path. C129 already has it so: "A still's take need not be the film's take."

## Added 7:18 AM MT, Dec 2, 2026: two changes to the manager's checker before the push

- The checker's search for an entry number printed in a kit file stopped at C140, and this round's entries run to C153. It now takes every entry number from C41 up (two-digit sound-cue names are still skipped). Run again on both drafts: 0 problems. Searched by hand as well, for every number from C100 to C199 in every file of both drafts: none.
- One line of the checker spelled the first half of Brandon's e-mail address as a search word. From this copy on the line builds the word from two halves, as it already did for the path of the manager's machine. What the checker searches for is unchanged. The copy pushed at 4:22 AM MT keeps the old line: the history is not rewritten.
- No kit file changes.

## Eighth round, Dec 2, 2026: rulings written at 11:15 AM MT

What this round is. Partner read the seventh round's fixes in both repos (the commits of 7:20 AM MT) and sent its reading at 7:32 AM MT. It is Partner's reading, not words of Brandon's, and it is not copied here. Each of its points is answered by an entry below, marked in brackets with Partner's own numbering: A5, A8 and A13 are the three of its thirteen earlier items that it found only partly answered, and B1 to B10 are ten new points. Partner asked nothing of Brandon and told him nothing.

How it was done:

- No reviewer read the drafts in this round. The manager measured what could be measured (the programs and what they printed are in `calc/`), read ElevenLabs' two terms pages on Dec 2, 2026, and wrote every change as an exact replacement: the old words, the new words, and how often the old words must stand in the file.
- One program applied them: `mends8/engine.py` with its data files. It changes nothing unless every old string stands exactly as often as its line says, and afterwards it checks that every new string stands. 89 changes went into the two drafts at 10:22 AM MT. The sound list followed at 10:24 AM MT (`mends8/cues_c154.py`). The exact strings are in `mends8/`, and what changed in each writer's files is in `FIX-LIST-8/`, one list a writer.
- From this round on the kit files themselves are the source. The programs that first made some of them (the writers' generators, and `planning/sound/build_docs.py` for the sound list and the sound cues) were not run again, no longer match the files, and are not to be run again.
- Then all eleven writers read their lists against their files and reported (`writer-reports-8/`). All 89 changes stood in both drafts. What followed from their reports is the second part of this round, further down (C168 to C180).

C154. The sound cues are brought in line with the config. Both. [A5]
- `sound/cues.json` and its two planning copies (three byte-equal copies a project) still gated every ElevenLabs call on the cap alone, still carried the key `model_proposed`, and gave `proposed_cap` 15000 and `held_for_review` 2000 with nothing to say that they were a proposal.
- `status` becomes: "Draft. Nothing generated. No call to ElevenLabs of any kind is allowed, not even a test, until this project's config holds two numbers: Brandon's cap (elevenlabs.cap) and the credits kept for his notes (elevenlabs.heldForNotes), which the manager sets with the cap."
- A new key, `budget_note`: "proposed_cap, held_for_review and totals.retake_credits are the manager's proposed budget of December 1, 2026. They are a record, not a cap and not a limit. The limits are two keys of config/showcase.json: elevenlabs.cap, which is Brandon's to give, and elevenlabs.heldForNotes, which the manager sets with the cap, in proportion to the cap he gives. Remakes are paid from what the first pass leaves under elevenlabs.cap less elevenlabs.heldForNotes."
- `model_proposed` is renamed `model_picked`, and `model_note` is added: "The manager's pick (Dec 2, 2026). The model in use is elevenlabs.soundModel in config/showcase.json: if the two differ, that key wins."
- `changed` gains a sentence that says all this. No cue, count, length or credit changed: the program compares them before and after and stops if one differs.
- `kit/PROGRESS.md`, Calls by the manager, gains one line dated 10:24 AM MT that says the same.
- Files, both: `sound/cues.json`, `planning/<Project> - Sound Cues.json`, `kit/PROGRESS.md`.

C155. A review stop asks one thing, and a parked unit gets no question of its own. Both. [A8, B7]
- The Swamp's kickoff had Review stop 1 ask three things, and 08 added the parked units to stop 3 as a further question, against the rule of one question to a status. The Desert put the parked units on a `FOR THE MANAGER:` line. Both drafts now go one way.
- A review stop asks one thing: approve it, or send notes. What the stop shows and lists is what to check, not a list of questions. In the `REVIEW` block the line "For the user to decide:" carries that one thing and no other.
- A parked unit is given no question of its own. One `FOR THE MANAGER:` line names the unit, its number and what was tried. Parked units are shown together at Review stop 3 or at the quality check, whichever comes first, and Brandon's one answer there covers them: approving stop 3 accepts every unit it shows, `Good, move on` accepts them as they are, more hours bring the work back to them, and a note on one is worked as a note.
- This departs from `kit/shared/quality-bar.md`, rule 17, in one thing: the question for that unit alone is not asked. Partner accepted the departure as marked in this kit; the shared rule is not changed by it.
- 10, the table of stops: "Does the boardwalk look like its picture" becomes "Whether the boardwalk looks like its picture" (the Desert: the gallery of kings), and so with the motion clip. "What the credits kept for your notes should go to" becomes "Your notes say which sounds are made again, and the credits kept for your notes pay for that". The list of what is his names for each stop "your approval, or your notes" and then what to check.
- The config, `review.note`, gains: "Each stop asks Brandon one thing: approve it, or send notes".
- `kit/PROGRESS.md`: the walker's hands "are among the things to check at Review stop 1; they get no question of their own."
- 23 changes. Files, both: `AGENTS.md`, 00, 04, 07, 08, 10, `kit/PROGRESS.md`, config.

C156. The ElevenLabs terms row is filled, and C125 is corrected. Both. [A13]
- C125 said planning had read ElevenLabs' terms "as `planning/ElevenLabs Sound Effects - Model and Price Research.md` has it". That was wrong. That file holds models and prices, not the terms on what may be done with a sound, and the row in 06 rightly read "UNKNOWN: read in Phase 0". C125 stays as written above; this entry corrects it.
- The manager read both pages on Dec 2, 2026: https://elevenlabs.io/terms-of-use and https://elevenlabs.io/creative-terms, Exhibit 4 (Sound Effects), section 2 (Use of Output). Each says it was last updated 09 October 2026. The manager keeps a copy of each page as read; the copies are not in this repo.
- The row in `kit/06-ASSETS.md`, Terms of the tools, now gives what is STATED there: a user on a paid plan "may use the Services for commercial purposes"; "as between you and ElevenLabs, you retain all rights in and to your Output", except as the terms set out; Output may be used "by incorporating it into films, trailers, advertising, video, games, applications, and other productions", "for commercial purposes only where your plan permits commercial use"; those rights hold "only in respect of Output combined with other material"; and you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds".
- Brandon's plan: Creator, on the calls of Nov 25 to 29, 2026 (STATED in the research file). His plan now is UNKNOWN: the account is not read before the numbers are in, and the builder writes the plan in the row once it may be read.
- What follows for the build, in the row's words: "So the build offers no sound on its own: not as a download, not as a sample, not as a library."
- Not settled by reading, and written so in the row: whether a sound kept as its own file in the public repo (`audio/sfx/source/`, `public/audio/sfx/`), or loaded as its own file from the live address, is made available in that sense. The manager settles it before the cap is filled, by an edit to the kit or by addendum. While no sound exists, nothing waits on it.
- The rows of the other tools that read "UNKNOWN: read in Phase 0" stay so: planning did not read those terms. World Labs Atlas stays as C122 has it.
- Files, both: 06.

C157. The picture generator: no new account, no card, the chat's credits, and nothing it makes is committed before its terms row is written. Both. [B1]
- The kit said that using the workspace's own picture generator "is not a sign-up and not a spend of his". That no account is opened is right. "Not a spend" was not: making pictures in a chat uses that chat's credits, and how many is UNKNOWN.
- The sentence becomes, wherever it stood: "Using it opens no new account and needs no card. It uses the credits of the chat it runs in: how many is UNKNOWN, and what bounds it is `work.takesPerAsset` takes of one asset. Its terms for what it makes are unread, so no picture the build generates is committed to the public repo before Phase 0 has read them and written their row".
- The generator's row in 06: read in Phase 0, before any picture the build generates is committed. If its terms clearly forbid use in a public world on the web or in a published film: no generated picture is committed or ships, surfaces are made by script and from photographs whose terms allow it, and the restriction goes to the manager in one line and under "For Brandon to decide". If its terms are silent or unclear, or cannot be found: the row says UNKNOWN with what was looked for, one `FOR THE MANAGER:` line says so, and the work goes on with generated pictures.
- 08, Phase 0: the rows of Terms of the tools are written there, one for each tool that makes a picture, a sound or a model, and the phase's list of what is done gains "the rows of Terms of the tools written".
- The line of `kit/PROGRESS.md`, Calls by the manager, that carried the old sentence is marked "changed Dec 2, 2026, 10:22 AM MT".
- Files, both: `AGENTS.md`, 01, 03, 06, 08, `kit/PROGRESS.md`.

C158. The build does not use the skill `reference-derby`. Both. [B2]
- The kit told the builder to load `reference-derby` before the working pictures are made. That skill runs rounds of pictures for Brandon to pick from and saves draft rounds; it is a planning tool. A builder following it could put rounds of pictures before him and push drafts to a public repo, against 06 (a working picture never waits for a pick).
- The load is struck in `AGENTS.md`, 03 and 06. `AGENTS.md`, the list of skills, now ends: "It does not use `reference-derby`: that skill runs rounds of pictures for Brandon to pick from, and the build puts no round of pictures before him and pushes no draft round". `kit/PROGRESS.md` says the same.
- Files, both: `AGENTS.md`, 03, 06, `kit/PROGRESS.md`.

C159. "Stage: delivered". Both. [B3]
- 08, after BUILD COMPLETE: "Stage: finished and posted; the chat's title can move to (Ready for Review)." becomes "Stage: delivered; the chat's title can move to (Ready for Review)." The build posts nothing: Brandon writes his own posts, and (Finished) is his alone.
- Files, both: 08.

C160. Paid tools: $0 is the start, and the room test is a separate yes. Both. [B4]
- "start at $0 on the baseline, and say yes to the room test only" could be read two ways. It becomes one sentence, in 03: "$0 is the start, the baseline is the method and nothing waits; the room test is a separate yes of his, about $20 in all for both projects by the manager's arithmetic, and it needs a World Labs account that he would open himself." 10 says the same to him.
- The $20 is the manager's arithmetic in the research file. That the first $10 may be sign-up credit is STATED by a third party (https://charonhub.deeplearning.ai/amds-world-model-arrives/), as 03 already says.
- Files, both: 03, 10.

C161. What making the first pass again on the other sound model would cost is told once. Both. [B5]
- Partner accepted the sound model as the manager's pick, marked as such in every file, and noted that the whole first pass is bought before Brandon has heard both models, and that an overrule is paid from the credits kept for his notes.
- 12, 5. Spending, gains: "Once the model test has given the price charged on each model, the builder writes on one `FOR THE MANAGER:` line what making the whole first pass again on the other model would cost in credits, and the manager tells Brandon that figure once". 10 says the same to him.
- Files, both: 10, 12.

C162. Stop 1 has no latest time. Both. [B6]
- 10 gains, once: "Stop 1 has no latest time, and after a no it is sent again as often as it takes: no number of rounds ends it. What waits meanwhile is only recording the full film; everything else is built".
- Files, both: 10.

C163. "No call to ElevenLabs of any kind, not even a test". Both. [B8]
- The Swamp's README said "no paid sound call is made" where 10 says no call, not even a test. The rule since C117 is no call of any kind, the read of the account included, and the word "paid" let a call that costs nothing through on the page.
- Every place that told the wait for the numbers as "no paid call" or "no paid sound call" now says "no call to ElevenLabs of any kind": 18 places a kit. "Paid call" stays where a call that costs credits is meant (the ledger, the first paid call, the one buyer).
- This overtakes the ruling of 7:00 AM MT above that let "no paid call" stand twice in 08's start check as true as far as it goes: both places now carry the whole rule.
- Files, both: README, `AGENTS.md`, config, 00, 03, 05, 06, 07, 08, 09, 10, 12, `kit/PROGRESS.md`.

C164. Quotes of his words: the rule is the list, and it is measured. No kit file changes. [B9]
- Partner's point: one more whole quote was added on the Swamp (03) and the two hold lines on the Desert, none shortened, while C125 says "his dated decisions are quoted, and talk is paraphrased" is already the rule. Partner marked that rule as its own proposal, not as Brandon's.
- That sentence of C125 is struck as worded: it said more than the kit does. The rule the kit follows is the one of `KIT-DESIGN.md`, section 4: Brandon is quoted only from the list there, word for word, with the date and time of the message, and nothing else is given as his words.
- MEASURED by the manager (`calc/quotes_on_list.py`, `calc/quotes_on_list.out.txt`). The list holds 31 quotes. The Swamp draft carries 31 different dated quotes of his: 22 are a listed quote whole, 9 are an unbroken part of one, 0 are off the list. The Desert draft carries 29: 23 whole, 6 an unbroken part, 0 off the list.
- A second count, of his chat messages against the drafts: of the runs of six or more of his words in a row, 113 of 114 on the Swamp and 110 of 110 on the Desert lie inside a listed quote. The one outside (Swamp 02, line 564) is six plain words of the kit's own sentence on the tidy boardwalk; it is not given as his, and it stays.
- His messages are read by the program from the manager's machine and are not in this repo; the program prints counts and places only.

C165. What "shows" means at Review stop 1, and where Phase 3 builds parts of other units. Both. [B10]
- C126 has Review stop 1 never delivered while a stand-in shows in anything the stop shows. Partner's point, on the Desert: whether the gallery cameras see a neighbouring room that is still a stand-in was not settled by reading. It was not settled on the Swamp either, beyond the causeway and the temple front (C126, C129).
- "Shows" means in a straight line of sight in a frame of the stop, lit or not: the `standins` view decides, and the builder runs it on every frame of the two stills and the two clips before the stop is delivered. Dark and fog hide nothing from that view.
- The manager measured it on the solids of `world/layout.json` (`calc/stop1_sight.py`): a ray through the middle of every pixel of a 2720 by 1530 picture from each still camera, and rays all round from the walker's eye at a point every half metre of the clips' path; light and fog not counted, each moving piece where the layout has it at rest. It is a measurement of the layout, not of a built scene. The builder checks it in the scene, and which parts a clip has in sight depends on where the performer looks.
- In Phase 3 the quality team builds the parts of other units that a frame of the stop has in sight, to the finish the frames of the stop need (C172 has the last words). Each stays a part of its own unit in `parts/PARTS.json`, is `built` when the `standins` view flags none of it in any frame of the stop, and is finished in Phase 4 with its unit, not started over: what Phase 3 made is kept and built on.
- Where they are made: in a subfolder `sample/` of the unit's two folders (`src/scenes/<unit>/sample/`, `pipeline/blender/<unit>/sample/`). Until "Look lock" is written the quality team owns those subfolders as it owns the look-sample unit's folders, and the rest of each unit's folders stays the build team's; then the subfolders pass to the build team in the same logged line.
- The line of `kit/PROGRESS.md`, Calls by the manager, on stop 1 and stand-ins is marked "changed Dec 2, 2026, 10:22 AM MT".
- Files, both: `AGENTS.md`, 03, 05, 07, 08, config, `kit/PROGRESS.md`.

C166. Swamp: what the frames of stop 1 have in sight. [B10]
- MEASURED on the layout (`calc/stop1_sight.swamp.out2.txt`). The two stills have in sight the water beyond the broken end with its trunks, its old posts and the fallen head (unit `crossing`; 42.4 % of the still beside `S02` and 29.8 % of the still beside `LOOK`, the water from 4.9 m), the causeway with its kerbs, its flight, its heads and the vines that close the way (unit `causeway`; 6.7 % and 9.2 %) and the temple front with its tiers, its door frame, the tree on its roof and the two trunks beside it (unit `gate`; 2.0 % and 4.6 %).
- Looking back, the clips have in sight the water, the trunks, the dock and the first run of the boardwalk at the landing (unit `landing`; 26.8 % of rays all round from the walker's eye, a point every half metre of the boardwalk's path).
- In the still beside `LOOK` a few pixels fall on rooms inside the temple through gaps between the temple's boxes in the layout: 288 of `roots`, 79 of `sideroom` and 18 of `heart`, of 4,161,600 (`calc/swamp_inner_route.py`). Where the `standins` view flags such a room, the builder closes the gap with the temple's own stone and logs it.
- The words "the far things" of C126 and C129 go wherever they stood: what Phase 3 builds of other units is what the frames of the stop have in sight, whether far or near.
- 10 tells him: the two stills "have in sight the water beyond the broken end, the causeway and the temple front; a clip that looks back has the landing in sight".
- Files, the Swamp only: 03, 05, 07, 08, 10, config, `kit/PROGRESS.md`.

C167. Desert: what the frames of stop 1 have in sight, and the scorpion. This corrects C142. [B10]
- MEASURED on the layout (`calc/stop1_sight.desert.out2.txt`, `calc/gallery_sight.out.txt`). The two stills have in sight, through the far doorway (2.2 m wide and 2.6 m high, 34.2 m from the camera of the still beside `S08`), the burial chamber with its gold back wall, sun disc and star band, its sarcophagus, its raised floor and step, its two short fire troughs and its floor (unit `burial`; 0.21 % of the still beside `S08` and 0.22 % of the still beside `LOOK`, from 34.8 m).
- Looking back, the clips have in sight the wall the gallery shares with the key room, which is a solid of `keyroom` in the layout, and through its open door the key room (unit `keyroom`; 7.5 % of rays all round from the walker's eye, a point every half metre of the clips' path), and beyond it parts of the blade bridge (unit `bridge`; 0.08 %) and the far door and far wall of the hall of pillars (unit `pillars`; 0.05 %, from 17.1 m).
- The scorpion. C142 had: "the scorpion is still in its end bay and is seen in neither." By the meaning of "shows" in C165 that is wrong. MEASURED: where it rests, its box in the layout takes 5,630 pixels of the still beside `S08` and 5,822 of the still beside `LOOK`, of 4,161,600, 0.14 % of each, from 32.3 m, and it is in sight from all 81 points taken along the clips' path. The end bay is open to the aisle, and no king or plinth hides a 3 m body: only the dark does. C142 stays as written above; this entry corrects it.
- So the scorpion holds the stop as it rests. The sentences that said it is "not seen", "not shown" or "seen in neither" now say that it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight, and that it is in sight from every point of the clips' path. (C175 has how it is built for the stop.)
- 10 tells him: the two stills "have in sight the doorway of the burial chamber at the far end and the dark end bay where the scorpion waits", and "The far end stays dark, as in your pictures, and the scorpion does not come out in this stop."
- The line of `kit/PROGRESS.md`, Calls by the manager, on the two stills of the look sample is marked "changed Dec 2, 2026, 6:44 AM MT and 10:22 AM MT".
- Files, the Desert only: 02, 03, 04, 05, 07, 08, 10, config, `kit/PROGRESS.md`.

Changed in the same run, with no entry of its own:

- The draft's `README.md` carries the new time of its last change (10:22 AM MT) and the words of C163.
- `planning/research/Desert and Swamp - World-Making Research.md`, one line, in both repos: a heading line gave a question of Brandon's from the chat in quotation marks. It is not on the list of section 4, so the line now tells the question in the manager's words. Nothing else in the file changed.
- The briefs and notes of the picture rounds of Dec 1, 2026 under `planning/` are left as they are: they are the record of those rounds, and history is not rewritten.
- The manager's checker (`checks/check_kits.py`) gained a line for each sentence this round put in (it fails if one is missing from a file that must carry it), a list of the old wordings this round struck (it fails if one is back), and the new checksum of each `sound/cues.json`. Run on both drafts after the 10:24 AM MT change: 0 problems.

## Eighth round, after the writers' reports (11:15 AM MT, Dec 2, 2026)

What this part is. At 11:00 AM MT each of the eleven writers got the list of what the first part changed in its files and was asked two things: does every change stand, word for word, in both drafts, and does any other sentence of your files now disagree with a changed one. No writer changed a file. Their reports (`writer-reports-8/`) came in between 11:01 and 11:04 AM MT: every one of the 89 changes stands in both drafts, and the reports raise the points ruled below. The changes were applied by the same kind of program (`mends8b/`, 61 exact replacements, checked before and after) at 11:08 AM MT. What changed in each writer's files is in `FIX-LIST-8/after-the-reports/`. No reviewer and no writer read the drafts after it: the manager's checker did.

C168. "Never spends" says what it means: on a service. Both. [kit_agents_writer, kit_brief_writer, kit_method_writer, kit_core_writer, kit_look_writer]
- C157 took out "not a spend of his" and left "The build never signs up and never spends" standing beside "It uses the credits of the chat it runs in". The two could be read against each other.
- "never signs up and never spends" becomes "never signs up for a service and never spends on one", in `AGENTS.md` (to the builder: "You never sign up for a service and never spend on one."), 01, 03 (three places), 06, 08 and the config.
- 10, to Brandon: "The build never signs up for anything and never spends outside the ElevenLabs cap." becomes "The build never signs up for a service and never spends on one outside the ElevenLabs cap. Like all work in a chat, it uses the credits of the chat it runs in; how many is UNKNOWN."
- Files, both: `AGENTS.md`, 01, 03, 06, 08, 10, config.

C169. Any call to ElevenLabs needs both numbers, in three more places. Both. [kit_brief_writer, kit_look_writer]
- 01: "a paid call needs the cap and the credits kept for his notes, each a number" becomes "any call to ElevenLabs needs the cap and the credits kept for his notes, each a number".
- 06, the ElevenLabs row written by C156: "the account is not read while the cap holds no number" becomes "the account is not read while the cap or the credits kept for his notes holds no number"; "While the cap holds no number no sound exists" becomes "While either holds no number no sound exists"; and "the builder writes the plan in this row" becomes "in the row of `ASSETS.md`", because the row the builder writes is in the build's own `ASSETS.md`, not in the kit file.
- Files, both: 01, 06.

C170. The two places where the kit narrows a shared file say so. Both. [kit_agents_writer]
- C155 has the `REVIEW` block's line "For the user to decide:" carry one thing at a review stop. `kit/shared/closing-blocks.md` gives that line a list. `AGENTS.md` now says: "`kit/shared/closing-blocks.md` gives that line a list; at a review stop the kit departs from it and keeps the line to one thing", and `kit/00-README.md`, Which file wins, lists it among the departures.
- Rule 17 of `kit/shared/quality-bar.md` has a parked unit told in the first line of the next status. In this kit the first line of every status is `Decision needed:`. So the line that says a unit is parked "comes after `Decision needed:`, which stays the first line of the status": said in `AGENTS.md`, 00, 04 and 07, and counted in 00 with the departure from rule 17.
- Files, both: `AGENTS.md`, 00, 04, 07.

C171. `6, clear` is not called a stand-in. Both. [kit_agents_writer]
- `AGENTS.md` used "stand-in" in two senses: a part not yet built, and a number that is not a pass. "`6, clear` is a stand-in and never a pass" becomes "`6, clear` is the most a unit can be given until then and never a pass".
- Files, both: `AGENTS.md`.

C172. "No nearer" becomes "no further". Both. [kit_architecture_writer]
- "No nearer" stood on "as seen from the boardwalk", which C165 took out, and it read against the tests of the same phase that take a creature nearer. "to the finish the frames of the stop need, and no nearer" becomes "and no further", wherever it stands.
- Files, both: 03, 05, 07, 08, config, `kit/PROGRESS.md`.

C173. The `sample/` subfolders: one agent a folder, the unit's sheet, and a mark in the parts list. Both. [kit_architecture_writer]
- 05, "One agent per unit folder at a time" gains: "a `sample/` subfolder counts as a folder of its own while the quality team owns it".
- 05, the unit's sheet: "Where the quality team builds parts of a unit in Phase 3, in the unit's `sample/` subfolders, the unit's owner writes the sheet before those parts are started."
- The parts list had no way to tell a part built only for the stop from a finished part, so a check in Phase 4 could pass it unfinished. A part built in Phase 3 for the frames of Review stop 1 carries the mark `sample` in its row of `parts/PARTS.json` until its unit has finished it; the build team takes the mark off when it finishes the part; and "a unit goes to its critics with no row still marked `sample`".
- Files, both: 03, 05, 07, 08, `kit/PROGRESS.md`.

C174. Swamp: the alligator and the causeway head in Phase 3. [kit_architecture_writer, kit_config_writer, kit_method_writer, kit_build_order_writer]
- The Desert's files told its creature at the stop and the Swamp's did not. 05 gains: "The alligator, which the two stills show, is built in Phase 3 in its own folders, `src/creatures/alligator/` and `pipeline/blender/alligator/`, by the build team, with its surface by the quality team". The config, `review.note`, gains: "The alligator is in both stills, where it glides off to the right of the deck, and is built in Phase 3 before the stop is delivered".
- 03, the hero test: the close still of one causeway head asks for one part of `causeway` at a near view in Phase 3, which C165 does not cover. 03 gains: "That one head is the one part of another unit that Phase 3 finishes for a near view: the close still is this test's own view, not a frame of Review stop 1, and the rest of `causeway` is built in Phase 3 only as far as the frames of the stop need".
- 08: "It is not the camera of `S02`, which hides the alligator's line under the planks." becomes "It is not the camera of `S02`, from which the planks hide the alligator's line where it passes the deck." (C148 has where the line shows.)
- Files, the Swamp only: 03, 05, 08, config.

C175. Desert: how the scorpion stands at the stop, and where the pictures have it. [kit_build_order_writer, kit_subject_writer, kit_look_writer, kit_config_writer, kit_architecture_writer]
- C167 had the scorpion "built in this phase as it lies in its end bay ... to the finish the frames of the stop need, and no nearer". The same phase's own tests take it further: the creature motion test has it walk and strike, and `scorpion.test` has it whole in the torchlight from 7.5 m.
- 08 now reads: "So it holds the stop as it rests: the stop is not delivered while the scorpion in its end bay is a stand-in. This phase makes the scorpion in any case, by the build team with its surface by the quality team, for the creature motion test and for `scorpion.test` (below); for the stop it lies in its end bay as it is then built". And: "It is not lit for the stop, and nothing but the dark hides it: the far end stays black, as `S08` and `LOOK` show it, and what the six lit torches leave on its armour at that distance is what the two stills show of it, nothing or a glint. The builder checks it in the scene and logs which." 04 says the same of the two stills.
- 05 names both of its folders: `src/creatures/scorpion/` and `pipeline/blender/scorpion/`.
- The sentence "as `S08` and `LOOK` show it: ... the scorpion is still at rest in its end bay" read wrong: `S08` shows the aisle empty, and `LOOK` has a scorpion elsewhere (SP13: `LOOK` is not the target for where its scorpion stands). In the six places that carry it (02, 04, 07, 08, the config, `kit/PROGRESS.md`) the clause now stands as a sentence of its own: "and the far end is black. The scorpion is not where `LOOK` has it: it is still at rest in its end bay, in the dark, where both stills have it in a straight line of sight".
- 02, Creatures, gains: "\"Out of sight\" is by the dark alone: the end bay is open to the aisle, and where the scorpion rests the layout has it in a straight line of sight from the whole aisle".
- 08: "and so has a clip that looks down the gallery" could be read as "and therefore"; it becomes "and a clip that looks down the gallery has it in sight too".
- Files, the Desert only: 02, 04, 05, 07, 08, config, `kit/PROGRESS.md`.

C176. `kit/PROGRESS.md`: the rows of Phase 3 and Phase 4 name what Phase 3 builds. Both. [kit_core_writer]
- The Swamp's Phase 3 row: "the causeway and the temple front as the two stills show them" becomes "the parts of `crossing`, `causeway`, `gate` and `landing` that the frames of Review stop 1 have in sight; the alligator, which the two stills show". Its Phase 4 row names "the alligator (begun in Phase 3)".
- The Desert's Phase 3 row gains "the parts of `burial`, `keyroom`, `bridge` and `pillars` that the frames of Review stop 1 have in sight; the scorpion, made for the creature motion test and in sight where it rests". Its Phase 4 row names "the scorpion (begun in Phase 3)".
- Files, both: `kit/PROGRESS.md`.

C177. The hands at Review stop 1 are a thing to check, not a question. Both. [kit_config_writer]
- After C155 a stop asks one thing, and the config still had "Brandon's eye is asked on the hands at Review stop 1" and "pending Brandon's eye at Review stop 1". They become "the hands are among the things Brandon checks at Review stop 1, with no question of their own" and "until Brandon says otherwise: the hands are among the things he checks at Review stop 1, with no question of their own". 03 and 07 carried the second and change with it.
- The writer's side point stands as it is: stop 1 lists no still of the hands, so he sees them in the clips.
- Files, both: config, 03, 07.

C178. The config says where the `standins` view is told. Both. [kit_config_writer]
- `review.note`: "the standins view decides." becomes "the standins view decides (kit/05-ARCHITECTURE.md, Placeholders)."
- Files, both: config.

C179. 06, What is committed: two conditions. Both. [kit_look_writer]
- The table committed "kept working pictures with their recipes" and "kept sound sources" with no condition, while C157 holds generated pictures back until their terms row is written and C156 leaves open whether a sound may be kept as its own file in a public repo.
- The cell now reads: "kept working pictures with their recipes (a generated one only once the row of the picture generator is written; Terms of the tools)" and "kept sound sources (open until the manager settles the question in the ElevenLabs row of Terms of the tools; until then no sound exists)".
- Files, both: 06.

C180. 04: the words the sentence on pending pictures names. Both. [kit_look_writer]
- "\"the approved picture\" in this section means its pending picture" named words that no longer stand in the section. It becomes: "\"its picture\", \"the approved image\" and \"the approved composition\" in this section mean its pending picture, shown as pending."
- Files, both: 04.

Changed with them, with no entry of its own:

- `kit/PROGRESS.md`, Calls by the manager: a settled line whose words changed says when (the rule of C108). The line on stop 1 and stand-ins now reads "changed Dec 2, 2026, 10:22 AM MT and 11:08 AM MT" in both drafts, and the Desert's line on the two stills of the look sample "changed Dec 2, 2026, 6:44 AM MT, 10:22 AM MT and 11:08 AM MT".
- The manager's checker gained a line for each sentence C168 to C180 put in and fails if one of the struck wordings is back ("no nearer", "never signs up and never spends", "is a stand-in and never a pass", "a paid call needs" in 01, "Brandon's eye is asked on the hands"). Five of its lines of the first part were changed to the new wording of the same sentences. Run on both drafts at 11:16 AM MT: 0 problems.

Points the reports raise, ruled, no file changed:

- Desert 02, "waits out of sight behind the last king", "comes out from behind the last king" and "the scorpion's hiding place", six places (kit_subject_writer): stand. They are the words of the inventory and the outline, and they tell where the scorpion waits and where it comes from, not that a king hides it. C175 adds to 02 that "out of sight" is by the dark alone.
- Desert, SP13, "`S08` shows the aisle empty", beside the new sentence that both stills have the scorpion in a straight line of sight (kit_core_writer, kit_brief_writer, kit_look_writer): stands. The end bay is not the aisle.
- 10, where "What waits meanwhile is only recording the full film; everything else is built" stands two sentences before "Phase 4 goes on meanwhile" (kit_core_writer): stands. It says one thing twice and nothing against itself.
- 05, that no state of the parts list tells a part built only for the stop from a finished part (kit_architecture_writer): answered by the mark `sample` of C173. No fourth state is added.
- 12, two reading notes (kit_sound_writer): the sentence of C161 stands inside the bullet that opens "If Brandon names a model", though it holds whether or not he names one; and 12 gives the sentence "ElevenLabs budget: none yet. ..." as read in the opener under "Start the build", while 10 prints it under "Before you start", item 5. Both fall to the ninth round, which reworks section 5 of 12 and fills the cap.
- kit_quality_writer found no contradiction in 07 or 09.

Where the drafts stand at the end of this round:

- At 10:50 AM MT, Dec 2, 2026, while this round was being closed, Brandon said yes to what the manager had put to him that morning and asked for the build to begin as soon as the plan is done. The manager reads that as lifting his hold on the final plans and read it back to him so, with the numbers, in the same minutes. This round changes none of the lines that say draft or hold, and fills no slot: both drafts still read as drafts on hold. The ninth round fills the slots from his words, rewrites those lines and moves the kit to the root of each repo.

## Ninth round, Dec 2, 2026: rulings written at 12:03 PM MT (the time on the file), amended at 12:13 PM MT

What this round is. Brandon answered on Dec 2, 2026 (10:42 AM MT and 10:50 AM MT). The round writes his answers into both kits, makes the sound test he asked for the first thing that spends, fills the slots, takes "draft" and "on hold" out, and makes both kits final. What was read: his two messages, word for word; the opening of the manager's reply of about 10:47 AM MT, which is kept word for word, and the manager's own notes of the rest of it; its read-back of 10:50 to 10:53 AM MT; Partner's mail of 11:23 AM MT on the eighth round (paraphrased below, never copied); ElevenLabs' own pages, read Dec 2, 2026 (the addresses are in C192). No reviewer read came before these rulings. The changes are applied by one program, `mends9/`, as counted replacements drafted by each file's own writer, and by the manager's scripts for the config, the sound list and the pictures. The generators in `parts/` and `tmpl/` are not brought in line this round: the kit files are the plan.

The principle of the round, for every file. A sentence that states a present fact which is no longer true is rewritten (for example "He has not given this project a number", "This kit is a draft, and it is on hold", "the three stops are the manager's proposal, pending Brandon's word"). A rule that still holds, though nothing now triggers it, stays as it is (for example the start check; "the cap alone may stay unfilled"; what a builder does with a number typed in the build chat; what happens to a pending picture). No sentence is added that calls the manager's number Brandon's.

His words, the four pieces. They go on the list of KIT-DESIGN section 4 before any kit file uses them. W1 to W3 are the three paragraphs of his message of Dec 2, 2026, 10:42 AM MT, whole; W4 is his whole message of 10:50 AM MT.

- W1: "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]"
- W2: "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project."
- W3: "I noticed that the chats aren't actually working? Is that because you're still riding the plan?"
- W4: "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan."

Plain readings, marked as readings wherever they are printed (his messages are voice-typed). W1: on ElevenLabs' v4 model a sound can be described in square brackets. W2: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to him as videos he can listen to; nothing more is spent until he has approved it; then the build may use the full 15,000. W3: he asks whether the project chats are idle because the manager is still writing the plan. W4: yes to what the manager's reply said; the builds are to begin as soon as the plan is done.

The manager's reply of about 10:47 AM MT. Its opening is kept word for word: it was read back from the chat's own history on Dec 2, 2026, 12:07 PM MT. Past its opening it is not kept word for word. Wherever a kit file leans on the reply, it prints the kept opening as the manager's own words and the rest as the manager's own account, and says which is which. The three kept pieces:

- M1: "Yes, that is the reason. The two project chats finished their part last night (pictures and maps) and have nothing to build from until the plan is final. The plans are written as drafts here and were checked through the night. They stay drafts under your hold from yesterday, and each build starts on your word."
- M2: "What is left before the builds can start, all yours:"
- M3: "The two final picture sets from last night."

The account, whole, as it is printed in `hold.exchange`:

- The manager's reply to him, about 10:47 AM MT, Dec 2, 2026. Its opening is kept word for word, in the manager's own words: "Yes, that is the reason. The two project chats finished their part last night (pictures and maps) and have nothing to build from until the plan is final. The plans are written as drafts here and were checked through the night. They stay drafts under your hold from yesterday, and each build starts on your word." It went on, in the manager's own words: "What is left before the builds can start, all yours:" and the first line under that began, in the manager's own words: "The two final picture sets from last night." Past its opening that reply is not kept word for word. By the manager's own account, written the same hour, it went on like this. Still his to say were: the two final picture sets, for which it offered him the words Pictures yes and noted his words of Dec 1, 2026, 11:51 PM MT on the pictures he had just been sent; three numbers, 36 hours of quality time each, one 4K film each and three review stops each (the first finished area, his sound test, the whole piece); and his word to finish the final plans. On sound: 15,000 credits each, in two steps; each build starts with a small first cap for a sound test, sent to him as videos he can listen to; nothing more is bought until he approves it; then the cap goes to 15,000. It asked whether the first cap is 2,000 or 3,000, recommended 3,000, and said that 2,000 would be written if he named none. On brackets: they are a feature of the v4 voice model, and the sound-effects generator takes plain descriptions; the sound test would carry three sounds made the bracket way on v4 beside the same three from the generator.

The manager's read-back, sent to him between 10:50 and 10:53 AM MT, Dec 2, 2026. These are the manager's own words, kept word for word; a kit file that prints one of them says so:

- "Pictures: both final sets are approved and become the targets."
- "36 hours of quality time each, one 4K film each, three review stops each."
- "Sound: 15,000 credits each, with a first cap of 3,000 each for the sound test and the rest after you approve it."
- "Your hold on the final plans is lifted."

He has not answered the read-back. Silence is not his yes. So nothing in either kit rests on the read-back alone: what the read-back settled beyond his own words is named in the opener he pastes (C188), and his paste is his word for it.

Partner's reading of the eighth round (11:23 AM MT; told here in the manager's words, not Partner's). The four mended items hold. The ruling on the picture generator is accepted, and one line is added to it (C191). Every slot is to print his two messages whole and, next to them, the sentence of the manager's reply that the slot leans on; the read-back by itself gives a slot nothing of his; the approval of the picture sets is to be written into the start line, which he pastes himself. On the first cap he gave a range and no single figure: the kit may use 3,000 as a figure within that range and as the figure the read-back gave him, may not present it as a figure of his, and is to name it in the start line. Where generated sound may be kept is a question for Brandon, and Partner takes it to him; in the meantime the public repo holds no generated sound as a separate file, no such file is put online alone, and the kit tells the builder where the files are kept and how the live world is given them (C187). His sentence on brackets is printed whole in the sound file together with what ElevenLabs' pages state, and the test of three sounds both ways is kept (C186, C192). At a review stop a picture is at most about one and a half times as tall as it is wide (C191).

C181. Brandon's words of Dec 2, 2026 go into both kits, and how they are printed. Both. [his messages of 10:42 AM MT and 10:50 AM MT; Partner, 11:23 AM MT]
- A slot of the config that rests on his yes of 10:50 AM MT prints, in this order: W4 whole; the three paragraphs of his 10:42 AM MT message, whole and in order; what the slot rests on in the manager's reply: the kept opening where it serves, marked as the manager's own words, and otherwise the manager's account, marked as an account; the line of the read-back on it, marked as the manager's own words; that he has not answered the read-back; and which line of the opener carries the same thing, so that his paste is his word.
- A kit file outside the config quotes the paragraph it needs, whole (W1, W2, W3 or W4), with "Dec 2, 2026, 10:42 AM MT" or "Dec 2, 2026, 10:50 AM MT", and points to the config key for the rest. It never prints part of a paragraph, with one exception: the words "a beginning cap of like two or 3000" may be printed apart, and only in a file that also prints W2 whole.
- Where he named no number himself (the hours, the resolution, the number of stops, the 3,000), the file says so in so many words.
- Files, both: config; `AGENTS.md`; 01; 08; 10; 12; `kit/PROGRESS.md`.

C182. The five slots that had to be filled before a start are filled. Both. [W4; the manager's account; the read-back]
- `hold.liftedWords`. His hold is lifted by W4, "Let's get the models to work on this as soon as you're done with the plan.": he asks for the plan to be finished and the builds to begin, in words that name the plan. W3 shows what he was asking about. New key `hold.exchange`: four strings, in order: his 10:42 AM MT message whole; the manager's account of its reply; his 10:50 AM MT message whole; the read-back's four lines with the sentence "Brandon has not answered it. Silence is not his yes: what the read-back settles beyond his own words is named in the opener he pastes, and his paste is his word for it." `hold.note` is rewritten to say that the hold stood from Dec 1, 2026 (his two sentences stay quoted there) until Dec 2, 2026, 10:50 AM MT.
- `quality.hours` is 36, and `quality.pickedOn` holds the words. He named no number himself: 36 is the manager's recommendation of Dec 1, 2026, put to him again in the reply, and his W4 is his yes to it. `kit/CLOCK.json` carries the same two values.
- `film.finalResolution` reads "4K only", one of the four answers of the opener (`kit/shared/openers.md`). New key `film.finalResolutionWords` holds the words. So the question of the final resolution is not asked again before the final render; the render host still is.
- `review.words` holds the words. The three stops stand: the first finished area (the look-sample unit, with the human-motion clip), his sound test, the whole piece. The second is his own: W2.
- `keysPendingWords` holds the words. He did not use the word the reply offered ("Pictures yes"); his W4 is a yes to a reply that listed the two final picture sets as still his. The read-back told him the sets are approved and become the targets, and he has not answered it. So the opener carries the line "The final picture set of this project is approved, and its pictures are the targets." (C188), and the entries move from `keysPending` to `keys` (C189).
- Files, both: config; `kit/CLOCK.json`; 00; 01; 08; 10; `AGENTS.md`; `kit/PROGRESS.md`.

C183. The cap: a first cap of 3,000, then the full 15,000 after he has approved the sound test. Both. [W2; Partner, 11:23 AM MT]
- `elevenlabs.cap` is 3000, the first cap. `elevenlabs.capWords` prints W2 whole and the rest as C181 has it. New key `elevenlabs.capAfterSoundTest` is 15000, the full cap, in his words "the full 15,000".
- He named no single number for the first cap. His words are "a beginning cap of like two or 3000". The 3,000 is the upper of the two, the manager's recommendation; the manager's reply said 2,000 would be written if he did not say, and the read-back then told him 3,000. So every file says: 3,000 is inside his words and is what the manager told him on Dec 2, 2026; it is named in the opener he pastes; it is never called his number. He may change it before he pastes (C188).
- `elevenlabs.heldForNotes` is 600 under the first cap, so the sound test stays within 2,400 credits (C184). It stays the manager's number. The addendum that raises the cap sets it to 2,000, the Sound List's number at a cap of 15,000.
- The cap is raised only by the manager's addendum, which quotes Brandon's own words approving the sound test, with their date, puts them in the new key `elevenlabs.soundTest.approvedWords`, and in the same commit sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest` (or to another number, if he names one), `elevenlabs.capWords`, and `elevenlabs.heldForNotes`. An approval typed in the build chat is logged under "Notes from Brandon" with its time and passed on in one `FOR THE MANAGER:` line; it changes no config and starts no buying.
- So six keys, not five, change only by the manager's addendum once a build has started: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`. Every place that says "five keys", or lists the five, gains the sixth.
- Sentences that said the cap holds no number, is not set, is a slot, or that the 15,000 is a proposal, are rewritten. The rules for a cap that is not a number stay as rules ("while either holds no number no call to ElevenLabs of any kind is made").
- Files, both: config; `AGENTS.md`; 00; 01; 05; 06; 07; 08; 09; 10; 12; `kit/PROGRESS.md`; `kit/addenda/README.md`; `sound/cues.json`.

C184. The sound test is row 1 of the order of spending. Both. [W2]
- The order keeps seven rows, so that "rows 1 to 5", "rows 2 to 5" and "row 7" keep their meaning. `elevenlabs.order` and the table of 12, 5. Spending, now read:
  1. The sound test (`elevenlabs.soundTest`), inside the first cap less the credits kept for his notes. In this order: the price test (the shortest sound of the model test, on `elevenlabs.soundModel`); the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`; then, after the free fixes, one remake of each test file that failed a check.
  2. One take of every file of every bed (group A) not yet kept.
  3. One take of every `Must` file outside the beds not yet kept, key events first (each kit keeps its own list of key events), then the other `Must` rows in the order of `sound/cues.json`.
  4. One take of every `Should` file, then of every `Could` file.
  5. Remakes of files that failed a check, only after the whole first pass.
  6. No buying: the samplers of everything kept go to Brandon in the first status after row 5 ends, with the credits spent of the cap. It is not a stop and nothing waits for an answer.
  7. Brandon's notes, in the order he gives.
- Review stop 2 stands between row 1 and row 2 (C185). Rows 2 to 5 are bought only once `elevenlabs.soundTest.approvedWords` holds his words; until then it reads "Not approved yet." and whatever follows that in the config.
- A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again.
- The test list is the manager's (Dec 2, 2026): one file of each cue named, chosen so that every group and every kind of sound is heard: beds, life, creatures, feet and body, tools, things picked up, mechanisms, the escape, set-backs. No cue leaves the sound list because of the test.
- The numbers, counted from `sound/cues.json` at `elevenlabs.statedPrices.soundCreditsPerSecond` (11 credits a second, MEASURED on `eleven_text_to_sound_v2`; the price of `eleven_text_to_sound_v3` is UNKNOWN until the price test). Swamp: the model test 420; the test list 60 cues, 131.7 s, 1,459; together 1,879; with the bracket test (81, C186) 1,960. Desert: the model test 288; the test list 67 cues, 145.2 s, 1,610; together 1,898; with the bracket test 1,979. The limit for row 1 is 3,000 less 600: 2,400. What is left under it pays the remakes of row 1.
- Swamp, the test list: A04 A07 L01 L02 L05 L10 L11 C01 C05 C11 C12 C16 C17 C19 F02 F03 F04 F05 F06 F08 F09 F10 F15 F16 H02 H04 H05 H06 H07 H09 H12 H15 H17 H18 H20 H21 P02 P03 P07 P11 P13 P14 M01 M02 M05 M06 M09 M10 M11 M14 E01 E06 E08 E11 E12 B01 B02 U03 U04 U05.
- Desert, the test list: A04 A08 A19 L01 L05 L06 L08 L09 L10 C01 C03 C04 C05 C09 C10 C12 F01 F02 F03 F04 F06 F07 F10 H01 H04 H05 H07 H08 H09 H10 H13 H15 H16 H17 H18 H19 H26 P01 P04 P07 P10 P11 P12 P17 P18 P25 M01 M04 M05 M06 M09 M15 M18 M22 M24 M28 M32 M33 E02 E03 E05 E07 E10 E13 U03 U04 U06.
- The price test stays the first paid call. If the price charged differs from the stated price, buying stops and the manager gets the numbers at once, as before; the manager then resizes the test list by addendum so that the sound test fits the first cap. The first cap is never passed.
- The prompts of the model test and of the test list are written before the first paid call, at no cost; the prompts of the rest of the list before row 2.
- "The rows after it follow at once", "rows 2 and on follow row 1 at once" and "no row waits on Brandon", wherever they stand, are rewritten. The sentence that stands in their place: "No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2)."
- The sentence of C161 (what making the whole first pass again on the other model would cost) is replaced: he now hears both models before the first pass is bought. In its place, in 12: "If he names the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it. The takes of the test list already kept are made again on it only where he asks, from the credits of row 7." 10 says the same to him.
- Files, both: config; `AGENTS.md`; 01; 05; 06; 07; 08; 09; 10; 12; `kit/PROGRESS.md`; `kit/addenda/README.md`; `sound/cues.json`.

C185. Review stop 2 is the sound test, and it comes first. Both. [W2; the manager's account]
- `review.stops`, stop 2: `phase` 2 (was 5). Shows: "the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap". Holds: "every further paid ElevenLabs call, except the remakes his own notes on the test ask for".
- It is delivered in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is. The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1.
- Phase 2, step 9 (sound) is started at the start of the phase and does not wait for steps 1 to 8. The private sound repo must exist first (C187). The phase's "Review stop:" line reads: yes, stop 2, when row 1 ends; it holds only further paid ElevenLabs calls and never the gate of the phase. Phase 5 reads "Review stop: no": Phase 5 buys rows 2 to 5 once he has approved, places the sounds in the world and sends the samplers of row 6.
- What the stop is made of. Videos in the sampler's format, 1280x720, plain text on a plain dark ground, nothing drawn on a picture: the model test (each of the three sounds twice, marked A and B, no model name); the bracket test (each of the three sounds as the speech model made it from bracket tags, beside the same sound from the sound-effects model, each named plainly as what it is); one sampler for each group of the test list. The block gives the credits spent of the first cap.
- The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7), and the stop is delivered again with what changed. Nothing else is bought.
- His approval reaches the config only by the manager's addendum (C183). Then rows 2 to 5 are bought, in whatever phase the build is.
- Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. The clips of the model test no longer go to him earlier in a status of their own: they are part of the stop.
- "By then the first pass and its remakes are bought" and "what waits there is the credits kept for his notes", wherever they stand, are rewritten: what waits at stop 2 is everything after the sound test (rows 2 to 5, and the full cap).
- The line under Status of `kit/PROGRESS.md` reads: "Review stop 2 (the sound test, from Phase 2; holds every further paid ElevenLabs call, except the remakes his notes on the test ask for): not reached".
- Where a file says the sound is first heard, or `UNKNOWN` until he has listened "at Review stop 2", it stays true and stays.
- Files, both: config; `AGENTS.md`; 00; 01; 05; 06; 07; 08; 09; 10; 12; `kit/PROGRESS.md`.

C186. The bracket test. Both. [W1; the manager's account; Partner, 11:23 AM MT]
- New key `elevenlabs.bracketTest`. The same three sounds as the model test are each asked once of the speech model `eleven_v4`, with a text that holds bracket tags and no word to be spoken, at most 60 characters. The voice is the first of the account's own list (reading the list costs nothing). It is part of row 1.
- Planned: 81 credits for the three, at 0.4483 credits a character. That price is MEASURED on his account in another build (Nov 27, 2026: 26 credits for 58 characters on `eleven_v4`; https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md) and STATED for this use. If the first call is charged more than about 60 credits, the other two are not made and the manager is told in one line.
- It is the one use of a speech model in the build. Its clips are heard in the sound test and nowhere else: none ships in the world or in the film. "No voice" stands for the world and the film.
- If the account refuses the model or the call, the test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on.
- Whether `eleven_v4` gives a usable sound from tags alone is UNKNOWN; ElevenLabs' pages show sound tags inside spoken lines only (C192). The test is how he hears it. If he likes the bracket way better, that is a note of his at stop 2 and the manager answers by addendum.
- Files, both: config; `AGENTS.md` (the Never line and Sound); 05; 08; 10; 12.

C187. Where the sound files live, and how the live world gets them. Both. [Partner, 11:23 AM MT; ElevenLabs' terms, read Dec 2, 2026]
- The rule, the manager's call (Dec 2, 2026), until Brandon has answered the question of where generated sound may live: "No generated sound is committed to this repo as a file of its own, and none is published at an address by itself." ElevenLabs' creative terms, Exhibit 4 (Sound Effects), section 2, STATED: you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds" (https://elevenlabs.io/creative-terms).
- New key `elevenlabs.sourceRepo`: a private repo of his account named `<Project-With-Hyphens>-Sound` (Swamp-Temple-Expedition-Sound, Desert-Tomb-Expedition-Sound). The lead creates it in Phase 0, on the word of the opener's line (C188), and clones it at `audio/private/`, which the public repo ignores. It is not the build repo, which stays public. Its folders: `sfx/source/` (every take as bought), `sfx/ship/` (the files the world's packs are made from), `packs/`, `videos/` (samplers and the videos of the sound test), `music/source/` (his music file, unchanged). `music.sourceDir` becomes `audio/private/music/source`.
- No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer.
- After each cue the ledger row and the record are committed and pushed to the public repo, and the kept files to the private one, before the next cue is started.
- The live world loads packs: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. Packs are built from `audio/private/sfx/ship/` and copied into `public/audio/` at build time; `public/audio/` is ignored by the public repo too. The live address is deployed from the lead's workspace, so it carries them. A loop is proven on what the world plays: its slice of the decoded pack.
- A deploy made from the public repo alone builds a silent world, and that is not a startup failure. How Brandon's own hosting gets the packs waits on his answer: `host.note`, 05 (Hosting and the live address), 10 (After BUILD COMPLETE).
- Samplers, the videos of the sound test, stems and the mixed soundtrack as files of their own are never committed to the public repo and never published at an address. They reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture, which the terms allow.
- The public repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md`, and the pack index.
- 12 gains a section, "10. Where the sound files live", that holds all of this. Every path `audio/sfx/source/`, `public/audio/sfx/` and `audio/music/source` in the other files is changed to match or points to that section.
- 06: the ElevenLabs row of Terms of the tools no longer says the question is unsettled by reading alone and that no sound exists meanwhile; it gives the rule above and points to 12, section 10. The row also says the account's plan is read in Phase 0, at no cost, now that the cap holds a number. "What is committed": kept sound files are in the private repo, not here.
- Files, both: config; `AGENTS.md` (Git; Sound; Never); 01; 05; 06; 07; 08; 09; 10; 12; `kit/PROGRESS.md`.

C188. The opener, and the opener check. Both. [Partner, 11:23 AM MT]
- The opener of 10 has no open line. Its lines: "Final resolution: 4K only"; "Render host: Asked before the final render, with the measured numbers. Cloud until then"; "ElevenLabs budget: 3,000 credits. This is the first cap, for the sound test. The full 15,000 comes only after Brandon has heard the sound test and approved it"; "Quality clock: 36 hours"; "Review stops: Three. 1: the first finished area, with the human-motion clip. 2: the sound test. 3: the whole piece".
- Its Notes gain three sentences, after "work from start to finish.": "The hold on the final plan is lifted. The final picture set of this project is approved, and its pictures are the targets. Generated sound files are kept in a private repo that the lead of this chat creates, <name>; none is committed to the public repo as a file of its own or published at an address by itself." <name> is Swamp-Temple-Expedition-Sound or Desert-Tomb-Expedition-Sound.
- The opener is Brandon's to paste, and he may change a line before he pastes. So Phase 0, step 1, and `AGENTS.md` gain the opener check: "Compare the opener with the config, line by line: the final resolution (`film.finalResolution`), the ElevenLabs budget (`elevenlabs.cap`), the quality clock (`quality.hours`), the review stops (`review.stops`), and the three sentences of its Notes on the hold, the pictures and the private sound repo (`hold.liftedWords`, `keysPendingWords`, `elevenlabs.sourceRepo`). Where a line differs from the config or is missing, log both as they read under \"Notes from Brandon\" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs number is smaller than `elevenlabs.cap`, no paid call takes the running total past the opener's number until the manager's addendum; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum."
- The table "Where each line comes from" and the item "Before you start" of 10 are rewritten to match. Item 9 of "What you will see": the final resolution is not asked again; one question is asked before the final render, the render host.
- Files, both: 10; 08; `AGENTS.md`; `kit/PROGRESS.md`; config (`film.note`).

C189. The pictures: every picture of the final set is a key. Both. [the manager, after C182]
- Every entry of `keysPending` moves to `keys`. Its `file` becomes `references/approved/<name>`; the path it has today is kept as `now`; its sha256 does not change. `keysPending` stays in the config as an empty object, and its rules stay in the kit, for a picture the manager adds later by addendum.
- The pictures are copied, byte for byte, to `references/approved/`, with `references/approved/MANIFEST.sha256`. The files under `references/drafts/` stay where they are and are never edited. `world/layout.json` and `world/inventory.json` keep the `references/drafts/` paths they hold: those two files do not change.
- Present-fact sentences change: "pending", "shown as pending", "his last look", "until his last look", "the only key", "`keys` holds his own pick alone" and the `from` fields of the settled points that said "a pending picture (keysPendingWords)". The words that stand: the picture "is a key of the final picture set (`keysPendingWords`)". Where a file tells what the build does with a picture of `keysPending` that is missing or changed, the rule stays.
- The one art item that was open, the form of the idol in `S12b` (the Swamp), is closed by the same word: it is kept, as the manager recommended. The Desert had no open art item of this kind; a line that names one is treated the same way.
- Files, both: config; `AGENTS.md`; 00; 01; 02; 04; 05; 06; 07; 08; 09; 10; `kit/PROGRESS.md`; `kit/addenda/README.md`.

C190. The kits are final: "draft" and "on hold" go, the start check stays. Both. [W4]
- The first lines of 10 no longer say draft or hold. They say that he lifted his hold on Dec 2, 2026, 10:50 AM MT (`hold.liftedWords`), that the kit is final, and that the build starts when he pastes the opener.
- `kit/PROGRESS.md`: the "Build:" line reads "Build: not started. The kit is final (Dec 2, 2026): Brandon lifted his hold on the final plan that day (`hold.liftedWords`)." The part "The hold" is rewritten in the past tense, with W4 quoted whole. "Still Brandon's" lists what is still his and no longer lists the filled slots as open.
- The start check of 08 and `AGENTS.md` stays as a rule, word for word where it can: a kit that says draft or sits under `planning/kit-draft/` is never started. The sentence that tells how a kit says draft keeps naming the two places, with the old wording of the "Build:" line as the example of a draft.
- Every sentence that calls the three stops, the hours, the resolution or the 15,000 "the manager's proposal, pending Brandon's word" is rewritten: they are settled by his words of Dec 2, 2026 (the config key that holds them is named).
- The kit's files move to the root of each repo in a commit of their own, with no change of content. The draft's own `README.md` is deleted there and the root `README.md` is rewritten.
- Files, both: config; `AGENTS.md`; 00; 01; 08; 10; `kit/PROGRESS.md`; `kit/addenda/README.md`; `README.md`.

C191. How a stop is shown, and one line on the picture generator. Both. [Partner, 11:23 AM MT]
- 08, "How they run", and `AGENTS.md`, Showing the work, gain: "At a review stop no picture or video sent is taller than about 1.5 times its width. The `REVIEW` block, with its one question, is the first message of the stop; where one message cannot carry every file, the rest follow at once in the next." The manager's call (Dec 2, 2026).
- 06, Terms of the tools, and 08 gain: "If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when the first review stop is delivered, the block of that stop names it in one line, with no question."
- Files, both: `AGENTS.md`; 06; 08.

C192. 12, section 1: his bracket sentence, whole, beside what ElevenLabs' pages say. Both. [W1; Partner, 11:23 AM MT]
- The line "He has said a budget has to be set. He has not given this project a number. The number is his to give" is replaced by three lines: W1 with its reading and what the pages say; W2 with its reading; and the sentence on the 3,000 of C183.
- What the pages say, STATED, read by the manager Dec 2, 2026. Eleven v4 (`eleven_v4`) is a speech model and takes tags in square brackets: "Wrap a short instruction in square brackets and place it in the text where the delivery should change." (https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/how-do-audio-tags-work-with-eleven-v3-and-v4). Its tags can ask for a sound inside a spoken line: "Sound effect Audio Tags introduce non-speech events directly into your generations.", with the examples "[thunder rumbling] It's getting closer." and "[door creaking] Hello? Is anyone home?", and the same page adds "That said, you can always use the AI sound effect generator" (https://elevenlabs.io/blog/elevenlabs-audio-tags-list). The sound-effects generator has its own two models, `eleven_text_to_sound_v3` and `eleven_text_to_sound_v2`, and no v4 (https://elevenlabs.io/docs/overview/models). Its page says nothing of brackets or tags and asks for a plain description: "describe the action, setting, atmosphere and performance you want rather than a broad sound category" (https://elevenlabs.io/docs/overview/capabilities/sound-effects).
- So his sentence is right about v4, and v4 is not the model that makes sound effects. Whether v4 gives a usable sound with no spoken line is UNKNOWN. The sound test makes the same three sounds both ways and he hears them side by side (C186).
- The top of 12 no longer says only that nothing has been generated on the Dec 1 record; it says that no call has been made for this project as of the day the kit was made final, Dec 2, 2026.
- Files, both: 12.

C193. `sound/cues.json`, its two copies in `planning/`, and the Sound List. Both. [the manager]
- `status` no longer says "Draft." It says the list is final as the kit is, that nothing has been generated, and which two numbers the config holds. `changed` gains a dated sentence. New field `sound_test` holds the test list of C184 and its counted credits. `budget_note` says that the limits are the config's and what they now are. No cue, count, length or credit changes.
- The copy under `planning/` stays byte for byte the same as `sound/cues.json`. The Sound List gains a dated section on the sound test and the two-step cap; its tables do not change.
- Files, both: `sound/cues.json`; `planning/<Project> - Sound Cues.json`; `planning/<Project> - Sound List and Budget.md`; 12 (section 3, if it quotes the status).

C194. The settled lines of `kit/PROGRESS.md` and the other records. Both. [the manager]
- A settled line of `kit/PROGRESS.md`, Calls by the manager, whose words change says when: "changed Dec 2, 2026, {T9} MT". New calls of this round are added there as lines dated "Dec 2, 2026, {T9} MT (the manager's call)": the sound test and Review stop 2 (C184, C185); the bracket test (C186); where the sound files live (C187); the opener check (C188); how a stop is shown (C191).
- `kit/PROGRESS.md`, Sound: the budget line reads "ElevenLabs budget: 3,000 credits, the first cap, for the sound test (`elevenlabs.cap`, `elevenlabs.capWords`); 600 of them kept for his notes (`elevenlabs.heldForNotes`). 0 credits spent. The full cap, 15,000 (`elevenlabs.capAfterSoundTest`), comes only by the manager's addendum, after Brandon has heard the sound test and approved it".
- `kit/addenda/README.md`: the fourth thing names six keys and the approval of the sound test; "Before a build has started the manager fills the cap by an edit to the config" stays as history in the past tense or goes.
- Files, both: `kit/PROGRESS.md`; `kit/addenda/README.md`.

## Ninth round, after the writers' reports, Dec 2, 2026: rulings written at 12:49 PM MT

What came in. All eleven writers read C181 to C194 against their own files and sent their changes as counted replacements between 12:22 PM and 12:37 PM MT: 351 replacements in all. The preview program (`mends9/preview.py`) finds every old text the stated number of times in both drafts and writes the files as they would read; it changes no kit file. The manager read the previews of 10, `AGENTS.md`, 08 and 12 whole, and parts of 01, 02, 04, 05, 06 and `kit/PROGRESS.md`. What follows is ruled on the reports and on that read. Each writer amends its own data file; the manager's script changes the config (C207). No reviewer read came before these rulings: one follows them, on the changes as applied. The reports came by message and are not kept as files; what each raised is in the entry that answers it.

Kept as the writers drafted them, no change:

- 03: the sentence on the bracket test.
- 01: the paragraph that quotes W4 without W2.
- 02: the column of pending pictures reads "None".
- 05: its additions.
- `AGENTS.md`: the sentence that quotes W4; "3,000, the upper of the two"; the added Never lines.
- 07 and 09: the new checks.
- 04 and 06: the heading "### The scene pictures and the thing pictures"; facts 4f; the "Decision needed" line dropped.
- 08: the paragraph and the gate of Phase 5.
- 12: row 4 of the table; the wording of the projection; "in the size their names give".
- 00, 10, `kit/PROGRESS.md`: the Vocabulary row "The price test"; the heading "From planning (Dec 1, 2026)"; the headings these files cite, each found in the file it names.
- Mentions of Partner that stood before the round stay (the portfolio copy, house rules 20, 22 and 23, the departure in 00). The round adds none: counted file by file, before and after, in both previews.
- No kit file prints an entry number, a writer's name or a reviewer's name: searched in both previews.

C195. A picture the manager adds later: one wording. Both. [kit_subject_writer, kit_architecture_writer, kit_look_writer, kit_core_writer]
- "Until Brandon has seen it" said less than is meant: seeing is not approving. One wording stands everywhere: a picture added later stands in `keysPending` until Brandon's own words on it are in the config.
- 02, the opening: "A picture the manager adds later comes by addendum and stands in `keysPending`, as a pending picture, until Brandon's own words on it are in the config."
- 05, the row of `keysPending`: "Empty. It stays for a picture the manager adds later by addendum, which stands here until Brandon's own words on it are in the config; its rules stay (above)".
- 06, The approved images: after "It is a pending picture and not a key." comes "It becomes a key only on Brandon's own words on it, once the manager's addendum has put them in the config."
- 00, Which file wins: "until Brandon's last look it is the target for its unit" becomes "until Brandon's own words on it are in the config it is the target for its unit". 00, Vocabulary, the row "Pending picture": "only on Brandon's last look, by addendum, with his words and their time" becomes "only by addendum, with Brandon's own words on it and their time".
- The config, `keysPendingWords`: C207.
- 07, 09, `AGENTS.md`, `kit/PROGRESS.md` and `kit/addenda/README.md` already say it so and stand.
- Files, both: 00, 02, 05, 06, config.

C196. The start check: one sentence in both places, and seven keys. Both. [kit_agents_writer, kit_build_order_writer]
- `AGENTS.md`, Before a start, takes the sentence of 08 word for word: "`film.finalResolution` must hold one of the four answers of the opener (`kit/shared/openers.md`), and `film.finalResolutionWords`, `review.words` and `keysPendingWords` must hold his words." It stands in place of "`film.finalResolution` must hold his answer (it may be \"Ask before final render\") and `film.finalResolutionWords` his words. `review.words` and `keysPendingWords` must hold his words."
- The check is logged with seven keys as they read: `hold.liftedWords`, `quality.hours`, `quality.pickedOn`, `film.finalResolution`, `film.finalResolutionWords`, `review.words`, `keysPendingWords`. 08 has it.
- Files, both: `AGENTS.md`.

C197. The opener check: one wording in three places, and what it leaves to the shared rule. Both. [kit_agents_writer, kit_build_order_writer, kit_core_writer, kit_sound_writer]
- The drafts said "Where a line differs from the config or is missing". A missing field of the opener is the shared rule's, not this kit's: `kit/shared/openers.md` has the first-minute check ("If a required field is missing or an attachment did not arrive, stop and ask for the missing item before starting work."). And an ElevenLabs line that names no number was not covered.
- `AGENTS.md` (The manager) and 08 (Phase 0, step 1), word for word, after the sentence that lists what is compared: "A field of the opener that is missing is the first-minute check of `kit/shared/openers.md`: stop and ask for it. Where a line differs from the config, or one of the three sentences is missing from its Notes, log both as they read under \"Notes from Brandon\" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum."
- 10, the paragraph "You may change a line before you paste", says the same to him, in "you" and "your": "A field of the opener that is missing is asked for before anything is built (`kit/shared/openers.md`). Where a line differs from the config, or one of the three sentences is missing from the Notes, the build logs both as they read, tells the manager in one line, changes no config, and keeps building from the config. Two things follow at once, because they only ever lower a spend. Where your ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call takes the running total past your number (none is made where you name no number) until the manager's addendum. Where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth)."
- 12, section 5, "The limit": its last sentence becomes "Where the ElevenLabs line of the opener Brandon pasted names a smaller number than `elevenlabs.cap`, or no number, no paid call takes the running total past the opener's number (none is made where it names no number) until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth)." Section 10 keeps its sentence on the missing sentence.
- `kit/PROGRESS.md`, Opener: "both readings of every line that differs from the config or is missing" becomes "both readings of every line that differs from the config, and of each of the three sentences that is missing from its Notes".
- The config, `capNote` and `sourceRepo.note`: C207.
- Files, both: `AGENTS.md`, 08, 10, 12, `kit/PROGRESS.md`, config.

C198. What waits for Brandon: six things, and what Review stop 2 holds at the end. Both. [kit_agents_writer, kit_build_order_writer, kit_core_writer]
- His words of Dec 2, 2026, 10:42 AM MT end "then they get access to the full 15,000 to finish the project". The drafts let a build whose sound test he had not answered go on to the final render and `BUILD COMPLETE` with most events silent. That is not the project finished. So: Review stop 2 holds what it held, every further paid ElevenLabs call but the remakes his own notes on the test ask for; and while rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them. Nothing else waits. The manager's call (Dec 2, 2026).
- The list of what can lead to the wait for his answer has six things, the same in `AGENTS.md` (Waits) and 08 (How they run): "Review stop 1 (recording the full film), Review stop 2 (rows 2 to 5 of `elevenlabs.order`, and with them the final render and `BUILD COMPLETE`), Review stop 3 (the final render and `BUILD COMPLETE`), the music file, the one question before the final render (the render host), and the prompt text if it is still missing". Each file keeps what it now says in brackets after the prompt text. `AGENTS.md` ends: "That it covers all six is the planner's call (Dec 1, 2026), and for the prompt text and Review stop 2 the manager's call (Dec 2, 2026)."
- 08, How they run, the bullet on stop 2: "Stop 2 with no answer: no further paid call is made, except the remakes his own notes on the test ask for. Everything else is built, and events with no sound stay silent. Where rows 2 to 5 of `elevenlabs.order` still wait for his approval when Review stop 3 is delivered, the block of stop 3 says so in one line, and stop 3 is delivered again, with a new whole-film preview, once they are bought and placed. The final render and `BUILD COMPLETE` wait for them."
- 08, The three review stops, item 2: after "rows 2 to 5 of `elevenlabs.order`, and the full cap (`elevenlabs.capAfterSoundTest`)" comes "; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (How they run, below)".
- 08, Phase 7, step 3: the list of what must be true before the final render starts gains, as its last item, "no row of `elevenlabs.order` waits for his approval of the sound test".
- 08, REVIEW: "At stop 2 the block gives the credits spent of the first cap, and says what waits there: rows 2 to 5 of `elevenlabs.order`, and the full cap" gains ", and with those rows the final render and `BUILD COMPLETE`". The sentence on stop 3 gains: "Where rows 2 to 5 of `elevenlabs.order` still wait for his approval of the sound test, the block of stop 3 says so in one line."
- `AGENTS.md`, Stop conditions, item 3: "and it never holds the gate of a phase" becomes "It holds the gate of no phase from Phase 2 to Phase 6. While rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops)."
- `AGENTS.md`, The floor: "Every sound the cap and Review stop 2 allow, or its reason logged, with the credit ledger." becomes "Every sound the cap in force allows, or its reason logged, with the credit ledger."
- 10, the table of the three stops, stop 2, "What waits for your answer": "So the rest of the sound list and the full cap wait here" gains ", and with them the final render and the words `BUILD COMPLETE`".
- A build whose cap holds no number keeps its rule: no call is made, Review stop 2 reads `not reached` and holds nothing, and the build ends with its events silent and the reason logged.
- The line of Review stop 2 under Status in `kit/PROGRESS.md` and `review.stops` in the config keep their words: they name what the stop itself holds. `review.note` gains the sentence on the final render (C207).
- Files, both: `AGENTS.md`, 08, 10, config.

C199. 10, "Before you start", item 4: what the reply said is the manager's account. Both. [kit_core_writer]
- The item told as fact what the manager's reply of about 10:47 AM MT listed. Past its opening that reply is not kept word for word. The sentence reads: "your words of Dec 2, 2026, 10:50 AM MT are your yes to the manager's reply of about 10:47 AM MT, which, by the manager's own account (`hold.exchange`), listed 36 hours of quality time, one 4K film and three review stops as still yours to say, with the two final picture sets."
- Files, both: 10.

C200. The line on the picture generator: at the first stop delivered. Both. [kit_look_writer, kit_build_order_writer, kit_agents_writer]
- "When the first review stop is delivered" could be read as Review stop 1. The numbers of the stops are names and not an order, and Review stop 2 is likely to come first. The sentence, the same in 06 and 08: "If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question."
- Files, both: 06, 08.

C201. His music file where the private sound repo does not exist. Both. [kit_architecture_writer, kit_sound_writer]
- `music.sourceDir` is inside the private sound repo. Where that repo does not exist when his file arrives, the file is kept unchanged at the same path in the lead's workspace, which the public repo ignores, and is pushed to the private sound repo once it exists. It is never committed to the public repo.
- 12, section 7 (Music), and 05, Recording and rendering (the sentence "When it arrives it is kept unchanged under `music.sourceDir`, in the private sound repo and not in this repo"), gain: "Where the private sound repo does not exist when his file arrives, the file is kept at the same path in the lead's workspace, which this repo ignores, and is pushed once the repo exists; it is never committed to this repo."
- Files, both: 05, 12.

C202. What Brandon receives names the private sound repo. Both. [kit_brief_writer, kit_build_order_writer, kit_agents_writer, kit_core_writer]
- 01, What Brandon receives; 08, Phase 7, "Brandon receives"; `AGENTS.md`, the deliverable that names the repo: "the repo at its final commit" becomes "the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit". Where there is no private sound repo, because the cap held no number or the repo could not be made, the list says so in one line.
- 08, BUILD COMPLETE, "Repo and links": "the repo, the private sound repo, the live address, the public review page".
- 10, After BUILD COMPLETE, already names the private sound repo and what is in it; it gains ", at its final commit" after the repo's name.
- Files, both: 01, 08, 10, `AGENTS.md`.

C203. 12, the price test: what the manager answers, and that the sound test goes on. Both. [kit_sound_writer]
- The draft measured "the first pass and its remakes" against "the limit", which under the first cap is 2,400 credits and can never hold rows 1 to 5; and it let buying go on "meanwhile", two sentences after "Nothing more is bought until the manager has answered".
- The two sentences from "Where the first pass and its remakes" to "what it would cost." are replaced by: "Where the first pass and its remakes (rows 1 to 5 of `elevenlabs.order`) still fit inside the full cap less the credits kept for his notes under it (`elevenlabs.capAfterSoundTest`, `elevenlabs.heldForNotesNote`) at the charged price, on the model in use or on the other model, the manager answers alone and names the model; a change of model comes by the manager's addendum, as above. Where they fit on neither, the manager puts the numbers to Brandon once. Either way the sound test goes on once the manager has answered, as the addendum resized it, inside the first cap: buying stops before the call that would pass the limit, and the build reports what is unmade and what it would cost."
- The sentence after it, "The cap bounds what is spent whatever the price; a price that differs changes how much the cap buys", stays.
- Files, both: 12.

C204. 12: four smaller points. Both. [kit_sound_writer]
- The dry run. The dry run of `npm run sound` stood only in the rule for a config with no cap. It is made in every build. 12, section 5, the bullet "Buying starts at the start of Phase 2", gains: "Before the first paid call, in every build, a dry run of `npm run sound` adds up the planned credits of every row, U01 and U02 among them, and must equal `totals`; it costs nothing."
- A model named in the build chat does not stop the sound test. After "and buys nothing more on rows 2 to 5 until the addendum; no other work waits." comes "Row 1 goes on: the sound test is how he hears both models."
- The clips of the bracket test. The bullet on the bracket test gains: "The three clips of the bracket test are kept as they came, each with its results of section 6 on its record, and none is made again. The rules of a sound-effects call, a set length and a set ending among them (section 4), are not asked of them: they come from a speech model."
- Section 10, the folders, gain "`audio/private/mix/` (stems and the mixed soundtracks)". The same in 05 (C206).
- Files, both: 12.

C205. 06: the one use of a speech model, and what the terms say of it. Both. [kit_look_writer]
- The line on voice reads: "There is no voice in this project (`elevenlabs.voice`): none in the world and none in the film. The bracket test of the sound test is the one use of a speech model, and its clips are heard there and nowhere else (`elevenlabs.bracketTest`)."
- The ElevenLabs row of Terms of the tools gains, on those clips: "The clips of the bracket test come from a speech model, which Exhibit 4 does not cover. STATED in ElevenLabs' terms of use (https://elevenlabs.io/terms-of-use, read by the manager Dec 2, 2026): \"Except as expressly set forth herein, as between you and ElevenLabs, you retain all rights in and to your Output.\" Whether another term limits a sound made by the speech model is UNKNOWN. The clips are kept as every generated sound is kept, in the private sound repo, and reach Brandon in the chat; none ships."
- Files, both: 06.

C206. 05 and 08: three small points on where sound is. Both. [kit_architecture_writer, kit_build_order_writer, kit_core_writer]
- The pack index has a path. It is `audio/packs.json` in the public repo (`elevenlabs.sourceRepo.packIndex`): text that names each pack, each sound in it, and that sound's start and length. It is not under `public/audio/`, which the public repo ignores. 05 names the path where it first names the pack index among what the repo keeps; 12, section 10, names it in its last bullet.
- The folders of the private sound repo gain `audio/private/mix/`, for stems and the mixed soundtracks (`elevenlabs.sourceRepo.folders.mix`). 05 names it with the other folders.
- A render on his own machine. The film's soundtrack and his music file are in the private sound repo, so a fresh clone of the public repo renders a silent film. 05, the bullet on `render:local`, gains: "Sound is added at the join, and the mixed soundtrack and his music file are in the private sound repo: before `--go` it is cloned at `audio/private/` on that machine, and `README.md` gives the step." 08, Phase 7, step 3: "the steps are `npm run render:local` as `README.md` gives them" gains ", with the private sound repo cloned at `audio/private/` first". 10, After BUILD COMPLETE, the first bullet, gains: "The steps include cloning your private sound repo beside the build's files, because the film's soundtrack is kept there."
- The review page. 05, the last sentence of the bullet on the public review page, becomes: "No sound is on that page as a file of its own, and no sampler and no video of the sound test is on it: its part on the sound is words and numbers, and what is heard on the page is the film (`kit/12-SOUND.md`, 10. Where the sound files live)."
- Files, both: 05, 08, 10, 12, config.

C207. The config, by the manager's script (`mends9/config9b.py`). Both. [the manager; kit_config_writer's report]
- `elevenlabs.capNote`. Its opening becomes: "The cap is the most credits this project may spend. No cap exists without Brandon's words: capWords holds them, and says where the number in force is not one he named himself." Its sentence on the opener takes the wording of C197. Its sentence on a model named in the build chat gains "Row 1 goes on: the sound test is how he hears both models."
- `keysPendingWords`. Its last two sentences become: "The manager moved every picture that stood in keysPending to keys on Dec 2, 2026, before a build had started, and each unit's pictures from its pending list to its keys list (units), so that the kit he starts is the kit his paste speaks of; keysPending is empty and so is every pending list. A picture the manager adds later comes by addendum, and stands in keysPending until Brandon's own words on it are in the config."
- `elevenlabs.soundTest.note`. The sentence on the credits becomes: "credits are counted at statedPrices: modelTest and list from sound/cues.json at statedPrices.soundCreditsPerSecond, and bracketTest is bracketTest.plannedCredits; the three add up to planned; limit is cap less heldForNotes, and what is left under it pays the remakes of row 1." And it says how a program tells that he has approved: "approvedWords holds his words when it does not begin with the words Not approved yet."
- `elevenlabs.sourceRepo`. New key `packIndex`: "audio/packs.json". `folders` gains `mix`: "mix". The note names both, says "no pack holds one sound alone", and gains the rule for the missing sentence of the opener (C197).
- `elevenlabs.bracketTest.note` gains the sentence on its clips (C204).
- `mix.note`: "the first mix he hears" gains "; the videos of the sound test and the samplers are single sounds, not a mix".
- `review.note`: after "rows 2 to 5 of elevenlabs.order, and the full cap (elevenlabs.capAfterSoundTest)" comes "; and while those rows wait for his approval, the final render and BUILD COMPLETE wait for them (kit/08-BUILD-ORDER.md, The three review stops)".
- `music.note` gains the sentence of C201.
- The Desert only, `keys.LOOK.note`: "Brandon's own pick, of Dec 1, 2026, and the target of the look." becomes "One of the two pictures Brandon named as his favorites on Dec 1, 2026 (words); the manager took it as the single target because he could not tell the two apart (wordsReading). It is the target of the look."
- `keys.LOOK` keeps no list of units: the look pick is the target of the look for every unit.
- Added text holds no double quote, backslash or backtick. No number changes; `sound/cues.json` does not change.
- Files, both: config.

C208. `kit/PROGRESS.md`: the change of 12:15 PM MT to `sound/cues.json` has its line. Both. [kit_core_writer]
- Under the line of Dec 2, 2026, 10:24 AM MT comes: "- Dec 2, 2026, 12:15 PM MT: `sound/cues.json` was made final with the kit. Its `status` no longer says draft and names the first cap and the full cap; the new field `sound_test` holds the manager's test list for Brandon's sound test and its counted credits, the same as `elevenlabs.soundTest` in the config, which wins if the two differ; `budget_note` names the cap in force. No cue, count, length or credit changed."
- Files, both: `kit/PROGRESS.md`.

C209. The rule of C181 on the order of a slot, reworded; the config stands. Both. [kit_config_writer]
- C181 had every slot print W4 first. `elevenlabs.capWords` rests on his own words of 10:42 AM MT and prints those first, then W4. It stands. The rule reads: a slot that rests on his yes of 10:50 AM MT prints W4 first; a slot that rests on his own words of 10:42 AM MT prints those first, whole, and W4 after.
- C181 had each line of the read-back marked as the manager's own words. In `hold.exchange`, the fourth string, the four lines follow one mark, "four lines, each in the manager's own words:". It stands.
- Files: none.

Points the reports raise, ruled, no file changed:

- Desert 08, the scorpion "as it lies in its end bay ... and no nearer" against the creature motion test and `scorpion.test`; Swamp 08, "which hides the alligator's line under the planks" (kit_build_order_writer, carried over from its report on the eighth round). Both were closed in the second part of the eighth round (C172, C174, C175): the drafts read "for the stop it lies in its end bay as it is then built" and "from which the planks hide the alligator's line where it passes the deck". Read again in the previews: no contradiction stands.
- 04, "For a unit whose picture stands in `keysPending` ...", and 08, "its keys and any picture of `keysPending`" (kit_look_writer, kit_build_order_writer): rules for a picture added later. They stay.
- 05, the start-up check: an empty `keysPending` and empty `pending` lists are not failures; nothing in the check asks for an entry. It stays.
- 12, sections 8 and 9, "the first mix he hears": true beside the sound test, whose videos play single sounds. 12 says so in section 9, and `mix.note` now says it too (C207).
- 10, "Before you start", items 3, 6 and 7 (kit_core_writer): they tell the repo as it stands once the kit is at the root and the draft's own README is gone. They are true from the second commit of the finalization on, which is the first state a build can be started from.

## Ninth round, the last pass: what the writers sent back, ruled at 12:54 PM MT, Dec 2, 2026

All eight writers named in C195 to C208 amended their own data files between 12:51 PM and 12:53 PM MT. The preview program then counted 374 replacements, none bad. What they raised is ruled here; three entries change text.

C210. The sentences that say sound never holds a gate. Both. [kit_agents_writer, kit_build_order_writer]
- Under C198 the final render and `BUILD COMPLETE` wait while rows 2 to 5 of `elevenlabs.order` wait for his approval of the sound test. Three older sentences said that sound never holds a gate, with no exception. They are true of a sound that cannot be made; they are reworded so that no builder reads them as leave to render the final film before he has answered.
- 08, How a gate line is met: "Sound: exists, or the log says why not; it never holds a gate." becomes "Sound: exists, or the log says why not; a sound that is not made never holds a gate. The one wait is his approval of the sound test: while rows 2 to 5 of `elevenlabs.order` wait for it, the final render and `BUILD COMPLETE` wait for them (The three review stops)."
- `AGENTS.md`, Stop conditions, item 4: "is not a blocker: sound never holds a gate." becomes "is not a blocker: a sound that is not made never holds a gate. What waits for his approval of the sound test is in item 3."
- `AGENTS.md`, Sound: "Sound never blocks a gate or changes a pixel." becomes "A sound that is not made never blocks a gate, and sound never changes a pixel. The one wait is his approval of the sound test (Stop conditions, item 3)."
- 12, "Sound never blocks a gate that is about the picture.", and 08, Phase 2, "It holds only further paid ElevenLabs calls, and never the gate of this phase.", stand.
- Files, both: `AGENTS.md`, 08.

C211. What waits at Review stop 2 is said the same wherever it is said. Both. [kit_sound_writer; kept: kit_brief_writer, kit_core_writer]
- 12, sections 5 and 9: "What waits there is everything after the sound test: rows 2 to 5, and the full cap" gains "; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops)".
- Kept as the writers carried it beyond the places C197 to C199 named: 01, the soundtrack line on Review stop 2; 10, "What you will see", item 4; `kit/PROGRESS.md`, the calls "the sound test and Review stop 2" and "the opener check", and The hold.
- Files, both: 12 (01, 10 and `kit/PROGRESS.md` as sent).

C212. The pack index and the mix folder, named where the kept files are listed. Both. [kit_look_writer, kit_core_writer]
- 06, What is committed: "the pack index" gains ", `audio/packs.json`"; "stems and the mixed soundtrack" gains "(`audio/private/mix/`)" where the row says where the sound files are.
- 10, After BUILD COMPLETE: the list of what the private sound repo holds gains "the stems and the mixed soundtracks" before "and your music file, unchanged".
- `kit/PROGRESS.md`, the call "where the sound files live": "The live world loads packs, several sounds in one file" gains ", none of one sound alone, named in the pack index, `audio/packs.json`, in this repo".
- Files, both: 06, 10, `kit/PROGRESS.md`.

Ruled, no file changed:

- The Desert's `LOOK`, called "Brandon's own pick" in 02 and elsewhere (kit_subject_writer). His words name two favorites, pictures 1A and 1B, and say he cannot tell them apart; the manager took 1B as the single target. Every file of the Desert kit that prints his words prints them with that reading and with the manager's choice (`AGENTS.md`, 01, 02, 04, 06, 07), and the files that only name `LOOK` point to its entry in the config, which holds `words` and `wordsReading`. So "his own pick" stands in those files: 1B is one of the two pictures he picked. The config's note on the key says it exactly (C207), and its sentence reads: "One of the two pictures Brandon named as his favorites on Dec 1, 2026 (words); the manager took it as the single target, because Brandon said he could not tell the two apart (wordsReading). It is the target of the look." This replaces the wording C207 gave, in which "he" could be read as the manager.
- 05 and 12: the sentences of C201 and C206 carry no mark of their own (kit_architecture_writer). They follow from the private sound repo, whose bullet carries the mark. They stand.
- 12, the dry run stands twice, once for every build and once inside the rule for a config with no number (kit_sound_writer). Both are true. They stand.
- 12, row 1 of the table, "one remake of each test file that failed a check", beside "none is made again" for the clips of the bracket test (kit_sound_writer): the bullet is the narrower rule. It stands.
- 06, the sentence on the clips of the bracket test stands at the end of the ElevenLabs row (kit_look_writer). It stands there.
- 01, the sentence on his music file names the private sound repo and points to 12, 7. Music, where the rule for a missing repo stands (kit_brief_writer). It stands.
- `AGENTS.md`: the seven keys of the start check are logged as 08 says; `AGENTS.md` does not repeat the list (kit_agents_writer). It stands.
- 08, Phase 0, step 6, as the writer sent it: "Where the line he pasted names another number than `elevenlabs.cap`, or no number, the opener check of step 1 says what follows." Kept.

## Ninth round, the read of the previews: ruled at 1:17 PM MT, Dec 2, 2026

What was read. Before anything was applied, both kits were written out as they would stand after the round (a preview, touching no kit), and each was read twice by readers who change nothing: once for the start and whose word each thing rests on, once as a builder walking the first hours. The four reports came at 1:03 to 1:04 PM MT. Each finding below was weighed by the manager. The changes are the manager's own (`mends9/data_zz_manager.py` for the kit files, `mends9/config9c.py` for the config); where the words changed stand in a writer's mend of this round, that mend's new text is corrected, and no writer's data file is changed on disk.

C213. Whose word settles the final picture set. Both. [the manager; files of kit_core_writer]
- Found by both process reads: five sentences said that Brandon's words of Dec 2, 2026 settled the final picture set. `keysPendingWords` says otherwise: the manager's reply offered him words for the pictures and he did not use them; his answer is a yes to the whole reply; he has not answered the read-back; so the opener he pastes says that the set is approved, and his paste is his word for it.
- `kit/PROGRESS.md`, "Brandon's words of 11:51 PM MT", "What Dec 2, 2026 changed": the picture set leaves the list of what his words of that day settled, and the line gains "The final picture set is not settled by those words alone: the opener he pastes says that it is approved and that its pictures are the targets, and his paste is his word for it (`keysPendingWords`)."
- `kit/PROGRESS.md`, The hold, "What his words of Dec 2, 2026 settled": the same; the line now ends "So the opener he pastes names the hours, the resolution and the stops and says that the final picture set is approved, and his paste is his word for it".
- `kit/PROGRESS.md`, "Nothing is open before a start": the five lines are filled, "four by his words of Dec 2, 2026, and the fifth, on the final picture set, by those words together with the opener he pastes".
- 10, Start the build, the Notes row: "The first says what your words of Dec 2, 2026 settled: the hold on the final plan is lifted. The second says that the final picture set is approved, with its pictures as the targets: you have not said that in words of your own."
- 10, What is settled, The look: "Every scene and thing picture of the final picture set is a key too (`keysPendingWords`). You have not approved the set in words of your own: the opener says in its Notes that it is approved and that its pictures are the targets, and your paste is your word for it."
- Swamp only, the idol in `S12b` (`kit/PROGRESS.md` and 10): it is no longer "closed by his words". It is closed because `S12b` is a key of the final picture set, which the opener he pastes approves (`world.openArt`); a note of his at a review stop can still change it.
- Files: `kit/PROGRESS.md`, 10 (both; the idol lines Swamp only).

C214. The final render, rows 2 to 5, and a stop that is delivered again. Both. [the manager; file of kit_build_order_writer]
- Found by both builder's reads and one process read: the last condition of the final render, "no row of `elevenlabs.order` waits for his approval of the sound test", turns true the moment the addendum lands, before anything of rows 2 to 5 is bought or placed; and no line said whether an approval of Review stop 3 given to a preview without those sounds still stands.
- 08, Phase 7, step 3: the condition gains "; and, where he has approved it, rows 2 to 5 have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them".
- 08, The three review stops, How they run, "Stop 2 with no answer": where stop 3 is delivered again, the final render and `BUILD COMPLETE` wait for his answer to that delivery; an approval he gave to the earlier one stands for what it showed. Reason: stop 3 is his look at the whole piece, and a film without most of its sound is not the whole piece.
- 08, the same list, the Status lines: a stop that is delivered again reads `waiting` again from that delivery. The line of Review stop 2 reads `approved` only once the manager's addendum has put his words in `elevenlabs.soundTest.approvedWords`; between his words and the addendum it stays `waiting`.
- Files, both: 08.

C215. An opener whose ElevenLabs line names a smaller number than the config, or none. Both. [the manager; files of kit_agents_writer, kit_build_order_writer, kit_core_writer, kit_sound_writer; config]
- Found by the Desert builder's read: "no paid call takes the running total past the opener's number" did not say whether the credits kept for his notes come off that number. With 2,000, which is inside his own words, one reading buys the whole sound test and keeps nothing for his notes, the other stops the test list part of the way.
- The rule is now simpler and lower: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call is made until the manager's addendum. Where the line names a number, that addendum sets the cap to it and with it the credits kept for his notes and the test list. Reason: the test list is made so that every group and every kind of sound is heard, and a list cut short in its own order is not that test; the sound test is bought in Phase 2, hours after the opener check, so the addendum is there first.
- Places: `AGENTS.md`, the opener check; 08, Phase 0, step 1; 10, Start the build; 12, 5. Spending, The limit; `kit/PROGRESS.md`, the call "the opener check" and the Opener section, which now names the two things that follow at once; `elevenlabs.capNote`.
- Files, both: `AGENTS.md`, 08, 10, 12, `kit/PROGRESS.md`, config.

C216. The price test. Both. [the manager; files of kit_sound_writer, kit_core_writer; config]
- Found by both builder's reads: the charge was compared with the stated price "rounded to the nearest credit". The first call is 1.5 seconds at 11 credits a second, which is 16.5, so the words settled neither 16 nor 17 and half a credit could stop all buying. And no line said that the price-test call is one of the six clips of the model test.
- 12, 5. Spending, The price test: "That call is the model test's own clip of that sound on that model, one of the six, and is not bought a second time." and "A difference of less than one credit is the account's rounding: it is logged and buying goes on". Buying stops where the charge differs by one credit or more.
- The same in `elevenlabs.priceTest.note`; 10 and 00 say "by a credit or more".
- Files, both: 12, 10, 00, config.

C217. What row 1 remakes, and the one exception to the order of spending. Both. [the manager; file of kit_sound_writer; config]
- 12, 5. Spending: the six clips of the model test are kept as they came "and none is made again: the one remake of row 1 is for a take of the test list that failed a check". The row itself is unchanged.
- 12, 5. Spending, and `elevenlabs.orderNote`: "Nothing lower is bought while something higher is unmade" gains its one exception: the remakes his notes at Review stop 2 ask for are row 7, and they are bought at once, while rows 2 to 5 still wait.
- Files, both: 12, config.

C218. The ignore file. Both. [the manager; files of kit_build_order_writer, kit_sound_writer, kit_architecture_writer; config; the repo root]
- Found by both builder's reads: the kit said that the public repo ignores `audio/private/` and `public/audio/`, and no file named the ignore file or the step that writes it. Phase 0, step 7, clones the private sound repo before anything is scaffolded, and the build commits after every step.
- Each repo now ships `.gitignore` at its root, with the kit, holding the two lines `audio/private/` and `public/audio/`. The build adds its own lines below them.
- 08, Phase 0, step 7: the lead reads it before the clone and, if a line is missing, adds it and commits that first; after the clone, `git status` in the public repo must list nothing under `audio/private/`. 12, section 10, 05, the folder list, and `elevenlabs.sourceRepo.note` name the file.
- Files, both: 08, 12, 05, config, `.gitignore`.

C219. What waits at Review stop 2, said whole in the three places that stopped short. Both. [the manager; files of kit_sound_writer, kit_build_order_writer, kit_core_writer]
- 12, 5. Spending, "After the sound test": "rows 2 to 5, and the full cap" gains "; and while those rows wait, the final render and `BUILD COMPLETE` wait for them".
- 08, Phase 2, and `kit/PROGRESS.md`, the row of Phase 2: "It holds only further paid ElevenLabs calls" loses "only" and gains the same sentence. This replaces the last line of C210, which let the Phase 2 sentence stand.
- Files, both: 12, 08, `kit/PROGRESS.md`.

C220. Small wordings. Both. [the manager]
- `AGENTS.md`, Before a start: the sentence on `elevenlabs.cap` and `elevenlabs.heldForNotes` reads as 08 has it.
- 10, Before you start, 3: "Two places would say it", and both were rewritten "and neither says draft now".
- 08, the wait for his answer: the prompt text "holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it", as `AGENTS.md` has it.
- 10, the count of the sound list: where real prices are higher, the manager answers alone where the whole sound list still fits inside the full cap, and brings Brandon the numbers only where it does not, as 12 has it.
- 12, section 10: the pack index is imported by the world's code at build time, so the live world gets it inside its code; `AGENTS.md` names its path. The same in `elevenlabs.sourceRepo.note`.
- The private sound repo is created whatever `elevenlabs.cap` reads, because his music file, the stems and the mixed soundtracks are kept in it too (08, Phase 0, step 7). So "because the cap held no number" leaves the three sentences on what he receives where there is no private sound repo (`AGENTS.md`, 08, 01); they now read "because the opener he pasted did not name it or the repo could not be made".
- Files, both: `AGENTS.md`, 08, 10, 12, 01, config.

Ruled, no file changed:

- The model test's key, which clip is A, is written in `audio/records/model-test.md`, in the public repo, before he has answered Review stop 2 (the Desert builder's read). The clips go to him with no model name so that no name is in the message he hears them in; the record is the build's own, and the stop's message does not point to it. It stands.
- The Desert's look: "The manager took 1B as the single target on Dec 1, 2026, because he could not tell them apart" (the manager's own question while reading). The sentence stands straight after his own words, which say it. It stands.
- The time marker of this round's dated calls in `kit/PROGRESS.md` is filled when the round is applied; the check of the kits now fails on any marker left.
- Whether the whole first pass and the tests still fit under the full cap less the credits kept for his notes under it (the Swamp builder's read; not checked there). By the numbers on file: Swamp 9,777 + 420 + 81 = 10,278; Desert 9,560 + 288 + 81 = 9,929; the limit is 15,000 less 2,000, 13,000. They fit.
- 10 of the Desert, "Your pick is the key `LOOK`": the first lines of the same file print his words and the manager's choice between his two favorites. It stands.
- `kit/PROGRESS.md`, the call "where the sound files live", as the core writer last worded it (12:56 to 12:57 PM MT, after C212): "The live world loads packs, several sounds in one file and none of one sound alone, copied into `public/audio/` at build time; this repo ignores `public/audio/` too. The pack index, `audio/packs.json`, is text in this repo and names each pack and each sound in it. The live address is deployed from the lead's workspace, so it carries the packs." Kept.
- The engine's own after-check counts a mend as bad where a later mend of the same round changes words inside it; sixteen of the writers' mends are changed that way by their own later mends. The check used instead: after the round is applied, every kit file must equal its preview, byte for byte.

## Ninth round, the confirm pass: ruled at 1:39 PM MT, Dec 2, 2026

What was read. After C213 to C220 the previews were written out again, and the same four readers, who change nothing, read the lines that had changed. Their reports came at 1:22 to 1:25 PM MT. No report found a fault in whose word a thing rests on, and none found C213 to C220 open. All four found the first point below, and one of them called it a narrow blocker; the others are small. The changes are the manager's own (the list `FIXES2` in `mends9/data_zz_manager.py` for the kit files, `mends9/config9d.py` for the config). What changed, word by word: `mends9/c221-changes.words.txt`.

C221. The hold of the opener check, written where the buyer reads it. Both. [the manager; files of kit_agents_writer, kit_build_order_writer, kit_core_writer, kit_sound_writer, kit_architecture_writer; config]
- Found by all four reads: by C215, an opener whose ElevenLabs line names a smaller number than the config, or no number, or whose Notes leave out the sentence on the private sound repo, holds every paid call until the manager's addendum. That hold stood only in the words of the opener check. Nothing wrote it down, and `npm run sound` is run hours later, often by another agent, and reads the config, where the cap still reads 3,000.
- `kit/PROGRESS.md`, Status, gains one line, after the line of Review stop 3: "- Opener hold: not checked". The opener check writes its result there: `none`, or what is held back. `npm run sound` makes no paid call unless the line reads `none`. A hold written there is changed to `none` only on the manager's addendum.
- Places: the opener check, the same words in `AGENTS.md`, in 08, Phase 0, step 1, and in `kit/PROGRESS.md`, the call "the opener check"; `kit/PROGRESS.md`, how the Status lines read, and the Opener section; 05, the line of `npm run sound`; 08, the first lines, Phase 2, step 9, and Phase 5, item 1 ("no hold of the opener check stands"); 12, 5. Spending; `AGENTS.md`, Never; `kit/addenda/README.md`; `elevenlabs.orderNote` and `elevenlabs.capNote`.
- Files, both: `AGENTS.md`, 05, 08, 12, `kit/PROGRESS.md`, `kit/addenda/README.md`, config.

C222. An opener without the sentence on the pictures. Both. [the manager; files of kit_agents_writer, kit_build_order_writer, kit_core_writer]
- Found in the confirm pass: the opener check said what follows where the ElevenLabs line or the sentence on the private sound repo is missing, and nothing for the sentence on the pictures. By C213 that sentence is the one thing that makes his paste his word for the final picture set.
- Where it is missing, the pictures of `keys` stay the targets by the manager's call, and no status and no review block says that Brandon approved the set until the manager's addendum brings his words on it. It holds no work: the targets are the same pictures either way. 10 tells him so, and that the manager asks him.
- Places: the opener check (`AGENTS.md`; 08, Phase 0, step 1; `kit/PROGRESS.md`); 10, Start the build.
- Files, both: `AGENTS.md`, 08, 10, `kit/PROGRESS.md`.

C223. Review stop 3, delivered again; and a film whose generated sound is missing. Both. [the manager; files of kit_build_order_writer, kit_core_writer; config]
- Found in the confirm pass: C214 had stop 3 delivered again only where rows 2 to 5 still waited for his approval when it was first delivered. Three cases were left open. Rows 2 to 5 approved, but not yet all bought and placed when stop 3 goes out. His music file arriving after a delivery of stop 3, where the cut is re-timed and the film he approved is no longer the film that is rendered. And a build in which no paid call can be made at all, where the condition of the final render on rows 2 to 5 could never turn true.
- 08, The three review stops, How they run, "Stop 2 with no answer": where the sound test has been delivered and the whole-film preview of stop 3 does not carry rows 2 to 5, because they still wait for his approval or are not yet all bought and placed, the block of stop 3 says so in one line, and stop 3 is delivered again once they are bought and placed. Placing them is a change the freeze allows the teams: they fill their events and move no timing. The freeze is logged again on the commit that holds them, the new delivery is made from that commit and carries a new whole-film preview, and the stills of the earlier delivery stand, since placing a sound changes no picture.
- 08, the same list, a new line, "Stop 3 again for the music": where his music file arrives after a delivery of stop 3, the cut is re-timed to its bars, the freeze is logged again, stop 3 is delivered again with a new whole-film preview, and the final render waits for his answer to that delivery. That the re-timing is allowed is the planner's call of Dec 1, 2026; that it is a new delivery of stop 3 is the manager's.
- 08, the same list, a new line, "Stop 3 while no sound can be bought": where Review stop 2 reads `not reached` when stop 3 is delivered and no paid call can be made as things stand (the config holds no number, a hold of the opener check stands, the private sound repo could not be made, or buying has stopped for the manager's answer), stop 2 holds nothing and the final render is not held by the sound: the block of stop 3 says in one line what generated sound the film carries, if any, and why it carries no more, and his approval of that delivery accepts the film as it showed it. It rests on `AGENTS.md`, Stop conditions, 4: a sound that is not made never holds a gate. Where a paid call can still be made, the block says the same, and the final render waits until row 1 has ended and stop 2 is delivered.
- 08, Phase 6, step 4, the freeze: the two changes it allows the teams are named, the re-timing to his music file and the placing of the sounds of rows 2 to 5 that waited for his approval; each logs the freeze again and is a new delivery of stop 3.
- 08, Phase 7, step 3, the final render: Review stop 3 is approved in his words "on its latest delivery"; the whole-film preview he approved "was cut to" his music file; and the condition on the sound is told by the line of Review stop 2 under Status. `approved`: rows 2 to 5 have ended, each file kept and placed or logged as unmade with its reason, and the preview he approved carried them. `waiting`: the final render waits for his approval of the sound test. `not reached`: it waits while a paid call can still be made; where none can be made as things stand, the block of the delivery he approved said what generated sound the film carries and why it carries no more.
- 08, Phase 5, item 1: what it says of a config with no number holds wherever stop 2 reads `not reached` and no paid call can be made as things stand.
- 10, the three stops, and `review.note`: stop 3 can come to him again without a note of his, in the two cases above; the final render waits for his answer to the latest delivery; where the film of stop 3 carries no generated sound, or not all of it, its block says so in one line, and why.
- Files, both: 08, 10, config.

C224. Small wordings. Both. [the manager]
- The price rule reads the same in 10 and in `elevenlabs.soundTest.note` as in 12 and `elevenlabs.priceTest`: buying stops if the price charged "on the first call on either sound model" differs from the stated price "by one credit or more".
- 10, the count of the sound list: the manager answers alone where the whole sound list still fits "inside the full cap less the credits kept for your notes under it".
- The two ignore files are told apart by name: "The Git ignore file, `.gitignore`" (08, Phase 0, step 7) and "the Vercel ignore file, `.vercelignore`," (09, two lines).
- 05, Hosting and the live address: `/audio/private/` is one of the lines of `.vercelignore`, so that a deploy made from a workspace never uploads the source sounds.
- 10, Before you start, 7: the list of what the repo's `main` carries at its root gains `.gitignore`.
- What row 1 remakes, said as C217 has it wherever the row is told: "one remake of each test file that failed a check" becomes "one remake of each take of the test list that failed a check" (`AGENTS.md`, 00, 01, 05, 07, 08, 10, 12, `kit/PROGRESS.md`, `elevenlabs.order`, row 1, `elevenlabs.soundTest.note`). 12, section 4: "a take of the test list at the end of row 1".
- Files, both: `AGENTS.md`, 00, 01, 05, 07, 08, 09, 10, 12, `kit/PROGRESS.md`, config.

Ruled, no file changed:

- The count of the credits (asked again in the confirm pass). The first pass and the tests fit under the full cap less the credits kept for his notes under it: Swamp 9,777 + 420 + 81 = 10,278, Desert 9,560 + 288 + 81 = 9,929, against 13,000. With every planned remake the sum is 13,081 in both kits (Swamp 10,278 + 2,803; Desert 9,929 + 3,152), 81 over: the remake numbers are the manager's proposed budget of Dec 1, 2026, set as 13,000 less the first pass less the model test, and the 81 of the bracket test came after. They are a record and not a limit (`sound/cues.json`, `budget_note`): remakes are paid from what the first pass leaves under the cap less the credits kept for his notes, and `npm run sound` stops at that limit. Nothing is changed.
- The model test's key in the public repo before he has answered Review stop 2 (asked again): the reason given under C213 to C220 holds. It stands.
- The time marker in `kit/PROGRESS.md`: the check of the kits fails on any marker left once the round is applied. Nothing in the kit changes.
- The engine's after-check now also reads the manager's two lists against the previews: each new text of `FIXES2` stands once, and no old text of it is left. The sixteen lines of the writers' own mends named under C213 to C220 are the only ones it prints.

## Ninth round, the second confirm pass: ruled at 1:48 PM MT, Dec 2, 2026

What was read. After C221 to C224 the previews were written out again, and the same four readers, who change nothing, read the lines that had changed. They were asked for blockers only. Their reports came at 1:41 to 1:45 PM MT. None reported a blocker. Each named three wordings, in one line each; where more than one reader named the same wording it is one point below. The changes are the manager's own (the list `FIXES3` in `mends9/data_zz_manager.py` for the kit files, one clause of `review.note` in `mends9/config9d.py` for the config). What changed, word by word: `mends9/c225-changes.words.txt`. No reader has read these last wordings: the manager read each of them in its place in both previews, and the round is applied on that.

C225. Five wordings from the second confirm pass. Both. [the manager; files of kit_agents_writer, kit_build_order_writer, kit_core_writer; config]
- What his approval is taken for (three of the four readers, who called it the nearest to a blocker). By C223 a film that carries no generated sound, or not all of it, can be approved at Review stop 3 where no paid call can be made as things stand. Its block said what sound the film carries and why. It did not tell him that his yes lets the final film be rendered that way. The block now says in one line "what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves" (08, The three review stops, How they run, "Stop 3 while no sound can be bought"). The condition of the final render names the same three things (08, Phase 7, step 3). 10 and `review.note` say: "where no more can be bought as things stand, the same line says that the final film is rendered that way if you approve" (in the config, "if he approves"). Where a paid call can still be made, the block no longer says "the same": it says what generated sound the film carries and that the rest is still to be bought.
- The cases in which no paid call can be made (two readers). The two lists in 08 (Phase 5, item 1; How they run, "Stop 3 while no sound can be bought") read as closed and left out two cases that `AGENTS.md`, Stop conditions, 4, names. Both gain "the ElevenLabs key is missing or cannot be used, paid calls fail".
- What the freeze lets the teams place (three readers). 08, Phase 6, step 4, read "the sounds of rows 2 to 5 of `elevenlabs.order` that are bought after it, where they waited for his approval of the sound test", which is narrower than "Stop 2 with no answer". It reads "the sounds that are bought after it", which also holds a remake that his notes on the sound test ask for after the freeze. 10, the three stops, loses "because it waited for your approval of the sound test" for the same reason.
- When stop 3 is delivered again (one reader). "once they are bought and placed" never turns true where a file of rows 2 to 5 ends unmade. It reads "once those rows have ended, each file of them kept and placed or logged as unmade with its reason", the words of the final render (08, How they run, "Stop 2 with no answer").
- An opener without the sentence on the pictures (two readers). "no status and no review block says that Brandon approved the set" left out the quality check message and the `BUILD COMPLETE` block, and gave no word to use in their place. It reads "no message to him says that Brandon approved the set until the manager's addendum brings his words on it: where a message would say "its approved picture", it says "its picture"" (`AGENTS.md`; 08, Phase 0, step 1; `kit/PROGRESS.md`).
- Files, both: `AGENTS.md`, 08, 10, `kit/PROGRESS.md`, config.

Ruled, no file changed:

- 09, the row "no event on the list is silent in the mix" (one reader, for the record). On a film that C223 lets be rendered with no generated sound, or not all of it, the row reads as failed. That is true of such a film, and it stops nothing: 08, Phase 7, step 7, lists what still fails and does not loop on it. It stands.
- `.gitignore` at the root of the public repo (one reader). No preview holds it, because it is not a file of the kit draft. The manager writes it at the root of each repo in the commit that makes the kit final, with the lines `audio/private/` and `public/audio/`, and the check of the kits fails where either line is missing.
- The time marker in `kit/PROGRESS.md` (one reader, again). It is filled when the round is applied, and the check of the kits then fails on any marker left.
- The engine's after-check reads `FIXES3` with `FIXES2`. The sixteen lines of the writers' own mends named under C213 to C220 are still the only ones it prints.

## Ninth round, applied: written at 2:07 PM MT, Dec 2, 2026

What was done, in order. Every number below is MEASURED: it is what the step printed.

- Before anything was written, both kits were written out again as previews from the files as they stood, and compared with the previews the readers had read and the manager had ruled on: the same, file for file. The count before the apply: 446 changes, every old text found as often as it must be.
- The round was applied to both kits at 1:59 PM MT. First the 446 exact replacements (the writers' and the manager's, `mends9/engine.py`), then the manager's edits to the config: 14 in the Swamp and 15 in the Desert (`config9b.py`), 5 and 5 (`config9c.py`), 6 and 6 (`config9d.py`). The time of the apply stands in `kit/PROGRESS.md`, in six places a kit.
- After it, every file of each kit was compared with its preview: 27 files a kit, each the same byte for byte but for the time, which a preview carries as a marker. So what the readers read is what the kit holds. The after-check printed its sixteen known lines and no other (the eight a kit named under C213 to C220).
- The check of the kits (`checks/check_kits.py`) was brought to the final state before the apply (`checks/patch_final.py`, 27 exact replacements on the check as it stood). On the previews it found no problem. It was then tried on a copy of the previews with eight faults put in by hand: one of the manager's sentences without its mark, the first cap called his number, a sound test list one cue short, a wrong checksum on a key, a smaller number in the ElevenLabs line of the opener, the hold sentence gone from the opener's Notes, a wrong time marker, and a changed "Opener hold" line. It named all eight, in eleven lines.
- The root of each repo, written by the manager for the commit that makes the kit final: `README.md` (the repo's page, written at 2:02 PM MT by `root-page/make_root_readme.py`, every number read from the config), and `.gitignore`, with the lines `audio/private/` and `public/audio/`. The draft's page, `planning/kit-draft/README.md`, is removed.
- The check was then run on each kit where it stood, and on a copy of each repo with the kit moved to the root: no problem in either. The count of his words (`calc/quotes_on_list.py`, with the manager's file of his messages) found what it found in the eighth round and nothing new: one run of six everyday words in the Swamp's `kit/02-SUBJECT.md`, which stays.
- The papers of this round were searched before they were copied into the repos: for runs of words from the mails between Partner and the manager, for runs of Brandon's words outside the listed quotes, and for paths and names of the manager's machine. One paragraph was reworded for it, the one that tells Partner's reading of the eighth round: it had followed the mail too closely. Nothing it rules changed. The kit's own rule on where generated sound may live keeps its wording.
- How the kit becomes final in each repo: two commits. The first holds every change of the round, with the kit still in `planning/kit-draft/`. The second moves `AGENTS.md`, `kit/`, `config/`, `world/` and `sound/` to the root and changes no file.

What this round did not do, for the record:

- No reader read the kits after C225; the manager read each of its wordings in its place in both previews.
- The working files on the manager's machine from which parts of the kit were first written (tables of `kit/02-SUBJECT.md`, the writers' briefs) were not brought in line with the final text. They are in no repo, and nothing is made from them again.
- No sound was generated, no account was opened, no repo was created, and nothing was spent.

## After the kits were final: addendum 001, written at 3:56 PM MT, Dec 2, 2026

Why. Partner checked both kits as they were pushed at 2:24 PM MT, before the start lines went to Brandon. Its answer came at 2:40 PM MT: both kits pass, each with one addendum of four parts, A to D, and no kit file is written again. What it ruled is given here and in the addendum in the manager's words; its mail is not copied. The addendum is `kit/addenda/001-hosting-pushes-opener.md` in each repo, the same text but for the repo's names, the commit and the line numbers. It has five parts, and the fifth is the manager's own. Partner's check marked its parts as a must, two shoulds and a small one. The addendum drops those marks: every part of it holds alike.

C226. His words on hosting are on the list of the contract (the manager's call (Dec 2, 2026)).

- His message of Dec 2, 2026, 1:23 PM MT, was written in Partner's chat, not in the manager's. The manager read it in that chat's history (MEASURED). It has two paragraphs. The second, on where things are hosted, was added to section 4 of `KIT-DESIGN.md` at 3:17 PM MT, before any kit file used it, to be quoted whole or not at all. The check gave it without its last sentence; the list and the addendum carry the paragraph whole, as the rule for his words of that day asks. The first paragraph is about the portfolio and is not on the list.
- `calc/quotes_on_list.py`, check B, which looks for runs of his words outside the listed quotes, now also reads the sections of the manager's file of his messages that are headed as written to the Partner chat. Before, it read only those written to the manager's chat.

C227. Addendum 001, Part A: where things are hosted (41 rules).

- Partner's, in the manager's words. His paragraph is newer than the kit, and where the two differ it comes first. The world, once finished, and the public review page are hosted on Vercel, on his own account: those are what a visitor opens. A link that a visitor follows never goes to a Perplexity address. While the build runs, its copies stay on the build chat's hosting and are private. A gate that names the live address or a look signed out is met at the working copy, looked at signed in; the look signed out is run once, at delivery, on Vercel. No gate before `BUILD COMPLETE` waits for Vercel. The repo deploys on Vercel as it stands, and the review page is a page of the same site. He is asked once, at Review stop 3, to connect a Vercel project, and nobody tries his Vercel with a credential he has not handed over. No pack of generated sound is at a public address until he has answered where generated sound may live, so the world on Vercel is silent until then.
- The manager's calls in it, each marked there. What is done if a working copy shows in public, and that the kit's "fix the publishing yourself" no longer applies on the build chat's hosting (rules 5 and 6). How a gate is met where no browser of the build can open the private copy, and where the headset permission is measured (rules 8 to 10). The review page as a plain page that is measured apart and comes into the built site with the delivery commit (rule 13). No pack in anything sent to Vercel, and no deploy to Vercel from a workspace (rule 17). The film: how its file reaches Vercel is UNKNOWN, the lead proposes a route by Review stop 3, and the page stays out of the built site until a route is ruled (rules 18 to 21). What Vercel costs him: two locks in `vercel.json`, both shut from the first pushed commit on, and few marked commits (rules 22 to 26). The asking, his go and the read at GitHub (rules 29 to 31). `BUILD COMPLETE` never waits for Vercel, `Vercel pass owed`, the Vercel pass and what a fix in it may touch (rules 32 to 38). What is written where, with a `README.md` that names no Perplexity address from its first version on (rules 39 to 41).
- The rank, the manager's call. In the kit's order the house rules come before an addendum. Part A rests on his words of Dec 2, 2026, which come before both, so the whole of Part A, with the manager's calls in it, holds against the four house rules it touches: the two on publishing the review page, the one on sending the package at the finish, and the deploy check. Parts B to E set no house rule aside. This is flagged to Partner.

C228. Addendum 001, Part B: a failed push (5 rules).

- Partner's, in the manager's words. Nothing is bought while the private sound repo has not taken the newest push. Two failed pushes in a row to either repo: one line to the manager at once, and the paid calls rest until that repo takes a push again. Free work goes on.
- The manager's calls: `npm run sound` checks it before each paid call (rule 2); one failed push to the public repo, by itself, does not rest the buying (rule 5).

C229. Addendum 001, Part C: an edited opener (7 rules).

- Partner's, in the manager's words. The whole pasted block is compared with the block of `kit/10-KICKOFF.md`. Any difference goes to the manager at once in one line. Until the manager's addendum the build reads each difference the cheaper and the less public way, does what both readings allow, and makes no paid call. The manager's addendum comes within the hour. Where a sentence on the hold has been deleted, that is such a difference.
- The manager's calls: what is not a difference, and that words outside the block are his words of that day (rule 2); what is done where neither reading is cheaper or less public (rule 4, its second sentence); what the addendum says where the answer is his to give (rule 6, its second sentence); what is done meanwhile where a sentence on the hold is gone (rule 7).

C230. Addendum 001, Part D: the first cap, and clock times (3 rules). Partner's, in the manager's words: the kit told half of how 3,000 came to stand in the opener, and the addendum tells the other half, by the manager's own account; 3,000 stands, and it is his to change before he pastes; a time of day without a zone is Mountain Time.

C231. Addendum 001, Part E: the copy of the shared rules (4 rules; the manager's call (Dec 2, 2026), flagged to Partner).

- The finding. Step 2 of Phase 0 copies six files of the studio's shared rules into `kit/shared/`. MEASURED at 3:33 PM MT on a fresh fetch of the private repo that holds them: since the commit the kits' copy was taken at, one of the six has changed, `PERPLEXITY-FACTS.md`, and in it only a new section on his Vercel plan and the line with the date. That section holds details of his account. The build repos are public.
- The ruling. Phase 0 copies the other five and leaves `kit/shared/PERPLEXITY-FACTS.md` as it stands. The lead reads the newer file where it lies and follows it. Nothing of that section is written into a repo, and no paper here holds any of it. It stands until Partner or Brandon says otherwise.

How the addendum was made:

- One template serves both projects (`addendum-001/template_001.md`). The line numbers in the lists at the end of each part are found in each kit by the opening words of each line (`phrases_001.json`, 99 of them; `locate_001.py`). A phrase that is not found exactly once in a kit stops the writing.
- `make_addendum_001.py` fills the template for each repo and replaces the last line of `kit/addenda/README.md`, which read "None yet.", by a line that names the addendum. It takes his paragraph from section 4 of `KIT-DESIGN.md`, so that the paragraph is printed whole and from one place.
- No kit file was rewritten and no key of the config changed. The addendum is 199 lines and 5,325 words in each repo (MEASURED).

What the two builder readers found, and what changed for it. They are the readers with no memory of the planning, one a project. Their reports came as chat messages and were not saved as files; this is the manager's account of them.

- The first read (3:27 to 3:33 PM MT). The rank of the addendum against the house rules was not said. `vercel.json` was not asked for before the first push. The skip step would have stopped the build that he starts by connecting. No rule covered a film without a route, a build on Vercel that fails, or a fix that touches the world. One failed push to the public repo could be read two ways. A project found connected already would have published before his word. Nothing marked the Vercel pass that is still owed after `BUILD COMPLETE`. A dozen lines of the kit were not listed. The opening said four parts where there are five. Each was taken up: the rank sentence, the short list of what a builder does differently, rules 21, 23 to 26 and 29 to 38 of Part A, rule 5 of Part B, the second sentence of rule 4 of Part C, rule 4 of Part E, and the lists.
- The second read (3:40 to 3:42 PM MT). The first answer to the build he starts by connecting was to let a build through while the branch had never been deployed. Both readers found that it stayed in after the asking, and that its commit could itself put the world up before his word where a project had been connected unseen; one called that a blocker. The rank sentence named only the review page. No line said what a Vercel pass does that can settle only a part. The design was changed, not mended: nothing is let through, connecting is meant to put nothing up, and his word in the build chat is the go (rules 29 to 31). The rank sentence names four house rules. Rule 35 gained its last sentence.
- The third read (3:48 to 3:50 PM MT). The asking would have told him as a fact what nobody has tried. A word of his that comes before the asking was not ruled. A build that the skip step stops still counts as a deployment against his quotas, with every push. The Vercel pass could have started on the manager's word alone and marked a commit. A mark in a commit's message can be matched by accident. Another Root Directory would leave `vercel.json` unread. Changed for it: the asking says what is not tried and what follows if Vercel builds all the same (rule 29); what his go is, and that a word before the asking is answered with the asking (rule 30); two locks, both shut outside a marked commit, so that a push starts no deployment (rules 23 and 24); no commit is marked in the pass without his go (rule 35); the Root Directory is in the steps (rule 28).
- The last read (3:52 to 3:55 PM MT). Both readers: every finding closed, and no way found, following the lines to the letter, to put the world or the page in public view before his go. What is left is Vercel not doing at the connecting what its pages say, and the asking tells him so before he connects. Two small things were reworded by the manager at 3:54 PM MT: the asking says that Vercel starts no build at the connecting or starts one and stops it, and rule 24 says which lock each proof shows.

Measured, stated and unknown:

- MEASURED by the manager at 3:33 PM MT: GitHub listed no deployment, no status and no check run for either repo, so no Vercel project had built either.
- STATED by Vercel's pages, read on Dec 2, 2026, and tried by nobody here: https://vercel.com/docs/project-configuration/git-configuration (which branches deploy), https://vercel.com/docs/project-configuration/vercel-json (the skip step and how its command ends), https://vercel.com/docs/environment-variables/system-environment-variables (what that command can read), https://vercel.com/docs/project-configuration/project-settings (a build that the skip step stops is shown as canceled and counts as a deployment) and https://vercel.com/guides/how-do-i-use-the-ignored-build-step-field-on-vercel (any ending but 0 builds).
- UNKNOWN: whether the skip step also runs on the build that Vercel starts when a project is connected; what Vercel writes at GitHub for a build that was skipped or for a push that started none; whether his Vercel can be deployed to from a chat at all; how the file of the film reaches Vercel; whether a browser of the build can open the private working copy.

The checks, on the last version (3:54 PM MT): the check of the kits found no problem; the count of his words found what it found before and nothing new, the one run of six everyday words in the Swamp's `kit/02-SUBJECT.md`; the search for private words found in the addendum only what is meant to be there, the two chat links, his paragraph and the line numbers of the opener.

What was not done, for the record:

- Nothing was tried on Vercel. The manager has no account there and no credential of his.
- No reader read the two rewordings of 3:54 PM MT.
- Partner had not read the addendum when this was written. It reads the two commits and answers; what it changes comes as a commit after them.
- No sound was generated, no account was opened, no repo was created, and nothing was spent.

## After the builds had started: addendum 002, written at 6:10 PM MT, Dec 2, 2026

Why. The kit and addendum 001 plan a new chat for each build, titled with the project's name and (Building). On Dec 2, 2026, between 5:11 and 5:31 PM MT, Brandon did it another way and added two things, and the builds found a fault of the tools on their first evening. Addendum 002 is `kit/addenda/002-this-chat-first-cap-compilation.md` in each repo, the same text but for the repo's names, the commit and the line numbers. It has four parts, A to D. All of its rules are the manager's calls. Partner was told of the calls of Parts A to C by mail at about 5:35 PM MT and had not read the addendum when it was pushed; its mails are not copied here.

What happened, in order (Dec 2, 2026, Mountain Time):

- 4:57 PM: the manager mailed each planning chat what to do if the opener were pasted into it and not into a new chat: ask him once whether he wants the build started there.
- 5:11 PM: he wrote one line in each planning chat. The manager read it as no start, since no opener came with it, and no build started on it.
- 5:28 PM: he pasted the opener into each planning chat. STATED by each chat in its mail to the manager, which gave the block in full. MEASURED by the manager at 5:47 PM, on those mails: each block is the opener of its kit, line for line.
- 5:29 PM: one line of his in the manager's chat, on the chats that already exist.
- 5:30 PM: asked by each chat, he picked the answer that starts the build there.
- 5:31 PM: one line of his in the manager's chat: the first cap as a number of his own, and the sound test as an audio file, given to him in the manager's chat.
- About 5:35 PM: the manager's first `MANAGER:` mail to both chats with the calls that are now Part A, a reply to him, and a mail to Partner. Both builds log that mail at 5:34 PM.
- 5:43 PM (the Swamp) and 5:46 PM (the Desert): the first commits of the two builds, by their times in git. Each build logs the opener word for word with no difference from its kit, and each waited for this addendum to carry his words.
- 6:01 to 6:04 PM: the fault of Part D, found by the Swamp's lead and, apart from it, by the manager's check of the kits.

C232. His words of that evening are on the list of the contract (the manager's call (Dec 2, 2026)).

- Section 4 of `KIT-DESIGN.md` gained four entries, each to be quoted whole or not at all: his line of 5:11 PM in each planning chat, his line of 5:29 PM in the manager's chat, his picked answer of 5:30 PM in each planning chat, and his line of 5:31 PM in the manager's chat. The entry of 5:11 PM was added at 5:59 PM, after both builds had quoted it in their logs; the other three before any kit file used them.
- The line of 5:31 PM is voice-typed. The manager reads it as: the first cap for ElevenLabs is 3,000 credits for each of the two projects, and the sound test is to reach him as an audio file as well, one compilation of its sounds, in the manager's chat. The reading is given beside the quote wherever the quote stands, marked as the manager's.

C233. Addendum 002, Part A: this chat builds (9 rules).

- The chat a project was planned in is its build chat. He settled that twice, by where he pasted the opener and by his answer. The chat does not change its own title; the mark at the end of a title is his to set, and nothing waits on it. The opener check reads the project's name as the title without its mark.
- What a planning chat remembers is not the plan. The build works from a fresh clone, opens no picture of the planning days, and makes new helpers. Nothing from the folders of the planning days goes into the repo, and none of it is deleted: if the disk runs short, the manager is told before anything is removed.
- Memory. A long chat is cut sooner, and the kit is too long to be read whole after every cut. The Desert's lead found that and logged its way; the manager took it over for both: after a cut the lead reads `kit/PROGRESS.md`, the addenda and the shared rules whole, and of the files a step names those the step rests on. In Phase 0 every kit file is read whole once. Notes are never the plan. If turns fail for length, the lead tells the manager, and the build never moves itself to another chat.
- One chat at a time builds a project and pushes to its repo.

C234. Addendum 002, Part B: the first cap is his own number (6 rules).

- From 5:31 PM MT on Dec 2, 2026, 3,000 credits is his own number for the first cap of each project. Until then it was the manager's number inside the range he had named. No number of the config changes: `elevenlabs.cap` was 3,000 already.
- `elevenlabs.capWords` gains his words and their reading at its end, in the commit that brings the addendum. Nothing that stood there is removed, so the key still tells how the number stood before. The change is one exact replacement of one line of each config, made by `addenda/make_addendum_002.py`.
- Unchanged: the credits kept for his notes, the limit of the sound test's row, the 15,000 after his approval, and house rule 17. Each project has its own cap and its own ledger.

C235. Addendum 002, Part C: the sound test as one audio file (13 rules).

- Review stop 2 stays as the kit has it, videos and all. Added to it: one audio file that plays what the videos play, in the same order, with two seconds of silence between its parts, and a time list beside it, since he cannot see what he hears. It costs no credits. Nobody in the build can hear, so it is checked by machine.
- Both files go to the project's private sound repo. The lead mails the manager one line; the manager fetches both and gives them to him in the manager's chat, because that is where he asked for them. His answer counts wherever he gives it.
- Why the private repo and his own chat only. STATED by ElevenLabs (https://elevenlabs.io/creative-terms, Exhibit 4, section 2, read by the manager on Dec 2, 2026): output may not be made available as isolated audio files or as a collection of sounds. The manager's reading, which is no lawyer's: a compilation for the buyer's own review is not that, and a compilation at a public address would be.

C236. Addendum 002, Part D: a file is attached as a copy (6 rules).

- MEASURED by the Swamp's lead at 6:02 PM and by the manager at 6:04 PM, each apart from the other: the step that attaches a file to a delivered message writes a block of content credentials into the file where it lies. The look pick of the Swamp, attached from `references/approved/` as Phase 0, step 5 of the kit asks, gained 12,733 bytes and lost its sha256; its picture data stayed the same byte for byte. The changed file was in one commit of that build, and its lead put it back in the next. The manager's own commit that put it back was not needed and was never pushed. MEASURED by that lead: a video is changed the same way. UNKNOWN: an audio file.
- The rules: a file is attached as a copy from a folder git ignores; what is logged or compared is measured on the file in its place; where bytes count, a file travels by git or with its sha256; a build's commit never changes a file that lies under `references/`; and a picture of `keys` that such a step changed is put back from the repo's own history, which is not the stop of `AGENTS.md`, Stop conditions, 1. The sha256 on record is never changed to fit a file.

C237. The tools and the checks.

- `addenda/template_002.md`, `phrases_002.json`, `locate_002.py` and `make_addendum_002.py` do for addendum 002 what the files of addendum 001 did. The builds had rewritten the line of `kit/PROGRESS.md` that one phrase looked for, so that phrase now finds the heading of the section. Line numbers are given as each repo stood at the commit the addendum names; the builds' logs move on from there.
- `checks/check_kits.py` was written for the kit before a build. Since 5:30 PM, `kit/PROGRESS.md` is each build's own file, and the check still asks it for the two status lines of a build that has not started, takes eight sentences of the Desert's log for unmarked words of the manager's, and takes the clock time 6:02 PM for a number that left the Swamp's kit in an earlier round. Those findings are no faults of the kit. The check gets a mode for the build later. It did find the changed look pick, at 6:02 PM, by its sha256.
- The checks on the last version: the count of his words found what it found before and nothing new, the one run of six everyday words in the Swamp's `kit/02-SUBJECT.md`; the search for private words found in the addendum only what is meant to be there, the link to the manager's chat.

What was not done, for the record:

- No reader but the manager read addendum 002 before the push, and Partner had not read it.
- Nobody has made a compilation yet, so nothing of Part C is tried. Whether attaching changes an audio file is not measured.
- No sound was generated, no call was made to ElevenLabs, and nothing was spent.

## After the builds had started: addendum 003, written at 6:59 PM MT, Dec 2, 2026 (this record: 7:07 PM MT)

Why. Addendum 002, Part A, rule 8, had the lead read `kit/PROGRESS.md`, every addendum and the shared rules whole after every compaction. That sentence was the manager's, and it was wrong for a chat that had planned the project before it built it. MEASURED by both builds and mailed to the manager at 6:44 PM MT: six compactions in each chat since 5:30 PM MT, the last of them four to seven minutes apart, each followed by about 200 KB of reading in the Swamp's chat and 232 KB in the Desert's, and that reading by itself brought on the next. Both asked for a ruling. The Desert's lead had also acted once before its reading (a commit, a push and a mail; one damaged word, mended in 091633f).

What happened, in order (Dec 2, 2026, Mountain Time):

- 6:44 PM: both builds' mails.
- 6:51 PM: the manager's call, mailed to both builds, nine rules, in force from the mail.
- 6:59 PM: addendum 003 pushed, Swamp 09c9cfc on f301cba, Desert 56683cb on 091633f. One new file and one line at the end of `kit/addenda/README.md`. No config key, no other kit file.
- 7:00 PM: both builds mailed the commit. 7:01 to 7:02 PM: the Desert's lead merged it (40bfc2e), read it whole and applied it (e8b3081). 7:05 PM: Partner mailed for its check.

C238. Addendum 003, Part A, the card (rules 1 to 3). All of it is the manager's call (Dec 2, 2026).

- Rule 1: after a compaction the lead reads eleven named sections of `kit/PROGRESS.md` and the end of its Session log, the README of the addenda, Part A of 003, the paragraph under Never in `AGENTS.md`, the sheet of the unit in hand and its own notes.
- Rule 2: everything else is read from disk when the step in hand rests on it.
- Rule 3: seven kinds of step are never done from what is remembered across a compaction, each with its reading named: a paid call or any step of the sound; a file attached to a message; a push, a merge or a helper's branch; anything put where others can open it; a helper started or briefed; a status or a question for Brandon; a score, a unit called done, a review stop or a hold.
- Two things the file has that the mail of 6:51 PM did not: the paragraph under Never in rule 1, and what rule 1 says of a Session log that names no compaction (its last ten lines). The Desert's log is kept by spans of time and names no entry by compaction.
- MEASURED by the manager at f301cba and 091633f: the eleven sections hold 12,395 of the 111,665 bytes of the Swamp's `kit/PROGRESS.md` and 15,439 of the 120,416 bytes of the Desert's. Part A is 1,722 bytes of the addendum's 6,514.
- MEASURED by the Desert's lead, mailed 7:04 PM: 25,079 bytes read after its compaction of about 6:51 PM, and 17,067 more for the steps then in hand, where it had been 240 to 250 KB; no compaction in the 13 minutes after.

C239. Addendum 003, Part B (rules 4 to 9). The manager's call (Dec 2, 2026).

- Whole readings once in each phase and when an addendum arrives; a helper may read whole for the lead and write an index. A turn that begins with the memory uncut reads nothing again as a duty. A mail of the manager's is logged in two lines at most, and what prints much is run by a helper or written to a file. The first line under Status names the addendum. A new chat comes only through the manager and Brandon, as before. Each build reports once, MEASURED, the bytes read after a compaction and the minutes between two.
- The lines it bears on, by number at the commit it names: addendum 002, line 47; `AGENTS.md`, line 86; `kit/08-BUILD-ORDER.md`, line 29; `kit/PROGRESS.md`, line 3; `kit/addenda/README.md`, line 3.

C240. The tools and the checks.

- `addenda/template_003.md` and `make_addendum_003.py` write the addendum into both repos. Nothing is written unless every heading the addendum names exists once (fourteen sections of `kit/PROGRESS.md`, seven headings of `AGENTS.md`, the parts of addenda 001 and 002), the Never section of `AGENTS.md` is one paragraph, `kit/shared/` holds six files, and each of five phrases is found exactly once.
- `checks/check_build.py` raised two false alarms of its own at 6:53 PM: `kit/FAULTS.md` and `kit/REQUESTS.md`, which step 15 of Phase 0 has the builder start (`kit/08-BUILD-ORDER.md`, line 59). It now knows those two and the unit sheets under `kit/sheets/` as the builder's files. The version before is kept as `checks/check_build.before-builders-files.py`.
- The checks: `check_build.py` read 0 problems in both repos before the addendum (after that mend) and 0 with it, on the commit before the push. The search for private words found in the new files only the link to the manager's chat and the file name of addendum 002 (and two older lines of the README that it has found before). The count of his words reads as before: one run of six everyday words in the Swamp's `kit/02-SUBJECT.md`, nothing new.

What was not done, for the record:

- No reader but the manager read addendum 003 before the push, and Partner had not read it. A builder reader was asked to read it at 7:07 PM, after the push.
- The papers of this addendum (this record, the template and the tool) are not in the repos yet. They go in with the next entry of the manager's notes, so that the builds have one merge and not two.
- The Swamp's lead has not yet reported its bytes and minutes under the new rules.

## After the builds had started: addendum 004, written at 7:51 PM MT, Dec 2, 2026 (this record: 7:54 PM MT)

Why. Three things came together in the hour after addendum 003.

- A reader that the manager set to it played 003 through as a lead whose memory had just been cut. Everything the card named existed and every line number was right. It still found steps that a lead could get wrong to the letter: nothing said that a marked picture is never opened or what is done when the blocked-turn notice stands, a commit was not among the kinds of step, and that each `FOR THE MANAGER:` line is mailed stood in no addendum.
- Both leads went on from the summary of a compaction before they had read anything, more than once each, and said so plainly in their mails (7:24, 7:25, 7:39 and 7:49 PM). In the Swamp's chat a status went out with two attached copies, and at the next compaction two messages to a helper and a first try at the private publish, which the hosting refused. In the Desert's chat a commit and a push, twice. Neither found harm.
- The Desert's lead started six helpers that only read on its own machine, each with a full clone of 1.6 GB. Its disk fell from 6.2 GB free to 72 MB in about two minutes. Nothing was lost.

Partner's rulings of that evening (its check of 003, and its answers on Blender scripts, content credentials, who asks Brandon and the comparison pictures) had reached the builds by the manager's mail of 7:18 PM only. A mail does not outlast a compaction, so 004 puts them on disk.

What happened, in order (Dec 2, 2026, Mountain Time):

- 7:07 PM: Partner passed addendum 003 with no change, and ruled that four things which reach every project of his are Partner's to bring to Brandon, once, from the morning of Dec 3.
- 7:11 PM: the reader's report on 003. 7:18 PM: both builds mailed Partner's calls. 7:19 PM: Partner confirmed them, with the working reading on content credentials.
- 7:22 to 7:33 PM: 004 drafted. 7:33 PM: two readers asked to play the draft through before the push. One reader's turn was blocked by a filter of the platform; it was not asked again, and its task was given to no other helper. 7:39 PM: the other reader's report. 7:41 to 7:46 PM: third draft. 7:47 PM: the same reader's second, short pass: every earlier finding mended, none mended wrongly, eight smaller points, seven of them mended in the fourth draft.
- 7:51 PM: addendum 004 pushed, Swamp 76458f5 on 7691b92, Desert 5be6cc1 on 379c9ea. One new file. In `kit/addenda/README.md` the line for 003 is reworded and a line for 004 is added. No config key, no other kit file.
- 7:52 PM: both builds and Partner mailed the commits.

C241. Addendum 004, Part A, the card again (rules 1 to 4). It stands in the place of Part A of 003. All of it is the manager's call (Dec 2, 2026).

- Rule 1 is an order, which 003 did not have. If the newest thing in the chat is the blocked-turn notice: pause the wake-up and end the turn, and when Brandon's message has come, the reading first. Otherwise the reading is the next thing done, before any commit, push, merge, publish, status, mail, message to a helper, attached file or brief, also one that is due and that the summary names as next. Then the check of the approved pictures, then one line in the Session log. A compaction begins no new task.
- Rule 2, the reading: twelve sections of `kit/PROGRESS.md` ("Blocked turns" is the twelfth) and the end of the Session log; the README of the addenda, Part A of 004, the paragraph under Never in `AGENTS.md`; the unit's sheet as a text file; the lead's one file of notes. No picture.
- Rule 3: everything else when a step rests on it. A compaction drops a loaded skill.
- Rule 4: ten kinds of step, where 003 had seven. New: a picture opened or handed on (and none of the pictures under `planning/` is opened by the build), a commit, any message that carries a line for the manager, a message that changes what a helper does, a wait, a removal to make room. A print from before the compaction serves if it stands whole and git shows the file unchanged; where that is not plain, the file is read.
- MEASURED by the manager at the commits named: Part A is 4,618 bytes of the addendum's 22,032 (Swamp) and 22,236 (Desert). The twelve sections hold 20,501 of the 154,669 bytes of the Swamp's `kit/PROGRESS.md` and 20,851 of the 162,441 bytes of the Desert's.
- MEASURED by the leads since 003 and mailed: 28 to 32 KB read after a compaction, 19 to 43 KB more for the steps in hand, compactions 14 to 22 minutes apart, where it had been four to seven minutes and 200 KB and more.

C242. Addendum 004, Part B (rules 5 to 11): the rest of 003, mended. The manager's call (Dec 2, 2026).

- Rule 5: whole readings may be shared out, `kit/PROGRESS.md`, the older addenda and the shared files among them; they are not begun again after a cut (one line of the Session log per file); an index is a note and lives on a helper's branch that is never merged, under `out/work/` or in the helper's report, never under `kit/`.
- Rule 6: a kit file is never read by its end. Rule 7: a helper saves its brief word for word to a file that git ignores and reads it again after a cut.
- Rule 8: one sentence that has to stand in every summary, because in the moment after a compaction the summary is all a lead has. The manager's mail carries it as an instruction. STATED by a helper of the manager's, from its own compaction: its summary kept the instructions of a mail word for word and its own lines only in other words. Whether a lead's summary is made alike is UNKNOWN; each lead says once, after its next compaction, whether the sentence stood.
- Rule 9: the first line under "Status" names 004, the command of the picture check and the notes file.
- Rule 10: room on the lead's disk. A helper on the lead's machine that only reads takes no clone. One that needs a tree shares the lead's objects. Removed without asking, with a log line: what a command or a download makes again and no running step uses. Never without the manager's word: the folders of the planning days, the notes and indexes, an unpushed commit, a bought sound not yet in the private repo, what exists on that machine alone and would take long to make again. MEASURED on the manager's machine: a tree of main without `references/`, `planning/` and `sound/` that shares a clone's objects is under 3 MB.
- Rule 11: rule 9 of 003 is done; both builds sent the line.

C243. Addendum 004, Part C (rules 12 to 18): the calls that came by mail, on disk.

- Rule 12, mail to the manager (the manager's call; part 4 of its mail of 5:34 PM): each `FOR THE MANAGER:` line is mailed as well; one line at the end of a phase and at a review stop.
- Rule 13, Blender scripts. Partner's, in the manager's words: until Brandon has chosen a licence for the repo, no file that imports `bpy` goes onto `main`; what such files make may go there; the Desert's four, merged before the ruling reached that chat, stay, and no history is rewritten. The manager's, added: the files of such a branch that do not import `bpy` may go onto `main`; where the kit has a script as the recipe of what it makes, the script is committed on the work branch and the row on `main` names the branch and its commit. The reason is Blender's own page on scripts that use its Python interface (https://www.blender.org/about/license/). It is never a stop.
- Rule 14, content credentials. Partner's ruling, with the manager's working reading and Partner's yes to it: no tool is ever run on a file to take such a block out; a new file made out of a generated picture is no removal if the picture stays in the repo untouched and the new file is entered with its recipe; where a change of format loses the block, the entry says so. The policy's line is section 3, item 4 (https://www.perplexity.ai/hub/legal/aup); the page shows the version that takes effect on January 1, 2027, and whether the version in force until then has the line is UNKNOWN. No legal judgement.
- Rule 15, who asks Brandon (Partner's): the licence, Vercel's switch for training, ElevenLabs' switch for sharing and how generated pictures may be shown are Partner's to bring to him, once, from the morning of Dec 3, 2026. The build asks none of them and holds nothing for them.
- Rule 16 (Partner's): until the comparison pictures exist, units are judged as `kit/07-QUALITY-BAR.md` has it under "Until the sets exist".
- Rule 17, licences of what ships (the manager's): notices go into the built site, not the repo; CC0 packages and an unchanged MPL-2.0 build tool stand beside the kit's four; an OFL font takes its licence text along.
- Rule 18, details of an account (the manager's, with Partner's addition): nothing that describes an account goes into the repo, the hosting account included; what a project spends against its cap is no such detail; no new line repeats the name of the ElevenLabs plan.
- The lines it bears on, by number at 7691b92 and 379c9ea: addendum 003, lines 5, 7 to 25, 29, 31, 33, 35, 39; `AGENTS.md`, lines 62, 86, 149, 257, 258; `kit/08-BUILD-ORDER.md`, lines 29 and 32; addendum 002, line 44; `kit/06-ASSETS.md`, lines 152, 164, 165, 182 (Swamp) and 163, 175, 176, 193 (Desert); `kit/09-QA-GAUNTLET.md`, line 109 (Swamp) and 110 (Desert).

C244. The tools and the checks.

- `addenda/template_004.md` and `make_addendum_004.py` write the addendum into both repos and reword the README's line for 003. Nothing is written unless every heading the addendum names exists once (fifteen sections of `kit/PROGRESS.md`, eleven headings of `AGENTS.md`, the parts of addenda 001 to 003 and six rules of 002 by their first words), every phrase behind a line number is found exactly once, the Never section of `AGENTS.md` is one paragraph, `kit/shared/` holds six files, `out/work/` is ignored by git, no licence file exists, and what the addendum says of files that import `bpy` is what `git grep` shows at the commit: none on the Swamp's `main`, four on the Desert's.
- The drafts were written into sparse trees of both repos that share the clones' objects, and each named line of both was printed by code and read.
- `checks/check_build.py` showed fourteen problems at 7:49 PM, all of one kind and none real: the Desert's build had written the root page anew in Phase 0, as addendum 001, Part A, rule 39, has it do, and the kit's checks of that page ran on the build's page. Where a commit that is not the manager's changed the root page, the check now lays out the page as the kit was made final. The version before is kept as `checks/check_build.before-readme-fix.py`.
- The checks: `check_build.py` read 0 problems in both repos before the push (after that mend) and 0 after it. The search for private words found in the new files only the link to the manager's chat, the address of the policy and the file name of addendum 002 (and two older lines of the README that it has found before). The count of his words against the list is as it was: one known run of six plain words in the Swamp's `kit/02-SUBJECT.md`.

What was not done, for the record:

- Partner had not read addendum 004 when it was pushed. It was mailed for its check at 7:52 PM.
- The second reader's play-through of the Desert's draft was never made (its turn was blocked). The Desert's draft differs from the Swamp's in one point of rule 13 and in line numbers, and those were checked by code.
- One of the reader's eight later points is not mended by a rule: `kit/sheets/` does not exist yet. A sheet is written before its unit starts, and rule 2 says so.
- The papers of addenda 003 and 004 (this record, the templates and the tools) are not in the repos yet. They go in with the next entry of the manager's notes, one commit per repo.

What followed the push of addendum 004 (written at 7:59 PM MT, Dec 2, 2026):

- 7:55 PM: Partner mailed that it had read addendum 004 whole at both commits and passed it, with no change asked. The manager's two additions to rule 13 stand as the manager's calls. Partner's reason for its ruling on Blender scripts, in the manager's words: a work branch that is pushed is as public as `main`, and the ruling was never meant to cure that; it is there so that `main` never holds a file which the licence Brandon picks would force out, since that would mean rewriting history, while a branch can simply be dropped.
- The UNKNOWN of rule 14 is closed. MEASURED by Partner, and at 7:56 PM by the manager through a page reader: the version of the policy that is in force until January 1, 2027 (https://www.perplexity.ai/hub/legal/aup-prior-2025-07-08, headed as the prior version, last updated July 8, 2025) has the same line as section 3, item 4. The addendum's sentence stays as pushed; the next addendum says that the line is in force now.
- The platform's own page on marks (https://www.perplexity.ai/hub/legal/ai-content-marking-detection, last updated December 2, 2026), read by Partner and at 7:56 PM by the manager. What it says, in the manager's words: a file exported from the platform (PDF, PNG, JPEG, WebP or MP4) gets content credentials, and audio is not among the kinds it lists; the maker of a model may add a second mark, a watermark inside the pixels or the sound; a mark can be lost when a file is edited or converted; the policy does not allow marks to be removed; and a mark made for software does not stand in for a visible label where a law asks for one. It bears out the working reading of rule 14. That is how the manager reads it and not legal advice. If any page of his needs a label that people can see is a question Partner takes to Brandon.
- For the next addendum, when one comes, and not before: the closed UNKNOWN above; and what a build does once Brandon has approved a final (Partner brings him wording on Dec 3; nothing changes for these builds now, both are in Phase 0).
- The papers of addenda 003 and 004 (this record, the two templates, the two programs and the check for a running build) go into both repos with the commit that carries this paragraph.

## After the builds had started: addendum 005, written at 12:16 AM MT, Dec 3, 2026 (this record: 2:24 AM MT)

Why. Between the push of addendum 004 (7:51 PM MT, Dec 2) and midnight both builds ended Phase 0 and Phase 1, the Desert bought its sound test, and the manager ruled by mail as things came up: 26 mails to the two builds between 7:52 and 11:56 PM. Three things made one file of them necessary.

- Many of those calls hold for both builds and had gone to one. A mail does not outlast a compaction, which is the reason addendum 004 gave for its Part C. STATED by the leads in their mails: the Swamp's chat was at its twenty-fifth compaction by 11:55 PM, the Desert's at its twenty-seventh by 12:34 AM.
- Some calls had been changed or withdrawn within hours: the marks of a tool that describes a sound, the list of remakes drawn up on those marks, and a test of the cause that was planned in four cells, then in stages, then closed. A lead that held an earlier mail alone could have acted on a withdrawn call.
- MEASURED by the manager at 11:52 PM on the Desert's `main`: all 101 rows of `parts/PARTS.json` read `built`, every shape and surface written in code between 10:07 and 11:33 PM, no model, map or light sheet tracked, and the gate read the mark alone. The kit rules such surfaces out by name, and no line of it said what a row may rest on or what a gate must read. The ruling of 11:56 PM needed a rule that holds for both builds.

What happened, in order (Dec 2 and 3, 2026, Mountain Time):

- Dec 2, 7:52 to 11:56 PM: the 26 mails. Each build logs the manager's mails under "Calls by the manager" in its `kit/PROGRESS.md`.
- 11:23 PM: a helper of the manager's that only reads was set to the mails. It wrote a digest of them, then a first draft with a list of what each rule rests on. Its report came at 11:40 PM: Parts A to I, 53 rules, 4,499 words, and eleven points it was unsure of.
- 11:42 PM: the hold on the Desert's quality clock and Review stop 1, by mail. 11:56 PM: the ruling on what a part is made of, nine points, by mail.
- By 12:15 AM, Dec 3: the manager's edits to the draft, each an exact replacement that fails unless its words are found once; Part J written new from the ruling (rules 54 to 61). The filled text of each repo was written to a scratch file and read whole by the manager.
- 12:16 AM: addendum 005 pushed, Swamp ea70d63 on 84a1c36, Desert 70de0f7 on 998e81c. One new file of 225 lines, 61 rules in Parts A to J, and one new line in `kit/addenda/README.md`. No config key, no kit file.
- 12:19 and 12:20 AM: both builds and Partner mailed the commits.

C245. Addendum 005, Parts A to D (rules 1 to 24): the calls that came by mail on how a build works, on git, hosting and pages, on the walk, and on pictures, the cut and the film. All of it is the manager's call (Dec 2, 2026).

- Part A, working rules. Rule 1: the lead's notes are kept to what the steps in hand need. Rule 2: rule 1 of addendum 004 is counted from the first step made with the summary in hand; what stands behind the summary is done and not done again; where that cannot be told the lead writes UNKNOWN. Why, MEASURED by both leads on Dec 2: steps made with the whole memory can stand behind a summary, six seconds apart at the Swamp and under a minute at the Desert, so some of the slips the leads had logged may have been none. Rule 3: a status does not end the turn. This rule was wrong and no longer holds (see below, and addendum 006, rule 1). Rule 4: no bracketed numbers on the Links line of a status. Rule 5: two files of the kit that read against each other are settled by "Which file wins", and what that leaves goes to the manager in one mail. Rule 6: rulings on one build's own things stand as mailed.
- Part B, git, hosting, pages. Rule 7: a check suite opened by the hosting's app shows that the app can see the repo, and no build. Rule 8: the look after a publish may be a fetch with no account and no cache or a browser signed in nowhere; a refusal by a bot check is no proof of a wall. Rule 9: "validated at startup" means the whole config is checked at the start of each program on the build's side; the page a visitor loads carries the keys it reads and nothing else of the file, cut by code when the site is built. Why: a page that held the whole file to check it would hand his quoted words and the address of the manager's chat to every visitor, which both leads had MEASURED in their built pages. Rule 10: a temporary address handed out by a publish is written nowhere and left to run out. Rule 11: in live and autopilot the view fills the window; the hosting tool's check of the look stays on. Rule 12: a notice for every shipped package and decoder before anything is built on the hosting, with a check that fails without one. Rule 13: the handle of a saved credential stands in no tracked file. Rule 14: a commit's message says what the records say at that commit, and a merge commit carries the trailer.
- Part C, the walk. Rule 15: the walk table is made by a helper started fresh for it, because a blocked turn in the lead's chat holds the whole build. Rule 16: the cue list is read before a ruling on an open point of the table, and a reader who did not write the table reads the cue list against it before Phase 1 is called done. Rule 17: the inventory stays as the reading it was. Rule 18: a proof of the table counts once a test shows it failing on a table broken in the way it guards against. Why, MEASURED by a helper of the manager's on the Desert's table: of 41 breaks, 16 passed the proofs as they stood.
- Part D, pictures, capture, the cut, the film. Rule 19: `formats.captureFovDegrees` is the width of the view. Rule 20: the cut list stands on whole bars now, and the rough cut carries a shot label under each shot. Rule 21: the film shows the first pick-up message only. Rule 22: a delivered file is compared with the repo's by its pictures, never by its hash, since attaching writes a content credentials block that is never taken out. Rule 23: a number the build needs goes into the config as a key of its own; the six keys of `kit/12-SOUND.md`, section 5, stay the manager's. Rule 24: the prompt text of the With Prompt cut is asked of Brandon once.

C246. Addendum 005, Parts E to I (rules 25 to 53): sound. The manager's call (Dec 2, 2026), but for the second half of rule 28, which is the Swamp lead's own ruling of Dec 2, 11:57 PM MT, taken over for both.

- Part E, buying and money. Rule 25: buying is the run of a command and builds no part. Rule 26: a paid call only by `npm run sound`, from code on `main` with a test; a dry run prints the exact text before the first call of a new kind; the tool refuses a text that is empty or holds `undefined` or `null`. Why: three calls of the Desert's sent such a text (18 credits). Rule 27: a paid call that went wrong by the build's own fault is not made again without one line to the manager first. Rule 28: a call the service refuses with nothing charged gets a ledger row of 0 and uses up no retry. Rule 29: the limit is counted on the build's own calls as the service's header states each; a reading of the account right after a call proves nothing; no figure of the account goes into a repo. Rules 30 and 31: turning a quiet take up is a free fix, and a take that needs more than 20 dB fails. Rule 32: what may be bought now: at the Desert nothing until the manager's line; at the Swamp the three small tests, and its test list only after Brandon has heard the Desert's sound test; his answer goes to the manager whole before any paid call.
- Part F, prompts, models, brackets. Rule 33: the text of a bracket-test call is one tag, a space and three full stops. Rule 34: no prompt names a film, a studio or a person. Rule 35: the prompt rules stay as they are until Brandon has heard the prompt test; whether they are at fault is UNKNOWN. Rule 36: a remake changes the words, never the event, and no word goes into a prompt because of what a machine said of a take.
- Part G, checks and records. Rule 37: the blind description is not run and fails no take. Why, MEASURED by the manager on Dec 2: the tool named the right or a near sound in 6 of 24 runs on real recordings of known sounds and in 0 of 12 under one second; a second instrument sorted 367 of 400 real five-second recordings and 190 at 0.4 seconds. The manager had written the rule it replaces on Dec 1, untested. Rule 38: no mark by a machine is a finding about a take; how a take sounds is UNKNOWN until Brandon has heard it. Rule 39: a take that fails a machine check is looked into before it is ruled on. Why: six takes failed on length because their files said one channel over two-channel sound, and they played at half speed. Rule 40: one function writes every bought file, with a test on its length.
- Part H, the cue list. Rules 41 to 43: this addendum changes no word of `sound/cues.json`; a take whose cue names an event the world does not have is not played; a cue with no event and an event with no cue go on the lead's list; addendum 006 answers the lists.
- Part I, the sound test and Review stop 2. Rule 44: the order of its parts. Rules 45 and 46: the prompt test plays the same cue made in two ways, marked A and B; one order of the letters holds for a whole test and is told to Brandon once he has answered. Rule 47: the bracket test. Rule 48: what is not played. Rule 49: in the review files each take plays at one peak level, -3 dBFS. Why, MEASURED on the Desert's first package: peaks from -0.76 to -29.26 dBFS. Rules 50 and 51: names and frames of the samplers; the package is made by the repo's command from a committed manifest, and a frame of each video is looked at before it is mailed. Rule 52: the manager checks each package by measurement before the stop goes out, inside 30 minutes; the audio file goes to Brandon from the manager, in the manager's chat. Rule 53: the test of the cause is closed; his ear on the prompt test is the test.

C247. Addendum 005, Part J (rules 54 to 61): what a part is made of. The manager's call (in these words, Dec 3, 2026); at the Desert it is the record of the ruling of Dec 2, 11:56 PM MT.

- Rule 54: a row reads `built` only when the part was made by the method that `kit/03-METHOD.md` plans for it. A mark changed over a part not made so is the relabel that the kit says never passes.
- Rule 55: shapes and surfaces written in code are stand-ins, though they are neither plain nor unlit. What stands is kept as staging, and the walk, the mechanisms, the performer and the sound may be built on it. A build that has none makes none.
- Rule 56: a gate that counts parts reads what a `built` part is made of: the files on `main` that the scene loads, the script that made them on its work branch with its commit, and a row for what came from outside.
- Rule 57: staging in code is a placeholder for the quality clock and for Review stop 1. Rule 58: the look sample starts with one bay or one stretch made whole by the planned method, and its still goes into the next status beside the look pick, with what it cost in minutes. Rule 59: a unit's sheet adds nothing to the kit. Rule 60: a status says stand-in, staging in code, built or fallback, and a count of parts or passed tests says nothing of the look. Rule 61: at the Desert the mail of 11:56 PM stands as sent.

C248. The tools and the checks.

- `addenda/template_005.md` and `make_addendum_005.py` write the addendum into both repos and add its line to the README of the addenda. Nothing is written unless each line the addendum points at is found exactly once by the words it begins with, every heading, rule, file and config key it names exists, its own rules run from 1 to 61 in Parts A to J, and the three states of `parts/PARTS.json` are the ones Part J names. The line numbers differ between the repos in twenty lines; they are filled in by the program and are those of 84a1c36 (Swamp) and 998e81c (Desert).
- The helper's digest of the mails, its first draft, its list of sources and the program of the manager's edits are working papers and stay on the manager's machine.
- The search for private words found in the addendum the address of the manager's chat and the file names of addenda 002 and 004, all three in the repos before. A run is counted against Partner's mails from the mail's arrival on; where a later mail of Partner's quotes the addendum back, the run is the addendum's own, and the list of known runs says so.

What was not done, for the record:

- No reader played 005 through before the push. The manager read it whole, and that is all. The lesson written down after addendum 003 was to have a reader play an addendum through first. One of its 61 rules was wrong (rule 3).
- Partner had not read it when it was pushed. It was mailed for its check at 12:19 AM.
- Rule 3 rested on one build's habit. Where a status stands in the chat's own record was not measured before the rule was written.
- Two things that the record of addendum 004 owed to "the next addendum" are in neither 005 nor 006: that the line of the policy behind rule 14 of addendum 004 is in force now, and what a build does once Brandon has approved a final (that one waits for Partner's word). They are owed to addendum 007.
- The papers of 005 were not in the repos until the commit that carries this record.

What followed the push of addendum 005:

- 12:21 AM: Partner mailed that it had read 005 whole and passed it, with two notes. In the manager's words: the last sentence of the second point of rule 32 is to be read narrowly, so that the manager's ruling at the end of the Swamp's Phase 4 covers the Swamp's own test list and opens nothing else; and the first bay of rule 58 wants an hour. Both are taken up in addendum 006 (rules 8 and 16).
- 12:22 to 12:23 AM: the Swamp's lead read 005 whole (STATED in its mail of 12:27 AM). MEASURED by the manager between 12:24 and 12:29 AM: the Desert's lead had merged it (ae73eab, a merge without the trailer).
- 12:26 AM: the Desert's sound test went to Brandon in the manager's chat as rule 52 has it: one message with the audio file and a time list for a listener.
- 12:38 to 12:42 AM: rule 3 found wrong. MEASURED in both chats' own records: a turn has one answer there, its last message. At the Swamp the last status that was a turn's answer was the one of 7:47 PM, Dec 2; the later ones were text inside running turns. At the Desert a status had ended its turn all evening, as its lead had said on Dec 2 at 9:12 PM, and the manager had taken the Swamp's way for the model. `kit/shared/PERPLEXITY-FACTS.md`, lines 9 to 12, says that the delivered message is what stays; the manager had not read it for this. Mended by mail to the Desert at 12:43 AM and to the Swamp at 12:45 AM, and by addendum 006, rule 1.

## After the builds had started: addendum 006, written at 1:39 AM MT, Dec 3, 2026 (this record: 2:24 AM MT)

Why. Two things.

- Rule 3 of addendum 005 had the leads send a status while its turn ran on, and a status sent that way stands in no answer of the chat's own record (above). A mail mended it at once, and a mail does not outlast a compaction. The first statuses that ended their turns then showed a second fault: they ran to 4,057 words (Desert) and 1,522 (Swamp), with seven lines for the manager in each, because the kit's own lines put such lines into the status Brandon reads.
- Addendum 005 left the cue list to this file (its rules 41 to 43). Both leads had sent their lists: cues that no event of the walk sets off, and events that no cue names. Two cues named things the world does not have (the Desert's lid that falls, the Swamp's rope and pole).

What happened, in order (Dec 3, 2026, Mountain Time):

- 12:40 to 12:43 AM: two helpers of the manager's that only read sent a draft of the edits for each cue list, made from the cue file, the walk table, the subject file and the lead's list, with eight choices left open at the Desert and nine at the Swamp.
- 12:43 and 12:45 AM: the ruling on a status and its turn, by mail to both builds. 12:46 AM: Partner agreed with it. Partner's addition, in the manager's words: until a delivered status carries it, nothing a build wrote to Brandon after the last answer that reached him is counted as told.
- 12:55 to 1:06 AM: each build sent its first status as the last message of its turn. MEASURED by the manager at 1:08 and 1:09 AM in the chats' own records: both stand as their turns' answers, at the lengths above.
- 1:12 AM: mail to both builds: what a status holds, and that lines for the manager go by mail. MEASURED at 1:26 AM: the Desert's status of 1:24 AM stands as its turn's answer, 869 words, no line for the manager.
- By 1:33 AM: the manager's calls on the open choices and the final data. The Desert's edits were measured at 1:31 AM and the Swamp's at 1:35 AM, each on a copy of the build's `main` with the build's own tests.
- 1:39 AM: the stamp of the file. 1:42 AM: addendum 006 pushed, Desert a13791d on 3f08e9b, Swamp fd9a48f on ffb0def. Five files in each repo: the addendum (111 lines at the Desert, 102 at the Swamp), one line of the README of the addenda, `sound/cues.json`, its copy in `planning/`, and the numbers of `elevenlabs.list` in the config. No other config key, no kit file.
- 1:42 and 1:43 AM: both builds and Partner mailed the commits.

C249. Addendum 006, Part A (rules 1 to 7): a status and its turn. One text for both builds. The manager's call (Dec 3, 2026).

- Rule 1: a status ends its turn. It is the turn's last message, it carries its files, and no step follows it. Rule 3 of addendum 005 no longer holds.
- Rule 2: before it goes out the lead's own open steps are done or written down, the helpers have what they need, and the wake-up is set. Rule 3: a status is due inside `work.statusMaxGapMinutes`; the wake-up may be as short as `work.statusMinGapMinutes`; a note inside a turn is no status and does not end the turn.
- Rule 4: what was written inside a running turn counts as not said to Brandon; what he needs of it stands in the next status, once. A question for him stays in the `Decision needed:` line of every status until he answers or the lead withdraws it, and the line after it says that the build keeps running.
- Rule 5: a status is written for Brandon alone and holds the lines of the template in `kit/shared/status.md`: four lines of 25 words at most under "What landed" and under "Open items", one plain line of 30 words at most for each phase that remains, no hash, path, branch, helper's name or count of files outside the Links line. A slip, a late status, a compaction and the card stay in the log.
- Rule 6: no `FOR THE MANAGER:` line stands in a status. Such lines go to the manager by mail, one mail a turn at most, sent before the status, of 150 words at most: what changed, what is asked, the commit. Nothing waits on the manager.
- Rule 7: the manager reads in each chat's own record whether a status stands as its turn's last message and how long it is, and says so by mail where one does not.

C250. Addendum 006, Part B (rules 8 and 9): what may be bought now. The manager's call, on Partner's note.

- Rule 8: the last sentence of the second point of rule 32 of addendum 005 is read narrowly. If Brandon's answer has not come when the Swamp's Phase 4 ends, the manager's ruling then covers the Swamp's own test list and nothing else. Rows 2 to 5 of `elevenlabs.order` wait at each build for Brandon's own words in `elevenlabs.soundTest.approvedWords`, which only an addendum of the manager's writes there.
- Rule 9: what this addendum adds to a list is bought in rows 2 to 5 and joins no test list. Its prompts are written after addendum 007.

C251. Addendum 006, Part C, the Desert (rules 10 to 16): the cue list of Desert Tomb Expedition, and the first bay. The manager's call (Dec 3, 2026). Each event that the subject file has no line on is small, is what the real thing would do and goes against no line of the subject.

- Rule 10. New, five cues: P28 Metal dropped on sand, P29 Into the satchel, H30 Brush dropped on stone, M35 Pry bar pulled free of the gears, M36 Lid comes to rest. Changed: M13 (the seam between the two leaves cracks open; the gold seal stays whole), M14 (the leaves slide apart into the wall), M26 (used for the entry slab too), P06 (the sun disc and the key, with a second file). Not bought: H25 (the torch never goes out) and M33 (the lid never falls; it comes to rest at half its width). Each keeps its row so that no id shifts. The one take of M33 bought with the sound test stays in the private sound repo, unplayed.
- Rule 11: eleven lines of rows for the table, each at a named state: the air out of the opened front, the seam and the leaves of the sealed door, the jars of the treasury, the heaps, the top stone of the pedestal, the pry bar, the scorpion heard, squaring up and dying, the lid and the breath of old air. Rule 12: four events carried by a cue that exists.
- Rule 13, the counts: 176 cues, 373 files, 869.8 seconds and 9,648 credits for one take of each file at the stated price; before, 171, 364, 862.0 and 9,560. The line for retakes in the budget proposed on Dec 1 reads 3,064 where it read 3,152. These are counts and no cap.
- Rule 14: the build changes no word of the cue file and brings its table, its tests and its records in line in its next commit to `main`. MEASURED by the manager at 1:31 AM on a copy of `main` at 647d7c1: 311 of the build's 312 tests pass with the new list; the one that fails holds the four numbers of the list as they were.
- Rule 15: the parts of the gallery that no row of the method table names fall to the row of the unit's place, as the lead read it; the bands of gold stars and the rayed sun shape are gold.
- Rule 16, the first bay. Its still in the world stood in the delivered status of 1:24 AM. The king's close still, at the film tier beside its sheet, stands in a delivered status no later than 4:00 AM MT, Dec 3, whatever it shows, and the manager rules then on how the kings are made. A king is a hero thing: the face, the hands, the crown, the sceptres and the collar as geometry, the bands, the inlay and the beads as maps. Maps as PNG are no departure.

C252. Addendum 006, Part C, the Swamp (rules 10 to 16): the cue list of Swamp Temple Expedition, and three readings. The manager's call (Dec 3, 2026).

- Rule 10. New, six cues: H26 Lantern set down or dropped into water, H27 Tool set down or dropped in mud and shallows, P16 Heavy stone thing dropped into water, P17 Stone disc or idol picked up again, P18 Something lands in reeds or leaf litter, M20 Disc comes to rest. Changed words: A08, H14, H23, P06 (with a second file), P15, F14, M17 (a ring pulled under the water is the same file, muffled by the engine). Not bought: B03 and B04 (the mooring rope lies coiled in the boat; the world has no pole). No name of a cue changed.
- Rule 11: rows for the table. A08, L09 and C13 get an event (the swarm at the lantern's glass, a moth that taps it, the spider standing off) and leave the list of cues with no event; of the 36 cues on that list 29 stand and 4 are not bought. Rule 12: four things carried by a cue that exists or silent (a ring pulled out of its turn under water, the last gap of the round door, the fireflies, the machete in earth).
- Rule 13, the counts: 166 cues, 385 files, 891.9 seconds and 9,899 credits; before, 160, 373, 881.1 and 9,777. The line for retakes reads 2,681 where it read 2,803.
- Rule 14: as at the Desert. MEASURED by the manager at 1:35 AM on a copy of `main` at 2e95f7c: 425 of the build's 426 tests pass with the new list; the one that fails wants a row for each of the six new cues. The sound test as planned stays at 1,960 credits.
- Rule 15: three readings of the lead's stand (every device becomes the same inputs of a tick; a stand-in in one flat grey for each face is still plain and unlit; each folder names the config paths it reads and the page carries their union). Rule 16: when the Swamp starts its first bay or stretch, its lead names the hour of its still.

C253. The tools and the checks.

- `addenda/build_cue_edits_006.py` builds `cue_edits_006.json`, the manager's final edits of both lists, from the two drafts and the manager's last calls, and checks every number it writes against the repos' cue files. `make_addendum_006.py` fills `template_006.md` and the part of each project (`template_006.Desert-Tomb-Expedition.md`, `template_006.Swamp-Temple-Expedition.md`), changes `sound/cues.json`, writes the same bytes to its copy in `planning/`, and changes the numbers of `elevenlabs.list` in the config and no other character of it. `tests_006.json` holds the two measures of rule 14 as they are printed in the addenda.
- Nothing is written unless: the tree is clean; the cue file and its copy are equal before the edit and in the form the tool writes; the config holds the numbers of the cue file before the edit; the counts after the edit are the ones the data expects; no key of the cue file but the cues, the totals and the line on what changed has moved; no cue has left its place; at the Swamp no name has changed; a cue that is not bought has no ledger row (at the Desert: M33 has its one row and H25 none); a first pass with the model test stays inside 13,000 credits; every state, heading, rule, file, config key and cue that the text names exists; and the file says once that nothing in it allows a paid call.
- A fault of the manager's draft, found by the measure on a copy before the push: two cues of the Swamp had been given new names, and the Swamp's walk table finds a cue by its name. Five of the build's 42 test files could not start. The names were put back and the new sense went into the description; the tool now fails if a name changes at the Swamp.
- sha256 of `sound/cues.json` as pushed: Desert c8bfe85f58fae6c57867413b131477d9ba987f45bf4a78b36c771d55477bf5ac, Swamp f20bf94a3b143d261846087aeb3d958ae74ddce8b553318b7180eb1ed76e7c90.
- The manager's kit check showed no new problem line against the same commits without 006. The search for private words found in each addendum two known things (the address of the manager's chat and the file name of addendum 004); three runs of words shared with mails of Partner's were reworded before the push.
- `checks/check_build.py` read the cue file and its copy as changed by nobody's addendum after the push, four false lines. The check now takes `sound/cues.json`, its copy in `planning/` and the manager's paper on the Swamp's test-list prompts as the manager's files. The version before is kept as `checks/check_build.before-006.py`. After the mend it lists three lines of who changed what, all three known: config keys the builds added as addendum 005, rule 23, has them do, and one file of the Desert's own under `config/`.

What was not done, for the record:

- No reader but the manager read the text of 006 before the push. Its data was tested on copies with the builds' own tests; its words were not played through.
- Partner had not read it when it was pushed. It was mailed at 1:43 AM.
- No line of a build's code was changed by the manager. Until each lead's next commit, each `main` holds the one failing test that rule 14 names.
- Two faults of the manager's Sound Lists that mails of Dec 2 had named are not mended in the cue files. At the Swamp the row of M19 still has the slab lift; the layout has it sink, and the manager's mail of Dec 2, 10:26 PM MT, gave the words that the build's table and prompt record follow. At the Desert the words of U04 name no thing that sounds (the manager's mail of Dec 2, 10:40 PM MT). Neither stood on a lead's list, and the drafts were made from those. Both rows are owed to addendum 007. M19 is on no test list and is not bought before then.
- No prompt was written for a new cue (rule 9).
- The Sound List papers of Dec 1 in `planning/` were not rewritten; they stay as the papers of that day, and the rows to read are those of `sound/cues.json`.

What followed the push of addendum 006 (written at 2:24 AM MT, Dec 3, 2026):

- 1:44 AM: Partner mailed that it had read 006 and passed it, with no change asked. So the sentence of the file that says it was committed before Partner had read it is true of the commit and out of date since 1:44 AM; it is brought up to date when the file is next touched, and not before.
- For Brandon: the changes to the cue lists are the manager's calls and go to him in the manager's next report, in plain words: five new sounds at the Desert and six at the Swamp, and two at each that are not bought.
- Partner named, as candidates for the house's shared rules: from addendum 006 its rules 1 and 4 to 6; from addendum 005 its rules 22, 29, 37 with 38, 54 to 56 and 60. Rule 3 of 005 was withdrawn as a candidate. The shared rules are Partner's and Brandon's to change, not the manager's.
- MEASURED by the manager at 1:43 AM in the chats' own records: the Desert's status of 1:37 AM is its turn's answer, 742 words, no line for the manager; the Swamp's of 1:40 AM is its turn's answer, 466 words, none.
- Both leads brought their own tests in line with the list. The Desert at `915eae4` (2:00 AM): STATED by its lead, 312 tests pass, and the rows that rules 11 and 12 ask of its walk table are open, with a helper set to them. The Swamp at `139757c` (2:06 AM): STATED by its lead, 714 of 716 tests pass, the two that fail are tests of the page with the walk switched on and are with their builder; the walk table has 166 cues, 133 on rows and 33 with no event.
- At the Swamp the walk's builder left two cues on the list of cues with no event although rules 10 and 12 give each a second use: the lantern's handle, and clothes and kit in the last gap of the round door. MEASURED by the manager at `139757c`: in the build's own form a cue stands on rows or on that list, never on both, and the reason beside each of the two now carries the second use in words. The manager let it stand at 2:10 AM, and with it the one row of the journal's pick-up. The count in rule 11 is right as written. The lesson is kept all the same: a count in a rule can pin rows that the same file means to move.
- Rule 11 at the Swamp needs three numbers the config did not have. The manager's answer of 2:10 AM: the lead adds them as keys of its own (addendum 005, rule 23); half a minute between two taps is the manager's number, the other two are the build's and free to tune.
- Two things owed since addendum 004 stand in neither 005 nor 006: that the line of the policy behind rule 14 of 004 is in force now, and what a build does once Brandon has approved a final. They go into addendum 007 with the two cue rows named above.
- Not part of 006, and told here so the next record starts from it: at 2:08 AM the manager ruled on how the Desert's kings are made (a start from an outside human base under CC0, shaped by script, no spend), and at 2:19 AM made a call on the card for both builds (less to read after a compaction, shorter lines in the log). Both are written into addendum 007.
- The papers of addenda 005 and 006 (this record, the templates, the programs, the data of the cue edits and the two measures) go into both repos with the commit that carries this paragraph.

## After the builds had started: addendum 007, written at 4:04 AM MT, Dec 3, 2026 (this record: 12:54 PM MT, mended 1:44 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Why. Addendum 004 gave both builds a card: what a lead reads after each compaction. By 2:00 AM MT on Dec 3 the card had become the load it was meant to take away. Five things made a third version of it, and one file, necessary.

- The reading had grown with the log it reads. MEASURED by the manager at 2:05 AM MT in the Desert's own log at `915eae4` and at 2:11 AM MT in the Swamp's at `eef9f82`. The Desert's `kit/PROGRESS.md` held 331,830 bytes, and what its lead read after a compaction had grown from 50,253 bytes at 12:12 AM MT to 79,643 at 1:53 AM MT, with nine compactions between 12:10 AM MT and 1:49 AM MT. The Swamp's `kit/PROGRESS.md` held 350,021 bytes, its log counted 37 compactions, the last ones 9 to 14 minutes apart, and its reading ran from 77,439 to 118,811 bytes by the lead's own lines. The addendum gives the same, as measured in both builds' own logs: a memory cut about every 11 minutes and a reading of 70 to 120 KB.
- Two calls had gone out by mail and to one build or both: the ruling of 2:08 AM MT on how the Desert's kings are made, and the call of 2:19 AM MT on the card. A mail does not outlast a compaction. The record of addenda 005 and 006 says that both are written into addendum 007.
- STATED by the builder of the Desert's first bay, in the lead's mail of 2:00 AM MT: script math alone cannot make a king's face that stands beside the picture `T-D`. MEASURED by the manager's eye on the stills of the status headed 1:56 AM MT: an egg for a head, a wedge for a nose, knots for fists. The early test that `kit/03-METHOD.md` asks for was answered, and the kit had no line on what follows such an answer.
- Two cue rows were owed since addendum 006: M19 at the Swamp, whose row had the slab lift where the layout has it sink, and U04 at the Desert, whose words named no thing that sounds.
- Two things were owed since addendum 004: that the line of the policy behind its rule 14 is in force now, and what a build does once Brandon has approved a final.

What happened, in order (Dec 3, 2026, Mountain Time):

- 2:00 AM MT: the Desert's lead mailed what its builder had found on the king's face and asked for a ruling.
- 2:05 AM MT to 2:11 AM MT: the manager measured the load of the card at both builds (the numbers above).
- 2:08 AM MT: the ruling on the kings, by mail to the Desert's lead (564 words): a start from an outside human base under CC0, shaped by script, no spend.
- 2:10 AM MT: the Swamp's lead was told by mail that the row of M19 is owed to addendum 007 (175 words, with the answer on its three keys).
- 2:16 AM MT to 2:18 AM MT: a reader of the manager's played the draft of the card call through as each lead. It found four faults, and each was mended in the text that was sent. A cap of 80 words on the first line under Status lay below what that line already held (78 words at the Swamp, 105 at the Desert, MEASURED by the reader). The call had to say that it stands over rule 2 of the card. One phrase could be read as leave to act before the reading. One could send history into the notes.
- 2:19 AM MT: the call on the card, by mail to both leads (470 words each), and one mail to Partner on the ruling, the call and the two cue rows.
- 2:20 AM MT: Partner answered. In the manager's words: the ruling on the kings stands. The kings keep to what the tool brings with it and to packs under CC0, since some packs are under CC-BY. The builder writes down in the repo, beside the first king, which pack was used, which version of the tool, and under which licence.
- 2:21 AM MT: that line on packs went to the Desert's lead by mail (96 words). The same minute the Desert's lead mailed that the ruling was passed on and the card call logged.
- 2:31 AM MT: a helper of the manager's that tests the human base was started. Its reports came at 2:44 AM MT and 3:01 AM MT (see C256).
- 2:38 AM MT: the Desert trimmed its sections to the call (`5b6a794`). 2:44 AM MT: the Swamp did (`1bbefd9`). MEASURED by the manager, as the addendum has it: the Desert's Status went from 16,866 to 5,634 bytes and its Running agents from 13,198 to 1,043; the Swamp's Status went from about 11 KB to 3,992 bytes.
- 2:45 AM MT: a second helper reported on the two cue edits, run on fresh copies with each build's own tests: Swamp at `d680788`, 775 tests in 67 files; Desert at `2e5c856`, 312 tests in 36 files; the same result before and after the edit (STATED by the helper).
- 2:51 AM MT: the first draft of Part A. 2:53 AM MT: a third helper's draft of the step lines, 27 lines, made from the Desert at `05bdf34` and compared with the Swamp at `d680788` (file times and the draft's own head, MEASURED for this record).
- About 3:13 AM MT: a fourth helper checked each step line against its source in both repos. The manager's record, written at 3:21 AM MT from the working record, says 24 of 31 lines were clean and seven were mended (lines 1, 13, 15, 16, 18, 24 and 25), and that the file then held 34 lines. The copy kept from before that check holds 32 numbered lines (MEASURED for this record). The two counts differ by one; which is right is UNKNOWN. The helper's own words were not kept.
- 3:14 AM MT: a second ruling on the kings, by mail to the Desert's lead (559 words): the route holds for every figure, with four points on what stands beside `T-D`.
- About 3:24 AM MT: the first reader that played the whole draft through as a lead after a compaction brought ten findings. The worst: the Swamp's rule 14 could be read as lifting the hold on M19. Others: a placeholder word left at the end of Part C; rules 4 and 5 against each other; a contradiction on the fallback in Part B; step lines that could be read two ways. The reading before a paid call came to 45,004 bytes, and its part "Sound" had no cap. The time of a status in the Desert's rule 14 did not fit the build's log. MEASURED for this record in the reader's own report, which is kept in the manager's mail folder (received about 3:24 AM MT, filed 3:26 AM MT).
- 3:41 AM MT: a second reader was briefed, with nine minutes, on the drafts filled for the Desert at `0dedd97` and the Swamp at `9969d66`. Its report came at 3:46 AM MT with eight findings: step line 30 against line 29; the fourth point of rule 6 against rule 1; the fourth kind of line under Running agents; how the number of a compaction is found; the fallback sentence; step lines 16 and 17; the wording of rule 6. MEASURED for this record: each of the eight shows in the pushed text.
- 3:49 AM MT: the last change to the templates and the program. 3:51 AM MT: the Swamp's tests on a copy at `ad09a14`: 931 passed, 4 skipped, 83 files. The Swamp's `main` moved to `c5f1e60` about then. MEASURED for this record: the commit was made at 3:42:56 AM MT, and the lead's log has it merged and pushed at 3:50 AM MT. The manager's clone still found `ad09a14` at its fetch of 3:48 AM MT and found `c5f1e60` at its fetch of 3:53 AM MT. The test copy took `ad09a14` at 3:50:04 AM MT, and its run began at 3:50:21 AM MT. The run was made again at 3:58 AM MT on a copy at that commit: 994 passed, 5 skipped, 89 files. 3:59 AM MT: the Desert's on a copy at `671df0f`: 327 of 327 in 37 files. All three from the kept logs.
- 4:03 AM MT: the last change to the step lines, in line 16: "without `bpy`" became "with no `bpy`", and "naming the branch and its commit" became "naming branch and commit". The copy from before it is named for a scan of 4:04 AM MT; what the scan found is not written down: UNKNOWN.
- 4:04 AM MT: addendum 007 pushed, Swamp `a6633b6` on `c5f1e60`, Desert `50a7411` on `671df0f`, both commits made in the same second (4:04:19 AM MT). MEASURED for this record by `git show --stat`: four files in each. At the Swamp 184 lines in and 4 out: the addendum, new, 179 lines (4,758 words, 26,047 bytes); one new line in `kit/addenda/README.md`; `sound/cues.json` and its copy in `planning/`, 2 lines in and 2 out each. At the Desert 187 lines in and 4 out: the addendum, new, 182 lines (4,860 words, 26,635 bytes); the same three other files with the same counts. Author Brandon Church, the co-author trailer present. No config key, no kit file.
- 4:05 AM MT: one mail to Partner (359 words): 007 pushed, with both commits. No mail to either lead on the push is filed in the manager's mail folder; each lead found the commit at its next fetch (see below). The manager's mail of 3:14 AM MT had told the Desert's lead that 007 comes to `main` without a mail. The manager's mails to the Swamp's lead that name 007 (12:45 AM MT, 2:10 AM MT, 2:19 AM MT) hold no such line. Nor does any other of the eight mails to that lead filed between 12:20 AM MT and 3:24 AM MT (MEASURED for this record by a search of them).

C254. Addendum 007, Part A (rules 1 to 4 and 6 to 8): the card, third version. One text for both builds; MEASURED for this record and by the second reader: lines 1 to 111 of the two files are the same. It stands in the place of Part A of addendum 004. The manager's call (Dec 3, 2026).

- Rule 1: after a compaction the order is fixed. If the newest thing in the chat is the notice of a blocked turn, the lead pauses the wake-up and ends the turn. Otherwise the reading of rule 2 is the next thing done, and no commit, push, merge, publish, status, mail, message to a helper or attached file goes before it. Then comes the check on pictures. Then one line in the Session log: the time, the words "compaction, the" with its number, and the result of the picture check. A compaction begins no new task. A step made before the reading is a fault. It is logged, in one line, only if it was a paid call, a publish, an opened picture or a step that had to be taken back, and it is mailed only if it needs a ruling.
- Rule 2: the reading is nine sections of `kit/PROGRESS.md` (Status, Notes from Brandon, Blocked turns, Open items, Review items not done, For Brandon to decide, Running jobs, Running agents, the last report block), the last 15 lines or 4,000 bytes of the Session log, Part A of this file, the Never paragraph of `AGENTS.md` and the lead's own notes. Not read: Clock, Phases, Units, the README of the addenda, the unit sheets. No picture is opened for it.
- Rule 3: caps. One line a thing, 40 words at most; Running agents keeps four kinds of line; the first line under Status is free; a line of the Session log has 40 words at most; the notes 2,000 bytes; the reading in `kit/PROGRESS.md` and the notes together 24,000 bytes at most. Why, MEASURED by the program that made the file: what rule 2 reads in `kit/PROGRESS.md` came to 20.4 KB at the Swamp at `c5f1e60` (35.7 KB with everything else of the reading, before the notes) and 16.8 KB at the Desert at `671df0f` (32.2 KB).
- Rule 4: everything else is read when a step rests on it, and not before. A compaction drops a loaded skill, so a skill is loaded again before the step that needs it.
- Rule 6: five kinds of step keep their whole readings: a paid call or anything of the sound; anything put where others can open it; a score, a done mark, `built`, a review stop or a hold; waits and the wake-up; anything removed to make room. A reading that was printed counts only while its whole text still stands in the chat and git shows the file unchanged. Why, MEASURED by the program: the whole reading before a paid call is 39.8 KB at the Swamp (of it Sound 7.2 KB) and 45.0 KB at the Desert (Sound 12.5 KB). Rule 6 sets no cap on it; the addendum says that the one bringing Brandon's answer to the sound test sets one.
- Rule 7: an addendum is read whole when it arrives, and the phase's part of `kit/08-BUILD-ORDER.md` at the start of a phase. Rule 5 of addendum 004 stands.
- Rule 8: one sentence that names addendum 007 stands in the first line under Status and at the head of the lead's notes, so that a summary which has lost everything still leads here.

C255. Addendum 007, Part A, rule 5: the step lines. One text for both builds. The manager's call (Dec 3, 2026); one line of it is new, the rest repeats its sources.

- Rule 5: 37 numbered lines stand in for the reading of rule 4 at five kinds of step that a lead makes in nearly every turn. Lines 1 to 4: a picture. Lines 5 to 9: an attached file. Lines 10 to 17: a commit, a push, a merge, a helper's branch. Lines 18 to 24: a helper, with three sentences headed "In every brief". Lines 25 to 37: a status, a question, a line for the manager. Each line names its source in brackets, and where line and source differ the source holds.
- Why, MEASURED by the program that made the file: the readings that rule 4 of addendum 004 asked before these five kinds of step come to about 26 KB; the lines of rule 5 come to 8.1 KB; the whole of Part A to 14.3 KB.
- Line 30 is the one new call. Where two questions for Brandon are open, the `Decision needed:` line of a status carries the one that keeps more of the build waiting, also when the other stood there first. The other stands as one line under "Open items" of the status and counts as still asked. Where `AGENTS.md` or rule 4 of addendum 006 says otherwise, line 30 holds.

C256. Addendum 007 at the Desert, Part B (rules 9 to 14): a face and hands start from a human base. The manager's call (Dec 3, 2026), from the rulings of 2:08 AM MT and 3:14 AM MT and the line on packs of 2:21 AM MT.

- Rule 9: the early test of `kit/03-METHOD.md` (line 154) has its answer for faces and hands: script math alone cannot make a king's face that holds beside `T-D`. STATED by the bay's builder; MEASURED by the manager's eye on the stills of the status headed 1:56 AM MT. No more hours go into a face or a hand made from nothing by script math.
- Rule 10: the route is an outside human base under CC0, shaped by script. First choice: MPFB. STATED in its licence file: the code is under GPLv3, the assets under CC0 1.0. Second choice: the Human Base Meshes bundle, its meshes only and never for a face. STATED on Blender's page of demo files: CC0. MEASURED by a helper of the manager's in the bundle's file: its realistic body and heads are described there as a model from scan data. The file does not say whose scan: UNKNOWN. A text block in it carries a CC-BY licence, and it has no rig for the fingers. MEASURED by the manager on the builder's own king (branch `agent/blender-gallery-bay1`, commit `c847515`, rendered on the manager's machine): a human face and body, the fists closed. MEASURED by the manager's helper (its reports of 2:44 AM MT and 3:01 AM MT): MPFB 2.0.18 runs in Blender 4.5.17 LTS with no window and no pack, with a rig of 163 bones. The bundle, version 1.4.1, has no rig. The helper's marks for its own test figure, 6 of 10 for the face and 4 of 10 for the hands, are its own and not in the addendum.
- Rule 11: what holds on that route. The base is used at build time only. A script installs it at a pinned version whose sha256 the script checks, and it is never committed or shipped. Rule 13 of addendum 004 holds for `bpy`. Only what the tool bundles and packs under CC0 are used. Each gets its row in `ASSETS.md`, and `CREDITS.md` begins with its line. The base is a generic figure, and the face is the likeness of no real person. `method.heroMeshes` stays `"script"`, and no question on a paid service goes to Brandon as things stand.
- Rule 12: the reach. Every figure with a face or hands: the kings of `T-D` and `T-E` and the mask `T-F`. The things in the walker's hands stay built by script; whether the hands themselves start from the base is the build team's call.
- Rule 13: the large form comes first (`kit/03-METHOD.md`, line 152). The fallback of line 155 is a tighter framing on the same route.
- Rule 14: the hours that rule 16 of addendum 006 set are met. MEASURED by the manager in the chat's record: the statuses headed 2:39 AM MT, 3:01 AM MT and 3:11 AM MT.

C257. Addendum 007 at the Swamp, Part B (rules 9 to 13): a face and hands may start from a human base. The manager's call (Dec 3, 2026). The Swamp's own early test decides, so its rules open the route and order nothing.

- Rule 9: what was found at the manager's other build, STATED and MEASURED as in C256.
- Rule 10: the route is open. The Swamp's own early test (`kit/03-METHOD.md`, line 157) is run as written and decides. If the script's own face does not hold beside its sheet, the builder takes the route without asking and the lead says so in its next mail to the manager. The fallback of line 158 is read with rule 11.
- Rule 11: the route, with the same two choices and the same order as at the Desert.
- Rule 12: what holds on it: the six points of the Desert's rule 11, with three differences (MEASURED for this record by a diff of the two rules). The Swamp's file does not name the crown, the collar, the robe and the sceptres. It says "thing" where the Desert's says "figure". It has no sentence on a question to Brandon on a paid service.
- Rule 13: the large form comes first (line 155).

C258. Addendum 007, Part C, and what the file changes: one cue row a build. The manager's call (Dec 3, 2026). Each build's Part C is its own; the edit is made the same way in both.

- The Desert's rule 15, U04. Before: "Weight and dark close in. The spiked ceiling, and the rising sand in the escape." Now: "Stone grinds down and stops with one deep thud, and dry sand pours in until every sound is buried. The spiked ceiling, and the rising sand in the escape." One take of U04 was bought on Dec 2 under the old words. The change asks for no remake. Whether that take is kept is decided as for every take of the test list. The build's records of that call keep the old words, and none is rewritten.
- The Swamp's rule 14, M19. Before: "The slab lifts and water sluices through the gap." Now: "The slab sinks into the floor, and water sluices over its top once it is under the surface." No take exists. M19 is bought in rows 2 to 5, and the rule lifts no hold: the hold in the build's own files (`heldCues` in `pipeline/sound/lib/plan.mjs`, and `audio/records/M19.md`) stays until the addendum that brings Brandon's answer to the sound test.
- In both: one sentence is added to the `changed` key of `sound/cues.json`, and the copy in `planning/` gets the same two lines. The sha256 of the cue file after the edit, MEASURED for this record at the two commits, file and copy equal: Swamp 907aeb73c2f0a20ffe50e4ad61cfbff098d4356043a3b0728e2eccec2818bab5, Desert b58950d253b21735a330337d6b86ad4432e360bc4056d916298307defbfc6141.
- The tests the rules name, from the kept logs: Desert, 327 of 327 in 37 files, read 3:59 AM MT on a copy at `671df0f`; Swamp, 994 of 999 in 89 files with 5 skipped, read 3:58 AM MT on a copy at `c5f1e60`.
- What the file changes beside the row. Part A of addendum 004 gives way to Part A here. Rules 8 and 9 of 004 are read with rule 8 here, and rule 5 of 004 stands. Rules 1 and 2 of addendum 005 are read with the caps and with the last paragraph of rule 1. The memory line of `AGENTS.md` and two lines of `kit/08-BUILD-ORDER.md` are read as Part A has them. The lines on hero things in `kit/03-METHOD.md` are read with Part B. No word of a kit file changes. The new line in `kit/addenda/README.md` says that the README is no longer part of the reading after a compaction.
- What is whose, as the file says: nothing in it is Brandon's wording. Every rule is the manager's call, made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and stands until he says otherwise. The file went into the repos unread by Partner and says so.
- What was owed to 007, and where it stands. The king ruling of 2:08 AM MT: held, the Desert's rules 9 to 14, with the second ruling of 3:14 AM MT and the line on packs. The card call of 2:19 AM MT: held, Part A, rules 1 to 3; its sentence leaves the first line under Status. M19: held, the Swamp's rule 14. U04: held, the Desert's rule 15. The policy line behind rule 14 of addendum 004: held, though not as a rule; one point under "What it changes" closes the UNKNOWN: the version of the policy in force, dated July 8, 2025, has the same item in the same words, read by the manager through a page reader on Dec 2, 7:56 PM MT. What a build does once Brandon has approved a final: not held. MEASURED for this record: neither 007 nor 008 has a line on it. The prompts that rule 9 of addendum 006 put "after addendum 007", and the manager's mail of 12:45 AM MT that gave this number to the addendum bringing Brandon's answer to the sound test: 007 says that that addendum comes later under its own number, and that rule 35 of addendum 005 holds until then. No prompt was written.

C259. The tools and the checks of addendum 007.

- One program, `make_addendum_007.py`, wrote both files and made both cue edits. It fills one shared template (Part A), one template a project (Parts B and C and the rest), the step lines and the tests' sentences, and it measures the sizes that the "Why it exists" paragraph gives.
- The program writes nothing unless every one of these holds. The tree of the clone is clean. The cue file equals its copy and is in the tool's own form. Only the one cue's description and the `changed` key move. The ledger holds what the rule says: one row for U04 at the Desert, none for M19 at the Swamp. `elevenlabs.soundTest.approvedWords` still begins "Not approved yet". `method.heroMeshes` is `script`. No `CREDITS.md` exists yet. Each line of a kit file that the text points to is found once and holds the words it must. Each heading named exists once. Each rule of another addendum that is named exists. Each quoted run stands in its source character for character. The file's own rules are numbered in order in Parts A to C. The step lines are numbered without a gap, 15 to 45 of them, each of 34 words at most and each with its source in brackets. Part A holds 14,500 bytes at most. Every config key, file and cue id named exists. No word of the other project stands in a project's file. The sentence that no paid call is allowed stands. The README ends with the line of addendum 006. A dry run writes to a scratch folder and touches no clone.
- One number in the program disagrees with itself: its comment says 30 words a step line, its check allows 34. MEASURED for this record in the program's text. The check is what ran.
- The readers and helpers of the manager's: one played the card call (2:16 AM MT); one tested the human base; one ran the cue edits against the builds' tests; one drafted the step lines; one checked them against their sources; two played the whole draft through as a lead after a compaction. The mail to Partner of 4:05 AM MT counts the findings of those two as 18 (ten and eight). After each reader a copy of the text was kept, so each change can be read off (the times are file times, MEASURED for this record). Before the source check: kept 3:15 AM MT, 32 numbered lines. Before the first reader's mends: kept 3:30 AM MT, 34 lines. Before the second reader's mends: kept 3:47 AM MT, 37 lines. Before the last scan: kept 4:03 AM MT, named for a scan of 4:04 AM MT.
- One kept log does not fit the rest. Between 3:17 AM MT and 3:19 AM MT a run of the Swamp's tests (67 files, 775 tests) ended with 764 passed, 11 skipped and one file failed, `src/walk/walk.test.ts`, on a hook that timed out at 10 seconds. The Desert's run of the same minutes passed 327 of 327 in 37 files. The log names no commit and no folder. MEASURED for this record in the git record of the manager's test copy: that copy was cloned from the manager's clone at 3:17:33 AM MT, at `da57c52`. The log begins 13 seconds later, at 3:17:46 AM MT, with a fresh install of packages. `da57c52` lies two commits after `d680788` and differs from it in `kit/PROGRESS.md` and `kit/CLOCK.json` only, which fits the 67 files and 775 tests. Who started the run is named nowhere: UNKNOWN. The helper's report of 2:45 AM MT had 775 passing. The runs that the addendum names are the later ones, at 3:58 AM MT and 3:59 AM MT.
- The private search. Its list of known public things got one line at 3:42 AM MT for two public web addresses that 007 carries. The result of the search on the text before the push is not written down in the manager's records: UNKNOWN. MEASURED for this record on the pushed files: the search counts 7 runs at the Swamp and 6 at the Desert that also stand in a mail of Partner's. None is Partner's wording copied, and none is secret. Six in each file stand on the search's list of known things: four public web addresses, the file name of addendum 004, and the sentence on Partner not yet having read the file. The Swamp's seventh is a run of seven everyday words in the file's last list. A mail of Partner's sent 100 minutes after the push holds the same seven words in a sentence of its own. That run is not yet on the list of known things.
- The clock of the push was written down in the same step: 4:04 AM MT.

What was not done, for the record:

- Partner had not read it when it was pushed. It was mailed at 4:05 AM MT.
- What a build does once Brandon has approved a final is in neither 007 nor 008. It is owed since addendum 004 and is still owed.
- The addendum that brings Brandon's answer to the sound test was not written; his answer had not come. So no prompt was written, no hold was lifted, M19 was not bought, and the reading before a paid call has no cap yet.
- The one take of U04 was not made again.
- No line of a build's code and no config key was changed by the manager.
- The card was played through by readers and tested by no real compaction before the push. What the leads did with it stands below.
- The source checker's own words were not kept; its result is known through the manager's record alone, and that record says so. The first reader's own report is kept.
- No rule of the file is Brandon's, and no record shows that any of it was put to him before the push. The record of the manager's status to him of 7:00 AM MT names five items; neither 007 nor the two cue rows is among them.

What followed the push of addendum 007 (written at 12:54 PM MT, mended 1:44 PM MT, Dec 3, 2026):

- 4:05 AM MT: Partner mailed that it had read 007 and passed it. In the manager's words: it read the Desert's file from end to end and, of the Swamp's, each line where the two differ, and it checked the four files of each commit itself; the tests' counts it left as the manager's. One remark, with no change asked that night: before a build takes a mesh from the second choice of rule 10, Partner is asked, through the manager. It reads the call on the Swamp's tool environment as the manager does. So the sentence of the file on Partner not yet having read it is true of the commit and out of date since 4:05 AM MT; it is brought up to date when the file is next touched.
- 4:45 AM MT: the remark went to the Desert's lead by mail (238 words), and into the Swamp's addendum 008 as the second point of its rule 16.
- The Desert took 007 by fast-forward at 4:08 AM MT and read it whole. MEASURED by its lead at 4:14 AM MT with its own tool: the reading in `kit/PROGRESS.md` is 16,326 bytes and the notes 1,702, against the caps of 24,000 and 2,000 (its mail of 4:16 AM MT; the log is commit `c88aa78`).
- The Swamp fast-forwarded at 4:09 AM MT and read 007 whole at 4:11 AM MT, 179 lines (logged in `2fb9def`). Its lead's mail of 4:37 AM MT: Part A is in force, and the new words of M19 reach `main` with the next batch. They did at `7c1a4a8` (its mail of 5:08 AM MT). MEASURED for this record at that commit: `heldCues` says that M19 is not bought before the addendum that brings Brandon's answer, and that addendum 007 lifts no hold.
- The card costs time where compactions come close together. STATED in the Swamp's log at 4:22 AM MT: a status went out about 22 minutes late, and the cause given is the readings after three compactions and 007 read whole.
- The first fault under rule 1 was logged by the Swamp at 5:48 AM MT: after its fifty-second compaction the reading came after it had taken up addendum 008 and a batch. Nothing was paid and nothing published by it (STATED in its `kit/PROGRESS.md`).
- The papers of addendum 007 (this record, the templates, the program, the step lines, the tests' sentences) are not in the repos yet. They go in with the commit that carries this paragraph.

## After the builds had started: addendum 008, written at 5:40 AM MT, Dec 3, 2026 (this record: 12:54 PM MT, mended 1:44 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

For the Swamp only. The Desert has no addendum 008.

Why. The Swamp's build blocked out all eleven areas in the night and measured `world/layout.json` by code as it went. It moved nothing, worked round with named stand-ins, and mailed what it found. Three things made a sixth pass of the layout necessary before the next pictures.

- The layout did not hold against the sizes of what moves through it. STATED by the lead in four mails between 3:20 AM MT and 5:08 AM MT, and MEASURED again by the manager on the layout before a value was changed. The walker's path at the landing ran 0.10 m from a dock post. Nothing led down off the boardwalk's broken end. The stone disc lay inside the flight's steps. The spider landed 1.4 m ahead of the walker's stop at the cut webs, its front 0.55 m from the eyes. The alligator's three lines ran through five trunks and a snapped post, and two of them ended outside the crossing's water. The manager found two more: the boat's line out ran through a trunk, and neither alligator of the escape started where the way in leaves the big one lying.
- The manager had promised it. The mail of 3:24 AM MT to the Swamp's lead said the layout would be mended by an addendum of its own, by 6:30 AM MT and before the look sample's stills in any case, and that until then nobody in the build moves a point or a solid.
- Three calls that are not the layout's had no place in a file yet: the one of 3:24 AM MT on a tool's Python environment, Partner's remark on 007, and a question of the lead's of 5:31 AM MT on the entry into a headset.

What happened, in order (Dec 3, 2026, Mountain Time):

- 3:20 AM MT: the lead's first mail: the landing's path point by the dock post, and no way down off the broken end; it asked whether the layout would be mended. With it: a helper's turn blocked at about 3:04 AM MT, cause UNKNOWN, and the licences of a tool's Python environment.
- 3:24 AM MT: the manager's answer (249 words): the promise above; the tool's environment allowed as the manager's call: it runs at build time only, is neither committed nor put into the site, and the list of its packages, each with its version and licence, stands where the tool is recorded.
- 3:52 AM MT: the lead's second mail, with all areas standing in on `main` at `c5f1e60`. It gives 997 tests passing (MEASURED by it); its log of 3:50 AM MT has 997 passed and 2 skipped. Its findings: the disc inside step 9 of the flight; the spider's landing; the round door 2.6 m across in an opening of 3.0 m; and two kit lines against each other on which motion clip is Phase 2's.
- 4:37 AM MT: the third: the alligator's lines; the lane beside the dead logs, 0.72 m; the gap's line on the inner face of the left wall; the boat's top 0.3 m over the lowest dry step; the wave with one place only, past the waiting boat.
- 5:08 AM MT: the fourth, with `main` at `7c1a4a8`: the two kit lines on the motion clip again; no loose stone in the layout; the performer's whole take at 10.50 minutes.
- 4:11 AM MT to 5:37 AM MT: the manager's scripts, in the order of their file times (MEASURED for this record). The measure of clearances at 4:11 AM MT. The trial lines and the grid by 4:30 AM MT. The boat's line by 4:36 AM MT, and a trial patch at 4:37 AM MT. The sight from the cameras and the facts of the text at 4:57 AM MT. The program that applies the pass at 5:05 AM MT, the patch at 5:32 AM MT, the template and the program that writes the file at 5:37 AM MT.
- Before the push: a reader of the manager's played the draft through. It brought 12 findings; the manager checked all and mended ten in the text. The word "fallen" was made plain. The wait at the webs was said to be meant, and the 2.5 m was said to govern. The sentence on line 503 of the subject file was put right, since the line is whole from neither camera. The span's width was bounded, and the boat's last point was worded. The 6.4 s of the pass to the axis were added. The disc was said to lie inside two steps. The trunk was named by its solid's name, and the head of rule 16 was mended. The reader checked every number of Part A against the manager's scripts and found them right. It could not check the claims on sight and shadow, nor the manager's test runs. All of this is STATED in the manager's record; no report file of the reader's was found.
- 5:31 AM MT: the lead's fifth mail, with `main` at `b6ddb87`. Batch 6 is on `main`: 110 files, 1,144 tests passed, 2 skipped (MEASURED by it). Its own ruling: the page enters a headset through the renderer's own WebXR part and imports nothing of Meta's SDK. With it came the question whether the SDK must be in the page. The whole take runs 10.45 minutes. The preset `gate` stands 0.75 m from the vines' box.
- 5:42 AM MT: the manager's tests read, on a copy at `b6ddb87` with the pass applied (see C260, rule 8).
- 5:43 AM MT: addendum 008 pushed, Swamp `dfdc475` on `b6ddb87`. The file's head says 5:40 AM MT; the commit was made at 5:43:15 AM MT (MEASURED for this record). By `git show --stat`: six files, 222 lines in and 73 out. The addendum, new, 145 lines (4,363 words, 23,449 bytes); one new line in `kit/addenda/README.md`; `world/layout.json` and its copy in `planning/`, 35 lines in and 34 out each; `config/showcase.json`, 5 in and 5 out; one line added to `planning/Swamp Temple Expedition - World Layout.md`. Author Brandon Church, the co-author trailer present. No kit file rewritten.
- 5:44 AM MT: the Swamp's lead (350 words) and Partner (195 words) mailed the commit.

C260. Addendum 008, Part A (rules 1 to 8): six entries of `world/layout.json`. The manager's call (Dec 3, 2026). Every number of rules 1 to 7 below is MEASURED by the manager's scripts on the layout. Rule 8 gives counts of tests. The numbers marked "again" were run again for this record on the layout at `dfdc475` and came out the same.

- Rule 1: what changed and how it was measured. The walker is taken as 0.4 m across, the alligator as 0.9 by 3.8 m, the boat as its box; the aim is 0.3 m of clear room. `differences` stays 9.
- Rule 2: the step onto the boardwalk. The third point of the landing's path moves to x 3.28 from 3.0. Before, the leg to that point cut the solid "Dock post, leaning, left" by 0.16 m, and the leg after it cut the same post by 0.10 m (again, on the layout at `b6ddb87`). Now it clears the post by 0.11 m. The build's `noStop` list is to be emptied. The way in measures 138.842 m where it measured 138.850, so `walk.measured.wayInM` reads 138.8 where it read 138.9, and four lines of the kit that say 138.9 are read as 138.8. No time of the walk changes.
- Rule 3: the alligator's line on the way in has five corners where it had six and is 34.26 m long (again). It clears the snapped posts by 0.31 m, crosses the axis 2.04 m past the deck's end (again), and passes the walker over 18.94 m, 8.6 s at 2.2 m/s (again). Its sight from the cameras of `S02` and `LOOK` was measured; trunks were not counted as cover.
- Rule 4: one trunk moves out of the boat's way: "Trunk, boardwalk right", centre x 8.8 from 4.6, 4.2 m. The file says its shadow moved with it. It lay along "Boardwalk, bend 1", over about a third of that deck; now it lies across "Landing platform of the dock", over about a third of it. The file marks that MEASURED, reckoned with the layout's sun of the arrival and straight rays. No program for that measure is among the kept tools (MEASURED for this record by a search of them), and the reader of 008 could not check it. Whether the shadow helps or hurts the landing beside picture 01 is UNKNOWN until the landing has its light. If it hurts, the lead says so by mail and the manager moves the trunk in a later pass. STATED in the file: neither still of the look sample sees the trunk or its shadow.
- Rule 5: the boat's line out is 33.79 m long (again). The boat's box clears every trunk, post and deck on its way by 0.40 m or more (again). It does not clear every solid by that much: at rest its bow lies 0.05 m from "Flight step 6" (again). The file says so: the boat lies against the flight, as the layout's note has it. That note has the bow rest against the lowest dry step of the flight (MEASURED for this record in the layout at `dfdc475`).
- Rule 6: the two alligators of the escape get a new `line`, a `line_2`, a `centre` and a `turn_y_deg` of -40.4. The big one is the one on `line_2`, the manager's call. The build's `scatterLines` follow.
- Rule 7: the stone disc's centre moves to y -1.53 from -1.94, 0.41 m, out of the steps.
- Rule 8: what the manager ran. On a copy of `main` at `b6ddb87` with the pass applied, read at 5:42 AM MT: the world check passes 44 of 44; the build's tests, 110 files, 1,134 passed and 12 skipped of 1,146, and the same with the `noStop` list emptied. The lead's own count at that commit was 1,144 passed and 2 skipped (its mail of 5:31 AM MT). The two counts differ by ten tests. MEASURED for this record in three kept logs of the manager's runs, which ended at 5:36 AM MT, 5:39 AM MT and 5:42 AM MT: each shows 110 files, 1,134 tests passed and 12 skipped. Two of the twelve are in `tests/tools/audiomap.test.mjs`. Ten are in `tests/tools/determinism.test.mjs` (2), `tests/tools/seq.test.mjs` (4) and `tests/tools/preset.test.mjs` (4). MEASURED in the tests' code at `b6ddb87`: the two skip where the audio map tool's environment is absent, and the ten skip where the built page is absent. The logs name the manager's test copy and no commit. The copy's own git record shows it at `b6ddb87` from 5:32:58 AM MT until 7:03:16 AM MT, so all three runs were made on that commit (MEASURED for this record). The logs do not say which run had the `noStop` list emptied: UNKNOWN. Which two tests the lead's run skipped is not in its mail. Reckoned for this record from the tests' code at `b6ddb87`: only those twelve can skip, and the ten hang on one condition, so they skip or run together. The lead's two are therefore the two of the audio map tool. The lead's log of 3:18 AM MT says that tool's environment is absent where it runs (STATED by the lead).

C261. Addendum 008, Part B (rules 9 to 15): what the build found, ruled in words. No data changes. The manager's call (Dec 3, 2026).

- Rule 9: the way down off the broken end is the deck's next span, hanging from the break into the water. That way down is CHOSEN by the manager, and the layout gets no new solid for it. The build's stand-in stays as the walk's shape. Dressed in Phase 4, the span is no wider than the deck (1.4 m) and its foot lies no further than 0.6 m past the break; the alligator's body then passes 0.33 m clear of it.
- Rule 10: no point of the spider moves. It drops when the webs are cut into and the walker stands 2.5 m or more from where it lands; the 2.5 m governs. There is no time-out, and that is meant: a walker who stays at the webs waits, and the way on is shut until the fight is over. After a set-back it drops again not under 1 s after the walker's return.
- Rule 11: the round door, 2.6 m in an opening of 3.0 m, and the gap stand as they are.
- Rule 12: the dead logs in the escape are passed beside, on the side of the gap, in a lane 0.72 m wide (MEASURED by the build), 0.32 m more than the body. No length changes.
- Rule 13: the top of the boat's box (y -0.9) is its rim; the floor inside is at y -1.1. How the walk takes the step over the bow is the builder's.
- Rule 14: the wave is not mended here. A seventh pass sets it, before the escape unit is built in Phase 4, because its place has to be set together with the escape's timing. Until then the build's own reading stands and nobody moves the wave's entry.
- Rule 15: the first motion clip is the landing clip, in Phase 2, as `kit/08-BUILD-ORDER.md` has it; the thrown stone is Phase 3's, inside the look sample. The lead had taken the same reading (its mail of 3:52 AM MT). The layout gives the stone no place: the builder lays one on the boardwalk's deck, behind both cameras of the look sample, and logs where.

C262. Addendum 008, Part B (rules 16 to 18): three calls that are not the layout's, the hold, the papers. The manager's call (Dec 3, 2026); the second point of rule 16 passes on a remark of Partner's in the manager's words.

- Rule 16, first point: the audio map tool's Python environment is allowed as it is. It is neither committed nor put into the site, and the list of its packages, each with its version and licence, stands where the tool is recorded (the manager's mail of 3:24 AM MT, kept here).
- Rule 16, second point: before a build uses a mesh from the second choice of figures (rule 11 of 007 at the Swamp), the manager is asked, and the manager asks Partner.
- Rule 16, third point: Meta's SDK need not be in the page. The lead's own ruling stands: the page's one renderer enters a headset through the renderer's own WebXR part. Why, MEASURED by the manager's reading of the package `@iwsdk/core`, version 1.1.0, file `dist/init/world-initializer.js`: its world makes a renderer of its own, sets that renderer's loop and takes its time from `performance.now()`. The kit's Stack allows one renderer only, and no wall clock on the way to a pixel or a decision. Whether a session opens and holds on a real headset is UNKNOWN. The lead's ruling stands in the build's `kit/PROGRESS.md` at 5:14 AM MT; the mail that reported it is headed 5:31 AM MT.
- Rule 16, fourth point, seen and not ruled: the lead's own rulings on `flooded.under` (its mail of 5:08 AM MT) and on the preset `gate` (5:31 AM MT) stand, and the layout changes for neither. The length of the performer's whole take is the build's to measure and report.
- Rule 17: the file lifts no hold. M19 stays held until the addendum that brings Brandon's answer to the sound test; its new words are on `main` since `7c1a4a8`.
- Rule 18: the papers. The World Layout paper in `planning/` got one line for this pass and is not made again, and the drawn map is not drawn again. Where either differs from `world/layout.json`, the layout holds.
- What is whose, as the file says: nothing in it is Brandon's wording. Every rule and every new value is the manager's call, made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`). The findings, and the lead's own rulings that rule 16 lets stand, are the build's. The file went into the repo unread by Partner and says so.

C263. The tools and the checks of addendum 008.

- Five programs measure and change nothing: one for the clear room between each line and each solid, one that searches a grid for a line, one for the boat's line, one for the sight from the cameras of `S02` and `LOOK`, and one that prints every number the text states. Trial files beside them hold the lines that were tried and dropped.
- `patch_008.py` holds the six entries. It refuses unless each old value is found as it expects, writes the layout back in the file's own form byte for byte outside the entries, and adds the pass's one line to `rulings.changed`.
- `apply_008.py` refuses unless the layout's sha256 is the old one, the copy in `planning/` equals the file, the old sha256 stands exactly twice in the config, each swap is found once, `walk.measured.wayInM` holds the old figure, and the paper's one line is not there yet.
- `make_addendum_008.py` fills the clock, the base commit and the tests' sentence into the template, does not write if the file exists, and sets the README's line after that of 007.
- The layout's sha256, MEASURED for this record at the two commits, file and copy equal: before, at `b6ddb87`, c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486; after, at `dfdc475`, f3d2ae1c8a434e3800b48ea43465bf571aa3e000d3309c4eb6180c9346be5e3b.
- Run again for this record. The facts program on the layout at `dfdc475` gives the numbers of rules 3, 5 and 7 as the file states them. The clearance program on the layout at `b6ddb87` shows the old lines cutting trunks and the boat's old line passing through "Trunk, boardwalk right". It shows the two legs at the landing cutting the dock post by 0.16 m and 0.10 m.
- The private search on the text before the push: not written down in the manager's records: UNKNOWN. MEASURED for this record on the pushed file: 4 runs that also stand in a mail of Partner's. Two stand on the search's list of known things: the address of the manager's chat, and the sentence on Partner not yet having read the file. The other two are one run of seven everyday words that the file holds twice. A mail of Partner's headed 5:44 AM MT, after the commit of 5:43:15 AM MT, holds the same seven words. None is Partner's wording copied.

What was not done, for the record:

- Partner had not read it when it was pushed. It was mailed at 5:44 AM MT.
- The wave was not mended (rule 14).
- Two things in the layout were not seen: the webs are 4.0 m wide in a hall of 5.0 m, and the boat's coming in has no line. The lead found both after the push.
- The sight of the alligator was measured from two cameras with no trunk counted. The file says the moved trunk's shadow was MEASURED, reckoned with straight rays (rule 4). No program for that measure is among the kept tools, and whether the shadow helps or hurts the landing is UNKNOWN. No picture was made to check either.
- No line of the build's code was changed by the manager. The `noStop` list, `scatterLines` and the spider's drop were left to the build.
- No test was run on a headset or in the emulator for the third point of rule 16.
- The layout's paper and the drawn map were not made again (rule 18).
- One clause of the file is loose and was pushed so: rule 16 says, as the lead's mail of 5:31 AM MT did, that the SDK stays installed for its three.js build and for the emulator. MEASURED by the manager between 5:46 AM MT and 5:59 AM MT: the emulator is the package `iwer`, version 2.9.2, a dev dependency of the build's own.

What followed the push of addendum 008 (written at 12:54 PM MT, mended 1:44 PM MT, Dec 3, 2026):

- 5:44 AM MT: Partner mailed that it had read 008 whole and passed it, the third point of rule 16 with two things owed. In the manager's words: what the repo says the page is built with has to follow what the page holds; and the manager owed a short account of what now does each job the SDK was to do in a headset, whether a visitor in a headset loses anything, and how the Desert stands. So the sentence of the file on Partner not yet having read it is out of date since 5:44 AM MT.
- 5:46 AM MT to 5:59 AM MT, MEASURED by the manager on a build of the site: the site as built carries none of the SDK's code, no code file imports it, and its notices list three packages (the build read 5:51 AM MT). MEASURED the same minutes by reading, nothing run, on the Desert's `main` at `8fdc5d1`: there the SDK makes the page's one renderer, and no emulator run is logged.
- 6:00 AM MT: three mails. To the Swamp's lead (430 words): the repo's words follow the built site. To the Desert's lead (480 words): the emulator steps are owed. To Partner (673 words): the account. Partner's answer names that mail by 5:59 AM MT; the file is stamped 6:00 AM MT.
- 6:01 AM MT: Partner answered. In the manager's words: both things are met and rule 16 is passed in full; that a headset visitor needs controllers to walk in this version, and reaches and grabs with bare hands, is a fact for Brandon to hear and no question for him; the Desert's missing emulator run is the manager's, owed before its Phase 4.
- The Swamp's lead read 008 whole at 5:45 AM MT (STATED in its `kit/PROGRESS.md`). MEASURED for this record: commit `60b674f`, 5:57:15 AM MT, empties the `noStop` list and mends its note, as rule 2 asks.
- 6:14 AM MT, the Desert's lead (STATED): no emulator run was made in its Phase 2; the line stands under its open items.
- 6:17 AM MT, the Swamp's lead (STATED): 008 taken, 112 files, 1,172 tests passed, 2 skipped; rule 6 built; README and `ASSETS.md` mended in `70aa6cc`; the notices list five packages at `ef4b0b8`, where the manager's build of 5:51 AM MT listed three, and the SDK is in neither list. Two questions: the webs' width in the hall, and the boat's coming in.
- 6:24 AM MT: the manager's answer (298 words): the stand-in for the webs reaches from wall to wall, and the boat's coming in gets its line in the seventh pass.
- For Brandon: the manager's status of 7:00 AM MT told him, as a fact marked STATED and in one item of five, that the Swamp's page does without Meta's SDK and that a visitor in a headset needs controllers to walk in this version and can reach and grab with bare hands. No new decision was asked of him (the kept words of that status, and the manager's record of it).
- 7:03 AM MT to 7:07 AM MT, MEASURED by the manager on a copy at `6c525d2`: 117 files, 1,198 tests passed, 12 skipped. The seventh pass was measured further that hour, privately, and nothing of it was ruled.
- The papers of addendum 008 (this record, the template, the programs) are not in the repo yet. They go in with the commit that carries this paragraph.

## After the builds had started: addendum 009, written at 2:38 PM MT, Dec 3, 2026 (this record: 4:17 PM MT, mended 4:27 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Addendum 009 is for the Swamp alone: `kit/addenda/009-the-layouts-seventh-pass.md`. The Desert has no seventh pass. The Desert's addendum 008 is the stop on sound buying, which the next section records with the Swamp's addendum 010.

Why. Addendum 008 moved six entries of the Swamp's `world/layout.json` and left the wave for a seventh pass. Four things made that pass.

- Rule 14 of addendum 008 promised a seventh pass that settles the wave together with the escape's timing (STATED in 009 itself, under "Why it exists").
- The build went on measuring the layout by code and mailed what it found. MEASURED for this record in the names of the mails kept on the manager's machine: mails of the Swamp's lead of 6:17 AM MT, 6:47 AM MT, 7:32 AM MT, 8:04 AM MT, 8:39 AM MT, 9:02 AM MT and 9:40 AM MT. They brought the webs' width in a hall 5 m wide, the missing line of the boat's coming in, the spider's angle, the sinking's depths, ring 1 in the deep pool, the alligator's back, the round door's gap, material names and the source of the blockout preview.
- The manager's own check found three path points of the flooded room whose legs cut a carved head or ran close to one. No mail of the build had raised them (STATED in 009, under "Why it exists").
- At 2:16 PM MT, while the text was being mended, the lead reported that the boat of the escape stood in both judged stills of the boardwalk. That finding made rule 12.

What happened, in order (Dec 3, 2026, Mountain Time):

- On the times of mails. A lead's mail is given by the clock in its own first line, or by the mail's stamp where that line has none. Where this record found the two to differ by more than a minute, both are written.
- 6:24 AM MT: the manager's answer to the lead on the webs and the boat's coming in (298 words). Rule 4 of 009 carries three passages of that mail in the mail's own words. The mender opened the mail and found them word for word (STATED in its record).
- 6:37 AM MT and 6:39 AM MT: the file times of `wave.py` and `clear9.py`, the first two measuring programs of the pass (MEASURED for this record).
- 9:34 AM MT: the file time of the first forms of the patch and the applier, kept as `patch_009.before_reader.py` and `apply_009.before_second_mend.py` (MEASURED for this record: 9:34:26 AM MT on both).
- 9:50 AM MT: the manager's mail to the lead (650 words). It said that 009 was scripted and tested on a scratch copy at `cfb3317`, and that the push was held to agree an order of landing. Two test files went red with the pass: `tests/creatures/alligator.test.ts` at line 324, which counted the alligator's lines, and `src/scenes/roots/roots.test.ts`, six tests on two stand-in side walls that go when the webs are 5.0 m wide. STATED in that mail: the world check passed 44 of 44, 127 of 130 test files were green, 1,294 tests passed and 12 were skipped. The third failing file failed only because the site had not been built on the copy. The mail asked for order A (the build lands two adjustments first, so that 009 lands green) or order B (009 now, the adjustments in the next batch). It gave the values of Part A and the rulings, so that nothing waited.
- 9:56 AM MT, the lead (in paraphrase): order A. Both adjustments are written to hold under both layouts and ride in batch 12, or in a small batch after it. It mails the commit, and the manager pushes then. That is why 009 waited for batch 12.
- 10:50 AM MT, the lead (STATED): both adjustments are in batch 12, which is under test. The mail also brought six working names of materials. Addendum 009 lets one of them stand until checked and leaves five unruled (rule 11).
- 11:18 AM MT, the lead (STATED; the platform stamped the mail 11:20 AM MT): batch 12's full test has two reds, `tests/core/page.test.mjs` and `tests/hands/reading.test.mjs`, and both are being mended. Batch 12's commit, and 009 after it, come later.
- 11:59 AM MT, the lead (STATED): the mends stand on `origin/lead/batch12` at `8e007bd`, and a full test takes about 32 minutes.
- 12:02 PM MT to 12:34:56 PM MT, STATED by the manager's record: a first run on a scratch copy at `8e007bd` with the pass applied. The world check passed 44 of 44 and the site built. Of 141 test files 136 passed and 5 failed; of 1,406 tests 1,399 passed, 5 failed and 2 were skipped, in 1,906 s. The five were named in a second run. Two were batch 12's own, the hands' page test and emulator test, mended in `2e497ef`. One was `tests/hands/reading.test.mjs`, which ran into its bound of 30 minutes. Two came with the pass: the alligator's test and `src/perform/whole.test.ts`. The roots' test no longer failed.
- 12:46 PM MT, the lead (STATED; the platform stamped the mail 12:43 PM MT): batch 12 stands at `2e497ef` with two reds of the hands' tests mended, and it is not on `main`. STATED by the manager's record: the two are the hands' page test and emulator test. The reading test ran into its bound on the lead's machine too, and the deciding run is its tools builder's.
- 12:53 PM MT to 12:59 PM MT, STATED by the manager's record: two traced runs of the whole take, with the pass and without, found the cause of the second red. The trace test is kept as `zz_trace.test.ts.txt`.
- 1:02 PM MT, the manager's call (STATED by the manager's record): 009 is not bent to fit the hand's room at the pool. The lead is told ahead, with the numbers, and widens that room in the build's own code.
- 1:01 PM MT to 1:12:56 PM MT, STATED by the manager's record: the run on `2e497ef` with the pass, on 4 CPUs. The world check passed 44 of 44 and the site built. Of 140 test files 138 passed and 2 failed; of 1,405 tests 1,401 passed, 2 failed and 2 were skipped.
- 1:14 PM MT: the manager's mail to the lead (494 words). It named the two known reds ahead of the landing, with the numbers, and answered the mail of 12:46 PM MT.
- 1:20 PM MT, the lead (in paraphrase): 009 does not wait for the reds, and batch 13 mends both.
- After 1:14 PM MT: rule 7 was written again, as the first mend of C266 tells.
- 1:30 PM MT to 1:41 PM MT: a reader of the manager's, who had not written the text, read the first dry run (the times are STATED in its report, `reader_009.md`). STATED by the manager's record: it read against the layout before and after, the tests' report, the traces, the kit and the mails. It found 23 things and wrote that the text was not ready to push. STATED in the reader's report: 6 were wrong, 1 was unsupported, 7 were unclear, 3 broke a rule of writing and 6 were notes. The report gives 1:41 PM MT as its time of writing; the manager's record has it reported at 1:42 PM MT. The report says that the data of the pass itself was right: the four changed files, the sha and the lengths.
- About 1:50 PM MT (STATED by the manager's record): the manager gave his calls on all 23 to a mender. Its record is `mended_009.md`, which gives each mend with the clock of its writing: 2:07 PM MT, 2:19 PM MT, 2:25 PM MT, 2:34 PM MT and 2:40 PM MT.
- 2:16 PM MT, the lead (STATED; the platform stamped the mail 2:18 PM MT): batch 12 goes onto `main`, and the boat of the escape stands in both judged stills of the boardwalk.
- 2:20 PM MT: the manager's ruling by mail (263 words): there is one flat boat.
- MEASURED for this record in the Swamp's repo: batch 12's head `8ac54d7` is an ancestor of `37f22f6`, committed at 2:19:30 PM MT. The commit `c147428`, of 2:29:35 PM MT, stands one commit past it.
- 2:34 PM MT: the reader's second reading, of the fourth dry run against the second. No figure and no quote was wrong. It asked for one mend that had to be made, the clock in the head line, and for three that should be made, and it gave three notes. Its report is kept on the manager's machine and is not among the papers of the pass.
- 2:37 PM MT, the lead (STATED): 009 can land.
- 2:37:06 PM MT to 2:54:57 PM MT: the landing run on a scratch copy at `c147428` (C266). The clock of its apply, 2:38 PM MT, is the stamp of the file and of the pass's line in the layout.
- 3:07:18 PM MT: the file time of the maker's last dry run (MEASURED for this record). It holds the pushed file whole, and the line for the README after it.
- 3:08:14 PM MT: commit `1dac84b`, "Addendum 009: the layout's seventh pass", as Brandon, with the trailer. The manager's clone records the push at 3:08:16 PM MT. The lead's `kit/PROGRESS.md` has the manager's push at 3:09 PM MT. Both are written here.
- MEASURED for this record on commit `1dac84b`: six files, 262 lines in and 44 out. They are `config/showcase.json` (8 lines), the addendum (166 lines, new), `kit/addenda/README.md` (1 line), `world/layout.json` and its copy under `planning/` (65 lines each), and `planning/Swamp Temple Expedition - World Layout.md` (1 line). The addendum holds 5,208 words by a count of this record.

C264. Addendum 009, Part A (rules 1 to 7): the entries of `world/layout.json` that change. The manager's call (Dec 3, 2026). Every clearance and place of rules 2 to 6 is given by the file as MEASURED by the manager, by script, on the layout as it now stands and seen from above. What was run again for this record stands in C265, marked "again", and in C266.

- Rule 1: what changed and how it was measured. The walker is a circle 0.4 m across, and the boat and the alligator are at the sizes of their entries. `differences` stays 9. No camera, door or room wall moved. In the config the layout's sha256 changed, with the text and the `from` of the settled point that carries it and `world.stillOpenNote`. No key of `walk.measured` changed: `wayInM` 138.8, `escapeM` 72.6, `wayInSeconds` 273, `escapeSeconds` 95, `wholeSeconds` 368, `sideRoomM` 8.2, `wadedM` 36.2, `boatLegM` 36.2.
- Rule 2: the wave, on the picture's order. Its `centre` is [0.0, -0.575, -0.75] where it was [0.0, -0.575, 27.75], and its `travel` is [0, 0, 66.0] where it was [0, 0, 30]. No wave is in the scene before the boat leaves the flight. From then its place is the centre plus the travel times the boat's share of its line of 33.79 m. The boat's metres govern. The front starts at z 0.0, the round door. It stands at z 20.5 at boat metre 10.5, which is picture 14's moment, 12.0 m off the boat's temple-side end. It meets that end at metre 22.51 and leaves the boat's far end at metre 26.86.
- Rule 2, the seconds. They are given at the build's speed of 1.3 m/s, which the file marks STATED by the build as a starting number and free to tune: 8.1 s at picture 14's moment, 17.3 s where the front meets the boat, 26.0 s at the line's end. The wave then runs at 2.54 m/s. The 6 s look back runs from boat metre 13.85 to 21.65 and ends at 16.7 s, before the front meets the boat. It fits its stretch of 8.66 m only while the speed stays under 1.44 m/s. If the speed is tuned, the metres hold and the seconds move.
- Rule 3: the sinking's note. Its clause on the top of the front reads 3.3 m under where it read 5.7 m under. The lead's ruling on the sinking stands: 4.2 m down at picture 14's camera, 10.0 m down when the last look back ends.
- Rule 4: the webs across the far end of the hall of roots. Their `size` is [5.0, 5.0, 0.3] where it was [4.0, 5.0, 0.3], so they reach from wall to wall. Three points on the stand-in, the cut and the dressing are carried in from the manager's mail of 6:24 AM MT, in that mail's words.
- Rule 5: three path points in the flooded room. Point 7 of area 7 is [-0.9, -2.2, -38.1] where it was [-1.0, -2.2, -38.3]. Point 3 of area 9 is [0.0, -2.2, -38.2] where it was [0, -2.2, -38.95]. Point 4 of area 9 is [1.1, -2.2, -37.9] where it was [1.4, -2.2, -38.3]. The way in is 138.7900 m where it was 138.8415 m, and the escape on foot is 72.5839 m where it was 72.6363 m. Both read the same to one decimal.
- Rule 5, why. Before the move the leg after point 7 of area 7 cut 0.07 m into the left carved head of the back wall; now it clears that head by about 0.10 m. On the escape the walker's body cut 0.21 m into the right carved head of the back wall, and the leg's own line cut 0.007 m into it. Now every wall and carved head clears the body by 0.25 m or more on the escape's legs through the room. The stop at point 6 of area 7, which did not move, stands 0.05 m from the right carved head of the back wall. The pool's kerb has 0.12 m to the body where it had 0.25 m.
- Rule 5, one ruling. Points 5 and 6 of area 7 did not move. At each the body overlaps the ring pulled there, seen from above, by 0.13 m and by 0.11 m. Ruled: a ring the walker pulls is a held thing and does not stop the body. Walls, carved heads and the pool's kerb do.
- Rule 6: the landing's arrival. `bounds.max` of area 1 is [24, 16, 90] where it was [24, 16, 72]. The water and the bed under it have their centre at z 67.0 and are 46 long, where they stood at z 58.0 and were 28 long. "Flat boat" gets a new field `line_in`, a glide of 8.0 m to its rest. As its box the boat clears the near mooring post by 0.47 m and the platform by 0.55 m, both least at the rest, which did not move. "Alligator (wake)" gets a new field `line_before`, a crossing of 14.6 m behind the boat, clear of every solid by more than 3 m. The animal then goes under for 29.1 m to its rest. That rest is 12.2 m from the boat's bow, where the entry's note read 15 m.
- Rule 7: what the build's own checks say with the pass. MEASURED by the manager on a scratch copy at `c147428` with the pass applied, on a machine of 4 CPUs: the world check passed 44 of 44, the site built, and the tests ran. They were 140 test files, all the build's but `tests/hands/reading.test.mjs`: 138 passed and 2 failed. Of 1,414 tests 1,410 passed, 2 failed and 2 were skipped.
- Rule 7, the two reds. Neither says that a place of the layout is wrong, and both are the builder's to bring in line. The first is in `tests/creatures/alligator.test.ts` at line 385: a proof that reads the alligator's lines by their place finds four where it expects three. The second is in `src/perform/whole.test.ts`, "keeps the hands clear of the world". At tick 23878 a hand is 0.0094 m from the deep pool's kerb, and the bound is 0.01 m (`performer.build.clearWorldM`). Without the pass it cleared the kerb by 0.0124 m.
- Rule 7, the cause. With the pass the take runs 147 ticks later at that place. Of these, 131 come from the cut through the webs, which takes 1,141 ticks where it took 1,010, now that the webs are 5.0 m wide. The hands drift by time (`performer.build.idleHandM`, 0.011 m). So the room that the hand had was smaller than its drift, and any change of time before the flooded room can turn the test red. The file says that the mend is in the hand's way up at the kerb and not in the layout. The reading test was not run to its end by the manager; the builder's own deciding run covers it.

C265. Addendum 009, Part B (rules 8 to 13): rules in words. No data changes. The manager's call (Dec 3, 2026). The numbers marked "again" were run again for this record on the layout at `1dac84b`, with the kept programs of rule 12, and came out the same.

- Rule 8: the water carries the boat, and the wave does not. The water ran in and brought the boat to the flight; as the temple goes down it runs out and carries the boat, with no input of the walker. The wave follows and catches it up. The builder mends three places of its own files that say the wave carries the boat: `units.escape.build.boatSpeedMpsNote`, `src/scenes/escape/system.ts` at line 2 and `src/walk/areas/09-escape.ts` at line 83, both lines as at `c147428`.
- Rule 8, three lengths of the boat, each along its own line. The boat's metres of the file run along the boat's `line`, 33.79 m since the sixth pass. `walk.measured.boatLegM`, 36.2, runs along the escape's path points 14 to 17, 36.22 m. The 34.8 m of the build's note is the boat's `line` as it stood at `5f24357`, before the sixth pass, 34.77 m.
- Rule 8, the cues and the camera. E12 and E13 stand as built. E14 fires as the wave is born, E15 when the front reaches the boat's temple-side end, E16 after the wave has passed, then After. The escape's table, its system, its test and lines 607 to 609 of `src/walk/WALK.md` pin the old order. They are the builder's to write again before the escape unit is built in Phase 4, and no gate is held until then. The hull lifts straight up and down at E15, with no tilt of the view in a headset. The camera of S14 has a long lens (vfov 23.98) and cannot see its own boat, or water nearer than 6.3 m.
- Rule 9: the two alligators of the escape. Their lines from addendum 008 do not change. Both stay at their rests until the wave is in sight from the boat, then make off and are under before the front reaches the end of each line. The front is at z 38.5 and z 39.2, the two ends, at boat metres 19.7 and 20.1.
- Rule 9, what it leaves open. Picture 14 has two pairs of eyes in the frame ahead of the boat, about 10 m from the camera, which the file marks ESTIMATED from the picture by a reader. The rests as laid are CHOSEN and stand outside the frame of S14's camera: one 3.2 m ahead and 7.2 m to the left, the big one 2.4 m ahead and 0.95 m to the right, under the frame's bottom edge. Where the animals stand beside picture 14 is left to the next pass. Until then the builder builds both on their lines as laid.
- Rule 10: the spider's rest stays where the layout has it. At the cut webs it hangs 64 degrees above a level gaze, and 49 degrees at 2.5 m, STATED by the build in its mail of 6:47 AM MT. MEASURED by the manager, by script, with the eye at 1.65 m: 63.8 and 48.7 degrees. The lead's reading stands: the performer looks up at the strain. Cue C10, the webs' strain, goes off once. That the strain is what tells a walker at the cut webs to step back is given as the manager's reading, and the file says that the reading rules nothing.
- Rule 10, three notes. The fallen branch across the planks and the sunken plank on the path lie on the path by design; no mail of the build had raised them. The shadow of the trunk that the sixth pass moved is a note, and no mail of the build says that it hurts picture 01. The escape's path point 17 against the end of the boat's line stays under rule 5 of addendum 008.
- Rule 11: the build's findings through 9:40 AM MT. Ring 1 belongs on the sunken head in the deep pool, and the pool's blocker stops feet, not a reaching hand. The alligator's body follows the sheet `T-F` and may pass its solid. The round door's gap of 0.5 m stays as laid. Three rulings of the lead of 9:40 AM MT stand: one skin over a skeleton for the hands and the alligator, the left-behind line near a solid, and the lantern after `T-B`. Dressed meshes may pass rough solids while the walker's path stays clear.
- Rule 11, two lines of the kit replaced. For the hands and the alligator the words of `kit/06-ASSETS.md` line 141 on actions are replaced by the lead's ruling. The words of `kit/08-BUILD-ORDER.md` line 101 are replaced too: the blockout preview is drawn from the performer's whole take.
- Rule 11, the names. Six material names are accepted for the build's vocabulary, and `alligator-hide` stands until it is checked against the sheet. Not ruled: the five working names of the build's mail of 10:50 AM MT, and the third place of its mail of 9:02 AM MT, the near trunks at the camera of `LOOK`.
- Rule 12: one flat boat. The finding is STATED by the build in the lead's mail of 2:16 PM MT: its part for the waiting boat stands in both judged stills of the boardwalk (13,160 and 10,765 px), where `LOOK` and S02 show open water. Ruled, as in the manager's mail of 2:20 PM MT: there is one flat boat, and the layout's own notes say so. On the way in it lies at the landing. While the walker is inside the temple and neither place can be seen, it comes to stand at the foot of the flight. The moment and the way are the builder's, logged. No number of the layout changes.
- Rule 12, the other solids of area 9. Each is a state of the escape, and none stands in the scene on the way in. The box of the falling blocks is at y 3.0 to 3.5, and the way in runs under its edge. The way in has one alligator, the big one, as `kit/02-SUBJECT.md` says at lines 118 and 132. The second animal's box at rest stands 2.19 m from the wading path (again).
- Rule 12, two measures. The way in's last leg to the foot of the flight runs up to 0.24 m inside the box of the waiting boat, and the walker's body reaches 0.44 m inside (again). At the end of its line the boat's box stands 7.13 m from the box of the landing's boat at rest. No point of the escape's path or of the boat's line comes nearer to that box than 8.33 m.
- Rule 13: no hold is lifted. M19 stays held, and nothing in the file allows a paid call.
- What is whose: nothing in the file is Brandon's wording. Every rule and every new value is the manager's call, made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`). The findings, the measures named as the build's and the lead's rulings that Part B lets stand are the build's.
- How the builder logs it: one entry of two lines at most under the manager's calls. Under its own decisions, as each step comes: the wave's start, the hull's lift, the framing of S14's still, how the arrival's alligator comes up, the trigger of the boat's move. With the batch that mends them, the two red tests, one line each. The builder also logs which judged stills of the way in show the boat at the foot of the flight. With the landing it sets right two lines of its own log that the landing overtakes: that both adjustments go onto `main` first, and that the seventh pass is not pushed. None of it is a stop, and nothing is asked back.

C266. The tools and the checks of addendum 009, its mends and the landing.

- `patch_009.py` (106 lines) holds the entries of Part A. It refuses unless each old value is found as it expects and the layout comes back byte for byte in the file's own form. It adds the pass's one line to `rulings.changed`, the ninth.
- `apply_009.py` (60 lines) refuses unless the layout's sha256 is the old one and the copy in `planning/` equals the file. It then runs the patch and writes the copy. Only after that does it check the config: it stops unless the old sha256 stands exactly twice there and each of three sentences is found once, and by then the layout and its copy are written. It writes the config, and stops unless the readable paper holds the line of the sixth pass once. Then it sets the pass's one line into the paper after that line. MEASURED for this record by reading the file: lines 12 to 18, 24 to 47 and 54 to 57.
- `make_addendum_009.py` (581 lines) fills the clock, the base commit, the tests' sentence and seven measured values into `template_009.md`. It reckons the text's figures again from the layout and stops where one is off by more than 0.005 m. It stops unless the clock given is the one in the layout's line of the pass, which is why the file's stamp is the clock of the apply. It stops on a sentence over 60 words, a bare time, a clock earlier than a time the text names, and a quoted line of the kit that no longer stands. It does not check rule 7 against the repo: the tests' sentence and the seven values go in as given (STATED in the mender's record).
- Seven programs measure and change no file of a repo. `wave.py` (37 lines) is the first sketch of the wave against the boat's line. `clear9.py` (22 lines) sets the escape's path against the solids, with the clearance program of the sixth pass. `measure_mend_009.py` (267 lines), `measure_second_mend_009.py` (28 lines) and `lengths_second_mend_009.py` (18 lines) hold the figures of the second and third mends of the list below, which the mender's record counts as its first and second. The first of the three writes its figures to a file of its own when it is asked to (lines 266 and 267). `measure_boat_009.py` (74 lines) and `measure_area9_009.py` (79 lines) hold those of rule 12.
- One thing this record found. Run for this record on the layout at `1dac84b` with no arguments, `wave.py` gives the front at 20.53 m at boat metre 10.5 and 11.98 m off the boat's end, as rule 2 has it. It gives the meeting at metre 20.99 and the leaving at metre 24.81, where the file has 22.51 and 26.86. The sketch lets the front start at boat metre 1.2 and run 2.1 m for each metre of the boat. The file's rule is the travel times the boat's share of its line, and the maker reckons its figures by that rule.
- Kept beside them: `reader_009.md`, `mended_009.md`, the trace test `zz_trace.test.ts.txt`, and a note on the alligator's place at `2e497ef`, `alligator_look.2e497ef.txt`.
- Six mends, each with its backup. The mender's record counts its own five, so its "second mend" is the third of this list.
- The first mend, rule 7. Kept as `template_009.before_rule7.md` and `make_addendum_009.before_rule7.py`. Found by the manager's own runs of 12:02 PM MT to 1:12:56 PM MT. The old rule was headed as proof that the build's checks stay green and said that the tests ran green. The new one says what the checks say, names the two reds and their cause, and says that the reading test was not run to its end. The maker now takes the seven measured values from a file and refuses a tests' sentence without the word "failed".
- The second mend, the reader's 23 findings. Kept as the `before_reader` files of the template, the maker and the patch; written 2:07 PM MT (STATED by the mender). Two examples. The text had the boat's least clearance on `line_in` as 2.18 m, which left out the boat's half length; as a box it is 0.47 m. The wave's figures came from a line of 33.80 m and read 22.52 and 26.88. MEASURED for this record by a comparison of the patch with its backup: 22.51 and 26.86 in the wave's note, 12.2 m from the bow where the alligator's note had 15 m, and "every wall and carved head" where a comment and the pass's line had named rings too. The dry run grew to 4,023 words from 2,582 (STATED by the mender).
- The third mend. Kept as the `before_second_mend` files of the template, the maker, the applier and the mender's record; written 2:19 PM MT (STATED by the mender). It followed the manager's calls of about 2:15 PM MT on what the mender had left for his decision. The cut-webs point of rule 10 was written again from the words of addendum 008. The three lengths of the boat came into rule 8. The cut into the right carved head reads 0.21 m, not 0.20 m. One sentence of the applier names carved heads where it named rings. The dry run held 4,306 words.
- The fourth mend, the one flat boat. Kept as the `before_boat_rule` files; written 2:25 PM MT (STATED by the mender). Found by the build, in the lead's mail of 2:16 PM MT, and ruled by the manager's mail of 2:20 PM MT. Rule 12 is new, and "No hold lifted" became rule 13. The dry run held 4,792 words.
- The fifth mend, the other solids of area 9. Kept as the `before_area9_solids` files; written 2:34 PM MT (STATED by the mender). Found by the mender itself: after the boat rule it wrote that nothing was ruled for the other three solids of area 9 on the way in. The manager's message of 2:29 PM MT ruled them. The mender set right a figure of its own on the way: 2.19 m where it had measured 2.95 m. The dry run held 5,106 words.
- The sixth mend, the second reading. Kept as the `before_second_reader` files; written 2:40 PM MT (STATED by the mender). Found by the reader's second reading of 2:34 PM MT and called by the manager's message of 2:36 PM MT. The clock of the head line had stood at 1:20 PM MT while the text named mails of 2:16 PM MT and 2:20 PM MT. The 0.21 m is named as the body's, with the leg's own 0.007 m beside it. The three mends that the second reading said should be made, and what its three notes named, were made in the same round (STATED by the mender, as seven mends on the manager's calls). The dry run held 5,208 words.
- MEASURED for this record: the sha256 of the template, the maker, the applier and the patch are today those that the mender's record gives at the end of the sixth mend.
- The landing run, MEASURED for this record in its kept log. It started at 2:37:06 PM MT on a scratch copy at `c147428` and ended at 2:54:57 PM MT. In order: the world check at the base (44 of 44), the trace without the pass, the apply at the clock 2:38 PM MT, the world check (44 of 44), the build, the trace with the pass, and the tests from 2:39:46 PM MT. The applier printed the old sha256 and the new one, as below.
- The tests of the landing run, MEASURED for this record in their kept report: 140 files, 138 passed and 2 failed; 1,414 tests, 1,410 passed, 2 failed and 2 pending. The two failures stand at line 121 of `src/perform/whole.test.ts` and at line 385 of `tests/creatures/alligator.test.ts`. The four trace files of `c147428` equal those of `2e497ef` byte for byte.
- The layout's sha256, MEASURED for this record at the two commits, file and copy equal: before, at `c147428`, f3d2ae1c8a434e3800b48ea43465bf571aa3e000d3309c4eb6180c9346be5e3b; after, at `1dac84b`, e8e0585ee1658e79ab30d245daf21c943840ee67616d29458597fdae805c80b2.
- Between the test and the push `main` moved. MEASURED for this record: 76 commits from `c147428` to `2e2b307`, the last committed at 2:56:17 PM MT, touching 64 files. Sixty are under `audio/records/`; the others are `audio/LEDGER.csv`, `ASSETS.md` and two files under `kit/`. The commit's message says that the six files are byte for byte those of the tested copy. MEASURED for this record, before 3:46 PM MT, Dec 3: four of them on the scratch copy equalled the pushed ones by git's own hash, the layout, the config, the addendum and the readable paper. The scratch copy was moved on to `main` at 3:46:18 PM MT by its own log, so this cannot be measured again. By the landing log the tests ran on a tree with four changed files: the layout, its copy, the readable paper and the config. The addendum and the README's line came into the copy after the run.
- The private search. STATED by the mender for each dry run: one run that also stands in a mail of Partner's, the address of the manager's chat in the head line, which stands on the search's list of known things. MEASURED for this record on the pushed file: two. The second is nine words of rule 9, which Partner's mail of 3:10 PM MT, after the push, holds too. Neither is Partner's wording copied.

What was not done, for the record:

- The tests were not run again on `2e2b307`, the commit under the push. The commit's message says so.
- Two tests were red on `main` from the push on. The lead had said at 1:20 PM MT that 009 does not wait for them.
- `tests/hands/reading.test.mjs` was not run to its end by the manager.
- The two alligators of the escape were not laid beside picture 14, and five working names and one place of the build's mails were not ruled.
- No number of the layout was bent to make the hand's test pass.
- No kit file was written again, and no line of the build's code was changed by the manager.
- Partner had not read the file when it was pushed. It was mailed at 3:09 PM MT.
- The reader's second reading is not among the papers of the pass; it is kept on the manager's machine.
- No rule of the file is Brandon's, and no record shows that any of it was put to him before the push.

What followed the push of addendum 009 (written at 3:46 PM MT, Dec 3, 2026, and gone over at 4:05 PM MT, Dec 3):

- 3:09 PM MT: the manager's mail to the lead (238 words): 009 is on `main` at `1dac84b`, with the two red tests named. The same mail ruled on the three loops of the lead's mail of 2:37 PM MT: no remake and no work on the join for now, and the key for the crossfade is not added. In the same minute a mail to Partner (465 words) asked for its pass.
- 3:10 PM MT: Partner answered. In the manager's words: it read the file whole and passed it. It measured on GitHub the head of `main`, the six files, that the layout and its copy are the same with the sha the file names, that the config holds that sha twice, the new fields, and four lines of `kit/02-SUBJECT.md`. It did not check the clearances, the test counts or the builder's line numbers.
- Partner's two notes, in the manager's words; neither is a condition. First: the manager owes Partner one line, with the commit, once both tests are green. Second: the layout's next pass may still leave the escape's alligators outside the frame in which picture 14 shows their eyes. If so, the difference goes before Brandon at the review stop, beside the picture, and no addendum settles it.
- The lead read 009 whole at 3:10 PM MT and sent one note to ten builders at 3:12 PM MT (STATED in its `kit/PROGRESS.md` at `a81b9d6`, committed 3:20:37 PM MT).
- 3:21 PM MT, the lead (in paraphrase): batch 13 is gathered on `1dac84b`. A third test was red on it, the walk's `waiting.test.ts`, by rule 5, and it is mended in the test. From `LOOK` no branch is seen on the deck at the place where the layout puts the fallen branch (3.0 m long, z 41.3). The build leaves it where the layout has it.
- MEASURED for this record: commit `dddbb3d`, 3:15:18 PM MT, on `origin/agent/walk` and `origin/lead/batch13` and not on `main`, changes `src/walk/waiting.test.ts` and `src/walk/sources.ts`. The tests were not run on it for this record.
- MEASURED for this record at `f30d660`, the head of `main` at 4:01 PM MT: no commit after `1dac84b` touches either of the two red tests. Whether they are green on a branch is UNKNOWN.
- 3:26 PM MT: the manager's answer to the lead (341 words; it also announced addendum 010): the branch stays as laid until the manager rules. STATED by the manager's record: a helper measured the branch against `LOOK` and S02 by 3:32 PM MT, and no ruling was made by 3:35 PM MT.
- The papers of addendum 009 (this record, the template, the programs) are not in the repos yet. They go in with the commit that carries this paragraph. The files stand under `planning/kit-contract/addendum-009/`, the same copy in both repos: the template, the maker, the applier, the patch, the seven measuring programs and the trace test. The earlier states of those files, the reader's report, the mender's record with its own earlier states and the note on the alligator's place stay on the manager's machine.
- 4:01 PM MT, the lead (in paraphrase): batch 13 is not green, with five reds in `tests/core/page.test.mjs`, and its line on the two reds of 009 comes once `main` is green. A take of a builder's had given the fallen branch bark and moss before the manager's ruling, and that work is stopped. It also raised a point on rule 4 of 009, which the list at the end tells.

## After the builds had started: the stop on sound buying, the Desert's addendum 008 and the Swamp's addendum 010, written at 3:25 PM MT, Dec 3, 2026 (this record: 4:17 PM MT, mended 4:27 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

One text went to both builds under two numbers. At the Desert it is addendum 008, `kit/addenda/008-the-stop-on-sound-buying.md`. At the Swamp it is addendum 010, `kit/addenda/010-the-stop-on-sound-buying.md`. The Swamp's 008 is the layout's sixth pass and its 009 the seventh. The Desert had seven addenda before this one, so the stop took its number 008.

Why. Brandon stopped the buying of sound while he listened to the Desert's sound test. His words, the only ones of that message that the kit's design lets a public file quote (`kitgen/KIT-DESIGN.md`, section 4), each part whole:

- Brandon, Dec 3, 2026, 2:46 PM MT, written in the manager's chat: "I think at this point I wanna stop. I wanna know what prompts we used to actually generate these sounds. I think we need to take a different approach."
- Brandon, Dec 3, 2026, 2:46 PM MT, in the same message, its last paragraph: "If the swamp chat is still generating tokens from 11 labs using the same method, it needs to stop right now we need to unify what sounds good and how to prompt things to get the results that we want before we burn more tokens"
- The rest of that message, in the manager's words. It has nine paragraphs, and seven of them are his notes on single sounds of the Desert's test: numbers 3, 5, 8, 9, 13, 15 and 17 (STATED by the manager's record). The stop addenda name no number. They say that he spoke of seven sounds and that his notes on single sounds are with the manager. The numbers are kept back on purpose (STATED by the manager, about 4:05 PM MT, Dec 3; see what was not done, on the manager's notes). By rule 1 of the stop file his notes of Dec 3, 2026 open no remake, and by rule 1 of the mending files they are not words that lift the stop. Six did not sound to him like the thing they stand for, and the seventh did but was too loud in the test. He asks for the prompts. He said that the manager should probably have Partner research how to prompt, so that it becomes a standard for every build. He would take a link in place of another video.
- A mail does not outlast a compaction. The stop went to both leads by mail at 2:49 PM MT, and it needed a record in each repo, with his own words.
- That mail was wrong in one thing, and the fault is the manager's. Both mails said that a mail or an addendum of the manager's would lift the stop. The addendum puts that right: only Brandon's words lift it (rule 2), and the file says so under "Why it exists".

What happened, in order (Dec 3, 2026, Mountain Time):

- 11:36 AM MT, the manager's call (STATED by the manager's record): the Swamp's test list, 60 cues and 1,459 credits planned, stays held until Brandon has answered the Desert's explained video, so that its takes are made once.
- 11:48 AM MT: the Desert's sound test went to Brandon in the manager's chat as an explained video, number 01, with its sound list: 13 minutes 36 seconds, 73 numbered cards (STATED by the manager's record).
- 1:17 PM MT: Brandon wrote in the manager's chat. In the manager's words: he reviews the two projects' sound together, wants word once both are ready, and the sound review is not to hold up the building of the worlds. The message approves no sound test and raises no cap (the manager's reading, in section 4).
- 1:20 PM MT: the manager lifted his own hold by mail to the Swamp's lead (372 words). The test list was to be bought as the kit's order has it: row 1 alone, 60 cues, 1,459 credits planned, with 478 spent before.
- About 1:25 PM MT (STATED by the manager's record): the manager's reply to Brandon said that the Swamp's 60 test sounds were released.
- STATED by the manager's record of 2:02 PM MT: the manager found, by measure, that in video 01 the two takes of a pair were not equally loud. He decided to make the video again with each pair matched in loudness and nothing but level changed.
- Between 2:25 PM MT and 2:27 PM MT (STATED by the manager's record): video 02 was delivered to Brandon in the manager's chat, with its sound list.
- 2:25 PM MT to 2:31 PM MT, MEASURED for this record in the Swamp's `audio/LEDGER.csv`: the Swamp bought its test list, 60 calls, each kept, 1,459 credits charged.
- 2:37 PM MT, the Swamp's lead (STATED): the test list is bought. Three loops fail one check alone, the loudness of their ends (A04 by 6.21 dB, M02 by 4.66, M06 by 3.78). No remake was bought; it would cost 275 credits. The key for the join's crossfade is missing.
- 2:46 PM MT: Brandon's message, quoted above. He had stopped video 02 at 2 minutes 54 seconds.
- 2:49 PM MT: the stop, by mail to both leads (318 words to the Desert, 256 to the Swamp): no call of any kind from then on, and no take approved.
- 2:53 PM MT, MEASURED by the Swamp's sound builder (STATED in the lead's mail of 3:21 PM MT): no call was open.
- 2:54 PM MT: the manager's mail to Partner (930 words), with three parts of the message in his words: what he asks of Partner, the stop, and the form of the review. The mail is private and is not copied here.
- 2:55 PM MT: Partner answered. In the manager's words: the stop holds in both builds until Brandon lifts it, the research had begun, a page takes the place of another video, and no kit takes up a method before he has agreed to one.
- About 2:57 PM MT (STATED by the manager's record): the prompts as sent went to Brandon in the manager's chat, built by script, 73 numbers. MEASURED for this record: the manager's kept file of the cards holds 73.
- 3:00 PM MT: Partner's research arrived by mail. Its own head calls it a proposal and no standard until Brandon says yes.
- 3:05 PM MT: the Desert's lead logged the stop mail (STATED in its `kit/PROGRESS.md`). The Swamp's lead committed its log of the stop at 2:56:17 PM MT (`2e2b307`, MEASURED for this record).
- 3:10 PM MT: the manager's mail to the Desert's lead: Brandon has the prompts, the build gathers none and changes no prompt. The lead answered at 3:14 PM MT that it was taken.
- 3:11 PM MT: the entry for his words of 2:46 PM MT was added to section 4, before any public file used them (STATED in section 4 itself).
- 3:22 PM MT: a reader of the manager's, who had not written the text, sent twelve findings on the two drafts (C269). The drafts held 1,249 and 1,284 words (STATED by the manager's record).
- 3:25:56 PM MT: two commits, as Brandon, with the trailer: `57c9359` at the Desert, on `fcb1e81`, and `a5607b3` at the Swamp, on `a81b9d6`. Each commit touches two files. The addendum is new and 63 lines long, and the list in `kit/addenda/README.md` gains its line. The manager's clones record the pushes at 3:26:03 PM MT and 3:26:05 PM MT. MEASURED for this record: the Desert's file holds 1,456 words and the Swamp's 1,487.

C267. The stop, Part A and Part B (rules 1 to 6): his words, and no call. One text for both builds. The stop on buying is Brandon's; that it covers every call of any kind in both builds, and every rule, is the manager's call (Dec 3, 2026). The file says so itself, under "What is whose".

- Part A: his two parts as quoted above, each whole, with their date and the chat they were written in. Under them the manager's reading: 11 labs is ElevenLabs and tokens are its credits; no sound is bought in either project until one way of prompting is settled with him; he wants to see the prompts. His words approve nothing of either sound test and change no cap.
- Rule 1: from 2:46 PM MT on Dec 3, 2026 the build makes no call to ElevenLabs of any kind: no take, no remake, no retry, no test, on any model, by any way. His notes on single sounds open no remake.
- Rule 2: only Brandon's own words lift the stop. They reach the build in an addendum of the manager's that quotes them with their date. If he writes them in the build's chat, the lead logs them and mails them whole to the manager in the same turn. The build buys before that addendum only if his words say to buy now and name what is bought; where that is not plain, nothing is bought. Lifting the stop opens no row of `elevenlabs.order`. No mail of the manager's, no wake-up and no earlier line of the kit lifts the stop.
- Rule 3: the file settles none of these, one way or the other: how a prompt is worded, the length a call asks for, the prompt influence, the number of takes, and which model makes a sound. They are open with him. Until an addendum says how, every prompt and the buyer's lines that shape a call stay as they are, and no prompt is written for a cue that has none.
- Rule 4: the figures. At the Desert, MEASURED by the manager in `audio/LEDGER.csv` at `fcb1e81`: 86 rows, 2,072 credits charged of the first cap of 3,000, the last paid call on Dec 2, 2026, at 10:47 PM MT. At the Swamp, at `a81b9d6`: 69 rows, 1,937 credits charged of the first cap of 3,000, the last paid call at 2:31 PM MT, fifteen minutes before his words. The cap, the credits kept for his notes and every take bought stand as they are. No take is deleted, and none counts as approved.
- Rule 4, measured again for this record in both ledgers at those commits: 86 rows, a running total of 2,072 and a last row of Dec 2, 2026, 10:47 PM MT at the Desert; 69 rows, a running total of 1,937 and a last row of 2:31 PM MT at the Swamp. The Swamp's rows are 9 of the night, 478 credits, and the 60 of the test list, 1,459 credits. A commit of the Swamp's lead, `b632ceb`, has the 1,937 "of 2,400", which is the limit of row 1; the addendum has it of the first cap, 3,000. Both are written here.
- Rule 5: the stop holds back nothing else. Everything that costs no credits goes on: the world, the look sample, the units, the performer, the cut, and the sound engine with the takes it has. A helper who bought sound is given other work.
- Rule 6: Part A of addendum 007 has a line on what is read before a paid call or any step of the sound. Part B of this file is now read first.

C268. The stop, Part C (rules 7 and 8), and what the file changes. The manager's call (Dec 3, 2026). The two files are the same but for four lines.

- Rule 7: while the stop stands the manager carries the sound to Brandon: the prompts as sent, a page that plays each sound beside its prompt, and the question of the method. The build puts no part of the sound test before him, gathers no prompts for him and asks him nothing on the sound. It makes no further video or audio file of the test unless the manager asks by mail.
- Rule 8: a status says of the sound, in one line at most, that buying is stopped on his word of Dec 3, 2026, and how many credits are spent of the cap.
- Why it exists, as the file gives it. He stopped the Desert's explained test at 2 minutes 54 seconds, during number 17 of its 73. MEASURED by the reader in that video's sound list: number 17 starts 2 minutes 48 seconds in, and number 18 starts 2 minutes 55 seconds in. The file marks as MEASURED by the manager in both builds' records of the calls that both test lists were prompted by the same rules of the kit, but for one take of the Desert's. The reader's second reading faults that count (below).
- What is whose, as the file gives it. Brandon's: the two parts and the stop on buying. The manager's: the reading under his words, the reach of rule 1 and every rule, under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`). Partner's: no wording; the file gives two rulings of Partner's of that day, in the manager's words.
- What it changes: no key of the config, no row of `sound/cues.json` and no kit file. The README's list names the file. Every line that allows a purchase rests while the stop stands, and the file names the chief ones, in `AGENTS.md`, four files of the kit, the rows of `elevenlabs.order`, rule 32 of addendum 005 and rules 8 and 9 of addendum 006. Review stop 2 rests at the build. The line of addendum 007 is read with rule 6.
- How the builder logs it: one entry of two lines at most under the manager's calls, a first line under "Sound" that the file gives word for word, and his two parts under "Notes from Brandon".
- The four lines that differ, MEASURED for this record by a comparison of the two pushed files: line 1 (the number), line 25 (the figures of rule 4), line 55 and line 62 (the number in the line for "Sound"). The Swamp's line 55 has three sentences more: the manager's mail of 1:20 PM MT lifted the hold on the test list, all it allowed is bought, and it allows nothing more. The file's own head names two of the four, the figures and the one point; the reader noted the other two.
- What the file does not do. It settles no method. Partner's research is a proposal until Brandon says yes, and nothing of it is in either file or in the kit. This record does not name the proposal's settings, and none of them is a rule.

C269. The maker of the stop and the reader's findings.

- `make_addendum_stop.py` (136 lines) writes one text for both builds. It reads each clone's `origin/main`, measures `audio/LEDGER.csv` there and fills rule 4 with the commit, the rows and the credits. It stops unless the running total of the last row equals the sum of the charges and the last row carries the time it expects. It does not write over a file that exists, and it adds the README's line. It holds his two parts as section 4 gives them and no other words of his.
- The reader's first reading, sent to the manager at 3:22 PM MT (`reader_stop.md`). What held, MEASURED by the reader: the two quoted parts matched section 4 character for character, the ledgers gave the figures of rule 4, and every reference was found in both repos. Then twelve findings.
- Findings 1 and 11, on facts: the Swamp's draft named commit `1dac84b` where `main` had moved one commit on (the ledger there was the same), and one time stood without its date.
- Findings 2, 3 and 9, on rules that left a door open. A lead could have bought on words of his in the build's chat with no addendum between. His notes had come, and lines of the kit and of addendum 005 let a remake follow a note of his. The draft did not say whether a prompt not yet written waits.
- Findings 4 and 5, on what rests. The draft named five places that allow a purchase, and the reader found six more. It did not say that Review stop 2 rests at the build, though the Swamp's row 1 had ended at 2:31 PM MT.
- Findings 6, 7 and 8, on what was claimed. The draft gave the whole reach of the stop as Brandon's; that it covers every call in both builds, and that only his words lift it, is the manager's. It marked as measured in the ledgers that one way of prompting made both tests, and a ledger shows no prompt. It had him ask more firmly than his words do, and had him hear the first 17 numbers, where his message gives a time and no number.
- Findings 10 and 12, on wording: a sentence on who is given other work that did not fit a lead who buys and builds nothing, and five sentences that were hard to read.
- The mend. `make_addendum_stop.before_reader.py` (135 lines) is the maker before it. MEASURED for this record: the two differ in 17 lines out and 18 in, and every one is a line of text. They are the head, rules 1, 2, 3, 5, 6 and 7, three paragraphs of the why, two points of what is whose, the list of what rests with a new point on Review stop 2, the Swamp's sentence and the README's line.
- STATED by the manager's record of 3:28 PM MT: all twelve were mended; the private search found one run in rule 2, which was worded again; the real files were searched before the commit and showed the address of the manager's chat alone. MEASURED for this record on each pushed file: one run, that address in line 3, which stands on the search's list of known things.
- The reader's second reading, of the pushed files, written 3:34 PM MT. Of the twelve, eleven are mended and one in part. It found four new faults in the lines that had changed. In its words none lets a build buy today, because rule 1 forbids every call, and the first matters on the day the stop is lifted.
- Fault A, rule 2, both files. The last sentence on rows 2 to 5 says that they wait until he has approved the sound test. Read with the sentence on buying before the addendum, a lead could buy those rows on words in a chat. What is so: they wait for `elevenlabs.soundTest.approvedWords`, which only an addendum of the manager's writes (rule 8 of addendum 006). MEASURED for this record: the maker kept from before the first reading's mends has no sentence on rows 2 to 5, and the maker as pushed has it. STATED by the manager's record of 3:28 PM MT: a run that the private search found in rule 2 was worded again, and the record gives this sentence as what came of it. It was not read again before the push (STATED by the manager). The reader's record says that the weak wording was its own proposal. Both are written here.
- Fault B, both files: `kit/10-KICKOFF.md` has two numbered lists with a step 4 and a step 7, and the file does not say which list. Fault C, the Swamp's file alone: it does not say that it is not the addendum that rule 14 of addendum 007 waits for, so a lead could take the hold on M19 as ended. Fault D, both files: six takes of the Desert's were asked the short way, one among the test list's samplers and five in its prompt test, where the file has one.
- Not checked by the reader, by its own record: addendum 005, Parts E to I, line by line; the maker; and the Swamp's `main` on the remote, which stood one commit past `a5607b3` at 3:31 PM MT. UNKNOWN to the reader at that reading: whether every prompt of the Swamp's follows the kit's rules, since it had not read the Swamp's record of the prompts through.

What was not done, for the record:

- The second reading came after the push. The four faults stood unmended from the push to 3:45 PM MT, Dec 3. The two stop files are unchanged; the Desert's 009 and the Swamp's 011 put the places right (C270 to C272).
- Partner had not read either file when it was pushed, and both files and both commit messages say so. They were mailed to Partner at 3:27 PM MT.
- No method was settled, no prompt was written or changed, and no setting of Partner's proposal was taken into a kit.
- No take was bought, made again, deleted or approved, and no cap was changed.
- The Swamp's three loops whose ends differ in loudness were not made again. The manager's mail of 3:09 PM MT to the lead ruled so, until the way of prompting is settled.
- His notes on the seven sounds are not in either stop file. MEASURED for this record by the private search: each stop file gives one run, the chat's address in line 3, and none of his words. The manager's notes, pushed to both repos at 3:58 PM MT, name the seven in the manager's words (MEASURED for this record: line 555 of the notes at `42ad271`). The same search on the notes finds no run of his words in that entry: its last hit is in line 467 of 580 lines. No other file of the repos was searched for this record.
- From 2:49 PM MT to the push the stop stood by mail alone, with the wrong line on who lifts it.
- No record shows that the text of the addendum was put to Brandon before the push.

What followed the push of the two files (written at 3:46 PM MT, Dec 3, 2026, and gone over at 4:17 PM MT, Dec 3):

- 3:26 PM MT: the manager's mails to the Desert's lead (191 words) and to the Swamp's lead (341 words): the addendum is on `main`, and only his words lift the stop. The Swamp's mail adds that what the mail of 1:20 PM MT allowed is used up.
- 3:27 PM MT: the manager's mail to Partner (211 words): both files are on `main`, and nothing of the proposal is in them.
- The Swamp's lead read addendum 010 whole at 3:29 PM MT (STATED in its `kit/PROGRESS.md` at `307c660`, line 517) and logged it (the subject of that commit, 3:34:34 PM MT). The Desert's log of addendum 008 is UNKNOWN: no commit of the Desert's lead after `fcb1e81` stood in the manager's clone when this record was written. The Desert's build was found paused, as what followed the mends tells.
- 3:34 PM MT: the reader's second reading, as C269 tells. STATED by the manager's record of 3:35 PM MT: a short addendum for each build will put the four lines right, the Desert's 009 and the Swamp's 011. This time the reader reads it before the push, and it goes out after the page is with Brandon.
- Those two files were pushed at 3:45 PM MT. The next section tells of them (C270 to C272).
- The page that plays each sound beside its prompt was in work at 3:30 PM MT (the manager's mail of 3:31 PM MT to the writer of this record). When its building began is UNKNOWN to this record. STATED by the manager's record of 3:18 PM MT: its builder had it by 3:12 PM MT and had a first form by 3:16 PM MT. STATED by the manager's record of 3:28 PM MT: a checker had read its six shots and answered not yet, and 14 mends had gone to its builder about 3:23 PM MT. It was built again by 3:33 PM MT (STATED by the manager's record of 3:35 PM MT). It went to Brandon in the manager's chat at 3:41 PM MT, as a private page, with the 73 numbers each beside its prompt as sent. That is STATED in the manager's mail to Partner of 3:41 PM MT (103 words). Nothing was bought for it.
- No mail of Partner's on the two files was in the manager's mail folder when this record was written (MEASURED by its list).
- The papers of the stop are not in the repos yet. This record and the maker go in with the commit that carries this paragraph, the maker as `planning/kit-contract/addendum-stop/make_addendum_stop.py`. The maker's form before the reading and the reader's record stay on the manager's machine.

## After the builds had started: lines of the stop put right, the Desert's addendum 009 and the Swamp's addendum 011, written at 3:44 PM MT, Dec 3, 2026 (this record: 4:17 PM MT, mended 4:27 PM MT, Dec 3)

Two short files, one for each build, went out at 3:45 PM MT, after the stop addenda, which were pushed at 3:26 PM MT. They are `kit/addenda/009-lines-of-the-stop-put-right.md` at the Desert and `kit/addenda/011-lines-of-the-stop-put-right.md` at the Swamp. The Desert's 009 is not the Swamp's 009: the Swamp's 009 is the layout's seventh pass (C264 to C266). The two files hold one text, but for the numbers and for one rule on M19 that the Swamp's alone has. They put right what the reader faulted in its second reading, made after the stop addenda were pushed. The files' own words are "a second reader"; by the reader's record it was one reader, reading a second time. They do not rewrite the stop addenda, they do not lift the stop, and they allow no paid call.

Why:

- The reader's second reading of the pushed stop files, written 3:34 PM MT, found four faults, A to D (C269). By the reader's record none lets a build buy while rule 1 forbids every call, and fault A matters on the day the stop is lifted.
- The manager's error, STATED by the manager in its mail of 3:50 PM MT, Dec 3 to the writer of this record. The stop addenda were pushed after one reading of the draft. Wording that changed after that reading was not read again before the push. By the reader's record of the second reading, three of the four stood in lines that had changed after the first reading. The fourth, C, was something the Swamp's file did not say.
- Two of the four wordings had been the reader's own proposals in its first reading of the stop (STATED in the reader's record, on findings 2 and 5).

What happened, in order (Dec 3, 2026):

- 3:34 PM MT: the reader's second reading of the pushed stop files (`reader_stop.md`).
- 3:35 PM MT: STATED by the manager's record of that minute: a mending addendum for each build is to do, the reader reads it before the push this time, and it goes out after the page is with Brandon.
- 3:38 PM MT: a maker, `make_addendum_stop_mends.py`, stood beside the stop's maker with 125 lines. That was MEASURED by the writer of this record when it first looked. The file has changed since, so it cannot be measured again.
- 3:40 PM MT: the reader's first reading of the two drafts: two faults, both in the last sentence of rule 1, and all else held (the reader's message, kept whole in the manager's file of the two readings).
- 3:41 PM MT: the page went to Brandon (STATED in the manager's mail to Partner of that minute).
- 3:42:02 PM MT: the file time of `make_addendum_stop_mends.before_reader.py` (125 lines), the maker before the first reading's mends. The drafts made after those mends carry the clock 3:42 PM MT in line 3 (MEASURED for this record in the copies kept on the manager's machine).
- 3:43 PM MT: the reader's second reading of the drafts and of both README lines: they hold, with one small pin that it advised before the push (the reader's message, in the same file).
- 3:44:11 PM MT: the file time of the maker as it stands (127 lines) and of the last dry run.
- 3:45:16 PM MT: commit `c9632bd` at the Desert, on `57c9359`: two files, 28 lines in. 3:45:19 PM MT: commit `40a3fcc` at the Swamp, on the lead's `307c660`: two files, 30 lines in. Both carry Brandon's name as author. All of this is MEASURED in git for this record.
- The pushes: 3:45:18 PM MT and 3:45:20 PM MT by the clones' own logs of `origin/main` (MEASURED for this record). The manager's record has 3:45 PM MT.
- MEASURED for this record with a word count: the Desert's file has 27 lines and 612 words, the Swamp's 29 lines and 668 words. The one line added to each `kit/addenda/README.md` has 86 words at the Desert and 89 at the Swamp.

C270. The mends, rule 1: the rows. One text for both builds. The manager's call (Dec 3, 2026), on fault A. It allows no purchase while the stop stands.

- The sentence it reads anew. Rule 2 of the stop file ends: "Lifting the stop opens no row of `elevenlabs.order`: rows 2 to 5 still wait until he has approved the sound test."
- How it is read. Rows 2 to 5 wait, as before, for his approval in `elevenlabs.soundTest.approvedWords`. Only an addendum of the manager's writes it there (`kit/08-BUILD-ORDER.md`, Phase 5, step 2; rule 8 of addendum 006). Words of his in a chat open none of those rows, even where they approve the sound test or say to buy now.
- What a build may buy before that addendum. Once words of his have lifted the stop, a build may buy on those words of row 1 or row 7 alone, each inside its own limit (`elevenlabs.orderNote`). His notes of Dec 3, 2026 are not such words (rule 1 of the stop file).
- How such a purchase is prompted. Rule 3 of the stop file holds for it: no prompt is reworded unless his words say how. Where they do not, the remake waits for the manager's answer (rule 32 of addendum 005, its third point, "At both").
- Where the file went past the reader's proposal. For fault A the reader had proposed row 1 alone, inside the first cap less the credits kept for his notes (`reader_stop.md`). The file names row 1 or row 7. In its first reading of the drafts the reader wrote that naming row 7 holds against the kit and that its own "row 1 alone" had been too narrow.
- MEASURED for this record at `c9632bd` and `40a3fcc`: the quoted sentence stands once in each stop file; `kit/08-BUILD-ORDER.md` has that step 2 (line 188 at the Desert, line 190 at the Swamp); addendum 006 has a rule 8 that reads rule 32 of addendum 005; addendum 005 has a rule 32 with a point named "At both".

C271. The mends, rules 2 to 4, and what the file changes. The manager's call (Dec 3, 2026), on faults B, D and C. No key of `config/showcase.json`, no row of `sound/cues.json` and no kit file changes.

- Rule 2, the kickoff's steps (fault B). The stop file names steps 4 and 7 of `kit/10-KICKOFF.md` and, one point further, step 4. That file has two numbered lists, each with a 4 and a 7. The steps meant stand under "What you will see, in order". MEASURED for this record in both repos: that heading stands at line 52 with its steps 4 and 7 at lines 57 and 60, and the list under "Before you start" has a 4 and a 7 at lines 12 and 15.
- Rule 3, the takes asked the short way (fault D). The stop file says that both test lists were prompted by the same rules of the kit but for one take of the Desert's. It is six takes: F04, H05, M01, P10, H18 and M32. The take of H18 stands among the samplers of the Desert's test list. The other five are the Desert's prompt test and no part of its test list.
- Rule 3, where the six come from. The file gives them as MEASURED by the manager in the Desert's `audio/LEDGER.csv` at commit `57c9359`, by one note that the six rows carry. MEASURED again for this record: six rows carry that note, rows 81 to 86 of 86, bought from 10:44:29 PM MT to 10:47:02 PM MT, Dec 2, 2026, in that order of cues. Which part of the test each stands in is MEASURED by the reader in the Desert's record of its second test, not again for this record.
- Rule 3, the Swamp. The file says, as MEASURED by the manager in the Swamp's records of the calls, that each of the 60 takes of its test list has the kit's ending and the kit's prompt influence. The reader MEASURED the same in the manager's kept list of the Swamp's prompts, in its first reading of the drafts. Its reading of the pushed stop files, at 3:34 PM MT, had still called this UNKNOWN. It was not measured again for this record.
- Rule 4, M19, in the Swamp's file alone (fault C). Rule 14 of addendum 007 has the build hold M19 until the manager's next addendum and says which one is meant: the one that brings Brandon's answer to the sound test. Addendum 010 is not that addendum, and neither is 011. M19 stays held. MEASURED for this record: rule 14 stands at line 136 of the Swamp's addendum 007, and the Desert's addendum 007 does not name M19.
- What is whose, by the file. The manager's: every rule in it, and the faults they mend. Brandon's: nothing new, and his words stand as Part A of the stop file gives them. Partner's: no wording, and Partner had not read the file when it was committed.
- What it changes. The stop file keeps its text. Where a line of it and a rule of this file differ, this file is read. The list at the end of `kit/addenda/README.md` names the new file. MEASURED for this record: each commit touches those two files and no other.
- How the two files differ, MEASURED for this record. The file's own number, in line 1 and in the log's line. The stop file's number, wherever it is named. "Three places" at the Desert against "four places" at the Swamp, in the opening and in the log's line. In rule 3, "this build's" ledger at the Desert against "the Desert's" at the Swamp. Rule 4, and with it the words on M19 in the first point of what is whose.
- How a build logs it: one line under "Calls by the manager" in `kit/PROGRESS.md`, which says that the file puts three places (the Desert) or four (the Swamp) of the stop file right and changes nothing of the stop.
- What the file does not do. It lifts nothing and settles no way of prompting. It takes no wording from Partner (the file's own line). It quotes one note of the Desert's ledger on how six takes of Dec 2, 2026 were asked, and this record does not repeat it. It writes nothing into `elevenlabs.soundTest.approvedWords`.

C272. The maker of the mends and the two readings before the push.

- `make_addendum_stop_mends.py` (127 lines) writes one text for both builds, with "three" and `008` for the Desert and "four" and `010` for the Swamp. It reads each clone's `origin/main` and stops unless the checks of the next point hold there. Two things that rule 3 of the text states it does not check: that the take of H18 stands among the samplers while the other five are the prompt test, and that each of the Swamp's 60 takes has the kit's ending and the kit's prompt influence.
- What it checks, MEASURED for this record by reading it. Each of the four quoted pieces stands once in the stop file. The kickoff has the heading with its steps 4 and 7 under it, and a 4 and a 7 before it. The build order has step 2 on rows 2 to 5. Addendum 006 has its rule 8, addendum 005 its rule 32 with the sentence on the manager's answer, and the config its order note. At the Swamp, addendum 007 has rule 14 with the quoted words once. The Desert's ledger gives the six cues in that order.
- What it does on writing. It refuses unless the clone stands at `origin/main`, the file does not exist and the number is not taken. It adds the README's line.
- The first reading of the drafts, 3:40 PM MT. Fault 1: the last sentence of rule 1 spoke of what a build may buy on his words and did not tie those words to words that lift the stop. With the kit's words that a remake after a note is bought at once, a lead could have taken his notes of Dec 3, 2026 as words that open row 7. Fault 2: the same sentence was silent on how a remake of row 7 is prompted, where three rules of the addenda could not all be followed. The reader gave a wording for each.
- The same reading, small and no fault: the Desert's draft said "three lines" where it touches four lines of the stop file, and "three places" would be exact.
- The mend after it, MEASURED for this record between the kept maker and the maker as it stands: 4 lines out and 6 in. Rule 1's last sentence became the reader's wording. "Lines" became "places" in the opening, in the log's line and in the README's line; the README's line was the manager's own part of that change (STATED by the manager). The maker gained its check of rule 32 of addendum 005. The same diff carries the pin of the second reading, in the line of rule 1: no copy of the maker between the two readings is kept.
- The second reading, 3:43 PM MT: both drafts and both README lines, read again against `origin/main` (Desert `57c9359`, Swamp `307c660`). They held. The reader also measured that the stop file lets rule 32 rest only while the stop stands, so the new sentence, which speaks of the time after, does not clash with it. One pin: rule 32 of addendum 005 has three points, and a Swamp lead who looks it up meets the Swamp's own point first, which is about the test list. The reader advised naming the third point.
- One thing the reader gave to know, no fault: that third point begins with Brandon's answer to Review stop 2, and words that lift the stop may come another way. In the reader's words the new sentence carries the rule by itself in that case.
- After the second reading. The pin was put in whole, in the reader's wording, and was not read a third time (STATED by the manager). MEASURED for this record: each pushed file equals the copy kept of the draft of 3:42 PM MT but for two lines. The copies carry the file time 3:44:11 PM MT; that they are the drafts as the reader read them is STATED by the manager. Line 3 has 3:44 PM MT for 3:42 PM MT, and line 9 has the words that name the third point. The README lines as read and as pushed are the same.
- The manager's file of the two readings says in one place that the pushed files equal the drafts read but for line 3. It names the pin in line 9 two lines above. Both are written here.
- The private search. STATED by the manager's record of 3:50 PM MT: the real files were searched and showed known hits only. MEASURED for this record on each pushed file: one run, the address of the manager's chat in line 3, which stands on the search's list of known things.

What was not done, for the record:

- The stop files were not rewritten. Their four places stand as pushed, and a reader of the stop file alone still meets them.
- The pin was not read again after it was put in.
- Partner had not read either file when it was committed, and both files say so. The manager's mail to Partner of 3:46 PM MT says the same after the push.
- No record shows that the text was put to Brandon before the push.
- Nothing was bought, no prompt was written or changed, and no way of prompting was settled.
- The reader's small remark on the stop file's head, that the number in line 1 and line 62 differs too, got no rule. The stop file's head keeps its wording.
- The tests of the builds were not run for these two files. They change no program, no config key and no data.

What followed the push of the two files (written at 3:53 PM MT, Dec 3, 2026, and gone over at 4:05 PM MT, Dec 3):

- 3:46 PM MT: the manager's mails to the Desert's lead (253 words) and to the Swamp's lead (320 words). Each says that the file is on `main`, gives its rules in short, and asks for a whole reading and one line in the log. Each says that no answer is needed unless a line is untrue against the lead's records.
- The Desert's mail adds that Brandon has had the page since 3:41 PM MT, that nothing was bought for it, and that the lead gathers nothing and makes no video for it. The Swamp's mail adds the ruling on the fallen branch, which the list below tells.
- 3:46 PM MT: the manager's mail to Partner (214 words): the two files are on `main`, a reader read the drafts twice before the push this time, Partner has not read them, and nothing is asked.
- The Swamp's lead read addendum 011 whole at 3:47 PM MT, logged it and found nothing in it untrue against its records (STATED in its mail of 4:01 PM MT, in paraphrase, and in its `kit/PROGRESS.md` at `c805be6`, line 523; the commit is of 3:59:38 PM MT).
- Whether the Desert's lead has read addendum 009 is UNKNOWN. MEASURED for this record: after `c9632bd` the Desert's `origin/main` holds one commit, `42ad271` of 3:58:02 PM MT, which brings the manager's notes alone.
- The Desert's build was found paused at the manager's look of 3:47 PM MT (the manager's record of 3:50 PM MT). STATED by its lead, in the same record: the manager's mails on its addenda 008 and 009 wait there unread. Why it paused, and what lets it go on, is the manager's to tell elsewhere and is not told here.
- The papers of the mends are not in the repos yet. This record and the maker go in with the commit that carries this paragraph, the maker as `planning/kit-contract/addendum-stop/make_addendum_stop_mends.py`. The maker's form before the first reading stays on the manager's machine. So does the manager's file of the two readings, which names itself as private and not for a public repo.

## After the builds had started: addendum 012, written at 6:31 PM MT, Dec 3, 2026 (this record: 9:38 PM MT, mended 9:58 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Addendum 012 is for the Swamp alone: `kit/addenda/012-the-fallen-branch-a-close-view-an-ended-part.md`, 72 lines and 1,465 words. Its stamp is 6:31 PM MT. It is commit `31e5c49` on `5e2f51a`, committed at 6:31:48 PM MT and pushed two seconds later (MEASURED for this record in the manager's clone). The commit changed seven files, 113 lines in and 20 out: the addendum, one line in `kit/addenda/README.md` (135 words), `world/layout.json` and its copy under `planning/`, `config/showcase.json`, lines 469 and 470 of `kit/sheets/boardwalk.md`, and one line of the World Layout page.

Why. Three matters, each raised by the Swamp's lead and ruled by the manager before the text was written.

- The fallen branch. The lead's mail of 3:21 PM MT said that `LOOK` shows no branch where the layout had one, 3.0 m long at z 41.3. The manager ruled at 3:44 PM MT: it is laid where `S02` has it, flat on the deck, and stops no body.
- A close view of a causeway head. The lead's mail of 4:01 PM MT said that no judged close view of a head existed and left it to the manager.
- A part that ends. The same mail set line 141 of `kit/05-ARCHITECTURE.md`, by which no row leaves the register, against rule 4 of addendum 009, which ends the webs' stand-in solid. The lead's tools proposed a mark `ended`. The manager's answer of 4:11 PM MT ruled both matters and had them come as rules of 012.

What happened, in order:

- 3:44 PM MT on: the mender, the helper that had mended 009, wrote the template, the patch, the applier, the maker and the measures on a scratch copy. The manager gave it the two new rules in his own words by 4:11 PM MT (STATED by his log, as the times below are unless marked).
- 4:51 PM MT: the mender's first report, on a first text of 1,230 words tested at `c625b51`. It named one slip of its own: a fetch in the manager's clone, which it may only read.
- 5:04 PM MT: the manager's mail to the lead named the three reds that 012 would bring, one of them at line 149 of `src/scenes/boardwalk/models.test.ts`. That line number was stale when it was sent: the manager's error, by his own log.
- 5:15 PM MT, the first reading, by the helper that had read 009: not fit to push, four faults. `main` had moved under the text, so the failing line was 334 and the judged tick 479, not 348. The sentence on what the branch covers was loose. The reds and the camera words were not sorted. Ten older kit lines that list the judged views were not named. All four were taken at 5:20 PM MT.
- 6:08 PM MT: the mender's second report, at `e962cc4`, with the figures of rule 5 and a base run without 012. The manager's calls on it went out at 6:18 PM MT, and the third report came at 6:21 PM MT.
- 6:24 PM MT, the reader's second reading: fit to land after one owed mend and three offered ones. All four were taken at 6:28 PM MT.
- 6:31 PM MT: landed on a clean checkout at `5e2f51a` with one clock read, by the applier and then the maker. MEASURED for this record: the landed file differs from the mender's last dry draft in lines 3 and 62 alone, the clock and the layout's sha256.
- 6:32 PM MT: the manager's mail to the lead, with the three reds by file and line, the stale line 149 put right and the stopped take of the branch set free. READ in the lead's log on `main`: it read 012 whole at 6:37 PM MT.
- 6:33 PM MT: the manager's line to Partner, which the last owed list asked for. It named 012's commit and the two red tests of 009 as green.

C273. Addendum 012, Part A (rules 1 to 5: the layout's eighth pass). The manager's call (Dec 3, 2026). MEASURED means by the mender, with the kept programs that C275 names, unless a line says otherwise.

- Rule 1: in area 2 the solid "Fallen branch across the planks" gets `centre` [-0.19, -0.64, 40.36], `size` [1.13, 0.12, 0.12], `turn_y_deg` 33.4 and a new note. MEASURED for this record at `5e2f51a`: it was [-0.2, -0.64, 41.3], [3.0, 0.12, 0.12] and 20. `S02` is its look target and `LOOK` is none. The foot that rises from the water is not laid, and the inventory is not touched.
- Rule 2: the branch stops no body. `units.boardwalk.build` gets `noStop` and `noStopNote`. MEASURED by the walk's own code: left to stop, it turned a walker who came back up the way down aside by up to 0.24 m.
- Rule 3, MEASURED by script: the boat's line out clears the branch by 1.30 m. No path point, line, camera or other solid changes, and the performer's whole take is the same tick for tick. From the camera of `LOOK` the old branch hid the alligator's line for x -2.42 to -1.70. Now that line shows near the deck for x -3.03 to -0.97. Run again for this record on the layouts of `5e2f51a` and `31e5c49`: the same figures.
- Rule 3, the alligator's pixels at tick 479, in the mender's own drawing of the layout's boxes and the build's skin. Under the water line, from `LOOK` the old branch covered 4,911 of 16,112 and the new covers none. From `S02` the old covered none of 28,095 and the new covers 132.
- Rule 4: the split plank that floats in `LOOK` is not laid. It would lie across the alligator's line and on the floor a fall ends on.
- Rule 5, the build's own checks at `e962cc4` with the file applied. `npm run world`: 44 of 45. Tests: 151 files, 149 passed and 2 failed; 1,600 tests, 1,595 passed, 3 failed, 2 skipped. `tests/hands/reading.test.mjs` was not run: UNKNOWN.
- Rule 5, the three reds, all the build's to mend. Two are `tests/tools/world.test.mjs`, lines 16 and 24: the build's world tool did not know the camera words of `causeway.head`. The third is `src/scenes/boardwalk/models.test.ts`, line 334: the branch's built model still stood where the branch had lain.
- The layout's sha256 after the pass begins `1959033d`. MEASURED for this record at `31e5c49`: the layout, its copy under `planning/` and the config's pin agree on it.

Two places that this pass makes untrue, as the last owed list asked:

- Line 1114 of `CONTRACT-CHANGES.md`. It has the branch, 0.12 m thick, lie before the alligator's line from `LOOK` for x -2.30 to -0.97. That was the branch as first laid. Since 012 it hides none of that line which the deck does not hide.
- Line 41 of the Swamp's `kit/addenda/008-the-layouts-sixth-pass.md`. It has the boat's box clear "Fallen branch across the planks" by 0.47 m. Since 012 it is 1.30 m. Rule 3 of 012 names that line and has it read with 012; the file of 008 is not rewritten.
- Three more lines carry the old stretch "about -3.0 to -2.3" and are read with rule 3: `kit/07-QUALITY-BAR.md`, line 132, `kit/04-LOOK.md`, line 62, and `kit/sheets/hands.md`, line 983.

C274. Addendum 012, Part B (rules 6 and 7: a view and a rule in words). The manager's call (Dec 3, 2026), on the lead's two points of 4:01 PM MT.

- Rule 6: `views` in the config gains `causeway.head`, the close still that the hero's early test asks for (`kit/03-METHOD.md`, line 157). Its camera stands at eye height where a walker can stand, in front of the head made from `T-G`, no further than 2.5 m from its face.
- It is at the film tier, and its look targets are `S04` and `T-G`. The builder places it in Phase 3 and logs the place, the state and the tick. Every critic but R1 judges it.
- MEASURED by the mender for rule 6, from the layout's boxes and with no picture opened: from the camera of `S04` the near left head fills 14.2 percent of the frame, 6.89 m off. Run again for this record on the layout of `31e5c49`: the same.
- Rule 7: line 141 of `kit/05-ARCHITECTURE.md` stands, and no row leaves the register. A part ends only where an addendum of the manager's ends it by name. Its row stays and carries the mark `ended`, with the addendum, the rule and the commit.
- Ended rows are counted apart and in no state's count. The parts check lets the mark stand only on three conditions, which the rule lists.
- Rule 7 ends two parts of the unit `roots` by name, as rule 4 of 009 meant: the two rows whose names begin "STAND-IN to the wall: Webs across the far end".
- STATED by the lead's mail of 4:01 PM MT: the mark was its tools' proposal, and nothing was built for it then.
- Twelve kit lines and line 176 of `AGENTS.md` do not list `causeway.head` and are not rewritten. The file names each and has it read with rule 6, and so the sheets' copies.

C275. Addendum 012: the tools and the checks.

- `patch_012.py` holds the two entries of area 2 that change and the one new line of `rulings.changed`. It proves that no path point, line, camera or other solid moves.
- `apply_012.py` writes the layout, its copy, the World Layout page's line, the config's keys and the two lines of the boardwalk's sheet. `make_addendum_012.py` fills `template_012.md`, writes the file and the README line, and stops if a check fails.
- The maker's checks, by its own head: one sha256 in four places; one clock in three; every cited line opened again; the three reds by file, name and line; every sentence at 45 words or under. It makes rule 3's sentences on pixels from the counted figures.
- Four programs measure and change no file of a repo. `measure_012.py` reckons the text's figures from the layout at a named commit, with two programs of addendum 008's papers. `cover_012.py` draws the alligator as the walk's coarse pieces. `skin_cover_012.py` draws it with the build's skin, by the two sight tests kept in `cover_lib_012.py`. `s04_head.py` is the measure of rule 6. `facts_012.py` gathers all of it for the maker.
- Three tests were laid into the scratch copy, run there and taken out again, kept as text. They hold rule 2's figures, the skin's points at the judged tick and "tick for tick".
- The line that shows from `LOOK` comes from the sight program of the seventh check, kept with that round's papers as `verify7/manager/alligator_sight.py`.
- The base run at `e962cc4` without 012, MEASURED by the mender: the three files that go red with 012 are green there. So are the two red tests that came with 009: `tests/creatures/alligator.test.ts`, 10 tests, and `src/perform/whole.test.ts`, 22 tests. STATED by the lead's mail of 5:16 PM MT: both are green since batch 13.
- Run again for this record, on the layout and config of `e962cc4` with the kept figures of the walk: `measure_012.py` gives the kept result again, value for value. Not run again: the two drawings, the walk's code and the build's tests.

Not done by 012, and left owed by it:

- The build's tests were not run at `31e5c49`. The figures of rule 5 are the mender's at `e962cc4`, from which `5e2f51a` differs in `kit/CLOCK.json` and `kit/PROGRESS.md` alone (MEASURED for this record).
- The three reds went to the build. MEASURED by the mender in the run for 014: at `a7c608f` all three are green.
- The view `causeway.head` is not placed, and the mark `ended` was not on `main` at `a7c608f`. Rules 6 and 7 of addendum 014 take both up.
- The branch's foot from the water and the split plank are not laid. The inventory still has the branch at an ESTIMATED 3 m.
- One line that the last owed list asked for, on `tiers.rough.what`. The lead reads it so that the fog's march takes 12, 24 or 48 steps, one count for each tier (its mail of 4:01 PM MT). The manager's answer of 4:11 PM MT lets that stand: no pass is left out at any tier, the film tier's number and bytes do not change, and a test is to hold that. No addendum carries it; the build logs it in one line under the manager's calls.


## After the builds had started: addendum 013, written at 7:54 PM MT, Dec 3, 2026 (this record: 9:38 PM MT, mended 9:58 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Addendum 013 is for the Swamp alone: `kit/addenda/013-the-alligator-gives-way-the-boat-is-not-left.md`, 101 lines and 4,120 words. Its stamp is 7:54 PM MT. It is commit `157f504` on `25eeb89`, committed at 7:54:48 PM MT and pushed two seconds later (MEASURED for this record in the manager's clone). The commit changed two files, 102 lines in: the addendum and one line in `kit/addenda/README.md` (189 words). No entry of the layout changes, and no key of the config but one the builder adds.

Why. Two questions of the lead's, and one ruling of the manager's that he took back before it was built.

- The lead's mail of 4:33 PM MT said that no test had a walker in the water beside the gliding alligator at the pass. It asked whether the walk should hold him on the deck.
- The manager's mail of 5:04 PM MT ruled yes: the way down stays shut from the start of the pass until the animal is no longer shown. It also said that a shown animal meets no walker anywhere in the crossing.
- At 5:38 PM MT the manager turned the first half round (STATED by his log), and his mail of 5:49 PM MT told the lead before anything stood on it. A wait with no words would be a wall that is not seen. So the alligator gives way, and the walker is never held.
- The lead's mail of 5:40 PM MT said that a walker could step off the boat while it glides in at the landing. The same answer of 5:49 PM MT read the landing's water as no floor of the walk and promised the rule and its test in 013.

What happened, in order:

- 4:50 PM MT to 5:48 PM MT: three reports of the pass reader, a helper that played the alligator's pass with the build's own code on its own copy of batch 13. The first is not filed whole.
- 5:33 PM MT to 7:53 PM MT: eleven drafts by the manager, each kept. MEASURED for this record by the files' times and counts: the first holds 1,063 words and the last 4,312, the README line among them.
- 5:53 PM MT and 5:58 PM MT, on the third draft: the pass reader's first check of the figures, none wrong, and the first whole reading, by the helper that had read 008. It found the draft fit after nine mends. All taken (STATED by the manager's log, as for every reading below).
- 6:10 PM MT and 6:11 PM MT, on the fifth draft: the second whole reading, seven mends owed and no rule to change, and the second check of the figures, all right.
- 6:57 PM MT and 6:58 PM MT, on the seventh draft: the third check of the figures, four faults, and the third whole reading, twelve faults of which six were owed. The fourth reading found each of the twelve mended.
- 7:20 PM MT, the fourth whole reading, on the eighth draft: three mends, all of words, and no fifth reading asked.
- 7:29 PM MT: batch 14 came onto `main` at `a7c608f` (MEASURED for this record by the commit's time).
- 7:31 PM MT: on the ninth draft, the second reader's last look found no fault and offered one swap of words, which was taken. The fourth check of the figures, on the changed lines of the eighth draft, found one wrong: 24 ticks for the earliest first step down, where 25 is right.
- 7:46 PM MT, the fifth check of the figures, run again at `a7c608f`: eleven figures had moved with batch 14. The tenth draft took them and names that commit.
- 7:52 PM MT, the pass reader's last look at the tenth draft, by message: the figures stand, with three mends. They made the eleventh draft.
- 7:54 PM MT: landed by `land_013.py`, which fills the clock into the eleventh draft and adds the README line. MEASURED for this record: the landed file differs from that draft in line 3 alone, the clock.
- 8:00 PM MT: the manager's mail to the lead. READ in the lead's log on `main`: it read 013 whole at 8:00 PM MT.

C276. Addendum 013, rules 1 and 2 (the alligator gives way; the walker is never held). The manager's call (Dec 3, 2026).

- Rule 1: a shown alligator never meets a walker, at the landing, at the pass, in the crossing or in the escape. It gives way to a walker who is in the water or on the way down: it has slid under and is no longer shown before they meet. To a walker on the deck, in the boat or on other dry floor it does not give way.
- The builder's number: how near such a walker may come to an alligator that lies still. It is a key of the builder's own under `creatures.alligator.build`. Its bound is the Fourth test: the performer's least distance in the water is 4.05 m.
- For a gliding animal no plain distance serves. Head-on, the two close 4.74 m in the 1.63 s its slide under takes. So it starts sooner, goes under faster or holds back: the builder's choice.
- Rule 2: no shut way, no solid and no words are added for the alligator. The way down is open at every tick. With the alligator in the world or out of it, the same inputs move the walker the same way.
- Rule 2 takes the place of the wait in point 3 of the manager's mail of 5:04 PM MT, which would have been an unseen wall of up to 9.83 s. The other half of that point lives on as rule 1.
- One fault of the build is named and not ruled. A drop off the broken end sets nothing off once the walk's table has `crossing.water`, against `kit/02-SUBJECT.md`, line 266. The build mends it, and rule 1 covers him till then.

C277. Addendum 013, rule 3 (the boat is not left; the water beside the way is not walked). The manager's call (Dec 3, 2026).

- No floor of the walk: the landing's water; the water behind the broken end, at z over 40; the water beside the causeway, at z under 20; two strips beside the crossing's bed.
- His floor on the way in stays the crossing's bed, x -10 to 10 and z 20 to 40. The three other beds keep their kind in the layout. How the build keeps them off the walk is the builder's, with its note.
- A slip of the layout is named: in two corners of that bed, x 9 to 10 on each side and z 20 to 21.75, no water lies over it. A later pass lays water there. Until then the corners are the builder's, logged.
- Where his floor ends in open water, the bed's edge stops him, and the file adds nothing that is seen. In the end each edge is to read as the swamp's own: the builder proposes how, and a pass of the layout lays it.
- The boat's edge is shut to the water on every side while it glides in and at its rest. The way off is over the bow onto the platform.
- In the escape the crossing is not waded: its bed is no floor then. From the tick he boards, the boat's edge is shut for the whole ride out.

C278. Addendum 013, rule 4 (what was measured, and the tests). MEASURED by the pass reader with the build's own code at `a7c608f`, in eleven points. STATED to this record by its fifth report; not run again here.

- A free walker at the pass is in the water 2.68 s after the pass starts. The animal's body goes through him from 6.20 s to 8.05 s. With no walker in the water it is no longer shown after 9.83 s.
- The tightest cases found: 1.30 s running down the middle, 1.38 s walking, 0.88 s down the left. To be under in time it must sink at 0.51 m/s to 0.75 m/s, and `sinkMps` is 0.4. Whether a tighter case exists is UNKNOWN.
- The earliest first step down is 0.42 s (25 ticks) after the pass starts. In the crossing a walker stood in the animal, its body 0.20 m inside him, and the build reported nothing.
- The performer: 1.63 m on the deck, 4.05 m in the water, 7.38 m in the boat in the escape. His list has 39,226 ticks, and his places are the same at each with the alligator's system left out.
- From the foot of the way down the four beds are one water, 2,474 square metres from z 4 to z 90. A walker waded 30.2 m back to the landing's boat and nothing was set off.
- In the escape, on the boat, 421 of 424 tries held him at its edge, and in 3 he got off at one corner of the bow.
- Not measured: the ride in, since the landing's boat is a still floor as built, and the escape's two alligators against a wader.
- The tests are lists of inputs for free walkers, run with `npm test`. Six tests judge them, First to Sixth, each with a broken copy with which it fails. Writing the lists is the builder's.

C279. Addendum 013: the tools and the checks.

- 013 has no template and no maker. The text is the manager's, draft by draft, and `land_013.py` lands it. That program stops unless the draft has one blank for the clock, the README's last line is the line of 012, and the file is not there yet.
- The measures are the pass reader's. Its programs, named in its reports as `sim2.ts` to `sim12c.ts`, were written in that helper's scratch folder, which is a folder for temporary files. At 9:43 PM MT the manager copied them from there into a folder beside the papers of 013, 26 files; they are not in the repos. Its reports hold the figures and stay on the manager's machine.
- The checks before the push were readings, eleven in all: five checks of the figures and one last look by the pass reader, four whole readings and one last look by the second reader.
- Two readings of a picture reader lie among the papers of 013. They belong to 014 and are told there.

Not done by 013, and left owed by it:

- Nothing of 013 was built at its push. STATED by the lead's mail of 8:13 PM MT: the giving way is allotted to the creatures' builder and the free walkers' lists to the walk's builder.
- Water over the two corners of the crossing's bed: the layout's next pass.
- What reads as the swamp's own at the four edges of his floor: the builder's proposal first, then a pass of the layout.
- The drop off the broken end: the build's to mend, logged under its open items.
- The pass reader's programs: kept beside the papers of 013 since 9:43 PM MT. Whether any of them goes into the repos waits until that helper has named the ones that made the landed figures.


## After the builds had started: addendum 014, written at 8:27 PM MT, Dec 3, 2026 (this record: 9:38 PM MT, mended 9:58 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Addendum 014 is for the Swamp alone: `kit/addenda/014-the-layouts-ninth-pass.md`, 86 lines and 3,002 words. Its stamp is 8:27 PM MT. It is commit `af5bbd9` on `2c1cafa`, committed at 8:28:05 PM MT and pushed two seconds later (MEASURED for this record in the manager's clone). The commit changed six files, 106 lines in and 16 out: the addendum, `world/layout.json` and its copy under `planning/`, `config/showcase.json`, one line of the World Layout page and one line in `kit/addenda/README.md` (250 words). The layout's sha256 is `6d406dd2f816304f6402c559871d740a14c26c7f746ed4ec363d06a6860325ab`, MEASURED again for this record at `ba13470`, the `main` of 9:44 PM MT.

Why. Four mails of the lead's found places where the layout, a picture and a kit line did not agree.

- The mail of 5:40 PM MT: in the hall of roots the fire of the gap stood at y 5.4 and the void of the same name at y 2.72. It also asked how step 8 of Phase 2 stands against rows that are built already.
- The mail of 6:08 PM MT: `S07` shows roots down the hall's walls where the layout has none.
- The mail of 6:56 PM MT: a straight beam passes the void as a band 0.147 m high. No dry place lies in front of the head of `causeway.head` within 2.5 m. Line 102 of `kit/08-BUILD-ORDER.md` did not yet say what the manager's mail had read into it.
- The mail of 7:32 PM MT: the box of the roots over the floor hides the gap's patch, and the left strands as built reach 1.146 m from the wall.
- The manager had answered the first two by mail, at 5:49 PM MT and 6:21 PM MT. A ruling that changes the layout or reads a kit line belongs in an addendum, and the file is the word over both mails.

What happened, in order:

- 5:48 PM MT and 6:15 PM MT: two readings by a picture reader, a helper that held `S07` against the layout's solved camera of picture 07. The first placed the opening's bright core inside the void, and the second placed and counted the roots.
- 6:38 PM MT: the manager's first text, 1,187 words (STATED by his log, as the times below are unless marked).
- 6:44 PM MT: the mender's first four faults, all right. The manager ruled at 6:48 PM MT: no tenth line of `differences`.
- 7:08 PM MT: Part C added, on the lead's mail of 6:56 PM MT.
- 7:21 PM MT: the mender's first report, ten faults and one figure, all the manager's errors by his own log. Mended at 7:29 PM MT.
- 7:39 PM MT and 7:43 PM MT: the manager's calls on the mail of 7:32 PM MT, written in. With them came the pass's fourth change to the layout, the `note` of the roots over the floor.
- 7:59 PM MT, the first whole reading, by the helper that had read 009: fit after four owed mends and one check, with eleven small mends offered. READ for this record in the landed file: each of the fifteen is answered there, some in other words than the reader offered. The check was answered in part at 7:58 PM MT, when the mail of 7:32 PM MT was filed word for word: the 1.146 m still has that mail as its one source (STATED by the manager's log).
- 8:07 PM MT: the mender's second report, six points. READ for this record in the landed file: five are mended, and the sixth needed no mend by the report's own word.
- 8:16 PM MT: the two sets of mends merged into one text. 8:17 PM MT, the reader's third look at its eleven changes: nine stand, and two mends were taken.
- 8:23 PM MT, the mender's last report: no fault in the text, and the maker follows it.
- 8:28 PM MT: landed. A first commit, `443059e`, was not pushed, since `main` had moved by one tick of the clock file. The second is `af5bbd9`. A trial merge with the branch of batch 15 at 8:29 PM MT showed no conflict.
- 8:32 PM MT: the manager's mail to the lead, in eleven points. READ in the lead's log on `main`: it read 014 whole at 8:38 PM MT.

C280. Addendum 014, Part A, rules 1 to 4 (the layout's ninth pass). The manager's call (Dec 3, 2026).

- Rule 1: the fire "Gap high in the right wall" moves to [2.9, 2.72, -18.05], the centre of the void of the same name. It was at [2.9, 5.4, -17.5]. Its note has the patch about 0.9 m long near (0.35, 0, -16.95), where the old note had about 2 m.
- MEASURED by the picture reader with the solved camera: the middle of the opening's bright core lies on the wall's inner face at y 2.63, z -18.04. ESTIMATED by it from `S07`: the patch at x -0.1 to 0.8, z -17.2 to -16.7. That camera is a weak pass, so the builder aims the light by the still and logs it.
- The edge that cuts the shaft is the void's edge on the wall's inner face, at x 2.5. Cut so, a beam lays a patch 0.8 m to 0.9 m long across the hall (MEASURED by the mender). The band of 0.147 m is STATED by the lead and MEASURED by the mender.
- Rule 2: the slot above, at z -18 to -17 and y 4.9 to 6.5, is no opening. It lies behind two courses of the vault. Both wall boxes stay.
- Rule 3: `kit/03-METHOD.md`, line 192, is read with rule 1. The fall is about 44 degrees from the fire's point and about 47 from the inner face, where the line has about 67. The line is not rewritten.
- Run again for this record on the layout of `2c1cafa`, taken with `git show`: `measure_014.py` gives the kept result again. The core lies at [2.5, 2.635, -18.04], the slot is covered from y 4.9 to 6.49, and the falls are 66.93, 44.4 and 47.49 degrees.
- Rule 4, the build's own checks, MEASURED by the mender at `a7c608f` with 014 applied: 45 of 45 checks of the world pass, the site builds, 155 test files pass, and of 1,679 tests 1,676 pass and 3 are skipped. Nothing is red through 014. The three reds that 012 left are green there. Not run again for this record.
- One test file, `tests/hands/reading.test.mjs`, was not run: UNKNOWN.

C281. Addendum 014, Part B, rule 5 (the roots on the hall's walls and floor). The manager's call (Dec 3, 2026).

- The two thick solids of hanging roots stay where they are laid, with their cut and the murals behind the right one. MEASURED by the mender with the solved camera: the frame of `S07` holds 1.0 percent of the left box and 7.2 percent of the right one.
- What `S07` shows down both wall faces further up the hall is dressing. It is not cut, carries no state and stops no body. It is allowed on the condition that line 112 of addendum 009 sets for three meshes: the walker's path stays clear.
- Where and how many, by the picture reader: the places are MEASURED on the wall faces and the counts are ESTIMATED. Nothing that is not cut hangs before the murals.
- The left strands' 1.146 m stands. It is STATED by the lead as MEASURED by its builder. The reader's 0.3 m to 0.6 m was an estimate of the flare and no bound.
- The roots over the floor: the box stays in the layout as a start, and its note says so. By the picture, 4 to 5 roots run to about x -0.1 at z -16.2 (ESTIMATED), the floor under the patch is bare, and nothing of them hides the patch.
- Run again for this record: `measure_014_floor_roots.py` gives the kept result. As laid, the box hides the whole patch from the camera of picture 07, with either hand of turn. 19.7 percent of the patch lies under the box.
- The hall's width stands at 5 m by SP4, and `differences` stays 9. The plinth that `S07` shows at the foot of the right wall is dressing too.

C282. Addendum 014, Part C, rules 6 and 7 (two lines read). The manager's call (Dec 3, 2026).

- Rule 6 reads step 8 of Phase 2. Every part has its row, and `stand-in` is the state a row starts with. By the time of the gate a row may read `built` where rule 54 of addendum 005 holds for it, or `fallback` by the fallback chain.
- A mark stands beside a state and is no state: `sample` as the kit has it, `ended` as rule 7 of 012 has it. A row does not fail for a mark it carries so.
- The gate's words "every part registered" pass on four conditions and fail on four, each named. Three more places have every part as `stand-in` and are read as line 102 is.
- The manager's mail of 5:49 PM MT had read the line so for the three states, which it called marks. STATED by the lead at 6:56 PM MT: the build is built to that reading. READ by the mender at `a7c608f`: the gate there holds the mail's words.
- The mark `ended` was not on `main` at `a7c608f`. The lead's log has it built on a branch, to come with batch 15.
- Rule 7 reads the camera of `causeway.head`. "In front of" means on the side the face looks to. The builder places the camera on the flight's left edge within 2.5 m of the face, where the face shows most from the front, and logs the place. The words of `camera` stand.
- MEASURED by the lead: a place on that edge is 2.3 m off and 49 degrees off the front. MEASURED by the mender: that place is over the third step, and steps 1 and 2 are nearer and further off the front.
- The close still need not hold the whole head. From the third step the front of its box spans 71 degrees of height, and the frame is 43.0 high. The nearest place with the box whole is 3.47 m off, under the water (MEASURED by the reader and by the mender's program).
- Run again for this record on the layout and config of `af5bbd9`: `measure_014_part_c.py` gives the kept result. It has the band at 0.147 m, the patch at 0.79 m to 0.94 m, the third step at 2.27 m and 49.3 degrees, and the frame at 70 by 43.0.

C283. Addendum 014: the tools and the checks.

- The text is the manager's, kept with its earlier states. `make_addendum_014.py` fills in rule 4's figures, the clock and the sha256. It checks the text's sentences against the layout, the config, the kit's cited lines and the measuring programs, and stops on a sentence over 45 words.
- STATED by the mender's last report: each new check of the maker was tried with a false figure on a copy, 15 trials, and each stopped it.
- `apply_014.py` and `patch_014.py` make the four changes of the layout and bring its copy, the config and the World Layout page level.
- Kept measuring programs: `measure_014.py`, `measure_014_floor_roots.py`, `measure_014_part_c.py`. `facts_014.py` gathers the runs of rule 4 for the maker.
- The first run of the build's checks was at `a6ddd99` (STATED by the manager's log): three red tests, all three those of 012. The run that rule 4 names is the second.
- Neither the manager nor a helper of his ran the build's tests on the branch of batch 15 (STATED by the manager). The trial merge of 8:29 PM MT is all that was tried on it.

Not done by 014, and left owed by it:

- A later pass of the layout lays the box of the roots over the floor as built. Until then what the walker's feet meet there is the builder's, logged.
- The builder's, to log: the direction of the gap's light and how its shaft is cut; the dressing with any trunk or plinth that stops the body; the place of the camera of `causeway.head`.
- The mark `ended` comes onto `main` with batch 15. READ for this record at `ba13470`, the `main` of 9:44 PM MT: `tools.parts.marks` holds `sample` alone, and batch 15 is not on `main`.
- Read with 014 and not rewritten: `kit/03-METHOD.md`, lines 69, 157 and 192; `kit/08-BUILD-ORDER.md`, lines 59 and 102; `kit/02-SUBJECT.md`, line 169, with its two copies in the sheets; line 3 of `parts/PARTS.json`.


## After the builds had started: addendum 015, written at 8:58 PM MT, Dec 3, 2026 (this record: 9:38 PM MT, mended 9:58 PM MT, Dec 3)

All times in this record are Mountain Time (MT), on Dec 3, 2026, unless a date stands beside them.

Addendum 015 is for the Swamp alone: `kit/addenda/015-one-skin-the-rig-in-code-no-action-played.md`, 65 lines and 1,413 words. Its stamp is 8:58 PM MT. It is commit `95499ab` on `72186dc`, committed at 8:59:01 PM MT and pushed two seconds later (MEASURED for this record in the manager's clone). The commit changed two files, 66 lines in: the addendum and one line in `kit/addenda/README.md` (188 words). No kit file is rewritten, no key of the config changes, and the layout is not touched.

Why. A fault of the manager's own. Two lines of the kit he wrote said different things, and the kit went out with both.

- `kit/06-ASSETS.md`, line 141, has the models written with skeletons and actions inside, for the creatures and for anything that swings, rolls or breaks.
- `kit/03-METHOD.md`, line 216, has each creature as a body in parts on pivots, with a rig written in code and no fixed loop.
- They differ on the body and on the motion. The creatures' builder named the difference, and the lead sent it on in point 4 of its mail of 8:13 PM MT.
- The manager read the two lines in point 10 of his mail of 8:32 PM MT and said there that the reading would go into the next addendum.
- That mail was narrower than the file. It had no rule for a thing that bends and is no creature, one way for small life where the file has several, and no bound on what shows. In one place the two differ: the mail ruled the skin for every creature, and the file bounds it to the three the lead's ruling names. There the file is the word, and rule 1 says so.

What happened, in order:

- 8:19 PM MT: the manager asked a facts reader for seven kinds of fact (STATED by his log). Its report is of 8:29 PM MT.
- 8:42 PM MT: the manager's text, 68 lines and 1,359 words (STATED by his log).
- 8:48 PM MT, the first reading, by the facts reader: eight faults, all taken (STATED by the manager's log). One was that the text had the lead, not its builder, naming the difference.
- 8:55 PM MT, its second reading, of the changed lines: four faults, all taken with the reader's words. READ for this record in the landed file: each of the four has its words there.
- 8:58 PM MT: `land_015.sh` wrote the file and the README line with the clock read in that step. MEASURED for this record: the landed file differs from the manager's last text in line 3 alone, the date and the clock.
- 8:59 PM MT: committed, pushed, and the manager's mail to the lead sent. READ in the lead's log on `main`: it read 015 whole at 9:02 PM MT.

C284. Addendum 015, rules 1, 2, 4 and 5 (how a body is made). The manager's call (Dec 3, 2026), on a fault of his own.

- Rule 1 names the fault as the manager's: the kit went out with both lines. It says that the file is wider than the mail of 8:32 PM MT and is the word where they differ.
- Rule 2: the spider, the alligator and the hands are each built as one skin over a skeleton. That is the lead's ruling of 9:12 AM MT, and it stands for the three it names. On the body of these three, line 141 is the word.
- Line 216's body in parts on pivots was the body of the planning test, and line 228 of that file leaves the real body UNKNOWN.
- Rule 4: a thing that swings, rolls, falls or breaks and does not bend may be stiff pieces on pivots, moved by code. The cut vine curtain is built so and stands. The pieces of the escape, the round door, the spiked logs and the boat follow when they are built.
- A thing that bends and is no creature is the builder's to make, in one of three ways: a skin over a skeleton, stiff pieces, or a plain shape that a rule in its drawing bends. Small life is the builder's too, in one of those ways or as a point or a mark where the kit has it so.
- One bound holds for everything under rule 4. No seam, gap or stiff bend that comes from the way a thing is made shows from the nearest place the walker comes to it. Nothing reads a clock, and the same tick draws the same frame.
- Rule 5: a skin does not make a hard body soft. Each segment of the spider's leg follows its own bone and keeps its shape, and the skin bends only at a joint, in a short band at most. How short is the builder's, judged by the still.

C285. Addendum 015, rules 3 and 6 (what moves a thing; nothing built is undone). The manager's call (Dec 3, 2026).

- Rule 3: line 216 stands whole on the motion. A rig written in code, driven by the ground and the target, moves the thing, stepped on the fixed clock.
- No action of a file is played. Rule 11 of addendum 009 had that for the hands and the alligator. Rule 3 has it for the spider, the small life and everything else that moves.
- So line 141's words on actions inside are replaced for all of them, and two more words of that file, in lines 120 and 152, name nothing that is made. The file carries what the code moves.
- What is ruled out is playing, a motion on a clock of its own. Whether a file's actions are read by the tick later was left open by the lead's ruling. It stays shut until a case is shown, which the lead brings in one `FOR THE MANAGER:` line while it builds on.
- Rule 6: the alligator, the two hands and the cut curtain stand as built.
- MEASURED by the facts reader at `a0d432d` of `main` and at `5b8aa37` of the branch of batch 15: no model file of the build holds an animation. READ by it on five of the build's six bake branches: every script that writes a model exports with none. Neither was done again for this record.
- READ by it at `df9f92b`: the spider's bake script makes one skin over a skeleton, and two bones share the skin only at the knee and the ankle. So rule 5 asks nothing new of that script.

C286. Addendum 015: the tools and the checks.

- 015 has no template, no maker and no measuring program. The text is the manager's, kept with two earlier states.
- `land_015.sh` stops unless the clone is clean, the file is not there yet, and the text has one blank for the date and one for the clock. MEASURED for this record: it holds no commit and no push. Those two were the manager's own steps.
- The checks before the push were the two readings of the facts reader, against the kit's lines, the build's code and its bake branches.
- No test of the build was run with 015: it changes no file the build runs.

Not done by 015, and left owed by it:

- Read with 015 and not rewritten: `kit/06-ASSETS.md`, lines 120, 141 and 152; `kit/03-METHOD.md`, lines 216, 228, 234 to 236, 247 and 255. Line 141 still has the words on actions inside.
- The spider is not built as a model. STATED by the facts reader's first reading: on `main` it is grey boxes.
- The builder's, to log when each is built: which way the spider, each kind of small life and each thing that moves is made.
- The open case of rule 3 stays shut until the lead shows one.


## Owed to the next record

This list replaces the one that closed the record of the Swamp's addendum 009 and of the stop. Struck from that list, as done:

- The Swamp's addendum 012 with its three matters and its state: on `main` as `31e5c49` since 6:31 PM MT, Dec 3 (C273 to C275).
- The line on the lead's reading of `tiers.rough.what` and the two places that 012 makes untrue: both are given in the record of 012 above, each with its line.
- The two red tests that came with the Swamp's addendum 009: green at `e962cc4` (MEASURED by the mender, C275), and the line to Partner went at 6:33 PM MT, Dec 3.
- The papers of the Swamp's 009, of the stop and of its mends, and the two commits that brought them: `c7e11ca` on `42ad271` at the Desert and `a27d725` on `2f9d507` at the Swamp, both at 4:29 PM MT, Dec 3. MEASURED for this record: 17 files each, twelve of them under `addendum-009/` and two under `addendum-stop/`.

Still owed, in the words of the last list where they are still true:

- The addendum that carries the settled way of prompting, once Brandon has ruled. It takes the place of the line on his answer to the sound test. With it come what that line held: how prompts are written, a cap on the reading before a paid call, which rule 6 of 007 leaves open, and the hold on M19. The Swamp's test list is no longer owed: it was bought between 2:25 PM MT and 2:31 PM MT, Dec 3.
- The page for Brandon that plays each sound at a click, beside its prompt. It went to him at 3:41 PM MT, Dec 3 (STATED in the manager's mail to Partner of that minute). Owed now: his answer on it, and the Swamp's page if he asks for one. STATED by the manager's record of 3:50 PM MT: one question was asked of him with it, which take wins in each pair of numbers 66 to 73. STATED by the manager's log of 8:17 PM MT, Dec 3: those pairs are still unjudged.
- Brandon's yes or no to Partner's proposal. A paid test that the proposal asks for needs his go by name, and that go is Partner's to get (STATED by the manager's record).
- Partner's reading of the two stop addenda and of the two files that mend them. Partner had not read any of the four at its push. What Partner faults in them, if anything, needs a further addendum.
- Four cue points of the Swamp's left to settle, the manager's to rule. B02, whose sound nothing in the world sets off; P02 and P03, for which no loose stone is built; M10, one rope or both; M14, whose words name a chain that nothing shows. They are listed in a paper kept on the manager's machine.
- The Swamp's three loops whose ends differ in loudness: A04, M02 and M06. No remake was bought, and the key for the join's crossfade is not in the config. The manager ruled by mail at 3:09 PM MT, Dec 3 that both wait until the way of prompting is settled.
- From the Swamp's addendum 009, left to the layout's next pass: where the two alligators of the escape stand beside picture 14; the five working names of materials; the third place of the build's mail of 9:02 AM MT, Dec 3. Neither the eighth pass nor the ninth took these up. Also the alligator's line of the way in against `LOOK`: 012 gives the stretch that shows near the deck, and line 132 of `kit/07-QUALITY-BAR.md` still carries the old figures. Rule 3 of 012 has the left stretch of that line read with its new figure. Still owed there: the line's other figures held against the layout as it stands, and a rule for any that is off.
- The next addendum for both projects, on the headset: the key `walk.move.headset` made to say what is so; the kit's lines on the emulator; the loose clause of the Swamp's 008, rule 16. With them the Desert's five choices, approved by mail at 9:36 AM MT, Dec 3; the Desert's emulator steps, owed before its Phase 4; the Desert's Stack lines.
- A kit addendum on the form of a sound review.
- What a build does once Brandon has approved a final. Owed since addendum 004, in none of the addenda since.
- The sentences on Partner not yet having read the file, out of date in 006, 007 and the Swamp's 008, to be put right when each file is next touched. The Swamp's addenda 009 and 012 to 015 have no such sentence. The stop addenda and the two files that mend them have one each, true at the commit.
- Partner's remark on the second choice of figures: in the Swamp's 008, by mail only for the Desert. It needs a line in a Desert addendum.
- One line for Brandon on the cue lists. The manager's reply to him of about 1:25 PM MT, Dec 3 said that the lists grew (STATED by the manager's record). That two sounds on each list are not bought, and that the words of U04 and M19 changed, is not shown as told: still owed.
- The kit check taught to leave the builders' own files alone; it is no longer run as a gate. One change to it goes in with the commit that carries this list. At 8:39 PM MT, Dec 3 the manager set the four sha256 values it expects to the files as both `main`s had them then. For the Swamp: its layout after 014 (`af5bbd9`) and its cue file as 007 wrote it (`a6633b6`). For the Desert: its layout as its lead's landing `fa1d941` left it and its cue file as 007 wrote it (`50a7411`).
- One count that the record of 007 and 008 could not settle, and neither later record took up: whether 31 or 32 step lines stood before the source check.

Newly owed:

- The sound, parked. In the manager's words, not Brandon's: at 8:07 PM MT, Dec 3 he asked for a test of one wording, by one paid call on his own word. At 8:17 PM MT he judged the earlier take the better. At 8:21 PM MT he parked the audio until he comes back to it and asked that both builds work through the night. The stop on sound buying stands for both builds.
- That one call, STATED by the manager's log: at 8:10:38 PM MT, Dec 3, on `eleven_text_to_sound_v3`, 13 credits. MEASURED for this record: the Desert's ledger has the row since commit `0c9a19f` of 8:59 PM MT, Dec 3, and stands at 2,085 of 3,000.
- The Swamp's next addendum, 016, which carries the roof tree's fork. STATED by the manager's log: the lead's mail of 9:14 PM MT, Dec 3 had the fork built at 2.4 m where `LOOK` would need about 3.1 m. By 9:21 PM MT a reader had read the split's place off the two pictures by eye (ESTIMATED) and reckoned its height by script through the layout's cameras. The manager ruled by mail at 9:24 PM MT: `LOOK` goes first, with the first split at y 6.85 to 7.0. A second mail at 9:34 PM MT put the labels right: the rows are ESTIMATED, the heights reckoned from them.
- The fault there is the manager's, by his own log: his ruling of 5:04 PM MT, Dec 3 gave a height over the roof line and did not say which line. That ruling stands in a mail and in no addendum.
- With 016, the other items of the manager's list for the Swamp's next addendum, a paper kept on his machine. Among them: the world's own determinism run at the gates.
- The layout's tenth pass: water over the two dry corners of the crossing's bed (C277); the box of the roots over the floor as built (C281); what reads as the swamp's own at the edges of the walker's floor, after the builder's proposal (C277).
- The build's, to be seen done: the giving way and the six tests of 013; the drop off the broken end (C276); the place of the camera of `causeway.head` (C282); the mark `ended` on `main`.
- Batch 15. STATED by the lead's mails of 8:50 PM MT and 9:14 PM MT, Dec 3: the fifth line of its deciding run is red, since two frames of the whole take differ between fresh runs. The cause is the order of shapes when model files load, and the mend stands on a branch at `3ef2c45`. MEASURED for this record: batch 15 is not on `main` at `ba13470`.
- The papers of 012 to 015 go in with the commit that carries this list, under `addendum-012/` to `addendum-015/`. Which go and which stay is a proposal beside this record. Owed to the next record: the two commits, one in each repo.
- The pass reader's programs for 013 (C279): kept beside the papers of 013 since 9:43 PM MT, Dec 3, and not in the repos. Owed: that helper names the ones that made the landed figures, and the manager rules which go in.
- `tests/hands/reading.test.mjs` was run neither for 012 nor for 014: UNKNOWN in both.
- The kit lines that 012 to 015 read with a rule and do not rewrite. Each section above names them.
- Both repos' `main` moved after the pushes told here: the Swamp stood at `ba13470` and the Desert at `25d07d4` when this list was closed (MEASURED for this record in the manager's clones, as fetched at 9:52 PM MT, Dec 3).
