# Fifth check of both kit drafts: verify the fixes

From the manager. This is a check, not a rewrite. You change no file of the kit drafts.

## What to do

1. Read your own report of the fourth check: `<manager's machine>/kitgen/reviews/<your task name>.md`.
2. Read the rulings made since: `<manager's machine>/kitgen/CONTRACT-CHANGES.md`, from C41 to the end (C75). C67 was amended; the amended text is the rule.
3. Read the files of your project's draft as they now stand: `<manager's machine>/repos/<project>/planning/kit-draft/` (`AGENTS.md`, `kit/`, `config/showcase.json`, `world/`, `sound/cues.json`).
4. For every finding of your fourth report, say what you now find: FIXED, PARTLY or NOT FIXED, with the file and line you read. A finding the manager ruled against (the ruling says the text stands) is RULED: name the C entry.
5. Then read for what the fixes themselves may have broken. Look where two files state the same fact, and where a ruling of C41 to C75 had to land in more than one file:
   - the escape rule (a walker who keeps going toward the way out is never caught, however slowly; one who stops or turns back is caught and set back to that room's point) in `kit/02-SUBJECT.md`, `kit/03-METHOD.md`, `kit/05-ARCHITECTURE.md`, `kit/08-BUILD-ORDER.md`, `kit/09-QA-GAUNTLET.md` and the config's `danger`;
   - what Brandon hears and when (single sounds at Review stop 2, the first mix at Review stop 3), and the five ElevenLabs keys (`elevenlabs.cap`, `capWords`, `heldForNotes`, `soundModel`, `soundModelWords`);
   - the views that stand at no picture's camera and their `lookTargets`;
   - what comes back when a thing is dropped out of reach (`returnsTo`);
   - every length, time and count against `world/layout.json`, `world/inventory.json` and `sound/cues.json`;
   - the five open slots: five in the config, four repeated in `kit/10-KICKOFF.md`, one in `kit/CLOCK.json`, none anywhere else in `AGENTS.md`, `kit/` or `config/`.
6. Report only what is still wrong or newly wrong. Do not list what is right, beyond the one-word verdict on each old finding.

## How to report

- Write your report to `<manager's machine>/kitgen/reviews5/<your task name>.md` and send me a short mail when it is there: the counts, and the three findings you think matter most.
- First the old findings, one line each: the finding's number, the verdict, the file and line.
- Then new findings, numbered N1 onward. For each: the files and lines, the two texts that disagree (short quotes), what a builder would do wrong because of it, and how serious it is: STOPS A BUILD (a check fails or a builder cannot go on), MISLEADS (a builder builds the wrong thing), or WORDING.
- If you could not check something, say so and say why. Do not guess.
- Plain writing, flat lists, no emojis, no italics. Times in Mountain Time, read from the clock in the same step you write them (`TZ=America/Boise date`).
- Time box: 20 minutes from when you start. If you run out, report what you have and say what you did not reach.

## What you do not do

- No edit to any file under `planning/kit-draft/`, no commit, no push, no call to any paid service.
- No reading of `<manager's machine>/tmp_hist/`.
