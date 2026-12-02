# Ninth round: what changed in your files (kit_build_order_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 87 (C185+C221): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
Sound buying runs from Phase 2 on, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number.
```

NEW:

```
Sound buying runs from the start of Phase 2, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, the private sound repo exists and no hold of the opener check stands (Phase 0, step 1): first the sound test, which is row 1 of `elevenlabs.order`, and then the rest, once Brandon has approved the sound test (Review stop 2).
```

## Change 87 (C185+C221): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
Sound buying runs from Phase 2 on, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number.
```

NEW:

```
Sound buying runs from the start of Phase 2, once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, the private sound repo exists and no hold of the opener check stands (Phase 0, step 1): first the sound test, which is row 1 of `elevenlabs.order`, and then the rest, once Brandon has approved the sound test (Review stop 2).
```

## Change 88 (C184): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
A sound that waits for credits, or for a cap, is logged as waiting, with its cost.
```

NEW:

```
A sound that waits for credits, for a cap, or for his approval of the sound test, is logged as waiting, with its cost.
```

## Change 89 (C190): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
A kit says draft when the "Build:" line of `kit/PROGRESS.md` reads "Build: not started. This kit is a draft and on hold.", or when the first lines of `kit/10-KICKOFF.md` say so; the manager rewrites both when the kit is made final.
```

NEW:

```
A kit says draft when the "Build:" line of `kit/PROGRESS.md` says so, as it did until this kit was made final ("Build: not started. This kit is a draft and on hold."), or when the first lines of `kit/10-KICKOFF.md` say so; the manager rewrote both when this kit was made final, on Dec 2, 2026.
```

## Change 90 (C182): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
`film.finalResolution` (his answer may be "Ask before final render"), `review.words` and `keysPendingWords` must hold his words.
```

NEW:

```
`film.finalResolution` must hold one of the four answers of the opener (`kit/shared/openers.md`), and `film.finalResolutionWords`, `review.words` and `keysPendingWords` must hold his words.
```

## Change 91 (C182): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
and `film.finalResolution`, `review.words` and `keysPendingWords` hold his words. Log the check in `kit/PROGRESS.md` with these six as they read.
```

NEW:

```
`film.finalResolution` holds one of the four answers of the opener, and `film.finalResolutionWords`, `review.words` and `keysPendingWords` hold his words. Log the check in `kit/PROGRESS.md` with these seven keys as they read.
```

## Change 92 (C197+C215+C221+C222+C225): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
Record the opener under "Opener" in `kit/PROGRESS.md`; if a record is already there and differs, correct it.
```

NEW:

```
Record the opener under "Opener" in `kit/PROGRESS.md`; if a record is already there and differs, correct it. Then the opener check, which runs because the opener is Brandon's to paste and he may change a line before he pastes (the manager's call (Dec 2, 2026)). Compare the opener with the config, line by line: the final resolution (`film.finalResolution`), the ElevenLabs budget (`elevenlabs.cap`), the quality clock (`quality.hours`), the review stops (`review.stops`), and the three sentences of its Notes on the hold, the pictures and the private sound repo (`hold.liftedWords`, `keysPendingWords`, `elevenlabs.sourceRepo`). A field of the opener that is missing is the first-minute check of `kit/shared/openers.md`: stop and ask for it. Where a line differs from the config, or one of the three sentences is missing from its Notes, log both as they read under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum. Either is a hold of the opener check. Write the result of the check on the "Opener hold" line under Status in `kit/PROGRESS.md`: `none`, or what is held back. `npm run sound` makes no paid call unless that line reads `none`, and a hold written there is changed to `none` only on the manager's addendum. Where the sentence on the pictures is missing, the pictures of `keys` stay the targets by the manager's call, and no message to him says that Brandon approved the set until the manager's addendum brings his words on it: where a message would say "its approved picture", it says "its picture".
```

## Change 92 (C197+C215+C221+C222+C225): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
Record the opener under "Opener" in `kit/PROGRESS.md`; if a record is already there and differs, correct it.
```

NEW:

```
Record the opener under "Opener" in `kit/PROGRESS.md`; if a record is already there and differs, correct it. Then the opener check, which runs because the opener is Brandon's to paste and he may change a line before he pastes (the manager's call (Dec 2, 2026)). Compare the opener with the config, line by line: the final resolution (`film.finalResolution`), the ElevenLabs budget (`elevenlabs.cap`), the quality clock (`quality.hours`), the review stops (`review.stops`), and the three sentences of its Notes on the hold, the pictures and the private sound repo (`hold.liftedWords`, `keysPendingWords`, `elevenlabs.sourceRepo`). A field of the opener that is missing is the first-minute check of `kit/shared/openers.md`: stop and ask for it. Where a line differs from the config, or one of the three sentences is missing from its Notes, log both as they read under "Notes from Brandon" in `kit/PROGRESS.md`, write one `FOR THE MANAGER:` line, change no config, and keep building from the config. Two things follow at once, because they only ever lower a spend: where the opener's ElevenLabs line names a smaller number than `elevenlabs.cap`, or no number, no paid call is made until the manager's addendum, which, where the line names a number, sets the cap to it and with it the credits kept for his notes and the test list; and where the sentence on the private sound repo is missing, the repo is not created and no paid call is made until the manager's addendum. Either is a hold of the opener check. Write the result of the check on the "Opener hold" line under Status in `kit/PROGRESS.md`: `none`, or what is held back. `npm run sound` makes no paid call unless that line reads `none`, and a hold written there is changed to `none` only on the manager's addendum. Where the sentence on the pictures is missing, the pictures of `keys` stay the targets by the manager's call, and no message to him says that Brandon approved the set until the manager's addendum brings his words on it: where a message would say "its approved picture", it says "its picture".
```

