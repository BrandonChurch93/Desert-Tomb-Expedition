> RETIRED Dec 10, 2026, on Brandon's order (1:13 AM MST): rules 1 to 3 of Part A of this addendum (the reading after a memory cut) are retired. Addendum 010 replaces them. Rules 5 and 6 of Part A and the Never paragraph stand.

# Addendum 007 · The card, third version; figures; one cue row

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, 4:04 AM MT, after the build started. The manager's chat: https://www.perplexity.ai/computer/tasks/e3024a60-59ab-4d07-9194-addf68eb2230 (`manager.chat`).

This file is read whole when it arrives. From then on its Part A is what is read after a compaction, in the place of Part A of addendum 004. Part A is one text for both builds. Parts B and C are this project's own. Nothing in this file allows a paid call.

## Part A · The card, third version

> RETIRED Dec 10, 2026, on Brandon's order (1:13 AM MST): rules 1 to 3 of Part A of this addendum (the reading after a memory cut) are retired. Addendum 010 replaces them. Rules 5 and 6 of Part A and the Never paragraph stand.

Rule 1. After a compaction, in this order:

- If the newest thing in this chat is the notice that a turn was blocked: pause the wake-up and end the turn. Nothing else is read or done first, beyond the notice's own words and how the wake-up is paused (`AGENTS.md`, Blocked turns and Waits; the "Wake-up" line under Status). Neither a wake-up nor a mail of the manager's stands in for Brandon's next message. When his message has come: the reading of rule 2, then what `AGENTS.md`, Blocked turns, says.
- Otherwise the reading of rule 2 is the next thing done. Nothing goes before it: no commit, push, merge, publish, status, mail, message to a helper, attached file or brief, also when one is due and the summary of the compaction names it as the next step. What that summary says is memory.
- Then the check of the approved pictures (`AGENTS.md`, Stop conditions, 1), by the command that the first line under Status names. If a picture fails it: addendum 002, Part D, rule 5, before any stop.
- Then one line in the Session log: the time, the words `compaction, the` with its number, the result of the picture check. The number is one more than that of the last such line. Where the lines read under rule 2 hold none, the last line of the Session log that holds those words gives it, and only that one line is printed.

A compaction begins no new task: the start check, `npm run clock -- --start` and the opening status are not run again for it. Where the build's one command for the picture check runs the start check with it, that command serves, and it begins no new task. Rule 2 of addendum 005 still says how this rule is counted. A step made before the reading is still a fault. It is logged, in one line, only if it was a paid call, a publish or an opened picture, or had to be taken back, and it is mailed only if it needs the manager's ruling.

Rule 2. The reading. From disk, these and nothing more:

- In `kit/PROGRESS.md`: Status, Notes from Brandon, Blocked turns, Open items, Review items not done, For Brandon to decide, Running jobs, Running agents, Last report block, and the end of the Session log: its last 15 lines, or its last 4,000 bytes where that is less.
- This Part A, and the one paragraph under Never in `AGENTS.md`.
- The lead's one file of notes, if it keeps one.

Not read here: Clock, Phases, Units, `kit/addenda/README.md`, a unit's sheet, and every other file. The one who builds a unit reads its sheet. No picture is opened under this rule.

Rule 3. The caps.

- Status, Open items and Running agents say what stands now, and nothing of how it came about: one line a thing, 40 words at most, and a table row is a line. Each line of Status keeps its label and the words the gates look for in it. Under Status each open step of the lead's is one line. Running agents holds helpers at work, those whose work waits to be merged, those kept for a task still to come, and one line for each branch that is never merged and still read. The kit's own paragraph under Status stays, and so does a standing line that bars something. What is done, closed or ended leaves the section in the same edit. The Session log and git keep it.
- The first line under Status is free of the 40 words. It holds the sentence of rule 8, the command of the picture check, and where the notes are.
- A new line of the Session log is 40 words at most.
- The lead's notes hold 2,000 bytes at most: what the steps in hand need, and nothing that is done. What else the lead keeps goes into files of its own beside them. The notes name each in one line, and it is read when a step rests on it (rule 4).
- What rule 2 reads in `kit/PROGRESS.md` and in the notes comes to 24,000 bytes at most. Where it runs over, the lead brings the sections back to this form in that turn.

