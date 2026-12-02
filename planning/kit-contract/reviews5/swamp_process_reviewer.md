# Fifth check, Process: Swamp Temple Expedition

Reviewer: swamp_process_reviewer. Draft read: <manager's machine>/repos/Swamp-Temple-Expedition/planning/kit-draft/. Written 2:40 AM MT, Dec 2, 2026 (sandbox clock; started 2:35 AM MT by the same clock). Paths below are relative to the draft.

Counts: 17 old findings: 15 FIXED, 1 PARTLY, 0 NOT FIXED, 1 RULED. New findings: 4 (0 STOPS A BUILD, 3 MISLEADS, 1 WORDING).

## Old findings

- 1. FIXED. kit/12-SOUND.md:83 and :101; kit/08-BUILD-ORDER.md:184; AGENTS.md:227.
- 2. PARTLY. kit/08-BUILD-ORDER.md:133. Detail under "Still wrong from the old list".
- 3. FIXED. kit/08-BUILD-ORDER.md:135 and :216; kit/PROGRESS.md:45.
- 4. FIXED. kit/07-QUALITY-BAR.md:216.
- 5. FIXED. AGENTS.md:138; kit/08-BUILD-ORDER.md:78; kit/10-KICKOFF.md:187.
- 6. FIXED. kit/07-QUALITY-BAR.md:327.
- 7. FIXED. kit/03-METHOD.md:294.
- 8. FIXED. kit/08-BUILD-ORDER.md:188 and :217; kit/12-SOUND.md:204; kit/10-KICKOFF.md:57.
- 9. FIXED. kit/08-BUILD-ORDER.md:182; kit/PROGRESS.md:82; AGENTS.md:168.
- 10. FIXED. kit/10-KICKOFF.md:87.
- 11. FIXED. AGENTS.md:103.
- 12. FIXED. kit/01-BRIEF.md:168; config/showcase.json, export.files.portfolioVideo.
- 13. FIXED. kit/03-METHOD.md:291.
- 14. FIXED. kit/12-SOUND.md:24 and :139; kit/10-KICKOFF.md:191.
- 15. FIXED. kit/12-SOUND.md:108; config/showcase.json, elevenlabs.heldForNotesNote.
- 16. RULED. C49.
- 17. FIXED. kit/07-QUALITY-BAR.md:212; kit/10-KICKOFF.md:79.

## Still wrong from the old list

- Old finding 2, kit/08-BUILD-ORDER.md:133. The new rule was added but the old sentence was left in front of it, in the same paragraph.
- Text one, first sentence: "Review stop 1 is delivered when the sample is `clear`, or when a quarter of the quality hours are used, whichever comes first, with the sample's number as it then stands".
- Text two, next sentences: "It is delivered only once no stand-in is left in the look-sample unit" and "If a quarter of the quality hours pass first, the quality team spreads to every unit as rule 50 says, one `FOR THE MANAGER:` line says the s...".
- What a builder would do wrong: read the first sentence, and send Review stop 1 at the quarter mark with a stand-in still in the boardwalk. kit/08-BUILD-ORDER.md:216 and kit/10-KICKOFF.md:83 carry only the new rule.
- How serious: MISLEADS.

## New findings

N1. The escape test is stated four ways, and the gauntlet row leaves half of it out.

- Files and lines: kit/05-ARCHITECTURE.md:280; kit/03-METHOD.md:225; kit/07-QUALITY-BAR.md:51; kit/09-QA-GAUNTLET.md:36; kit/08-BUILD-ORDER.md:148; the rule itself in kit/02-SUBJECT.md:291.
- The texts that disagree, on how slow the moving walker is: 05 "at a quarter of the speed the config gives for where he is (`walk.walkSpeedMps`, or `walk.wadeSpeedMps` in water)"; 03 "at a slow walk"; 07 "more slowly than the layout's speeds"; 02 "however slowly he goes".
- The texts that disagree, on what is tested: 05 "A walker who stops and is never caught is a fault, and so is a moving walker who is caught"; 09 row 7 has only "never gets a walker who keeps moving toward the way out", with no walker who stops, no walker who turns back, and no speed. 08:148 says "A walker who keeps moving toward the way out is not caught" with no speed.
- C68 says 05 takes the words 09 and 03 now use. They do not use them.
- What a builder would do wrong: tick gauntlet row 7 on water that never catches anybody, since the row asks only that a moving walker gets out. Or test the moving walker at full speed (07 and 08 allow that reading) and ship water that catches a slow walker, which the rule in 02 forbids.
- How serious: MISLEADS (09 row 7). WORDING for 03, 07 and 08.

N2. The model test file has two names.

- Files and lines: kit/12-SOUND.md:202; config/showcase.json:1288 and :1289.
- The two texts: 12 "The model test: one short video, named by `export.files.soundSampler` with "Model Test" as its group". Config: `export.files.soundModelTest` = "Swamp Temple Expedition - Sound Model Test <NN> - 1280x720.mp4", next to `soundSampler` = "Swamp Temple Expedition - Sound Sampler <NN> - <Group> - 1280x720.mp4".
- No file of AGENTS.md or kit/ names `export.files.soundModelTest`.
- What a builder would do wrong: follow 12 and name the file "Sound Sampler <NN> - Model Test", so a check or the manager looking for the config's "Sound Model Test <NN>" file does not find it. Or the other way round.
- How serious: MISLEADS. This was already so at the fourth review and I missed it then.

