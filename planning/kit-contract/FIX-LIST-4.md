# Fourth fix list for the kit drafts (both projects)

From the manager, 2:05 AM MT, Dec 2. The kits are still DRAFT, ON HOLD. Nothing starts from them.

## What to read

1. `<manager's machine>/kitgen/CONTRACT-CHANGES.md`, from the heading "## Fourth round (Dec 2, 2026, 1:52 AM MT)" to the end: entries C41 to C63. Read all of them, not only the ones that name your files.
2. `<manager's machine>/kitgen/KIT-DESIGN.md`, which now carries the round in sections 3, 6, 8, 9, 11, 16, 18 and 20.
3. The four reviews in `<manager's machine>/kitgen/reviews/`: `swamp_world_reviewer.md` (SW), `swamp_process_reviewer.md` (SP-r), `desert_world_reviewer.md` (DW), `desert_process_reviewer.md` (DP). Find every finding that names one of your files. Each C entry lists the findings it answers in square brackets. Where an entry rules, the entry wins over the reviewer's fix. Where no entry speaks, the reviewer's fix stands as written.

## What changed under you

- Swamp `world/layout.json` was changed (the fifth pass). Its sha256 is now `c5b363922946313996c93cf0f810f841446f8588b9a05dddcf044e4d6f683486`. Re-read it before you write a Swamp number. The measured figures changed: way in 138.9 m and 273 s (4:33), whole 211.5 m on foot and 368 s (6:08), waded on the way in 36.2 m. Escape 72.6 m and 95 s did not change.
- Desert `world/layout.json` did not change. Its sha256 stays `b13ea3b00896bcd1a3a73e1f69b82854ac4328857955852946070d9155c170a8`.
- No new settled-point id. SP numbers stay as they are.

## Rules

- Edit only your own files, in both clones: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/` and `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft/`.
- Only the config writer edits `config/showcase.json`. If your text needs a config key, use the name the C entry gives. If the entry gives none, ask the config writer by message and tell `/root`.
- Search your files for the words each entry replaces, even where the entry's "Files" line does not name your file. Line numbers in the reviews may have moved; find the words.
- Check every number and name against the source before you write it: `world/layout.json`, `sound/cues.json`, `config/showcase.json`, the outline. If a C entry disagrees with a source, do not guess: write the source's value, and report the disagreement.
- Quote Brandon only from section 4 of `KIT-DESIGN.md`, word for word, with the date and time given there. Never write that he approved something he did not. The rulings of this round are "the manager's call (Dec 2, 2026)" or "the manager's ruling (Dec 2, 2026)".
- Writing rules of section 17 of `KIT-DESIGN.md`: plain words, flat lists, no emojis, no italics. Cite another file by its heading from section 18.
- The five slots stay exactly as they are: `quality.hours`, `review.words`, `keysPendingWords`, `film.finalResolution`, `elevenlabs.cap` in the config; four of them mirrored in `kit/10-KICKOFF.md`; `quality.hours` once more in `kit/CLOCK.json`. No other `<FILL` anywhere.
- No commit, no push, no deploy, no account, no paid call, no picture generation.

## Words that must be gone when you finish (search your files)

- Swamp: `129.9`, `202.5`, `267`, `362`, `6:02`, `36.3`, "125 s", "2.2 m before the first log", `f2c49e45`.
- Both: "unlabelled", "the first sounds", "no cap set", "match still", "pending his last look in the same way", "back where it rides on the walker" (C63 gives the new words for the Desert, C55 for the Swamp), "It holds only that cut" (C43 gives the new words).
- Desert: "the side room" where it means a unit of this project (C49), "gone or is pale moonlight" (C61), "5 m long, 6 m wide" for the treasury (C56), "carried in the hand to the burial chamber" for the key (C58), "once the torches down the hall are lit" (C60).

## Report

One message to `/root` when you are done:

- the files you changed, each with its line count before and after;
- each C entry: applied, or not in my files;
- anything in a C entry or in `KIT-DESIGN.md` that disagrees with a source, with the source's line;
- any call you had to make yourself, marked as yours;
- anything you could not do.

Do not send file contents. End with exactly: "Fourth-round fixes delivered to the manager."
