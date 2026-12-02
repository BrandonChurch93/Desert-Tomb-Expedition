# Seventh check: Swamp draft, the process half

From swamp_process_reviewer, for the manager. Written 4:35 AM MT, Dec 2, 2026.

Scope: only what the sixth round changed (C99 to C108), in `AGENTS.md`, kit files 01, 03, 05, 07, 08, 09, 10, `kit/PROGRESS.md`, `kit/addenda/README.md` and the config's keys for work, review, quality, film, export and ElevenLabs. Read-only. Paths are inside `repos/Swamp-Temple-Expedition/planning/kit-draft/`.

How it was read: every changed place of my half in `round6-diff/swamp.txt`, then the lines round each in the file itself. `check_kits.py` prints PROBLEMS: 0; nothing it checks is repeated here.

## Counts

- A, my findings of the sixth check: 8 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED. The line seen in passing is fixed too.
- B, entries C99 to C108 in my half: no miss.
- C, new findings: 0 STOPS A BUILD, 1 MISLEADS. WORDING listed: none. Wording points not listed: 7.

## A. My findings of the sixth check

- SP6 N1 (Phase 5, where "owed" is written): FIXED. `kit/08-BUILD-ORDER.md:189`, `kit/PROGRESS.md:47`, `kit/07-QUALITY-BAR.md:93`. The stop's line stays `not reached`, one line under Open items says the stop is owed; no cap is the same case. MEASURED.
- SP6 N2 (who puts the prompt text in): FIXED. Config `film.promptNote` (line 1207), `kit/08-BUILD-ORDER.md:78`, `kit/addenda/README.md:14`, `kit/03-METHOD.md:304`. All four say the Builder writes it. MEASURED.
- SP6 N3 ("no picture beside it"): FIXED. `kit/07-QUALITY-BAR.md:159`, `:160`, `kit/08-BUILD-ORDER.md:127`, `kit/02-SUBJECT.md:504`, `:506`, config lines 354 and 386, and the `compare` row at `kit/05-ARCHITECTURE.md:198`. MEASURED.
- SP6 N4 (the caption line): FIXED. `kit/08-BUILD-ORDER.md:206` names the `Attached files:` line of the `REVIEW` block, and `kit/shared/closing-blocks.md:13` has that line. MEASURED.
- SP6 N5 (the test for the model pick): FIXED. `kit/07-QUALITY-BAR.md:340`, `kit/09-QA-GAUNTLET.md:92`. MEASURED.
- SP6 N6 (which doorway): FIXED. `kit/08-BUILD-ORDER.md:148`, `kit/07-QUALITY-BAR.md:51`, `kit/09-QA-GAUNTLET.md:36`, `kit/03-METHOD.md:226`, `kit/05-ARCHITECTURE.md:282`. "Three here" matches the four rooms of `danger.causes`. MEASURED.
- SP6 N7 (a walker who touches a wall): FIXED. `kit/07-QUALITY-BAR.md:52` now says "is stopped or turned aside by a wall or a pier", and `kit/02-SUBJECT.md:284` names the line each figure is for. MEASURED for the words; the figures are the world half.
- SP6 N8 (the file name for a still beside look targets): FIXED. Config `export.files.unitStillLookTargets` (line 1288) and `export.note` (line 1299). MEASURED.
- Seen in passing (the scenery switch waiting on itself): FIXED. Config `method.sceneryNote` (line 1038).

## B. Entries C99 to C108 that reach my half