N3. Units with no picture at their camera: only 08 and the config got the C72 words.

- Files and lines that have the new words: kit/08-BUILD-ORDER.md:158, :206, :218; config/showcase.json, review.stops[2].shows.
- Files and lines that still have the old words: kit/07-QUALITY-BAR.md:93, :132, :211; kit/09-QA-GAUNTLET.md:58; kit/10-KICKOFF.md:58 and :79; kit/PROGRESS.md:48; kit/08-BUILD-ORDER.md:165.
- The two texts: 08:206 "A unit whose test view stands at no picture's camera (`beside: "none"` in `views`; here `alligator` and `hands`) is not shown alone. It is shown as its still with its look targets beside it". 07:93 (a deliverable check) "one still of every unit at its test view beside its picture with its number"; 07:132 "there every unit is shown as its test still beside its picture"; 09:58 "One still of every unit at its test view beside its picture, with its number, as shown at Review stop 3".
- What a builder would do wrong: the alligator and the hands have no picture at their camera, so the deliverable check in 07:93 and the gauntlet line 09:58 cannot be met as written for those two. A builder either leaves them out of stop 3, or lays one of the look targets beside the still as if it were a camera match, which 08:206 says not to do. Brandon's own list (10-KICKOFF:79) does not tell him two of the stills come beside look targets.
- How serious: MISLEADS. On a strict reading of 07:93 it is a check that cannot pass.

N4. The layout's boat index and the kit's lengths split the escape at different points.

- Files and lines: world/layout.json, area 10 of the list (the escape), `boat_from_index`: 15, path of 18 points; kit/02-SUBJECT.md:86; config/showcase.json, walk.measured.
- The two texts: layout point 14 "Into the boat (3 s)." and point 15 "By boat from here: not walked.", with `boat_from_index` 15. Kit 02:86 "The escape on foot is 72.6 m" and "The boat leg is 36.2 m".
- MEASURED from the path points: the whole path is 108.86 m. Split at point 14 it is 72.64 m and 36.22 m, the kit's figures. Split at point 15, as the index says, it is 80.75 m and 28.11 m.
- No file of AGENTS.md or kit/ names `boat_from_index` or says the foot part ends at the point before it.
- What a builder would do wrong: compute the boat leg from the index, get 28.1 m and 80.8 m on foot, and either fail his own check against `walk.measured` or start the boat 8.1 m late.
- How serious: WORDING. One line in 02 saying the walker boards at point 14 would settle it. This is the World reviewer's ground; I report it because the numbers check asked for it.

## Where the manager's check is blind

It printed PROBLEMS: 0 for me. It checks that the JSON parses, that the kit copies of layout, inventory and cues equal the planning sources, a fixed list of gone words, the count of open slots per file, that backticked config keys exist, `beside` and `lookTargets` ids, three "Not picked yet" texts, and cited paths. It does not check the following.

- Whether two files state the same fact the same way. All of N1, N2, N3 and the left-over sentence of old finding 2 pass it.
- Old wording that is not on its list of gone words, for example "whichever comes first" (08:133) and "beside its picture" for units that have none.
- Whether the new figures are present and equal the layout. It checks only that the old figures are gone.
- `danger.causes` against the layout's obstacles, and `boat_from_index` (N4).
- Config keys that no file cites (`export.files.soundModelTest`, N2), and keys written without backticks.
- View names, cue ids, unit ids, `npm run` commands and section names cited from one file in another. I ran my own pass on these: every backticked view name is in `views`, every cue id cited is in sound/cues.json, and every `npm run` command named is in kit/05-ARCHITECTURE.md, The helper commands. Section names cited matched the headings as far as my script could tell.
- The contents of kit/shared/, world/ and sound/ against the kit's words, beyond the file hashes.
- Brandon's quotes, word for word and date for date.
- Which config keys the four slots of kit/10-KICKOFF.md mirror.

## Not checked, and why

- world/inventory.json counts against the kit: not reached in the time box.
- sound/cues.json: I checked only its totals (160 cues, 373 files, 9,777 first-pass credits, as kit/10-KICKOFF.md prints them) and that cited cue ids exist. Per-group counts, the 420 model-test credits and the 2,803 retake credits against the kit's words: not reached.
- kit/02-SUBJECT.md, kit/04-LOOK.md and kit/06-ASSETS.md: read only at the lines my searches hit, not end to end.
- This pass was by search and by targeted lines, not a full re-read of every file. A fault in a line no search touched would not be here.
- Brandon's quotes word for word: not checked this pass.
- Pictures: not opened, by the rule.
- Time: the sandbox clock moved five minutes between my start and this line, over many steps. I cannot confirm from it how much of the 20 minutes was used.
