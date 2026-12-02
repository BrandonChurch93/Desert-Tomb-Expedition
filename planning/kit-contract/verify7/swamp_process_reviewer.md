# Verification read, Swamp Temple Expedition, process files

139 changed places read in my eleven files; 3 findings: 0 MUST FIX BEFORE THE PUSH, 3 SMALL.

Written 6:51 AM MT, Dec 2, 2026, by swamp_process_reviewer. Read against rulings C109 to C146, the config, `world/layout.json` and the other kit files. Nothing was edited.

Changed places by file: AGENTS.md 18, README.md 7, kit/00-README.md 8, kit/01-BRIEF.md 6, kit/07-QUALITY-BAR.md 13, kit/08-BUILD-ORDER.md 40, kit/09-QA-GAUNTLET.md 6, kit/10-KICKOFF.md 18, kit/12-SOUND.md 8, kit/PROGRESS.md 14, kit/addenda/README.md 1.

## Findings

### Finding 1. SMALL. `AGENTS.md`, line 153 (Stop conditions, Before a start).
- The sentence as it stands: "A kit is also a draft while `hold.liftedWords` is open."
- What it breaks: C146, which corrects C114. C146 says: "only the "Build:" line of `kit/PROGRESS.md` and the first lines of `kit/10-KICKOFF.md` call the kit a draft, and they are what "a kit that says draft" means." The two sentences before this one in the same paragraph say just that, so the paragraph now gives "draft" a third meaning that the later ruling took out of `hold.note`.
- Why only SMALL: the next sentence is the start check itself ("`hold.liftedWords` must hold Brandon's own words lifting the hold on the final plan, with their date"), so nothing starts either way. `kit/08-BUILD-ORDER.md`, line 27, carries the same rule without the sentence. Taking the one sentence out is enough.
- MEASURED: read in the file and in `hold.note`, whose last sentence reads "While liftedWords is open nothing starts from the kit (kit/08-BUILD-ORDER.md, Before Phase 0, in every task)."

### Finding 2. SMALL. `kit/08-BUILD-ORDER.md`, line 48 (Phase 0, step 7). Not a changed sentence; two changed sentences now disagree with it.
- The sentence as it stands: "If `elevenlabs.cap` holds a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound)."
- What it disagrees with: `AGENTS.md`, line 226, new: "A paid call needs the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`). Until both hold one, no ElevenLabs call of any kind is made: no sound, no test, no price check." And `kit/12-SOUND.md`, line 82, new: no call of any kind, "no read of the account", and "The same holds while `elevenlabs.heldForNotes` holds no number" (C117).
- So step 7 lets the account be read on the cap alone, and the two new sentences wait for both numbers. No credit is spent either way, and the manager sets both numbers by the same edit, so the gap opens only if the cap is a number and `elevenlabs.heldForNotes` still reads "Not set yet." Fix in words: "If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also".
- The same short form stands in `kit/10-KICKOFF.md`, line 45 ("Until the cap holds a number the build makes no call, not even a test"). It is true as far as it goes and items 4 and 5 of the same file give the full rule, so I do not count it.
- MEASURED: `elevenlabs.heldForNotes` in the config begins "Not set yet."

### Finding 3. SMALL. `kit/PROGRESS.md`, line 47 (the table row for Phase 5), against `kit/08-BUILD-ORDER.md`, line 201, which it cites.
- The sentence as it stands in PROGRESS: "or, where rows of `elevenlabs.order` still wait for his cap, its line under Status stays `not reached`".
- The source's own words, 08 line 201: "or, where rows of `elevenlabs.order` still wait for his cap, or for the manager's addendum, the line of Review stop 2 under Status stays `not reached`".
- The second case is real under C116: when Brandon names a model in the build chat, nothing more is bought on rows 2 to 5 until the addendum. PROGRESS leaves it out. Add "or for the manager's addendum".

## Files with nothing found