## Change 93 (C188): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
An opener line that reads "ElevenLabs budget: none yet. No call to ElevenLabs of any kind, not even a test, until Brandon gives a number." means the cap is empty.
```

NEW:

```
The opener's line on the ElevenLabs budget names the first cap, and says that the full cap comes only after Brandon has heard the sound test and approved it (`kit/10-KICKOFF.md`, Start the build). Where the line he pasted names another number than `elevenlabs.cap`, or no number, the opener check of step 1 says what follows.
```

## Change 94 (C187+C218+C220+C224): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound). No paid call is made in this phase.
```

NEW:

```
If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound), and read the account's plan the same way, at no cost, for the ElevenLabs row of `ASSETS.md`, Terms of the tools (`kit/06-ASSETS.md`, Terms of the tools). The cap holds a number now, so both are read in this phase. Then the private sound repo (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). It is created whatever `elevenlabs.cap` reads: his music file, the stems and the mixed soundtracks are kept in it too. The lead creates it, on the word of the opener's sentence that names it (step 1), as a private repo of Brandon's account, clones it at `audio/private/`, which the public repo ignores, and makes a test push to it. The Git ignore file, `.gitignore` at the root of the public repo, ships with the kit and holds the lines `audio/private/` and `public/audio/`. The lead reads it before the clone and, if a line is missing, adds it and commits that first; after the clone, `git status` in the public repo must list nothing under `audio/private/`. The lead then tests whether a helper can clone it and push to it. No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer (the manager's call (Dec 2, 2026)). No paid call is made in this phase.
```

