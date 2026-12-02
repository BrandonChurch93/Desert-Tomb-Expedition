# Ninth round: what changed in your files (kit_brief_writer)

Every change below is already made in both clones, by exact, counted replacement. Kits: S is the Swamp, D is the Desert.
Clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.

OLD is the text that stood; NEW is the text that stands now. A change marked "added after" keeps its OLD text and puts the new sentences straight after it.

## Change 71 (C181): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
stepped frame by frame for stills, previews and the film (`kit/05-ARCHITECTURE.md`, Modes).
```

NEW:

```
stepped frame by frame for stills, previews and the film (`kit/05-ARCHITECTURE.md`, Modes).

How the build came to start: Brandon held the final plan on Dec 1, 2026, and lifted his hold on Dec 2, 2026 (`hold.note`). His words (Dec 2, 2026, 10:50 AM MT): "Awesome, yeah everything you just said sounds great to me. Let's get the models to work on this as soon as you're done with the plan." Read as: yes to what the manager's reply said; the builds are to begin as soon as the plan is done. What they answer is in `hold.liftedWords`, and the whole exchange of that morning, in order, is in `hold.exchange`. The kit is final (Dec 2, 2026), and the build starts when he pastes the opener (`kit/10-KICKOFF.md`, Start the build).

For each of these the config key named holds his words and what they rest on:

- The quality clock, `quality.hours` hours (`quality.pickedOn`). He named no number of hours himself.
- The final resolution, `film.finalResolution` (`film.finalResolutionWords`). He did not name the resolution himself.
- The three review stops (`review.words`). He did not name the number of stops himself. The second, the sound test, is his own (`elevenlabs.capWords`).
- The pictures: every picture of the final picture set is a key (`keys`; `keysPendingWords`).
- The ElevenLabs cap (`elevenlabs.capWords`). The full cap, 15,000 credits, is his own number. He named no single number for the first cap: 3,000 is inside his words and is what the manager told him on Dec 2, 2026, and it is not his number.

He has not answered the manager's read-back of that morning (`hold.exchange`), and silence is not his yes: what the read-back settled beyond his own words is named in the opener, and his paste is his word for it.
```

## Change 72 (C189): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
`LOOK` is Brandon's own pick. Every other picture is pending his last look (`keysPending`).
```

NEW:

```
`LOOK` is Brandon's own pick. Every other picture is a key of the final picture set (`keysPendingWords`).
```

## Change 73 (C189): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
That is not his last look, and his eye can still change it.
```

NEW:

```
That answer covered what he had just been sent and nothing more, and his eye can still change the look (`messages.lookNote`).
```

## Change 74 (C187): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
When it arrives it is kept under `music.sourceDir`.
```

NEW:

```
When it arrives it is kept unchanged under `music.sourceDir`, in the private sound repo and not in this repo (`kit/12-SOUND.md`, 10. Where the sound files live).
```

