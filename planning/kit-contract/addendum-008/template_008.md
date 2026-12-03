# Addendum 008 · The layout's sixth pass

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, {CLOCK} MT, after the build started. The manager's chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (`manager.chat`).

This file is read whole when it arrives and with the whole readings of a phase. Part A of addendum 007 stays what is read after a compaction. Part A changes six entries of `world/layout.json` and one figure of the config. Part B rules in words and changes no data. Nothing in this file allows a paid call.

## Part A · Six entries of `world/layout.json`

Rule 1. What changed, and how it was measured.

- `world/layout.json` and its copy, `planning/Swamp Temple Expedition - World Layout.json`, changed in the commit that brought this file: the six entries of rules 2 to 7, the `note` beside each, and one more line in `rulings.changed`, for this pass. `differences` stays 9. No other entry changed: no camera, no door, no room inside the temple.
- In `config/showcase.json` the same commit changed `world.layout.sha256`; the `settled` point that begins "Ruled with the World Layout", whose text has the new sha and a clause for this pass before the fifth's, and whose `from` names this pass; `world.stillOpenNote`; and `walk.measured.wayInM` (rule 2).
- Every clearance below is MEASURED by the manager on Dec 3, 2026, on the layout as it now stands, seen from above: the gap between the side of the moving thing and the outline of the solid. The walker is 0.4 m across (`walk.bodyWidthM`). An alligator is 0.9 m across and 3.8 m long, the size of its entry. The boat is the box of its entry, carried along its line without turning.
- The aim was a gap of 0.3 m. Where less is left, the rule says so, and why.

Rule 2. The step onto the boardwalk. Area 1, "The landing"; `path`, the third point (index 2, counted from 0), whose note began "Onto the boardwalk". New value: `p` is [3.28, -0.7, 60.4]. It was [3.0, -0.7, 60.4]. Its `note` reads "Onto the boardwalk at the left of the platform, between the leaning dock post and the centre far post."

- Before, the walker's body cut "Dock post, leaning, left": by 0.16 m on the leg to this point and by 0.10 m on the leg after it.
- Now the leg to the point clears that post by 0.11 m. The leg after it clears "Dock post, centre far" by 0.11 m, the leaning post by 0.13 m and "Giant trunk beside the dock (left of the boardwalk)" by 0.23 m, where that was 0.06 m. The 0.10 m at the near mooring post is as it was: there the walker stops, pulls the machete and lifts the lantern.
- 0.11 m is less than the aim. More is not to be had without moving a post, and no post moves: each stands where picture 01 has it.
- `units.landing.build.noStop` in `config/showcase.json` names the leaning post because the path ran into it, as the note beside it says. The builder empties that list and mends its note in the build's next commit to `main`. With the list emptied the build's own tests pass (rule 8).
- The way in is 0.009 m shorter: 138.842 m, where it was 138.850 m. To one decimal that reads 138.8 where it read 138.9, so `walk.measured.wayInM` is 138.8 now. No other key of `walk.measured` changed, and no time: `wayInSeconds` 273, `escapeM` 72.6, `escapeSeconds` 95, `wholeSeconds` 368, `sideRoomM` 8.2, `wadedM` 36.2, `boatLegM` 36.2. The whole walk on foot stays 211.5 m.
- Kit lines that say 138.9 m are read as 138.8 m and are not rewritten: `kit/01-BRIEF.md`, line 76; `kit/02-SUBJECT.md`, lines 22, 86 and 480; the line of Dec 2, 2026, 1:33 AM MT in `kit/PROGRESS.md`.

Rule 3. The alligator's line on the way in. Area 1, "The landing"; the solid "Alligator (wake)"; `line`. New value: [[-4.0, -1.2, 55.0], [-9.0, -1.2, 48.0], [-7.0, -1.2, 42.8], [4.0, -1.2, 35.2], [4.4, -1.2, 28.5]]. It had six corners and has five; the first two are as they were. Its length is 34.26 m.

