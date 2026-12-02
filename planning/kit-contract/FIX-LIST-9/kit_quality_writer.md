# Ninth round: what changed in your files (kit_quality_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 258 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
The approved picture is the one key in `keys`, id `LOOK`: Brandon's own look pick. It is in `references/approved/` with `MANIFEST.sha256` from the day the kit is made final; until then it is in `references/drafts/`, as `kit/06-ASSETS.md`, The approved images, and `keys.LOOK` say. The scene and thing pictures in `keysPending` (`S01` and on, `T-A` and on) are targets pending his last look (`keysPendingWords`). Until his words are there they are called pending pictures, never approved pictures. An entry moves
```

NEW:

```
The approved pictures are the keys in `keys`. `LOOK` is Brandon's own look pick. Each scene and thing picture (`S01` and on, `T-A` and on) is a key of the final picture set (`keysPendingWords`). They are in `references/approved/` with `MANIFEST.sha256`, as `kit/06-ASSETS.md`, The approved images, and each entry's `file` say. The files under `references/drafts/` stay where they are and are never edited (each entry's `now`). `keysPending` is empty. A picture the manager adds to it later by addendum is called a pending picture, never an approved picture, until Brandon's words on it are in the config. An entry moves
```

## Change 259 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
| The approved picture matches `references/approved/MANIFEST.sha256` |
```

NEW:

```
| The approved pictures match `references/approved/MANIFEST.sha256` |
```

## Change 260 (C185): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
| The sound checks of `kit/12-SOUND.md`, 6. Checks that need no ears | Phase 5 | One record per kept file |
```

NEW:

```
| The sound checks of `kit/12-SOUND.md`, 6. Checks that need no ears | Phase 2, with the sound test | One record per kept file |
```

## Change 261 (C185): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- Phase 3: the look-sample unit beside its pictures
```

NEW:

```
- Phase 2, or whatever phase the build is in when row 1 of `elevenlabs.order` ends: the `REVIEW` block of stop 2, the sound test, is delivered in the first status after row 1 ends, with its videos attached in the chat (`kit/08-BUILD-ORDER.md`, The three review stops). Every kept file of the sound test has its row in `audio/LEDGER.csv`, and the rows of row 1 sum to at most `elevenlabs.cap` less `elevenlabs.heldForNotes`.
- Phase 3: the look-sample unit beside its pictures
```

## Change 262 (C185): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
The `REVIEW` block of stop 2 is delivered, or the stop is owed as `kit/08-BUILD-ORDER.md`, Phase 5, says.
```

NEW:

```
The samplers of everything kept are delivered as attachments in the chat, in the first status after row 5 of `elevenlabs.order` ends, with the credits spent of the cap; that is not a review stop. Where rows 2 to 5 still wait for Brandon's approval of the sound test, that is logged as `kit/08-BUILD-ORDER.md`, Phase 5, says.
```

## Change 263 (C185): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
Direct listening is Brandon's: the clips of the model test, which go to him once, marked A and B, in the first status after they are kept; the whole first pass of the sound list on the model in use at Review stop 2, with the model test again beside it and which clip was which; and the mix in the whole-film preview at Review stop 3 (`kit/12-SOUND.md`, 9. What Brandon hears). What the build can prove:
```

NEW:

```
Direct listening is Brandon's: the sound test at Review stop 2, which is the model test, marked A and B, with no model name, the bracket test, named as what it is, and one sampler for each group of the test list; the samplers of everything kept, in the first status after row 5 of `elevenlabs.order` ends, which is not a stop; and the mix in the whole-film preview at Review stop 3 (`kit/12-SOUND.md`, 9. What Brandon hears). Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. What the build can prove:
```

## Change 264 (C187): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- Every kept file passes `kit/12-SOUND.md`, 6. Checks that need no ears, and has its record.
```

NEW:

```
- Every kept file passes `kit/12-SOUND.md`, 6. Checks that need no ears, and has its record.
- Every kept sound file is in the private sound repo: as bought under `audio/private/sfx/source/`, and as the world's packs are made from it under `audio/private/sfx/ship/`. No generated sound file is in the public repo as a file of its own, and none is published at an address by itself. The public repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index. Samplers and the videos of the sound test reach Brandon as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 265 (C183): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
and the cap is not passed (`kit/12-SOUND.md`, 5. Spending; house rule 17).
```

NEW:

```
and the cap in force is not passed: the first cap, and the full cap only after the manager's addendum has raised it (`kit/12-SOUND.md`, 5. Spending; house rule 17).
```

## Change 266 (C186): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- No file of generated music and no voice file exists (`elevenlabs.musicGenerated`, `elevenlabs.voice`).
```

NEW:

```
- No file of generated music exists, and no voice is in the world or in the film (`elevenlabs.musicGenerated`, `elevenlabs.voice`). The clips of the bracket test are the one use of a speech model in the build, with no word spoken; they are in the sound test and nowhere else (`elevenlabs.bracketTest`).
```

## Change 267 (C184+C224): `kit/07-QUALITY-BAR.md`, kits D, 1 place a kit

OLD:

```
- The clips of the model test went to Brandon once, in the first status after they were kept, marked A and B, with no model name, and were not put on the `Decision needed:` line. No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`). The model test, row 1 of `elevenlabs.order`, was bought first, on both models; rows 2 and on followed it at once on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and no row waited for Brandon to choose a model. Where a clip on the model in use failed a check that the other model's clip passed, one `FOR THE MANAGER:` line says so, and buying went on. If Brandon named a model in the build chat, his words are logged under "Notes from Brandon" with one `FOR THE MANAGER:` line, no config was edited, and nothing more was bought on rows 2 to 5 until the manager's addendum. Five keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
- No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`), and no paid call before the private sound repo existed and a test push to it had succeeded (`elevenlabs.sourceRepo`). The sound test, row 1 of `elevenlabs.order`, was bought first, inside the first cap less the credits kept for his notes: the price test, the model test on both models, the bracket test, one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`) on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and then one remake of each take of the test list that failed a check. It went to Brandon as Review stop 2: the model test marked A and B, with no model name, the bracket test named as what it is, one sampler for each group of the test list, and the credits spent of the first cap. The clips of the model test went to him in no earlier status of their own. No row of buying waited for Brandon to choose a model. Rows 2 to 5 waited for one thing: his approval of the sound test (Review stop 2). They were bought only once `elevenlabs.soundTest.approvedWords` held his words, by the manager's addendum. Where a clip on the model in use failed a check that the other model's clip passed, one `FOR THE MANAGER:` line says so, and buying went on. If Brandon named a model or approved the sound test in the build chat, his words are logged under "Notes from Brandon" with one `FOR THE MANAGER:` line, no config was edited, and nothing was bought on rows 2 to 5 until the manager's addendum. Six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
```

## Change 267 (C184+C224): `kit/07-QUALITY-BAR.md`, kits S, 1 place a kit

OLD:

```
- The clips of the model test went to Brandon once, in the first status after they were kept, marked A and B, with no model name, and were not put on the `Decision needed:` line. No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`). The model test, row 1 of `elevenlabs.order`, was bought first, on both models; rows 2 and on followed it at once on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and no row waited for Brandon to choose a model. Where a clip on the model in use failed a check that the other model's clip passed, one `FOR THE MANAGER:` line says so, and buying went on. If Brandon named a model in the build chat, his words are logged under "Notes from Brandon" with one `FOR THE MANAGER:` line, no config was edited, and nothing more was bought on rows 2 to 5 until the manager's addendum. Five keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
- No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.cap`, `elevenlabs.heldForNotes`), and no paid call before the private sound repo existed and a test push to it had succeeded (`elevenlabs.sourceRepo`). The sound test, row 1 of `elevenlabs.order`, was bought first, inside the first cap less the credits kept for his notes: the price test, the model test on both models, the bracket test, one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`) on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), and then one remake of each take of the test list that failed a check. It went to Brandon as Review stop 2: the model test marked A and B, with no model name, the bracket test named as what it is, one sampler for each group of the test list, and the credits spent of the first cap. The clips of the model test went to him in no earlier status of their own. No row of buying waited for Brandon to choose a model. Rows 2 to 5 waited for one thing: his approval of the sound test (Review stop 2). They were bought only once `elevenlabs.soundTest.approvedWords` held his words, by the manager's addendum. Where a clip on the model in use failed a check that the other model's clip passed, one `FOR THE MANAGER:` line says so, and buying went on. If Brandon named a model or approved the sound test in the build chat, his words are logged under "Notes from Brandon" with one `FOR THE MANAGER:` line, no config was edited, and nothing was bought on rows 2 to 5 until the manager's addendum. Six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
```