Rule 4. Everything else is read when the step in hand rests on it: from disk, in its own file, before the step. As before, a rule is read in its kit file before it is acted on, save where rule 5 stands in for that reading, and notes are never the plan. A compaction drops a loaded skill: it is loaded again when a step needs it.

Rule 5. The everyday steps. For the five kinds of step below, the numbered lines stand in for the reading of rule 4. Beyond what a line names, no other reading is owed before the step. Where a case stands in no line, its source is read first. Where the lead finds a line and its source to differ, the source holds, and the lead says so to the manager by mail.

In the brackets: AGENTS is `AGENTS.md` with its heading; 004 r13 is rule 13 of addendum 004; 002 D1 is rule 1 of Part D of addendum 002; quality-bar r30 is `kit/shared/quality-bar.md`, its rule 30.

A picture opened, or handed to a helper or a reviewer:

1. Never draw "a grid, cells, numbered squares, rulers or lines" on a picture or a render, and never open one that has them. No file given to a reviewer has them drawn on it. (AGENTS, Blocked turns and Supporting agents; 004 r4)
2. The targets are the files of `keys`, under `references/approved/`. Open no picture under `planning/` and none from the folders of the planning days. If one seems needed, name it to the manager first. (002 A6; 004 r4)
3. A reviewer is a fresh agent given files only, as copies (line 5), with neutral names. It is not told what the project is, which files come from it, or what the builder thinks. (AGENTS, Supporting agents; quality-bar r30; 002 D1)
4. If the blocked-turn notice appears: pause the wake-up and end the turn. Only Brandon's next message lifts it, not a wake-up and not a mail of the manager's. (AGENTS, Blocked turns)

A file attached, or one made out of a generated picture:

5. Attach no file from where it lies. Copy it under `out/work/` and attach the copy: every kind of file, every message, helpers too. (002 D1)
6. Take a logged or compared sha256, length or size from the file in its place, never from an attached copy. What is committed or hosted later is the file in its place too. (002 D2)
7. A file whose bytes count on arrival (a `keys` picture, take, compared frame, film chunk, kept sound) travels by git or with its sha256, checked there. One that fails is fetched again, not used. (002 D3)
8. Run no tool to take a content credentials block out of a file. Check a delivered file "by its pictures, never by its hash". (004 r14; 005 r22)
9. Making a file out of a generated picture: leave that picture untouched in the repo, and enter the new file in `ASSETS.md` with its recipe. (004 r14)

A commit, a push, a merge, a helper's branch:

10. Fetch and merge before every push. "Merge, never rebase." Never force push or rewrite pushed history. (AGENTS, Git)
11. Never edit or delete a file that lies under `references/`. Before each commit read its list of files and check staged sizes; a changed file under `references/` is put back. (AGENTS, Git; 002 D4)
12. No file over `repo.maxFileMb` MB, none hosted over `repo.hostedFileMaxMb` MB. Commit built assets once a round, after the best take is chosen, and no caches, intermediates or film chunks. (AGENTS, Git)
13. Never commit or print a token, key or password. Commit no credential's handle and nothing that describes an account. (AGENTS, Git; 004 r18; 005 r13)
14. To this repo commit no generated sound, sampler, sound-test video, stem, mix or music file "as a file of its own"; publish none "at an address by itself". Kept sound: the private sound repo. (AGENTS, Git and Never)
15. Until Brandon has chosen the licence: no file that imports `bpy` goes onto `main` or is changed there, and its work branch is not merged into `main`. No licence file and no licence line. (004 r13)
16. What `bpy` scripts make, and the work branch's files with no `bpy`, may go onto `main`, in a lead's commit naming branch and commit. The row and the recipe on `main` name both. (004 r13; 005 r56)
17. A rejected push: fetch, merge, push once more, then log and retry at the next commit. Twice running at one repo: tell the manager at once; paid calls rest until it takes a push. (AGENTS, Git; 001 B3)

A helper started, briefed, or sent a message that changes what it does:

