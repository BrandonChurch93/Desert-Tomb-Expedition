# kit_method_writer: seventh (closing) round

Started 6:29 AM MT, written 6:40 AM MT, the section "C137 to C140" added 6:40 AM MT, Dec 2, 2026. No commit, no push, no paid call, no account, no picture generated or opened.

## My files, line counts

- Swamp, `planning/kit-draft/kit/03-METHOD.md`: 348 before, 382 after.
- Desert, `planning/kit-draft/kit/03-METHOD.md`: 340 before, 358 after.
- Both were changed through the template (`kitgen/out/method/03-METHOD.tmpl.md`, `patch11.py`, `patch11b.py`, `patch11c.py`, `gen.py`). The template before this round is kept as `03-METHOD.tmpl.before-fixes-7.md`.

## Each entry of my part

1. C123, applied, both. The Starting baseline paragraph ends with the entry's sentence, as written ("Why Metal Cabin alone ...").
2. C113, applied, both.
   The fallback chain ends with the entry's sentence on the one fallback the build takes itself.
   The performer has a new bullet, "The length of the play": the unknown, the corrected label of the layout's times in the entry's words, the method, the early test and the fallback with each project's own list. It prints no seconds: it cites `walk.measured`, `walk.minPlayMinutes` and `walk.measuredNote`.
   Determinism and simulation caching carries the sentence on a short play ("takes the named fallback of The performer, above ..."), and keeps "A short play holds no gate".
3. C118 and C119, applied, both, in The places.
   Scattered pieces: Swamp "roots, vines, planks, hanging moss, leaves, duckweed, fungus"; Desert "rubble, loose rocks, pebbles, drifted sand, cobwebs, clay jars, flaked plaster".
   Verification test: no unit's number can pass 6 while no comparison pictures exist, so only Brandon's word at Review stop 1 passes it.
   Named fallback: Swamp keeps "More fog, dark and depth of field"; Desert reads "More dark, hanging dust and depth of field"; both gain what happens if he says no at Review stop 1.
   The creatures, Desert, named fallback: "partly hidden, in shadow" (the Swamp keeps "in water").
   Rooms that break was already fitted to each project in an earlier round; unchanged.
   The table of unknowns: see "Not done" below.
4. C122, applied, both.
   Scenery from the pictures: World Labs Atlas is named; new bullets for the service and the Marble notice, the terms, the prices, what Atlas names as weak, what it buys in words for Brandon, the cost, the recommendation and $0. Every address, section number and date is the entry's and was found in `planning/research/Desert and Swamp - World-Making Research.md`. The older bullet on free credit now points to the terms above.
   Hero things: what a paid service would buy, roughly $50 to $150, the recommendation (no; the script route, at $0), what happens at $0, and "This kit names no such service."
   Planning tests: "The runner for World Labs Atlas (`atlas-runner`)".
5. C126 and C130, applied, both.
   The performer, verification test: the thing picked up (Swamp, the loose stone thrown from the deck; Desert, the torch taken back from an iron holder the builder places in the gallery), citing `performer.motionTest`, and the hands and tools of the clip built in Phase 3.
   The hands and the tools: new bullet "What Phase 3 builds".
   Swamp, The places: the far things of the two stills (causeway, temple front) are built in Phase 3 by the quality team to the finish those views need, stay parts of `causeway` and `gate`, and are finished in Phase 4.
6. C127, applied, both. Where image generation and other tools help has a new bullet, "The picture tool", in the entry's words. The paragraph under Starting baseline that says the build never signs up and never spends gains one sentence that generating a picture with the workspace's own picture generator is neither.
7. C129, applied, Desert. Light and the carried light, verification test: "then lit as `S08` and `LOOK` show it, six torches burning, at `gallery.look` beside `LOOK`".
8. C131, applied, Swamp. New part "### Fog and sun shafts" between Light and the carried light and Water, in the form of the other parts: Brandon's words of Dec 1, 2026, 4:34 PM MT, planned bullets, verification test, named fallback, the headset line. The sentence on the baked groups reads as the entry gives it. The parts table has a new row for it.
9. C134, applied, both. The parts register: Phase 0 starts `parts/PARTS.json` with every unit and no parts; Phase 2 fills it with every part as `stand-in`.
10. C116 and C117. C117 applied, both, in Sound and music: no paid call until the cap and the credits kept for his notes (`elevenlabs.heldForNotes`) are each a number. C116: nothing to change; my file never told the model pick.
11. C124 (f), applied, both. Metal Cabin: "so it may cost about that many times more: that is the planner's arithmetic from the STATED numbers above, not a measurement, and the cost is UNKNOWN until Phase 0 measures this build's own heavy test scene (`npm run budget`; `kit/08-BUILD-ORDER.md`, Phase 0, step 14)".

## Where an entry disagreed with a source

- C118 and C131 say only area 1 of the Swamp's layout holds a sun-shaft point. `world/layout.json` holds eight: one in area 1 at [12, 9, 40], and one or more in each of areas 5, 6 (three), 7, 7a and 8. Area 1's is the only one outside, and the `fires` lists of areas 2, 2a, 3 and 4 are empty. The later entry on the sun-shaft points settles it, and the file now carries that entry's words (see "C137 to C140").
- C118, Desert unknown row 1, "(rubble, sand, shards, bones)": "shards" and "bones" are in neither `world/inventory.json` nor `world/layout.json` of the Desert. My list is taken from the inventory and holds neither word. The Desert's config now carries the entry's four words.
- C130, Swamp: the inventory lists loose stones only in the flooded room. The stone on the deck is the entry's placement; I wrote it as the entry gives it.