## Change 268 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
judged as a still beside `LOOK`, because `LOOK` is the only key.
```

NEW:

```
judged as a still beside `LOOK`, because `LOOK` is Brandon's own look pick and the target of the look.
```

## Change 269 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
Compare the same views against their approved or pending pictures.
```

NEW:

```
Compare the same views against their approved pictures.
```

## Change 270 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- The targets. `LOOK` is the approved picture. A pending picture (`keysPending`) is used only as a pending target: what differs from it is listed and worked, and the fault's line says "against a pending picture". When Brandon's last look changes or drops a pending picture, every fault raised against it is read again against what he chose.
```

NEW:

```
- The targets. Every picture in `keys` is an approved picture: `LOOK`, Brandon's own look pick, and the scene and thing pictures, each a key of the final picture set (`keysPendingWords`). `keysPending` is empty. A picture the manager adds to it later by addendum is used only as a pending target: what differs from it is listed and worked, and the fault's line says "against a pending picture". When Brandon's word changes or drops a pending picture, every fault raised against it is read again against what he chose.
```

## Change 271 (C189): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- The reviewer is not told which pictures are pending. The log is.
```

NEW:

```
- Where a picture is pending (`keysPending`), the reviewer is not told so. The log is.
```

## Change 272 (C182): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
`quality.hours` is Brandon's to pick: the number alone goes there, and his words with their date go in `quality.pickedOn`.
```

NEW:

```
`quality.hours` is settled by Brandon's words of Dec 2, 2026 (`quality.pickedOn`): the number alone stands there, and the words with their date stand in `quality.pickedOn`.
```

## Change 273 (C189): `kit/07-QUALITY-BAR.md`, kits S, 1 place a kit

OLD:

```
Only a point that rests on a pending picture waits for his last look, with that picture: SP3, SP6, SP7, SP8, SP10, SP12 and SP14 (each `from` names its picture).
```

NEW:

```
A point that rests on a picture rests on a key of the final picture set (`keysPendingWords`), and none of them waits: SP3, SP6, SP7, SP8, SP10, SP12 and SP14 (each `from` names its picture).
```

## Change 274 (C189): `kit/07-QUALITY-BAR.md`, kits D, 1 place a kit

OLD:

```
Only a point that rests on a pending picture waits for his last look, with that picture: SP3, SP5, SP7, SP8, SP9, SP12, SP13, SP14 and SP19 (each `from` names its picture).
```

NEW:

```
A point that rests on a picture rests on a key of the final picture set (`keysPendingWords`), and none of them waits: SP3, SP5, SP7, SP8, SP9, SP12, SP13, SP14 and SP19 (each `from` names its picture).
```

## Change 275 (C190): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
They are the manager's proposal (Dec 1, 2026) until `review.words` holds Brandon's answer.
```

