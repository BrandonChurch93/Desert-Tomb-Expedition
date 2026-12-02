# Fifth check: Desert Tomb Expedition, the world

Reviewer: desert_world_reviewer. Started 2:35 AM MT, written 2:41 AM MT, Dec 2, 2026.
Draft read: planning/kit-draft/ of Desert-Tomb-Expedition, as it stood at that time. No draft file was edited.

Counts: 21 old findings, 21 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED. 5 new findings: 0 STOPS A BUILD, 1 MISLEADS, 4 WORDING.

## Old findings

1. FIXED. kit/02-SUBJECT.md line 63.
2. FIXED. config/showcase.json hands.items.torch.ridesAt and hands.bothHandsFree; kit/02-SUBJECT.md lines 258 to 264; kit/03-METHOD.md line 249; kit/06-ASSETS.md line 104.
3. FIXED. config/showcase.json hands.items.key.ridesAt; kit/02-SUBJECT.md lines 244, 269, 374; kit/03-METHOD.md line 249; kit/05-ARCHITECTURE.md line 111.
4. FIXED. kit/02-SUBJECT.md lines 293, 309, 322; config danger.note; kit/07-QUALITY-BAR.md line 52; kit/09-QA-GAUNTLET.md line 36.
5. FIXED. config creatures.scorpion.does[0]; kit/02-SUBJECT.md lines 66, 121.
6. FIXED. kit/04-LOOK.md line 54; kit/02-SUBJECT.md lines 153, 159.
7. FIXED. kit/04-LOOK.md line 56; kit/02-SUBJECT.md lines 152, 155, 159, 466.
8. FIXED. kit/02-SUBJECT.md lines 154, 466.
9. FIXED. kit/02-SUBJECT.md lines 102, 295 to 299, 520; config settled SP12 and danger.causes (six rooms and the span). One point of the six is wrong: see N1.
10. FIXED. kit/02-SUBJECT.md line 326; config danger.note; kit/08-BUILD-ORDER.md line 148.
11. FIXED. config views.hands.test; kit/07-QUALITY-BAR.md lines 152, 156; kit/02-SUBJECT.md line 494; kit/08-BUILD-ORDER.md line 127.
12. FIXED. kit/02-SUBJECT.md lines 7, 505; kit/06-ASSETS.md line 79; kit/07-QUALITY-BAR.md line 325. The nine points named match the nine whose from field in the config speaks of a pending picture.
13. FIXED. kit/02-SUBJECT.md lines 341 to 342; kit/07-QUALITY-BAR.md line 54; kit/09-QA-GAUNTLET.md line 39; config messages.items[].returnsTo, messages.neededLater[].returnsTo, messages.neededLaterNote.
14. FIXED. config units.hands.what.
15. FIXED. kit/02-SUBJECT.md line 105.
16. FIXED. kit/02-SUBJECT.md lines 474, 521, 523, 524.
17. FIXED. config hands.items.mask.hand.
18. FIXED. kit/07-QUALITY-BAR.md line 325; config settled, the layout entry.
19. FIXED. kit/07-QUALITY-BAR.md line 23.
20. FIXED. kit/02-SUBJECT.md lines 62, 65, 150.
21. FIXED. kit/02-SUBJECT.md line 7; kit/04-LOOK.md line 54; kit/07-QUALITY-BAR.md line 150.

## New findings