## My own calls

- Swamp, Light and the carried light, named fallback: the extra baked set is now named "lantern near", as the Swamp's config has it (unknown row 4). It read "torch near" with a sentence saying the name was kept in both projects; that sentence is gone.
- Swamp, Water, verification test: the rings of a thrown stone are tested with the stone the human-motion clip throws.
- Swamp, On the headset later, What must come down: gains "the fog with its shafts".
- Part-by-part methods, intro: one sentence that names `method.unknowns` and says this file tells the same rows in full.
- The live picture: "for Brandon's own machines" is gone; it says probe mode stays in the build for the Quest stage and nobody is asked to run it (C120's words for 09).
- Words in the world: one sentence on what "with the walker" means (in a hand or in the place where it rides; Desert, also the torch in the iron holder at the door seal), following C111.
- The short-play sentence cites "The performer, above" where the entry's sentence cites `kit/03-METHOD.md`, The performer, since it stands in that file.

## Places in other writers' files

- `KIT-DESIGN.md`, section 18, does not list the Swamp's heading "Fog and sun shafts" under 03. The Swamp's 04 and 08 already cite it.
- Desert `config/showcase.json`, unknown row 1, `method`: "shards, bones" name things no Desert source holds (above). For the manager to rule.
- I found no other place that needs a change from my edits.

## Not done

- "The table of unknowns": 03 has no such table and never had one. The rows are told part by part, each as method, early test and named fallback, and the table itself is `method.unknowns` in the config. Every row the entries change is changed in its part.

## Checks run

- Every phrase under "Words that must be gone": none in either file, except "in shadow, in water", which the Swamp keeps by the list.
- "World Labs Atlas", "Why Metal Cabin alone", "the workspace's own picture generator", "takes the named fallback of": in both. "### Fog and sun shafts": Swamp. "six torches": Desert.
- No entry number, no working-paper name, no reviewer, no `<FILL`, no template mark, no italics, no nested list, no picture-to-model service name.
- Brandon's line of 4:34 PM matches section 4 of `KIT-DESIGN.md` word for word.

## C137 to C140

Added 6:40 AM MT. Line counts after are unchanged: Swamp 382, Desert 358. The Desert's file is not changed by these entries.

- C137, applied, Swamp, Fog and sun shafts.
  (a) The canopy bullet reads "Of the outdoor areas only area 1 holds a sun-shaft point in the layout."
  (b) The bullet on the inside is the entry's, word for word, after the planned bullets. It takes the place of the bullet on the inside I had written myself.
  (c) The verification test gains the entry's sentence on the unit `roots` in Phase 4, and the named fallback gains "Inside the same, from each opening to its patch."
  Checked against `world/layout.json`: eight sun-shaft points, placed as the entry says; the sun's `height_deg` on arrival is 15; the gap high in the right wall is at [2.9, 5.4, -17.5] and its note puts the patch near (0.6, 0, -17.5), which is a fall of 66.9 degrees. No disagreement.
  03 prints no table of unknowns, so no row 12 is printed. When I read it for this entry the Swamp's config still held the twelfth row's earlier words; that is the config writer's.
- C140, applied, Swamp, The performer, the bullet on the length of the play: "the layout's route at walking and wading speed with the layout maker's planned stops and nothing more". The Desert keeps "at walking speed".
- C138 and C139: nothing of mine. My Swamp sentence on the far parts of Phase 3 (The places) says who builds them and when, and names no folder.
- The look writer's point: 03 already cites `kit/06-ASSETS.md`, Terms of the tools, in the bullet "The picture tool" under Where image generation and other tools help, which is the one place it tells the photographs and the picture tool. No change needed.
- Checks run again on both files after these edits: gone words, words that must be there, no entry number, no working-paper name, no template mark, no nested list.

## C145

Added 6:44 AM MT. Line counts unchanged: Swamp 382, Desert 358.

- C145, applied, Swamp, Rooms that break, the named fallback: "fewer, larger pieces and more spray and stone dust; cut away in the film." Changed through the template; the Desert's line still reads "more dust" and its file is not changed by this entry.
- Checked after the edit: no entry number and no template mark in either file.

## C150 (closing fix from the verification read)

Added 6:58 AM MT, Dec 2, 2026. Line counts unchanged: Swamp 382, Desert 358.

- C150, applied, Desert, Light and the carried light, the bullet "Planned, the fixed light" (line 171): the sentence now ends "and ends as its picture shows it, the gallery excepted: `S08` and `LOOK` show six of its sixteen torches lit, and the performer's path lights eight (`world/layout.json`, `on_planned_path`)." The sentence after it on the sixteen torches and settled point SP18 stays.
- Checked against `world/layout.json`, area 7: sixteen fire points, eight with `on_planned_path` true (left 2, 4, 6 and 8; right 3, 5, 7 and 9). No disagreement.
- Changed through the template and built again; the bullet was read back. The Swamp's file is byte for byte as it was before this entry. No commit, no push.
