# Kit contract: the manager's working papers for both kit drafts

Copied here 11:16 AM MT, Dec 2, 2026. These are working papers, not part of any plan, and nothing starts from these files.

What each file is:

- `KIT-DESIGN.md`: the contract every writer of the kit drafts worked from. One contract serves both projects (Swamp Temple Expedition and Desert Tomb Expedition), so the two drafts stay the same wherever the projects do not differ.
- `CONTRACT-CHANGES.md`: every ruling made while the drafts were written and checked, numbered C1 onward, in order, each marked as the manager's call with its date.
- `WRITER-BRIEF.md`: the brief each writer got.
- `WRITER-REPORTS.md`: the manager's digest of what the writers reported. The writers' own reports of the fourth round are in `writer-reports/`.
- `FIX-LIST-4.md`: the fix list of the fourth check.
- `reviews/`: the four reviewers' reports of the fourth check (two a project: the world, the process).
- `VERIFY-5.md`: what the same four reviewers were asked in the fifth check (verify each fix, then look for what the fixes broke). Their reports are in `reviews5/`. `FIX-LIST-5.md` is the fix list that followed.
- `writer-reports-5/`: the report each writer saved on the fifth fix list and on its follow-up (C93 onward), in the writer's own words.
- `VERIFY-6.md`: what the four reviewers were asked in the sixth check, a narrow one: only the fifth-round fixes and what they broke. Their reports are in `reviews6/`. `FIX-LIST-6.md` is the fix list that followed (C99 to C106), with its three add-ons at the end (C107 and C108 among them); no reviewer read the drafts after it: the manager's checker did, and the manager read every changed sentence of both drafts against the entries.
- `writer-reports-6/`: the report each writer saved on the sixth fix list, in the writer's own words.
- `reviews7/`: the four reviewers' closing read of the drafts as pushed at 4:22 AM MT, Dec 2, 2026.
- `builder-read/`: two builder reads, one a project: an agent with no memory of the planning read the whole draft as a builder would and reported where it would stop, be misled or have to guess.
- `FIX-LIST-7.md`: the fix list of the seventh (closing) round, C109 to C135, with what was added from the writers' reports (C136 to C146) and from the verification read (C147 to C153). Partner's check of the kit, thirteen items, was read for the same round. It is not copied here; each of its items is answered by an entry of `CONTRACT-CHANGES.md`.
- `writer-reports-7/`: the report each writer saved on the seventh fix list and on its follow-ups, in the writer's own words.
- `verify7/`: the verification read of the seventh round's fixes. `BRIEF.md` is what the four reviewers were asked: to read every changed sentence against its ruling, before the push. The other files are their reports. The closing fixes that followed are C147 to C153 in `CONTRACT-CHANGES.md`. The two listings of changed sentences the reviewers read are not copied here: `checks/sentence_diff.py` makes each again from the two commits of its repo, and that listing then also holds the sentences C147 to C153 changed.
- `verify7/manager/`: the manager's own check of one of the reviewers' findings (C148): a small program, `alligator_sight.py`, and what it printed, `alligator_sight.out.txt`. It reads `world/layout.json` of the Swamp and says where the alligator's line shows from the two still cameras of the look sample. Both repos carry the same copy.
- `calc/`: two small scripts and their output: the manager's calculation of which starts get a walker past the three swinging logs of the Swamp, without and with the spikes (CALCULATED from the layout, not run in a build).
- `calc/gallery_fires.py` and `calc/gallery_fires.out.txt`: a third script and what it printed: which of the sixteen torches of the Desert's gallery burn in the pictures `S08` and `LOOK` (the check behind C129 and C150, written after them; the entry of `CONTRACT-CHANGES.md` added at 7:09 AM MT says why). It reads the Desert's `world/layout.json` and the two pictures, so it runs from the root of the Desert repo. Both repos carry the same copy.
- `mends8/`: the eighth round (C154 to C167). Every change of that round is an exact replacement: the old words, the new words and how often the old words must stand. `engine.py` applies the data files and changes nothing unless every count is right; `cues_c154.py` brought the sound cues in line with the config; `applied.json` lists where each change went in; the `T` files hold the time each ran. They are a record: run again they find nothing to change and stop.
- `FIX-LIST-8/`: what the eighth round changed in each writer's files, one list a writer, as the writers got them. `FIX-LIST-8/after-the-reports/` holds the same for the changes that followed the writers' reports (C168 to C180).
- `writer-reports-8/`: what each of the eleven writers reported after reading its list against its files in both drafts, in the writer's own words.
- `mends8b/`: the same kind of record for the changes that followed the writers' reports (C168 to C180).
- `calc/stop1_sight.py`, `calc/gallery_sight.py`, `calc/swamp_inner_route.py` and what they printed: the manager's measurement of what the frames of Review stop 1 have in a straight line of sight (C165 to C167). They read `world/layout.json` of a project and say which solids of other units lie in sight of the two still cameras and of the walker's eye along the clips' path. They measure the layout, not a built scene. `calc/quotes_on_list.py` and what it printed: the count behind C164. Both repos carry the same copies.
- `checks/check_kits.py`: the manager's own cross-file checks on both drafts. `checks/sentence_diff.py` and `checks/sentence_diff_worktree.py` list every sentence that changed between two states of a draft.

How to read them:

- A path that begins `<manager's machine>/` is a file on the manager's machine, not in this repo. Where a copy is in this repo, it is under `planning/`.
- Brandon is quoted only from section 4 of `KIT-DESIGN.md`, word for word, with the date and time of each message.
- The drafts themselves are in `planning/kit-draft/`.