NEW:

```
They are settled by Brandon's words of Dec 2, 2026 (`review.words`); the second, the sound test, is his own (`elevenlabs.capWords`).
```

## Change 276 (C183): `kit/07-QUALITY-BAR.md`, kits S, D, 1 place a kit

OLD:

```
- The ElevenLabs cap, `elevenlabs.cap` (his words: `elevenlabs.capWords`). It limits paid calls and nothing else. Until the config holds the cap and the credits kept for his notes, each a number, there is no call, not even a test; the credits kept are `elevenlabs.heldForNotes`, the manager's number, set with the cap. Once it holds both, the model test is bought first and the rows after it follow at once on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026): no row waits for Brandon to choose a model. When a limit
```

NEW:

```
- The ElevenLabs cap, `elevenlabs.cap`. It holds the cap in force: the first cap, for the sound test, and the full cap (`elevenlabs.capAfterSoundTest`) only once the manager's addendum has raised it, after Brandon has heard the sound test and approved it (`elevenlabs.soundTest.approvedWords`). The full cap is his own number. The number of the first cap is inside his words and is what the manager told him on Dec 2, 2026; his words, and what that number rests on, are in `elevenlabs.capWords`. The cap limits paid calls and nothing else. Until the config holds the cap and the credits kept for his notes, each a number, there is no call, not even a test; the credits kept are `elevenlabs.heldForNotes`, the manager's number, set with the cap. Once it holds both and the private sound repo exists (`elevenlabs.sourceRepo`), the sound test, row 1 of `elevenlabs.order`, is bought first, on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026). No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). When a limit
```