## Change 94 (C187+C218+C220+C224): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound). No paid call is made in this phase.
```

NEW:

```
If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, test also, at no cost, whether a helper can read the ElevenLabs account's remaining credits with the saved credential (`kit/12-SOUND.md`, 4. Making a sound), and read the account's plan the same way, at no cost, for the ElevenLabs row of `ASSETS.md`, Terms of the tools (`kit/06-ASSETS.md`, Terms of the tools). The cap holds a number now, so both are read in this phase. Then the private sound repo (`elevenlabs.sourceRepo`; `kit/12-SOUND.md`, 10. Where the sound files live). It is created whatever `elevenlabs.cap` reads: his music file, the stems and the mixed soundtracks are kept in it too. The lead creates it, on the word of the opener's sentence that names it (step 1), as a private repo of Brandon's account, clones it at `audio/private/`, which the public repo ignores, and makes a test push to it. The Git ignore file, `.gitignore` at the root of the public repo, ships with the kit and holds the lines `audio/private/` and `public/audio/`. The lead reads it before the clone and, if a line is missing, adds it and commits that first; after the clone, `git status` in the public repo must list nothing under `audio/private/`. The lead then tests whether a helper can clone it and push to it. No paid call is made until the private sound repo exists and a test push to it has succeeded. If it cannot be made, the lead writes one `FOR THE MANAGER:` line, makes no paid call, and builds everything that costs nothing. If a helper cannot clone or push it, the lead is the buyer (the manager's call (Dec 2, 2026)). No paid call is made in this phase.
```

## Change 95 (C182): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
These are the first of the measured numbers the Phase 7 questions need.
```

NEW:

```
These are the first of the measured numbers the Phase 7 question on the render host needs.
```

## Change 96 (C187): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
and the opener recorded; every version pinned;
```

NEW:

```
and the opener recorded, with what the opener check found; the private sound repo created and cloned at `audio/private/`, and a test push to it succeeded, or why not logged and sent to the manager; every version pinned;
```

## Change 97 (C189): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
the picture hashes match, or a pending picture's warning is logged and sent to the manager;
```

NEW:

```
the picture hashes match, or the warning for a picture of `keysPending` is logged and sent to the manager;
```

## Change 98 (C184+C221+C224): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
9. Sound. `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) starts at the top of `elevenlabs.order`, which is the model test, on both models. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026), and the buying carries on through the phases that follow (`kit/12-SOUND.md`, 5. Spending). The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.
```

NEW:

```
9. Sound. This step is started at the start of the phase and does not wait for steps 1 to 8 (the manager's call (Dec 2, 2026)). `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. The prompts of the model test and of the test list are written before the first paid call, at no cost; the prompts of the rest of the list before row 2 (`kit/12-SOUND.md`, 4. Making a sound). If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, and the private sound repo exists and a test push to it has succeeded (Phase 0, step 7), and no hold of the opener check stands (Phase 0, step 1), buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) buys row 1 of `elevenlabs.order`, the sound test (`elevenlabs.soundTest`), inside the first cap less the credits kept for his notes (`elevenlabs.cap` less `elevenlabs.heldForNotes`). In this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026); then, after the free fixes, one remake of each take of the test list that failed a check (`kit/12-SOUND.md`, 5. Spending). If the account refuses the model of the bracket test or its call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. When row 1 ends, the sound test goes to Brandon as Review stop 2, in the first status after it ends, in this phase or in whatever phase the build then is (The three review stops, below). The clips of the model test are part of the stop, marked A and B, with no model name; they do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought once the manager's addendum has put his approval in the config, in Phase 5 or in whatever phase the build then is (Phase 5, below). If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number, an approval of the sound test or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.
```

## Change 98 (C184+C221+C224): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
9. Sound. `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) starts at the top of `elevenlabs.order`, which is the model test, on both models. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026), and the buying carries on through the phases that follow (`kit/12-SOUND.md`, 5. Spending). The test's clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.
```

NEW:

```
9. Sound. This step is started at the start of the phase and does not wait for steps 1 to 8 (the manager's call (Dec 2, 2026)). `npm run sound` is built with the ledger and the machine checks of `kit/12-SOUND.md`, 6. Checks that need no ears. The prompts of the model test and of the test list are written before the first paid call, at no cost; the prompts of the rest of the list before row 2 (`kit/12-SOUND.md`, 4. Making a sound). If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, and the private sound repo exists and a test push to it has succeeded (Phase 0, step 7), and no hold of the opener check stands (Phase 0, step 1), buying does not wait for Phase 5: the buyer (`kit/12-SOUND.md`, 4. Making a sound) buys row 1 of `elevenlabs.order`, the sound test (`elevenlabs.soundTest`), inside the first cap less the credits kept for his notes (`elevenlabs.cap` less `elevenlabs.heldForNotes`). In this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`, which is the manager's pick (Dec 2, 2026); then, after the free fixes, one remake of each take of the test list that failed a check (`kit/12-SOUND.md`, 5. Spending). If the account refuses the model of the bracket test or its call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. When row 1 ends, the sound test goes to Brandon as Review stop 2, in the first status after it ends, in this phase or in whatever phase the build then is (The three review stops, below). The clips of the model test are part of the stop, marked A and B, with no model name; they do not go to him earlier in a status of their own. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought once the manager's addendum has put his approval in the config, in Phase 5 or in whatever phase the build then is (Phase 5, below). If a clip on the model in use fails a check that the other model's clip passes, the builder writes one `FOR THE MANAGER:` line and buying goes on. If the cap or the credits kept for his notes holds no number, no call is made, not even a test [HOUSE-RULES 17], and every event is built silent. A number, an approval of the sound test or a model's name typed in the build chat changes no config; the rule is in Phase 5, below.
```

## Change 99 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
If `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number, also the clips of the model test, once, marked A and B, with no model name, in the first status after they are kept. They come with no question.
```

NEW:

```
If row 1 of `elevenlabs.order` ends in this phase, also Review stop 2, the sound test, in the first status after row 1 ends (The three review stops, below). Where row 1 ends later, the stop comes in the phase the build is then in.
```

## Change 100 (C185+C219): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
every part registered; judged list written.
Review stop: no.
```

NEW:

```
every part registered; judged list written.
Review stop: yes, stop 2, when row 1 of `elevenlabs.order` ends. It holds further paid ElevenLabs calls and never the gate of this phase. While rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them (The three review stops, below).
```

## Change 100 (C185+C219): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
every part registered; judged list written.
Review stop: no.
```

NEW:

```
every part registered; judged list written.
Review stop: yes, stop 2, when row 1 of `elevenlabs.order` ends. It holds further paid ElevenLabs calls and never the gate of this phase. While rows 2 to 5 of `elevenlabs.order` wait for his approval, the final render and `BUILD COMPLETE` wait for them (The three review stops, below).
```

## Change 101 (C189): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
its views, its keys and pending pictures, its settled points,
```

NEW:

```
its views, its keys and any picture of `keysPending`, its settled points,
```

## Change 102 (C184+C221): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
1. The model test comes first (`elevenlabs.modelTest`): the same three sounds made once on each sound model. It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number. It is bought in Phase 2 once both hold a number, or, where they come later, as soon as the manager's addendum has put them in the config. Its clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. Rows 2 and on follow row 1 at once, and no other work waits (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
1. The sound test comes first (`elevenlabs.soundTest`): the price test, the model test (`elevenlabs.modelTest`: the same three sounds made once on each sound model), the bracket test (`elevenlabs.bracketTest`), and one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`). It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number, the private sound repo, and no hold of the opener check (Phase 0, step 1). It is bought from the start of Phase 2 (Phase 2, step 9), or, where the numbers come later, as soon as the manager's addendum has put them in the config. It goes to Brandon as Review stop 2, in the first status after row 1 ends. The clips of the model test are part of the stop, marked A and B, with no model name. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). No other work waits (`kit/12-SOUND.md`, 5. Spending).
```

## Change 102 (C184+C221): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
1. The model test comes first (`elevenlabs.modelTest`): the same three sounds made once on each sound model. It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number. It is bought in Phase 2 once both hold a number, or, where they come later, as soon as the manager's addendum has put them in the config. Its clips go to Brandon once, in the first status after they are kept, marked A and B, with no model name. They are not put on the `Decision needed:` line and he is not asked again. Which clip was which is told at Review stop 2, or sooner if he asks. Rows 2 and on follow row 1 at once, and no other work waits (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
1. The sound test comes first (`elevenlabs.soundTest`): the price test, the model test (`elevenlabs.modelTest`: the same three sounds made once on each sound model), the bracket test (`elevenlabs.bracketTest`), and one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`). It is row 1 of `elevenlabs.order` and needs the cap and the credits kept for his notes, each a number, the private sound repo, and no hold of the opener check (Phase 0, step 1). It is bought from the start of Phase 2 (Phase 2, step 9), or, where the numbers come later, as soon as the manager's addendum has put them in the config. It goes to Brandon as Review stop 2, in the first status after row 1 ends. The clips of the model test are part of the stop, marked A and B, with no model name. Which clip was which is told once he has answered Review stop 2, or sooner if he asks. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). No other work waits (`kit/12-SOUND.md`, 5. Spending).
```

## Change 103 (C184): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
2. `elevenlabs.soundModel` is the manager's pick (Dec 2, 2026), and the first pass is bought on it. Brandon may overrule it by ear; `elevenlabs.soundModelWords` says whether he has named a model. Buying carries on, on the model in use, by `elevenlabs.order`, top to bottom, up to Review stop 2 (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
2. Rows 2 to 5 of `elevenlabs.order` are bought only once `elevenlabs.soundTest.approvedWords` holds Brandon's words approving the sound test. His approval reaches the config only by the manager's addendum, which in the same commit sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest`, the full cap (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`. `elevenlabs.soundModel` is the manager's pick (Dec 2, 2026), and the first pass is bought on it. Brandon may overrule it by ear; `elevenlabs.soundModelWords` says whether he has named a model. If he names the other model at Review stop 2, the manager's addendum sets it and the first pass is bought on it. The takes of the test list already kept are made again on it only where he asks, from the credits of row 7. Buying then carries on, on the model in use, by `elevenlabs.order`, top to bottom, through row 5, in whatever phase the build is (`kit/12-SOUND.md`, 5. Spending). A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again.
```

## Change 104 (C184): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
4. The samplers: one for each group of `sound/cues.json` that has kept sounds (`kit/12-SOUND.md`, 9. What Brandon hears).
```

NEW:

```
4. The samplers: one for each group of `sound/cues.json` that has kept sounds (`kit/12-SOUND.md`, 9. What Brandon hears). They are row 6 of `elevenlabs.order`, which buys nothing: the samplers of everything kept go to Brandon in the first status after row 5 ends, with the credits spent of the cap. It is not a stop and nothing waits for an answer. They reach him as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 105 (C185+C223+C225): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
Review stop 2 then reads `not reached` and holds nothing.
```

NEW:

```
Review stop 2 then reads `not reached` and holds nothing. The same holds wherever stop 2 reads `not reached` and no paid call can be made as things stand: a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer (The three review stops, How they run).

If his approval of the sound test has not reached the config when this phase is reached: nothing of rows 2 to 5 is bought, and no other work waits. Step 3 runs on the sounds that are kept, every other event stays silent, and each file not bought is logged as waiting, with its cost. Rows 2 to 5 are bought, placed and sent as soon as the manager's addendum has come, in whatever phase the build then is.
```

## Change 105 (C185+C223+C225): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
Review stop 2 then reads `not reached` and holds nothing.
```

NEW:

```
Review stop 2 then reads `not reached` and holds nothing. The same holds wherever stop 2 reads `not reached` and no paid call can be made as things stand: a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer (The three review stops, How they run).

If his approval of the sound test has not reached the config when this phase is reached: nothing of rows 2 to 5 is bought, and no other work waits. Step 3 runs on the sounds that are kept, every other event stays silent, and each file not bought is logged as waiting, with its cost. Rows 2 to 5 are bought, placed and sent as soon as the manager's addendum has come, in whatever phase the build then is.
```

## Change 106 (C183): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
A cap that arrives later comes in only by the manager's addendum. After a build has started, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` change only that way: by a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change.
```

NEW:

```
A cap that arrives later comes in only by the manager's addendum, and so does the full cap. After a build has started, six keys change only that way, `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`: by a file in `kit/addenda/` that quotes Brandon's own words with their date, committed together with the config change. The cap is raised only by the addendum that quotes his own words approving the sound test, with their date, and puts them in `elevenlabs.soundTest.approvedWords`; in the same commit it sets `elevenlabs.cap` to `elevenlabs.capAfterSoundTest` (or to another number, if he names one), `elevenlabs.capWords` and `elevenlabs.heldForNotes`.
```

## Change 107 (C184): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
`npm run sound` buys only once the config holds both numbers; the buying then starts at row 1 of `elevenlabs.order`, in whatever phase the build is, and rows 2 and on follow at once. A builder who gets a number typed in the build chat logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line, edits no config, buys nothing, and keeps building.
```

NEW:

```
`npm run sound` buys only once the config holds both numbers and the private sound repo exists; the buying then starts at row 1 of `elevenlabs.order`, the sound test, in whatever phase the build is. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). A builder who gets a number, or an approval of the sound test, typed in the build chat logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line, edits no config, buys nothing on it, and keeps building.
```

## Change 108 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Brandon receives, as Review stop 2: the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; and the model test again beside them, with which clip was which. The block says what waits there: the credits kept for his notes (`elevenlabs.heldForNotes`). By then the first pass and its remakes are bought. The clips of the model test went to him once, in the first status after they were kept.
```

NEW:

```
Brandon receives: the samplers of everything kept, one for each group, in the first status after row 5 of `elevenlabs.order` ends, with the credits spent of the cap (row 6). They come with no question: it is not a stop and nothing waits for an answer. Review stop 2, the sound test, reached him from Phase 2 (The three review stops, below).
```

## Change 109 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Done when: every row of `elevenlabs.order` above Review stop 2 has a kept file, or is logged as waiting with its cost, or as not bought with its reason;
```

NEW:

```
Done when: every file of rows 1 to 5 of `elevenlabs.order` is kept, or is logged as waiting with its cost, or as not bought with its reason;
```

## Change 110 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
`CREDITS.md` carries the sound lines; the `REVIEW` block of stop 2 delivered; or, where rows of `elevenlabs.order` still wait for his cap, or for the manager's addendum, the line of Review stop 2 under Status stays `not reached` and one line under Open items in `kit/PROGRESS.md` says that Review stop 2 is owed and what it waits for (the manager's call, Dec 2, 2026). That line goes when the block is delivered.
```

NEW:

```
`CREDITS.md` carries the sound lines; the samplers of row 6 sent; or, where rows of `elevenlabs.order` still wait for his cap, for his approval of the sound test, or for the manager's addendum, one line under Open items in `kit/PROGRESS.md` says which rows are owed, with the samplers of row 6, and what they wait for (the manager's call, Dec 2, 2026). That line goes when the samplers are sent. Where row 1 has not ended, the line of Review stop 2 under Status stays `not reached`, and the same line under Open items says that Review stop 2 is owed.
```

## Change 111 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Review stop: yes, stop 2. It holds only further paid ElevenLabs calls.
```

