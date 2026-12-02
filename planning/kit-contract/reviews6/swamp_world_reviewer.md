Sixth check, narrow. World half, Swamp Temple Expedition kit draft. Written 3:40 AM MT, Dec 2, 2026. Started 3:31 AM MT. Read-only: no draft, layout or contract file changed, no commit, no push, no paid call, no picture opened.

Counts
- A, my seven findings of the fifth check: 6 FIXED, 0 PARTLY, 0 NOT FIXED, 1 RULED.
- B, the entries that reach my half (C76, C80, C81, C82, C83, C86, C87, C88, C92, C95, C98): each ruling is in every file its entry names, in the same sense. No file of the draft still says the old thing. 0 misses.
- C, what the fixes broke: 8 new findings: 0 STOPS A BUILD, 5 MISLEADS, 3 WORDING.

Paths are under planning/kit-draft/. Line numbers are as the files stand now. world/layout.json sha256 still starts c5b36392; check_kits.py prints PROBLEMS: 0.

A. My findings of the fifth check

- N1 (the logs on the axis): FIXED. kit/02-SUBJECT.md L81, L99, L276 to L287; kit/07-QUALITY-BAR.md L52; kit/08-BUILD-ORDER.md L97, L106; config danger.note. New findings on the fix itself: SW6 N1, N2, N3.
- N2 (the escape test told four ways): FIXED. kit/03-METHOD.md L226; 07 L51; 08 L148; kit/09-QA-GAUNTLET.md L36; kit/05-ARCHITECTURE.md L282. "at a slow walk" and "more slowly than the layout's speeds": 0 hits.
- N3 (no body width): FIXED. config walk.bodyWidthM 0.4, after walk.eyeHeightM; walk.note; 02 L361, L307; 05 L86, L165. See SW6 N5 and N6.
- N4 (a thing dropped in the rising water): FIXED. config messages.unreachable, messages.note, messages.neededLater (the idol), messages.neededLaterNote; 02 L311, L325 to L328; 03 L274; 07 L54; 09 L39. See SW6 N4.
- N5 (one big alligator): FIXED. AGENTS.md L34.
- N6 (the 95 s): FIXED. config walk.measuredNote; kit/01-BRIEF.md L64; 02 L22; kit/10-KICKOFF.md L124; kit/PROGRESS.md L235. MEASURED again from the layout: stops of 2 s at point 11, 3 s at point 14, 6 s at point 16; 30.0 m dry and 42.6 m in water give 84 s. "362" and "6:02": 0 hits.
- N7 (two cells keep the inventory's words): RULED, C92.

B. The entries, checked against the layout and the config

- C80. MEASURED. walk.bodyWidthM is 0.4. The round door's last gap in the layout is x -1.5 to -1.0 (L7599), so its middle is x -1.25 and the margin is exactly 0.1 m. The door is a disc 2.6 across with its centre at y 1.45, so 0.5 m is the gap at its narrowest height; at 1.0 m above the floor it is 0.58 m and at 0.5 m it is 0.91 m. An upright body from floor to head is ruled by the 0.5. Holds. The 16 openings of the layout are 0.9 m wide or more (the narrowest is the way into the cell of the side room); I did not check other gaps (cut webs, root curtains).
- C81 and C98. MEASURED. The script's figures match the layout: logs 0.45 thick and 1.6 long at z -2.4, -4.4, -6.4; swing 0.8 m each side; wall faces at x 1.25 and -1.25 (walls 0.6 thick, centred at 1.55); piers x 1.10 to 1.25, z -7.7 to -7.2; start at the sill [0, 0, -0.6]; 3 s there and back (a 2.2 m rope gives 2.98 s). I ran it again: axis 0; straight line 0.9 m from the axis 0.67 s; wall then a step in 0.78 s; with 0.10 m spikes 0.52 s and 0.62 s. These are C98's figures. Whether "about 0.7 s" and half a second can stand: see SW6 N1 to N3.
- C82. In every file named, same words. messages.unreachable is word for word in 02 L325, 07 L54, 09 L39, PROGRESS L122 and messages.note.
- C83. MEASURED. The four points of the escape in 02 L269 to L272 are the layout's: [-0.1, -1.0, -45.9], [0, -2.2, -38.95], [0, 0, -28.6], [0, 0, -13.0]. The hall's box is z -28.0 to -13.0 and the flooded room's door from the hall is at z -28.6: "0.6 m before the hall's own box" is right. The logs' point is 0.4 m outside the log run's box (z -1.0): right. See SW6 N7.
- C86. MEASURED. Point 14 counted from 0 is [0, -1.1, 22.9], "Into the boat (3 s)", 72.64 m from the idol; boat_from_index is 15; point 14 to the last point is 36.22 m. No other file tells where he boards.
- C87, C88, C92, C95 (the round door's three sentences in danger.note): in place.
- C76 as it reaches the world: one wording in 03, 05, 07, 08 and 09.

C. What the fixes broke

SW6 N1. MISLEADS. The pass line of half a second holds for bare logs only, and no file says whether the spikes are part of the log.
- Files: 02 L282, L283; 07 L52; 08 L97; config walk.note ("it is what a log ... touches"); world/inventory.json L2094.
- The inventory gives the spikes as "0.15 to 0.25 long, about 15 a log". The layout's 0.45 is the log without them. The manager's script tries 0.10 m only.
- MEASURED with the manager's script, on the straight line 0.9 m from the axis: spikes 0.15 m, 0.45 s; 0.20 m, 0.38 s; 0.25 m, 0.32 s. With the step in: 0.53, 0.47, 0.39 s. One log alone, which is the most any tuning of phase can give: 0.52, 0.46, 0.40 s. So from 0.20 m up, phase cannot reach half a second; the swing's time or width must change. At 0.25 m a log swung 0.8 m reaches x 1.275, into the wall.
- The row in 07 is run in Phase 2, when the logs are stand-ins. A builder passes it on bare cylinders at 0.67 s, then builds the spiked logs in Phase 4 and either a walker on the logged line is hit, or the spikes pass through him.
- Smallest fix: one sentence in 02, How danger works, and in danger.note: whether the spikes count as the log for a touch; that the calculated figure is for the bare log; and that the row is run again when the unit `logrun` lands. Whose: the subject writer, the config writer, the quality writer.

SW6 N2. MISLEADS. "One unbroken window of at least half a second" cannot be read off starts 0.1 s apart without a count.
- Files: 02 L283; 07 L52; 08 L97; PROGRESS L138.
- Five starts in a row span 0.4 s from first to last and prove a window of 0.4 s; six span 0.5 s. No file says which is the pass.
- MEASURED: with 0.10 m spikes (true window 0.52 s) the 30 starts give five in a row for 8 of 10 offsets of the first start and six for 2. With bare logs (0.67 s) they give six or seven. So the same build passes or fails by where the first start falls.
- Smallest fix: "at least six starts in a row get through" in the four places. Whose: the subject, quality, build-order and core writers.

SW6 N3. MISLEADS. The line the text tells is not the line the figure was calculated on, and the test calls it a fault.
- 02 L282: "against a wall the starts that get through make a window of about 0.7 s". 02 L280 and PROGRESS L138: the piers "stand 0.15 m proud of each wall. A walker along a wall steps in there."
- 07 L52, fault: "a walker on the logged line touches a wall or a pier". A body against the wall (x 1.05) touches it.
- MEASURED from the script's own output: a step in at the piers (between z -6.95 and -7.2, or -7.0 and -7.25) lets 0 starts through; the step must be done by about z -7.0, while the body is still beside the third log (which ends at z -7.2). The 0.67 s is for a straight line 0.9 m from the axis, 0.15 m off the wall, where the body's edge lies exactly on the pier's face; the script counts that as clear. At 0.88 m it is 0.64 s, at 0.85 m 0.60 s, at 0.80 m 0.52 s.
- So "about 0.7 s" stands as a figure, but not for "against a wall".
- Smallest fix: 02 L282 "on a line 0.9 m from the axis, which just clears the piers"; 02 L280 and PROGRESS L138 "steps in before them, while still beside the third log", or drop the step. Whose: the subject writer, the core writer.

SW6 N4. MISLEADS. In the escape the dropped words still ask the walker to stop for the idol.
- Files: 02 L324 ("after `messages.dropSeconds` on the ground a message floats above the dropped thing ... It stays until the thing is picked up"), L325 ("comes back ... after `messages.returnSeconds`, with no message"), L326 ("nobody is asked to stop and feel for it"); config messages.note, messages.neededLaterNote; 09 L38, L39.
- dropSeconds is 3 and returnSeconds is 8. Read one way, "Pick up the idol." floats over the water from 3 s to 8 s, in the place where a walker who stops is caught. Read the other way, "with no message" means a thing out of reach never gets its dropped words. No file says which. STATED: before this round the two rules met only over a pool, where it did no harm.
- Smallest fix: one clause in 02 L325 and messages.note: "a thing that cannot be reached gets no dropped words". Whose: the subject writer, the config writer.

SW6 N5. MISLEADS. The round door's gap passes a scripted walker and is likely to stop a person.
- Files: 02 L307; danger.note; PROGRESS L139; layout L7599 and the gate's solids.
- MEASURED from the layout: the corridor's wall face is at x -1.25 until z -1.0; the door's inner face is at z -0.3. A body 0.4 wide cannot be centred on x -1.25 inside the corridor. It must move 0.2 m sideways in about 0.3 m of walking (a round body leaves the wall's end at z -0.8 and meets the door at z -0.5), then pass with 0.05 m on each side.
- STATED, my judgement, not measured: a person in a headset does not hold a line to 0.05 m. A body stopped by the jamb or the door's edge is a walker who is not moving, and the water gains on him at the door that "never shuts him in".
- "At least 0.1 m wider" allows more, but 0.5 m and x -1.25 are the printed numbers and a careful builder builds them.
- Smallest fix: one sentence in 02 L307 and danger.note: the 0.5 m is the layout's figure for the picture; the gap a walker is given is as wide as a person needs to get through without being stopped, tested by hand in the emulator, and logged. Whose: the subject writer, the config writer.

SW6 N6. WORDING. The body has a width and no shape seen from above.
- Files: config walk.note; 02 L361; 05 L165.
- The script takes a round body. MEASURED: a square one 0.4 by 0.4 gives 0.50 s on the same line with bare logs, and 0.36 s with 0.10 m spikes.
- Smallest fix: "round, seen from above" in walk.note and 02 L361. Whose: the config writer, the subject writer.

SW6 N7. WORDING. "It is set as he passes that room's doorway going out" does not say which plane for two of the four rooms.
- Files: 02 L274, L303; danger.note; 05 L114; 07 L51; 08 L148.
- MEASURED: the hall's point is at z -28.6 and the hall's own opening is at z -28.0; 02 L274 says the point "stands in the doorway". The flooded room's point is at z -38.95, its far door at z -38.9 and its box edge at z -39.5.
- A walker who stops in the 0.6 m between z -28.6 and -28.0, standing past the hall's point, is sent down to the flooded room's point if the switch is at z -28.0.
- Smallest fix: one clause in 02 L274: "a room counts as come into when the walker passes its point". Whose: the subject writer.

SW6 N8. WORDING. "Each tool, and each thing of `messages.neededLater`, is dropped or thrown into every such place" cannot be run for the stone disc in the new place.
- Files: 07 L54; 09 L39.
- STATED from 02 L98, L147 and the `gate` unit ("the disc in it"): the disc is fitted in the round door before any water rises, so it cannot be dropped under the water of the escape or behind the round door once it has shut.
- Smallest fix: "into every such place it can be carried to". Whose: the quality writer.

The writers' own calls in my half

- The subject writer. The four flat bullets on things out of reach (02 L325 to L328): holds. The log text as a lead line and ten flat bullets (L276 to L287): holds as a list; its words are in SW6 N1 to N3. "Point 14" counted from 0: holds, MEASURED. The body's shape shown in the `colliders` view, citing kit/04-LOOK.md: holds, 04 L104 has it. "A thing that comes back to a hand (here, the idol)": holds. The Areas row of area 5 changed the same way (L65): holds. The round door's new words at the end of its bullet (L307): holds; they read in order.
- The quality writer. The fifth fault of the logs row (the logs' places, sizes, spacing, rope length or walking speed changed): holds, it is the ruling's "what stays". The fault "touches a wall or a pier" in the same row: see SW6 N3. The tool lists with the other hand free and with both hands full: holds.
- The method writer. 03 L224 ("the gap stays wider than the walker's shape"), L226 ("no falling piece touches the walker's shape"), L259 and L287 (the performer and the lists along a wall): hold; each cites 02 and prints no figure.
- The architecture writer. 05 L279 (the logs line, no figure) and the body's width among the numbers the builder may tune: hold; walk.note says the same.
- The look writer. 04 L104 (the `colliders` row shows the walker's own shape): holds.
- The build-order writer. 08 L106 (Phase 2 is not done until the log lists are green and the line and swing are logged): holds. See SW6 N1 on Phase 4.
- The core writer. PROGRESS L137 to L141: hold, but L138 carries "steps in there" (SW6 N3) and the pass line (SW6 N2).
- The config writer. In my half: the note of 3:17 AM MT that 0.4 against 0.5 leaves nothing to spare is right (SW6 N5).

The places the manager named

- The three logs: SW6 N1, N2, N3, N6. In short: the script matches the layout; "about 0.7 s" stands for a bare log on the line 0.9 m from the axis, not "against a wall"; half a second stands only if the spikes do not count or are 0.10 m or less, and it needs a count of starts.
- The walker's body and the round door's last gap: the numbers agree (0.4, 0.5, 0.1, x -1.25). SW6 N5.
- The four points of the escape and the hall's point in the doorway: right against the layout. SW6 N7.
- The boarding point: right.
- The split of the 95 s: right in the five files.

Could not check, and why

- Whether a body can get through other narrow places of the route (cut webs, root curtains, the ledge of the flooded room): not looked at; only the layout's openings were read.
- The swing was taken as a smooth one, as the script takes it. Nothing was run in a build. Every figure of mine above that is marked MEASURED is from the layout or from the manager's script run again with other inputs; I did not change the script.
- kit/12-SOUND.md, kit/01-BRIEF.md and kit/10-KICKOFF.md were read by search only, for the entries above.
- The process half (C77 to C79, C85, C90, C91, C93, C97 as a test rule) was not read.
