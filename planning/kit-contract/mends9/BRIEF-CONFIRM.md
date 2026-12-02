# Confirm pass on the changed lines (ninth round, after the read of the previews)

You read one kit's preview and sent a report. Each finding was weighed by the manager. This pass asks you to confirm the changes that came out of it, and nothing more.

Where things are (all on this machine; change none of them):

- The rulings: `<manager's machine>/kitgen/mends9/NINTH-ROUND.md`, from the heading "Ninth round, the read of the previews" to the end (C213 to C220, then "Ruled, no file changed").
- The new preview of your kit: `<manager's machine>/kitgen/mends9/preview/S/` (Swamp) or `<manager's machine>/kitgen/mends9/preview/D/` (Desert). It holds `AGENTS.md`, `kit/`, `config/showcase.json`, `sound/cues.json`, `world/`.
- The preview you read: `<manager's machine>/kitgen/mends9/preview.before-c213/S/` or `.../D/`.
- Every changed span, word by word, with file and line in the new preview: `<manager's machine>/kitgen/mends9/c213-changes.words.txt`. Entries that start `S ` are the Swamp's, `D ` the Desert's. `[-]` is what went out, `[+]` what came in.
- One file is not in the preview: `.gitignore` at the root of each repo, which will ship with the kit and hold a comment line and the two lines `audio/private/` and `public/audio/` (C218).

What to do:

1. For each finding of your own report, one line: closed, or not closed and why. For a finding that was ruled "no file changed", say whether the reason given holds for a builder (or for the question of whose word it is) or not, in one line.
2. Read every changed line of your kit in its place in the new preview, with the paragraph around it. Report any place where the new words contradict another line of the kit (`AGENTS.md`, `kit/`, `config/showcase.json`, `sound/cues.json`), leave a builder without a rule at a moment he will reach, or say that Brandon said or approved something he did not say in words of his own. His words, whole, are in the config under `hold.liftedWords` and `elevenlabs.capWords`.
3. Nothing else. No second read of the whole kit, no notes on style.

How to report: by message to `/root`. Findings first, each with file, line and the quoted words, most serious first. If there is nothing, say so in one line. Change no file and push nothing.
