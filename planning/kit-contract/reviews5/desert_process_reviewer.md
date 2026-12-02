Fifth check, Process, Desert Tomb Expedition kit draft. Read-only; no draft file edited. Started 2:35 AM MT, written 2:41 AM MT, Dec 2, 2026. Paths are inside planning/kit-draft/. Line numbers are as the files stand now.

Counts: 21 old findings: 21 FIXED, 0 PARTLY, 0 NOT FIXED, 0 RULED. New findings: 9 (0 STOPS A BUILD, 4 MISLEADS, 5 WORDING).

## Old findings

1. FIXED. kit/08-BUILD-ORDER.md:183, 103 and 238; kit/12-SOUND.md:82 and 100; kit/05-ARCHITECTURE.md:105 and 226; AGENTS.md:227 (C41, C66).
2. FIXED. kit/05-ARCHITECTURE.md:56, 57 and 272; kit/08-BUILD-ORDER.md:55 (C42).
3. FIXED. kit/07-QUALITY-BAR.md:214; AGENTS.md:131 and 140 (C43).
4. FIXED. config review.stops[1].shows; kit/10-KICKOFF.md:78; kit/08-BUILD-ORDER.md:187 and 216; kit/12-SOUND.md:203 (C45).
5. FIXED. kit/PROGRESS.md:47 (C45).
6. FIXED. kit/08-BUILD-ORDER.md:135; kit/01-BRIEF.md:67; kit/10-KICKOFF.md:55 (C44).
7. FIXED. kit/07-QUALITY-BAR.md:325; kit/02-SUBJECT.md:505; kit/06-ASSETS.md:79 (C46).
8. FIXED. config quality.pickedOn and elevenlabs.capWords; AGENTS.md:152; kit/08-BUILD-ORDER.md:27 and 40; kit/10-KICKOFF.md:13 (C47).
9. FIXED. kit/08-BUILD-ORDER.md:181; "no cap set" is in no file (C49).
10. FIXED. AGENTS.md:103 (C49).
11. FIXED. config elevenlabs.heldForNotesNote; kit/12-SOUND.md:82; kit/addenda/README.md:10 (C41).
12. FIXED. config elevenlabs.modelTest.note; kit/08-BUILD-ORDER.md:103 and 176; kit/12-SOUND.md:99 and 201; "unlabelled" is in no file (C45).
13. FIXED. AGENTS.md:36; kit/08-BUILD-ORDER.md:100; kit/01-BRIEF.md:65; kit/05-ARCHITECTURE.md:277; kit/10-KICKOFF.md:125 (C49). kit/02-SUBJECT.md:63 keeps "The side room (treasury)": that is the layout's own name of area 4a and is right.
14. FIXED. AGENTS.md:138 ("all five"); kit/08-BUILD-ORDER.md:230 (C43).
15. FIXED. kit/10-KICKOFF.md:87 (C49).
16. FIXED. kit/12-SOUND.md:99 (C49).
17. FIXED. kit/08-BUILD-ORDER.md:202, 203 and 206; kit/09-QA-GAUNTLET.md:58 and 59; kit/PROGRESS.md:48 (C48).
18. FIXED. kit/07-QUALITY-BAR.md:152 and 157; kit/02-SUBJECT.md:494; config views["hands.test"] (C51: the words stand and now say where T-C is judged).
19. FIXED. kit/PROGRESS.md:20 (C49).
20. FIXED. kit/08-BUILD-ORDER.md:5 (C49).
21. FIXED. kit/07-QUALITY-BAR.md:131; kit/06-ASSETS.md:90; kit/02-SUBJECT.md:497; kit/04-LOOK.md:64 (C49, C70).

## New findings