- It clears "Snapped posts at the break" by 0.31 m, "Trunk, crossing right 1" by 0.67 m, "Near trunk right of the break" by 0.85 m, and every other trunk and post by more than 1 m.
- The way: from where it lies at the first sight, away from the landing and round the left of the boardwalk; then across the axis at z 37.96, which is 2.04 m past the end of the deck (z 40.0); then down the right of the crossing to where it lies at the end. The pass is the stretch from the second corner to the fourth: 18.94 m, which is 8.6 s at 2.2 m/s, the build's own speed for it. From the second corner the animal is at the axis after 14.08 m, 6.4 s. When the pass starts against the walker's 8 s stop at the broken end is the builder's, as it was: the pass was 8.4 s before.
- At the end it lies 3.83 m to the right of the walker's wading path and of his stop at [0.6, -2.2, 28.0].
- From the two cameras of the look sample, MEASURED with each camera's frame and the deck's last run as a plain slab: the frame of the camera of `S02` takes the line in from x -1.96 to its end, the crossing of the axis with it, and the deck hides none of that. The frame of the camera of `LOOK` takes it in from x -3.03 to its end, and the deck hides it between x -0.97 and x 0.53, where it crosses beyond the deck's end. The first three corners lie outside both frames. What trunks hide was not measured.
- `kit/02-SUBJECT.md`, line 504, is read with this. From the camera of `S02` the line is no longer hidden under the planks, and it crosses the axis 2.04 m past the end of the deck, not half a metre. `alligator.test` stays the view that line makes it, and looks at the water where the line crosses. In line 503 the sentence "From neither camera is the alligator's line whole." still holds, for both. The rest of both lines stands, and the tick is still the builder's to pick.

Rule 4. One trunk, moved out of the boat's way. Area 2, "The boardwalk"; the solid "Trunk, boardwalk right"; `centre`. New value: [8.8, 6.9, 47.5]. It was [4.6, 6.9, 47.5]: it stands 4.2 m further right, and nothing else of it changed. It is CHOSEN and not pictured, and the boat's line out ran through it.

- It stands behind both cameras of the look sample. Neither still sees it or its shadow: the sun of the arrival throws the shadow back toward the landing.
- It was and is inside the frame of picture 01, about 20 m off: 1.4 degrees right of that camera's axis before, 12.8 degrees now. No camera's fit rests on it.
- Its shadow moved. MEASURED with `sun.on_arrival`, straight rays, the trunk above its buttress at 0.4 of its width and the decks as plain boxes: it lay along "Boardwalk, bend 1", over about a third of that deck. Now it is off the bend and lies across "Landing platform of the dock", over about a third of it. Whether that helps or hurts the landing beside picture 01 is UNKNOWN until the landing has its light. If it hurts, the lead says so by mail and the manager moves the trunk in a later pass. The build does not move it.

Rule 5. The boat's line out. Area 9, "The escape"; the solid "Flat boat, waiting"; `line`. New value: [[0, -1.2, 24.4], [0.5, -1.2, 31.0], [2.3, -1.2, 38.0], [2.3, -1.2, 41.0], [7.4, -1.2, 53.0], [8.3, -1.2, 56.8]]. The first three corners are as they were. The last three were [4.6, -1.2, 44.0], [6.8, -1.2, 51.0] and [8.3, -1.2, 58.0]. Its length is 33.79 m.

- The boat's box, 1.2 m by 4.5 m, clears every trunk, post and deck on its way by 0.40 m or more: "Near trunk right of the break" by 0.40 m, "Trunk, right of the boardwalk" and "Fallen branch across the planks" by 0.47 m, "Trunk, right near" by 0.55 m, and the trunk of rule 4 by 0.71 m. At rest its bow lies 0.05 m from "Flight step 6": against the flight, as its note has it.
- The escape's path points 14 to 17 are not changed, and `walk.measured.boatLegM` stays 36.2, measured on them. Each of the four lies inside the boat's box where the boat is nearest to it; the last lies 1.2 m past the line's end, toward the landing, inside the box, which reaches 2.25 m past it. The points mark the leg. Where the walker stands in the boat as it goes is the builder's.

Rule 6. The two alligators of the escape. Area 9, "The escape"; the solid "Alligators scattering from the wave"; four keys. New values: `line` is [[-4.0, -1.2, 32.4], [-9.2, -1.2, 38.5]]; `line_2` is [[4.17, -1.2, 32.29], [4.09, -1.2, 33.59], [8.67, -1.2, 39.2]]; `centre` is [-4.0, -1.35, 32.4]; `turn_y_deg` is -40.4. They were [[-6, -1.2, 33], [-14, -1.2, 37]], [[5.0, -1.2, 34.0], [13.0, -1.2, 38.0]], [-6.0, -1.35, 33.0] and 70.