## Change 277 (C189): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
Compare the judged views with their approved or pending pictures,
```

NEW:

```
Compare the judged views with their approved pictures,
```

## Change 278 (C189): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
- Every picture the build was judged against is in `keys`, or is still in `keysPending` and is named as pending in everything Brandon receives.
```

NEW:

```
- Every picture the build was judged against is in `keys`. A picture the manager added to `keysPending` by addendum, and that is still there, is named as pending in everything Brandon receives.
```

## Change 279 (C182): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
`<Res>` is the size Brandon answered before the final render (`film.finalResolution`).
```

NEW:

```
`<Res>` is the size in `film.finalResolution`, settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`).
```

## Change 280 (C187): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
- Music: Brandon's file, kept under `music.sourceDir`, by its hash in `music`;
```

NEW:

```
- Music: Brandon's file, kept unchanged under `music.sourceDir`, in the private sound repo and not in the public repo, by its hash in `music`;
```

## Change 281 (C184): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
and the total is at or under `elevenlabs.cap`. No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.heldForNotes`); if it never held both, the ledger has no paid row and every sound is logged as waiting. The model test was bought first, and its clips went to Brandon once, in the first status after they were kept, marked A and B, with no model name. The rows after it were bought on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), or on the model a manager's addendum names with Brandon's words (`elevenlabs.soundModelWords`; `kit/12-SOUND.md`, 5. Spending). No paid call was made after Review stop 2 without Brandon's answer.
```

NEW:

```
and the total is at or under `elevenlabs.cap`, the cap in force: the first cap, or the full cap where the manager's addendum raised it after Brandon approved the sound test (`elevenlabs.capAfterSoundTest`). No call to ElevenLabs of any kind was made before the config held the cap and the credits kept for his notes, each a number (`elevenlabs.heldForNotes`); if it never held both, the ledger has no paid row and every sound is logged as waiting. The sound test, row 1 of `elevenlabs.order`, was bought first, inside the first cap less the credits kept for his notes, and went to Brandon as Review stop 2: the model test marked A and B, with no model name, the bracket test named as what it is, one sampler for each group of the test list, and the credits spent of the first cap. Rows 2 to 5 were bought only once `elevenlabs.soundTest.approvedWords` held Brandon's words approving the sound test, by the manager's addendum; if it never held them, the ledger has no paid row beyond the sound test and the remakes his own notes on the test asked for. They were bought on `elevenlabs.soundModel`, the manager's pick (Dec 2, 2026), or on the model a manager's addendum names with Brandon's words (`elevenlabs.soundModelWords`; `kit/12-SOUND.md`, 5. Spending).
```

## Change 282 (C187): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
No file was remade for pay more than `elevenlabs.paidRetries` time.
```