## Change 75 (C183): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
- ElevenLabs credit budget: `elevenlabs.cap` in the config. Until it holds a number, no call is made, not even a test [HOUSE-RULES.md rule 17]. The credits kept for his notes (`elevenlabs.heldForNotes`) are the manager's number, set with the cap: any call to ElevenLabs needs the cap and the credits kept for his notes, each a number. The builder builds everything that costs nothing, and events are silent.
```

NEW:

```
- ElevenLabs credit budget: `elevenlabs.cap` in the config, the cap in force. It is the first cap, 3,000 credits, for the sound test. The full cap, 15,000 credits (`elevenlabs.capAfterSoundTest`), is Brandon's own number and is not in force: it comes only by the manager's addendum, after he has heard the sound test and approved it (`elevenlabs.soundTest.approvedWords`). He named no single number for the first cap: 3,000 is inside his words and is what the manager told him on Dec 2, 2026. It is named in the opener he pastes, and it is not his number (`elevenlabs.capWords` holds his words; `kit/12-SOUND.md`, 1. What Brandon said). The credits kept for his notes (`elevenlabs.heldForNotes`) are the manager's number: 600 under the first cap, so the sound test is bought inside 2,400 credits. While either holds no number, no call to ElevenLabs of any kind is made, not even a test [HOUSE-RULES.md rule 17]: the builder builds everything that costs nothing, and events are silent.
```

## Change 76 (C184+C224): `kit/01-BRIEF.md`, kits D, 1 place a kit

OLD:

```
The model test is bought first, on both models. The rest of the first pass follows it at once on the model in use, and nothing waits for a choice of model (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
The sound test is the first thing bought, row 1 of the order of spending (`elevenlabs.order`, `elevenlabs.soundTest`): the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on the model in use; then, after the free fixes, one remake of each take of the test list that failed a check. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). See `kit/12-SOUND.md`, 5. Spending.
```

## Change 76 (C184+C224): `kit/01-BRIEF.md`, kits S, 1 place a kit

OLD:

```
The model test is bought first, on both models. The rest of the first pass follows it at once on the model in use, and nothing waits for a choice of model (`kit/12-SOUND.md`, 5. Spending).
```

NEW:

```
The sound test is the first thing bought, row 1 of the order of spending (`elevenlabs.order`, `elevenlabs.soundTest`): the price test, which is the first paid call; the model test, the same three sounds on both sound models; the bracket test (`elevenlabs.bracketTest`); one take of file 1 of every cue of the test list (`elevenlabs.soundTest.cues`), on the model in use; then, after the free fixes, one remake of each take of the test list that failed a check. No row of buying waits for Brandon to choose a model. Rows 2 to 5 wait for one thing: his approval of the sound test (Review stop 2). See `kit/12-SOUND.md`, 5. Spending.
```

## Change 77 (C187): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
- Mix: live in the world by `mix` in the config;
```

NEW:

```
- No generated sound is committed to this repo as a file of its own, and none is published at an address by itself (the manager's call, Dec 2, 2026). The kept files live in the private sound repo (`elevenlabs.sourceRepo`), cloned at `audio/private/`, and the live world loads them as packs copied into `public/audio/` at build time; no paid call is made until that repo exists and a test push to it has succeeded (`kit/12-SOUND.md`, 10. Where the sound files live).
- Mix: live in the world by `mix` in the config;
```

## Change 78 (C185): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
He hears the model test first (the same three sounds on each sound model, marked A and B, with no model name), once, in the first status after it is kept, from Phase 2 once `elevenlabs.cap` and `elevenlabs.heldForNotes` each hold a number. He is not asked to choose, and buying goes on. Review stop 2 shows the whole first pass of the sound list on the model in use, one sampler a group, with the credits spent of the cap; the model test again beside them, with which clip was which. What waits there is the credits kept for his notes, `elevenlabs.heldForNotes` (`kit/12-SOUND.md`, 9. What Brandon hears; `kit/08-BUILD-ORDER.md`, The three review stops).
```

NEW:

```
The first sound he hears is the sound test, at Review stop 2 (`review.stops`). It is delivered in the first status after row 1 of the order of spending ends, in Phase 2 or in whatever phase the build then is. The numbers of the stops are names and not an order: stop 2 is likely to reach him before stop 1. It comes as videos, attached in the chat: the model test (the same three sounds on each sound model, marked A and B, with no model name); the bracket test (the same three sounds as the speech model `eleven_v4` made them from bracket tags, each beside the same sound from the sound-effects model, each named plainly as what it is); and one sampler for each group of the test list, with the credits spent of the first cap. The bracket test is the one use of a speech model in the build: its clips are heard in the sound test and nowhere else, and none ships in the world or in the film. The stop asks one thing: approve the sound test, or send notes. His notes on the test are worked at once from what is left under the cap in force, and the stop is delivered again with what changed. What waits there is everything after the sound test: rows 2 to 5 of the order of spending, and the full cap. His approval reaches the config only by the manager's addendum. An approval typed in the build chat is logged under "Notes from Brandon" in `kit/PROGRESS.md` with its time and passed on in one `FOR THE MANAGER:` line; it changes no config and starts no buying. Which clip of the model test was which is told once he has answered Review stop 2, or sooner if he asks. After row 5 ends, the samplers of everything kept go to him in the first status, with the credits spent of the cap; that is not a stop and nothing waits for an answer (`kit/12-SOUND.md`, 9. What Brandon hears; `kit/08-BUILD-ORDER.md`, The three review stops).
```

## Change 79 (C182): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
`<Res>` is the size asked before the final render (`film.finalResolution`).
```

