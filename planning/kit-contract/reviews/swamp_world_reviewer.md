World review, Swamp Temple Expedition kit draft. Read-only; nothing edited, no pictures opened (sizes read from file headers only).

Note on evidence: items 2, 4, 5, 6, 8 and 9 were re-run against the data in the last ten minutes. The others marked MEASURED were checked earlier in this sitting and the line numbers come from my notes; I did not re-run them before sending. Paths are under planning/kit-draft/.

Findings, most serious first

1. HIGH, MEASURED. Escape set-back point puts a caught walker ahead, not back. world/layout.json area 9 obstacle start_point [0, 0, -28.6] (top of the flooded-room stair) is the ninth point of the escape path. kit/02-SUBJECT.md L83, L260, L271, config danger cause 4 and kit/07-QUALITY-BAR.md L51 all repeat it. A walker caught in the heart or in the chest-deep flooded room is before that point, so the set-back moves him forward, against SP2 ("the start of that one obstacle"). No file says where the water can catch him. Fix: the manager rules either one point at the idol or one point per room, and says in which rooms the water can catch.

2. HIGH, MEASURED. config/showcase.json L335-342 `alligator.test` has `beside: ["S02","T-F"]`; L359-365 `hands.test` has `beside: ["T-A","T-B"]`. Contract section 6 (L169-170) and 07 L153 say no picture is taken at the alligator camera and S02/T-F are look targets only. Every other view uses `beside` for the one picture the still sits next to, and `formats.note` says a still beside a picture takes that picture's camera field of view (S02 is 42.72) and that picture's size. Neither view states `fovDegrees` or `format` (spider.walker does). Fix: `beside: "none"`, a new `lookTargets` list, and `fovDegrees: formats.captureFovDegrees`, `format: formats.sceneStill` on both.

3. HIGH, MEASURED. How many alligators in the escape. 02 L41 "There is one big alligator"; 02 L118 "alligators (more than one) in area 9"; config L915 `howMany` "one in areas 1, 2 and 2a; more than one in the escape"; layout area 9 has one box named "Alligators scattering from the wave" with the note "two pairs of eyes and 3 or 4 dark shapes"; 02 L414 point 18 (shapes are alligators or logs) has no ruling. Fix: state a number for area 9 and change L41 to match.