N1. MISLEADS. The pass line for the walker who keeps moving in the escape is in one file only (C68).
- kit/05-ARCHITECTURE.md:279: "keeps moving toward the way out at a quarter of the speed the config gives for where he is (`walk.walkSpeedMps`)".
- kit/07-QUALITY-BAR.md:52: "one keeps moving toward the way out more slowly than the layout's speeds".
- kit/03-METHOD.md:216: "One who keeps moving toward the way out at a slow walk is never caught".
- kit/08-BUILD-ORDER.md:148 (the Phase 4 escape test, which the gate at 08:165 asks for) and kit/09-QA-GAUNTLET.md:36: "A walker who keeps moving toward the way out is never caught", with no speed.
- What goes wrong: a builder who works from 03, 07, 08 or 09 picks any slower speed (1.0 m/s passes all four), sets the rise of the sand to that, and "however slowly" is not proved. Only 05 gives the number (a quarter of 1.3 m/s).
- Fix: 03:216, 07:52, 08:148 and 09:36 say "at a quarter of `walk.walkSpeedMps`" or cite `kit/05-ARCHITECTURE.md`, Tests.

N2. MISLEADS. Phase 5 can be marked done without Review stop 2 ever being delivered.
- kit/08-BUILD-ORDER.md:188: "Done when: every row of `elevenlabs.order` above Review stop 2 has a kept file, or is logged as waiting with its cost, or as not bought with its reason". No word of the stop's block.
- kit/08-BUILD-ORDER.md:136 (Phase 3): "the `REVIEW` block of stop 1 delivered"; 08:206 (Phase 6): "the `REVIEW` block of stop 3 delivered".
- Since C41 and C66 the first pass waits for the manager's addendum, so "logged as waiting" is now the common case: the gate passes, the phase is marked done, and the buying ends later "in whatever phase the build is" (08:183). No line then says who delivers the stop 2 block or when, and no gate looks for it.
- Fix: 08:188 adds "the `REVIEW` block of stop 2 delivered, or, where rows wait for his cap or his pick, logged as owed"; one line under The three review stops: stop 2 is delivered in the first status after row 5 of `elevenlabs.order` ends, in whatever phase that is.

N3. MISLEADS. The places a thing cannot be reached: two in the config, three in the tests.
- config messages.unreachable (config/showcase.json:886): "down the shaft, behind a shut door". kit/02-SUBJECT.md:340: "(down the shaft, behind a shut door)".
- kit/07-QUALITY-BAR.md:54 and kit/09-QA-GAUNTLET.md:39: "down the shaft under the blade bridge, behind a dropped slab of the key room, under the sand of the escape".
- Since C62 the sand rises in every room of the escape and the mask is carried in the hand (C58), so a mask dropped into rising sand is a real case. A builder who codes the return from the config's two places fails the test of 07 and 09, or ships a mask that stays under the sand.
- Fix: `messages.unreachable` and 02:340 add "under the sand of the escape". This is a config edit: the manager's.

N4. MISLEADS. The brush has no `returnsTo`, and the test says "each tool".
- kit/07-QUALITY-BAR.md:54: "lists that drop or throw each tool ... A thing is not back at its `returnsTo`" is a fault; kit/09-QA-GAUNTLET.md:39: "Each tool ... After `messages.returnSeconds` it is back at its `returnsTo`". Both then list five things: torch, pry bar, sun disc, key, mask.
- config: `hands.items` holds six, and `brush` (rides at "the belt", used at the door seal and the treasury wall) has no entry in `messages.items` or `messages.neededLater`, so no `returnsTo` and no dropped words.
- What goes wrong: the builder cannot tell whether the brush can be dropped at all, and the check has no pass line for it.
- Fix: one line in kit/02-SUBJECT.md, The pick-up messages, and in 07:54: the brush comes back to the belt and gets no message; or the brush cannot be let go. The manager's call.

N5. WORDING. kit/02-SUBJECT.md:340 cites "(`hands.items`, `messages.neededLater`)" for `returnsTo`. `hands.items` has no `returnsTo`; the key is in `messages.items` and `messages.neededLater` (kit/05-ARCHITECTURE.md:89 has it right). Fix: cite `messages.items`.

