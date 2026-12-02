# Ninth round: what changed in your files (kit_architecture_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 42 (C187+C218): `kit/05-ARCHITECTURE.md`, kits D, 1 place a kit

OLD:

```
public/                what ships
audio/  cut/           sounds, ledger, music map, cut list                      (build team)
```

NEW:

```
public/                what ships; public/audio/ holds the sound packs, copied in at build time, ignored by git
audio/  cut/           the sound records and the ledger (text only), music map, cut list (build team)
audio/private/         the private sound repo, cloned here and ignored by git   (build team)
.gitignore             ships with the kit with two lines, audio/private/ and public/audio/; the build adds its own
```

## Change 42 (C187+C218): `kit/05-ARCHITECTURE.md`, kits S, 1 place a kit

OLD:

```
public/                what ships
audio/  cut/           sounds, ledger, music map, cut list                      (build team)
```

NEW:

```
public/                what ships; public/audio/ holds the sound packs, copied in at build time, ignored by git
audio/  cut/           the sound records and the ledger (text only), music map, cut list (build team)
audio/private/         the private sound repo, cloned here and ignored by git   (build team)
.gitignore             ships with the kit with two lines, audio/private/ and public/audio/; the build adds its own
```

## Change 43 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
`pipeline/sound/` holds the paid calls, cutting, measuring and the ledger (build team)
```

NEW:

```
`pipeline/sound/` holds the paid calls, cutting, measuring, packing and the ledger (build team)
```

## Change 44 (C184): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
The prompt of each sound is written by the build in Phase 2, at no cost, and kept in `audio/records/` (`kit/12-SOUND.md`, 4. Making a sound).
```

NEW:

```
The prompt of each sound is written by the build, at no cost, and kept in `audio/records/`: the prompts of the model test and of the test list before the first paid call, the prompts of the rest of the list before row 2 of `elevenlabs.order` (`kit/12-SOUND.md`, 4. Making a sound).
- Where the sound files live (the manager's call, Dec 2, 2026; `kit/12-SOUND.md`, 10. Where the sound files live). No generated sound is committed to this repo as a file of its own, and none is published at an address by itself. The private sound repo (`elevenlabs.sourceRepo`) is cloned at `audio/private/`, which this repo ignores. Its folders: `audio/private/sfx/source/` holds every take as bought, `audio/private/sfx/ship/` the files the world's packs are made from, `audio/private/packs/` the packs, `audio/private/videos/` the samplers and the videos of the sound test, `audio/private/mix/` the stems and the mixed soundtracks, and `audio/private/music/source/` his music file, unchanged (`music.sourceDir`). `public/audio/` holds the packs, copied in at build time, and this repo ignores it too. Of sound this repo keeps text only: `audio/records/`, `audio/LEDGER.csv`, the rows of `ASSETS.md` and the pack index, `audio/packs.json` (`elevenlabs.sourceRepo.packIndex`): text that names each pack, each sound in it, and that sound's start and length. It is not under `public/audio/`.
```

## Change 45 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
while either is not a number no call to ElevenLabs of any kind is made, not even a test (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
while either is not a number no call to ElevenLabs of any kind is made, not even a test (`kit/12-SOUND.md`, 5. Spending).
- A build with no sound packs is not a startup failure either. A deploy made from this repo alone builds a silent world (Hosting and the live address, below).
```

## Change 46 (C182): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
`quality.hours` and who picked it and when: `quality.pickedOn` [HOUSE-RULES 3]. When a slot is filled, the number alone goes in `quality.hours` or `elevenlabs.cap`, and Brandon's words with their date go in `quality.pickedOn` or `elevenlabs.capWords`. His words lifting the hold go in `hold.liftedWords`, with their date. `elevenlabs.heldForNotes` is the manager's number, not Brandon's, and not a slot: the manager sets it with the cap.
```

NEW:

```
`quality.hours` is settled by Brandon's words of Dec 2, 2026 (`quality.pickedOn`) [HOUSE-RULES 3]. So are the final resolution (`film.finalResolution`; `film.finalResolutionWords`) and the three review stops (`review.stops`; `review.words`). He named none of the three himself. A number stands alone in `quality.hours` and in `elevenlabs.cap`; the words it rests on, with their date, stand in `quality.pickedOn` and `elevenlabs.capWords`. His words lifting the hold stand in `hold.liftedWords`, with their date, and the whole exchange of that morning, in order, in `hold.exchange`. `elevenlabs.cap` holds the cap in force: the first cap, for the sound test. Its number is inside his words and is what the manager told him on Dec 2, 2026; it is named in the opener he pastes (`kit/10-KICKOFF.md`, Start the build); it is not a number he named. The full cap, his own number, stands in `elevenlabs.capAfterSoundTest` and is not in force. The cap is raised only by the manager's addendum, which puts his own words approving the sound test, with their date, in `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending). `elevenlabs.heldForNotes` is the manager's number, not Brandon's: the manager sets it with the cap.
```

## Change 47 (C182): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `hold` | Brandon's hold on the final plan: his own words that lift it, with their date (`hold.liftedWords`), and the note that tells the hold (`hold.note`). While `hold.liftedWords` is open nothing starts from the kit (`kit/08-BUILD-ORDER.md`, Before Phase 0, in every task) |
```