N1. MISLEADS. The key room's set-back point in the escape lies inside the gallery.
- Files and lines: kit/02-SUBJECT.md line 297; config/showcase.json line 735 (danger.causes, "the rising sand in the escape: the key room"); world/layout.json, areas 6 and 7.
- The two texts: the kit says "Its far door, on the gallery side: [0, -3.5, -71.0]". The layout gives the key room bounds z -70 to -66 and the gallery bounds z -104.5 to -70.2, with the gallery's own door at z -70.2. So z -71.0 is 0.8 m inside the gallery.
- The other five escape points all sit on the edge of their own room (-104.5, -65.0, -53.0, -28.0, and the sarcophagus inside the burial chamber). This is the only one that does not.
- What a builder would do wrong: a program that tells the room from where the walker stands puts a walker set back for the key room in the gallery. If he then stops, the gallery's sand catches him and sends him to [0, -3.5, -104.5], 33.5 m back the way he came. The set-back test of kit/07-QUALITY-BAR.md line 52 and kit/09-QA-GAUNTLET.md line 36 says he goes back "to the door he came into that room by", and reads the point from danger.causes, so the test passes on the wrong point.
- Not checked: whether the builder's program tells the room from position or from the last door crossed. No file says which.
- A point just inside the room (the layout's far door is at z -70.0) would end it, or one line saying which room a walker at a point belongs to. That is the manager's to rule.

N2. WORDING. The slow walker of the escape test has three different speeds.
- Files and lines: kit/05-ARCHITECTURE.md line 279; kit/03-METHOD.md line 216; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md line 148 and kit/09-QA-GAUNTLET.md line 36 give no speed.
- The texts: 05 says "at a quarter of the speed the config gives for where he is (`walk.walkSpeedMps`)". 03 says "at a slow walk". 07 says "more slowly than the layout's speeds".
- Ruling C68 says 05 uses the words 09 and 03 now use. They do not use them.
- Also in 05: "for where he is" reads as a speed for each place, and the config holds one walking speed (walk.walkSpeedMps, 1.3) and one running speed.
- What a builder would do wrong: write three test lists at three speeds, or pass 07's test at a speed just under 1.3 m a second, which does not test the rule "however slowly he goes".

N3. WORDING. Four places still say every unit is shown beside its picture at Review stop 3.
- Files and lines: kit/10-KICKOFF.md line 79; kit/09-QA-GAUNTLET.md line 59; kit/07-QUALITY-BAR.md line 95; kit/PROGRESS.md line 48. Against kit/08-BUILD-ORDER.md line 205 and config review.stops, stop 3.
- The texts: the four say "a still of every unit beside its picture" (or "every unit beside its picture"). 08 and the config say a unit with no picture at its camera, scorpion and hands, "is shown as its still beside its look targets", "not as a camera match".
- Ruling C72 names only 08 as its file, so the four may stand by that ruling. I report it because the kickoff line is the one Brandon reads, and the gauntlet line is a check a builder ticks.
- What a builder would do wrong: tick the gauntlet line with two units that have no picture, or tell Brandon to expect a picture beside the scorpion that is not a camera match.

N4. WORDING. kit/05-ARCHITECTURE.md line 113 says a catch changes one thing; kit/02-SUBJECT.md says it changes more.
- The texts: 05 says a catch "changes the state in one way only: the picture flashes ... and the walker stands at the set-back point". 02 line 121 says after the scorpion's strike "the scorpion is whole again, back in the dark end bay", "Hits landed before do not count". 02 lines 298 to 299 say "with the bridge whole again". 09 line 36 says the key room is "as the walker first found it and the key back on the pedestal".
- 05 does point to 02 in its next sentence, so a careful builder is not misled. One who writes the state code from 05 alone moves the walker and puts nothing back.

N5. WORDING. After a set-back on the bridge in the escape, no file says whether the fallen blades are back.
- Files and lines: kit/02-SUBJECT.md lines 298 to 299 and config danger.causes say "with the bridge whole again". kit/08-BUILD-ORDER.md line 148 says "the four blades falling into the shaft before he reaches each".
- I searched 02 to 09 and the config for a line on the blades after a set-back and found none.
- What a builder would do wrong: nothing that fails a check. He decides alone whether the blades hang again and fall again, and it is not in the list of things the builder decides and logs.

## Where check_kits.py is blind

I ran it: PROBLEMS: 0. I read its nine checks. It tests that the JSON files parse, the hashes, a list of banned words, the slot counts for each file, that config keys cited in backticks exist, that a view with beside "none" has look targets that are known ids, the opening words of three text keys, that cited planning paths exist, and private strings.

- It does not test any number written in a kit file against world/layout.json, world/inventory.json or sound/cues.json. N1 is of this kind.
- It does not test that a set-back point lies in the room it is named for.
- It does not compare one fact stated in two files. N2, N3 and N4 are of this kind.
- It does not test that a cue id or a view name written in a kit file exists.
- It tests that lookTargets name known ids, not that the kit files name the same targets as the config. I read those by hand and they agree.
- Of the five ElevenLabs keys it tests only the opening words of capWords and soundModelWords and that cap is an open slot. It does not test heldForNotes or soundModel.
- It counts the slots in each file but does not test that the four in the kickoff are four of the config's five.

## What I did not check

- No picture was opened, by the rule of this review. Anything that depends on what a picture shows is taken from the layout's and the kit's words.
- I did not re-measure every length in the Route table of kit/02-SUBJECT.md in this check. I re-read the ones my old findings touched, the tomb doorway (1.2 by 3.2, matches the layout) and the six escape points.
- I did not check the seconds of the key room in the film; the kit leaves them to the cue sheet of Phase 1.
- The slots: the script reports 5 in the config, 4 in the kickoff, 1 in kit/CLOCK.json and 2 in README.md at the draft's root. README.md is outside AGENTS.md, kit/ and config/, so this fits the rule; I did not read which two they are.
- What Brandon hears, the five ElevenLabs keys, returnsTo and the look targets: read across the files named in VERIFY-5 and found to agree. Nothing to report.
