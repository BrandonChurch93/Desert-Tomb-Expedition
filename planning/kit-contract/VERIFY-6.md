# Sixth check: narrow (Dec 2, 2026, 3:31 AM MT)

You are one of the four reviewers of the two kit drafts. This check is narrow: the fifth-round fixes and what they broke. Do not review the whole kit again.

The drafts are still drafts, on hold. Nothing is built from them.

## Read first

- `<manager's machine>/kitgen/CONTRACT-CHANGES.md` from "C76." to the end (C76 to C98): the rulings of the fifth round and of its follow-up.
- `<manager's machine>/kitgen/FIX-LIST-5.md`: what each writer was asked.
- Your own report of the fifth check: `<manager's machine>/kitgen/reviews5/<your name>.md`.
- The writers' reports: `<manager's machine>/kitgen/reports5/` (what each says it changed, and the calls it made itself).

## Your draft and your half

- Swamp: `<manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft`. Desert: `<manager's machine>/repos/Desert-Tomb-Expedition/planning/kit-draft`.
- The world reviewers: the place, the route, danger, the things in the hand, the messages, the units, the look and the sound list, against `world/layout.json`, `world/inventory.json`, `sound/cues.json` and the config.
- The process reviewers: how the build runs: `AGENTS.md`, kit files 00, 01, 03, 05, 07, 08, 09, 10, `kit/PROGRESS.md`, `kit/CLOCK.json`, and the config's keys for work, review, quality, film, export and ElevenLabs.
- Where an entry reaches both halves, each reviewer reads its own half.

## Do three things

A. Your findings of the fifth check. One line for each id: FIXED, PARTLY, NOT FIXED or RULED, with file and line.

B. Each entry from C76 to C98 that reaches your project and your half. Is the ruling in every file the entry names, in the same sense? Does any file of the draft still say the old thing, or say something that cannot be true beside it? Give file and line for each miss. Check every number against `world/layout.json` and the config, not against the contract.

C. What the fixes broke. Read the changed places and the lines round them for:

- two files that now say different things;
- a sentence that can be read two ways;
- a test that cannot be run as it is written;
- a config key that is cited and does not exist, or exists and is described wrongly;
- a number that does not match its source;
- a nested list, italics, an entry number or the name of a working paper printed in a kit file;
- words the fix lists say must be gone.

Read the writers' own calls in your half (in `reports5/`) and say for each whether it holds.

## Places the manager wants a second pair of eyes on

- Swamp, the world: the three logs (the text under How danger works in `kit/02-SUBJECT.md`, the row in `kit/07-QUALITY-BAR.md`, Phase 2 of `kit/08-BUILD-ORDER.md`, `danger.note`). The calculated figure is from `<manager's machine>/kitgen/calc/logs_pass.py`: check the script's figures against the layout and say whether "about 0.7 s" and the pass line of half a second can stand. The walker's body and the round door's last gap. The four points of the escape and the hall-of-roots point that stands in a doorway. The boarding point. The split of the escape's 95 s.
- Desert, the world: the key room's point in the escape, the brush, where the torch comes back, the short form of the escape's cause, the six points against the rooms' boxes.
- The process, both: the escape test with its one more list; the clause for a unit with no picture at its test camera wherever Brandon is shown a unit; Phase 5 and Review stop 2; the name of the model test file; the test of `film.promptText`; the rule on a service whose terms limit where its outputs may be shown or used.

## Marks

- STOPS A BUILD: a builder would be stopped, or would build the wrong thing.
- MISLEADS: can be read wrongly by a careful builder.
- WORDING: unclear or uneven, with no risk to the build.
- Say MEASURED, STATED or UNKNOWN for what you assert.

## Rules

- Read-only. Change no file of the drafts, of the layouts or of the contract. No commit, push, account or paid call.
- `python3 <manager's machine>/kitgen/checks/check_kits.py` is the manager's own checker; it prints PROBLEMS: 0 on both drafts now. You may run it; do not repeat what it checks.
- Write your report to `<manager's machine>/kitgen/reviews6/<your name>.md`. Number new findings SW6 N1, SP6 N1, DW6 N1 or DP6 N1 onward. Each has: file and line, what is wrong, the smallest fix, whose file it is.
- Then message the manager: the counts (A: fixed, partly, not fixed, ruled; B and C: new findings by mark), your three most important findings in one line each, and the closing sentence "Sixth check delivered to the manager."