- The two keys are not swapped. `line` is still the animal near left, whose box this entry is, and `line_2` the one on the right. The box stands at the start of `line`, turned along it.
- `line` is 8.02 m and clears "Old post, left 3" by 0.49 m and everything else by more. `line_2` is 8.54 m and leaves through the gap between "Near trunk right of the break" and "Trunk, crossing right far", 0.47 m clear of each. Both end 0.8 m inside the water of the crossing (x -10 to 10, z 21.75 to 40).
- New, the manager's call: the big one is `line_2`'s. It starts where the way in left it lying, at the end of the line of rule 3, turned end for end: its nose where its tail lay, to within 0.005 m. The other animal is `line`'s. Before, the entry's note left open which of the two was the big one.
- The build's rig gives the big one the first of the two lines (`scatterLines` in `src/creatures/alligator/rig.ts`). The builder of the creatures brings it in line with this rule before the escape unit is built. No test fails meanwhile (rule 8). How the big one turns, and how the second comes up out of the water, are the builder's, in Phase 4.

Rule 7. The stone disc. Area 2a, "The crossing"; the solid "Stone disc in the shallows by the steps"; `centre`. New value: [1.3, -1.53, 23.0]. It was [1.3, -1.94, 23.0], which put it inside the eighth and ninth steps of the flight. It is lifted 0.41 m.

- As a level solid it lies 0.01 m over the top of "Flight step 8" (y -1.6) and overhangs the two steps below. Its top is at y -1.47, under 0.27 m of water.
- From the walker's stop at [1.2, -2.2, 23.9] its middle is 0.91 m off, seen from above, and its top is 0.73 m above his feet.
- The solid is its place. Dressed, it may lie tilted on the steps.

Rule 8. What the manager ran. MEASURED on Dec 3, 2026, in the hour before this file was written, on a copy of `main` at commit {BASE} with this pass applied: the build's world check passed, 44 of 44. The build's own tests passed with the pass applied, and again with the `noStop` list emptied as rule 2 asks: {TESTS}, both times. The skipped ones are tests the build skips where something they need is absent, as on that copy. The lead counted 1,144 passed and 2 skipped at that commit on its own machine (its mail of 5:31 AM MT).

## Part B · What the build found, ruled in words

