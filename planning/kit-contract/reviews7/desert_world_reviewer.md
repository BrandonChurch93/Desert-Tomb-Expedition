# Seventh check: Desert Tomb Expedition, the world

Reviewer: desert_world_reviewer. Started 4:30 AM MT, written 4:34 AM MT, Dec 2, 2026.
Read: the rulings C99 to C108 and the points ruled with no file change, the whole of round6-diff/desert.txt for this half, and the lines round each changed place in the files as they stand. Read-only: no draft, layout or contract file changed, no commit, no push, no paid call.

Counts
- A, my six findings of the sixth check: 6 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED.
- B and C, new findings: STOPS A BUILD 0, MISLEADS 1, WORDING listed 0.
- Wording points not listed: 4.

## A. The findings of the sixth check

- DW6 N1 (two full hands ran in a circle): FIXED. config/showcase.json line 881; kit/02-SUBJECT.md line 347; kit/03-METHOD.md line 266; kit/07-QUALITY-BAR.md line 54; kit/09-QA-GAUNTLET.md line 39; kit/PROGRESS.md line 135.
- DW6 N2 (no words for the brush at the door seal): FIXED. config/showcase.json line 903; kit/02-SUBJECT.md line 342; kit/03-METHOD.md line 265; kit/07-QUALITY-BAR.md line 55; kit/08-BUILD-ORDER.md line 98; kit/09-QA-GAUNTLET.md line 32; kit/PROGRESS.md line 137.
- DW6 N3 (a fall into the open shaft in the escape): FIXED. kit/02-SUBJECT.md line 326; config/showcase.json line 771; kit/03-METHOD.md line 211; kit/05-ARCHITECTURE.md line 280; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md line 148; kit/PROGRESS.md line 133.
- DW6 N4 (which room holds at the start of the escape): FIXED. kit/02-SUBJECT.md line 321; kit/05-ARCHITECTURE.md line 111; config/showcase.json line 771; kit/03-METHOD.md line 211; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md line 148; kit/PROGRESS.md line 133.
- DW6 N5 (the key room's point told as "on the gallery side"): FIXED. kit/02-SUBJECT.md line 297; config/showcase.json line 736; kit/PROGRESS.md line 134.
- DW6 N6 ("It is never drawn."): FIXED. kit/PROGRESS.md line 132.

## B. The entries that reach the Desert world

- C101 (when a room counts, the first room, the obstacle in the escape, the sand of a room behind, the fall, the doorway lists): in every file it names, in the same sense. None.
- C102 (two full hands, no words for a thing out of reach, the shut way forward, the brush): in every file it names, in the same sense. One point at the door seal: DW7 N1.
- C106 (the key room's point by its door; the walker's shape in PROGRESS): in place. None.
- C108 (the settled lines stamped "changed Dec 2, 2026, 4:11 AM MT"): the four Desert lines carry it, kit/PROGRESS.md lines 132 to 135. None.
- C99, C100, C107 are the Swamp's. C103, C104, C105 and the rest of C106 are the process half's.
- The words the sixth fix list says must be gone are gone from this half (MEASURED by search). The hits left are the general lines the list lets stand.

## C. What the sixth round broke

DW7 N1. MISLEADS, low. No file says that the torch standing in its holder at the door seal counts as a thing the walker has, and the round's new sentence on a thing "let go" now meets that gap. MEASURED from the texts, not run. The root is older than this round; the new sentence and the changed check are what make it bite.
- Where: config/showcase.json line 863 (messages.wayForward), line 903 (messages.note) and line 830 (hands.bothHandsFree); kit/02-SUBJECT.md lines 263 and 342; kit/07-QUALITY-BAR.md line 55; kit/09-QA-GAUNTLET.md line 32; kit/08-BUILD-ORDER.md line 98.
- The texts: "The sun disc will not turn in the door seal until the walker has the torch, the pry bar and the sun disc." The disc is fitted and turned with two hands, and for that the torch "stands in an iron holder", the stake beside the door; "A lit torch never rides on the walker." The new sentence: "if he picked it up and let it go, he sees its dropped words there instead". The check's faults: "The sun disc turns in the seal, or the slab moves, while the torch, the pry bar or the sun disc is not with the walker" and "the `leftBehind` words show for a thing that was picked up and let go, or no words show". 08 says "until all are held".
- The two readings: a torch set in the stake at the door is still the walker's, as the pry bar in its loop is; or it is a torch picked up and let go. On the second reading "Pick up your torch." floats at the door every time the walker frees his hands for the disc, the disc will not turn, and the check marks the performer's own take as a fault. The door then cannot be opened at all, so a builder is stopped there and has to rule it himself.
- A builder who reads hands.bothHandsFree beside messages.wayForward takes the first reading. One who writes the gate and the check from the lines above alone can take the second.
- Smallest fix, words only: in messages.wayForward and 02 line 342, "has" becomes "has in a hand or in the place where it rides"; in 07 line 55 and 09 line 32, "is not with the walker" becomes "is neither in a hand nor in the place where it rides"; in 08 line 98, "held" becomes "with him".
- Whose: the config writer, the subject writer, the quality writer, the build order writer.

Listed wording: none. No word of the fix list's gone words is left in this half, no kit file prints an entry number or the name of a working paper, no list is nested, and there are no italics (MEASURED by search, entry numbers up to C129).

## The places the manager asked for a second pair of eyes on

- The escape's five doorway lists: six rooms in danger.causes, so five doorways (MEASURED). I walked each list against the layout: burial chamber to gallery (point z -104.5), gallery to key room (-70.0), key room to bridge room (-65.0), bridge room to hall (-53.0), hall to ramp (-28.0). Each can be run as written, and each ends at the point 07 line 52 and 08 line 148 name. 05 line 280 and 09 line 36 carry the short form and cite 07. None.
- The fall into the shaft: the same sentence in 02 line 326, danger.note, 03 line 211, 05 line 280, 07 line 52, 08 line 148 and PROGRESS line 133. The cause "a fall from the bridge" is told as a cause of the way in. The list for a walker who steps off the near ledge where the span was can be run: the near ledge is reached through the hall's far door, and the span has gone by then. None.
- The six set-back points against the rooms' boxes, MEASURED again by program from world/layout.json and danger.causes: the burial chamber's point is inside its box; the other five are on the edge of their own box, each on the line of that room's own opening (z -104.5, -70.0, -65.0, -53.0, -28.0). All six have x 0 or stand in the first room, so "the line through the point, across the way" is one value of z for each. None.
- Two full hands and which hand gives way: the same rule in the config, 02, 03, 07, 09 and PROGRESS. It ends in every case: the thing that comes back is the torch or the mask, so at most one hand holds the other of the two, and the hand that gives way then holds a thing with a place of its own or a thing that may fall. The four lists of 07 line 54 give the result the rule gives. None.
- The brush at the door seal and its words: "Pick up your brush." is the brush's dropped words in messages.neededLater, and messages.note, 02, 03, 07, 08, 09 and PROGRESS say they show at the door seal. messages.wayForward names the three things of messages.items, as ruled. None, beyond DW7 N1.
- The key room's point told by its door: "Its far door, the door to the gallery, on the door's own line" in 02 line 297, danger.causes and PROGRESS line 134. The layout's opening "Far door to the gallery" is at z -70.0 (MEASURED). None.

## Not checked

- No picture was opened.
- Nothing was run in a build: every case above is read from the texts and the layout.
- The process half of the round and the Swamp draft are other reviewers'.