- C99 (the logs, the body's shape): in place in `kit/05-ARCHITECTURE.md:165` and `:277`, `kit/07-QUALITY-BAR.md:52`, `kit/08-BUILD-ORDER.md:97`, `:151`, `:166`, `kit/03-METHOD.md:226`, `kit/PROGRESS.md:137` and `:138`. Checked against `world/layout.json`: a log is 0.45 thick and 1.6 long, so 0.75 by 1.6 with spikes of 0.15; it swings about 0.8 m to each side, so at full swing it leaves under 0.1 m at the wall; the piers' faces are 1.10 m from the axis. No miss. MEASURED.
- C100 (the round door's last gap): in place in 07:51, 08:148, 09:36, 05:282 and `kit/PROGRESS.md:139`, in the same sense. The corridor's walls end at z -1.0 in the layout. No miss of the ruling. The test itself cannot pass as written: SP7 N1.
- C101 (when a room counts, the first room, the obstacle in the escape): in place in 03:220, 05:111, :114, :278, 07:51, 08:148, 09:36 and `kit/PROGRESS.md:140`. No miss.
- C102 (things let go), the part in my files: 08:98 and 05:277 carry it. No miss. The rest is the world half.
- C103 (owed): in place in 08:189, `kit/PROGRESS.md:47`, 07:93. `AGENTS.md:148` and 08:227 still give the three values and agree. `kit/PROGRESS.md` has the heading Open items. No miss.
- C104 (the prompt text): in place in the config, 08:78, the addenda README. 05:104 to :106 stands and does not speak against it. No miss.
- C105 (three wordings; the new key): in place in every file the entry names. The key exists and `export.note` describes it rightly. No miss.
- C106 (small places): 07:340, 09:92, `kit/addenda/README.md:8`, 09:118, `method.sceneryNote`. The two headings cited in 03 exist. No miss.
- C107: the world half.
- C108 (the stamps): `kit/PROGRESS.md:137` to `:140` each carry "changed Dec 2, 2026, 4:11 AM MT"; line 142 is new at 4:11 AM MT; line 141 did not change and keeps its time. No miss.

## C. What the sixth round's fixes broke

### SP7 N1. MISLEADS. The round door's test asks every straight line across the log run to get through, and most of those lines run into a dead log or a pier

- Where: `kit/07-QUALITY-BAR.md:51`, `kit/08-BUILD-ORDER.md:148`, `kit/05-ARCHITECTURE.md:282`; the same sentence in `kit/02-SUBJECT.md:310`.
- What is wrong: the test says scripted walkers "come down the log run on straight lines 0.1 m apart across its width" and that "every one gets through, and none comes to a stop". This is the escape. In the escape the three logs hang dead on the axis or lie fallen, and the two piers stand in the corridor. From `world/layout.json` (MEASURED): each log rests "hanging on the axis" with its centre 0.8 to 1.2 m over the floor; the piers' faces are 1.10 m from the axis at z -7.7 to -7.2. For a round body 0.4 m across and a log 0.75 m wide with its spikes, a straight line nearer than about 0.6 m to the axis meets a hanging log, and a line further than 0.9 m meets a pier. Of some 21 lines, about 8 run free. So in a build that is right, most of the test's walkers are stopped before they reach the door, and the test stays red. A builder then either lets scripted walkers pass through the dead logs, or opens the door wider for a fault that is not the door's.
- Smallest fix: in the four places, "on every straight line, 0.1 m apart, that is clear of the logs and the piers" in place of "on straight lines 0.1 m apart across its width". Or: "start beside the near end of the first log (z -1.6), 0.1 m apart across the corridor's width".
- Whose file: the quality writer (07), the build-order writer (08), the architecture writer (05), the subject writer (02).
- Mark of what I assert: the walls, piers and the logs' rest place MEASURED from the layout; that a dead log stops a scripted walker is STATED by the kit's own rule that solid things stop the body. The world reviewer has the door's own figures.

No other finding. Two files that now say different things: none. A config key cited and missing, or described wrongly: none. A number that does not match its source: none.

## WORDING

- Listed: none. No word of the sixth fix list's "must be gone" is left in my half; no kit file prints an entry number or the name of a working paper; no nested list; no italics.
- Not listed: 7.

## The places the manager asked a second look at

- Where "owed" is written: holds. Three files, one sense, and the stop's line keeps its three values.
- Who writes `film.promptText`, and the program's test: holds. The key reads "asked at the rough cut" now, and the test is that it no longer reads so.
- The three wordings for a unit with no picture at its camera, and `export.files.unitStillLookTargets`: hold. The walker's stills keep "with no picture beside it"; the two units' stills say "no picture at its camera"; the general line on sizes stands.
- The order of the scenery switch: `method.sceneryNote`, `kit/03-METHOD.md:127` and `:128`, `kit/08-BUILD-ORDER.md:120` and `kit/addenda/README.md:8` agree: the switch first, then the look sample both ways, then the pick in a second addendum.
- The settled lines stamped 4:11 AM MT: hold, as under C108.

## Not checked

- `kit/00-README.md`, `kit/01-BRIEF.md`, `kit/10-KICKOFF.md`, `kit/CLOCK.json`, `AGENTS.md`: the round changed nothing in them; searched only for the words the round took out.
- The world half: the logs' windows against the calculation, the door's gap and knob, the set-back points, the things in the hand and the messages.
- The Desert draft. No picture was opened.

Seventh check delivered to the manager.
