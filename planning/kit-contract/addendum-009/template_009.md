# Addendum 009 · The layout's seventh pass

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, {CLOCK} MT, after the build started. The manager's chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (`manager.chat`).

This file is read whole when it arrives and with the whole readings of a phase. Part A of addendum 007 stays what is read after a compaction. Part A changes these entries of `world/layout.json`: the wave, the note on the sinking, the webs across the far end, three path points of the flooded room, and the landing's bounds, water, bed, boat and alligator. It also updates the layout's sha in `config/showcase.json`. Part B rules in words on the escape's timing, the spider's rest, the build's findings through 9:40 AM MT, Dec 3, 2026, the one flat boat (the build's finding of 2:16 PM MT, Dec 3, 2026), and the escape's other solids on the way in. Part B changes no data. Nothing in this file lifts a hold or allows a paid call.

## Part A · The entries of `world/layout.json` that change

Rule 1. What changed, and how it was measured.

- `world/layout.json` and its copy, `planning/Swamp Temple Expedition - World Layout.json`, changed in the commit that brought this file: the entries of rules 2 to 6, their notes, and one more line in `rulings.changed`, for this pass. `differences` stays 9. No camera, door, or room wall moved.
- In `config/showcase.json` the same commit changed `world.layout.sha256`, which is now `{LAYOUT_SHA}`; the `settled` point that begins "Ruled with the World Layout", whose text has the new sha and a clause for this pass before the sixth's, and whose `from` names this pass; and `world.stillOpenNote`. No key of `walk.measured` changed: `wayInM` stays 138.8, `escapeM` stays 72.6, `wayInSeconds` 273, `escapeSeconds` 95, `wholeSeconds` 368, `sideRoomM` 8.2, `wadedM` 36.2, `boatLegM` 36.2.
- Every clearance and position below is MEASURED by the manager, by script, on Dec 3, 2026, on the layout as it now stands and seen from above. The walker is a circle 0.4 m across (`walk.bodyWidthM`), and the boat and the alligator are at the sizes of their entries.

Rule 2. The wave, on the picture's order. Area 9, "The escape"; the solid "The wave".

- New values: `centre` is [0.0, -0.575, -0.75] (it was [0.0, -0.575, 27.75]) and `travel` is [0, 0, 66.0] (it was [0, 0, 30]). Its `note` is re-written to carry this rule.
- Rule in words: no wave is in the scene before the boat leaves the flight. From then its place is `centre` plus `travel` times the boat's share of its 33.79 m line.
- The boat metres govern. MEASURED by the manager, by script, along the boat's line: the wave front starts at z 0.0 (the round door). It crosses the causeway (z 4 to 20) during boat metres 2.0 to 10.2. It stands at z 20.5 at boat metre 10.5, which is picture 14's moment, 12.0 m off the boat's temple-side end. It meets the boat's temple-side end at metre 22.51 and leaves the far end of the boat at metre 26.86. It reaches z 66.0 at the line's end. Over the forecourt paving and the causeway deck (y 0) it runs as a sheet.
- The seconds are at the build's present `units.escape.build.boatSpeedMps` of 1.3 m/s. That speed is STATED by the build as its starting number (addendum 005, rule 23), and it is free to tune. At 1.3 m/s picture 14's moment comes at 8.1 s, the front meets the boat at 17.3 s, and the line ends at 26.0 s. The wave then runs at 2.54 m/s. If the speed is tuned, the metres hold and the seconds move.
- The 6 s look back (area 9, `path`, index 16, `stop_s` 6) starts at boat metre 13.85. At 1.3 m/s it ends at metre 21.65 (16.7 s), before the front meets the boat. It fits its stretch of 8.66 m only while the speed stays under 1.44 m/s (MEASURED by the manager, by script). `walk.measuredNote` stands as written: the boat leg stays out of the walk's measured time.
- This aligns with `kit/08-BUILD-ORDER.md` line 159 ("the wave, seen from the boat"), `kit/03-METHOD.md` line 256 ("only the crown of the tree above water (settled point SP12), then the wave"), and `kit/02-SUBJECT.md` line 132.