18. Every brief, a reviewer's too, carries the rule on grids word for word, the rule on attached files, and the line on saving it. The sentences under "In every brief" serve for all three. (AGENTS, Blocked turns; 002 D1; 004 r7)
19. A helper goes under Running agents when it starts. Its brief states its time limit, `work.agentWaitMinutes` minutes, and tells it to return what it has at the limit. (AGENTS, Waits)
20. At most `work.agentsAtOnce` agents and `work.renderProcessesPerMachine` render processes a machine. A build agent pushes its work and newest looks to its own branch every `work.heartbeatMinutes` minutes at least. (AGENTS, Supporting agents and Waits)
21. A helper on the lead's machine: first read the free space and count what it writes. A reader takes no clone; one needing a tree shares the lead's objects, never a second full copy. (004 r10)
22. One agent buys sound, "and no other agent makes a paid call". A helper pushes only to its own branch `agent/<folder>`; only the lead pushes to `repo.branch`. (AGENTS, Supporting agents)
23. Give a build agent its pictures and `kit/04-LOOK.md`. Look at what it made yourself: "never trust its report". (AGENTS, Supporting agents)
24. If a helper reports the blocked-turn notice: stop that step, try no third way, and tell the manager in the turn's mail. (AGENTS, Blocked turns; 006 r6)

In every brief:

- never draw a grid, cells, numbered squares, rulers or lines across a picture or a render, and never open one that has them. Measure from `world/layout.json` and from the scene by code. Compare pictures side by side, unmarked.
- No file is attached to a message from where it lies. It is copied into a folder that git ignores, under `out/work/`, and the copy is attached. That holds for every kind of file and for every message: to Brandon, to the manager, to a helper, and from a helper back.
- as your first step save this brief word for word to a file that git ignores (under `out/work/`), and read that file again, whole, after your memory is cut.

A status, a question for Brandon, a line for the manager:

25. A status is its turn's last message, carries its files, and "no step follows it". What was written inside a running turn counts as not said to Brandon. (006 r1, r4)
26. Before it goes out: open steps done or under Status in `kit/PROGRESS.md`, helpers supplied, the wake-up standing, the clock ticked, "Latest pictures" updated, the work pushed. (006 r2; 004 r4; AGENTS, Showing the work)
27. It is written for Brandon alone. It holds the lines of `kit/shared/status.md` in the template's order, with what line 28 names, and no more. (006 r5)
28. Every status gives the phase table, the project's score, the lowest scene by name, the quality hours used and left, and a unit's word `clear`, `parked` or `Accepted by Brandon` with its number. (AGENTS, Showing the work)
29. First line: `Decision needed:` with one question for Brandon, or `None`. An open question stays there in every status until answered or withdrawn (line 30 aside); the next line says the build keeps running. (AGENTS, Showing the work; 006 r4)
30. Where two questions are open, the first line carries the one that keeps more of the build waiting, also over one already there. The other: one line under the status's "Open items", still asked. (this file, What it changes)
31. No `FOR THE MANAGER:` line in any message to Brandon. Such lines go by mail before the status: one mail a turn, 150 words at most, with the commit. Wait for no answer. (006 r6)
32. Plain words: "No hash, path, branch, helper's name or count of files stands outside the Links line." The Attached line keeps the names of its files. (006 r5)
33. "What landed" and "Open items": four lines of 25 words at most. A line of "Phases remaining": 30 words at most, what he receives included, no key and no path. (006 r5)
34. Say of a unit what stands, in these words: stand-in, staging in code, built, fallback. A count of parts, meshes or passed tests says nothing of the look. (005 r60)
35. Never hold a picture back because it looks bad. The newest stills go with the status, as copies (line 5), and a stand-in is named as a stand-in. (AGENTS, Showing the work; 002 D1)
36. Ask Brandon nothing of the licence, Vercel's training switch, ElevenLabs' sharing switch or how generated pictures may be shown: Partner brings those. (004 r15)
37. Times are Mountain Time. A claim is MEASURED, STATED or UNKNOWN. (`kit/shared/status.md`)

Rule 6. Five kinds of step keep their whole readings. None is done from what is remembered across a compaction. Before each, what is named here is read, once between two compactions. A reading printed before the compaction counts only if the whole printed text is still in the chat, word for word, and git shows that the file has not changed since it was printed.

