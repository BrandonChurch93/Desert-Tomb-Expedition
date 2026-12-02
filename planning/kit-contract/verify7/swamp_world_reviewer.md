# Swamp Temple Expedition: verification read before the push, world reviewer

Written 6:53 AM MT, Dec 2, 2026. Started 6:46 AM MT.

I read 90 changed places in my six files (config 27, 02 4, 03 28, 04 6, 05 20, 06 5). Findings: 1, marked SMALL. Nothing must be fixed before the push.

## The one finding

- SMALL. Which side the alligator's line shows on, from the two still cameras.
- Where: `config/showcase.json` line 358 (`views`, `alligator.test`, `note`); `kit/04-LOOK.md` lines 62 and 64; the same words stand in `kit/02-SUBJECT.md` line 504.
- The sentences as they stand. Config: "Not the camera of S02: from that camera the alligator's line is hidden under the planks where it passes the deck, and shows only off to the right of the deck." 04 line 64: "is hidden under the planks where it passes the deck, and shows only off to the right of the deck." 04 line 62: "the line shows from `LOOK` for x from about 1.0 to 3.5 and from `S02` for x from about 0.9 to 3.2, so it is whole in neither".
- The kit carries the ruling's own sentence word for word, so the ruling is applied. The disagreement is with `world/layout.json`.
- MEASURED from the layout (the alligator's `line`, the two cameras with their `look_at` and `vfov_deg`, frames of 16 to 9, the solids of the landing, the boardwalk and the crossing): the line also shows left of the deck, before it passes under the deck's end. From the camera of `S02` it shows for x from about -1.6 (the frame's left edge) to -1.2, at z 39.8 to 39.7. From the camera of `LOOK` it shows for x from about -3.0 (the frame's left edge) to -0.95, at z 40.1 to 39.7. Nothing in the layout stands between those stretches and either camera.
- The right-hand figures hold. MEASURED: from `S02` the line shows for x 0.86 to 3.34 (kit: about 0.9 to 3.2); from `LOOK` the deck stops hiding it at x 1.03 and the near trunk right of the break hides it from x 3.34, with the frame's edge at 3.67 (kit: about 1.0 to 3.5). From `LOOK` a thin strip between x 1.0 and 2.0 lies behind the fallen branch, which is 0.12 m thick.
- Why SMALL: no step fails. The line is still whole in neither camera, the reason for a separate `alligator.test` view stands, the tick is picked after the alligator has passed the deck's end, and 04 line 62 already tells the builder to check these figures in the scene and log what it finds.
- How I measured, so the figures are not read as finer than they are: straight sight lines; the solids taken as boxes square to the axes (the fallen branch is turned 20 degrees in the layout); the alligator taken as its line with no width (its box is 0.9 m wide and 3.8 m long, so the animal itself would show a little more than the line).

## File by file

- `config/showcase.json`: nothing besides the finding above.
- `kit/02-SUBJECT.md`: nothing in its four changed places. Line 504 carries the same words as the finding but was not among them.
- `kit/03-METHOD.md`: nothing found.
- `kit/04-LOOK.md`: nothing besides the finding above.
- `kit/05-ARCHITECTURE.md`: nothing found.
- `kit/06-ASSETS.md`: nothing found.

## What I checked against a source (MEASURED)

- The layout's and the inventory's checksums equal the config's.
- The route and its times, from the layout's path points: way in 138.9 m; escape on foot 72.6 m; whole 211.5 m; side room 8.2 m. Planned stops: 163 s in all, 10 s of it in the side room, so 142 s on the way in and 11 s in the escape (2 s at the round door, 3 s into the boat, 6 s for the last look back, which lies after the boat's start). 215 s of walking and wading plus 153 s of stops is 368 s, which is 232 s short of 10 minutes. The config, 03 and 05 say the same.
- "At walking and wading speed": no changed sentence in the six files says "at walking speed" alone.
- The sun-shaft points: the layout's `fires` lists hold eight (the boardwalk 1, the log run 1, the hall of roots 3, the flooded room 1, the side room 1, the heart 1; none in the landing, the crossing, the causeway, the gate or the escape). The gap high in the right wall of the hall is at [2.9, 5.4, -17.5] with its patch near (0.6, 0, -17.5), a fall of 66.9 degrees. The sun stands at 15 degrees on arrival. The config's row 12, 03, 04 and 05 agree.
- The look sample's figures in 04 line 62 and the config: cameras at [0.508, 0.55, 42.6] and [-0.032, 0.55, 46.0]; deck top at y -0.7, so both are 1.25 m over it; the deck ends at z 40; the vine curtain at z 44.5; the 8 s stop at [0, -0.7, 40.6]; the deck's end hides the water nearer than z 38.96 from `S02` and z 37.6 from `LOOK`; the line crosses the deck's width at z 39.32 to 39.63 and the axis at z 39.47, half a metre past the deck's end; the last point of the line is [7, -1.2, 28.5], and from `LOOK` that last leg is behind the near trunk right of the break or out of frame.
- The config holds every key the changed sentences name, and `method.unknowns` has 12 rows, with the length of the play as the eleventh and the fog with sun shafts as the twelfth. The other kit files that count the rows (07, 08, PROGRESS) say eleventh and twelfth too.
- The things named in the fallback for a short play are in the layout or the inventory: the murals, the causeway heads, the head under the water in the flooded room, the skeleton and the journal in the side room, loose stones, the tree of the heart.
- The ElevenLabs line in 06 ("UNKNOWN: read in Phase 0."): the planning paper on ElevenLabs models and prices says nothing of terms, licence or commercial use (searched for those words; no line found), so the line is right as it stands.
- Searches of the six files: no entry number, no name of a working paper, no reviewer, builder read or Partner as a source. The one "reviewer" is the `pack` command's own row in 05. None of the withdrawn wordings is left ("without stopping to look", "the shortest a full pass can be", "torch near", "water or sand", "more dust", "one sun-shaft point", "asked together", "World Labs" without "Atlas"). "Not picked yet." stands once each in the config, `kit/CLOCK.json` and 05.
- Brandon's look pick is quoted the same, with the same time, in the config, 03 and 04.

## What I only read (STATED)

- Every other changed place, read against the rulings from the first of this round to the last: where a ruling gives a sentence in quotation marks, the kit's sentence is that sentence. This covers `hold.note` in its corrected form, the review stops and their note, the motion clip's loose stone, the far parts of the causeway and the gate and whose folders they are, the fallback "Fewer, larger pieces and more spray and stone dust; cut away in the film", the World Labs Atlas terms line, and the cap and sound-model words.
- Nothing I read weakens Brandon's hold on the final plan, his last look at the pictures, his four numbers, or any spend or sign-up, and no changed sentence asks him two things in one message.
- The loose stone of the motion clip: the layout draws no stone on the boardwalk and the inventory lists loose stones under the flooded room, not pictured. 02 already has stones to pick up in every area, so I do not count this as a disagreement.

## What I could not check

- No picture was opened, as ruled, so nothing here rests on what a picture shows.
- The Atlas terms address and section numbers in 06: no web reading is allowed, so I read them only against the ruling.
- I did not read the kit files outside my six, except to count the unknown rows and to find where the finding's words recur.