Rule 3. The sinking note. Area 9, "The escape"; `water.temple_goes_down.note`.

- The clause "the top of the front is 5.7 m under" is mended to "the top of the front (y 5.5) is 3.3 m under" (at 10.0 m down against water at y -1.2).
- The lead's ruling on the sinking stands: 4.2 m down when the walker is level with picture 14's camera, and 10.0 m down when the last look back's 6 s stop ends. The boat keeps moving during that 6 s stop (boat metres 13.85 to 21.65 at 1.3 m/s).

Rule 4. Webs across the far end. Area 6, "The hall of roots"; the solid "Webs across the far end".

- New value: `size` is [5.0, 5.0, 0.3] (it was [4.0, 5.0, 0.3]). It now spans the full 5.0 m width of the hall between the walls. Its `note` is updated.
- The three points below are carried in from the manager's mail to the lead of 6:24 AM MT, Dec 3, 2026, in its own words.
- The stand-in: "Until the layout says so, the build holds the way shut with a named stand-in solid from wall to wall, at the webs' own place and height." With this pass the layout says so.
- The cut: "nothing else of it moves, and the cut stays on the axis."
- The dressing: "Dressed in Phase 4, the thick sheet in the middle stays 3 to 4 m wide, as the inventory has it, and thinner sheets and anchor strands run from its edges to both walls, behind the hanging roots. They stop the body like the rest."

Rule 5. Three path points in the flooded room. Area 7 ("The flooded room") and Area 9 ("The escape"). A path point is written here as area:index, counted from 0.

- Area 7, `path`, index 7 (counted from 0, "Pull the left ring on the back wall"): `p` is [-0.9, -2.2, -38.1] (it was [-1.0, -2.2, -38.3]). The way in is 138.7900 m (was 138.8415 m) and still reads 138.8 m to one decimal.
- Area 9, `path`, index 3 ("Flooded room, chest-deep and climbing"): `p` is [0.0, -2.2, -38.2] (it was [0, -2.2, -38.95]). The set-back `start_point` [0, -2.2, -38.95] is unchanged.
- Area 9, `path`, index 4 ("Along the ledge"): `p` is [1.1, -2.2, -37.9] (it was [1.4, -2.2, -38.3]). The escape on foot is 72.5839 m (was 72.6363 m) and still reads 72.6 m to one decimal.
- The way in after the move, MEASURED: the leg from 7:7 to the far door (7:8) clears "Carved head on the back wall, left (ring)" by about +0.10 m. Before the move it cut 0.07 m into that head, and that head was the reason for the move. The same leg clears "Ring, back wall left head" at rest by about +0.10 m.
- Path points 7:5 and 7:6 are not moved. They are the stops where the walker pulls a ring ("Pull the ring that is half in the water", "Pull the right ring on the back wall"). Seen from above, the 0.4 m body overlaps the ring pulled there, by 0.13 m at 7:5 and by 0.11 m at 7:6 (MEASURED), as it has since the first layout.
- Ruled: a ring the walker pulls is a held thing (`moves: true` in the layout). It does not stop the body. Walls, carved heads and the pool's kerb do.
- At 7:7 the left ring, pulled out by its `travel` of 0.2 m, reaches 0.02 m into the body's circle (MEASURED). The ruling above covers it.
- Why 9:3 and 9:4 moved (MEASURED): before this pass the walker's body, 0.4 m wide, on the leg from 9:3 to 9:4 cut 0.21 m into "Carved head on the back wall, right (ring)". The leg's own line cut 0.007 m into it.
- Stop 7:6, which is not moved, stands +0.05 m from that head (MEASURED), the least clearance of a wall or carved head on the legs through the three moved points.
- The escape, MEASURED on legs 9:2 to 9:5: every wall and carved head clears the walker's 0.4 m body by at least +0.25 m. The least is "Carved head on the right wall, near (no ring)". The rings at rest stand +0.14 m ("Ring, right wall far head (half in the water)") and +0.20 m ("Ring, back wall right head") from the body.
- The new escape legs pass "Deep pool, far part, with its kerb" with 0.12 m between it and the body (MEASURED). It was 0.25 m.
- No path point was added, so indices 14 and 15 and `boat_from_index` 15 are unchanged.

