# kit_quality_writer: reports of round four and later
I own `kit/07-QUALITY-BAR.md` and `kit/09-QA-GAUNTLET.md`, each in both clones (<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/ and <manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/).

## Report sent 2:13 AM MT

kit_quality_writer, fourth round. Started 2:06 AM MT, done 2:13 AM MT (sandbox clock, Dec 2, 2026). All changes went into the templates and facts and the four files were built again; nothing edited by hand in the output.

FILES CHANGED (lines before, after)
- Swamp kit/07-QUALITY-BAR.md: 349, 348
- Desert kit/07-QUALITY-BAR.md: 346, 347
- Swamp kit/09-QA-GAUNTLET.md: 134, 134
- Desert kit/09-QA-GAUNTLET.md: 135, 135
A search of the four files finds none of the words on the "must be gone" list, no `<FILL`, no nested list and no italics. Only my four files were written.

EACH C ENTRY
- C41: applied. 07 Sound checks: no call before the config held the cap, only the model test before the config held his pick, both change only by the manager's addendum (cites kit/12-SOUND.md, 5. Spending).
- C42: not in my files.
- C43: applied. 07 says three waits and cites AGENTS.md, Waits, without restating them; "The last wait" and "Two waits" are gone. The prompt text is not in my files.
- C44: no change needed. 07 already has the two stills of stop 1 and says nothing on when it is delivered.
- C45: applied. "unlabelled" is gone from 07 (it was in R1's second question, about two picture attempts). Sound checks now says what he hears where: the model test when it reaches him, the whole first pass at stop 2, the mix in the whole-film preview at stop 3.
- C46: applied. 07: "SP1 to SP16 and the layout entry" / "SP1 to SP19 and the layout entry"; his word changes any of them; only the points resting on a pending picture wait for his last look, listed by id. Both lists match the config's `from` fields.
- C47: applied in words (07 The pass bar, 09 The repo): the number alone in `quality.hours` and `elevenlabs.cap`, his words with their date in `quality.pickedOn` and `elevenlabs.capWords`.
- C48: applied. 07: the freeze comes before stop 3, the stills are from the frozen commit and the block names it; the freeze binds the teams and critics, not Brandon; approving stop 3 ends the quality work, "That is meant". 09: the stills "as shown at Review stop 3" are from the frozen commit.
- C49: applied where my files had the words: "approved or pending pictures" in 07 R1 and in 09 The picture. Already right: Desert `S10` is 3.1 m; my files name only rule 3c alone, no range; no "side room" in the Desert files.
- C50, C56, C58: not in my files.
- C51: applied. "None" under Beside for `alligator.test`, `scorpion.test` and both `hands.test`, with the look targets in words; such a still is `formats.captureFovDegrees` wide at `formats.sceneStill`. Desert hands: `T-C` by its plain-grey still and the clip, whose sun-disc part is taken at the tomb front; the builder records where each part is taken.
- C52, C53: applied. Swamp 07 set-back row and 09 row 7: the logs' point on the sill, 1.0 m before the near end of the first log; the four escape rooms in the short form; when the water catches; the spider after a set-back; nothing that falls lands on the walker; the round door follows the walker. My files print none of the changed figures.
- C54: applied. Fireflies are glow, not lights, in the light check; "the fireflies" is out of the list of light things. The rest is not in my files.
- C55: applied. `returnsTo` words in 07 and 09 in place of "back where it rides on the walker". The Swamp hands clip does not list the disc; left.
- C57: applied. Desert 07: a fault asking to take out a holder is declined under rule 45; the hands clip says "an iron holder".
- C59: applied. Desert `keyroom` row (both slabs, tips just above the eyes) and a line that `keyroom.test` is taken in the state `S07` shows; the set-back row says how the room is after a ceiling set-back.
- C60: applied. Desert 09 row 8 (what brings it out) and the set-back row (whole again, back in the end bay).
- C61: applied. Desert 07 fault-kind line: light by the hour, the roof hole's moonlight in `night`, and the three out-of-frame lights each with a thing and a group.
- C62: applied. Desert 07 set-back row and 09 row 7: the six rooms, the short form word for word, the seventh cause on the bridge, when the sand catches.
- C63: applied. `returnsTo` words; `LOOK` in `references/approved/` "from the day the kit is made final"; the `S13b` compare still is taken from camera `13b`, 6 m inside the mouth.

DISAGREEMENTS WITH A SOURCE
1. Swamp world/layout.json, area 9, `water.caught`: "A walker who keeps moving at this file's speeds is never caught." C53 says "however slowly he goes". C53 includes the layout's case, so I wrote C53's words; the layout's line is the narrower one.
2. Both config/showcase.json files did not yet carry this round when I read them (2:07 AM): Swamp `danger.causes` had one escape cause and "2.2 m before the first log"; Desert had one escape cause; `messages.neededLater` had no `returnsTo`; `alligator.test`, `scorpion.test` and `hands.test` still listed pictures under `beside`. My text uses the names the C entries give.
3. C62, the bridge room's point [0, -3.5, -65.0], is not a point of the layout's escape path (it runs -66.0 to -63.5). It is the layout's `obstacle_start` for the spiked ceiling, the same doorway. No change made.
Every set-back point named in my files was checked against both layouts (Swamp sha256 starts c5b36392) and agrees.

CALLS I MADE MYSELF
- Fireflies are switched off with the lights for the "all sources off" draw, or the view could never be black. Marked "the planner's call (Dec 2, 2026)".
- The escape check runs three lists for each room: one stops, one turns back, one keeps moving more slowly than the layout's speeds. A walker who stops and is never caught is listed as a fault.
- "No tool can be lost" now also drops each thing of `messages.neededLater`, since those now have a `returnsTo`.
- The `LOOK` sentence of C63 is written in the Swamp file too; its `keys.LOOK` has the same two paths.
- R1's second question: "marked A and B with nothing to say which is which".
- 09, "Each settled point (SP1 to ...) checked by name" is left as it is: it names the points to check and is not a count.

COULD NOT DO
- Nothing.

Fourth-round fixes delivered to the manager.

## Report sent 2:19 AM MT

kit_quality_writer, fifth list. Done 2:19 AM MT (sandbox clock, Dec 2, 2026). Both changes went into the templates and facts and the files were built again. Only the two kit/07-QUALITY-BAR.md files changed; both kit/09-QA-GAUNTLET.md files have the same checksum as before the build.

LINES CHANGED
- Swamp kit/07-QUALITY-BAR.md (348 lines before and after): line 130 (C67), lines 108 and 339 (C66).
- Desert kit/07-QUALITY-BAR.md (347 lines before and after): lines 110 and 338 (C66). The two C66 lines are word for word the same in both projects.

EACH ENTRY
- C67: applied, Swamp line 130, the line on the low views. Each walker's still has a look target, named in its `lookTargets` in `views`: the picture its unit's test view sits beside (`roots.walker`: `S07`; `spider.walker`: `S08`; `escape.walker`: `S13`), read for the look of the place, not for the camera, marked the manager's call (Dec 2, 2026). The line still says every critic but R1 judges the walker's still.
- C66: applied in Sound checks. Only the model test was bought before `elevenlabs.soundModelWords` held his words on the sound model (until then it reads "Not picked yet. ..."). The line now lists the five keys that change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords`.
- C69 and C74: nothing to change; my text already reads as ruled.

DISAGREEMENTS WITH A SOURCE
1. Swamp config/showcase.json, `views` (read 2:18 AM): the three walker's stills already have `lookTargets`, but with two ids each: `roots.walker`: ["S07", "S08"]; `spider.walker`: ["S08", "T-E"]; `escape.walker`: ["S13", "S14"]. C67 gives one each (`S07`, `S08`, `S13`). I wrote C67's ids, as your mail says. One of the two needs to change.
2. Both configs had no `elevenlabs.soundModelWords` yet when I read them. My text uses the name C66 gives.

CALLS I MADE MYSELF
- The same key is also named in The pass bar's line on the ElevenLabs cap, in both projects ("which is when `elevenlabs.soundModelWords` holds his words"), since that line also speaks of his pick of the sound model.

NOT CHANGED, FOR YOU TO RULE
- kit/09-QA-GAUNTLET.md, both projects, The film, sound and card: "only the model test was bought before he picked the sound model" does not name the key. Your mail said no other file, so I left it. It is one phrase in the template if you want it.

COULD NOT DO
- Nothing.

Fifth-list fixes delivered to the manager.

## Report sent 2:21 AM MT

kit_quality_writer, sixth list. Done 2:21 AM MT (sandbox clock, Dec 2, 2026). Both changes went into the templates and facts and the files were built again. Line counts are as before in all four files (Swamp 07 348, Desert 07 347, Swamp 09 134, Desert 09 135). Desert kit/07-QUALITY-BAR.md has the same checksum as before the build.

LINES CHANGED
- Swamp kit/07-QUALITY-BAR.md, line 130 (C67 as amended). The only line of that file that differs. It now reads: each walker's still has look targets, named in its `lookTargets` in `views`: its unit's pictures, the first of them the picture the unit's test view sits beside (`roots.walker`: `S07`, `S08`; `spider.walker`: `S08`, `T-E`; `escape.walker`: `S13`, `S14`), read for the look of the place and of the thing in it, not for the camera, marked the manager's call (Dec 2, 2026). The rest of the line stands, R1 included.
- Swamp kit/09-QA-GAUNTLET.md, line 92, and Desert kit/09-QA-GAUNTLET.md, line 93 (C75), The film, sound and card: "only the model test was bought before `elevenlabs.soundModelWords` held his words". Word for word the same in both projects.

CHECKED AGAINST THE SOURCE
- Swamp config/showcase.json, `views`, read after the build (file time 2:20:25 AM): `roots.walker`: ["S07", "S08"]; `spider.walker`: ["S08", "T-E"]; `escape.walker`: ["S13", "S14"]. It agrees with the amended C67 and with my line.
- For your record: when I read the same file a moment earlier (file time 2:19:14 AM) the three lists held one id each (`S07`; `S08`; `S13`), with a note in the words of the first C67. It was changed back before I finished. Nothing is open on this now, but the views' `note` text may be worth one look by the config writer, since I did not read it again after the change back.
- Both configs now hold `elevenlabs.soundModelWords`, beginning "Not picked yet.", as C66 says.

DISAGREEMENTS WITH A SOURCE
- None left.

CALLS I MADE MYSELF
- None this round.

COULD NOT DO
- Nothing.

Sixth-list fixes delivered to the manager.
