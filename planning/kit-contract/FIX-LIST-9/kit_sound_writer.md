# Ninth round: what changed in your files (kit_sound_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 286 (C192): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
What the world sounds like, how each sound is made, and how credits are spent. Nothing has been generated. No ElevenLabs call of any kind has been made for this project (STATED, `planning/
```

NEW:

```
What the world sounds like, how each sound is made, how credits are spent, and where the sound files live. Nothing has been generated. No ElevenLabs call of any kind has been made for this project as of the day the kit was made final, Dec 2, 2026 (STATED by the manager; the Sound List said the same the day before: `planning/
```

## Change 287 (C192): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- He has said a budget has to be set. He has not given this project a number. The number is his to give (`elevenlabs.cap`, section 5).
```

NEW:

```
- Dec 2, 2026, 10:42 AM MT: "For the sound on 11 labs, don't forget on model v4 were able to put brackets and explain the sounds like [this]" (voice-typed; read as: on ElevenLabs' v4 model a sound can be described in square brackets). What ElevenLabs' own pages say, STATED, read by the manager Dec 2, 2026. Eleven v4 (`eleven_v4`) is a speech model and takes tags in square brackets: "Wrap a short instruction in square brackets and place it in the text where the delivery should change." (https://elevenlabs.io/docs/help-center/product/core-capabilities/text-to-speech/how-do-audio-tags-work-with-eleven-v3-and-v4). Its tags can ask for a sound inside a spoken line: "Sound effect Audio Tags introduce non-speech events directly into your generations.", with the examples "[thunder rumbling] It's getting closer." and "[door creaking] Hello? Is anyone home?", and the same page adds "That said, you can always use the AI sound effect generator" (https://elevenlabs.io/blog/elevenlabs-audio-tags-list). The sound-effects generator has its own two models, `eleven_text_to_sound_v3` and `eleven_text_to_sound_v2`, and no v4 (https://elevenlabs.io/docs/overview/models). Its page says nothing of brackets or tags and asks for a plain description: "describe the action, setting, atmosphere and performance you want rather than a broad sound category" (https://elevenlabs.io/docs/overview/capabilities/sound-effects). So his sentence is right about v4, and v4 is not the model that makes sound effects. Whether v4 gives a usable sound with no spoken line is UNKNOWN. The sound test makes the same three sounds both ways and he hears them side by side (the bracket test, section 5).
- Dec 2, 2026, 10:42 AM MT: "I think I'm OK with a 15,000 budget each. But I think we need to have a sound test upfront probably wants the first like a couple thousand tokens are spent. They can put together videos of the sound effects and I can listen to them before proving more budget spend so I think we need like a beginning cap of like two or 3000 and then once that sounds good and as approved then they get access to the full 15,000 to finish the project." (voice-typed; read as: 15,000 credits for each project; a sound test first, inside a first cap of about 2,000 or 3,000 credits; the test comes to him as videos he can listen to; nothing more is spent until he has approved it; then the build may use the full 15,000)
- The 15,000 is his own number: it is the full cap (`elevenlabs.capAfterSoundTest`). For the first cap he named no single number: his words are "a beginning cap of like two or 3000". 3,000 is inside his words and is what the manager told him on Dec 2, 2026; it is the upper of the two and the manager's recommendation, and it is not his number. It is named in the opener he pastes (`kit/10-KICKOFF.md`, Start the build), and he may change it there before he pastes. `elevenlabs.cap` holds it, and `elevenlabs.capWords` holds his two messages of that day whole and what the 3,000 rests on (section 5).
```

## Change 288 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
If the first call shows that a helper cannot use the credential, the lead is the buyer.
```

NEW:

```
If the first call shows that a helper cannot use the credential, the lead is the buyer. The same holds if a helper cannot clone or push the private sound repo (section 10).
```

## Change 289 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- Prompts for the whole list are written in Phase 2, before the first paid call, at no cost, and the manager is told in one line that they can be read. Buying does not wait for an answer.
```

NEW:

```
- The prompts of the model test and of the test list are written in Phase 2, before the first paid call, at no cost; the prompts of the rest of the list are written before row 2, at no cost. Each time the manager is told in one line that they can be read. Buying does not wait for an answer.
```

## Change 290 (C184+C224): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
- A file that still fails is remade once, with the reason on its record, and only after the whole first pass (section 5, row 5).
```

NEW:

```
- A file that still fails is remade once, with the reason on its record: a take of the test list at the end of row 1, every other file only after the whole first pass (section 5, rows 1 and 5).
```

## Change 290 (C184+C224): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
- A file that still fails is remade once, with the reason on its record, and only after the whole first pass (section 5, row 5).
```

NEW:

```
- A file that still fails is remade once, with the reason on its record: a take of the test list at the end of row 1, every other file only after the whole first pass (section 5, rows 1 and 5).
```

## Change 291 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
a test loop made at no cost still joins after decoding, and the files fit `budgets.site`. A loop is proven on the file that ships, not on the source.
```

NEW:

```
a test loop made at no cost still joins after decoding, and the packs the world loads fit `budgets.site` (section 10). A loop is proven on what the world plays, its slice of the decoded pack, not on the source.
```

## Change 292 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- Kept source files go in `audio/sfx/source/`, what the world loads in `public/audio/sfx/`. Each kept file gets
```

NEW:

```
- Every take as bought goes in `audio/private/sfx/source/`, and the files the world's packs are made from in `audio/private/sfx/ship/`, both in the private sound repo; the world loads packs from `public/audio/` (section 10). Each kept file gets
```

## Change 293 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- The cap is `elevenlabs.cap` credits: the number alone. Brandon's words with their date go in `elevenlabs.capWords`. Both are his to give. `proposed_cap` in `sound/cues.json` is the manager's proposal of Dec 1, 2026. A proposal is not a cap. Before a build has started the manager fills the cap by an edit to the config.
```

NEW:

```
- The cap comes in two steps, as Brandon's words of Dec 2, 2026, 10:42 AM MT ask (section 1). The cap in force is `elevenlabs.cap`, the number alone: 3,000 credits, the first cap, for the sound test. The full cap is `elevenlabs.capAfterSoundTest`: 15,000 credits, his own number, and it is not in force. 3,000 is inside his words and is what the manager told him on Dec 2, 2026; it is not his number (section 1). `elevenlabs.capWords` holds his words whole, with their dates, and what the first cap rests on. `proposed_cap` and `held_for_review` in `sound/cues.json` are the manager's proposed budget of Dec 1, 2026: a record, not a cap and not a limit.
```

## Change 294 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
It is the manager's number, not Brandon's, and it is not a slot. It holds no number until the cap is his: until then its text begins "Not set yet." The manager sets it with the cap, in proportion to the cap he gives: by the same edit before a build has started, by the same addendum once one has (the manager's call, Dec 2, 2026).
```

NEW:

```
It is the manager's number, not Brandon's. Under the first cap it is 600, so the sound test is bought inside 2,400 credits (`elevenlabs.soundTest.credits.limit`), and the 600 pay the remakes his notes on the test ask for. The addendum that raises the cap sets it to 2,000, the Sound List's number at a cap of 15,000, or to another number in proportion to the cap he gives (`elevenlabs.heldForNotesNote`; the manager's call, Dec 2, 2026).
```

## Change 295 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
No row of buying waits for Brandon to choose a model. He may overrule the pick by ear, as told below. Until he names a model, `elevenlabs.soundModelWords` reads "Brandon has named no model. The first pass is bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). If Brandon names a model,
```

NEW:

```
No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). He may overrule the pick by ear, as told below. Until he names a model, `elevenlabs.soundModelWords` reads "Brandon has named no model. The test list of the sound test and the first pass are bought on elevenlabs.soundModel, the manager's pick (Dec 2, 2026). He hears both sound-effects models in the sound test, marked A and B, before the first pass is bought. If Brandon names a model,
```

## Change 296 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- After a build has started, one rule holds for the cap, the credits kept for his notes and the model (the manager's call, Dec 2, 2026). Five keys, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords`, change only by the manager's addendum: a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The addendum that sets the cap also sets `elevenlabs.heldForNotes`. `npm run sound` makes a paid call only once the config holds the cap and the credits kept for his notes, each a number. A builder who gets a number typed in the build chat logs his words with their time in `kit/PROGRESS.md` under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, buys nothing, and keeps building.
```

NEW:

```
- After a build has started, one rule holds for the cap, the credits kept for his notes, the model and his approval of the sound test (the manager's call, Dec 2, 2026). Six keys, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`, change only by the manager's addendum: a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The cap is raised only by the addendum that quotes his own words approving the sound test, with their date, and puts them in `elevenlabs.soundTest.approvedWords`; in the same commit it sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest` (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`. Until then `elevenlabs.soundTest.approvedWords` begins "Not approved yet." `npm run sound` buys row 1 of the order only once the config holds the cap and the credits kept for his notes, each a number, and the private sound repo exists (section 10); it buys rows 2 to 5 only once `elevenlabs.soundTest.approvedWords` holds his words. A builder who gets a number or an approval typed in the build chat logs his words with their time in `kit/PROGRESS.md` under "Notes from Brandon", writes one `FOR THE MANAGER:` line, edits no config, buys nothing on it, and keeps building.
```

## Change 297 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- Until `elevenlabs.cap` holds his number there is no call to ElevenLabs of any kind: no test, no price check, no read of the account [HOUSE-RULES.md rule 17]. The same holds while `elevenlabs.heldForNotes` holds no number: a paid call needs the cap and the credits kept for his notes, each a number (the manager's call, Dec 2, 2026). The builder builds everything that costs nothing:
```

NEW:

```
- While `elevenlabs.cap` holds no number there is no call to ElevenLabs of any kind: no test, no price check, no read of the account [HOUSE-RULES.md rule 17]. The same holds while `elevenlabs.heldForNotes` holds no number: a paid call needs the cap and the credits kept for his notes, each a number (the manager's call, Dec 2, 2026). Both hold a number now, so nothing here is triggered; the rule stays for a config in which one of them does not. In that case the builder builds everything that costs nothing:
```

## Change 298 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
 Every status says "0 credits (no budget set)". If Brandon starts a build with no number, the opener in `kit/10-KICKOFF.md`, Start the build, reads "ElevenLabs budget: none yet. No call to ElevenLabs of any kind, not even a test, until Brandon gives a number." and `elevenlabs.cap` keeps its slot.
```

NEW:

```
 Every status says "0 credits (no budget set)".
```

## Change 299 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- When the cap holds a number it is a ceiling, not a target. Nothing in this repo
```

NEW:

```
- The cap in force is a ceiling, not a target. The first cap is never passed. Nothing in this repo
```

## Change 300 (C184+C221): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
- Buying starts in Phase 2 once the cap and the credits kept for his notes are each a number. The model test comes first, and rows 2 and on follow it at once, on `elevenlabs.soundModel`. The buying is finished and shown in Phase 5 (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)).
```

NEW:

```
- Buying starts at the start of Phase 2, once the cap and the credits kept for his notes are each a number, the private sound repo exists (section 10) and no hold of the opener check stands: the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). It does not wait for the other steps of the phase. The sound test comes first (row 1). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). Once his approval is in the config they are bought, in whatever phase the build then is. Phase 5 buys what is left of rows 2 to 5, places the sounds in the world and sends the samplers of row 6 (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)).
```

## Change 300 (C184+C221): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
- Buying starts in Phase 2 once the cap and the credits kept for his notes are each a number. The model test comes first, and rows 2 and on follow it at once, on `elevenlabs.soundModel`. The buying is finished and shown in Phase 5 (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)).
```

