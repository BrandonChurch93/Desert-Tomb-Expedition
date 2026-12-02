# kit_quality_writer: report of round seven (closing)
I own `kit/07-QUALITY-BAR.md` and `kit/09-QA-GAUNTLET.md`, each in both clones (<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/ and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/).

## Report sent 6:40 AM MT, Dec 2

kit_quality_writer, seventh round. Started 6:29 AM MT, done 6:40 AM MT (sandbox clock, Dec 2, 2026). All changes went into the templates and facts and the four files were built again; nothing was edited by hand. No commit, no push, no paid call, no account, no picture.

FILES CHANGED (lines before, after; lines changed, numbers as they now stand)
- Swamp kit/07-QUALITY-BAR.md: 349, 351. Lines 40, 51, 77, 92, 101, 109, 129, 130 (new), 160, 164, 188 (new), 207, 208, 342, 347.
- Desert kit/07-QUALITY-BAR.md: 347, 349. Lines 41, 52, 55, 78, 93, 102, 110, 130, 131 (new), 161, 185 (new), 204, 205, 340, 345.
- Swamp kit/09-QA-GAUNTLET.md: 134, 134. Lines 18, 36, 51, 92, 102, 103, 131.
- Desert kit/09-QA-GAUNTLET.md: 135, 135. Lines 18, 32, 52, 93, 103, 104, 132.

ENTRIES OF MY PART
1. C109: applied. Swamp 07, the set-back row (51): the lists "reach the end of the corridor's walls (z -1.0) at places 0.1 m apart across its width and, from there, head for" the last gap.
2. C110: applied. 07, the set-back row, both (Swamp 51, Desert 52), the sentence on the doorway lists: "and the room of that point is as it stood". Swamp 09, row 7 (36): the same words.
3. C111: applied. Desert 07, the way-forward row (55): the fault reads "is neither in a hand nor in the place where it rides"; the row gains one list (the torch in the iron holder at the door seal while both hands turn the disc; the disc turns, no words show for the torch) and one fault for it. Desert 09, row 3 (32): the same words, and the sentence that the torch standing in that holder is with the walker.
4. C113: applied. 07, the row on the length of the play (Swamp 77, Desert 78): the new label for `walk.measured`, the project's split and shortfall, the eleventh row of `method.unknowns` named by its words, and the one sentence on a short play. 09, row 22 (Swamp 51, Desert 52): the one sentence. "A short play holds no gate" stays in both.
5. C114: applied. 09 (Swamp 131, Desert 132): "The five slots a start needs", with `hold.liftedWords` first among them.
6. C116 and C117: applied. 07, Sound checks (Swamp 101 and 109, Desert 102 and 110) and the cap under Other limits Brandon gave (Swamp 342, Desert 340); 09, the ledger line (Swamp 92, Desert 93). The sound model is the manager's pick (Dec 2, 2026); the model test is bought first and the rows after it follow at once on `elevenlabs.soundModel`; the clips go to Brandon once, marked A and B, not on the `Decision needed:` line; a paid call needs "the cap and the credits kept for his notes, each a number". "Not picked yet" is gone from all four files. No file of mine prints 2,000.
7. C119: applied. 07, Until the sets exist, a new bullet after the one on the scale (Swamp 188, Desert 185), two sentences.
8. C120: applied. 07, the parked unit (Swamp 208, Desert 205): one line in the status, the question on a `FOR THE MANAGER:` line and not on `Decision needed:`, Brandon asked once for all parked units at Review stop 3 or at the quality check, with the sentence on the departure from rule 17 as the manager's call. 09 (18): the `probe` sentence as given.
9. C124 (h): applied. 09, The card (Swamp 102 and 103, Desert 103 and 104).
10. C126: applied. 07, the Stand-ins row (Swamp 40, Desert 41): "while a stand-in is left in the look-sample unit or shows in anything the stop shows". Swamp: the far things of `causeway` and `gate` built in Phase 3 by the quality team, when each is `built`, and the alligator shown. Desert: the scorpion not shown. Both: the hands and tools of the human-motion clip; a status may show a stand-in, a review stop never.
11. C129: applied. 07, Judged views (Swamp 129 and 130, Desert 130 and 131): one tick, no hands or tools drawn, where the carried light is placed, the tick and the light recorded, and the project's state. Desert carries "six torches".

