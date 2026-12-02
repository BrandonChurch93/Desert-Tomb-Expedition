# kit_method_writer: reports of round five
I own kit/03-METHOD.md in both clones, the Swamp-Temple-Expedition one and the Desert-Tomb-Expedition one.

## Report sent 3:19 AM MT, Dec 2, 2026

kit_method_writer, fifth-round report. Started 3:13 AM MT, done 3:19 AM MT, Dec 2, 2026. Changed in the template and generated again; no output edited by hand. My two files only. No commit, push, deploy, account or paid call. No picture opened.

FILES CHANGED
- Swamp kit/03-METHOD.md: 345 lines before, 348 after. Changed or new (new numbers): 152, 220, 224, 226, 259, 273-274, 287, 343.
- Desert kit/03-METHOD.md: 338 lines before, 340 after. Changed or new: 150, 211, 215, 217, 265-266, 335.
- The template before this round is kept as 03-METHOD.tmpl.before-fixes-5.md.

EACH ENTRY OF MY PART
- C76: applied (Rooms that break, the verification test, both). Three scripted walkers in each room: one stops, one turns back, one keeps moving at a quarter of `walk.walkSpeedMps` (Swamp: or a quarter of `walk.wadeSpeedMps` in water). The two faults are named. A quarter is said to be the test's number, with no key. Desert: the span of the bridge. "At a slow walk" is gone.
- C82: applied (Words in the world, both). The idol (Desert: the mask) comes back to the walker's hand, with the reason. The Swamp's stone disc stays on the ground in front of the walker, within reach. The full-hand rule is written out in the config's words. A thing under the rising water or sand counts as out of reach. The places are cited as `messages.unreachable`, and the rule as `kit/02-SUBJECT.md`, The pick-up messages. The bullet "When they show" is now two bullets: when a message shows, and where a thing comes back.
- C89: applied (Desert). The brush comes back to the belt; it has no start message and gets its dropped words like any tool.
- C91: applied (Hero things, the paragraph on paid hero meshes, both), in the entry's words, citing `method.heroMeshesNote`.
- C81: my file did not say how the performer passes the logs. It says so now (see my calls).
- C77, C78, C79, C84, C85, C86, C87, C88, C90, C92: not in my files.

WHERE AN ENTRY DISAGREES WITH A SOURCE
- None found. Checked in both configs at 3:15 AM MT: `walk.bodyWidthM` 0.4, `walk.walkSpeedMps` 1.3, Swamp `walk.wadeSpeedMps` 0.7 (the Desert has none), `messages.unreachable`, the `returnsTo` of every thing in `messages.items` and `messages.neededLater`, the Desert brush's entry, and `method.heroMeshesNote`. All are as the entries give them.
- One thing inside the Desert config, for the config writer: the torch's `returnsTo` in `messages.items` is "the walker's other hand, lit if it was lit", while `messages.neededLaterNote` says a thing that comes back to a hand, the torch among them, takes "the hand that held it, or the other if that one is full". My line keeps the torch's own `returnsTo` words and gives the full-hand rule after it. If "other hand" there means the hand the torch is held in (`hands.items.torch.hand` is "other"), the two agree; a reader may take it as "the hand that did not hold it".

CALLS I MADE MYSELF (kit_method_writer)
- C83 does not name my file, but my file tells the escape test and the set-backs. I added one bullet in Rooms that break, both: what a set-back puts back in the escape, which point, the idol or the mask in the hand after it, citing `kit/02-SUBJECT.md`, How danger works. Desert: the bridge whole and the four blades hanging again, in that bullet and in the bridge-room bullet.
- In that bullet, one sentence is mine: "a fall written into the take is stepped again from the set-back". It follows from the rule and from how my file stores falls.
- C80 does not name my file. I cite `walk.bodyWidthM` in two places: the escape test ("no falling piece touches the walker's shape") and, Swamp, the round door ("the gap stays wider than the walker's shape"). I print no width and no gap figure.
- C81, Swamp: one new bullet in The performer (the performer passes the three logs in one go along a wall; the path points are not a rail), and two sentences on the `npm run walk` line in Determinism and simulation caching (it plays the lists that show the logs can be passed; a log never waits for the walker). Both cite `kit/02-SUBJECT.md`, How danger works. I print none of the calculated figures.
- C91: one pointer in Where image generation and other tools help ("The licence rule for a paid model service is in Hero things, above"). I did not extend the licence rule to scenery from the pictures, since the entry speaks only of a model-making service. Say so if you want it there too.
- The scripted walkers are "it" or "the walker", not "he".