NEW:

```
- Buying starts at the start of Phase 2, once the cap and the credits kept for his notes are each a number, the private sound repo exists (section 10) and no hold of the opener check stands: the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). It does not wait for the other steps of the phase. The sound test comes first (row 1). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). Once his approval is in the config they are bought, in whatever phase the build then is. Phase 5 buys what is left of rows 2 to 5, places the sounds in the world and sends the samplers of row 6 (`kit/08-BUILD-ORDER.md`, Phase 5 · Sound (build team)).
```

## Change 301 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
It is the order of the `film-sound` skill with the model test put first (the manager's call, Dec 1, 2026).
```

NEW:

```
It is the order of the `film-sound` skill with the sound test put first (the manager's call, Dec 2, 2026, on Brandon's words of Dec 2, 2026, 10:42 AM MT, section 1).
```

## Change 302 (C184+C224): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
| 1 | The model test, `elevenlabs.modelTest`, on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on `elevenlabs.soundModel` |
```

NEW:

```
| 1 | The sound test, `elevenlabs.soundTest`, inside the first cap less the credits kept for his notes. In this order: the price test, which is the first paid call (the shortest sound of the model test, on `elevenlabs.soundModel`); the model test, `elevenlabs.modelTest`, the same three sounds on both sound models; the bracket test, `elevenlabs.bracketTest`; one take of file 1 of every cue of the test list, `elevenlabs.soundTest.cues`, on `elevenlabs.soundModel`; then, after the free fixes, one remake of each take of the test list that failed a check. Then Review stop 2: rows 2 to 5 are bought only once `elevenlabs.soundTest.approvedWords` holds Brandon's words |
```

## Change 302 (C184+C224): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
| 1 | The model test, `elevenlabs.modelTest`, on both models. Its first call is the price test. Its clips go to Brandon once, marked A and B; buying goes on, on `elevenlabs.soundModel` |
```

NEW:

```
| 1 | The sound test, `elevenlabs.soundTest`, inside the first cap less the credits kept for his notes. In this order: the price test, which is the first paid call (the shortest sound of the model test, on `elevenlabs.soundModel`); the model test, `elevenlabs.modelTest`, the same three sounds on both sound models; the bracket test, `elevenlabs.bracketTest`; one take of file 1 of every cue of the test list, `elevenlabs.soundTest.cues`, on `elevenlabs.soundModel`; then, after the free fixes, one remake of each take of the test list that failed a check. Then Review stop 2: rows 2 to 5 are bought only once `elevenlabs.soundTest.approvedWords` holds Brandon's words |
```

## Change 303 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
| 2 | One take of every file of every bed (group A) |
```

NEW:

```
| 2 | One take of every file of every bed (group A) not yet kept |
```

## Change 304 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
| 3 | One take of every `Must` file outside the beds, key events first:
```

NEW:

```
| 3 | One take of every `Must` file outside the beds not yet kept, key events first:
```

## Change 305 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
| 4 | One take of every `Should` file, then of every `Could` file |
```

NEW:

```
| 4 | One take of every `Should` file, then of every `Could` file, not yet kept |
```

## Change 306 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
| 6 | Stop: Review stop 2. Nothing below is bought until Brandon's answer has been passed on |
```

NEW:

```
| 6 | No buying: the samplers of everything kept go to Brandon in the first status after row 5 ends, with the credits spent of the cap. It is not a stop and nothing waits for an answer |
```

## Change 307 (C184): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
- The model test. Three sounds (`elevenlabs.modelTest`; in `sound/cues.json`, `model_test`):
```

NEW:

```
- The sound test (`elevenlabs.soundTest`; in `sound/cues.json`, `sound_test`). It is Brandon's own (section 1): the first thing bought, and the first sound he hears, as videos. It is row 1, bought in the order the table gives. The numbers, counted from `sound/cues.json` at `elevenlabs.statedPrices.soundCreditsPerSecond` and kept in `elevenlabs.soundTest.credits`: the model test 420; the test list 60 cues, 131.7 s, 1,459; together 1,879; with the bracket test (81) 1,960. The limit for row 1 is 3,000 less 600: 2,400. What is left under it pays the remakes of row 1. These counts are at a price that is MEASURED on `eleven_text_to_sound_v2` and UNKNOWN on `eleven_text_to_sound_v3` until the price test (below).
- The test list (`elevenlabs.soundTest.cues`) is the manager's (Dec 2, 2026): one file of each cue named, chosen so that every group and every kind of sound is heard: beds, life, creatures, feet and body, tools, things picked up, mechanisms, the escape, set-backs. No cue leaves the sound list because of the test. The cues: A04 A07 L01 L02 L05 L10 L11 C01 C05 C11 C12 C16 C17 C19 F02 F03 F04 F05 F06 F08 F09 F10 F15 F16 H02 H04 H05 H06 H07 H09 H12 H15 H17 H18 H20 H21 P02 P03 P07 P11 P13 P14 M01 M02 M05 M06 M09 M10 M11 M14 E01 E06 E08 E11 E12 B01 B02 U03 U04 U05.
- The model test. Three sounds (`elevenlabs.modelTest`; in `sound/cues.json`, `model_test`):
```

## Change 308 (C184): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
- The model test. Three sounds (`elevenlabs.modelTest`; in `sound/cues.json`, `model_test`):
```

NEW:

```
- The sound test (`elevenlabs.soundTest`; in `sound/cues.json`, `sound_test`). It is Brandon's own (section 1): the first thing bought, and the first sound he hears, as videos. It is row 1, bought in the order the table gives. The numbers, counted from `sound/cues.json` at `elevenlabs.statedPrices.soundCreditsPerSecond` and kept in `elevenlabs.soundTest.credits`: the model test 288; the test list 67 cues, 145.2 s, 1,610; together 1,898; with the bracket test (81) 1,979. The limit for row 1 is 3,000 less 600: 2,400. What is left under it pays the remakes of row 1. These counts are at a price that is MEASURED on `eleven_text_to_sound_v2` and UNKNOWN on `eleven_text_to_sound_v3` until the price test (below).
- The test list (`elevenlabs.soundTest.cues`) is the manager's (Dec 2, 2026): one file of each cue named, chosen so that every group and every kind of sound is heard: beds, life, creatures, feet and body, tools, things picked up, mechanisms, the escape, set-backs. No cue leaves the sound list because of the test. The cues: A04 A08 A19 L01 L05 L06 L08 L09 L10 C01 C03 C04 C05 C09 C10 C12 F01 F02 F03 F04 F06 F07 F10 H01 H04 H05 H07 H08 H09 H10 H13 H15 H16 H17 H18 H19 H26 P01 P04 P07 P10 P11 P12 P17 P18 P25 M01 M04 M05 M06 M09 M15 M18 M22 M24 M28 M32 M33 E02 E03 E05 E07 E10 E13 U03 U04 U06.
- The model test. Three sounds (`elevenlabs.modelTest`; in `sound/cues.json`, `model_test`):
```

## Change 309 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
It is inside the cap. A test take on the model in use, at its row's own length, that passes section 6 counts as one of that row's files and is not bought again.
```

NEW:

```
It is part of the sound test and inside the first cap. A take of the sound test on the model in use, at its row's own length, that passes section 6 counts as that row's file and is not bought again.
```

## Change 310 (C186): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
counts as that row's file and is not bought again.
```

NEW:

```
counts as that row's file and is not bought again.
- The bracket test (`elevenlabs.bracketTest`). It is in the sound test because of his words of Dec 2, 2026, 10:42 AM MT on brackets (section 1). The same three sounds as the model test are each asked once of the speech model `eleven_v4`, with a text that holds bracket tags and no word to be spoken, at most `elevenlabs.bracketTest.textMaxCharacters` characters. The voice is the first of the account's own list (reading the list costs nothing). It is part of row 1. Planned: `elevenlabs.bracketTest.plannedCredits` credits for the three, at `elevenlabs.bracketTest.creditsPerCharacter` credits a character. That price is MEASURED on his account in another build (Nov 27, 2026: 26 credits for 58 characters on `eleven_v4`; https://github.com/BrandonChurch93/Worst-Job-Application-Ever-2/blob/agent/merge55/audio/CREDITS.md) and STATED for this use. If the first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one `FOR THE MANAGER:` line. It is the one use of a speech model in the build. Its clips are heard in the sound test and nowhere else: none ships in the world or in the film. "No voice" stands for the world and the film (`elevenlabs.voice`). If the account refuses the model or the call, the test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on. Whether `eleven_v4` gives a usable sound from tags alone is UNKNOWN; ElevenLabs' pages show sound tags inside spoken lines only (section 1). The test is how he hears it. If he likes the bracket way better, that is a note of his at Review stop 2 and the manager answers by addendum (the manager's call, Dec 2, 2026).
```

## Change 311 (C185+C217+C219): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
- After the model test. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel` (the manager's call, Dec 2, 2026). The six clips of the test are kept as they came, each with its results of section 6 on its record. They go to Brandon once, in the first status after they are kept, marked A and B, with no model name (section 9). They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. The Sound List told him "1. The model test. You listen and pick."; the manager's call changes the order of that, not his say. The manager tells him so once.
```

NEW:

```
- After the sound test: Review stop 2 (the manager's call, Dec 2, 2026). When row 1 ends, the sound test goes to Brandon as Review stop 2, in the first status after it, in Phase 2 or in whatever phase the build then is (section 9). The six clips of the model test are kept as they came, each with its results of section 6 on its record, and none is made again: the one remake of row 1 is for a take of the test list that failed a check. They are part of the stop, marked A and B, with no model name, and do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7), and the stop is delivered again with what changed. Nothing else is bought. What waits at the stop is everything after the sound test: rows 2 to 5, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops). His approval reaches the config only by the manager's addendum, as above; then rows 2 to 5 are bought, in whatever phase the build is.
```

## Change 311 (C185+C217+C219): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
- After the model test. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel` (the manager's call, Dec 2, 2026). The six clips of the test are kept as they came, each with its results of section 6 on its record. They go to Brandon once, in the first status after they are kept, marked A and B, with no model name (section 9). They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. The Sound List told him "1. The model test. You listen and pick."; the manager's call changes the order of that, not his say. The manager tells him so once.
```

NEW:

```
- After the sound test: Review stop 2 (the manager's call, Dec 2, 2026). When row 1 ends, the sound test goes to Brandon as Review stop 2, in the first status after it, in Phase 2 or in whatever phase the build then is (section 9). The six clips of the model test are kept as they came, each with its results of section 6 on its record, and none is made again: the one remake of row 1 is for a take of the test list that failed a check. They are part of the stop, marked A and B, with no model name, and do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7), and the stop is delivered again with what changed. Nothing else is bought. What waits at the stop is everything after the sound test: rows 2 to 5, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops). His approval reaches the config only by the manager's addendum, as above; then rows 2 to 5 are bought, in whatever phase the build is.
```

## Change 312 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
Once the model test has given the price charged on each model, the builder writes on one `FOR THE MANAGER:` line what making the whole first pass again on the other model would cost in credits, and the manager tells Brandon that figure once (the manager's call, Dec 2, 2026).
```

NEW:

```
If he names the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it. The takes of the test list already kept are made again on it only where he asks, from the credits of row 7.
```

## Change 313 (C184+C216): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
If either differs, buying stops, the whole list is counted again at the charged price, and the manager gets the numbers at once. Nothing more is bought until the manager has answered.
```

NEW:

```
If either differs by one credit or more, buying stops, the whole list and the sound test are counted again at the charged price, and the manager gets the numbers at once. Nothing more is bought until the manager has answered. The manager then resizes the test list by addendum so that the sound test fits the first cap; no cue leaves the sound list. The first cap is never passed.
```

## Change 313 (C184+C216): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
If either differs, buying stops, the whole list is counted again at the charged price, and the manager gets the numbers at once. Nothing more is bought until the manager has answered.
```

NEW:

```
If either differs by one credit or more, buying stops, the whole list and the sound test are counted again at the charged price, and the manager gets the numbers at once. Nothing more is bought until the manager has answered. The manager then resizes the test list by addendum so that the sound test fits the first cap; no cue leaves the sound list. The first cap is never passed.
```

## Change 314 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
(the manager's number, set with the cap, as above). For row 7 it is `elevenlabs.cap`.
```

NEW:

```
(the manager's number, set with the cap, as above). For row 7 it is `elevenlabs.cap`. Both are read as the config then holds them: under the first cap the limit for row 1 is 2,400 credits, and what is left under it after the tests and the test list pays the remakes of row 1. Where the opener Brandon pasted names a smaller number than `elevenlabs.cap`, no paid call takes the running total past the opener's number until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
```

## Change 315 (C184): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- After each call the projection is run again: the running total plus every file still to buy in rows 1 to 4, at the measured price.
```

NEW:

```
- After each call the projection is run again: the running total plus everything still to buy in the rows that may then be bought, at the measured price: row 1 until his approval of the sound test is in the config, rows 2 to 4 after.
```

## Change 316 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
The ledger and the kept files of a cue are committed and pushed before the next cue is started (the planner's call, Dec 1, 2026).
```

NEW:

```
After each cue the ledger row and the record are committed and pushed to the public repo, and the kept files to the private one, before the next cue is started (the planner's call, Dec 1, 2026; the two repos are the manager's call, Dec 2, 2026, section 10).
```

## Change 317 (C185): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- The order stops at Review stop 2 (`kit/08-BUILD-ORDER.md`, The three review stops). By then the first pass and its remakes are bought. What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`). Where the buying ends after Phase 5 is marked done, the block of stop 2 comes in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is (the manager's call, Dec 2, 2026), as `kit/08-BUILD-ORDER.md`, The three review stops, says for stop 2. After it, no paid call is made until Brandon's answer has been passed on. Everything that costs nothing carries on.
```

NEW:

```
- The order stops at Review stop 2, which stands between row 1 and row 2 (`kit/08-BUILD-ORDER.md`, The three review stops). What waits there is everything after the sound test: rows 2 to 5, and the full cap. The block of stop 2 comes in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is (the manager's call, Dec 2, 2026). The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1. After it, no paid call is made but the remakes his own notes on the test ask for, until the manager's addendum has put his approval in the config. Everything that costs nothing carries on. Row 6 is not a stop: when row 5 ends, the samplers of everything kept go to him in the first status, with the credits spent of the cap, and nothing waits for an answer.
```

## Change 318 (C185): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
How a sound sounds stays `UNKNOWN` until Brandon has listened at Review stop 2 (the model test, earlier), and how the mix sounds
```

NEW:

```
How a sound sounds stays `UNKNOWN` until Brandon has listened to it: at Review stop 2 for the sounds of the sound test, in the samplers of row 6 for the rest (section 9). How the mix sounds
```

## Change 319 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
The take is checked as it comes back, and the loop is proven again on the file the world loads. A join that is mended on this side at no cost, or that fails only on the file that ships, is not a failed take.
```

NEW:

```
The take is checked as it comes back, and the loop is proven again on what the world plays: its slice of the decoded pack (section 10). A join that is mended on this side at no cost, or that fails only in the pack, is not a failed take.
```

## Change 320 (C187): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
It is kept under `music.sourceDir`. The original file is kept untouched there;
```

NEW:

```
It is kept under `music.sourceDir`, in the private sound repo and not in the public one (section 10). The original file is kept untouched there;
```

## Change 321 (C185): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
Which model is A is picked by seed for each sound and written in `audio/records/model-test.md`. Which clip was which is told at Review stop 2, or sooner if he asks.
```

NEW:

```
Which model is A is picked by seed for each sound and written in `audio/records/model-test.md`. Which clip was which is told once he has answered Review stop 2, or sooner if he asks.
- The bracket test: one short video, named by `export.files.soundBracketTest`. It plays each of the three sounds as the speech model made it from bracket tags, beside the same sound from the sound-effects model, while plain text on the screen names each plainly as what it is.
- The samplers of the sound test: one short video for each group of the test list, named by `export.files.soundTestSampler`. Each plays the kept file of every cue of that group in the test list once, with the same text on the screen as a sound sampler.
```

## Change 322 (C185): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
so he knows what he is hearing on his phone and a note can be as short as an id and two words.
```

NEW:

```
so he knows what he is hearing on his phone and a note can be as short as an id and two words. The samplers of everything kept go to him when row 5 ends (section 5, row 6).
- All of these are videos in the sampler's format, in the size their names give: plain text on a plain dark ground, nothing drawn on a picture. They reach him as attachments in the chat and are never committed to the public repo or published at an address (section 10).
```

## Change 323 (C185): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
- The model test goes to him once, in the first status after it is kept, from Phase 2 once the cap and the credits kept for his notes are each a number. It is not put on the `Decision needed:` line and he is not asked again; no row of buying waits for him (section 5). Review stop 2 shows the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which (`kit/08-BUILD-ORDER.md`, The three review stops). What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`). The stop holds every further paid ElevenLabs call.
```

NEW:

```
- Review stop 2 is the sound test (`review.stops`; `kit/08-BUILD-ORDER.md`, The three review stops). It is delivered in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is. The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1. It shows the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap. It holds every further paid ElevenLabs call, except the remakes his own notes on the test ask for. It asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (section 5, row 7), and the stop is delivered again with what changed. Nothing else is bought. What waits there is everything after the sound test: rows 2 to 5, and the full cap. His approval reaches the config only by the manager's addendum (section 5).
```

## Change 324 (C183): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
They are worked in the order he gives, with what is left under the cap.
```

NEW:

```
They are worked in the order he gives, with what is left under the cap in force.
```

## Change 325 (C187+C218): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
They are worked in the order he gives, with what is left under the cap in force.
```

NEW:

```
They are worked in the order he gives, with what is left under the cap in force.

## 10. Where the sound files live

The manager's call (Dec 2, 2026). It holds until Brandon has answered the question of where generated sound may live.

- The rule: "No generated sound is committed to this repo as a file of its own, and none is published at an address by itself." ElevenLabs' creative terms, Exhibit 4 (Sound Effects), section 2, STATED: you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds" (https://elevenlabs.io/creative-terms).
- The private sound repo is `Swamp-Temple-Expedition-Sound`, a private repo of Brandon's account (`elevenlabs.sourceRepo`). The lead creates it in Phase 0, on the word of the opener's sentence that names it (`kit/10-KICKOFF.md`, Start the build), and clones it at `audio/private/`, which the public repo ignores: `.gitignore` at its root ships with the kit and holds the lines `audio/private/` and `public/audio/`, and the lead checks both before the clone (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 7). It is not the build repo, which stays public.
- Its folders: `audio/private/sfx/source/` (every take as bought), `audio/private/sfx/ship/` (the files the world's packs are made from), `audio/private/packs/`, `audio/private/videos/` (samplers and the videos of the sound test), `audio/private/music/source/` (his music file, unchanged; `music.sourceDir`).
- No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer. Where the sentence on the private sound repo is missing from the opener Brandon pasted, the repo is not created and no paid call is made until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
- After each cue the ledger row and the record are committed and pushed to the public repo, and the kept files to the private one, before the next cue is started.
- The live world loads packs: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. Packs are built from `audio/private/sfx/ship/` and copied into `public/audio/` at build time; `public/audio/` is ignored by the public repo too. The live address is deployed from the lead's workspace, so it carries them. A loop is proven on what the world plays: its slice of the decoded pack.
- A deploy made from the public repo alone builds a silent world, and that is not a startup failure. How Brandon's own hosting gets the packs waits on his answer (`host.note`; `kit/05-ARCHITECTURE.md`, Hosting and the live address; `kit/10-KICKOFF.md`, After BUILD COMPLETE).
- Samplers, the videos of the sound test, stems and the mixed soundtrack as files of their own are never committed to the public repo and never published at an address. They reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture, which the terms allow.
- The public repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md`, and the pack index.
```

## Change 326 (C187+C218): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
They are worked in the order he gives, with what is left under the cap in force.
```

NEW:

```
They are worked in the order he gives, with what is left under the cap in force.

## 10. Where the sound files live

The manager's call (Dec 2, 2026). It holds until Brandon has answered the question of where generated sound may live.

- The rule: "No generated sound is committed to this repo as a file of its own, and none is published at an address by itself." ElevenLabs' creative terms, Exhibit 4 (Sound Effects), section 2, STATED: you may not "make Output available as isolated audio files or samples, or as part of any sound, sample, effects, or music library or other collection of sounds" (https://elevenlabs.io/creative-terms).
- The private sound repo is `Desert-Tomb-Expedition-Sound`, a private repo of Brandon's account (`elevenlabs.sourceRepo`). The lead creates it in Phase 0, on the word of the opener's sentence that names it (`kit/10-KICKOFF.md`, Start the build), and clones it at `audio/private/`, which the public repo ignores: `.gitignore` at its root ships with the kit and holds the lines `audio/private/` and `public/audio/`, and the lead checks both before the clone (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 7). It is not the build repo, which stays public.
- Its folders: `audio/private/sfx/source/` (every take as bought), `audio/private/sfx/ship/` (the files the world's packs are made from), `audio/private/packs/`, `audio/private/videos/` (samplers and the videos of the sound test), `audio/private/music/source/` (his music file, unchanged; `music.sourceDir`).
- No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer. Where the sentence on the private sound repo is missing from the opener Brandon pasted, the repo is not created and no paid call is made until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
- After each cue the ledger row and the record are committed and pushed to the public repo, and the kept files to the private one, before the next cue is started.
- The live world loads packs: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. Packs are built from `audio/private/sfx/ship/` and copied into `public/audio/` at build time; `public/audio/` is ignored by the public repo too. The live address is deployed from the lead's workspace, so it carries them. A loop is proven on what the world plays: its slice of the decoded pack.
- A deploy made from the public repo alone builds a silent world, and that is not a startup failure. How Brandon's own hosting gets the packs waits on his answer (`host.note`; `kit/05-ARCHITECTURE.md`, Hosting and the live address; `kit/10-KICKOFF.md`, After BUILD COMPLETE).
- Samplers, the videos of the sound test, stems and the mixed soundtrack as files of their own are never committed to the public repo and never published at an address. They reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture, which the terms allow.
- The public repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md`, and the pack index.
```

## Change 327 (C197+C215): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
Where the opener Brandon pasted names a smaller number than `elevenlabs.cap`, no paid call takes the running total past the opener's number until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
```

NEW:

```
Where the ElevenLabs line of the opener Brandon pasted names a smaller number than `elevenlabs.cap`, or no number, no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
```

## Change 327 (C197+C215): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
Where the opener Brandon pasted names a smaller number than `elevenlabs.cap`, no paid call takes the running total past the opener's number until the manager's addendum (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
```

NEW:

```
Where the ElevenLabs line of the opener Brandon pasted names a smaller number than `elevenlabs.cap`, or no number, no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth).
```

## Change 328 (C201): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
a trimmed or extended copy is saved as a new file beside it.
```

NEW:

```
a trimmed or extended copy is saved as a new file beside it. Where the private sound repo does not exist when his file arrives, the file is kept at the same path in the lead's workspace, which this repo ignores, and is pushed once the repo exists; it is never committed to this repo.
```

## Change 329 (C203): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
Where the first pass and its remakes (rows 1 to 5 of `elevenlabs.order`) still fit inside the limit at the charged price, on the model in use or on the other model, the manager answers alone and names the model; a change of model comes by the manager's addendum, as above. Where they fit on neither, the manager puts the numbers to Brandon once, and buying goes on meanwhile in the order of spending, inside the limit: it stops before the call that would pass it, and the build reports what is unmade and what it would cost.
```

NEW:

```
Where the first pass and its remakes (rows 1 to 5 of `elevenlabs.order`) still fit inside the full cap less the credits kept for his notes under it (`elevenlabs.capAfterSoundTest`, `elevenlabs.heldForNotesNote`) at the charged price, on the model in use or on the other model, the manager answers alone and names the model; a change of model comes by the manager's addendum, as above. Where they fit on neither, the manager puts the numbers to Brandon once. Either way the sound test goes on once the manager has answered, as the addendum resized it, inside the first cap: buying stops before the call that would pass the limit, and the build reports what is unmade and what it would cost.
```

## Change 330 (C204): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
It does not wait for the other steps of the phase.
```

NEW:

```
It does not wait for the other steps of the phase. Before the first paid call, in every build, a dry run of `npm run sound` adds up the planned credits of every row, U01 and U02 among them, and must equal `totals`; it costs nothing.
```

## Change 331 (C204): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
and buys nothing more on rows 2 to 5 until the addendum; no other work waits.
```

NEW:

```
and buys nothing more on rows 2 to 5 until the addendum; no other work waits. Row 1 goes on: the sound test is how he hears both models.
```

## Change 332 (C204): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
"No voice" stands for the world and the film (`elevenlabs.voice`).
```

NEW:

```
"No voice" stands for the world and the film (`elevenlabs.voice`). The three clips of the bracket test are kept as they came, each with its results of section 6 on its record, and none is made again. The rules of a sound-effects call, a set length and a set ending among them (section 4), are not asked of them: they come from a speech model.
```

## Change 333 (C204): `kit/12-SOUND.md`, kits S, D, 1 place a kit

OLD:

```
`audio/private/videos/` (samplers and the videos of the sound test), `audio/private/music/source/`
```

NEW:

```
`audio/private/videos/` (samplers and the videos of the sound test), `audio/private/mix/` (stems and the mixed soundtracks), `audio/private/music/source/`
```

## Change 334 (C206+C220): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
the rows of `ASSETS.md`, and the pack index.
```

NEW:

```
the rows of `ASSETS.md`, and the pack index, `audio/packs.json` (`elevenlabs.sourceRepo.packIndex`): text that names each pack, each sound in it, and that sound's start and length. It is not under `public/audio/`, which the public repo ignores: the world's code imports it at build time, so the live world gets it inside its code and not as a file of its own.
```

## Change 334 (C206+C220): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
the rows of `ASSETS.md`, and the pack index.
```

NEW:

```
the rows of `ASSETS.md`, and the pack index, `audio/packs.json` (`elevenlabs.sourceRepo.packIndex`): text that names each pack, each sound in it, and that sound's start and length. It is not under `public/audio/`, which the public repo ignores: the world's code imports it at build time, so the live world gets it inside its code and not as a file of its own.
```

## Change 335 (C211): `kit/12-SOUND.md`, kits S, D, 2 places a kit

OLD:

```
What waits there is everything after the sound test: rows 2 to 5, and the full cap.
```

NEW:

```
What waits there is everything after the sound test: rows 2 to 5, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them (`kit/08-BUILD-ORDER.md`, The three review stops).
```

## Change 393 (C216): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for, rounded to the nearest credit. The first call on the other model is compared the same way.
```

NEW:

```
That call is the model test's own clip of that sound on that model, one of the six, and is not bought a second time. What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for. A difference of less than one credit is the account's rounding: it is logged and buying goes on (1.5 seconds at 11 credits a second is 16.5, so a charge of 16 or of 17 passes; `elevenlabs.priceTest.plannedCredits` counts 17). The first call on the other model is compared the same way.
```

## Change 394 (C216): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for, rounded to the nearest credit. The first call on the other model is compared the same way.
```

NEW:

```
That call is the model test's own clip of that sound on that model, one of the six, and is not bought a second time. What was charged is compared with `elevenlabs.statedPrices.soundCreditsPerSecond` times the seconds asked for. A difference of less than one credit is the account's rounding: it is logged and buying goes on (1.5 seconds at 11 credits a second is 16.5, so a charge of 16 or of 17 passes; `elevenlabs.priceTest.plannedCredits` counts 17). The first call on the other model is compared the same way.
```

## Change 398 (C217): `kit/12-SOUND.md`, kits S, 1 place a kit

OLD:

```
Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order.
```

NEW:

```
Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. One exception: the remakes Brandon's notes at Review stop 2 ask for are row 7, and they are bought at once, while rows 2 to 5 still wait.
```

## Change 399 (C217): `kit/12-SOUND.md`, kits D, 1 place a kit

OLD:

```
Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order.
```

NEW:

```
Nothing lower is bought while something higher is unmade; a file marked failed does not hold the order. One exception: the remakes Brandon's notes at Review stop 2 ask for are row 7, and they are bought at once, while rows 2 to 5 still wait.
```
