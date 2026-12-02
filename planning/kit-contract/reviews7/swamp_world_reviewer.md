# Seventh check: Swamp Temple Expedition, the world half

Reviewer: swamp_world_reviewer. Written 4:37 AM MT, Dec 2, 2026 (started 4:30 AM MT). Read-only. The checker was run: PROBLEMS: 0. The layout is unchanged (sha256 starts c5b36392).

Read: the brief, the rulings from the sixth check to the end, the sixth fix list with its add-ons, my sixth report, every changed place of my half in the round's diff with the lines round each in the files, and the eight writers' reports.

Paths below are under planning/kit-draft/ of the Swamp repo.

## Counts

- A: 7 FIXED, 1 PARTLY, 0 NOT FIXED, 0 RULED.
- B: 0 misses.
- C: 0 STOPS A BUILD, 2 MISLEADS, 0 WORDING listed. Wording points not listed: 4.

## A. My sixth-check findings

- SW6 N1 (do the spikes count; the check only in Phase 2): FIXED. kit/02-SUBJECT.md lines 280, 281 and 288; config/showcase.json line 821; kit/07-QUALITY-BAR.md line 52; kit/08-BUILD-ORDER.md lines 97, 151 and 166; kit/05-ARCHITECTURE.md line 279; kit/PROGRESS.md line 138.
- SW6 N2 (the half-second window had no count): FIXED. "At least five starts in a row", starts 0.1 s apart through two whole swings: 02 line 285, 07 line 52, 08 line 97, PROGRESS line 138.
- SW6 N3 (the 0.7 s figure and "steps in there"): FIXED. 02 line 282 (by z -7.0) and line 284 (the figures); 07 line 52 (the fault now reads "stopped or turned aside by a wall or a pier").
- SW6 N4 (dropped words for the idol under the water): FIXED. config lines 900 and 921; 02 line 328; kit/03-METHOD.md line 274; 07 line 54; 08 line 98; kit/09-QA-GAUNTLET.md line 38; 05 line 277; PROGRESS line 142.
- SW6 N5 (the round door's last gap and a person): PARTLY. The step to the side, the knob up to 0.8 m and the UNKNOWN for a person are in: 02 line 310, config line 821, 07 line 51, 08 line 148, 09 line 36, PROGRESS line 139. The test that backs them cannot be run as written: SW7 N1 below. Nothing else is open.
- SW6 N6 (the body's shape seen from above): FIXED. config line 756; 02 line 364; 03 line 226; kit/04-LOOK.md line 104; 05 line 165; PROGRESS line 137.
- SW6 N7 (which line counts as "that room's doorway"): FIXED. 02 lines 274 and 306; config line 821; 03 line 220; 05 line 114; 07 line 51; 08 line 148; PROGRESS line 140.
- SW6 N8 ("into every such place" for the stone disc): FIXED. 07 line 54; 09 line 39.

## B. The rulings of the sixth round, in every file named

No miss found. Every word the fix list says must be gone is gone from the whole kit draft; every word it says must be there is in the files it names. MEASURED by search and by reading the lines.

- The logs (spikes, five starts, two swings, one swing time, the room at the wall, the step in, the second run in Phase 4): same sense in 02, 05, 07, 08, PROGRESS and the config. Numbers checked against world/layout.json and the config, MEASURED: logs 0.45 thick and 1.6 long along z, centres z -2.4, -4.4 and -6.4, so z -1.6 to -3.2, -3.6 to -5.2 and -5.6 to -7.2; piers x 1.10 to 1.25 and mirrored, z -7.7 to -7.2; walk.bodyWidthM 0.4; walk.walkSpeedMps 1.3; 0.45 and two times 0.15 give 0.75.
- The round door's last gap: same sense in 02, config, 07, 08, 09 and PROGRESS. MEASURED: the walls' faces at x -1.25 and 1.25 end at z -1.0; the door's inner face is at z -0.3; the jamb's inner face is at x -1.5; a door's edge at x -0.7 leaves 0.8 m.
- The escape's set-back point (the point rules, the first room, the water behind): same sense in 02, config, 03, 05, 07, 08, 09 and PROGRESS. The three points are the layout's: [0, -2.2, -38.95], [0, 0, -28.6], [0, 0, -13.0].
- Dropped words and the shut way forward: same sense in config, 02, 03, 05, 07, 08, 09 and PROGRESS.
- The two test views at no picture's camera: 02 lines 504 and 506 and config lines 354 and 386 agree with 05 line 198, 07 lines 159 and 160 and 08 line 127. The key export.files.unitStillLookTargets exists (config line 1288) and its note tells it rightly. Whether a kit page should name that key is the process half's question; I did not check it.
- PROGRESS: "It is never drawn in the world; the colliders view shows it." is at line 137. Lines 137, 138, 139 and 140 carry "changed Dec 2, 2026, 4:11 AM MT".
- The sentences on which way each log lies: 02 line 281, MEASURED true.

## C. What the sixth round's fixes broke

### SW7 N1. MISLEADS. The round door's test cannot be run as written.

- Where: kit/02-SUBJECT.md line 310 (subject writer); kit/07-QUALITY-BAR.md line 51 (quality writer); kit/08-BUILD-ORDER.md line 148 (build order writer); kit/05-ARCHITECTURE.md line 282 (architecture writer).
- What is wrong: the walkers "come down the log run on straight lines 0.1 m apart across its width" and "every one gets through, and none comes to a stop". In the escape each log hangs dead on the axis or lies fallen where it fell (world/layout.json, area 9; 02 line 290). MEASURED from the layout: with a body 0.4 m across, lines 0.1 m apart give 21 lines from x -1.0 to 1.0. A log with its spikes on the axis stops the 11 lines within 0.5 m of the axis. The piers at z -7.7 to -7.2 stop the 2 lines at x -1.0 and 1.0. Only 8 lines reach the corridor's end untouched. STATED, not measured: that a dead or fallen log stops the body (walk.note: "walls and solid things stop it"; 02 line 289: a cut log "is walked round").
- What a builder does with it: either the test stays red, or the dead logs are made to let the body through, or lines are dropped without a rule.
- Smallest fix, same words in 02, 07 and 08: "come down the log run on straight lines 0.1 m apart across its width and, from the end of the corridor's walls, head for" becomes "reach the end of the corridor's walls (z -1.0) at places 0.1 m apart across its width and, from there, head for". In 05: "lists on straight lines 0.1 m apart across the log run head for the last gap" becomes "lists that reach the end of the corridor's walls at places 0.1 m apart across its width head for the last gap".

### SW7 N2. MISLEADS. In the doorway lists, "that room" reads as the wrong room.

- Where: kit/07-QUALITY-BAR.md line 51 (quality writer); kit/08-BUILD-ORDER.md line 148 (build order writer).
- What is wrong: "one list passes the point of the room beyond it, turns back past that point into the room behind and stops there: he is caught and set back to the point he had passed, and that room is as it stood when he came into it." The last room named is the room behind. Read so, the list checks that the room behind was put back. The rule in the same row says the other thing: the room of his set-back point is put back, and rooms behind him stay as they are. The two readings give two different checks. STATED.
- Smallest fix, both files: "and that room is as it stood" becomes "and the room of that point is as it stood".

No STOPS A BUILD. No config key cited in a changed place is missing or told wrongly. No two files say different things about a changed fact.

WORDING to list (a word that must be gone, an entry number, a working paper's name, a nested list, italics): none. Other wording points, counted and not listed: 4.

## Second pair of eyes

- The log seen from above, which way each log lies, the three spans, the piers: hold. MEASURED against world/layout.json, area 5.
- The printed windows against calc/logs_pass_spikes.out.txt: hold. About 0.7 s (0.67), about 0.45 s (0.45), about 0.55 s (0.54), about 0.5 s (0.50 with phases tuned, 0.53 with the swing at 0.7 m), about 0.6 s (0.62 and 0.65). I compared with the printed output; I did not run the script again in this check.
- "At least five starts in a row", starts 0.1 s apart through two whole swings: can be run as written. MEASURED by arithmetic: a window of 0.45 s holds four or five starts by where the first start falls in the swing; a window of 0.54 s holds five or six. So the starting numbers pass for certain along the wall with the step in, and on the straight line only when the starts fall well. The builder tunes phase and line, so this stops nothing.
- The room left at the wall at full swing: holds. MEASURED: 1.25 less 0.8 less 0.375 leaves 0.075 m, under 0.4 m. With the swing at 0.7 m it is 0.175 m. The rule holds down to a swing of 0.475 m.
- The step in by z -7.0: holds. MEASURED: a round body 0.4 m across at z -7.0 and x 1.05 clears the pier's corner at [1.10, -7.2] by 0.006 m; the calculation steps in between z -6.6 and -7.0.
- The round door's last gap: the knob holds (up to 0.8 m, the edge at x -0.7, MEASURED). The test: SW7 N1.
- The escape's three doorway lists: the three doorways and their points hold against the layout. The wording: SW7 N2.

## Could not check

- Whether a person on a headset gets through the last gap: UNKNOWN, and the kit now says so.
- Picture S06 (the cut ends without spikes): pictures are not opened under my standing rules.
- Whether a builder would make a dead or fallen log stop the body: no file says it in so many words; I read it from walk.note and 02 line 289.