- A paid call, or any step of the sound: `AGENTS.md`, Sound; addendum 001, Part B; addendum 002, Parts B and C; addendum 005, Parts E to I; addendum 006, Part B; "Sound" in `kit/PROGRESS.md`.
- Anything put where others can open it (a publish, a deploy, a review page, a film, sound): addendum 001, Part A; addendum 005, Part B.
- A score, a unit called done, a row set to `built`, a review stop, a hold: `kit/shared/quality-bar.md`; `AGENTS.md`, Stop conditions; addendum 004, rule 16; addendum 005, Part J.
- A job past its time, a silent helper, a wake-up paused, removed or set anew, a wait for Brandon: `AGENTS.md`, Waits; addendum 006, rules 2 and 3. At the notice that a turn was blocked, rule 1 says what is read, and no more is.
- Anything removed from the machine to make room: addendum 002, Part A, rule 5; addendum 004, rule 10.

Rule 7. An addendum is read whole when it arrives, and the part of `kit/08-BUILD-ORDER.md` for a phase when that phase begins. Rule 5 of addendum 004 stands: whole readings may be shared out, and they are not begun again.

Rule 8. So that the card is met, this sentence stands in the first line under Status and at the head of the lead's notes, in the place of the one that names addendum 004:

`After a compaction, before any other step, read Part A of kit/addenda/007-the-card-third-version-figures-cue-row.md from disk.`

## Part B · Figures: a face and hands start from a human base

Rule 9. What was found. The early test of Hero things (`kit/03-METHOD.md`, line 154) has its answer for faces and hands. STATED by the bay's builder on Dec 3, 2026: script math alone cannot make a king's face that holds beside `T-D`. MEASURED by the manager's eye on the stills of the status headed 1:56 AM MT that day: the head was a smooth egg with a wedge for a nose, and the fists were knots. No more hours go into a face or a hand made from nothing by script math.

Rule 10. The route. The head, the hands and the body of a figure start from an outside human base under CC0 and are shaped by script.

- First choice: MPFB, the MakeHuman add-on for Blender, at the version the install script pins. STATED in its licence file (https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md): its code is GPLv3, its assets are CC0 1.0, and of what it makes "there is no limitation on what you can do with this combined output".
- Second choice, for meshes only and never for a face: the Human Base Meshes bundle of Blender Studio, STATED as CC0 on Blender's page of demo files (https://www.blender.org/download/demo-files/). MEASURED in the file by a helper of the manager's on Dec 3, 2026: its realistic body and heads are described there as a model from scan data, and whose scan is UNKNOWN; a text block in it carries a CC-BY licence; it has no rig for the fingers. No rig and no text is taken from it.
- MEASURED by the manager on Dec 3, 2026, on the builder's first king on this route (branch `agent/blender-gallery-bay1`, commit `c847515`), rendered on the manager's machine with its maps and in clay: a human face and body stand, and both fists are closed. MEASURED the same night in a test of the manager's own: the add-on at version 2.0.18 ran headless with no pack, and its rig crossed the arms on the chest and closed the fingers round a rod.

Rule 11. What holds on this route.

- The add-on runs at build time only. A script under `pipeline/` installs it into a folder git ignores, at a pinned version whose sha256 it checks. The add-on is never committed and never shipped (`kit/06-ASSETS.md`, Third-party files).
- A script that imports the add-on imports `bpy`: rule 13 of addendum 004 holds for it, and what it makes goes onto `main` as that rule has it.
- Only what the add-on bundles, and packs that MakeHuman Community's page of asset packs marks as CC0 (https://static.makehumancommunity.org/assets/assetpacks.html), are used: no pack under CC-BY or under any other terms. The row in `ASSETS.md` and the line in `CREDITS.md` name the add-on's version, each pack by its name, and the licence. `CREDITS.md` is not on `main` yet: it begins there with that line.
- The base is a generic figure. The face is set to the sheet's and is the likeness of no real person.
- Kept from Hero things as it is written: proportions measured on the sheet by code; the crown, the collar, the robe and the sceptres by script; surfaces generated with the sheet as the reference. The script is the recipe, and the figure is made again from the repo.
- `method.heroMeshes` stays `"script"`: no paid service, no sign-up, no spend. No question on a paid service goes to Brandon as things stand.

