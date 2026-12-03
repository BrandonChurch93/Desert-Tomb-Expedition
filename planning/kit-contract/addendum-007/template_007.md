# Addendum 007 · The card, third version; figures; one cue row

From the manager, the Desert/Swamp VR manager, Dec 3, 2026, [[now]], after the build started. The manager's chat: [[mgr]] (`manager.chat`).

This file is read whole when it arrives. From then on its Part A is what is read after a compaction, in the place of Part A of addendum 004. Part A is one text for both builds. Parts B and C are this project's own. Nothing in this file allows a paid call.

## Part A · The card, third version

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

[[step_lines]]

Rule 6. Five kinds of step keep their whole readings. None is done from what is remembered across a compaction. Before each, what is named here is read, once between two compactions. A reading printed before the compaction counts only if the whole printed text is still in the chat, word for word, and git shows that the file has not changed since it was printed.

- A paid call, or any step of the sound: `AGENTS.md`, Sound; addendum 001, Part B; addendum 002, Parts B and C; addendum 005, Parts E to I; addendum 006, Part B; "Sound" in `kit/PROGRESS.md`.
- Anything put where others can open it (a publish, a deploy, a review page, a film, sound): addendum 001, Part A; addendum 005, Part B.
- A score, a unit called done, a row set to `built`, a review stop, a hold: `kit/shared/quality-bar.md`; `AGENTS.md`, Stop conditions; addendum 004, rule 16; addendum 005, Part J.
- A job past its time, a silent helper, a wake-up paused, removed or set anew, a wait for Brandon: `AGENTS.md`, Waits; addendum 006, rules 2 and 3. At the notice that a turn was blocked, rule 1 says what is read, and no more is.
- Anything removed from the machine to make room: addendum 002, Part A, rule 5; addendum 004, rule 10.

Rule 7. An addendum is read whole when it arrives, and the part of `kit/08-BUILD-ORDER.md` for a phase when that phase begins. Rule 5 of addendum 004 stands: whole readings may be shared out, and they are not begun again.

Rule 8. So that the card is met, this sentence stands in the first line under Status and at the head of the lead's notes, in the place of the one that names addendum 004:

`After a compaction, before any other step, read Part A of kit/addenda/[[name]] from disk.`

[[part_b]]

[[part_c]]

## Why it exists

MEASURED by the manager in both builds' own logs on Dec 3, 2026: a lead's memory was cut about every eleven minutes, and the reading after each cut ran from 70 to 120 KB. The sections the card named only grew, and that was the card's fault: it had no cap. The manager's call of 2:19 AM MT took the index of addenda out of the reading and brought three sections to what stands now. MEASURED after it: at the Desert, Status fell from 16,866 to 5,634 bytes and Running agents from 13,198 to 1,043; at the Swamp, Status fell from about 11 KB to 3,992 bytes. Part A is that call as a standing rule, with a cap on everything that is read after a compaction. Rule 5 is new: the sections and rules that rule 4 of addendum 004 named for these five kinds of step come to about 26 KB (MEASURED by the manager in this repo on Dec 3, 2026), and the lines of rule 5 say in [[step_kb]] KB what binds in those steps. Part A as a whole is [[part_a_kb]] KB. MEASURED the same way at commit [[commit]]: what rule 2 reads in `kit/PROGRESS.md` comes to [[r2_kb]] KB, against the 24,000 bytes that rule 3 allows for it and the notes together. All that rule 2 reads comes to [[whole_kb]] KB before the notes.

Rule 6 sets no cap on what it reads. MEASURED the same way: the reading before a paid call comes to [[paid_kb]] KB, of which "Sound" in `kit/PROGRESS.md` is [[sound_kb]] KB. The addendum that brings Brandon's answer to the sound test sets a cap on that reading.

[[why_own]]

## What is whose

- Brandon's: nothing here is his wording.
- The manager's: every rule. Each is the manager's call (Dec 3, 2026), made under Brandon's words of Dec 1, 2026, 3:44 PM MT (`manager.words`), and it stands until he says otherwise.
- Partner's: no wording here. Partner passed addendum 006 on Dec 3, 2026, 1:44 AM MT, with no change. This file was committed before Partner had read it.
- If Brandon says otherwise, in this chat, the manager's or Partner's, his word replaces any of it.

## What it changes

- [[changes_data]] No key of `config/showcase.json`, and no kit file. The list at the end of `kit/addenda/README.md` now names this file.
- Where one of the lines below says otherwise, this addendum holds (`kit/00-README.md`, Which file wins). The lines are given by their numbers as the repo stood at commit [[commit]].
- `kit/addenda/004-the-card-second-version.md`: its Part A (lines [[l_004_a_first]] to [[l_004_a_last]]) gives way to Part A of this file. A summary that still carries the old sentence does no harm: Part A of addendum 004 leads to Status, and the first line there leads here. Its rule 8 (line [[l_004_r8]]) and its rule 9 (line [[l_004_r9]]) are read with rule 8 here. Its rule 5 (line [[l_004_r5]]) stands. In its rule 14 (line [[l_004_r14]]) the UNKNOWN is closed: the version of the policy in force now, "Last updated July 8, 2025", has the same item in the same words (https://www.perplexity.ai/hub/legal/aup-prior-2025-07-08, read by the manager through a page reader on Dec 2, 2026, 7:56 PM MT).
- `kit/addenda/005-calls-of-the-night-sound-test-parts.md`: rule 1 (line [[l_005_r1]]) is read with the caps of rule 3 here. Rule 2 (line [[l_005_r2]]) is read with the last paragraph of rule 1 here, which says which slips are logged.
- `kit/addenda/006-a-status-and-its-turn-cue-list.md`: line [[l_006_card]] is read with this file's name. Rule 9 (line [[l_006_r9]]): where it says addendum 007, the addendum that brings Brandon's answer to the sound test is meant. That one names the way prompts are written, and until it comes rule 35 of addendum 005 holds.
- The manager's call of Dec 3, 2026, 2:19 AM MT, by mail, is in Part A now, and its sentence leaves the first line under Status.
- New with this file, the manager's call (Dec 3, 2026): line [[l_twoq]] of rule 5. Where two questions for Brandon are open, the `Decision needed:` line carries the one that keeps more of the build waiting, also when the other stood there first. The other stands as one line under "Open items" of the status and counts as still asked. It comes to the first line when the one there is answered or withdrawn. Where `AGENTS.md`, Showing the work ("A second question waits for the next status"), or rule 4 of addendum 006 says otherwise, this line holds. Every other line of rule 5 says what its source says and adds nothing.
- `AGENTS.md`, line [[l_memory]] (Memory), and `kit/08-BUILD-ORDER.md`, lines [[l_bo_1]] and [[l_bo_3]] (Before Phase 0, in every task): after a compaction, what is read and done is what Part A of this file says.
[[changes_own]]

## How the Builder logs this

- Under "Calls by the manager" in `kit/PROGRESS.md`: one entry of two lines at most.
- The first line under Status as rule 8 has it. The lead's own tool for the reading, if it has one, prints what rule 2 names and the count of rule 3.
[[logs_own]]