NUMBERS AND NAMES AGAINST THE SOURCES
- No entry disagreed with a source.
- Checked against `world/layout.json` and `walk.measured`: Swamp 368 s as 215 s and 153 s (the layout's stops sum to 163 s with the side room's 10 s), about 232 s short; Desert 514 s as 294 s and 220 s, 459 s with the escape run, about 86 s and about 141 s short.
- Checked against the Swamp layout: the corridor's walls end at z -1.0; the cameras of `S02` and `LOOK`, 1.25 m over the deck; the deck's end at z 40; the curtain at z 44.5; the 8 s stop; the alligator's line crossing the deck's width at z 39.3 to 39.6; the water hidden nearer than about z 39.0 and z 37.6.
- Checked against the Desert layout: sixteen fire points; pillars 2, 3 and 4 at z -77.35, -80.85 and -84.35; the order in which the performer's path lights the torches.
- Not checked by me, written as the entry gives them and labelled MEASURED by the manager: the x ranges over which the alligator's line shows from each camera (I checked only the frame edge of `LOOK`, near x 3.5), the near right trunk, and the fire points laid beside `S08`.
- The config writer's keys were in place when I finished and agree: `hold.liftedWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModelWords`, the eleventh row of `method.unknowns`, the Desert's `messages.wayForward`, stop 2's `shows`.

MY OWN CALLS
1. C126 beyond the Stand-ins row: the Phase 3 line under Deliverable checks gains "No stand-in shows in any of them", and the bullet "A place is never a stand-in in anything Brandon is asked to judge" gains the two sentences `AGENTS.md` now has.
2. C120: "Rules 16 and 17 run as written" stood in two places (Until the sets exist; The plateau rule). Both now read "but for one thing in rule 17: when Brandon is asked".
3. C117: the cap bullet names the two limits as `heldForNotesNote` has them (rows 1 to 5, the cap less `elevenlabs.heldForNotes`; row 7, the cap).
4. C114 and C117 together: the start line of 09 also asks for `elevenlabs.heldForNotes` as a number where the cap is one.
5. C129, Swamp: the bullet on `alligator.test` said the line is "hidden under the planks" from the camera of `S02`. It now says so only for where the line passes the deck, and that the rest shows off to the right, so that it does not contradict the entry's figures.
6. C129: "the planner's call, Dec 1, 2026" stays on the same tick; the rest is the manager's call (Dec 2, 2026). 07 carries the full state with the manager's figures, as `kit/04-LOOK.md` does.
7. C111 is the Desert's. The Swamp's 07 and 09 still say the curtain cannot be cut "while the machete or the lantern is not with the walker"; the gone-word is listed for the Desert only.
8. C124 (h) cites `kit/shared/HOUSE-RULES.md`, Portfolio Live link.
9. 09 names Partner once, both projects (Swamp 104, Desert 105): the portfolio package is copied to the manager and Partner, as the house rule and `kit/08-BUILD-ORDER.md`, Phase 7, have it. It is the role in the build, not a source of the kit, so I left it. Say so if it should go.

PLACES IN OTHER WRITERS' FILES
- Swamp config, `views`, `alligator.test`, `note`: "from that camera the alligator's line is hidden under the planks". By the entry's figures the line shows from the camera of `S02` for x from about 0.9 to 3.2. See my call 5.
- Desert, a question and not a change: the Stand-ins row says stop 1 does not show the scorpion, and `kit/08-BUILD-ORDER.md`, Phase 3, says it is still in its end bay. The unit's clip follows the performer's path through the gallery. If that clip runs on to where the scorpion comes out, stop 1 would show it. I wrote nothing on where the clip ends; it is for the build-order writer or the manager to say.