NEW:

```
`<Res>` is the size, written as 3840x2160 for the final files, because `film.finalResolution` reads "4K only" (`film.finalResolutionWords`).
```

## Change 80 (C182): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
The two are asked one at a time, one question a message (the manager's call, Dec 2, 2026). First the final resolution, and only if `film.finalResolution` reads "Ask before final render". Then, in a later status, the render host, with the measured hours and disk space each way.
```

NEW:

```
The final resolution is not asked again: `film.finalResolution` reads "4K only", settled by Brandon's words of Dec 2, 2026 (`film.finalResolutionWords`), and that question is put only where the key reads "Ask before final render". Each cut is rendered once, at 3840x2160. One question is put to him before the final render: the render host, with the measured hours and disk space each way (the manager's call, Dec 2, 2026).
```

## Change 81 (C202+C220): `kit/01-BRIEF.md`, kits D, 1 place a kit

OLD:

```
6. The sounds, with the credit ledger (`audio/LEDGER.csv`), and the repo at its final commit.
```

NEW:

```
6. The sounds, with the credit ledger (`audio/LEDGER.csv`), and the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit. The kept sound files are in the private sound repo (`kit/12-SOUND.md`, 10. Where the sound files live). Where there is no private sound repo, because the opener he pasted did not name it or the repo could not be made, the list of what he receives says so in one line.
```

## Change 81 (C202+C220): `kit/01-BRIEF.md`, kits S, 1 place a kit

OLD:

```
6. The sounds, with the credit ledger (`audio/LEDGER.csv`), and the repo at its final commit.
```

NEW:

```
6. The sounds, with the credit ledger (`audio/LEDGER.csv`), and the repo and the private sound repo (`elevenlabs.sourceRepo`), each at its final commit. The kept sound files are in the private sound repo (`kit/12-SOUND.md`, 10. Where the sound files live). Where there is no private sound repo, because the opener he pasted did not name it or the repo could not be made, the list of what he receives says so in one line.
```

## Change 82 (C182): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
If he asks for both sizes, the 1080p film for the portfolio is
```

NEW:

```
No separate 1080p film is made, because `film.finalResolution` reads "4K only". If he asks for both sizes, the 1080p film for the portfolio is
```

## Change 83 (C183): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
Any ElevenLabs call before the cap and the credits kept for his notes each hold a number, or past the cap.
```

NEW:

```
Any ElevenLabs call before the cap and the credits kept for his notes each hold a number, or past the cap in force. Any paid ElevenLabs call before the private sound repo exists and a test push to it has succeeded. Any paid ElevenLabs call past the sound test before `elevenlabs.soundTest.approvedWords` holds Brandon's words, except the remakes his own notes on the test ask for. A generated sound committed to this repo as a file of its own, or published at an address by itself.
```

## Change 84 (C189): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
`LOOK`, the pending pictures and the settled points;
```

NEW:

```
`LOOK`, the other keys of the final picture set and the settled points;
```

## Change 85 (C183): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
the credit cap, the credits kept for his notes, the sound model, and the order of spending;
```

NEW:

```
the first cap and the full cap, the credits kept for his notes, the sound model, the test list, and the order of spending;
```

## Change 86 (C198): `kit/01-BRIEF.md`, kits S, D, 1 place a kit

OLD:

```
What waits there is everything after the sound test: rows 2 to 5 of the order of spending, and the full cap.
```

NEW:

```
What waits there is everything after the sound test: rows 2 to 5 of the order of spending, and the full cap; and while those rows wait, the final render and `BUILD COMPLETE` wait for them.
```
