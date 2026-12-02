# Verification read: Desert Tomb Expedition, world reviewer

79 changed places read (config 26, 02 7, 03 21, 04 2, 05 18, 06 5). Findings: 2, both SMALL. Nothing that must be fixed before the push.

Written 6:50 AM MT, Dec 2, 2026. Read against C109 to C146, world/layout.json and world/inventory.json. Nothing was edited.

## Findings

1. SMALL. kit/03-METHOD.md, line 171 (a sentence this round did not change).
- As it stands: "A fire's stored light comes up when the torch touches that fire, so a room is lit one fire at a time and ends as its picture shows it."
- What it now disagrees with: the changed sentences of kit/02-SUBJECT.md line 170 and kit/04-LOOK.md line 64 (C129). They say `S08` and `LOOK` show six burning, on pillars 2, 3 and 4 of both sides, and that the performer's path lights left 2, right 3, left 4, right 5, left 6, right 7, left 8 and right 9.
- The source's own figure, MEASURED from world/layout.json, area 7, path: the stops light left 2, right 3, left 4, right 5, left 6, right 7, left 8, right 9. Right 2, left 3 and right 4 are never lit on the path, so the gallery does not end "as its picture shows it" in the film's take.
- Why only small: "The other eight may be lit" (02, line 170) and "A still's take need not be the film's take" cover the two stills. A builder could still read line 171 as a rule for the film. A few words would close it, for example "ends as its picture shows it, the gallery excepted (kit/02-SUBJECT.md, Light by area)".

2. SMALL. config/showcase.json line 281, kit/02-SUBJECT.md line 500, kit/04-LOOK.md line 64 (C141's sentence, applied word for word).
- As it stands: "... at the flame of the torch as a walker standing at the camera's place in plan holds it, in the hand `hands.items` gives for the torch, lifted to light the way."
- What it leaves open, MEASURED in the config: `hands.items`, torch, `hand` is "other", and `hands.note` says "main is the walker's stronger hand, other is the one left". No file of the kit says which side the stronger hand is (searched all of kit/ and AGENTS.md for "right hand", "left hand": no line). So the side of the camera the flame sits on is the builder's pick.
- Why only small: the same sentence has the builder record the place of the light in kit/PROGRESS.md, so the pick is logged. The ruling's words are kept exactly; this is a gap in the ruling, not a fault of the writer.

## File by file

- config/showcase.json: finding 2 only; nothing else found.
- kit/02-SUBJECT.md: finding 2 only; nothing else found.
- kit/03-METHOD.md: finding 1 only; nothing else found.
- kit/04-LOOK.md: finding 2 only; nothing else found.
- kit/05-ARCHITECTURE.md: nothing found.
- kit/06-ASSETS.md: nothing found.

## The Desert-only rulings, one line each

- C111, MEASURED: `messages.wayForward` is the ruling's sentence, character for character. 02 line 342 carries it in its own form. 03 line 282 says the same. The torch's `ridesAt` in the config is "an iron holder ... one at the door seal", so 05 line 281 ("in a hand or in the place where it rides") agrees.
- C129, MEASURED from the layout, area 7, fires: the torches on pillars 2, 3 and 4 are at z -77.35, -80.85 and -84.35 on both sides (x -3.4 and 3.4); sixteen fire points in all, so "the other ten are dark" adds up. 03 line 175 is the ruling's sentence. Config line 281, 02 lines 170 and 500, 04 line 64 agree with each other.
- C132 with C138, MEASURED from the layout's solids: left 1 to left 4 are King 1, King 6, King 3, King 4; right 1 to right 4 are King 7, King 2, King 8, King 5 ("probably" stands on right 4 only). King 3 at left 3 carries `tilt_z_deg` 18.0. Left 5 to 8 and right 5 to 8 read "design not determined". 02 lines 80 and 469 say exactly this. No line of my six files still says "pillars 1 to 4" or "fourth pillars" of the kings.
- C141, MEASURED: the ruling's sentence stands word for word in the config, 02 and 04. C129's older words ("where it rides on a walker") are in none of my six files.
- C142: its files are 07 and 08, not mine. My files do not contradict it. MEASURED: the path point [2.6, -3.5, -94.85] carries the note "The scorpion comes out from the end bay about here"; 02 line 80 and 04 line 64 agree.
- C144, MEASURED: row 1 of `method.unknowns` reads "(rubble, loose rocks, drifted sand, clay jars)". Each is in world/inventory.json (rubble 5 lines, loose rock 2, drifted sand 4, clay jar 3). "shards" and "bones" are in none of my six files. 03 line 111's longer list (pebbles, cobwebs, flaked plaster added) is also all in the inventory.

## Other things checked

- C113, MEASURED from the layout's paths: way in 239.6 m and 210 s of stops (184 s walking at 1.3 m/s, 394 s); escape 142.5 m and 10 s of stops (110 s walking, 120 s; 55 s running, 65 s). 294 s walking and 220 s stops make 514 s; 86 s and 141 s short of 600 s. Config line 672 and 02 line 22 carry these figures. The eleventh row of `method.unknowns` is there (11 rows) with the Desert's own list, and "the eight gallery torches off the performer's path" is right (sixteen less the eight on the path).
- C114 with C146, MEASURED: `hold` sits right after `plan`; `hold.note` is the ruling's text with C146's sentence, and does not call the kit a draft; six slots in the config. 05 names `hold.liftedWords` in the startup failures and has the `hold` row.
- C116, C117, MEASURED: `soundModelWords`, `heldForNotes`, row 1 of `order` and stop 2's `shows` are the rulings' sentences. "Not picked yet." is left in `quality.pickedOn`, kit/CLOCK.json and one line of 05 only. No wording in which a row of buying waits on Brandon is left in my six files. 2,000 is no longer a live number.
- C118, C119, C121, C122, C126, C130, MEASURED in the config: SP2 "the rising sand"; row 6 and row 7 as ruled; row 1's early test and fallback as ruled; `repo.sharedRulesNote` begins as ruled; World Labs Atlas named in `sceneryNote` and row 2, no picture-to-model service named; `review.note` and `performer.motionTest` as ruled.
- C110, C120, C123, C124, C125, C127, C134, C135, STATED (read in the changed sentences, not measured against a source): applied in 03, 04, 05 and 06 in the rulings' words. For C125, MEASURED: the ElevenLabs research file holds no line on terms or licence, so "UNKNOWN: read in Phase 0" for ElevenLabs is right.
- Brandon's hold, his last look, his four numbers, spend and sign-up: no changed sentence weakens them. The hold has its slot and the start fails without his words. The sound model and the credits kept for notes are the manager's by ruling (C116, C117), and he may overrule by ear. A new room or a changed route stays his.
- Entry numbers, working papers, reviewers, builder reads, Partner as a source: none in my six files (MEASURED by search; "C02" at config line 949 and 02 line 123 is a sound cue). The checker prints PROBLEMS: 0.