- `README.md`: nothing found. C114 (six slots, four in the opener, one in `kit/CLOCK.json`), C115, C116 (what is rewritten if his answer on the review stops differs, said once), C118 and C124 (the idol in `S12b`) are there.
- `kit/00-README.md`: nothing found. C116, C117, C118, C120 (the departure from rule 17 is listed), C124 (no file 11; item 11; the seven labels) and C135 are there.
- `kit/01-BRIEF.md`: nothing found. C113, C116, C117, C120 and C127 are there.
- `kit/07-QUALITY-BAR.md`: nothing found. C109 and C110 in their ruled words; C113 with the split; C116, C117, C119, C120, C126 and C129 are there.
- `kit/09-QA-GAUNTLET.md`: nothing found. C110, C113, C114 ("The five slots a start needs"), C116, C120 (`probe` mode) and C124 are there.
- `kit/10-KICKOFF.md`: nothing found. C113, C114 (five lines, the sixth, four slots in the opener), C116, C117, C119, C120 (the opener's render host line is the ruled sentence), C122, C126 and C133 are there. C122 keeps both spends his and asks one question a message.
- `kit/12-SOUND.md`: nothing found. C136 stands in the ruling's own words; C116 and C117 are there.
- `kit/addenda/README.md`: nothing found.
- `AGENTS.md`, `kit/08-BUILD-ORDER.md` and `kit/PROGRESS.md`: nothing found beyond the three points above. In 08: C109, C110, C111, C113, C114 ("these six as they read"), C116, C117, C119, C120, C124, C126, C128, C129, C130, C133, C134, C135, C137 and C139 are there.

## What was checked, and how

MEASURED, against the config or the layout by program or by count:
- C113: `walk.measured.wholeSeconds` 368; `walk.measuredNote` gives 131 s + 84 s = 215 s of walking and wading and 142 s + 11 s = 153 s of planned stops; `walk.minPlayMinutes` 10, so 600 s less 368 s is 232 s. The eleventh row of `method.unknowns` reads "A whole play of at least walk.minPlayMinutes minutes". The words "without stopping to look", "walked without stopping" and "the shortest a full pass can be" are in none of my files.
- C114 with C146: the key `hold` stands after `plan`; six `<FILL` slots in the config, four in `kit/10-KICKOFF.md` (resolution, cap, clock, review stops), one in `kit/CLOCK.json`.
- C116: `elevenlabs.soundModel` is "eleven_text_to_sound_v3"; `elevenlabs.soundModelWords` reads as `kit/12-SOUND.md` quotes it; row 1 of `elevenlabs.order` is the model test on both models, row 6 the stop for Review stop 2. None of the gone phrases is left in my files, and "Not picked yet." is in none of them.
- C117: no live 2,000 in my files.
- C120: no sentence in my files asks the resolution and the render host together.
- C121: `repo.public` is true and `repo.publicNote` exists.
- C129: the cameras [0.508, 0.55, 42.6] and [-0.032, 0.55, 46.0]; deck at y -0.7, so both 1.25 m over it; the broken end at z 40; the vine curtain at z 44.5; the 8 s stop at [0, -0.7, 40.6]; the alligator's last point [7, -1.2, 28.5]. By my own arithmetic the deck's end hides the water down to z 38.96 from `S02`'s camera and z 37.6 from `LOOK`'s, and the line crosses the 1.4 m deck's width at z 39.32 to 39.63: the kit's figures hold.
- C137: eight sun-shaft points in the layout: area 1 one, at [12, 9, 40]; areas 5, 7, 7a and 8 one each; area 6 three.
- Item 4 of the brief: no entry number, no working paper's name, no builder read in my files. Partner stands where the shared rules name the role.
- The checker (`check_kits.py`) prints PROBLEMS: 0.

STATED, read only:
- C129: the x ranges where the alligator's line shows (about 1.0 to 3.5 from `LOOK`, about 0.9 to 3.2 from `S02`). The kit tells the builder to check them in the scene.
- C122: the dollar figures, which the kit gives as the manager's arithmetic.
- All other rulings: the sentences were read against the ruling's words and not against a source.