NEW:

```
Review stop: no.
```

## Change 112 (C190): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
The three stops are the manager's proposal of Dec 1, 2026. Brandon's answer on them is `review.words`.
```

NEW:

```
The three stops are the manager's proposal of Dec 1, 2026, settled by Brandon's words of Dec 2, 2026 (`review.words`); the second, the sound test, is his own (`elevenlabs.capWords`). The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1.
```

## Change 113 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
2. Stop 2, Phase 5. Shows: the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which. What waits there is the credits kept for his notes (`elevenlabs.heldForNotes`); by then the first pass and its remakes are bought. Holds: every further paid ElevenLabs call. The clips of the model test (the same three sounds on each sound model, marked A and B, with no model name) go to him once, in the first status after they are kept, from Phase 2 once the cap and the credits kept for his notes each hold a number; they come with no question, and the buying goes on, on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). Where the buying ends after Phase 5 is marked done, the block of stop 2 is delivered in the first status after row 5 of `elevenlabs.order` ends, in whatever phase the build then is (the manager's call, Dec 2, 2026).
```

NEW:

```
2. Stop 2, Phase 2. Shows: the sound test: the model test, marked A and B, with no model name; the bracket test, named as what it is; one sampler for each group of the test list; the credits spent of the first cap. It is made of videos in the sampler's format, 1280x720, plain text on a plain dark ground, nothing drawn on a picture: the model test (each of the three sounds twice, marked A and B, no model name); the bracket test (each of the three sounds as the speech model made it from bracket tags, beside the same sound from the sound-effects model, each named plainly as what it is); one sampler for each group of the test list (`kit/12-SOUND.md`, 9. What Brandon hears). The videos reach him as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live). Holds: every further paid ElevenLabs call, except the remakes his own notes on the test ask for. What waits there is everything after the sound test: rows 2 to 5 of `elevenlabs.order`, and the full cap (`elevenlabs.capAfterSoundTest`); and while those rows wait, the final render and `BUILD COMPLETE` wait for them (How they run, below). The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force (row 7), and the stop is delivered again with what changed. Nothing else is bought. His approval reaches the config only by the manager's addendum (Phase 5, "A cap that arrives later"); then rows 2 to 5 are bought, in whatever phase the build is. Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. The block of stop 2 is delivered in the first status after row 1 of `elevenlabs.order` ends, in Phase 2 or in whatever phase the build then is (the manager's call (Dec 2, 2026)).
```