Rule 6. The landing's arrival. Area 1, "The landing".

- `bounds.max` is [24, 16, 90] (was [24, 16, 72]).
- "Swamp water, landing": `centre` [3.0, -1.21, 67.0], `size` [42, 0.02, 46] (was centre [3.0, -1.21, 58.0], size [42, 0.02, 28]).
- "Bed under the landing": `centre` [3.0, -2.3, 67.0], `size` [42, 0.2, 46] (was centre [3.0, -2.3, 58.0], size [42, 0.2, 28]).
- "Flat boat": new field `line_in` is [[3.1, -1.2, 75.2], [3.1, -1.2, 67.2]], an 8.0 m glide along -z slowing to nudge the dock (not more than about 10 to 12 s; dressing extends past z 90 to the fog's end). Its `note` is updated.
- The boat's clearance along `line_in`, MEASURED by the manager, by script, with the boat as its box (1.2 by 4.5 m): the least is +0.47 m from "Near mooring post (machete stuck in its top, iron hook with the lantern)" and +0.55 m from "Landing platform of the dock". Both are least at the rest. The rest did not move in this pass, so both figures at the rest are as they were before it.
- "Alligator (wake)": new field `line_before` is [[8.5, -1.2, 82.3], [-6.0, -1.2, 84.0]], a 14.6 m crossing behind the boat as it glides in, clear of every solid by more than 3 m (MEASURED). Its `note` is updated.
- The animal of the arrival crosses behind the boat on `line_before` and goes under at that line's end. Between there and its rest [-4.0, -1.35, 55.0], a distance of 29.1 m (MEASURED), it is under water and not drawn.
- It is afloat at its rest by the time the walker stands on the landing platform and first faces the boardwalk (area 1, `path`, index 1, "Step off onto the platform"). There the walker sees it again, ahead and left, as picture 01 shows. How it comes up is the builder's, logged.
- The rest is 12.2 m from the bow of the boat at its own rest (MEASURED). The entry's `note` read 15 m and now reads 12.2 m.

Rule 7. What the build's own checks say with this pass.

- MEASURED by the manager on a scratch copy of the repo at commit {BASE7}, with this pass applied, on a machine of 4 CPUs: `npm run world` passed (44 of 44), the site built, and the tests ran.
- The tests were the {TEST_FILES} test files the run takes in: all the build's but `tests/hands/reading.test.mjs`. Of these files, {TESTS_REST} The test under `planning/` belongs to a spike, not to the build.
- Two tests are red with this pass. Neither says that a place in the layout is wrong. Both are the Builder's to bring in line in its next batch; the lead was told of both by mail at 1:14 PM MT, Dec 3, 2026, before this pass landed.
- The first red is in `tests/creatures/alligator.test.ts`, at {ALLIGATOR_LINE}: the proof that reads the alligator's lines by their place. Rule 6 gives the alligator a fourth line, `line_before`. The rig reads its lines by name, and its three are unchanged; only that proof now finds four lines where it expects three.
- The second red is in `src/perform/whole.test.ts`, "keeps the hands clear of the world": at tick {HAND_TICK} the other hand is {HAND_AFTER} m from `Deep pool, main part, with its kerb`, and the bound is 0.01 m (`performer.build.clearWorldM`). Traced with and without this pass: 13 ticks after `flooded.under1` goes to `flooded.catch1`, that hand rises past the box's top near edge (y -1.2, z -32.95). Without this pass it clears the edge by {HAND_BEFORE} m. The feet are the same in both.
- With this pass the take runs {SHIFT} ticks later there. Of these, {WEBS_DIFF} come from `roots.webs` to `roots.cutWebs`, which takes {WEBS_AFTER} ticks (it took {WEBS_BEFORE}) now that the webs are 5.0 m wide (rule 4). The rest come from the walk back and the fight.
- The hands drift by time (`performer.build.idleHandM`, 0.011 m, in `config/showcase.json`), so the room the hand had was smaller than its drift, and any change of time before the flooded room can turn this test red. The mend is in the hand's way up at the kerb, not in the layout.
- The line and the tick named in this rule are as at commit {BASE7}. They move with the take.
- `tests/hands/reading.test.mjs` was not run to its end by the manager: at commit `8e007bd` it ran into its bound of 30 minutes on that machine. The Builder's own deciding run covers it.

## Part B · Rules in words (no data changed)

Rule 8. What carries the boat, the escape's cues, the hull's lift, and picture 14's camera.

- What carries the boat is the water, not the wave. The water ran in toward the temple and brought the boat to the flight; as the temple goes down it turns and runs out, carrying the boat from boarding at the builder's speed with no walker input (`kit/01-BRIEF.md` line 145; `kit/02-SUBJECT.md` line 368). The wave follows and catches it up.
- The builder mends, to match, the words in the build's files that say the wave carries the boat. They are in `units.escape.build.boatSpeedMpsNote` of `config/showcase.json` ("the wave carries the flat boat off"). They are in `src/scenes/escape/system.ts`, line {SYSTEM_LINE} ("the flat boat that the wave carries off"). They are in `src/walk/areas/09-escape.ts`, line {ESCAPE_TS_LINE}, the row set off by boarding ("the boat is carried off"). Both line numbers are as at commit {BASE7}.
- As in rule 2, the boat metres govern, and the seconds are at the build's present speed of 1.3 m/s.
- Three lengths are written for the boat, each along its own line (MEASURED by the manager, by script). The boat metres of this file run along the boat's own `line` (area 9, the solid "Flat boat, waiting"), 33.79 m since the sixth pass. `walk.measured.boatLegM`, 36.2, runs along the escape's path points 14 to 17 (36.22 m), which mark the leg (`kit/02-SUBJECT.md` line 86; addendum 008, rule 5). The 34.8 m of `units.escape.build.boatSpeedMpsNote` is that `line` as it stood when the note was written, at commit `5f24357`, before the sixth pass (34.77 m).
- Escape cues: E12 at the squeeze and E13 at the run into the forecourt stand as built; E14 fires as the wave is born (when the boat leaves the flight); E15 fires when the wave front reaches the boat's temple-side end; E16 fires after the wave has passed, then After.
- The build's current escape table (`src/walk/areas/09-escape.ts`), `src/scenes/escape/system.ts`, and `src/scenes/escape/escape.test.ts` pin the old order. So do three rows of the escape's table in `src/walk/WALK.md`: the row of E13 and E14 (line {WALK_E13_E14}), the row of E15 (line {WALK_E15}) and the row of E16 (line {WALK_E16}), as at commit {BASE7}. They are the builder's to rewrite before the escape unit is built in Phase 4; until then the build's reading stands and no gate is held.
- Hull's lift at E15: straight up and down, with no tilt of the view in a headset. The lift height is the builder's, logged.
- S14's camera in the layout is a long lens (vfov 23.98) fitted to the temple. It cannot see its own boat, or water nearer than 6.3 m (MEASURED by the manager, by script). How the compare still is framed is the build's, logged.

Rule 9. The two alligators of the escape.

- Their lines from addendum 008 are unchanged. Both stay at their rests until the wave is in sight from the boat. Each then makes off along its line and draws a wake. Each is under before the wave front reaches the end of its line. The front is at z 38.5 and z 39.2, the ends of the two lines, at boat metres 19.7 and 20.1 (MEASURED by the manager, by script). The exact start within that window is the builder's, logged.
- Not settled here: the animals' places against picture 14. The picture has the two pairs of eyes in frame ahead of the boat, left and right, about 10 m from the camera (ESTIMATED from the picture by a reader). The rests as laid are CHOSEN and stand outside the frame of S14's camera.
- MEASURED by the manager's script in the camera's own frame, from `p_with_the_temple_down` and `look_at`: the second animal's rest stands 3.2 m ahead of the camera and 7.2 m to its left, outside the left edge of the frame. The big one's rest stands 2.4 m ahead and 0.95 m to its right, under the bottom edge of the frame. The layout's S14 entry lists both animals under `hidden` ("Alligators scattering from the wave").
- Their places against picture 14 are owed to the next pass. Until then the builder builds both on their lines as laid, and the eyes' place is not judged against picture 14.

Rule 10. The spider's rest, the cut-webs cue, and minor path notes.

- The spider's rest stays where the layout has it. At the cut webs it hangs 64 degrees above a level gaze, and 49 degrees at 2.5 m, STATED by the build (its mail of 6:47 AM MT, Dec 3, 2026). MEASURED by the manager, by script, with the eye at 1.65 m (`eye_height_m`): 63.8 and 48.7 degrees. The lead's reading stands: the performer looks up at the strain.
- Addendum 008, rule 10, on the walker at the cut webs: until the drop the spider is up in the webs, in plain sight. The webs' strain is cue C10, which goes off once, "when the table comes to the state of the cut webs". It drops when the webs are cut into and the walker stands 2.5 m or more from the place it lands on. Whether the strain sounds again while he stays is the builder's. Read by the manager, the strain is what tells a walker at the cut webs to step back; addendum 008, rule 10, does not say so in words. `kit/02-SUBJECT.md` line 230 ("Step back, then hit it") is the fight's line, after the drop, and is not that cue. Addendum 008, rule 10, stands as written. The reading rules nothing.
- "Fallen branch across the planks" (area 2, "The boardwalk") and "Sunken plank on the path" (area 2a, "The crossing") lie on the path by design. No mail of the build raised them: they come from the manager's own reading of the layout.
- The shadow of "Trunk, boardwalk right" (area 2), which the sixth pass moved, is a note. The manager raised it himself, in addendum 008, rule 4, and in his mail of 5:44 AM MT, Dec 3, 2026. No mail of the build says that it hurts picture 01.
- Escape path point 17 ([8.3, -1.1, 58.0]) against the boat line's end (z 56.8) stays covered by addendum 008 rule 5.

Rule 11. Build findings through 9:40 AM MT, Dec 3, 2026. Every time in this rule is of Dec 3, 2026.

- Ring 1 and the deep pool (reported 8:04 AM MT): ring 1 belongs on the sunken head in the deep pool by design. The deep pool's blocker stops the walker's feet, not a reaching hand; the pulling hand entering that space to pull ring 1 is by design.
- Alligator solid vs sheet back height and width (reported 9:02 AM MT and 9:40 AM MT): the lead's ruling stands. The body follows the sheet (`T-F`: 0.6 m high, and 0.337 m past its solid sideways, both STATED by the build) and may pass the 0.4 m solid; the rig shows only eye bumps, nostrils and scute tips.
- Round door's 0.5 m gap behind the Left wall's corner (reported 9:02 AM MT): stays as laid. The performer sliding along the door through the closing gap is acceptable for the squeeze.
- Hands and alligator rig (ruled 9:40 AM MT): the lead's ruling stands. One skin over a skeleton, bones driven by engine code. For the hands and the alligator the words of `kit/06-ASSETS.md` line 141 on actions are replaced by this ruling: the file carries the skin and the skeleton, and no action in a file is played.
- Left-behind line near a solid (ruled 9:40 AM MT): the lead's ruling stands. A left-behind line nearer a solid than the reading distance keeps its size and a least distance.
- Lantern handle (ruled 9:40 AM MT): the lead's ruling stands. The lantern follows `T-B` (top ring and belt hook) rather than `kit/02-SUBJECT.md`'s wire handle.
- Dressed meshes passing rough layout solids (reported 9:40 AM MT): the boardwalk's left bole (0.95 m past its solid) and right bole (0.42 m), both STATED by the build, to match `LOOK`, and the head's trunk exceeding `rootsOutM`, are allowed as dressed geometry so long as the walker's path stays clear.
- Material names (asked 8:39 AM MT and 9:40 AM MT): `canopy-leaf`, `leafy-door-vines`, `walker-skin`, `tool-grip-wood`, `lantern-tin` (the lantern's tin) and `lantern-glass` (the lantern's glass) are accepted for the build's vocabulary. For the last two the build asked and proposed no name in its mails; these are the names its own `config/look.json` already works under. `alligator-hide` stands until checked against the sheet.
- Not ruled here: the five working names of the build's mail of 10:50 AM MT (`vine-leaf`, `cut-vine-wood`, `tool-brass`, `tool-copper`, `lantern-flame`), and the third place of its mail of 9:02 AM MT (the near trunks at `LOOK`'s camera). They stand as the build's working names and as its report until ruled.
- `kit/08-BUILD-ORDER.md` line 101 (asked 7:32 AM MT): the lead's ruling stands. The blockout preview is drawn from the performer's whole take. This replaces the words of `kit/08-BUILD-ORDER.md` line 101 ("from the inputs of step 3").