NEW:

```
No file was remade for pay more than `elevenlabs.paidRetries` time.
- Every kept sound file is in the private sound repo: every take as bought under `audio/private/sfx/source/`, the files the world's packs are made from under `audio/private/sfx/ship/`, the packs under `audio/private/packs/`, the samplers and the videos of the sound test under `audio/private/videos/`. No generated sound file is in the public repo as a file of its own, in its tree or in the history of this build, and none is published at an address by itself. The public repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index; it ignores `audio/private/` and `public/audio/`. At the live address the world loads packs: no pack holds one sound alone, and none is over `repo.hostedFileMaxMb` MB. Samplers and the videos of the sound test reached Brandon as attachments in the chat (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 283 (C186): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
- No voice file exists.
```

NEW:

```
- No voice is in the world or in the film. The clips of the bracket test, made on a speech model with no word spoken, are in the sound test and nowhere else (`elevenlabs.bracketTest`).
```

## Change 284 (C187): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
no Blender, no Python, no outside call.
```

NEW:

```
no Blender, no Python, no outside call. A clean clone of the public repo holds no packs, so it builds a silent world, and that is not a failure (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 285 (C182): `kit/09-QA-GAUNTLET.md`, kits S, D, 1 place a kit

OLD:

```
- The five slots a start needs are filled: `hold.liftedWords` holds Brandon's word lifting the hold on the final plan, with its date; `quality.hours` holds a number and `quality.pickedOn` holds Brandon's words with their date; `film.finalResolution`, `review.words` and `keysPendingWords` each hold his words with their date (`kit/10-KICKOFF.md`, Before you start). `elevenlabs.cap` holds a number, `elevenlabs.capWords` his words with their date and `elevenlabs.heldForNotes` a number, or the cap is still not a number, and then `audio/LEDGER.csv` has no paid row. No other slot is open in `AGENTS.md`, `kit/` or `config/`.
```

NEW:

```
- No slot is left. `hold.liftedWords` holds Brandon's word lifting the hold on the final plan, with its date; `quality.hours` holds a number and `quality.pickedOn` holds Brandon's words with their date; `film.finalResolution` holds one of the opener's four answers, and `film.finalResolutionWords`, `review.words` and `keysPendingWords` each hold his words with their date (`kit/10-KICKOFF.md`, Before you start). `elevenlabs.cap` holds a number, `elevenlabs.capWords` his words with their date and `elevenlabs.heldForNotes` a number; if either number is missing, `audio/LEDGER.csv` has no paid row. `elevenlabs.soundTest.approvedWords` holds his words approving the sound test, with their date, or reads "Not approved yet." and what follows it, and then the ledger has no paid row beyond the sound test and the remakes his own notes on the test asked for. Nothing in `AGENTS.md`, `kit/` or `config/` is left to be filled.
```

## Change 434 (C224): `kit/09-QA-GAUNTLET.md`, kits S, 1 place a kit

OLD:

```
nothing the ignore file lists is in `dist/`
```

NEW:

```
nothing the Vercel ignore file, `.vercelignore`, lists is in `dist/`
```

## Change 435 (C224): `kit/09-QA-GAUNTLET.md`, kits D, 1 place a kit

OLD:

```
nothing the ignore file lists is in `dist/`
```

NEW:

```
nothing the Vercel ignore file, `.vercelignore`, lists is in `dist/`
```

## Change 436 (C224): `kit/09-QA-GAUNTLET.md`, kits S, 1 place a kit

OLD:

```
built with the ignore file applied, its folder rules starting with a slash
```

NEW:

```
built with the Vercel ignore file applied, its folder rules starting with a slash
```

## Change 437 (C224): `kit/09-QA-GAUNTLET.md`, kits D, 1 place a kit

OLD:

```
built with the ignore file applied, its folder rules starting with a slash
```

NEW:

```
built with the Vercel ignore file applied, its folder rules starting with a slash
```
