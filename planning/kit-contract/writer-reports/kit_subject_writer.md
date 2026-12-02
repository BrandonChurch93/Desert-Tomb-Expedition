# kit_subject_writer: reports of round four and later
I own `kit/02-SUBJECT.md` in both clones (Swamp-Temple-Expedition and Desert-Tomb-Expedition, under `planning/kit-draft/`).

## Report sent 2:24 AM MT, Dec 2, 2026

Not reproduced word for word: I no longer hold the words of this progress note, only a summary of it. Its gist, which is not its wording: nothing was in the output files yet; the template was done and the project blocks were being written; both files were expected by about 2:55 AM MT; nothing was blocking.

## Report sent 2:33 AM MT, Dec 2, 2026

Fourth-round report, kit subject writer (written 2:33 AM MT, Dec 2, 2026; fourth list and the C64 to C74 addition in one pass).

FILES CHANGED (both generated again from the template and facts, never by hand)
- Swamp-Temple-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 531 lines before, 564 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 529 lines before, 583 after.
- No other file touched. Nothing committed. No config key added or asked for.

CHECKS RUN ON BOTH (all MEASURED, all clean)
- The words that must be gone: none left, with one kept on purpose (see Disagreements, 3).
- No bare S ids, no fill slots, no nested lists, no time without MT, no kit-draft path, headings the same in both files and as section 18.
- Every Brandon quote (22 Swamp, 20 Desert) is word for word in KIT-DESIGN section 4.
- Every number I wrote this round was read from `world/layout.json`, `config/showcase.json` or `sound/cues.json` first: all Desert set-back points, the key room figures, right pillar 7 at z -94.85, the tomb doorway 1.2 by 3.2 m, the treasury 6 by 5 by 2.6 m, the camera `13b` 6.0 m inside the mouth; all Swamp `walk.measured` figures and the seven set-back points.