Rule 12. One flat boat, and the escape's other solids on the way in. Area 1, "The landing", the solid "Flat boat"; area 9, "The escape", its four solids.

- The finding, STATED by the build (the lead's mail of 2:16 PM MT, Dec 3, 2026): its part `escape.flat-boat-waiting` stands in both judged boardwalk stills (13,160 and 10,765 px), where `LOOK` and S02 show open water.
- Ruled, as in the manager's mail to the lead of 2:20 PM MT, Dec 3, 2026: there is one flat boat. The layout says so itself. The note of "Flat boat, waiting" begins: "The same boat as at the landing." The note of "Flat boat" ends: "At the end it waits at the foot of the causeway flight (area 9), about 43 m from here in a straight line. RULED: the flood lifts it off its mooring and the water running in toward the temple carries it there."
- On the way in the boat lies at the landing, and "Flat boat, waiting" is not in the scene. The judged views of the way in show open water at the foot of the flight, as `LOOK` and S02 do.
- While the walker is inside the temple, at a moment when neither place can be seen, the boat leaves the landing and stands where "Flat boat, waiting" has it. From then the landing has no boat.
- Where a play starts past that moment (a set-back, a preset, a test of the escape from its start), the boat stands at the foot of the flight and the landing has none.
- The moment, and whether it is one thing moved or two things switched, are the builder's. The builder writes the trigger into `kit/PROGRESS.md`, under "Decisions made by the Builder". No number of the layout changes.
- The other solids of area 9 are read the same way: each is a state of the escape, and none stands in the scene on the way in as a thing of its own. For "The wave", rule 2 says so.
- "Falling blocks in the hall": on the way in nothing hangs or lies where its box is. MEASURED by the manager, by script: the box is at y 3.0 to 3.5, and the way in's path in the hall runs under its edge at z -22.0 to -21.5. The blocks appear when the collapse starts. Where they come from in the ceiling as built is the builder's.
- "Alligators scattering from the wave": the way in has one alligator, the big one. `kit/02-SUBJECT.md`, as at commit {BASE7}, says so at line 118 ("one on the way in (areas 1, 2 and 2a)") and at line 132 ("There is one on the way in, the big one."). At the escape the big one starts "where the way in left it lying (the end of the line of area 1)", in the words of the layout's note.
- The second animal is not in the scene on the way in. Where it comes from at the escape, out of sight, is the builder's. MEASURED by the manager, by script, seen from above: its box at rest, turned along its line as the layout has it, stands 2.19 m from the way in's wading path.
- MEASURED by the manager, by script, seen from above: the way in's leg from the crossing's last path point (area 2a, index 3) to the foot of the flight (area 3, index 0) runs through the box of "Flat boat, waiting", up to 0.24 m inside it. The 0.24 m is the leg's own line; the walker's body, 0.4 m wide, reaches 0.44 m inside.
- MEASURED the same way: at the end of its line (z 56.8) the boat's box stands 7.13 m from the box of the landing's "Flat boat" at rest, and no point of the escape's path or of the boat's line comes nearer to that box than 8.33 m.

Rule 13. No hold lifted.

- M19 stays held, and nothing in this addendum allows a paid call.

## Why it exists

Addendum 008 rule 14 promised a seventh pass to settle the wave together with the escape's timing. Since then the build also reported the webs' width in the 5 m hall, the missing landing arrival line, the spider's rest angle, the sinking depths, ring 1's reach into the deep pool, the alligator's back height, the round door's gap, six material names, and the blockout preview source. The flooded room's three path clearances were not reported by the build: the manager's own check found them. This pass settles all of them before Phase 4. Rule 12 answers the build's finding of 2:16 PM MT, Dec 3, 2026, on the flat boat, and reads the other solids of area 9 the same way.

## What is whose

- Brandon's: nothing here is his wording.
- The manager's: every rule and every new value. Each is the manager's call (Dec 3, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and stands until he says otherwise. A place that was CHOSEN is still CHOSEN.
- The build's: the findings, every measure named as the build's, and the lead's rulings that Part B lets stand.
- If Brandon says otherwise, in this chat or the manager's, his word replaces any of it.

## What it changes

- `world/layout.json` and its copy in `planning/`: the entries of Part A, their notes, and one line in `rulings.changed`.
- `config/showcase.json`: `world.layout.sha256`; in `settled`, the text and `from` of the point carrying that sha; `world.stillOpenNote`. No other key.
- `planning/Swamp Temple Expedition - World Layout.md`: one line added for this pass. The list at the end of `kit/addenda/README.md` now names this file.
- No kit file is rewritten. Where one of the lines named in Part B differs, this addendum holds (`kit/00-README.md`, Which file wins).
- In the build's own files, by the builder before the escape unit is built in Phase 4: `units.escape.build.boatSpeedMpsNote`, the escape table (`src/walk/areas/09-escape.ts`), `src/scenes/escape/system.ts`, and `src/scenes/escape/escape.test.ts` (rule 8).
- In the build's own scenes, by the builder (rule 12): "Flat boat, waiting" is not in the scene on the way in, and the landing has no boat once the boat stands at the flight. The falling blocks and the second alligator are not in the scene on the way in either. No number of the layout changes for any of it.
- In `src/walk/WALK.md`, the same way: the rows of E13 and E14, of E15 and of E16 in the escape's table (lines {WALK_E13_E14}, {WALK_E15} and {WALK_E16} as at commit {BASE7}). The rows of E12 and M08 stand.

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most.
- Under "Decisions made by the Builder", when each step comes: the wave's start and scatter timing (rules 8 and 9), the hull lift height and S14 compare framing (rule 8), and how the arrival's alligator comes up at its rest (rule 6).
- Before the escape unit is built in Phase 4: rewrite the escape table, system, and tests to the wave order of rules 2 and 8, and mend `units.escape.build.boatSpeedMpsNote`.
- In that mend of `units.escape.build.boatSpeedMpsNote`: the note still says that "the line of 34.8 m takes about 27 s". The boat's line in the layout is 33.79 m, which takes 26.0 s at 1.3 m/s (MEASURED by the manager, by script; rule 8). The builder may add there that the speed is free to tune (rules 2 and 8).
- With the batch that mends them: the two red tests of rule 7, one line each.
- For rule 12, in `kit/PROGRESS.md`, under "Decisions made by the Builder": the builder writes the trigger of the boat's move. The builder logs there which judged stills of the way in show the boat at the foot of the flight; such a still no longer shows the scene as ruled. Where the falling blocks come from in the ceiling, and where the second alligator comes from, are the builder's, logged when each step comes.
- With this landing, the builder sets right its own two lines in `kit/PROGRESS.md` that this landing overtakes. One is the point that both adjustments go onto `main` first and that 009 is pushed after. The other is the line that says the seventh pass is not pushed.
- None of this is a stop, and nothing here is asked back.
