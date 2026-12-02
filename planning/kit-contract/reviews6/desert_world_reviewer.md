# Sixth check: Desert Tomb Expedition, the world

Reviewer: desert_world_reviewer. Started 3:31 AM MT, written 3:37 AM MT, Dec 2, 2026.
Draft read: planning/kit-draft/ of Desert-Tomb-Expedition as it stood then. Read-only: no draft, layout or contract file changed, no commit, no push, no paid call.

Counts
- A, my five findings of the fifth check: 5 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED.
- B and C, new findings: 6. STOPS A BUILD 0, MISLEADS 1, WORDING 5.

## A. The findings of the fifth check

- N1 (the key room's point in the escape lay in the gallery): FIXED. kit/02-SUBJECT.md line 297; config/showcase.json line 736 (danger.causes); kit/PROGRESS.md line 134. MEASURED: [0, -3.5, -70.0] is on the edge of the key room's box (z -70 to -66) and is the layout's own "Far door to the gallery".
- N2 (three speeds for the slow walker): FIXED. kit/03-METHOD.md line 217; kit/05-ARCHITECTURE.md line 280; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md line 148; kit/09-QA-GAUNTLET.md line 36. All say a quarter of walk.walkSpeedMps.
- N3 (every unit "beside its picture" at Review stop 3): FIXED. kit/10-KICKOFF.md lines 56, 58, 79; kit/09-QA-GAUNTLET.md lines 58, 59; kit/07-QUALITY-BAR.md line 95; kit/PROGRESS.md lines 46, 48; kit/04-LOOK.md line 64; AGENTS.md line 170.
- N4 ("changes the state in one way only"): FIXED. kit/05-ARCHITECTURE.md line 113.
- N5 (the blades after a set-back on the bridge): FIXED. kit/02-SUBJECT.md line 319; kit/03-METHOD.md lines 211, 215; kit/05-ARCHITECTURE.md line 114; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md line 148; kit/PROGRESS.md line 133; config danger.note.

## B. The entries that reach the Desert world

I read each in every file the entry names for this half. Where nothing is said below, the ruling is there, in the same sense, and no file still says the old thing.

- C76, C77, C80, C82, C83, C84, C89, C90 (the citation in 02, row 7 of 09, the two UNKNOWN lines of 12), C94, C95 (danger.note), C96, C97: in place. The words the fix list says must be gone are gone (MEASURED by search; the only "-71.0" left is the layout's own path point, and the only "other hand" left is "with the other hand free" in 07 line 54, which is a different thing).
- C92, the blades of the bridge: no file changed. I did not work the manager's figures again.
- The misses and the breaks are the new findings below.

## C. New findings

DW6 N1. MISLEADS. The rule for a thing that comes back to a full pair of hands does not end when the first hand holds the torch or the mask. MEASURED from the texts, not run.
- Where: config/showcase.json line 881 (messages.neededLaterNote) and the torch's returnsTo in messages.items; kit/02-SUBJECT.md lines 345 to 346; kit/03-METHOD.md line 266; kit/07-QUALITY-BAR.md line 54; kit/09-QA-GAUNTLET.md line 39; kit/PROGRESS.md line 135.
- The texts: "If both are full, what the first hand holds goes to its own `returnsTo`, or is let fall if it has none, and the thing takes that hand." The torch's own returnsTo is now "the walker's hand: the hand that held it, or the other if that one is full", and the mask's is the same.
- The case: in the escape there are three things for two hands. The mask goes under the sand from hand A. The walker then holds the torch in A and the pry bar in B. The mask comes back: A is full, B is full, so the torch goes to its own returnsTo, which is a hand. Its hand is A, which the mask is taking; the other is B, which is full. Both are full again and the rule calls itself. The same happens the other way round, with the torch coming back and the mask in the first hand.
- The test meets it: 07 line 54 runs the lists "with both hands full" and does not say what each hand holds, so one of the two ways to fill the hands is this case.
- Before the fifth round the torch came back to "the other hand" and only the mask used this rule; one rule for both is what opened it.
- Smallest fix: one sentence after the rule: "If what the first hand holds is the torch or the mask, the other hand gives way: what it holds goes to its own returnsTo, and the thing takes that hand." And 07 line 54 names what the two hands hold in the both-hands-full lists.
- Whose: the config writer (neededLaterNote), the subject writer (02), then the method, quality and core writers where they repeat the rule.

DW6 N2. WORDING. The brush can now be left behind, and nothing at the door seal says so. STATED: I found no line that covers it.
- Where: kit/02-SUBJECT.md lines 341 and 347; kit/03-METHOD.md line 265; config messages.items (three things with leftBehind words, lines 843 to 859) and messages.neededLater (the brush, line 876, with no leftBehind).
- The texts: 02 line 341, "A walker who gets there without one sees a message that names it and where it was left", for the torch, the pry bar and the sun disc. 02 line 347, the brush "can be let go", and "the door seal cannot be brushed clear without it".
- A brush dropped at the camp can be reached, so it does not come back. The walker gets "Pick up your brush." once when he is 4 m off, and then nothing. At the door seal, 50 m on, the seal will not come clear and no message tells him why. He is not stuck, but the three camp tools get words at that door and the brush, needed at the same door, gets none.
- Smallest fix, the manager's to rule: the brush gets leftBehind words shown at the door seal, or one line says the dropped message is all it gets.
- Whose: the config writer and the subject writer.

DW6 N3. WORDING. In the escape, a fall into the open shaft after the span has gone has two possible points. STATED: I found no line that says which.
- Where: config/showcase.json line 699 (danger.causes, "a fall from the bridge", set back to "the near ledge of the bridge"); kit/02-SUBJECT.md lines 292, 299 and 321; kit/07-QUALITY-BAR.md line 52.
- The texts: the cause "a fall from the bridge" has no words that keep it to the way in; only 07 calls it one of "the four causes of the way in". The escape's row covers only "the span breaking away under a walker who stops or turns back on it". The new rule says "Rooms behind him stay as they are" and "where he stands when he is caught does not change it".
- The case: a walker who has come into the hall turns back and steps off the near ledge where the span was. By the cause list he goes to the near ledge, [0, -3.5, -55.0]. By the new rule he goes to the hall's point, [0, -3.5, -53.0], and the bridge stays broken.
- Smallest fix: one clause in How danger works and in danger.note: "In the escape any fall into the shaft is a catch like the others: the point is the one the state keeps."
- Whose: the subject writer and the config writer.

DW6 N4. WORDING. The rule for which point does not say what holds at the start of the escape.
- Where: kit/02-SUBJECT.md line 321; kit/05-ARCHITECTURE.md line 111; the same sentence in danger.note, 03 line 211, 07 line 52, 08 line 148.
- The text: "His set-back point is that of the room furthest toward the way out that he has come into. It is set as he passes that room's doorway going out". Until the walker passes the gallery's doorway he has come into no room on the way out, and the state 05 lists has no room in it.
- The answer is in the table (02 line 295: beside the sarcophagus, "The collapse starts again from the first shudder"), so a careful builder gets there. One who writes the state from 05 line 111 starts with an empty value.
- Smallest fix: eight words in 02 line 321 and 05 line 111: "at the start of the escape it is the burial chamber".
- Whose: the subject writer and the architecture writer.

DW6 N5. WORDING. The key room's point is right, and its words can be read as the other face of the wall.
- Where: kit/02-SUBJECT.md line 297; config/showcase.json line 736; kit/PROGRESS.md line 134.
- The texts: "Its far door, on the gallery side: [0, -3.5, -70.0]". Two rows up: "The gallery door from the key room: [0, -3.5, -70.2]". MEASURED: the layout has the key room's "Far door to the gallery" at z -70.0 and the gallery's "Door from the key room" at z -70.2, 0.2 m apart.
- "On the gallery side" reads as the gallery's face of that wall, which is the other point. The number rules, and PROGRESS adds "on the door's own line", so nothing is built wrong.
- Smallest fix: "Its far door, the door to the gallery, on the door's own line" in 02 and in danger.causes.
- Whose: the subject writer and the config writer.

DW6 N6. WORDING. kit/PROGRESS.md line 132 says of the walker's shape "It is never drawn."
- Against: kit/02-SUBJECT.md line 384, "never drawn in the world; the `colliders` diagnostic view shows it"; kit/04-LOOK.md line 105; kit/05-ARCHITECTURE.md line 164.
- Smallest fix: "It is never drawn in the world; the colliders view shows it."
- Whose: the writer of kit/PROGRESS.md.

## The places the manager asked for a second pair of eyes on

- The key room's point in the escape: right. See N1 of part A and DW6 N5.
- The brush: in messages.neededLater, with the same words in 02 line 347, 03 lines 265 to 266, 05 line 89, 07 line 54, 09 line 39 and PROGRESS line 136. hands.items.brush is unchanged and agrees ("the belt"). One gap: DW6 N2.
- Where the torch comes back: the same words in the config, 02 line 345, 03 line 266, 07 line 54, 09 line 39 and PROGRESS line 135. The old "to the other hand" is gone. One hole in the shared rule: DW6 N1.
- The short form of the escape's cause: the same in 02 line 303, 07 line 52, 08 line 148, 09 line 36, 12 line 193 and PROGRESS line 119. No Desert file says any longer that a walker is set back "to the door he came into that room by".
- The six points against the rooms' boxes, MEASURED from world/layout.json:
- The burial chamber, [-1.312, -3.0, -111.125]: inside its box (z -112.5 to -105), on the platform, 0.36 m clear of the sarcophagus for a body 0.4 wide. It is the first point of the layout's escape path.
- The gallery, [0, -3.5, -104.5]: on the edge of its box (z -104.5 to -70.2), its own "Doorway to the burial chamber".
- The key room, [0, -3.5, -70.0]: on the edge of its box (z -70 to -66), its own "Far door to the gallery".
- The bridge room, [0, -3.5, -65.0]: on the edge of its box (z -65 to -54), its own "Doorway on the far ledge".
- The hall of pillars, [0, -3.5, -53.0]: on the edge of its box (z -53 to -28), its own "Far door of the hall".
- The ramp, [0, -3.5, -28.0]: on the edge of its box (z -28 to 0), its own "Foot of the ramp into the hall". This edge is also the hall's; with the rule that the state keeps the room, that no longer matters.

## The writers' own calls in this half

- The subject writer: the bullet on things out of reach as four flat bullets; the shape "never drawn in the world; the colliders view shows it"; naming the mask and the torch as the things that come back to a hand; the reworded short form, table note and bullet. All hold. The last opens DW6 N1 only together with the torch's new returnsTo.
- The config writer: the brush not added to messages.items, hands.items.brush unchanged, the closing line of neededLaterNote. Hold.
- The method writer: the bullet on what a set-back puts back; "a fall written into the take is stepped again from the set-back"; "set back to a room's point; which room's is in the next line" (the next line is that bullet, line 211). Hold.
- The quality writer: the one more list through a doorway; the fault for a room not put back; the lists with both hands full; "each thing of messages.neededLater". Hold. The both-hands-full lists need the two hands named (DW6 N1).
- The architecture writer: "how that room stood when the walker came into it" in the state; the sentence for a walker caught after turning back through a doorway. Hold. See DW6 N4 for the start.

## Form

- No nested list, no italics, no entry number and no name of a working paper in AGENTS.md, kit/ or config/ (MEASURED by search). The manager's checker looks for entry numbers up to C79 only; I searched for C80 to C98 as well and found none.
- walk.bodyWidthM is in the config (0.4, line 641) and is cited in 02, 03, 04, 05 and PROGRESS. The narrowest gaps the layout asks the walker through are the key room's far door (1.0 m) and the bridge (1.6 m wide): both wider than the body.

## Not checked

- No picture was opened.
- The manager's figures for the blades (C92) were not worked again; no file prints them.
- The process half of C77, C85, C90, C91 and C93, and the Swamp draft, are other reviewers'.
- Nothing was run in a build: every case above is read from the texts and the layout.