NEW:

```
| `hold` | Brandon's hold on the final plan, which he lifted on Dec 2, 2026: his own words that lifted it, with their date (`hold.liftedWords`), the whole exchange of that morning, in order (`hold.exchange`), and the note that tells the hold (`hold.note`). The start check stays as a rule: nothing starts from a kit whose `hold.liftedWords` does not hold his words with their date (`kit/08-BUILD-ORDER.md`, Before Phase 0, in every task) |
```

## Change 48 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `host` | Where the live address is hosted while building and afterwards, and the headset feature to check |
```

NEW:

```
| `host` | Where the live address is hosted while building and afterwards, the headset feature to check, and how the sound packs reach the live address (`host.note`) |
```

## Change 49 (C182): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `quality` | The aim, the minimum, the hours and who picked them, the judged clip's length, the measures |
```

NEW:

```
| `quality` | The aim, the minimum, the hours and the words that settle them (`quality.pickedOn`), the judged clip's length, the measures |
```

## Change 50 (C189): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `keys` | The approved picture Brandon picked himself: `LOOK`, with his words |
| `keysPending` | Every scene and thing picture the manager accepted, with file, sha256 and unit |
| `keysPendingWords` | Brandon's words on his last look at those pictures |
```

NEW:

```
| `keys` | Every picture of the final picture set, with file, sha256 and unit: the picture Brandon picked himself, `LOOK`, with his words, and every scene and thing picture. Each is a key of the final picture set (`keysPendingWords`) |
| `keysPending` | Empty. It stays for a picture the manager adds later by addendum, which stands here until Brandon's own words on it are in the config; its rules stay (above) |
| `keysPendingWords` | Brandon's words of Dec 2, 2026 on which every scene and thing picture became a key, and what those words answer |
```

## Change 51 (C182): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `film` | Length limits, frame rate, final resolution, the two cuts,
```

NEW:

```
| `film` | Length limits, frame rate, final resolution and the words that settle it (`film.finalResolutionWords`), the two cuts,
```

