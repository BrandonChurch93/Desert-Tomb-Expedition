# kit_subject_writer: seventh (closing) fix round

Written Dec 2, 2026, 6:36 AM MT. Both files were made by the generator, not by hand. No commit, push, paid call, account or picture generation.

## Files and line counts

- Swamp, `kit/02-SUBJECT.md`: 585 lines before, 585 after. Six lines changed.
- Desert, `kit/02-SUBJECT.md`: 591 lines before, 592 after. Eight lines changed, one added.

## Each entry of my part

1. C109, Swamp: applied. How danger works, the bullet on the round door (line 310). The test now reads "reach the end of the corridor's walls (z -1.0) at places 0.1 m apart across its width and, from there, head for the middle of the gap".
2. C111, Desert: applied. The pick-up messages, the bullet "The way forward stays shut" (line 342). It carries the entry's sentence, with `hands.items`, `ridesAt` and `messages.wayForward` as code names, and "The torch standing in the iron holder at the door seal is with him."
3. C113, both: applied.
   The label, line 22: the old last sentence is gone. In its place is the entry's sentence, then the project's split and shortfall. Swamp: of the 368 seconds, 215 walking and wading and 153 planned stops, without the side room and the boat leg; about 232 seconds short. Desert: of the 514 seconds, 294 walking and 220 planned stops, with the treasury in; about 86 seconds short, about 141 with the escape run.
   The short play, line 23: the entry's one sentence is in as written, then "A short play holds no gate", marked the manager's call (Dec 2, 2026).
4. C118, both: applied. The SP2 row under Settled differences and rejected directions (Swamp 522, Desert 519). Swamp "the rising water", Desert "the rising sand". The other fitted words of the entry were never in 02.
5. C132, Desert: applied in two places.
   The route, the Area 7 bullet (line 80): the near eight, that the builder chooses the far eight, and King 3 leaning.
   Points the pictures do not settle: a new bullet "Point 5, the kings" (line 469) with the whole ruling. The old words "the order of the kings are as `world/layout.json` gives them" are gone from the bullet above it.
6. C129, both: read and changed. See below.
7. C130, both: checked, nothing changed. 02 names the clip twice in each project, and neither place names a thing to pick up. What the walker can do is as it was.

## What I changed for C129

- Both, Framing checks, the bullet on the second view of the look sample (Swamp 503, Desert 500). Added: one tick fixes the world for both stills; what the world holds at it; hands and tools not drawn; the carried light placed at each still's own camera; the builder records the tick and the place of the light; a still's take need not be the film's take.
- Swamp, the state told there: curtain at z 44.5 cut, its pieces on the planks; the tick within the 8 s stop at the broken end; the alligator past the deck's end, gliding off to the right; the builder picks the tick through both cameras; whole from neither camera.
- Swamp, Framing checks, `alligator.test` (line 504). It said the alligator's line is hidden under the planks from the camera of `S02`. The entry has the line showing to the right of the deck from that camera. It now says the line is hidden where it crosses the axis and shows only off to the right of the deck.
- Desert, the state told there: six torches lit on pillars 2, 3 and 4 of both sides (z -77.35, -80.85, -84.35), ten dark, far end black, scorpion in its end bay and not seen.
- Desert, Light by area, the fires list (line 170). The performer's eight torches are now named in order: left 2, right 3, left 4, right 5, left 6, right 7, then after the fight left 8 and right 9. It adds that `S08` and `LOOK` show six burning and that the two stills are taken in that state.
- The route and the Light by area tables: no cell changed. None disagreed with the entry.

## Numbers and names: entry against source

- C113: every figure agrees with both layouts. I added them up myself: Swamp stops 142 and 11, moving 131 and 84; Desert stops 210 and 10, walking 184 and 110.
- C129: the camera places, the curtain's z, the deck's end, the six torch z values, the performer's order and the 8 s stop all agree with the layouts. I did not redo the manager's sight-line figures (z 39.0, z 37.6, the x ranges) and did not print them.
- C132: one difference in naming. The entry says the kings stand on "pillars 1 to 4". `world/layout.json` names each king by its place, "Gold king, left 1" to "left 8", and has nine pillars a side: a king stands in the bay after the pillar of its number. I wrote the layout's names: left 1 to left 4 hold Kings 1, 6, 3 and 4; right 1 to right 4 hold Kings 7, 2, 8 and 5. The entry's "the kings on the fourth pillars count as neighbours of those on the fifth" reads in 02 as "the fourth king of a row counts as a neighbour of the fifth". The king designs, "probably" at right 4 and `tilt_z_deg` 18.0 agree with the layout.
- C109 and C111: agree. The torch's `ridesAt` names the holder at the door seal.