4. HIGH, MEASURED. Escape inside light. kit/04-LOOK.md L52 says the inside of the escape is lit by dusk light (the planner's call). 02 L167 (Light by area, row 9) still says "Inside: daylight through the roof hole, pale gold-white" with no ruling. S13, which shows gold daylight, is the target of `escape.test`, and kit/06-ASSETS.md L84 and 02 L499 list S13 as not a target only for camera height. Fix: put the 04 call into 02 row 9, and add "S13 is not a target for the colour of its daylight" to the differences in 06, or reverse the 04 call.

5. MEDIUM, MEASURED. Boardwalk width. 02 L61 "Settled (SP4), from world/layout.json: the boardwalk is 21 m long in all and 1.2 m wide". The layout has the first run (area 1, 6.4 m) at 1.2 wide and the three runs of area 2 (5.192, 3.354, 6.0 m) at 1.4 wide. Length is right (20.95). Fix: "1.2 m wide for the first 6.4 m, 1.4 m from the first bend to the break".

6. MEDIUM, MEASURED. Log set-back distance. 02 L81, L258, config L758 and the layout obstacle note all say "2.2 m before the first log". The layout start_point is [0, 0, -1.2]; log 1 has its centre at z -2.4 and is 1.6 long along the corridor, so its near end is at z -1.6. That is 1.2 m to the centre and 0.4 m to the near end. 2.2 m is the distance from the door (z -0.2), not from the point. The first path stop "Watch the first log" is at z -1.4, beyond the set-back point. Fix: change the words to "1.2 m before the middle of the first log", or move the point to z -0.2.

7. MEDIUM, MEASURED. S13's round door. S13 shows the round door at the end of the hall; the door is at the gate (z 0), behind the S13 camera (z -15.086, looking -z). Only 06 L41, 02 L425 and config keysPending.S13.note say so; the differences lists (06 L84, 02 L499) do not. 02 L66 and 04 L52, L74, L79 ("crescent of glare at the closing door") describe that view as if it were in the hall. Fix: add an S13 line to the differences in 06 and say the glare is seen from the log run.

8. MEDIUM, MEASURED. Spider size. 02 L119 and config creatures.spider give "ESTIMATED 3 to 4 m across the legs, body about 1 m" and say the layout wins; the layout has body 1.2 wide and leg span about 2.6. 02 gives no "Settled (SP4)" figure in that row as it does for the rooms. Fix: add "Settled (SP4): body 1.2 m, span about 2.6 m" to the row and the config.

9. MEDIUM, MEASURED in 02, config, layout; searched 03, 05, 08. The spider after a set-back. 02 L270 "A fight starts again with the creature whole", and what was cut stays cut. The set-back point is the cut webs at z -25.6; the fight is at z -20.5 (layout note); the spider "drops out of the webs when they are cut into". After a set-back the webs are already cut, and no file says where the whole spider starts or what starts it. Fix: one line, for example "it is back up in the webs and drops when the walker steps past z -25.6".

10. MEDIUM, MEASURED. Settled points called pending. 02 L7 ("The settled points, SP1 to SP16, are pending his last look in the same way"), 02 L468 and 06 L76. Contract section 8 says no other point is marked pending; `keysPendingWords` covers pictures only; the config marks only SP3, SP6, SP7, SP8, SP10, SP12, SP14 as resting on pending pictures. Fix: say only those seven rest on pending pictures.

11. MEDIUM, MEASURED. Bats cannot be built. 02 L124 and config L955 give area, size and look as "not settled", and bats are not among the numbered points 02 L435 hands to the builder. Same for "things that brush past under the water" (02 L62, L126). Fix: add both to the builder's points, or give a place.

12. MEDIUM, MEASURED. Fireflies and the light groups. 07 L56 asks that every light belongs to one group of `look.lightGroups` and names fireflies as a light; sun, sky, openings, lantern, dusk do not cover them. 04 L53 says a firefly glows by itself. Fix: say fireflies are glow, not lights, in 07 L56.

13. LOW, MEASURED. 02 L106, row Flash and set-back, lists areas 5, 6, 9 and leaves out 2 and 2a (the fall off the broken end, 02 L257, cue U04). Fix: add 2a.

14. LOW, MEASURED. The layout key `fires` holds only sun shafts (area 5 has one: the hole in the roof). 04 L102 has a `fires` diagnostic "which flames are lit", and 02 L27, L179 list "a fire" among sources, while C38, 02 L175, 04 L54 and 06 L93 say no fire stands anywhere but the lantern. Fix: drop "a fire" from 02 and say what the diagnostic shows in Swamp.

15. LOW, MEASURED. 02 L162 (row 5) still has "Whether the walker changes the small glow: UNKNOWN (not settled)" and L167 "Source of the boat light: UNKNOWN (not settled)" beside the C38 ruling. Fix: delete the old words.

16. LOW, MEASURED. 02 L175 "S06 is a target for the look and not for that small glow" against the C38 wording "look target only for". 04 L54 and 06 L93 agree with 02 in meaning. Fix: one wording in all three.

17. LOW, MEASURED. Config `settled` has a seventeenth entry with id `layout`, not an SP id; contract section 11 has each as {id, point, from} with SP ids. Fix: give it an SP id or move it.

18. LOW, MEASURED. 04 L39 cites "kit/06-ASSETS.md, The pending pictures", a third-level heading not on the citation list of section 18. Fix: cite the listed heading.

19. LOW, STATED. 04 L19 "rules 3-3c" against 02 L336 "rules 3 to 3d" (HOUSE-RULES). I did not open HOUSE-RULES. Fix: one range.

20. LOW, MEASURED. "Approved" used loosely: 04 L18 and 02 L5 "the approved image wins"; 07 L231 "against their approved pictures". 04 L117 and 07 L233 cover it, but only for their own sections. Fix: "the approved or pending picture".

21. LOW, MEASURED. 02 L498-504 says "all nine" differences and lists seven lines (S07, S08, S13 merged). 06 L81-89 has nine, as the layout. Fix: nine lines or "nine, in seven lines".

22. LOW, MEASURED. 02 L60 "boardwalk beyond ESTIMATED 1.2" and L61 "Width ESTIMATED 1.4" stand side by side with no word on which run each means. Covered by the fix to item 5.

Checked and found clean

- Hashes of world/layout.json, world/inventory.json and sound/cues.json match the config and C28/C33.
- All 25 pending pictures and LOOK exist, hashes match the config; 06 tables match keysPending; the unit table in 02 matches config `units` and contract section 6.
- Every view named in 02, 04 and 07 exists in config `views` (14 test views, boardwalk.look, three walker stills, whole.film). hands.test is in the C39 form and alligator.test's camera words in the C28 form in 02, 04, 07 and the config. Low views at 0.28 m agree with the layout.
- Walk numbers recomputed from the layout: way in 129.85 m with 142 s of stops, escape 72.64 m, boat 36.22 m, side room 8.16 m. They match 02, the config and the contract (129.9, 72.6, 36.2, 8.2; 267 s, 95 s, 362 s).
- Danger: four causes, their set-back words and cues (U04, U03, U03, U04; return U05) agree across 02, config, C33, sound/cues.json U03-U05 and the layout start points, apart from items 1 and 6.
- Forecourt 3.4 m deep, door 2.6 m across in a 3.0 m opening, causeway 16 m with six risers above the water, flooded room per SP15: all agree with the layout.
- Light groups agree in 04, config and contract. Settled table SP1-SP16 in 02 matches the config. Views no picture shows: 31.
- The pick-up messages in 02 match config `messages`. No citation of a `tools` config key in the four files (the config has `hands`).
- Owner quotes: every double-quoted owner quote of 12 characters or more in 02, 04, 06, 07 is word for word in section 4 (script). Shorter ones read by eye only.

Not reached

- C18 to C21 of CONTRACT-CHANGES (cut off in my reading).
- 07 outside the Judged views, unit table and measures (the critics sections, read only by search).
- world/inventory.json cross-checks; cue ids other than U01-U05 (bats, snake, alligator cues).
- Review stop 1 and the hands clip; HOUSE-RULES.

World review of Swamp Temple Expedition delivered to the manager.