## Change 52 (C183): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `elevenlabs` | The cap and his words on it, the credits kept for his notes (`elevenlabs.heldForNotes`, not set until the cap is), the sound model, which is the manager's pick, and Brandon's words if he names one (`elevenlabs.soundModelWords`), the model test, stated prices, the order of spending, the retries, the checks |
```

NEW:

```
| `elevenlabs` | The cap in force, which is the first cap, and the words it rests on (`elevenlabs.capWords`); the full cap (`elevenlabs.capAfterSoundTest`); the credits kept for his notes (`elevenlabs.heldForNotes`, the manager's number); the sound model, which is the manager's pick, and Brandon's words if he names one (`elevenlabs.soundModelWords`); the sound test with its test list (`elevenlabs.soundTest`, `elevenlabs.soundTest.cues`) and his words approving it, once he has (`elevenlabs.soundTest.approvedWords`); the model test, the price test and the bracket test (`elevenlabs.bracketTest`); the private sound repo (`elevenlabs.sourceRepo`); stated prices, the order of spending, the retries, the checks |
```

## Change 53 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
the file and the folder it is kept in (`music.sourceDir`), the grid rules |
```

NEW:

```
the file and the folder it is kept in, in the private sound repo (`music.sourceDir`), the grid rules |
```

## Change 54 (C183): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
`elevenlabs.soundModel`, `elevenlabs.soundModelWords`, `music`, `film.maxSeconds`, `film.finalResolution`, `film.moments`,
```

NEW:

```
`elevenlabs.soundModel`, `elevenlabs.soundModelWords`, `elevenlabs.capAfterSoundTest`, `elevenlabs.soundTest`, `elevenlabs.bracketTest`, `elevenlabs.sourceRepo`, `music`, `film.maxSeconds`, `film.finalResolution`, `film.finalResolutionWords`, `film.moments`,
```

## Change 55 (C183): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
Once a build has started, so do `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel` and `elevenlabs.soundModelWords` (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
Once a build has started, six keys change only by the manager's addendum: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
```

## Change 56 (C189): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `compare` | Puts a frame beside its approved or pending picture, both unmarked.
```

NEW:

```
| `compare` | Puts a frame beside its picture, a key of the final picture set, both unmarked.
```

## Change 57 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
| `sound` | Buys sounds by the order of spending (`elevenlabs.order`), only once the config holds the cap and the credits kept for his notes, each a number; runs their checks and keeps the ledger | Sound files and their records in `audio/`, and rows in `audio/LEDGER.csv` |
```

NEW:

```
| `sound` | Buys sounds by the order of spending (`elevenlabs.order`), only once the config holds the cap and the credits kept for his notes, each a number, and the private sound repo exists; runs their checks, keeps the ledger and builds the packs | The takes, the kept files and the packs in `audio/private/`; their records in `audio/records/`, rows in `audio/LEDGER.csv` and the pack index |
```

## Change 58 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
Two records are the exception: `clock` writes `kit/CLOCK.json`, and `sound` writes its kept files and `audio/LEDGER.csv`.
```

NEW:

```
Two records are the exception: `clock` writes `kit/CLOCK.json`, and `sound` writes its records in `audio/records/`, the rows of `audio/LEDGER.csv` and the pack index here, and its takes, kept files and packs in `audio/private/`. No sound is written to a tracked folder as a file of its own: samplers, the videos of the sound test, stems and the mixed soundtrack are never committed to this repo and never published at an address, and they reach Brandon as attachments in the chat. The film and the previews carry sound mixed into the picture (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 59 (C184+C221+C224): `kit/05-ARCHITECTURE.md`, kits D, 1 place a kit

OLD:

```
- `sound` never makes a call that is not in the ledger's plan and never passes `elevenlabs.cap`. It buys only once the config holds the cap and the credits kept for his notes, each a number: while `elevenlabs.cap` or `elevenlabs.heldForNotes` is not a number it makes no call at all. Row 1 of `elevenlabs.order`, the model test on both models, is bought first. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, from Phase 2 on: the model is the manager's pick (Dec 2, 2026), and no row waits on Brandon. Rows 1 to 5 stay within the cap less `elevenlabs.heldForNotes`; row 7 within the cap. A number or a model's name typed in the build chat changes no config and starts no buying: the builder logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line and keeps building. If he names a model there, nothing more is bought on rows 2 to 5 until the manager's addendum; no other work waits. Once a build has started, the cap, its words, the credits kept for his notes, the sound model and `elevenlabs.soundModelWords` change only by the manager's addendum (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
- `sound` never makes a call that is not in the ledger's plan and never passes `elevenlabs.cap`, the cap in force. It buys only once the config holds the cap and the credits kept for his notes, each a number: while `elevenlabs.cap` or `elevenlabs.heldForNotes` is not a number it makes no call at all. It makes no paid call until the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`). It makes no paid call unless the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). After each cue the ledger row and the record are committed and pushed to this repo, and the kept files to the private sound repo, before the next cue is started (`kit/12-SOUND.md`, 10. Where the sound files live).
- Row 1 of `elevenlabs.order` is the sound test (`elevenlabs.soundTest`). It is bought first, from the start of Phase 2, inside the first cap less `elevenlabs.heldForNotes`, in this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`; then, after the free fixes, one remake of each take of the test list that failed a check. A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again. The bracket test is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. If the account refuses the model or the call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on (the manager's call, Dec 2, 2026).
- Review stop 2 stands between row 1 and row 2. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought only once `elevenlabs.soundTest.approvedWords` holds his words, in whatever phase the build then is, on `elevenlabs.soundModel`: the model is the manager's pick (Dec 2, 2026). Until then nothing else is bought but the remakes his own notes on the test ask for, from what is left under the cap in force (row 7). Rows 1 to 5 stay within the cap in force less `elevenlabs.heldForNotes`; row 7 within the cap in force. A number, a model's name or an approval of the sound test typed in the build chat changes no config and starts no buying: the builder logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line and keeps building. If he names a model there, nothing more is bought on rows 2 to 5 until the manager's addendum; no other work waits. Once a build has started, six keys change only by the manager's addendum: the cap, its words, the credits kept for his notes, the sound model, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
- `sound` builds the packs the live world loads, from `audio/private/sfx/ship/`: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. The packs are copied into `public/audio/` at build time. A loop is proven on what the world plays: its slice of the decoded pack (`kit/12-SOUND.md`, 6. Checks that need no ears; 10. Where the sound files live; the manager's call, Dec 2, 2026).
```