## My own calls

- C132 cites the rule of 04 as `kit/04-LOOK.md`, 2. What sells the subject, "Nothing twice". "Nothing twice" is item 9 under that heading, not a heading.
- Desert, line 22: the way in and the escape now give their own split (184 and 210; 110 and 10; run 55 and the same stops), so that "planned stops" stands at every time the layout gives. The figures are those of `walk.measuredNote`.
- C113, line 22: the shortfall is told against "`walk.minPlayMinutes`, 600 seconds".
- C129: I put the state into 02, though the entry's list of places does not name 02. The fix list asked me to make the rows agree, and the Swamp bullet on `alligator.test` did not.

## Places in other writers' files

- None new from my changes. The naming of the kings by place, not by pillar, also matters for `kit/PROGRESS.md`, the settled line of C132, if it copies "pillars 1 to 4".
- Config: when I checked, both configs still held the old `walk.measuredNote`, `walk.minPlayMinutesNote`, `messages.wayForward`, SP2, ten rows of `method.unknowns`, and the old note of the `.look` view. I cited the keys by the entries' names and did not wait. I could not check my words against the new config text.
- For the C130 thing, Swamp: the inventory cell on loose stones in 02 says the inventory lists them in area 7 and the outline has them along the way. A stone on the deck fits the outline's words. I left the cell.

## Checks run on both files

- None of the "Words that must be gone" is left. "planned stops" and "takes the named fallback of" are there.
- No entry number and no working-paper name. The only hits of that search are sound cue ids (Swamp cue C05 and C06, Desert cue C02).
- Earlier rounds' gone words are still gone. Headings are the same in both, 18 each. Quotes of Brandon: 22 in the Swamp, 20 in the Desert, each found word for word in section 4.

## Not done

- Nothing of my part is left open.
- Small flags from earlier rounds stand as they were: one Swamp inventory cell says "this draft"; the Swamp Mechanisms cell "Which way it rolls: not settled".

## C137 to C140

Written Dec 2, 2026, 6:40 AM MT.

- C140, Swamp, `kit/02-SUBJECT.md`, line 22: applied through the generator. The sentence now reads "the layout's route at walking and wading speed with the layout maker's planned stops and nothing more". Line count stays 585.
- Desert: not touched. It keeps "at walking speed"; the file is byte for byte as it was after my first seventh-round build (592 lines).
- C138: nothing to do in 02. It already names the kings by place.
- C137 and C139: read. 02 does not tell where the layout's sun-shaft points are or whose folders the far parts are, so nothing in it disagrees.
- Checks run again on both files: the gone words are gone, the two must-be-there phrases are there, no entry number or working-paper name. No commit, no push.

## C141

Written Dec 2, 2026, 6:44 AM MT.

- C141, Desert, `kit/02-SUBJECT.md`, Framing checks, the bullet on the two stills of the look sample (line 500): applied through the generator. The sentence on the carried light is the entry's, as written. Line count stays 592.
- Checked against the config: the torch's `hand` is "other" and its `ridesAt` says it has no place on the walker.
- Swamp 02: its words are unchanged (585 lines).
- The rest of the bullet stands. Checks run again on both files and pass. No commit, no push.

## C148

Written Dec 2, 2026, 6:58 AM MT.

- C148, Swamp, `kit/02-SUBJECT.md`, Framing checks, the bullet on `alligator.test` (line 504): applied through the generator. It now reads "and shows only to the left and to the right of the deck, never whole". Nothing else in the bullet changed. Line count stays 585.
- "only off to the right" is not in the file. "has passed the deck's end and glides off to the right of the deck" stands in the bullet before it (line 503).
- Desert 02: not touched, byte for byte as before (592 lines).
- Checks run again on the Swamp file and pass. No commit, no push.