## Change 114 (C191): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
- At a stop, deliver the `REVIEW` block with its files, tell the manager in one line, and go straight on with everything the stop does not hold.
```

NEW:

```
- At a stop, deliver the `REVIEW` block with its files, tell the manager in one line, and go straight on with everything the stop does not hold.
- At a review stop no picture or video sent is taller than about 1.5 times its width. The `REVIEW` block, with its one question, is the first message of the stop; where one message cannot carry every file, the rest follow at once in the next (the manager's call (Dec 2, 2026)).
- If the row of the picture generator in `ASSETS.md` still holds an UNKNOWN when a review stop is first delivered, whichever of the three that is, the block of that stop names it in one line, with no question (`kit/06-ASSETS.md`, Terms of the tools).
```

## Change 115 (C198+C214+C223+C225): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
- Stop 2 with no answer: no further paid call is made. Everything else is built, and events with no sound stay silent.
```

NEW:

```
- Stop 2 with no answer: no further paid call is made, except the remakes his own notes on the test ask for. Everything else is built, and events with no sound stay silent. Where the sound test has been delivered and the whole-film preview of Review stop 3 does not carry rows 2 to 5 of `elevenlabs.order`, because they still wait for his approval or are not yet all bought and placed, the block of stop 3 says so in one line, and stop 3 is delivered again once those rows have ended, each file of them kept and placed or logged as unmade with its reason. Placing them is a change the freeze allows the teams (Phase 6, step 4): they fill their events and move no timing. The freeze is logged again on the commit that holds them; the new delivery is made from that commit, names it and carries a new whole-film preview; the stills of the earlier delivery stand, since placing a sound changes no picture. The final render and `BUILD COMPLETE` wait for them, and for his answer to that delivery: an approval he gave to the earlier one stands for what it showed, and the new delivery asks the same one thing of the film with its sound (the manager's call, Dec 2, 2026).
- Stop 3 again for the music: where his music file arrives after a delivery of stop 3, the cut is re-timed to its bars (Phase 6, step 4), the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview. The final render waits for his answer to that delivery (the manager's call, Dec 2, 2026).
- Stop 3 while no sound can be bought: where Review stop 2 reads `not reached` when Review stop 3 is delivered and no paid call can be made as things stand (the config holds no number, a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer), stop 2 holds nothing. A sound that is not made never holds a gate (`AGENTS.md`, Stop conditions, 4), and it does not hold the final render either: the block of stop 3 says in one line what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves; his approval of that delivery then accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says in one line what generated sound the film carries and that the rest is still to be bought, the final render waits until row 1 of `elevenlabs.order` has ended and stop 2 is delivered, and from then on the line "Stop 2 with no answer", above, holds (the manager's call, Dec 2, 2026).
```

## Change 115 (C198+C214+C223+C225): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
- Stop 2 with no answer: no further paid call is made. Everything else is built, and events with no sound stay silent.
```

NEW:

```
- Stop 2 with no answer: no further paid call is made, except the remakes his own notes on the test ask for. Everything else is built, and events with no sound stay silent. Where the sound test has been delivered and the whole-film preview of Review stop 3 does not carry rows 2 to 5 of `elevenlabs.order`, because they still wait for his approval or are not yet all bought and placed, the block of stop 3 says so in one line, and stop 3 is delivered again once those rows have ended, each file of them kept and placed or logged as unmade with its reason. Placing them is a change the freeze allows the teams (Phase 6, step 4): they fill their events and move no timing. The freeze is logged again on the commit that holds them; the new delivery is made from that commit, names it and carries a new whole-film preview; the stills of the earlier delivery stand, since placing a sound changes no picture. The final render and `BUILD COMPLETE` wait for them, and for his answer to that delivery: an approval he gave to the earlier one stands for what it showed, and the new delivery asks the same one thing of the film with its sound (the manager's call, Dec 2, 2026).
- Stop 3 again for the music: where his music file arrives after a delivery of stop 3, the cut is re-timed to its bars (Phase 6, step 4), the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview. The final render waits for his answer to that delivery (the manager's call, Dec 2, 2026).
- Stop 3 while no sound can be bought: where Review stop 2 reads `not reached` when Review stop 3 is delivered and no paid call can be made as things stand (the config holds no number, a hold of the opener check stands, the private sound repo could not be made, the ElevenLabs key is missing or cannot be used, paid calls fail, or buying has stopped for the manager's answer), stop 2 holds nothing. A sound that is not made never holds a gate (`AGENTS.md`, Stop conditions, 4), and it does not hold the final render either: the block of stop 3 says in one line what generated sound the film carries, if any, why it carries no more, and that the final film is rendered with that sound and no more if he approves; his approval of that delivery then accepts the film as it showed it. Where a paid call can still be made, the block of stop 3 says in one line what generated sound the film carries and that the rest is still to be bought, the final render waits until row 1 of `elevenlabs.order` has ended and stop 2 is delivered, and from then on the line "Stop 2 with no answer", above, holds (the manager's call, Dec 2, 2026).
```

## Change 116 (C198): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Review stop 1 (recording the full film), Review stop 3 (the final render and `BUILD COMPLETE`), the music file, the two questions asked before the final render (the resolution, and then the render host), and the prompt text if it is still missing
```

NEW:

```
Review stop 1 (recording the full film), Review stop 2 (rows 2 to 5 of `elevenlabs.order`, and with them the final render and `BUILD COMPLETE`), Review stop 3 (the final render and `BUILD COMPLETE`), the music file, the one question before the final render (the render host), and the prompt text if it is still missing
```

## Change 117 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
(a sound model, if he names one; what the credits kept for his notes go to at stop 2; anything he says about the walker's hands at stop 1), then carry on. A sound model he names, or a cap, is logged under "Notes from Brandon" in `kit/PROGRESS.md` and sent to the manager in one `FOR THE MANAGER:` line. It reaches the config only by the manager's addendum (the model's name in `elevenlabs.soundModel` and his words with their date in `elevenlabs.soundModelWords`), and no buying starts on his quoted words alone
```

NEW:

```
(a sound model, if he names one; his notes on the sound test at stop 2; anything he says about the walker's hands at stop 1), then carry on. A sound model he names, a cap, or his approval of the sound test at stop 2, is logged under "Notes from Brandon" in `kit/PROGRESS.md` and sent to the manager in one `FOR THE MANAGER:` line. It reaches the config only by the manager's addendum (the model's name in `elevenlabs.soundModel` and his words with their date in `elevenlabs.soundModelWords`; his approval of the sound test, with its date, in `elevenlabs.soundTest.approvedWords`, with the cap), and no buying starts on his quoted words alone
```

## Change 118 (C182): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
2. Two questions before the final render, one to a status, each asked once, on the `Decision needed:` line and a `FOR THE MANAGER:` line. The `Decision needed:` line carries one question; a second question waits for the next status (the manager's call, Dec 2, 2026). First the resolution, and only if `film.finalResolution` reads "Ask before final render": with the seconds a frame at the film tier at each size (`npm run budget`, `npm run stress`). Then, in a later status, the render host, with the hours and the disk space each way:
```

NEW:

```
2. One question before the final render, asked once, on the `Decision needed:` line and a `FOR THE MANAGER:` line: the render host. The `Decision needed:` line carries one question; a second question waits for the next status (the manager's call, Dec 2, 2026). The final resolution is not asked again: `film.finalResolution` reads "4K only", settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`). The render host is asked with the seconds a frame takes at the film tier at that size (`npm run budget`, `npm run stress`), and with the hours and the disk space each way:
```

## Change 119 (C182): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Each question is asked as soon as its numbers are measured on the frozen build; neither waits for stop 3.
```

NEW:

```
The question is asked as soon as its numbers are measured on the frozen build; it does not wait for stop 3.
```

## Change 120 (C182+C214+C223+C225): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
his answers on the resolution and on the render host are in.
```

NEW:

```
his answer on the render host is in; and the sound is as far as it can go, by the line of Review stop 2 under Status in `kit/PROGRESS.md`. Where it reads `approved`, rows 2 to 5 of `elevenlabs.order` have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them. Where it reads `waiting`, the final render waits for his approval of the sound test. Where it reads `not reached`, the final render waits while a paid call can still be made; where none can be made as things stand, the block of the delivery of stop 3 he approved said what generated sound the film carries, why it carries no more, and that the final film is rendered with that sound and no more (The three review stops, How they run).
```

## Change 120 (C182+C214+C223+C225): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
his answers on the resolution and on the render host are in.
```

NEW:

```
his answer on the render host is in; and the sound is as far as it can go, by the line of Review stop 2 under Status in `kit/PROGRESS.md`. Where it reads `approved`, rows 2 to 5 of `elevenlabs.order` have ended, each file of them kept and placed or logged as unmade with its reason, and the whole-film preview he approved at Review stop 3 carried them. Where it reads `waiting`, the final render waits for his approval of the sound test. Where it reads `not reached`, the final render waits while a paid call can still be made; where none can be made as things stand, the block of the delivery of stop 3 he approved said what generated sound the film carries, why it carries no more, and that the final film is rendered with that sound and no more (The three review stops, How they run).
```

## Change 121 (C185): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
At stop 1 the block also names, one line each, the settled differences its two stills show (Phase 3, "Brandon receives").
```

NEW:

```
At stop 1 the block also names, one line each, the settled differences its two stills show (Phase 3, "Brandon receives"). At stop 2 the block gives the credits spent of the first cap, and says what waits there: rows 2 to 5 of `elevenlabs.order`, and the full cap, and with those rows the final render and `BUILD COMPLETE`.
```

## Change 122 (C198): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
At stop 3 the block also carries the sentence in `review.stops`, `accepts`, names the frozen commit, and gives the length of the performer's whole play in minutes and seconds.
```

NEW:

```
At stop 3 the block also carries the sentence in `review.stops`, `accepts`, names the frozen commit, and gives the length of the performer's whole play in minutes and seconds. Where rows 2 to 5 of `elevenlabs.order` still wait for his approval of the sound test, the block of stop 3 says so in one line.
```

## Change 123 (C206): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
the steps are `npm run render:local` as `README.md` gives them, and the render files are deleted afterward.
```

NEW:

```
the steps are `npm run render:local` as `README.md` gives them, with the private sound repo cloned at `audio/private/` first, and the render files are deleted afterward.
```

## Change 124 (C202+C220): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
the repo at its final commit (`kit/01-BRIEF.md`, What Brandon receives).
```

NEW:

```
the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit (`kit/01-BRIEF.md`, What Brandon receives). Where there is no private sound repo, because the opener he pasted did not name it or the repo could not be made, the list says so in one line.
```

## Change 124 (C202+C220): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
the repo at its final commit (`kit/01-BRIEF.md`, What Brandon receives).
```

NEW:

```
the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit (`kit/01-BRIEF.md`, What Brandon receives). Where there is no private sound repo, because the opener he pasted did not name it or the repo could not be made, the list says so in one line.
```

## Change 125 (C202): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
- Repo and links: the repo, the live address, the public review page.
```

NEW:

```
- Repo and links: the repo, the private sound repo, the live address, the public review page.
```

## Change 126 (C210): `kit/08-BUILD-ORDER.md`, kits S, D, 1 place a kit

OLD:

```
Sound: exists, or the log says why not; it never holds a gate.
```

NEW:

```
Sound: exists, or the log says why not; a sound that is not made never holds a gate. The one wait is his approval of the sound test: while rows 2 to 5 of `elevenlabs.order` wait for it, the final render and `BUILD COMPLETE` wait for them (The three review stops).
```

## Change 384 (C214): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged.
```

NEW:

```
- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged. A stop that is delivered again reads `waiting` again from that delivery, until his words on it are logged. The line of Review stop 2 reads `approved` only once the manager's addendum has put his words in `elevenlabs.soundTest.approvedWords`: between his words and the addendum it stays `waiting`, and his words stand under "Notes from Brandon" (the manager's call, Dec 2, 2026).
```

## Change 385 (C214): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged.
```

NEW:

```
- A stop's line under Status in `kit/PROGRESS.md` reads `not reached` until its block is delivered, `waiting` from then on, and `approved` once his words are logged. A stop that is delivered again reads `waiting` again from that delivery, until his words on it are logged. The line of Review stop 2 reads `approved` only once the manager's addendum has put his words in `elevenlabs.soundTest.approvedWords`: between his words and the addendum it stays `waiting`, and his words stand under "Notes from Brandon" (the manager's call, Dec 2, 2026).
```

## Change 409 (C220): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
(it holds the With Prompt cut, and so `BUILD COMPLETE`).
```

NEW:

```
(it holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it).
```

## Change 410 (C220): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
(it holds the With Prompt cut, and so `BUILD COMPLETE`).
```

NEW:

```
(it holds the With Prompt cut, and so `BUILD COMPLETE`; no other work waits for it).
```

## Change 427 (C223+C225): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
If his music file arrives after the freeze, re-timing the cut to its bars is the one change the freeze allows the teams: the takes stay, only the cut points move, and a new whole-film preview goes to him (the planner's call, Dec 1, 2026).
```

NEW:

```
If his music file arrives after the freeze, re-timing the cut to its bars is a change the freeze allows the teams: the takes stay, only the cut points move, the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview (the planner's call, Dec 1, 2026; that it is a new delivery of stop 3 is the manager's call, Dec 2, 2026). The other change it allows them is placing the sounds that are bought after it: they fill their events and move no timing, the freeze is logged again on the commit that holds them, and stop 3 is delivered again from it (The three review stops, How they run).
```

## Change 428 (C223+C225): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
If his music file arrives after the freeze, re-timing the cut to its bars is the one change the freeze allows the teams: the takes stay, only the cut points move, and a new whole-film preview goes to him (the planner's call, Dec 1, 2026).
```

NEW:

```
If his music file arrives after the freeze, re-timing the cut to its bars is a change the freeze allows the teams: the takes stay, only the cut points move, the freeze is logged again on the new commit, and stop 3 is delivered again from it, with a new whole-film preview (the planner's call, Dec 1, 2026; that it is a new delivery of stop 3 is the manager's call, Dec 2, 2026). The other change it allows them is placing the sounds that are bought after it: they fill their events and move no timing, the freeze is logged again on the commit that holds them, and stop 3 is delivered again from it (The three review stops, How they run).
```

## Change 429 (C223): `kit/08-BUILD-ORDER.md`, kits S, 1 place a kit

OLD:

```
Review stop 3 is approved in Brandon's words; his music file has arrived, is mapped, and the cut is re-timed to its bars;
```

NEW:

```
Review stop 3 is approved in Brandon's words, on its latest delivery; his music file has arrived, is mapped, and the cut is re-timed to its bars, and the whole-film preview he approved at Review stop 3 was cut to it;
```

## Change 430 (C223): `kit/08-BUILD-ORDER.md`, kits D, 1 place a kit

OLD:

```
Review stop 3 is approved in Brandon's words; his music file has arrived, is mapped, and the cut is re-timed to its bars;
```

NEW:

```
Review stop 3 is approved in Brandon's words, on its latest delivery; his music file has arrived, is mapped, and the cut is re-timed to its bars, and the whole-film preview he approved at Review stop 3 was cut to it;
```
