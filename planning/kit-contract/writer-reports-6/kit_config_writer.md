# kit_config_writer: report of round six
The files I own are `config/showcase.json` and `world/inventory.json` under `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`.

## Report sent 4:13 AM MT, Dec 2

From the config writer, 4:13 AM MT, Dec 2. Sixth round.

FILES CHANGED (written 4:11 AM MT through the generator; both parse as JSON; top-level key order unchanged; exactly five `<FILL` slots in each, untouched)
- Swamp `config/showcase.json`: 1559 lines before, 1560 after (102,522 to 105,212 bytes).
- Desert `config/showcase.json`: 1494 lines before, 1495 after (100,506 to 102,746 bytes).
- The one new line in each is the one new key, `export.files.unitStillLookTargets`. No other key is new.
- The three sha256 values under `world` are untouched. `world/layout.json`, `world/inventory.json` and `sound/cues.json` are unchanged in both. No other file touched. No commit.

KEYS THE OTHERS CITE
- `export.files.unitStillLookTargets`, right after `unitStill`, both: "Swamp Temple Expedition - <Unit> Beside Its Look Targets <NN> - <Res>.png" and "Desert Tomb Expedition - <Unit> Beside Its Look Targets <NN> - <Res>.png".
- No key was renamed or removed.

EACH ENTRY OF MY PART
- C99 applied: `walk.note`, both ("; the shape is round, seen from above"); Swamp `danger.note` (a log touches; the log seen from above, 0.75 m by 1.6 m, the manager's starting shape).
- C100 applied: Swamp `danger.note`, the round door's last gap (its middle at x -1.25, the step to the side, the door held open up to 0.8 m, UNKNOWN on a headset).
- C101 applied: `danger.note`, both, as one paragraph in the order given; Desert with the bridge clause kept, "the burial chamber", "the sand", and the two sentences on a fall into the shaft. The `what` of "a fall from the bridge" in `danger.causes` is unchanged.
- C102 applied: `messages.note`, both (the shut way forward; no dropped words for a thing out of reach), Desert with the brush sentence; `messages.neededLaterNote`, both (one sentence), Desert with the new rule for two full hands. The Swamp's sentence on full hands stands.
- C103 not in my files.
- C104 applied: `film.promptNote`, both. `film.promptText` still reads "asked at the rough cut".
- C105 applied: the notes of `alligator.test` and `hands.test` (Swamp) and `scorpion.test` and `hands.test` (Desert); `export.files.unitStillLookTargets`; `export.note`.
- C106 applied: Desert `danger.causes`, the key room of the escape; `method.sceneryNote`, both. The other points of C106 are not in my files.

WORDS THAT MUST BE GONE (searched in both configs after the edits)
- None of the listed words is in either config, with one kept on purpose: "no picture beside it" stands once in each, in `formats.note`, the general line on sizes, which the list says keeps those words.
- "what the first hand holds" is gone from the Desert and stands in the Swamp's `messages.neededLaterNote`, as the list rules.

WORDS THAT MUST BE THERE
- `walk.note`, both: "round, seen from above". In.
- `danger.note`, both: "that room's point going out" and "the room of his set-back point". In.

READ BACK
- I read every changed line of both files back in the diff (Swamp 10 lines, Desert 11). Each reads as the list gives it.

WHERE THE LIST AND AN ENTRY DIFFER
- No difference of fact. The list joins the entry's sentences to fit a note (C99: "; this is the manager's starting shape (Dec 2, 2026), and the builder may tune it"; C100: "The 0.5 m is the layout's figure: if a scripted walker ..."), and leaves out C100's "The door still shuts behind him." because the note's next sentence already says "The door shuts behind him once he is through." I wrote the list's form.

CHECKED AGAINST THE SOURCES (MEASURED from the files)
- Swamp inventory, the spiked logs: "0.45 thick (the basis for this area), 1.6 to 2.2 long; spikes 0.15 to 0.25 long, about 15 a log". Swamp layout, each log: "0.45 thick, 1.6 long (CHOSEN from 1.6 to 2.2)". 0.45 + 0.15 + 0.15 = 0.75.
- Swamp layout, the log run: left wall centre x -1.55, 0.6 thick, so its face is at x -1.25; the walls run to z -1.0. The gate: round door centre z -0.15, 0.3 thick, so its inner face is at z -0.3; left jamb's inner face at x -1.5. -1.0 to -0.3 is 0.7 m; a door's edge at x -0.7 leaves 0.8 m.
- Desert `danger.causes`: the cause is written "a fall from the bridge", set back to "the near ledge of the bridge". Desert `messages.neededLater`: the brush's dropped words are "Pick up your brush."; the pry bar's `returnsTo` is "the loop on the belt".
- `kit/PROGRESS.md` has the heading "Notes from Brandon" in both.
- UNKNOWN to me: what picture S06 shows on the logs' cut ends. I do not open pictures; the words are the entry's.

DISAGREEMENTS WITH A SOURCE
- None.

MY OWN CALLS (the config writer's)
- `export.note`, the new sentence, ends "(the manager's call (Dec 2, 2026))". The note's last sentence says "The rest are the planner's call (Dec 1, 2026)", which would otherwise claim the new name for the planner.
- `hands.test`, both: the new words end where the old ones did, before "; lookTargets names the sheets ...", so that sentence now has two semicolons. No word of it changed beyond the list's.

A POINT FOR YOU, NOT CHANGED
- Desert `messages.wayForward` still reads "The sun disc will not turn in the door seal until the walker has the torch, the pry bar and the sun disc." `messages.note` now says the brush is needed at the same door. The two do not clash (the seal is brushed clear first), but `wayForward` does not name the brush. No entry changes it.
- Desert `danger.causes`, "the bridge breaking away under a walker who stops or turns back on it in the escape", keeps the bridge room's point [0, -3.5, -65.0]. By the new sentence a fall into the shaft is set back to the point the state keeps, which is the hall's point once he has passed it. The note rules; the cause's `setBackTo` tells the usual case.

PLACES IN OTHER WRITERS' FILES THAT TELL A FACT I CHANGED AND ARE NOT IN THE LIST
- None found. I searched the other kit files of both projects at 4:11 AM MT for `export.files`, "Beside Its", `promptText` and "prompt text". No kit file prints the unit still's file name. Every line on the prompt text either is in the list or says only that it is asked at the rough cut.
- The other writers were still at work, so this is the state at that minute.

COULD NOT DO
- Nothing.

Sixth-round fixes delivered to the manager.