No rule of this Part changes a number of the layout. Each answers a finding of the build (the lead's mails of Dec 3, 2026, 3:20, 3:52, 4:37, 5:08 and 5:31 AM MT).

Rule 9. The way down off the broken end. The layout gets no new solid. What the walker climbs down is the deck's next span: its far end has dropped, and it hangs from the break into the water, steep, its planks the rungs. That is CHOSEN by the manager. From the cameras of `S02` and `LOOK` the deck's last run hides it.

- The build's stand-in stays as the walk's shape: `units.crossing.build.stairs.climb`, 1.5 m down in 8 rises over 0.65 m, 0.8 m across.
- Dressed in Phase 4, the span is no wider than the deck (1.4 m), it hangs on the axis, and its foot lies no further than 0.6 m past the break (z 39.4). The alligator's body then passes 0.33 m clear of its nearest corner. Of the stand-in, 0.8 m across, it passes 0.50 m clear.

Rule 10. Where the spider lands. No point moves: its rest is [0, 4.5, -27.0], and it lands straight under it, 1.4 m ahead of the walker's stop at the cut webs ([0, 0, -25.6]). So that it does not land on a walker who stands there:

- It drops when both hold: the webs are cut into, and the walker stands 2.5 m or more from the place it lands on, seen from above. The 2.5 m governs. On the axis that is z -24.5 or nearer the entrance.
- Until then it is up in the webs, in plain sight, and the webs strain: cue C10 goes off where the build sets it off now, when the table comes to the state of the cut webs, and cue C11 goes with the landing. The performer backs away at once, so for him C10 still comes just before the drop, as its row has it.
- There is no time-out, and that is meant. A walker who stays at the webs waits under a spider that does not drop, and the way on is shut. When he steps back, it drops. Whether the strain sounds again while he stays is the builder's.
- The 2.5 m is the fight's own distance in the layout (the walker at z -16.0, the spider at z -18.5). The builder takes it from where the build already holds that distance, and logs the reading.
- After a set-back (`kit/02-SUBJECT.md`, line 292) both hold: it drops again not under 1 s after the walker's return, and not before he stands 2.5 m off.
- The 2.5 m is tested when the drop starts. A walker who comes back under it while it falls is the builder's to settle, and logged. The rule asks no wall for it.
- The way on stays shut until the fight is over and the spider has fallen (the table's state `roots.fallen`; `kit/02-SUBJECT.md`, line 230), as the path has it: "Through the cut webs" comes after the fight. If the build's table opens the webs with the cut, the builder holds them shut for the body until then, and logs it.
- The performer goes back up the hall as the path has it, so in the film the spider lands in full view, 2.5 m off or more.
- In the layout, two notes of area 6 are read with this rule and are not rewritten: the fourth path point's ("Cut into the webs (4 s). The spider drops.") and the one of "The spider" under `obstacles`.
- In the build's own files the builder brings the drop in line where the build states it: in `src/walk/WALK.md`, the line that begins "Webs and the spider's drop" and the line that begins "The spider, as the walker comes to `roots.cutWebs`", with what those lines are made from; the head of `src/creatures/spider/system.ts`; and the note of `walk.build.spiderDropAfterReturnSeconds`, if it says otherwise.

Rule 11. The round door and the gap. Both stand.

- "Round stone door" is 2.6 m across in an opening 3.0 m wide, as picture 05 shows it: a round stone in a square frame, dark at the corners. Shut means centred in the opening. The 0.2 m left on each side lets no walker through.
- The gap's point, [-1.2, 0, 0], lies on the line of the corridor's left wall. That is ruled already: it marks the gap and is not a rail, and the walker steps to the side between the end of the walls and the door (`kit/02-SUBJECT.md`, line 310).

Rule 12. The dead logs in the escape. They are passed beside, not on the axis: the lane is 0.72 m wide (MEASURED by the build), which is 0.32 m more than the body. The performer and the scripted walkers take the side of the gap (x below 0). The path's leg on the axis from point 9 to point 10 of the escape measures the way and is not where the feet go, as on the way in (`kit/03-METHOD.md`, line 291). No length changes.

Rule 13. The boat's top. The box of "Flat boat, waiting" is the hull, and its top (y -0.9) is the rim. The floor inside is at y -1.1, as path point 14 has it. The walker steps over the bow from the flight. How the walk takes that step is the builder's, as at the landing, where the bow is one step (`units.landing.build.stairs`).

Rule 14. The wave is not mended here. Its one place in the layout lies past the waiting boat, and the layout gives it none between the forecourt and the boarding: the build found that, and it is so. A seventh pass sets it, before the escape unit is built in Phase 4. Until then the build's own reading stands (behind the walker from its release, at the boat at the boarding), and nobody moves the wave's entry.

Rule 15. The first motion clip, and the stone.

- `kit/08-BUILD-ORDER.md`, line 100, holds for Phase 2: the first clip is the landing, with the machete and the lantern, on stand-ins. The lead read it so, and preview 03 stands.
- `kit/03-METHOD.md`, line 293, and `performer.motionTest` are read so: the stone that is picked up from the deck and thrown into the water is Phase 3's clip, inside the look sample (`kit/08-BUILD-ORDER.md`, line 134). It is also the water test's thrown stone.
- `world/inventory.json` has loose stones and the layout gives them no place. None lies on the dock, and the layout gets none here. For Phase 3's clip the builder lays one loose stone on the deck of the boardwalk, beside the performer's way, where his body does not pass over it and behind both cameras of the look sample (z greater than 46.0). Its place goes under "Decisions made by the Builder".

Rule 16. Three calls that are not the layout's: one made by mail and kept here, two new.

- Made by mail (the manager's, Dec 3, 2026, 3:24 AM MT): the audio map tool's Python environment is allowed as it is. `kit/06-ASSETS.md`, Third-party files, lets a tool run at build time if it never ships, and packages under LGPL, PSF and MIT-CMU licences stand under the same line. The environment stays out of git and out of the site. The list of its packages, each with its version and licence, stands where the tool is recorded.
- New for this build. Figures, the second choice of rule 11 of addendum 007, the Human Base Meshes bundle: before any mesh out of that bundle is used, the lead asks the manager by mail, and the manager asks Partner. Nothing out of it goes into a figure until the answer is back. The first choice needs no asking.
- New, answering the lead's mail of 5:31 AM MT: the SDK need not be in the page. The lead's ruling of 5:14 AM MT stands as `kit/PROGRESS.md` has it: the page's one renderer enters the headset's session through three's `renderer.xr`, on the three.js build the SDK ships, and `@iwsdk/core` stays installed for that build and for the emulator. `kit/05-ARCHITECTURE.md`, Stack, is read so: where its first point (the SDK gives the headset session) meets its point on what is ruled out (a second renderer, a wall clock on the way to a pixel or a decision), the second holds. MEASURED by the manager's reading of `@iwsdk/core` 1.1.0 (`dist/init/world-initializer.js`): its world makes a renderer of its own, sets that renderer's loop, and takes its time from `performance.now()`. Whether a session opens and holds on a real headset is UNKNOWN until one is tried.
- Seen and not ruled here: the lead's own rulings on `flooded.under` (its mail of 5:08 AM MT) and on the preset `gate` (its mail of 5:31 AM MT) stand, and the layout does not change for either. The length of the performer's whole take is the build's to measure and to report.

Rule 17. This file lifts no hold. M19 stays held until the addendum that brings Brandon's answer to the sound test (rule 14 of addendum 007). The lead's reading of Part C of addendum 007 is the manager's too, and it is done: the build's words on M19 stand on `main` since commit 7c1a4a8 (MEASURED by the manager in `audio/records/M19.md` and in `heldCues`).

Rule 18. The papers. `planning/Swamp Temple Expedition - World Layout.md` got one line for this pass and is not re-made, and the drawn map is not re-drawn. Where either differs from `world/layout.json`, the layout holds.

## Why it exists

The build blocked out all eleven areas in the night of Dec 2 to Dec 3, 2026, and measured the layout by code as it went. It found that the walker's path ran into a dock post, that nothing led down off the broken end, that the alligator's three lines ran through five trunks and a snapped post and two of them ended outside the crossing's water, that the stone disc lay inside a step, and that the spider landed 0.55 m from the walker's eyes. It moved nothing, and where the walk needed it, it worked round with a named stand-in. The manager measured each again on the layout, found it as the build said, and found two more: the boat's line out ran through a trunk, and neither alligator of the escape started where the way in left the big one lying.

Part A re-lays what could be re-laid without moving anything a picture shows. Part B rules in words where a number was not what was wrong. The wave waits for a seventh pass, because its place between the forecourt and the boarding has to be set together with the escape's timing, and that was not to be done well in this pass.

It comes before the look sample's stills, as the manager's mail of Dec 3, 2026, 3:24 AM MT, said it would.

## What is whose

- Brandon's: nothing here is his wording.
- The manager's: every rule and every new value. Each is the manager's call (Dec 3, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and it stands until he says otherwise. A place that was CHOSEN is still CHOSEN.
- The build's: the findings, every measure that a rule names as the build's, and the lead's own rulings that rule 16 lets stand.
- Partner's: no wording here. The second point of rule 16 passes on a note of Partner's in the manager's words. This file was committed before Partner had read it.
- If Brandon says otherwise, in this chat, the manager's or Partner's, his word replaces any of it.

## What it changes

- `world/layout.json` and its copy in `planning/`: the six entries of Part A, their notes, and one line in `rulings.changed`.
- `config/showcase.json`: `world.layout.sha256`; in `settled`, the text and the `from` of the point that carries that sha; `world.stillOpenNote`; `walk.measured.wayInM`, 138.8 where it was 138.9. No other key.
- `planning/Swamp Temple Expedition - World Layout.md`: one line added for this pass. The list at the end of `kit/addenda/README.md` now names this file.
- No kit file is rewritten. Where one of the lines below says otherwise, this addendum holds (`kit/00-README.md`, Which file wins). The lines are given by their numbers as the repo stood at commit {BASE}.
- `kit/01-BRIEF.md`, line 76, and `kit/02-SUBJECT.md`, lines 22, 86 and 480: 138.9 m is read as 138.8 m (rule 2).
- `kit/02-SUBJECT.md`, lines 503 and 504: read with rule 3.
- `kit/02-SUBJECT.md`, lines 101 and 292, and two notes of area 6 of the layout (the fourth path point's, and the one of "The spider" under `obstacles`): read with rule 10.
- `kit/03-METHOD.md`, line 293, and `performer.motionTest`: read with rule 15. `kit/08-BUILD-ORDER.md`, lines 100 and 134, stand as they are written.
- `kit/05-ARCHITECTURE.md`, Stack, lines 9 and 15: read with the third point of rule 16.
- In the build's own files, by the builder: the `noStop` list and its note (rule 2), `scatterLines` (rule 6), and the spider's drop where the build states it (rule 10).

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most.
- In the build's next commit to `main`: the `noStop` list emptied and its note mended (rule 2).
- Before the escape unit is built: the big one on `line_2` (rule 6).
- Under "Decisions made by the Builder", each when its step comes: the reading of the 2.5 m and, if the webs are held shut, that (rule 10); the stone's place (rule 15).
- Before the spider's unit is built in Phase 4: the drop of rule 10, and the build's own lines on it.
- The stand-in of rule 9 and the build's reading of rule 14 stay as they are. None of this is a stop, and nothing here is asked back.
