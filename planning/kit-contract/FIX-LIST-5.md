# Fifth fix list for the kit drafts (both projects)

From the manager, 3:12 AM MT, Dec 2. The kits are still DRAFT, ON HOLD. Nothing starts from them.

## What to read

1. `<manager's machine>/kitgen/CONTRACT-CHANGES.md`, from the heading "## Fifth round" to the end: entries C76 to C92. Read all of them, not only the ones that name your files.
2. Your own part of "Who does what" below. It lists every place I found. Line numbers are those of the files as they stood at 3:00 AM MT; find the words, not the line.
3. The four reports in `<manager's machine>/kitgen/reviews5/` if you want the reviewer's own words for a finding. Where an entry rules, the entry wins over the reviewer's fix.

## Rules

- Edit only your own files, in both clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`.
- Only the config writer edits `config/showcase.json`. The config writer is adding these now, at the same time as you write: `walk.bodyWidthM` (0.4, both), the new words of `messages.unreachable`, the new `returnsTo` of the idol and the mask, and the Desert's brush in `messages.neededLater`. Cite them by the names and words the entries give; do not wait for them.
- No file but the config changes a number or a name in `world/layout.json`, `world/inventory.json` or `sound/cues.json`. Those three are not edited at all.
- A kit file prints no entry number (no "C76") and names none of my working papers. Where a line needs a source it says "the manager's call (Dec 2, 2026)".
- Check every number and name against the source before you write it. If an entry disagrees with a source, write the source's value and report the disagreement.
- Quote Brandon only from section 4 of `KIT-DESIGN.md`, word for word, with its date and time. Never write that he approved something he did not.
- Writing rules of section 17 of `KIT-DESIGN.md`: plain words, flat lists, no emojis, no italics. Cite another file by its heading.
- The five slots stay exactly as they are. No other `<FILL` anywhere.
- Swamp: 95 s and 368 s (6:08) stand. Never print "362" or "6:02". No new whole is printed.
- No commit, no push, no deploy, no account, no paid call, no picture generation.
- When a fix in your file changes a fact another writer's file also tells, and that place is not in the list below, tell `/root` in your report. Do not edit the other file.

## Words that must be gone when you finish (search your files)

- Both: "at a slow walk"; "more slowly than the layout's speeds"; "changes the state in one way only"; `with "Model Test" as its group`; "(`hands.items`, `messages.neededLater`)".
- Swamp: "the idol on the ground in front of the walker"; "the stone disc and the idol on the ground".
- Desert: "-71.0"; "the mask on the ground in front of the walker"; "for where he is".

## Who does what

### kit_config_writer: config/showcase.json, both. Do this first; the others cite your keys.

1. C80. Add `walk.bodyWidthM`: 0.4, right after `walk.eyeHeightM`, both. In `walk.note`, after the sentence on eyeHeightM, add (Swamp): "bodyWidthM is the width of the upright shape under the walker's head, from the floor to the head: walls and solid things stop it, and it is what a log, a creature's strike or a falling piece touches when a file says a thing touches, hits or lands on the walker. The water goes by the eyes, not by this shape. It stays narrower than every gap the route asks the walker through. It is the manager's starting number (Dec 2, 2026)." Desert: the same, with "what a dart, a blade, a creature's strike or a falling piece touches" and "The sand and the spiked ceiling go by the eyes, not by this shape."
2. C80 and C81, Swamp `danger.note`. The sentence "The three logs are passed in one go: between two logs is not a place to wait." becomes: "The three logs are passed in one go, along a wall and not on the axis: between two logs is not a place to wait, and on the axis the body is beside one log or the next all the way. What counts as passable, and what the builder may tune, is in kit/02-SUBJECT.md, How danger works." The words "is down to its last gap as he reaches it" become: "is down to its last gap, about 0.5 m at x -1.5 to -1.0, as he reaches it; the gap stays at least 0.1 m wider than walk.bodyWidthM until he is through, and he goes through its middle".
3. C83, `danger.note`, both. After the sentence "After a set-back the room's water starts again from its level." (Desert: "After a set-back the room's sand starts again from where it stood when he came into the room.") add: "A set-back in the escape puts that room back as it stood when the walker came into it on the way out: its water at that level, and what falls or breaks there standing again, to fall again as he goes. Rooms behind him stay as they are, and what he did on the way in stays done. His set-back point is that of the room furthest toward the way out that he has come into: it is set as he passes that room's doorway going out, it never moves back, and where he stands when he is caught does not change it. After any set-back in the escape the idol is in his hand." Desert: "its sand at that level"; after "to fall again as he goes" add "; in the bridge room the bridge whole, the four blades hanging again and falling into the shaft again before he reaches each"; and "the mask is in his hand".
4. C84, Desert `danger.causes`, the key room of the escape: "[0, -3.5, -71.0], its far door on the gallery side" becomes "[0, -3.5, -70.0], its far door on the gallery side".
5. C82, `messages.unreachable`. Swamp: "in the deep pool of the flooded room past its kerb, in the water beside the boardwalk or the causeway away from the path, behind a shut door, under the water of the escape". Desert: "down the shaft under the blade bridge, behind a shut door or a dropped slab, under the sand of the escape".
6. C82, `messages.note`, both. The bracket after "A thing that cannot be reached" carries the same words as `messages.unreachable`. After that sentence add: "A thing cannot be reached when it rests where the walker's hand cannot get to it from the floor he is allowed on; the places named are the known ones, not the whole rule. In the escape a thing that has gone under the rising water counts as out of reach whatever the depth: nobody is asked to stop and feel for it." (Desert: "the rising sand".)
7. C82, `messages.neededLater`. Swamp idol and Desert mask: `returnsTo` becomes "the walker's hand: the hand that held it, or the other if that one is full". The Swamp's stone disc stays as it is.
8. C89, Desert `messages.neededLater` gains, after the mask: {"thing": "brush", "dropped": "Pick up your brush.", "returnsTo": "the belt"}.
9. C82 and C89, `messages.neededLaterNote`. The sentence "A thing with no place to ride comes back on the ground in front of the walker, within reach." goes. In its place, Swamp: "The stone disc comes back on the ground in front of the walker, within reach. The idol comes back to the walker's hand: it is carried only in the escape, where nobody is asked to stop for it. A thing that comes back to a hand takes the hand that held it, or the other if that one is full; if both are full, what the first hand holds goes to its own returnsTo, or is let fall if it has none. It stays in the hand, with no grip asked of the walker, until that hand next closes and opens. After any set-back in the escape the idol is in the walker's hand." Desert: "The mask has no place to ride and comes back to the walker's hand: it is carried only in the escape, where nobody is asked to stop for it. A thing that comes back to a hand (the mask; the torch, in items) takes the hand that held it, or the other if that one is full; if both are full, what the first hand holds goes to its own returnsTo, or is let fall if it has none. It stays in the hand, with no grip asked of the walker, until that hand next closes and opens. After any set-back in the escape the mask is in the walker's hand. The brush is listed here too: it is on the walker's belt from the start, so it has no start message, and it is treated the same way." The closing source line of the note stays, and for the Desert names the brush's entry as the manager's call (Dec 2, 2026).
10. C87, Swamp `walk.measuredNote`: after "escapeSeconds is 84 s of walking and wading and 11 s of planned stops" add ": 2 s at the round door, 3 s getting into the boat, and the 6 s of the last look back, which is made from the boat; on foot alone the escape is 89 s". Nothing else changes.
11. C91, `method.heroMeshesNote`, both, add: "The addendum names the service and quotes the licence of its outputs. A service whose licence limits where its outputs may be shown or used is not switched on unless Brandon has decided it in his own words, with the limit put to him in the licence's own words. No part of the build rests on such a service: the script route carries no such limit."
12. C77, `review.stops`, stop 3, `shows`, both: after the words 'marked "look targets: what this was made from"' add "in the words that go with the pictures, never drawn on a still or on a picture".
13. Search the whole config for the words in the gone list, and for any other place that tells one of these facts.

### kit_subject_writer: kit/02-SUBJECT.md, both.

1. C80, The app, Moving and hands, both: one bullet after "Walking": the walker's body is an upright shape `walk.bodyWidthM` wide under the walker's head, from the floor to the head; walls and solid things stop it; it is what a log, a strike or a falling piece (Desert: a dart, a blade, a strike or a falling piece) touches when a file says a thing touches, hits or lands on the walker; the water (Desert: the sand and the spiked ceiling) goes by the eyes, not by this shape; it stays narrower than every gap the route asks the walker through; the manager's starting number (Dec 2, 2026), the builder may tune it, logged. The bullet "The walker's body is not drawn" stays: the shape is never drawn.
2. C80, Swamp, How danger works, the round door (was line 293): the last gap stays at least 0.1 m wider than `walk.bodyWidthM` until the walker is through, and he goes through its middle (x -1.25); the layout's path point there, [-1.2, 0, 0], marks the gap and is not a rail; a builder who widens the body widens the gap with it and logs both.
3. C81, Swamp, three places: The route, area 5 (was line 81); Mechanisms, the spiked logs (was line 99); How danger works, the paragraph "A log can be dodged or cut down" (was line 276). The full text goes in How danger works; the other two say the logs are passed along a wall and cite it. What it must say: the logs are passed in one go along a wall, not on the axis; the path points on the axis mark the way and are not a rail; the walker and the performer pass along a wall; the piers just past the third log stand 0.15 m proud of each wall and the walker steps in there; what counts as passable (the `npm run walk` line of C81, with "0.1 s" and "half a second" in words and no key); what the builder tunes and in what order; what stays; a log never waits for the walker; a cut log drops, stays down and is walked round. The layout's sentence ("a walker who goes as the first log swings clear meets each next log swinging clear") is quoted as the layout's and said to hold along the side. The figures of C81 are CALCULATED by the manager, not run in a build: say so if you print one. You need not print them all: "on the axis no start gets through; against a wall the starts that get through make a window of about 0.7 s in each 3 s" is enough.
4. C82 and C90, The pick-up messages, the bullet "A thing that cannot be reached", both: the places are the words of `messages.unreachable`; the rule in one line; the sentence on the escape; where each thing comes back, with the idol (Desert: the mask) to the walker's hand and why; what happens when a thing comes back to a full hand; the citation is `messages.items` and `messages.neededLater`. Swamp keeps "The crossing is not such a place".
5. C82, How danger works, the line "The tools come back with the walker", both: add that after any set-back in the escape the idol (Desert: the mask) is in the walker's hand.
6. C83, How danger works, both: what a set-back puts back in the escape, and which point (three short lines, dated the manager's call, Dec 2, 2026). The line "After a set-back the room's water starts again from its level" (Desert: sand) stays and the new lines follow it. Desert names the bridge and the four blades.
7. C84, Desert, the table of How danger works: the key room of the escape, [0, -3.5, -70.0].
8. C86, Swamp, The route: where the walker boards (point 14 of the escape's path, "Into the boat (3 s)", 72.6 m from the idol; `boat_from_index` 15 is the first point reached by boat; the boat leg, 36.2 m, runs from point 14).
9. C87, Swamp, The world and subject (was line 22): what the 11 s of planned stops are. You may add that the escape on foot alone is 89 s.
10. C89, Desert, The pick-up messages: the brush.
11. C92: nothing to change. Your calls are confirmed.

### kit_method_writer: kit/03-METHOD.md, both.

1. C76, Rooms that break, the verification test (Swamp was line 225, Desert 216): the three scripted walkers in each room, with the speed. "at a slow walk" goes.
2. C82, the pick-up messages, "When they show" (Swamp was line 271, Desert 264): the idol (Desert: the mask) comes back to the walker's hand, not to the ground; the Swamp's stone disc stays on the ground in front of the walker, within reach; what happens when a thing comes back to a full hand, or a citation of `kit/02-SUBJECT.md`, The pick-up messages. Desert: the brush comes back to the belt (C89).
3. C91, the paragraph "Paid hero meshes" (Swamp was line 152, Desert 150): the licence line.
4. C81, Swamp: if your file says how the performer passes the logs, it passes along a wall. Search for "log".

### kit_architecture_writer: kit/05-ARCHITECTURE.md, both.

1. C76, Desert, Tests (was line 279): drop "for where he is". The Swamp's line stands.
2. C80, both: the `walk` row of the config table names the body's width (`walk.bodyWidthM`); the line on the `colliders` view says the walker's shape is `walk.bodyWidthM` wide.
3. C83, The state (was line 113), both: the new bullet. The list of what the state is gains: in the escape, the room furthest toward the way out that the walker has come into.
4. C89, Desert, the `messages` row of the config table: the brush, which is on the belt from the start, is listed in `messages.neededLater` too.
5. C82: if your file lists the places a thing cannot be reached, use the words of `messages.unreachable`. Search for "reach".

### kit_quality_writer: kit/07-QUALITY-BAR.md and kit/09-QA-GAUNTLET.md, both.

1. C76: 07, the set-back check (Swamp was line 51, Desert 52): "more slowly than the layout's speeds" becomes the quarter. 09, row 7 (line 36): the three walkers in each room with the speed, and that the one who stops and the one who turns back are caught and set back to that room's point.
2. C77: 07, three lines in the Swamp (were 93, 132, 211) and two in the Desert (were 95, 209); 09, the line "One still of every unit at its test view beside its picture" (Swamp was 58, Desert 59). The mark is in the words that go with the pictures.
3. C81, Swamp: 07, the pass line of the logs, as a line of its own in the same table or inside the set-back check, your call. The faults: the passing starts do not make one unbroken window of at least half a second in each swing; a walker on the logged line touches a wall or a pier; a log waits for the walker; the builder's line, swing time, phase or width is not logged.
4. C82 and C89: 07, "No tool can be lost" (Swamp was line 53, Desert 54), and 09, row 10 (line 39). The places: the words of `messages.unreachable`, and the doors by name (Swamp: the round door once it has rolled shut; Desert: a dropped slab of the key room and the fallen tomb front). Where each thing comes back: the idol (Desert: the mask) to the walker's hand; a thing that comes back to a full hand; after any set-back in the escape the idol (the mask) is in the walker's hand. Desert: the brush, back on the belt.
5. C83: 07, the set-back check: what else is put back in the escape and which point, or a citation of `kit/02-SUBJECT.md`, How danger works; one more fault: a walker caught after he turned back through a doorway stands anywhere but at the point of the room furthest toward the way out that he has come into.
6. C90, Desert 09, row 7: "nothing done before it is undone, but for the key room, as above".
7. C84, Desert: if either file prints the key room's point, it is [0, -3.5, -70.0].

### kit_build_order_writer: kit/08-BUILD-ORDER.md, both, through your generator.

1. C76, Phase 4, the escape test (line 148): the three walkers in each room with the speed.
2. C83, the same step: after a set-back the room is put back as it stood when the walker came into it on the way out, and the point is that of the room furthest toward the way out he has come into; or a citation of `kit/02-SUBJECT.md`, How danger works.
3. C77, Phase 4, "Brandon receives" (Swamp was line 165, Desert 164). In Phase 6, "Brandon receives", and in stop 3 of The three review stops, add where the mark goes: in the words that go with the pictures, never drawn on a still or on a picture.
4. C78, Phase 3 (line 133): the first sentence.
5. C81, Swamp, Phase 2, step 3: the lists that show the logs can be passed, citing `kit/02-SUBJECT.md`, How danger works, and `kit/07-QUALITY-BAR.md`.
6. C85, Phase 5, "Done when" (Swamp was line 189, Desert 188), and stop 2 of The three review stops.
7. C90, Phase 7, step 2 (Swamp was line 248, Desert 247): the prompt text.

### kit_core_writer: kit/00-README.md, kit/10-KICKOFF.md, kit/PROGRESS.md, kit/CLOCK.json, both.

1. C77: 10, step 6, step 8 and the row of stop 3 (lines 56, 58, 79), in the plain words C77 gives. PROGRESS, the rows of Phase 4 and Phase 6 (lines 46, 48).
2. C90: 10 (line 81): "once `elevenlabs.soundModelWords` holds your words" becomes plain words with the test in brackets, for example: "the first pass is bought once the config carries your pick (`elevenlabs.soundModelWords` no longer begins "Not picked yet.")".
3. C87, Swamp: 10 (was line 124) and PROGRESS (was line 230): what the 11 s of planned stops are.
4. PROGRESS, the decisions carried into the build, both: one dated line each (Dec 2, 2026, the manager's call) for: the walker's body width; what a set-back puts back in the escape and which point; things that cannot be reached, with the idol (the mask) back to the hand. Swamp also: the logs passed along a wall with the pass line; the round door's last gap; and the line of Dec 1, 11:59 PM MT on the unreachable places gains the new place, marked as changed Dec 2, 2026. Desert also: the key room's point in the escape; the brush.

### kit_brief_writer: kit/01-BRIEF.md, both.

1. C87, Swamp (was line 64): what the 11 s of planned stops are, or that the 6:08 holds 6 s of the last look back made from the boat.
2. Search both files for the gone words and for any place that tells a fact this round changes (the escape test, the logs, things that cannot be reached, the brush).

### kit_sound_writer: kit/12-SOUND.md, both.

1. C79, 9. What Brandon hears (Swamp was line 202, Desert 201): `export.files.soundModelTest`.
2. C90 (Swamp was line 120, Desert 119): a sound, and the mix.

### kit_agents_writer: AGENTS.md, both.

1. C88, Swamp (line 34).
2. C90 (line 226), both.
3. C77 (line 170), both: the clause, with the mark in the words that go with the pictures.

### kit_look_writer: kit/04-LOOK.md and kit/06-ASSETS.md, both.

1. C77, 04 (Swamp was line 62, Desert 64): after "At a review stop a unit is shown as its test still beside its picture" add that a unit with no picture at its camera is shown beside its look targets.
2. Search both files for the gone words and for any place that tells a fact this round changes.

## Report

One message to `/root` when you are done:

- the files you changed, each with its line count before and after;
- each C entry of your part: applied, or not in my files;
- anything in an entry that disagrees with a source, with the source's line;
- any call you had to make yourself, marked as yours;
- any place in another writer's file that tells a fact you changed and is not in this list;
- anything you could not do.

Do not send file contents. End with exactly: "Fifth-round fixes delivered to the manager."