## Change 59 (C184+C221+C224): `kit/05-ARCHITECTURE.md`, kits S, 1 place a kit

OLD:

```
- `sound` never makes a call that is not in the ledger's plan and never passes `elevenlabs.cap`. It buys only once the config holds the cap and the credits kept for his notes, each a number: while `elevenlabs.cap` or `elevenlabs.heldForNotes` is not a number it makes no call at all. Row 1 of `elevenlabs.order`, the model test on both models, is bought first. Rows 2 and on follow row 1 at once, on `elevenlabs.soundModel`, from Phase 2 on: the model is the manager's pick (Dec 2, 2026), and no row waits on Brandon. Rows 1 to 5 stay within the cap less `elevenlabs.heldForNotes`; row 7 within the cap. A number or a model's name typed in the build chat changes no config and starts no buying: the builder logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line and keeps building. If he names a model there, nothing more is bought on rows 2 to 5 until the manager's addendum; no other work waits. Once a build has started, the cap, its words, the credits kept for his notes, the sound model and `elevenlabs.soundModelWords` change only by the manager's addendum (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
- `sound` never makes a call that is not in the ledger's plan and never passes `elevenlabs.cap`, the cap in force. It buys only once the config holds the cap and the credits kept for his notes, each a number: while `elevenlabs.cap` or `elevenlabs.heldForNotes` is not a number it makes no call at all. It makes no paid call until the private sound repo exists and a test push to it has succeeded (`elevenlabs.sourceRepo`). It makes no paid call unless the "Opener hold" line under Status in `kit/PROGRESS.md` reads `none` (`kit/08-BUILD-ORDER.md`, Phase 0 · Ground truth, step 1). After each cue the ledger row and the record are committed and pushed to this repo, and the kept files to the private sound repo, before the next cue is started (`kit/12-SOUND.md`, 10. Where the sound files live).
- Row 1 of `elevenlabs.order` is the sound test (`elevenlabs.soundTest`). It is bought first, from the start of Phase 2, inside the first cap less `elevenlabs.heldForNotes`, in this order: the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on `elevenlabs.soundModel`; then, after the free fixes, one remake of each take of the test list that failed a check. A take of the sound test on the model in use, at its row's own length, that passes the checks counts as that row's file and is not bought again. The bracket test is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. If its first call is charged more than `elevenlabs.bracketTest.stopIfFirstCallOverCredits` credits, the other two are not made and the manager is told in one line. If the account refuses the model or the call, the bracket test is skipped with one `FOR THE MANAGER:` line and the rest of the sound test goes on (the manager's call, Dec 2, 2026).
- Review stop 2 stands between row 1 and row 2. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). They are bought only once `elevenlabs.soundTest.approvedWords` holds his words, in whatever phase the build then is, on `elevenlabs.soundModel`: the model is the manager's pick (Dec 2, 2026). Until then nothing else is bought but the remakes his own notes on the test ask for, from what is left under the cap in force (row 7). Rows 1 to 5 stay within the cap in force less `elevenlabs.heldForNotes`; row 7 within the cap in force. A number, a model's name or an approval of the sound test typed in the build chat changes no config and starts no buying: the builder logs his words with their time under "Notes from Brandon" in `kit/PROGRESS.md`, writes one `FOR THE MANAGER:` line and keeps building. If he names a model there, nothing more is bought on rows 2 to 5 until the manager's addendum; no other work waits. Once a build has started, six keys change only by the manager's addendum: the cap, its words, the credits kept for his notes, the sound model, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords` (`kit/12-SOUND.md`, 5. Spending).
- `sound` builds the packs the live world loads, from `audio/private/sfx/ship/`: several sounds in one file, with an index that names each sound's start and length. No pack holds one sound alone, and none is over `repo.hostedFileMaxMb`. The packs are copied into `public/audio/` at build time. A loop is proven on what the world plays: its slice of the decoded pack (`kit/12-SOUND.md`, 6. Checks that need no ears; 10. Where the sound files live; the manager's call, Dec 2, 2026).
```

## Change 60 (C182): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
- The final render's size and its host are two questions, each asked once, in two statuses: a status carries one question (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery). First the size, before the render of Phase 7, and only if `film.finalResolution` reads "Ask before final render", with the seconds per frame at the film tier at each size from `npm run budget` and the frame count. The answer on size is `film.finalResolution`. Then, in a later status, the host, with the hours and the disk space each way.
```

NEW:

```
- The final render's size is settled by Brandon's words of Dec 2, 2026: `film.finalResolution`, with the words in `film.finalResolutionWords`. It is not asked again before the final render. One question is asked before the final render, the render host. It is asked once, in a status that carries no other question (`kit/08-BUILD-ORDER.md`, Phase 7 · Quality finish and delivery), with the seconds per frame at the film tier at that size from `npm run budget`, the frame count, and the hours and the disk space each way.
```

## Change 61 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
When it arrives it is kept under `music.sourceDir` and mapped with
```

NEW:

```
When it arrives it is kept unchanged under `music.sourceDir`, in the private sound repo and not in this repo, and mapped with
```

## Change 62 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
means it is not public [PERPLEXITY-FACTS]; fix the publishing yourself.
```

NEW:

```
means it is not public [PERPLEXITY-FACTS]; fix the publishing yourself. The live address is deployed from the lead's workspace, so it carries the sound packs.
```

## Change 63 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
The repo must deploy there as it stands. Whether a Vercel project is connected to this repo is UNKNOWN; Phase 0 reads it and logs it.
```

NEW:

```
The repo must deploy there as it stands. A deploy made from this repo alone builds a silent world, because no generated sound is in this repo, and that is not a startup failure. How Brandon's own hosting gets the packs waits on his answer to the question of where generated sound may live (`host.note`; `kit/12-SOUND.md`, 10. Where the sound files live; the manager's call, Dec 2, 2026). Whether a Vercel project is connected to this repo is UNKNOWN; Phase 0 reads it and logs it.
```

## Change 64 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
makes the whole static site in `dist/`: relative paths, no server code, no outside calls, no Blender.
```

NEW:

```
makes the whole static site in `dist/`: relative paths, no server code, no outside calls, no Blender. Where the packs stand in `audio/private/packs/`, the build copies them into `public/audio/`. Where they do not, the build goes on and the world it makes is silent.
```

## Change 65 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
split light maps, models and long audio to fit. `npm run hostcheck` measures all of it on a clean build.
```

NEW:

```
split light maps and models to fit. Sound ships as packs: no pack is over it, and no pack holds one sound alone. `npm run hostcheck` measures all of it on a clean build with the packs copied in.
```

## Change 66 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
Its fonts, colours, controls and wording come from the world itself, so the page feels like part of the project.
```

NEW:

```
Its fonts, colours, controls and wording come from the world itself, so the page feels like part of the project. No sound is on that page as a file of its own, and no sampler and no video of the sound test is on it: its part on the sound is words and numbers, and what is heard on the page is the film (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 67 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
And the three cases that must not fail: a missing or changed picture of `keysPending` (a warning), an `elevenlabs.cap` that is not a number (no call), and an `elevenlabs.heldForNotes` that is not a number (no call).
```

NEW:

```
And the four cases that must not fail: a missing or changed picture of `keysPending` (a warning), an `elevenlabs.cap` that is not a number (no call), an `elevenlabs.heldForNotes` that is not a number (no call), and a build with no sound packs (a silent world).
```

## Change 68 (C187): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
- Sound files: `kit/12-SOUND.md`, 6. Checks that need no ears.
```

NEW:

```
- Sound files: `kit/12-SOUND.md`, 6. Checks that need no ears. A loop is proven on what the world plays: its slice of the decoded pack. The packs: the index names each sound's start and length, no pack holds one sound alone, and none is over `repo.hostedFileMaxMb`.
```

## Change 69 (C201): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
and the cut is re-timed in whole bars.
```

NEW:

```
and the cut is re-timed in whole bars. Where the private sound repo does not exist when his file arrives, the file is kept at the same path in the lead's workspace, which this repo ignores, and is pushed once the repo exists; it is never committed to this repo.
```

## Change 70 (C206): `kit/05-ARCHITECTURE.md`, kits S, D, 1 place a kit

OLD:

```
`README.md` carries the steps for the MacBook Pro.
```

NEW:

```
`README.md` carries the steps for the MacBook Pro. Sound is added at the join, and the mixed soundtrack and his music file are in the private sound repo: before `--go` it is cloned at `audio/private/` on that machine, and `README.md` gives the step.
```

## Change 438 (C224): `kit/05-ARCHITECTURE.md`, kits S, 1 place a kit

OLD:

```
`.vercelignore` lists what must not ship.
```

NEW:

```
`.vercelignore` lists what must not ship; `/audio/private/` is one of its lines, so that a deploy made from a workspace never uploads the source sounds.
```

## Change 439 (C224): `kit/05-ARCHITECTURE.md`, kits D, 1 place a kit

OLD:

```
`.vercelignore` lists what must not ship.
```

NEW:

```
`.vercelignore` lists what must not ship; `/audio/private/` is one of its lines, so that a deploy made from a workspace never uploads the source sounds.
```