EACH C ENTRY
- C41, C42, C43, C44, C45, C47, C48, C50: not in my files (searched for the words each replaces).
- C46: applied, both. Pending lists as the entry gives; "and the layout entry" wording in.
- C49: applied where it touches my file. Desert: "the treasury" for the unit, "3.1 m over the floor". The other lines of C49 are not in my files.
- C51: applied, both (`beside` "none", `lookTargets`; Desert hands still with torch and pry bar, the sun-disc note).
- C52, C53, C54, C55: applied, Swamp.
- C56: applied, Desert (row 4a).
- C57: applied, Desert. The holders' rule sits under "What the walker can do"; one line under Settled differences; a builder's point added.
- C58: applied, Desert (tools table, the paragraph, the can-do table).
- C59: applied, Desert (How danger works, key room rows, the route line, SP16 row, the one exception stated beside its rule in two places).
- C60: applied, Desert (Creatures, How danger works, the gallery row and route line).
- C61: applied, Desert (Light rows 3, 4, 4a, 5, 9; the four manager's differences; Point 10).
- C62: applied, Desert (table of 11 rows, the short form word for word, SP12 row, the collapse row, the cues line).
- C63: applied, Desert (returns, "Pick up the key." and "Pick up the mask.", the Pick-up messages row, the three Settled notes, SP13, SP15, SP16 `from`, the last view, the scarabs).
- C64, C65, C66, C68, C75: not in my files.
- C67: applied, Swamp, with the config's lists (see Disagreements, 1).
- C69: applied, Swamp: one line under How danger works.
- C70: applied, Desert.
- C71: applied, Desert: `night` is told as outside and inside; Light rows 4 and 9 say so.
- C72: my file says a unit with no picture at its camera is shown with its look targets beside it. It does not carry the label "look targets: what this was made from"; that is `kit/08-BUILD-ORDER.md`'s.
- C73: applied. The 7.5 m cites `views`, `scorpion.test`, `camera`; the 0.28 m cites the layout.
- C74: nothing to change; the Desert file agrees with the confirmed call on the last view.

DISAGREEMENTS WITH A SOURCE
1. Your 2:17 AM message gave one look target per walker's still (`S07`; `S08`; `S13`). C67 as amended at 2:19 AM MT and the Swamp config give `roots.walker`: `S07`, `S08`; `spider.walker`: `S08`, `T-E`; `escape.walker`: `S13`, `S14`. I wrote the config's lists.
2. C69 itself: the Swamp layout's `water.caught` sentence is narrower than C53. Written as ruled; the layout is not edited.
3. Desert, "the side room": one use is left, the area name "The side room (treasury)" in the areas table. It is the World Inventory's cell and `world/layout.json` names area 4a the same. It is an area name, not a unit. Say if you want it changed with a note.
4. Desert, units: C63 asks only that `units.hands.what` match my row, and it does. I also set the treasury row to the config's words. The other rows (for example `escape`) are close to the config's `what` but not word for word. Not changed.
5. Desert, SP15: my row's wording differs in order from the config's point, same meaning. Not changed.
6. Sound: cue U05 in the Desert `sound/cues.json` is described as "The blade bridge." only; C62 also uses it for the span breaking away in the escape. The config's `danger.causes` agrees with C62, so I wrote U05.

MY OWN CALLS (marked as mine)
- Set-back points for the way-in rows are printed in the tables beside their words (Desert darts [0, 0, 0] and bridge [0, -3.5, -55.0]; Swamp crossing [0, -0.7, 40.6]), read from the layouts.
- Where a ruling settled what an inventory cell left open, the old "not settled" words were taken out of the cell and the ruling put in, with a note under the table naming each such cell (Desert: scarabs, Light 4a, 5, 9; Swamp: bats, things under water, area 5 swing, area 2a).
- Desert builder's points are numbered Point 16 (holders) and Point 17 (scarabs); Swamp Point 23 (bats) and Point 24 (things under water).
- The escape set-back rule is written as several bullets, not one.
- Desert can-do table: "both door slabs lift and lock open", to match C59.
- Swamp: the whole walk on foot, 211.5 m, has no config key; stated as a sum.
- The manager's rulings of this round sit under the existing sub-heading "The planner's calls (Dec 1, 2026)" in How danger works; each such line names its own source and date. Say if you want a separate sub-heading.

STILL OPEN FROM EARLIER ROUNDS
- One Swamp inventory cell (alligator row) says "this draft"; it is the inventory's.
- Swamp Mechanisms cell "Which way it rolls: not settled" stays; Point 4 answers it.
- `kitgen/parts/desert/02-tables.md` is stale; the Desert tables are built from `world/inventory.json`.

COULD NOT DO
- Nothing. The estimate I gave was 2:55 AM MT; both files were written at 2:33 AM MT.

Fourth-round fixes delivered to the manager.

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

## Report sent 3:27 AM MT, Dec 2, 2026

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

## Report sent 4:11 AM MT, Dec 2, 2026

## Files changed

Both are made by my generator, not by hand. Nothing is committed.

- Swamp-Temple-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 582 lines before, 585 after.
- Desert-Tomb-Expedition/planning/kit-draft/kit/02-SUBJECT.md: 590 lines before, 591 after.
- Nothing else edited: no config, layout, inventory, cue or contract file, and no other writer's file.

## Each C entry of my part

- C99, Swamp, How danger works, the list on the logs: applied. Two new bullets after the path points (a touch; the log seen from above). The piers bullet, the CALCULATED bullet and the bullet on what counts as passable reworded as the list gives them. The builder's bullet gains its two sentences. One new bullet on when the check is run, before "A log never waits for the walker". The list is flat: thirteen bullets, none nested. The lead line and the other bullets are as they were.
- C99, both, The app, the walker's body: applied ("an upright shape, round, seen from above, and walk.bodyWidthM across, under the walker's head").
- C100, Swamp, How danger works, the round door: applied. The two sentences after it (the path point; a builder who widens the body) stay.
- C101, both, How danger works, the three bullets on the escape: applied (Swamp "the heart" and "the water"; Desert "the burial chamber" and "the sand"; Desert keeps the bridge and the four blades).
- C101, Swamp, the paragraph under the table: applied (the point rules where a point and a doorway are not on one line).
- C101, Desert, the new bullet on a fall into the shaft, after the bullet on the bridge room: applied.
- C102, both, "The way forward stays shut": applied. Desert has the brush sentence.
- C102, both, "A thing that cannot be reached comes back": applied.
- C102, Desert, "A thing that comes back to a hand": applied. The Swamp's bullet stands as it was.
- C105, both, the two bullets on the test views at no picture's camera: applied, with "At a review stop its still is shown beside its look targets." once in each. The general line on sizes stands. In the Swamp the line on the walker's stills keeps "with no picture beside it".
- C106, Desert, the table, the key room of the escape: applied.
- C103, C104: not in my files.

## Words

- Words that must be gone: 0 hits in both files (the Swamp list, the list for both, the Desert list). "no picture beside it" is left only in the general line on sizes (both) and in the Swamp line on the walker's stills.
- Words that must be there: Swamp has "five starts in a row" and "two whole swings"; both have "round, seen from above", "that room's point going out" and "the room of his set-back point".
- The words of earlier rounds are still gone. No entry number, no working-paper name, no new slot, no time without MT. Headings the same in both files. Every quote of Brandon is word for word in section 4 of KIT-DESIGN.md.

## An entry against a source

- No number in an entry disagrees with a source. Checked in the Swamp's world/layout.json: the corridor's walls end at z -1.0 with their faces at x -1.25 and 1.25; the round door is 0.3 thick with its inner face at z -0.3; the piers stand at z -7.7 to -7.2, 0.15 proud; the logs are 0.45 thick and 1.6 long. Checked in world/inventory.json: "spikes 0.15 to 0.25 long, about 15 a log". 0.45 and two times 0.15 give 0.75. Checked in the Desert config: the cause "a fall from the bridge" has its point on the near ledge.
- One thing to read with care, not changed: "steps in before he reaches them, while he is still beside the third log: by z -7.0". By the layout the third log's far face is at z -6.625 (z -6.775 with spikes of 0.15), so at z -7.0 the walker is just past it. The sentence holds if it is read as: the step starts beside the third log and is done by z -7.0. I wrote the words as given.
- When I read it (4:11 AM MT) the Desert config's danger.causes still said "its far door on the gallery side" for the key room; the config writer is on it. The point itself, [0, -3.5, -70.0], matches.

## Calls I made myself (mine)

- Desert, "A thing that comes back to a hand (here, the mask and the torch)": the first word after the colon is lower case ("if that hand is full"), as the bullet had it.
- "At a review stop its still is shown beside its look targets." stands right after the sentence that names the look targets, in all four bullets.
- Swamp, the new sentence under the table stands right after the manager's line on the hall of roots, before the short form of the escape's cause.
- The general rule ("set back to the start of that one obstacle") is told once more at the top of How danger works and in two table cells. I did not add the escape clause there: the list puts it in the bullet "His set-back point is", in the same section. Tell me if you want it at the top line as well.

## Other writers' files

- None found beyond the list. I did not open other writers' files.

## Could not do

- Nothing.