NOT DONE
- Nothing. The gone-words of this round and of the earlier rounds are absent from all four files; the words that must be there are there ("planned stops", "takes the named fallback of", `hold.liftedWords`, "six torches"); no entry number, no working-paper name, no slot, no italics, no nested list.

## C140 to C142

Added 6:44 AM MT, Dec 2, after the manager's mail of 6:43 AM MT. All three went in through the templates and facts; the four files were built again. Line counts do not change: Swamp 07 351, Desert 07 349, Swamp 09 134, Desert 09 135. The 09 files are unchanged by these entries.

ENTRIES
1. C140: applied. Swamp 07, the row on the length of the play (77): "the layout's route at walking and wading speed with the layout maker's planned stops and nothing more". The Desert (78) keeps "at walking speed". No other line of my files carries the sentence.
2. C141: applied. Desert 07, Judged views (130): the sentence on the carried light as the entry gives it, word for word. The rest of the bullet stands. The Swamp (129) keeps the earlier words.
3. C142: applied. Desert 07, the Stand-ins row (41), right after "the stop does not show the scorpion (Judged views)": the entry's sentence, word for word, marked the manager's call (Dec 2, 2026).

NUMBERS AND NAMES AGAINST THE SOURCES
- No entry disagreed with a source.
- C142, checked in `world/layout.json`, area 7: the path enters at [0.0, -3.5, -71.0]; its eighth point is [2.6, -3.5, -94.85], with the note "Light the torch on the right pillar 7. 2 s CHOSEN. The scorpion comes out from the end bay about here."
- C141, checked in the Desert config: `hands.items`, torch, `hand` is "other", and its `ridesAt` ends "it has no place on the walker".
- When I read it, the Desert config's note of `gallery.look` still had the earlier words on the carried light; that edit is the config writer's.

MY OWN CALL
- C142: the row said "the stop does not show the scorpion, which is still in its end bay and not seen (Judged views)". The entry's sentence says the same of the end bay, so the row now reads "the stop does not show the scorpion (Judged views)." and then the entry's sentence, so that it is told once.

CHECKS
- The gone-words of all rounds are absent, the must-be-there words are present, no entry number, no working-paper name, no slot, no italics, no nested list.

NOT DONE
- Nothing. No commit, no push, no paid call, no account, no picture.

## C148 (closing fix from the verification read)

Added 6:58 AM MT, Dec 2, after the manager's mail of 6:58 AM MT. Through the facts of the generator; the file was built again. Only the Swamp's `kit/07-QUALITY-BAR.md` changed (351 lines before and after, lines 130 and 160). The Desert's 07 and both 09 files came out byte for byte the same.

ENTRY
1. C148, place 1: applied. Swamp 07, Judged views, the bullet "The state at that tick, in this project." (130): the new words on where the line shows from `LOOK` and from `S02`, as given. The words before and after stand.
2. C148, place 2: applied. Swamp 07, the bullet on `alligator.test` (160): "and shows only to the left and to the right of the deck, never whole". The bracket after it stands.
3. "has passed the deck's end and glides off to the right of the deck" is left as it was.

NUMBERS AGAINST THE SOURCE
- No disagreement. I ran the manager's program on `world/layout.json` (boxes turned as the layout gives them). It gives, from `S02`, x -1.62 to -1.19 and 0.83 to 3.43, and from `LOOK`, x -2.99 to -2.32 and 1.01 to 3.49: the entry's figures, rounded.
- One thing the same run shows, which the bullet does not tell and which I did not add: on the line's last leg, far from the deck, a short stretch (x about 7.3 to 7.0, z about 30.1 to 28.7) shows from the camera of `S02`. The bullet's words on the last leg speak of `LOOK` only, and "near the deck" keeps the new figures true.

CHECKS
- Both bullets read back. "only off to the right" and "about 0.9 to 3.2" are in none of my four files. The checks of all rounds are clear.

NOT DONE
- Nothing. No commit, no push.
