# kit_build_order_writer: sixth-round report

Started 4:08 AM MT, checks ended 4:12 AM MT (Dec 2, 2026; both read from the clock, UTC 11:08 and 11:12).

## Files changed

- `repos/Swamp-Temple-Expedition/planning/kit-draft/kit/08-BUILD-ORDER.md`: 284 lines before, 284 after. Changed lines: 78, 97, 98, 127, 148, 151, 166, 189, 206.
- `repos/Desert-Tomb-Expedition/planning/kit-draft/kit/08-BUILD-ORDER.md`: 283 lines before, 283 after. Changed lines: 78, 98, 127, 148, 188, 205.
- Both made by the generator (`kitgen/out/build_order/`: template, `gen.py`, `patch9.py`; backups `08-template.v8.md`, `gen.v8.py`). No output edited by hand. No other file in either clone touched.

## Each entry of my part

- C99, Swamp, Phase 2 step 3: applied. "two whole swings", "At least five starts in a row", the touch sentence with 0.75 m by 1.6 m, "The three logs keep one swing time."
- C99, Swamp, Phase 4 step 5 and Phase 4 Done when: applied.
- C100, Swamp, Phase 4 step 2: applied, straight after the doorway-list sentence.
- C101, both, Phase 4 step 2: applied. Swamp "(three here)", "the heart", "The water"; Desert "(five here)", "the burial chamber", "The sand", plus the sentence on a fall into the shaft.
- C102, both, Phase 2 pick-up messages test: applied. Desert carries ", and so does the brush".
- C103, both, Phase 5 Done when: applied, in the list's words.
- C104, both, Phase 1 step 5: applied.
- C105, both: applied. Phase 3 paragraph now "with no picture at its camera"; Review stop 3 now "the `Attached files:` line of the `REVIEW` block".
- C106: not in my files.

## Checked against a source

- `Attached files:` is the line name in the `REVIEW` block of `kit/shared/closing-blocks.md` (line 13; the file is the same in both clones).
- 0.75 m by 1.6 m: `world/layout.json` gives each log 0.45 thick and 1.6 long; `world/inventory.json` gives spikes "0.15 to 0.25 long"; 0.45 plus 0.15 each side is 0.75.
- Doorways: the Swamp escape has four rooms, so three; Desert `danger.causes` has six rising-sand rows, so five.
- Desert: the bridge room's point in `danger.causes` is the doorway on the far ledge, the same place the file's older bridge sentences name, so the new sentence on a fall into the shaft agrees with them.
- "Status", "Open items" and "Notes from Brandon" are headings in `kit/PROGRESS.md` of both clones.
- Every backticked config key in both files exists in its config. Sixteen headings, the same in both files.

## Where the list and an entry differ

- C101 says a file that tells a caught walker stands at the start of the obstacle adds "in the escape the obstacle is the room of his set-back point, wherever the water catches him" (Desert: "the sand"). The list gave no such line for 08, but Phase 4 step 2 has that place in both files (Swamp: "sets him back to that room's point"; Desert: "after the set-back the room's sand starts again"). The entry wins: I added the sentence after it, in the entry's words, in both.
- C99 names "Phase 2, step 3 and Done when" for 08; the list names step 3 only. The Done when clause on the logs holds none of the gone words and no changed fact, so it stands unchanged.
- C101 also has "If he goes back past the point, it catches him as before." and C104 has "If he gives it to the manager, the manager's addendum puts it there." The list gives neither for 08, and I added neither: the doorway lists already tell the first, and the entry asks 08 for one clause on the second.

No entry disagreed with a source.

## My own calls

- Phase 1 step 5: I closed the new sentence with "(the manager's call, Dec 2, 2026)", so that "When he gives the text" does not read as Brandon's own rule. The words before the mark are the list's.
- Phase 4 Done when, Swamp: the new clause is joined on with a semicolon at the end of the line.
- Phase 5, the paragraph on a build with no cap ("Review stop 2 then reads `not reached` and holds nothing") stands: it agrees with C103.

## Search for the words that must be gone

- None left in either file but "no picture beside it" in two lines that C105 says stand: the walker's stills of the low views, and the general line on sizes.
- Words that must be there: all present. Swamp: "five starts in a row", "two whole swings". Both: "that room's point going out", "the room of his set-back point".
- No entry number, no name of a working paper, no slot, no italics, no emoji.

## Other writers' files

- Nothing found outside the list. At 4:12 AM MT `kit/07-QUALITY-BAR.md` of both clones still held "puts that room back", "doorway going out" and (Swamp) "one whole swing" and "half a second"; these are in the list for that writer, whose report was not yet in `reports6/`.

## Could not do

- Nothing.