Rule 12. Its reach. The route holds for every figure with a face or hands in this project: the kings of `T-D` and `T-E`, and the mask `T-F`. The things in the walker's hands stay built by script and never by a picture-to-model service; whether the hands start from the base is the build team's call.

Rule 13. The large form first. Line 152 has the large form "built from proportions measured on the sheet by code". For a figure the large form is its pose, its build and its dress, as its sheet shows them. They stand before the fingers and the surfaces are worked on. The named fallback of line 155 is read with rule 10. For a figure the fallback is that line's tighter framing (further off, partly in shadow, or for a shorter time) on the route from the human base, and the script's own face is not gone back to.

Rule 14. The hours of rule 16 of addendum 006 are met. MEASURED by the manager in the chat's own record: the script king's close still in the world stood in the delivered status headed 2:39 AM MT, Dec 3, 2026, and the first king on this route, close beside its sheet in a Blender render, in the delivered status headed 3:01 AM MT. The world's own close still of that king, at the film tier beside its sheet, stood in the delivered status headed 3:11 AM MT.

## Part C · One cue row

Rule 15. The words of U04 changed in the commit that brought this file, in `sound/cues.json` and in its copy, `planning/Desert Tomb Expedition - Sound Cues.json`. It is the manager's edit (`kit/12-SOUND.md`, section 3). `planning/Desert Tomb Expedition - Sound List and Budget.md` stays the paper of Dec 1 and 2, 2026, as addendum 006 has it, and is not changed.

- Before: "Weight and dark close in. The spiked ceiling, and the rising sand in the escape."
- Now: "Stone grinds down and stops with one deep thud, and dry sand pours in until every sound is buried. The spiked ceiling, and the rising sand in the escape."
- Why: the old words named no thing that sounds, which the manager wrote by mail on Dec 2, 2026, 10:40 PM MT, and owed since. No name, count, length or credit changed, and the numbers of `elevenlabs.list` stand.
- U04 has one take, bought on Dec 2, 2026: one row in the ledger. This change asks for no remake. Whether that take is kept is decided as for every take of the test list.
- The build changes no word of `sound/cues.json`. Its records of what was asked and made (`audio/prompts/row1-prompts.json`, `audio/prompts/ROW1-PROMPTS.md`, `audio/manifests/sound-test-02.json`) keep the old words: they are the record of that call, and none is rewritten.
- MEASURED by the manager on Dec 3, 2026, 3:59 AM MT, on a copy of `main` at commit 671df0f with this change made: the build's own tests passed, 327 of 327 in 37 files.

## Why it exists

MEASURED by the manager in both builds' own logs on Dec 3, 2026: a lead's memory was cut about every eleven minutes, and the reading after each cut ran from 70 to 120 KB. The sections the card named only grew, and that was the card's fault: it had no cap. The manager's call of 2:19 AM MT took the index of addenda out of the reading and brought three sections to what stands now. MEASURED after it: at the Desert, Status fell from 16,866 to 5,634 bytes and Running agents from 13,198 to 1,043; at the Swamp, Status fell from about 11 KB to 3,992 bytes. Part A is that call as a standing rule, with a cap on everything that is read after a compaction. Rule 5 is new: the sections and rules that rule 4 of addendum 004 named for these five kinds of step come to about 26 KB (MEASURED by the manager in this repo on Dec 3, 2026), and the lines of rule 5 say in 8.1 KB what binds in those steps. Part A as a whole is 14.3 KB. MEASURED the same way at commit 671df0f: what rule 2 reads in `kit/PROGRESS.md` comes to 16.8 KB, against the 24,000 bytes that rule 3 allows for it and the notes together. All that rule 2 reads comes to 32.2 KB before the notes.

Rule 6 sets no cap on what it reads. MEASURED the same way: the reading before a paid call comes to 45.0 KB, of which "Sound" in `kit/PROGRESS.md` is 12.5 KB. The addendum that brings Brandon's answer to the sound test sets a cap on that reading.

