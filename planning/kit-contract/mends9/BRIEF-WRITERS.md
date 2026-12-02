# Ninth round: brief for the kit writers (Dec 2, 2026)

Brandon answered this morning. Both kits become final today. Your part: draft the exact, counted replacements for your own files, in both kits. You edit no kit file. The manager applies them.

## Read first

1. `<manager's machine>/kitgen/mends9/NINTH-ROUND.md`, whole. It holds his words (W1 to W4), the manager's own words (M1 to M3, R1 to R4), and the rulings C181 to C194 with the sentences that are fixed word for word.
2. The config as it now stands in both clones (changed by the manager's script at 12:15 PM MT): `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/config/showcase.json` and the same under `Desert-Tomb-Expedition`. Read these keys: `hold` (`liftedWords`, `exchange`, `note`), `quality` (`hours`, `pickedOn`), `review` (`words`, `stops`, `note`), `keys`, `keysPending` (now empty), `keysPendingWords`, `film` (`finalResolution`, `finalResolutionWords`, `note`), `export` (`files`, `note`), `host.note`, `music` (`sourceDir`, `note`), and `elevenlabs` (`cap`, `capWords`, `capAfterSoundTest`, `capNote`, `heldForNotes`, `heldForNotesNote`, `words`, `soundModelWords`, `soundModelNote`, `soundTest`, `modelTest`, `priceTest`, `bracketTest`, `order`, `orderNote`, `sourceRepo`). Also `kit/CLOCK.json` and `sound/cues.json` (`status`, `sound_test`).
3. Your own files, in both kits, as they stand on disk now.

## What changes, in one paragraph

His hold is lifted, the hours are 36, the film is 4K only, the three review stops stand, every picture of the final set is a key, the ElevenLabs cap is a first cap of 3,000 with the full 15,000 only after he has approved the sound test, the sound test is row 1 of the order of spending and is Review stop 2 (from Phase 2, likely before stop 1), a bracket test is part of it, generated sound files live in a private sound repo and the live world loads packs, the opener has no open line and gains three sentences and an opener check, and the kits no longer say draft or on hold. NINTH-ROUND.md has every detail; where it gives a sentence in quote marks as the sentence that stands, use it word for word.

## The principle

- A sentence that states a present fact which is no longer true is rewritten. Examples: "This kit is a draft, and it is on hold", "He has not given this project a number", "the three stops are the manager's proposal, pending Brandon's word", "a pending picture", "his last look", "the open lines", "the cap holds no number".
- A rule that still holds, though nothing triggers it now, stays as it is. Examples: the start check; "while either holds no number no call to ElevenLabs of any kind is made"; what a builder does with a number typed in the build chat; what the build does with a picture of `keysPending` that is missing or changed; a kit that says draft is never started.
- No sentence calls the manager's number Brandon's. The 3,000 is "inside his words" and "what the manager told him"; it is never "his number" and never "the cap he set". The 15,000 is his own number. The hours, the resolution and the number of stops he did not name himself: where a file says whose they are, it says "settled by Brandon's words of Dec 2, 2026" and names the config key that holds the words.
- Do not write new rules of your own. Where NINTH-ROUND.md is silent and your file needs a decision, do not decide: report it.

## Quotes

- Brandon's new words: only W1, W2, W3 and W4, each whole, exactly as in NINTH-ROUND.md, with "Dec 2, 2026, 10:42 AM MT" (W1 to W3) or "Dec 2, 2026, 10:50 AM MT" (W4). Never part of one, with one exception: the words "a beginning cap of like two or 3000" may be printed apart, and only in a file that also prints W2 whole. His Dec 1 quotes already in your files stay as they are.
- A quote of his is always introduced the way your file already does it: his name or "his words"/"your words", the date and time, a colon, then the quote.
- The manager's own words (M1 to M3, R1 to R4) are printed only word for word and only straight after the words `the manager's own words: `. Most files do not need them: point to the config key instead (`hold.exchange`, `hold.liftedWords`, `quality.pickedOn`, `film.finalResolutionWords`, `review.words`, `keysPendingWords`, `elevenlabs.capWords`).
- Paraphrase everything else. Do not quote the manager's reply of 10:47 AM MT beyond M1 to M3.

## Fixed names (use these, exactly)

- "the sound test"; "the test list"; "the model test"; "the bracket test"; "the price test"; "the first cap"; "the full cap"; "the private sound repo"; "Review stop 2".
- Config keys: `elevenlabs.soundTest`, `elevenlabs.soundTest.cues`, `elevenlabs.soundTest.approvedWords`, `elevenlabs.bracketTest`, `elevenlabs.capAfterSoundTest`, `elevenlabs.sourceRepo`, `hold.exchange`, `film.finalResolutionWords`.
- The private sound repo: `Swamp-Temple-Expedition-Sound` (Swamp), `Desert-Tomb-Expedition-Sound` (Desert). Cloned at `audio/private/`, which the public repo ignores. Folders: `audio/private/sfx/source/` (every take as bought), `audio/private/sfx/ship/` (the files the world's packs are made from), `audio/private/packs/`, `audio/private/videos/` (samplers and the videos of the sound test), `audio/private/music/source/` (his music file, unchanged). Packs are copied into `public/audio/` at build time; `public/audio/` is ignored by the public repo too.
- The new section of 12 is headed `## 10. Where the sound files live`. Other files cite it as: `kit/12-SOUND.md`, 10. Where the sound files live.
- The opener in 10 stands under the heading "Start the build". Other files cite it as: `kit/10-KICKOFF.md`, Start the build.
- Six keys change only by the manager's addendum once a build has started: `elevenlabs.cap`, `elevenlabs.capWords`, `elevenlabs.heldForNotes`, `elevenlabs.soundModel`, `elevenlabs.soundModelWords` and `elevenlabs.soundTest.approvedWords`.
- New calls are marked "the manager's call (Dec 2, 2026)", in the form your file already uses. No entry numbers (C181 and so on), no reviewer names, and the word Partner never stands in a kit file.

## The opener, as it stands in 10 from now (Swamp; the Desert has its own name, repo and sound repo)

```
BUILD MODE
Project: Swamp Temple Expedition
Mode: Multi-agent
Repo: https://github.com/BrandonChurch93/Swamp-Temple-Expedition (branch main)
Kit path: AGENTS.md and kit/
Final resolution: 4K only
Render host: Asked before the final render, with the measured numbers. Cloud until then
Music file: None yet. Brandon hand-picks royalty-free music. The cut is made on a marked grid until his file arrives, and the final render waits for it
ElevenLabs budget: 3,000 credits. This is the first cap, for the sound test. The full 15,000 comes only after Brandon has heard the sound test and approved it
Quality clock: 36 hours
Review stops: Three. 1: the first finished area, with the human-motion clip. 2: the sound test. 3: the whole piece
Notes: This chat builds the showcase version only: the world at full quality and the film made from it. The repo is the plan. Read AGENTS.md, then kit/00-README.md, then the kit in its order, and work from start to finish. The hold on the final plan is lifted. The final picture set of this project is approved, and its pictures are the targets. Generated sound files are kept in a private repo that the lead of this chat creates, Swamp-Temple-Expedition-Sound; none is committed to the public repo as a file of its own or published at an address by itself. The prompt text for the With Prompt cut is asked at the rough cut. A message that starts with MANAGER: is from the manager, the Desert/Swamp VR manager, https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (AGENTS.md, The manager).
```

## The data file

Write `<manager's machine>/kitgen/mends9/data_<your task name>.py` (for example `data_kit_sound_writer.py`). It holds Python calls and nothing else:

```
S, D, SD = ['S'], ['D'], ['S', 'D']
add('C183', 'kit/12-SOUND.md', SD, "old text, exactly as it stands", "new text")
add('C189', 'kit/02-SUBJECT.md', S, "old text that stands 3 times", "new text", count=3)
addafter('C191', 'AGENTS.md', SD, "anchor text, exactly as it stands", "Sentences put straight after the anchor.")
addafter('C187', 'kit/12-SOUND.md', SD, "last line of section 9, exactly", "## 10. Where the sound files live\n\nText.", sep='\n\n')
```

- The first argument is the ruling the change belongs to (C181 to C194). The second is the file, as a path from the kit's root. The third says which kits: S is the Swamp, D is the Desert. Where the two kits word a sentence differently, write one entry for each.
- `old` must stand exactly `count` times in that file of each kit named. Mends are applied one after another: a later `old` must match the text as your earlier mends left it.
- Keep `old` long enough to be found the right number of times, and no longer than needed. Prefer whole sentences.
- `{T9}` in a new text becomes the time the mends are applied. Use it only where C194 says (`kit/PROGRESS.md`).
- Python string rules apply: escape a double quote inside a double-quoted string, or use triple quotes. Check that no stray backslash ends up in the text.
- For `config/showcase.json` only: what a mend adds may hold no double quote, backslash or backtick.

Test it, as often as you like. Neither command writes to a kit:

```
cd <manager's machine>/kitgen/mends9
ONLY=data_<your task name>.py python3 engine.py pre     # every old text counted; must end with "0 bad"
ONLY=data_<your task name>.py python3 engine.py sweep   # your files as they would read after your mends: every line that still holds a watch word
```

The sweep prints each line of your files, in both kits, that still holds one of the round's watch words after your mends: pending, keysPending, last look, draft, hold, Not set yet, Not picked yet, no number, none yet, the slot marker, proposal, proposed, open, slot, "rows 2 and on follow", "no row waits", "waits on Brandon", "Review stop 2", "stop 2", "Phase 5", "five keys", "five slots", the old sound paths, "Ask before final render", "has not given", "his to give", "his to pick", "is asked before", "first pass", "only key", "not final", "not yet". Go through the lines one by one. Many are fine (a door that is open, a hand that holds, a rule that stays). For each, decide: a present fact that is no longer true is mended; a rule that still holds stays. The watch words are a net, not the whole job: read your files against C181 to C194 as well.

## What you do not do

- You do not edit a kit file, the config, a generator or another writer's data file. You do not push. You do not write to Brandon.
- You do not start a helper.
- You do not change what is not touched by this round.

## Report, by message to /root, when your data file passes `pre` with 0 bad

Keep it short:

1. The path of your data file and how many mends it holds, by file.
2. The last line of `pre`.
3. Watch-word lines you left as they are, as counts by reason (for example: "open, 14 lines: doors, water, sky"), and by name any line you were unsure of.
4. Anything in NINTH-ROUND.md or in the new config that is wrong, unclear, or contradicts your file. Say it plainly: the manager rules.
5. Anything you saw that belongs to another writer's file.