N6. WORDING. kit/09-QA-GAUNTLET.md:36 says in one row "the key back on the pedestal" and then "Each time: ... nothing done before it is undone". kit/07-QUALITY-BAR.md:52 and config danger.note name the exception: "This is the one case where a thing taken does not stay taken." A tester reading the last sentence of 09:36 fails the key room. Fix: 09:36 adds "but for the key room, as above".

N7. WORDING. kit/12-SOUND.md:119: "how it sounds stays `UNKNOWN` until Brandon has listened at Review stop 2". kit/12-SOUND.md:204 and 205, kit/07-QUALITY-BAR.md:102 and config mix.note: the mix is first heard in the whole-film preview at Review stop 3 (C64). A builder could stop writing UNKNOWN for the mix after stop 2. Fix: 12:119 says "a sound: at Review stop 2 (the model test, earlier); the mix: at Review stop 3".

N8. WORDING. AGENTS.md:226 "waits until `elevenlabs.soundModelWords` holds his words" and kit/10-KICKOFF.md:81 "once `elevenlabs.soundModelWords` holds your words". The key always holds words; the test the program runs is "no longer begins \"Not picked yet.\"" (kit/05-ARCHITECTURE.md:226, kit/08-BUILD-ORDER.md:176, kit/12-SOUND.md:82). Fix: AGENTS.md:226 uses the test's words.

N9. WORDING. kit/08-BUILD-ORDER.md:248: "the question of step 2 asks for it again" (the prompt text). Step 2 (08:247) is asked "together, once" and names only the resolution and the render host. Fix: step 2 adds "and the prompt text if `film.promptText` still holds none".

## Where check_kits.py is blind

It printed PROBLEMS: 0 when I ran it. It does not see any of N1 to N9. What it does not look at:
- Two files that state the same fact in different words (N1, N3, N6, N7). It only looks for a fixed list of old phrases.
- The old-phrase search is case-sensitive: "the side room" is searched, "The side room" is not (the one hit, kit/02-SUBJECT.md:63, is right; a wrong one would pass).
- Gates: whether each phase's "Done when" asks for its review block (N2).
- Config keys with no dot, keys cited inside the config's own notes, and whether a cited key holds the field named (N5: `hands.items` exists, `returnsTo` is not in it).
- View names, unit ids, cue ids and picture ids named in the kit files. I checked these by script: every one named in AGENTS.md and kit/*.md exists.
- Headings cited from other kit files, and `npm run` commands. By script: every command named is in the table of kit/05-ARCHITECTURE.md, The helper commands; the headings I sampled exist.
- Numbers against world/layout.json and sound/cues.json. By script: 171 cues, 364 files, 9,560 credits and the model test's 288 match cues.json and the config; 514 s, 459 s, 240 m and 143 m in 01, 10 and PROGRESS match `walk.measured`; the three sha256 match.
- Whether the slot texts in kit/10-KICKOFF.md and kit/CLOCK.json are the config's texts word for word. It counts them only. By script: the four in 10 and the one in CLOCK.json are word for word; AGENTS.md has none.
- Brandon's quotes against section 4 of the contract. By script, then by eye on the misses: no quote of Brandon in these files failed.
- kit/shared/, world/ and sound/ are skipped by design.

## Could not check, and why

- Time: kit/01-BRIEF.md, kit/03-METHOD.md, kit/05-ARCHITECTURE.md, kit/00-README.md and kit/02-SUBJECT.md were searched and read at the lines named, not end to end.
- The escape rule in kit/02-SUBJECT.md was read at lines 320 to 340 only; the points of `danger.causes` were not measured against the path points of world/layout.json (the World reviewer's part).
- world/inventory.json counts were not checked against any file.
- The rule numbers of kit/shared/quality-bar.md that the kit cites (for example 43, 45, 50, 52, 53) were not read against their text.
- No picture was opened.