Part B is the manager's two rulings by mail on the kings (Dec 3, 2026, 2:08 AM MT and 3:14 AM MT) and the line on packs (2:21 AM MT), as a standing rule. Part C mends a row the manager owed.

## What is whose

- Brandon's: nothing here is his wording.
- The manager's: every rule. Each is the manager's call (Dec 3, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and it stands until he says otherwise.
- Partner's: no wording here. Partner passed addendum 006 on Dec 3, 2026, 1:44 AM MT, with no change. This file was committed before Partner had read it.
- If Brandon says otherwise, in this chat, the manager's or Partner's, his word replaces any of it.

## What it changes

- The words of one cue, U04, in `sound/cues.json` and in its copy in `planning/`, and one sentence added to that file's `changed` key. No key of `config/showcase.json`, and no kit file. The list at the end of `kit/addenda/README.md` now names this file.
- Where one of the lines below says otherwise, this addendum holds (`kit/00-README.md`, Which file wins). The lines are given by their numbers as the repo stood at commit 671df0f.
- `kit/addenda/004-the-card-second-version.md`: its Part A (lines 7 to 37) gives way to Part A of this file. A summary that still carries the old sentence does no harm: Part A of addendum 004 leads to Status, and the first line there leads here. Its rule 8 (line 53) and its rule 9 (line 61) are read with rule 8 here. Its rule 5 (line 43) stands. In its rule 14 (line 89) the UNKNOWN is closed: the version of the policy in force now, "Last updated July 8, 2025", has the same item in the same words (https://www.perplexity.ai/hub/legal/aup-prior-2025-07-08, read by the manager through a page reader on Dec 2, 2026, 7:56 PM MT).
- `kit/addenda/005-calls-of-the-night-sound-test-parts.md`: rule 1 (line 9) is read with the caps of rule 3 here. Rule 2 (line 11) is read with the last paragraph of rule 1 here, which says which slips are logged.
- `kit/addenda/006-a-status-and-its-turn-cue-list.md`: line 5 is read with this file's name. Rule 9 (line 33): where it says addendum 007, the addendum that brings Brandon's answer to the sound test is meant. That one names the way prompts are written, and until it comes rule 35 of addendum 005 holds.
- The manager's call of Dec 3, 2026, 2:19 AM MT, by mail, is in Part A now, and its sentence leaves the first line under Status.
- New with this file, the manager's call (Dec 3, 2026): line 30 of rule 5. Where two questions for Brandon are open, the `Decision needed:` line carries the one that keeps more of the build waiting, also when the other stood there first. The other stands as one line under "Open items" of the status and counts as still asked. It comes to the first line when the one there is answered or withdrawn. Where `AGENTS.md`, Showing the work ("A second question waits for the next status"), or rule 4 of addendum 006 says otherwise, this line holds. Every other line of rule 5 says what its source says and adds nothing.
- `AGENTS.md`, line 86 (Memory), and `kit/08-BUILD-ORDER.md`, lines 29 and 31 (Before Phase 0, in every task): after a compaction, what is read and done is what Part A of this file says.
- `kit/03-METHOD.md`, Hero things: line 152 is read with rules 10 to 13 here. The words "sculpted by Blender script" hold as they stand for the crown, the collar, the robe and the sceptres; the head, the hands and the body start from the base and are shaped by script. Line 154, the early test, has its answer for faces and hands in rule 9. Line 155 is read with rule 13. No word of the file changes.
- `kit/addenda/006-a-status-and-its-turn-cue-list.md`, rule 16 (line 70): its hours are met, and its fourth point is read with Part B of this file.
- The manager's mails of Dec 3, 2026, 2:08 AM MT, 2:21 AM MT and 3:14 AM MT, on the kings, are in Part B now.

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most.
- The first line under Status as rule 8 has it. The lead's own tool for the reading, if it has one, prints what rule 2 names and the count of rule 3.
- For Part B: the row of each figure says by which route it was made, and `ASSETS.md` and `CREDITS.md` are as rule 11 has them.
- For Part C: nothing. No test and no record of the build changes for it.
