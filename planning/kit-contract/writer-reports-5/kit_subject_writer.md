# kit_subject_writer: reports of round five

I own kit/02-SUBJECT.md in both projects (Swamp Temple Expedition and Desert Tomb Expedition).

## Report sent 3:19 AM MT, Dec 2, 2026

kit_subject_writer: fifth-round report (sent 3:19 AM MT, Dec 2, 2026). The kits are still DRAFT, ON HOLD.

FILES CHANGED (both made by my generator, not by hand)
- Swamp-Temple-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 564 lines before, 582 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 583 lines before, 590 after.
- Nothing else edited. No config, layout, cue or contract edit. No commit, push, deploy, account, paid call or picture.

EACH C ENTRY OF MY PART
- C80, both, The app, Moving and hands: applied. One bullet after "Walking" on the walker's body, citing walk.bodyWidthM. The bullet "The walker's body is not drawn" stays and now says the shape is never drawn in the world.
- C80, Swamp, How danger works, the round door: applied (gap at least 0.1 m wider than walk.bodyWidthM, middle x -1.25, the path point [-1.2, 0, 0] is not a rail, body and gap widened together and logged).
- C81, Swamp: applied in the three places. The full text is in How danger works; The route (area 5) and the Mechanisms row say "along a wall and not on the axis" and cite How danger works. The layout's sentence is quoted as the layout's. The one figure I print is marked CALCULATED by the manager, not run in a build. "0.1 s" and "half a second" are in words with no key.
- C82 and C90, both, The pick-up messages: applied. The places are the words of messages.unreachable; the rule; the escape; where each thing comes back, with the idol (Desert: the mask) to the hand and why; a full hand; cited as messages.items and messages.neededLater. Swamp keeps "The crossing is not such a place".
- C82, both, "The tools come back with the walker": applied.
- C83, both, How danger works: applied, three lines after the line that stays, each dated the manager's call (Dec 2, 2026). Desert names the bridge and the four blades.
- C83, your addition of 3:15 AM MT, Swamp: applied as one line under the table of How danger works (the point [0, 0, -28.6], 0.6 m before the hall's box, the logs' point 0.4 m outside the log run's box, the room is the one the state keeps). Nothing moved.
- C84, Desert: applied, [0, -3.5, -70.0].
- C86, Swamp, The route: applied (point 14, "Into the boat (3 s)", 72.6 m, boat_from_index 15, boat leg 36.2 m from point 14).
- C87, Swamp, The world and subject: applied (84 s and 11 s; 2 s, 3 s, 6 s; on foot alone 89 s). 95 s and 368 s (6:08) stand. No "362", no "6:02", no new whole.
- C89, Desert, The pick-up messages: applied ("Pick up your brush.", comes back to the belt).
- C92: nothing changed.
- Not in my files: C76, C77, C78, C79, C85, C88, C91. I searched both files for their gone words: none found.

DISAGREEMENTS BETWEEN AN ENTRY AND A SOURCE
- None found. Checked after the config writer's edits landed: walk.bodyWidthM is 0.4 in both configs; messages.unreachable, the returnsTo of the idol, the mask, the disc and the brush, and the Desert key-room point match my text word for word. Checked in world/layout.json: Swamp area 5 box z -13.0 to -1.0 and the logs' point [0, 0, -0.6]; area 6 box z -28.0 to -13.0; area 7 door from the hall at z -28.6; area 9 obstacle point [0, 0, -28.6]; escape path point 11 [-1.2, 0, 0], point 14 "Into the boat (3 s)", boat_from_index 15; Desert key room box z -70 to -66 and its far door at z -70.0.

CALLS I MADE MYSELF (mine, not the manager's)
- The pick-up bullet "A thing that cannot be reached" is now four flat bullets, not one, so it reads.
- The log text is a lead line and ten flat bullets.
- "point 14" is said to be counted from 0, as the layout's boat_from_index counts.
- The body shape "is never drawn in the world; the colliders diagnostic view shows it", citing kit/04-LOOK.md, 9. Diagnostic views. If that view is not to show it, tell me and I cut the half sentence.
- "A thing that comes back to a hand" names the things: Swamp the idol; Desert the mask and the torch (the torch's returnsTo is the walker's other hand).
- Swamp, a fourth place: the Areas table row of area 5 also told the logs in a ruled note. I changed that note the same way (along a wall, cites How danger works) so the file does not say two things.
- The round door's new words stand at the end of its bullet, after "What catches a walker who stops in the log run is the water."

PLACES IN OTHER WRITERS' FILES, NOT IN THE LIST
- kit/04-LOOK.md, 9. Diagnostic views: if the colliders view lists what it shows, the walker's body shape belongs there (follows from my own call above).
- None other known to me. I did not open other writers' files.

FLAGS
- Swamp, Areas table, area 5, the inventory's own cell still reads "Time your walk between them, or cut their ropes". I did not change the cell. It can be read as "between swings"; the ruled note beside it says along a wall.
- Still open from earlier rounds: one Swamp inventory cell says "this draft"; the Swamp Mechanisms cell "Which way it rolls: not settled".

CHECKS RUN ON BOTH FILES, ALL CLEAN
- Words that must be gone: 0 hits. Entry numbers and working-paper names: 0. "<FILL": 0. Bare settled ids, nested lists, triple blank lines, times without MT, "planning/kit-draft": 0. Headings the same in both (18). Every quote of Brandon is word for word in section 4 of KIT-DESIGN.md (22 Swamp, 20 Desert). No new config key.

COULD NOT DO
- Nothing.

Fifth-round fixes delivered to the manager.

## Follow-up report sent 3:27 AM MT, Dec 2, 2026

kit_subject_writer: fifth-round follow-up report (sent 3:27 AM MT, Dec 2, 2026). The kits are still DRAFT, ON HOLD.

WHAT CHANGED
- Desert-Tomb-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 590 lines before, 590 after (four lines reworded, through my generator).
- The torch, The pick-up messages: "the torch to the walker's other hand, lit if it was lit" is gone. The line now reads "the torch and the mask to the walker's hand: the hand that held it, or the other if that one is full; the torch lit if it was lit". "A thing that comes back to a hand (here, the mask and the torch)" stands. The line on which hand the torch is carried in (hands) stands.
- The short form of the escape's cause: now "the rising sand in the escape (each room is one obstacle, each with its point in danger.causes)".
- The Mechanisms table, the Set-back row, the ruled note: now "one obstacle with one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus. Which room's point a caught walker is set back to is under How danger works."
- The bullet under the planner's calls: now "In the escape each room is one obstacle with one point: ...; the table gives each point." The rest of that bullet and the three lines after it stand.
- No Desert sentence of mine says any longer that a walker "is set back to the door he came into that room by". 0 hits.
- Swamp-Temple-Expedition/planning/kit-draft/kit/02-SUBJECT.md: not changed, 582 lines. It has no torch and no such sentence. Its round door sentence already has the door, not the walker, as what shuts.
- The logs' figure: nothing changed, "about 0.7 s" stands.

CHECKED AGAINST THE SOURCE
- Read after the config writer's edit landed: the torch's returnsTo in the Desert config is "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit", and danger.note has "one obstacle with one point". Both match my text. The six points of the escape in danger.causes match my table.
- The standard checks on both files are clean. No entry number, no working-paper name, no "<FILL".

COULD NOT DO
- Nothing.

DISAGREE WITH
- Nothing.

SAVED
- <manager's machine>/kitgen/reports5/kit_subject_writer.md holds the report of 3:19 AM MT and this follow-up, each under its own heading, word for word.

Fifth-round follow-up delivered to the manager.