PLACES IN OTHER WRITERS' FILES
- None found beyond your list. I changed no fact; each new line follows an entry.
- At 3:15 AM MT `kit/02-SUBJECT.md` in both clones still held the old words on things that cannot be reached and no `walk.bodyWidthM`. My new citations of The pick-up messages, How danger works and the log pass line rest on the subject writer's part of this list being done.

COULD NOT DO, OR NOT DONE
- Nothing was blocked.
- Not rerun: the check of every citation in the file against section 18. The three headings cited in new lines (How danger works; The pick-up messages; Hero things in my own file) are in section 18.
- I did not add this report to <manager's machine>/kitgen/reports4/kit_method_writer.md, since you did not ask for it this round.

CHECKS AFTER GENERATING
- None of the words on your list is left in either file. No entry number, no name of a working paper, no `<FILL`, no template markers, no italics, no nested lists. Headings and every quote of Brandon are unchanged from before this round. Neither file prints "362" or "6:02".

Fifth-round fixes delivered to the manager.

## Follow-up report sent 3:28 AM MT, Dec 2, 2026

kit_method_writer, fifth-round follow-up. Started 3:26 AM MT, done 3:28 AM MT, Dec 2, 2026. Changed in the template and generated again; no output edited by hand. My two files only. No commit, push, account or paid call.

WHAT CHANGED
- Swamp kit/03-METHOD.md: 348 lines before, 348 after. Changed lines: 127, 219, 343.
- Desert kit/03-METHOD.md: 340 lines before, 340 after. Changed lines: 125, 210, 266, 335.
- C94, Desert (Words in the world): the torch comes back "in the walker's hand, lit if it was lit". "Other hand" is gone from the file. The full-hand rule that follows in the same bullet now serves the torch and the mask alike.
- C96, Desert (Rooms that break, the six rooms): the sentence is now "Each has one point: the door the walker comes into it by on the way out, and in the burial chamber the sarcophagus." No Desert sentence of mine says "is set back to the door he came into that room by".
- C95, both (Scenery from the pictures, the bullet on how it is switched on): the two sentences on the service's terms, in the entry's words, citing `method.sceneryNote`.
- C98, C93, C97: nothing in my files.

CALLS I MADE MYSELF (kit_method_writer)
- Both files, the bullet on the rooms of the escape: "the walker is set back to that room's point" became "the walker is set back to a room's point; which room's is in the next line". The next line is the bullet on what a set-back puts back and which point. "That room" there had the same double reading the entry names. The verification test keeps "set back to that room's point", which is the wording of the escape test as ruled.
- Both files, Where image generation and other tools help: my pointer of the last report now names both places: "The rule on a service's terms is in Scenery from the pictures, above, and on its licence in Hero things, above."

SOURCES READ
- Both configs at 3:27 AM MT: the Desert torch's `returnsTo` is "the walker's hand: the hand that held it, or the other if that one is full; lit if it was lit", and `method.sceneryNote` holds the two sentences in both. At 3:26 AM MT neither was there yet; I wrote the entry's words and read again after.

COULD NOT DO, OR DISAGREE
- Nothing was blocked. I disagree with nothing.

CHECKS AFTER GENERATING
- No entry number, no name of a working paper, no `<FILL`, no template markers, no italics, no nested lists. Headings unchanged. The fifth list's gone words are still gone.

Fifth-round follow-up delivered to the manager.
